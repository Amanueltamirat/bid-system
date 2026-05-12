import mongoose from 'mongoose';

const lineItemSchema = new mongoose.Schema({
  tenderItemId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'Tender item reference is required']
  },
  itemCode: {
    type: String,
    required: [true, 'Item code is required']
  },
  itemName: {
    type: String,
    required: [true, 'Item name is required']
  },
  unitPrice: {
    type: Number,
    required: [true, 'Unit price is required'],
    min: [0, 'Unit price cannot be negative']
  },
  currency: {
    type: String,
    default: 'USD'
  },
  taxRate: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  totalPrice: {
    type: Number,
    min: 0
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1']
  },
  manufacturer: {
    name: {
      type: String,
      required: [true, 'Manufacturer name is required']
    },
    country: {
      type: String,
      required: [true, 'Country of origin is required']
    },
    catalogNumber: String,
    website: String
  },
  technicalSpecs: {
    compliesWithTender: {
      type: Boolean,
      default: true
    },
    deviations: [String],
    equivalencyScore: {
      type: Number,
      min: 0,
      max: 100
    },
    detailedSpecs: mongoose.Schema.Types.Mixed
  },
  regulatoryInfo: {
    fdaRegistration: String,
    ceMarkNumber: String,
    isoCertificates: [String],
    sterilizationMethod: String,
    certificateUrls: [String],
    regulatoryBody: {
      type: String,
      enum: ['FDA', 'CE', 'MDR', 'PMDA', 'TGA', 'HC', 'OTHER']
    }
  },
  qualityMetrics: {
    shelfLife: {
      manufacturingDate: Date,
      expiryDate: Date,
      remainingMonths: Number,
      remainingPercent: Number,
      compliesWithRequirement: Boolean
    },
    warrantyMonths: {
      type: Number,
      min: 0,
      default: 12
    },
    defectRate: {
      type: Number,
      min: 0,
      max: 100
    },
    qualityCertifications: [String]
  },
  deliverySchedule: {
    leadTimeDays: {
      type: Number,
      required: [true, 'Lead time is required'],
      min: [0, 'Lead time cannot be negative']
    },
    deliveryTerms: {
      type: String,
      enum: ['EXW', 'FOB', 'CIF', 'DDP', 'DAP']
    },
    incoterms: String,
    partialDeliveryAllowed: {
      type: Boolean,
      default: false
    },
    shippingMethod: String,
    shippingOrigin: String
  },
  consignmentOption: {
    available: {
      type: Boolean,
      default: false
    },
    minStockLevel: Number,
    maxStockLevel: Number,
    replenishmentTime: Number,
    consignmentTerms: String
  },
  aiAnalysis: {
    complianceCheck: {
      passed: Boolean,
      score: Number,
      issues: [String]
    },
    equivalencyAnalysis: {
      isEquivalent: Boolean,
      matchPercentage: Number,
      criticalDifferences: [String],
      minorDifferences: [String]
    }
  }
});

const complianceDocumentSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['ISO_CERT', 'FDA_REG', 'CE_MARK', 'COA', 'COO', 'STERILIZATION', 'QUALITY_MANUAL', 'FINANCIAL_STATEMENT', 'OTHER'],
    required: true
  },
  name: {
    type: String,
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  fileSize: Number,
  mimeType: String,
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  verifiedByAI: {
    type: Boolean,
    default: false
  },
  aiConfidence: {
    type: Number,
    min: 0,
    max: 100
  },
  aiNotes: String,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date
});

