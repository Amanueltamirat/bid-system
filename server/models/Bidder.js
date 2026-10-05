import mongoose from 'mongoose';

const bidderSchema = new mongoose.Schema({
  companyName: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true
  },
  user: {                       
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  approvalStatus: {
  type: String,
  enum: ['PENDING', 'APPROVED', 'REJECTED', null],
  default: null,
},
approvalNotes: { type: String, default: '' },
approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
approvedAt: { type: Date },

selfRegistered: { type: Boolean, default: false },
  registrationNumber: {
    type: String,
    required: [true, 'Registration number is required'],
    unique: true,
    trim: true
  },
  taxId: {
    type: String,
    trim: true
  },
  type: {
    type: String,
    enum: ['MANUFACTURER', 'DISTRIBUTOR', 'IMPORTER', 'SERVICE_PROVIDER', 'WHOLESALER'],
    required: [true, 'Bidder type is required']
  },
  contactInfo: {
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      postalCode: String
    },
    phone: String,
    email: {
      type: String,
      lowercase: true,
      trim: true
    },
    website: String
  },
  primaryContact: {
    name: {
      type: String,
      required: [true, 'Primary contact name is required']
    },
    position: String,
    email: {
      type: String,
      required: [true, 'Primary contact email is required']
    },
    phone: String
  },
  certifications: [{
    type: {
      type: String,
      enum: ['ISO_13485', 'ISO_9001', 'FDA_REGISTRATION', 'CE_MARK', 'GMP', 'OTHER']
    },
    number: String,
    issuedBy: String,
    issueDate: Date,
    expiryDate: Date,
    documentUrl: String,
    verified: {
      type: Boolean,
      default: false
    },
    verifiedAt: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  financialInfo: {
    annualTurnover: Number,
    creditRating: String,
    bankName: String,
    bankAccountNumber: String,
    bankGuaranteeAvailable: Boolean,
    taxClearanceCertificate: String
  },
  performanceHistory: {
    yearsInBusiness: Number,
    previousContracts: [{
      hospital: String,
      contractValue: Number,
      year: Number,
      description: String,
      performanceRating: {
        type: Number,
        min: 1,
        max: 5
      },
      referenceContact: String,
      referencePhone: String
    }],
    blacklisted: {
      type: Boolean,
      default: false
    },
    blacklistReason: String,
    blacklistedAt: Date,
    blacklistedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  categories: [{
    type: String,
    enum: ['MEDICAL_DEVICE', 'PHARMACEUTICAL', 'SURGICAL_SUPPLY', 'IMPLANT', 'DIAGNOSTIC', 'CONSUMABLE', 'EQUIPMENT']
  }],
  status: {
    type: String,
    enum: ['ACTIVE', 'INACTIVE', 'BLACKLISTED', 'PENDING_VERIFICATION', 'SUSPENDED'],
    default: 'PENDING_VERIFICATION'
  },
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  registrationDate: {
    type: Date,
    default: Date.now
  },
  lastActivityDate: Date,
  documents: [{
    _id:{
      type:mongoose.Schema.Types.ObjectId, auto: true
    },
    type: {
      type: String,
      enum: [ 'BUSINESS_LICENSE', 'ISO_CERT', 'FDA_REG', 'CE_MARK', 'COA',
           'COO', 'STERILIZATION', 'QUALITY_MANUAL', 'TAX_CERT',
           'BANK_STATEMENT', 'OTHER'],
      default: 'OTHER'
    },
    name: {
      type:String, 
      required:true
    },
    description:String,
    fileUrl:{
      type:String,
      required:true
    },
    publicId: String,
    fileSize:Number,
    mimeType:String,
    uploadedBy:{
      type:mongoose.Schema.Types.ObjectId, ref:'User'
    },
    uploadedAt: {
      type:Date,
      default:Date.now
    },
    isPublic:{
      type:Boolean,
      default:false
    },
    verified:{
      type:Boolean,
      default:false
    },
    verifiedBy:{
      type:mongoose.Schema.Types.ObjectId, ref:'User'
    },
    verifiedAt:Date,
    notes:String
  }],
  notes: String,
  rating: {
    averageScore: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    totalEvaluations: {
      type: Number,
      default: 0
    },
    onTimeDelivery: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    qualityScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    }
  },
  auditTrail: [{
    action: String,
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    details: mongoose.Schema.Types.Mixed,
    ipAddress: String
  }]
}, {
  timestamps: true
});

// Indexes
bidderSchema.index({ companyName: 1 });
bidderSchema.index({ registrationNumber: 1 });
bidderSchema.index({ status: 1 });
bidderSchema.index({ type: 1 });

// Virtual for average rating
bidderSchema.virtual('averageRating').get(function() {
  if (!this.performanceHistory.previousContracts.length) return 0;
  const sum = this.performanceHistory.previousContracts.reduce((acc, contract) => 
    acc + (contract.performanceRating || 0), 0);
  return sum / this.performanceHistory.previousContracts.length;
});

// Update rating
bidderSchema.methods.updateRating = async function() {
  const Bid = mongoose.model('Bid');
  const bids = await Bid.find({ 
    bidder: this._id, 
    status: { $in: ['AWARDED', 'COMPLETED'] } 
  });
  
  if (bids.length === 0) return;
  
  // Calculate rating based on bid evaluations
  const scores = bids.map(b => b.totalWeightedScore).filter(s => s > 0);
  this.rating = this.rating || {};
  this.rating.averageScore = scores.length > 0 
    ? (scores.reduce((a, b) => a + b, 0) / scores.length) / 20 // Convert to 5-star scale
    : 0;
  this.rating.totalEvaluations = bids.length;
  
  return this.save();
};

// Add audit trail
bidderSchema.methods.addAuditTrail = function(action, userId, ipAddress, details = {}) {
  this.auditTrail.push({
    action,
    user: userId,
    timestamp: new Date(),
    details,
    ipAddress
  });
  return this.save();
};

const Bidder = mongoose.model('Bidder', bidderSchema);

export default Bidder;