import mongoose from'mongoose';

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: [
      'USER_LOGIN', 'USER_LOGOUT', 'USER_CREATED', 'USER_UPDATED', 'USER_DELETED',
      'TENDER_CREATED', 'TENDER_UPDATED', 'TENDER_PUBLISHED', 'TENDER_CANCELLED', 'TENDER_AWARDED',
      'BID_SUBMITTED', 'BID_UPDATED', 'BID_EVALUATED', 'BID_AWARDED', 'BID_REJECTED',
      'DOCUMENT_UPLOADED', 'DOCUMENT_DOWNLOADED', 'DOCUMENT_DELETED',
      'COMMITTEE_VOTE', 'EVALUATION_COMPLETED',
      'SETTINGS_CHANGED', 'REPORT_GENERATED', 'DATA_EXPORTED',
      'AI_ANALYSIS_GENERATED', 'COMPLIANCE_CHECK',
      'PERMISSION_CHANGED', 'ROLE_CHANGED',
      'SYSTEM_ERROR', 'SECURITY_ALERT'
    ]
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  userEmail: String,
  userName: String,
  userRole: String,
  ipAddress: String,
  userAgent: String,
  method: String,
  endpoint: String,
  statusCode: Number,
  responseTime: Number,
  entityType: {
    type: String,
    enum: ['USER', 'TENDER', 'BID', 'BIDDER', 'DOCUMENT', 'SETTINGS', 'REPORT', 'SYSTEM']
  },
  entityId: mongoose.Schema.Types.ObjectId,
  entityName: String,
  changes: {
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
    fields: [String]
  },
  details: mongoose.Schema.Types.Mixed,
  severity: {
    type: String,
    enum: ['INFO', 'WARNING', 'ERROR', 'CRITICAL'],
    default: 'INFO'
  },
  metadata: {
    browser: String,
    os: String,
    device: String,
    location: String
  },
  sessionId: String,
  requestId: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ userId: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });
auditLogSchema.index({ severity: 1 });
auditLogSchema.index({ ipAddress: 1 });

// Static method to log an event
auditLogSchema.statics.log = async function(data) {
  try {
    const log = new this(data);
    await log.save();
    return log;
  } catch (error) {
    console.error('Failed to create audit log:', error);
    return null;
  }
};

// Static method to get user activity
auditLogSchema.statics.getUserActivity = async function(userId, limit = 50) {
  return this.find({ userId })
    .sort({ timestamp: -1 })
    .limit(limit);
};

// Static method to get entity history
auditLogSchema.statics.getEntityHistory = async function(entityType, entityId) {
  return this.find({ entityType, entityId })
    .sort({ timestamp: -1 });
};

// Static method to get security alerts
auditLogSchema.statics.getSecurityAlerts = async function(startDate, endDate) {
  const query = {
    severity: { $in: ['WARNING', 'ERROR', 'CRITICAL'] },
    timestamp: {}
  };
  
  if (startDate) query.timestamp.$gte = startDate;
  if (endDate) query.timestamp.$lte = endDate;
  
  return this.find(query).sort({ timestamp: -1 });
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;