const bidSchema = new mongoose.Schema({
  bidNumber: {
    type: String,
    unique: true
  },
  tender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tender',
    required: [true, 'Tender reference is required']
  },
  bidder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bidder',
    required: [true, 'Bidder reference is required']
  },
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: {
      values: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'TECHNICAL_APPROVED', 
               'FINANCIAL_APPROVED', 'AWARDED', 'REJECTED', 'WITHDRAWN'],
      message: '{VALUE} is not a valid status'
    },
    default: 'DRAFT'
  },
  lineItems: [lineItemSchema],
  totalBidValue: {
    type: Number,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  validityPeriod: {
    validUntil: {
      type: Date,
      required: [true, 'Bid validity period is required']
    },
    extensionPossible: {
      type: Boolean,
      default: false
    }
  },
  paymentTerms: {
    type: String,
    enum: ['100%_ADVANCE', 'LC_AT_SIGHT', '30_DAYS', '60_DAYS', '90_DAYS', 'CONSIGNMENT', 'OTHER']
  },
  complianceDocuments: [complianceDocumentSchema],
  technicalScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  financialScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  deliveryScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  complianceScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  totalWeightedScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  evaluationDetails: {
    technicalEvaluation: {
      score: Number,
      evaluator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      evaluatedAt: Date,
      comments: String
    },
    financialEvaluation: {
      score: Number,
      evaluator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      evaluatedAt: Date,
      comments: String
    },
    deliveryEvaluation: {
      score: Number,
      evaluator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      evaluatedAt: Date,
      comments: String
    },
    complianceEvaluation: {
      score: Number,
      evaluator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      evaluatedAt: Date,
      comments: String
    }
  },
  evaluationComments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    comment: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    category: {
      type: String,
      enum: [
        'GENERAL', 
        'TECHNICAL', 
        'FINANCIAL', 
        'COMPLIANCE', 
        'DELIVERY',
        'AWARD',
        'REJECT',
        'SHORTLIST',
        'CLARIFICATION'
      ]
    }
  }],
  aiAnalysis: {
    summary: String,
    strengths: [String],
    weaknesses: [String],
    riskLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH']
    },
    recommendation: {
      type: String,
      enum: ['SHORTLIST', 'AWARD', 'REJECT', 'REQUEST_CLARIFICATION', 'REVIEW']
    },
    recommendationReason: String,
    complianceFlags: [{
      item: String,
      issue: String,
      severity: {
        type: String,
        enum: ['INFO', 'WARNING', 'CRITICAL']
      },
      recommendation: String
    }],
    equivalencyAnalysis: [{
      tenderItem: String,
      bidderItem: String,
      matchPercentage: Number,
      notes: String
    }],
    financialAnalysis: {
      priceCompetitiveness: Number,
      marketComparison: {
        type: String,
        enum: ['BELOW_AVERAGE', 'AVERAGE', 'ABOVE_AVERAGE']
      },
      tco: Number
    },
    generatedAt: Date
  },
  awardDetails: {
    awardedAt: Date,
    awardedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    awardValue: Number,
    contractNumber: String,
    contractStartDate: Date,
    contractEndDate: Date,
    terms: String
  },
  auditTrail: [{
    action: {
      type: String,
      enum: [
    'CREATED', 'SUBMITTED', 'UPDATED', 'EVALUATED', 'SHORTLISTED', 
      'AWARDED', 'REJECTED', 'WITHDRAWN', 'DOCUMENT_UPLOADED',
      'BID_SUBMITTED', 'BID_WITHDRAWN', 'BID_EVALUATED',
      'AI_ANALYSIS_COMPLETED', 'COMPLIANCE_CHECKED',
      'SCORES_CALCULATED', 'STATUS_CHANGED'    
    ]

    },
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
  }],
  submittedAt: Date,
  lastModifiedAt: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
bidSchema.index({ tender: 1 });
bidSchema.index({ bidder: 1 });
bidSchema.index({ status: 1 });
bidSchema.index({ bidNumber: 1 });
bidSchema.index({ totalWeightedScore: -1 });
bidSchema.index({ submittedAt: -1 });

// Pre-save middleware to generate bid number
bidSchema.pre('save', async function(next) {
  if (this.isNew && !this.bidNumber) {
    const tender = await mongoose.model('Tender').findById(this.tender);
    if (tender) {
      const count = await mongoose.model('Bid').countDocuments({ tender: this.tender });
      this.bidNumber = `${tender.tenderNumber}/BID/${String(count + 1).padStart(3, '0')}`;
    }
  }
  
  // Calculate total bid value
  if (this.lineItems && this.lineItems.length > 0) {
    this.totalBidValue = this.lineItems.reduce((sum, item) => {
      const itemTotal = item.unitPrice * item.quantity * (1 + item.taxRate / 100);
      item.totalPrice = itemTotal;
      return sum + itemTotal;
    }, 0);
  }
  
  // Set submittedAt when status changes to SUBMITTED
  if (this.isModified('status') && this.status === 'SUBMITTED' && !this.submittedAt) {
    this.submittedAt = new Date();
  }
  
  this.lastModifiedAt = new Date();
  
  next();
});

// Calculate scores method
bidSchema.methods.calculateScores = async function() {
  const tender = await mongoose.model('Tender').findById(this.tender);
  if (!tender) return;
  
  // Technical Score
  const compliantItems = this.lineItems.filter(item => item.technicalSpecs.compliesWithTender);
  this.technicalScore = (compliantItems.length / this.lineItems.length) * 100;
  
  // Financial Score (lowest price gets 100)
  const bids = await mongoose.model('Bid').find({ tender: this.tender });
  const lowestBid = Math.min(...bids.map(b => b.totalBidValue));
  this.financialScore = lowestBid > 0 ? (lowestBid / this.totalBidValue) * 100 : 0;
  
  // Delivery Score
  const avgLeadTime = this.lineItems.reduce((sum, item) => sum + item.deliverySchedule.leadTimeDays, 0) / this.lineItems.length;
  const maxAcceptableLeadTime = 30;
  this.deliveryScore = Math.max(0, 100 - (avgLeadTime / maxAcceptableLeadTime) * 100);
  
  // Compliance Score
  const verifiedDocs = this.complianceDocuments.filter(doc => doc.verifiedByAI);
  this.complianceScore = this.complianceDocuments.length > 0 
    ? (verifiedDocs.length / this.complianceDocuments.length) * 100 
    : 0;
  
  // Total Weighted Score
  const weights = tender.evaluationCriteria;
  this.totalWeightedScore = 
    (this.technicalScore * weights.technicalWeight / 100) +
    (this.financialScore * weights.financialWeight / 100) +
    (this.deliveryScore * weights.deliveryWeight / 100) +
    (this.complianceScore * weights.complianceWeight / 100);
  
  return this.save();
};

// Add audit trail
bidSchema.methods.addAuditTrail = function(action, userId, ipAddress, details = {}) {
  this.auditTrail.push({
    action,
    user: userId,
    timestamp: new Date(),
    details,
    ipAddress
  });
  return this.save();
};

const Bid = mongoose.model('Bid', bidSchema);

export default Bid;