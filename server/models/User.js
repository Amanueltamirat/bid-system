import mongoose  from'mongoose';
import bcrypt  from'bcryptjs';
import jwt  from'jsonwebtoken';


const userSchema = new mongoose.Schema({
  employeeId: {
    type: String,
    required: [true, 'Employee ID is required'],
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true
  },
  role: {
    type: String,
    enum: {
      values: ['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER', 'DEPARTMENT_HEAD', 'CFO', 'VIEWER', 'BIDDER'],
      message: '{VALUE} is not a valid role'
    },
    default: 'VIEWER'
  },
  department: {
    type: String,
    enum: {
      values: ['PROCUREMENT', 'CARDIOLOGY', 'RADIOLOGY', 'SURGERY', 'EMERGENCY', 
        'PHARMACY', 'LABORATORY', 'ADMINISTRATION', 'EXTERNAL'],
      message: '{VALUE} is not a valid department'
    },
    required: [true, 'Department is required']
  },
  position: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  permissions: [{
    type: String,
    enum: ['VIEW_TENDERS', 'CREATE_TENDERS', 'EDIT_TENDERS', 'DELETE_TENDERS', 
           'EVALUATE_BIDS', 'APPROVE_AWARDS', 'MANAGE_USERS', 'VIEW_REPORTS','MANAGE_BIDDERS',
           'MANAGE_SETTINGS', 'VIEW_AUDIT_LOGS']
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  lastLoginIp: {
    type: String
  },
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date
  },
  passwordChangedAt: {
    type: Date
  },
  passwordResetToken: {
    type:String,
    select:false
  },
  passwordResetExpires: {
    type:Date, 
    select:false
  },
  passwordResetUsed:{
    type:Boolean,
    default:false
  },
  refreshToken: String,
  mfaEnabled: {
    type: Boolean,
    default: false
  },
  mfaSecret: String,
  profilePicture: {
    type: String,
    default: 'default-avatar.png'
  },
  preferences: {
    notifications: {
      email: { type: Boolean, default: true },
      bidSubmitted: { type: Boolean, default: true },
      tenderExpiring: { type: Boolean, default: true },
      evaluationComplete: { type: Boolean, default: true }
    },
    language: { type: String, default: 'en' },
    timezone: { type: String, default: 'America/New_York' }
  },
  auditLog: [{
    action: {
      type: String,
      enum: ['LOGIN', 'LOGOUT', 'PASSWORD_CHANGE', 'PROFILE_UPDATE', 'FAILED_LOGIN']
    },
    timestamp: { type: Date, default: Date.now },
    ipAddress: String,
    userAgent: String,
    details: mongoose.Schema.Types.Mixed
  }],
  approvalStatus:{
    type:String,
    enum: ['PENDING', 'APPROVED', 'REJECTED', null],
    default:null
  },
  approveNotes: {
    type:String,
    default:''
  },
  approvedBy:{
    type:mongoose.Schema.Types.ObjectId,
    ref:'User'
  },
  approvedAt:{
    type:Date
  },
  
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full profile
userSchema.virtual('isLocked').get(function() {
  return this.lockUntil && this.lockUntil > Date.now();
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ employeeId: 1 });
userSchema.index({ role: 1 });
userSchema.index({ department: 1 });

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    this.passwordChangedAt = Date.now() - 1000; // Subtract 1 second to ensure token is created after password change
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware to set default permissions based on role
userSchema.pre('save', function(next) {
  if (this.isModified('role') || this.isNew) {
    const rolePermissions = {
      ADMIN: ['VIEW_TENDERS', 'CREATE_TENDERS', 'EDIT_TENDERS', 'DELETE_TENDERS', 
              'EVALUATE_BIDS', 'APPROVE_AWARDS', 'MANAGE_USERS', 'VIEW_REPORTS',
              'MANAGE_SETTINGS', 'VIEW_AUDIT_LOGS'],
      PROCUREMENT_OFFICER: ['VIEW_TENDERS', 'CREATE_TENDERS', 'EDIT_TENDERS', 
                           'EVALUATE_BIDS', 'VIEW_REPORTS'],
      COMMITTEE_MEMBER: ['VIEW_TENDERS', 'EVALUATE_BIDS'],
      DEPARTMENT_HEAD: ['VIEW_TENDERS', 'EVALUATE_BIDS', 'VIEW_REPORTS'],
      CFO: ['VIEW_TENDERS', 'APPROVE_AWARDS', 'VIEW_REPORTS'],
      VIEWER: ['VIEW_TENDERS']
    };
    this.permissions = rolePermissions[this.role] || [];
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate JWT token
userSchema.methods.generateAuthToken = function() {
  return jwt.sign(
    { 
      id: this._id, 
      employeeId: this.employeeId, 
      email: this.email,
      role: this.role,
      department: this.department 
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

// Generate refresh token
userSchema.methods.generateRefreshToken = function() {
  return jwt.sign(
    { id: this._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d' }
  );
};

// Check if password changed after JWT issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Increment failed login attempts
userSchema.methods.incrementLoginAttempts = async function() {
  // Reset if lock has expired
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $set: { failedLoginAttempts: 1 },
      $unset: { lockUntil: 1 }
    });
  }
  
  // Increment attempts
  const updates = { $inc: { failedLoginAttempts: 1 } };
  
  // Lock account if too many attempts
  if (this.failedLoginAttempts + 1 >= 5) {
    updates.$set = { lockUntil: Date.now() + 30 * 60 * 1000 }; // Lock for 30 minutes
  }
  
  return this.updateOne(updates);
};

// Reset failed login attempts
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $set: { failedLoginAttempts: 0 },
    $unset: { lockUntil: 1 }
  });
};

// Log audit action
userSchema.methods.logAction = async function(action, ipAddress, userAgent, details = {}) {
  this.auditLog.push({
    action,
    timestamp: new Date(),
    ipAddress,
    userAgent,
    details
  });
  
  // Keep only last 100 audit logs
  if (this.auditLog.length > 100) {
    this.auditLog = this.auditLog.slice(-100);
  }
  
  return this.save();
};

const User = mongoose.model('User', userSchema);

export default User;