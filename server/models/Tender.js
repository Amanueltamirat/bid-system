import mongoose from 'mongoose';


const tenderItemSchema = new mongoose.Schema({
  itemCode: {
    type: String,
    required: [true, 'Item code is required']
  },
  itemName: {
    type: String,
    required: [true, 'Item name is required']
  },
  description: String,
  category: {
    type: String,
    enum: ['MEDICAL_DEVICE', 'PHARMACEUTICAL', 
      'SURGICAL_SUPPLY', 'IMPLANT', 'DIAGNOSTIC', 
      'CONSUMABLE', 'EQUIPMENT', 'GENERAL'],
    required: [true, 'Category is required']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1']
  },
  unit: {
    type: String,
    required: [true, 'Unit is required']
  },
  specifications: {
    technical: String,
    regulatory: [String],
    sterility: {
      type: String,
      enum: ['STERILE', 'NON_STERILE', 'STERILIZABLE']
    },
    coldChain: {
      required: Boolean,
      minTemp: Number,
      maxTemp: Number
    },
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
      weight: Number,
      unit: String
    }
  },
  regulatoryRequirements: {
    fdaClass: {
      type: String,
      enum: ['CLASS_I', 'CLASS_II', 'CLASS_III', 'NOT_APPLICABLE']
    },
    ceMarkRequired: Boolean,
    isoStandard: [String],
    umnsCode: String,
    additionalCertifications: [String]
  },
  shelfLifeRequirement: {
    minRemainingMonths: {
      type: Number,
      default: 18
    },
    minRemainingPercent: {
      type: Number,
      default: 75
    }
  },
  estimatedBudget: {
    type: Number,
    required: [true, 'Estimated budget is required'],
    min: [0, 'Budget cannot be negative']
  },
  reorderLevel: Number,
  preferredBrands: [String],
  mandatoryRequirements: [String]
});

const tenderSchema = new mongoose.Schema({
  tenderNumber: {
    type: String,
    sparse: true,
    unique: true
    // required: true,
  },
  title: {
    type: String,
    required: [true, 'Tender title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    enum: ['PROCUREMENT', 'CARDIOLOGY', 'RADIOLOGY', 'SURGERY', 'EMERGENCY', 
           'PHARMACY', 'LABORATORY', 'PEDIATRICS', 'ONCOLOGY', 'NEUROLOGY', 
           'ORTHOPEDICS', 'ADMINISTRATION']
  },
  category: {
    type: String,
    enum: ['OPEN', 'LIMITED', 'SINGLE_SOURCE', 'EMERGENCY', 'FRAMEWORK'],
    default: 'OPEN'
  },
  status: {
    type: String,
    enum: ['DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'UNDER_EVALUATION', 
           'AWARDED', 'COMPLETED', 'CANCELLED', 'SUSPENDED'],
    default: 'DRAFT'
  },
  items: [tenderItemSchema],
  evaluationCriteria: {
    technicalWeight: {
      type: Number,
      min: 0,
      max: 100,
      default: 40
    },
    financialWeight: {
      type: Number,
      min: 0,
      max: 100,
      default: 40
    },
    deliveryWeight: {
      type: Number,
      min: 0,
      max: 100,
      default: 10
    },
    complianceWeight: {
      type: Number,
      min: 0,
      max: 100,
      default: 10
    }
  },
  timeline: {
    publishedDate: Date,
    clarificationStart: Date,
    clarificationEnd: Date,
    submissionDeadline: {
      type: Date,
      required: [true, 'Submission deadline is required']
    },
    openingDate: Date,
    evaluationStartDate: Date,
    evaluationEndDate: Date,
    awardDate: Date,
    contractStartDate: Date,
    contractEndDate: Date
  },
  documents: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ['TENDER_DOCUMENT', 'SPECIFICATION', 'DRAWING', 'TERMS', 'OTHER']
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    fileSize: Number,
    mimeType: String
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date,
  committeeMembers: [{
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  role: {
    type: String,
    enum: ['CHAIRPERSON', 'TECHNICAL_EXPERT', 'FINANCIAL_EXPERT', 'MEMBER'],
    default: 'MEMBER'
  },
  hasVoted: {
    type: Boolean,
    default: false
  },
  vote: {
    type: String,
    enum: ['APPROVE', 'REJECT', 'ABSTAIN', null],
    default: null
  },
  voteComments: {
    type: String,
    default: ''
  },
  votedAt: {
    type: Date,
    default: null
  },
  weight: {
    type: Number,
    default: 1
  }
}],
  budget: {
    totalEstimated: Number,
    currency: {
      type: String,
      default: 'USD'
    },
    approvedBudget: Number,
    actualSpend: Number
  },

  // awardDetails: {
  //   awardedBids: [{
  //     bid: {
  //       type: mongoose.Schema.Types.ObjectId,
  //       ref: 'Bid'
  //     },
  //     // items: [{
  //     //   itemCode: String,
  //     //   quantity: Number,
  //     //   unitPrice: Number,
  //     //   totalPrice: Number
  //     // }],
  //         items: [
  //     {
  //       itemCode: String,
  //       itemName: String,
  //       winner: String,
  //       unitPrice: Number,
  //       totalPrice: Number,
  //       bidId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bid' }
  //     }
  //   ],
  //     awardValue: Number
  //   }],
  //   totalAwardValue: Number,
  //   awardDate: Date,
  //   contractNumber: String
  // },
   awardDetails: {
    awardedBids: [{
      bid: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Bid'
      },
      bidderName: String,
      items: [{
        itemCode: String,
        itemName: String,
        quantity: Number, 
        unit: String,     
        unitPrice: Number,
        totalPrice: Number,
        manufacturer: String, 
        deliveryDays: Number  
      }],
      awardValue: Number
    }],
    totalAwardValue: Number,
    awardDate: Date,
    awardMethod: String, 
    contractNumber: String,
    itemWinners: [{
      itemCode: String,
      itemName: String,
      winner: String,
      unitPrice: Number,
      totalPrice: Number,
      bidId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bid' }
    }]
  },

  bidStatistics: {
    totalBids: {
      type: Number,
      default: 0
    },
    shortlistedBids: {
      type: Number,
      default: 0
    },
    technicalCompliantBids: {
      type: Number,
      default: 0
    },
    lowestBid: Number,
    highestBid: Number,
    averageBid: Number
  },
  aiAnalysis: {
    complexityScore: Number,
    riskLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH']
    },
    marketAnalysis: String,
    recommendations: [String],
    generatedAt: Date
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
  }],
  cancellationReason: String,
  notes: String
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
// tenderSchema.index({ tenderNumber: 1 });
tenderSchema.index({ status: 1 });
tenderSchema.index({ department: 1 });
tenderSchema.index({ 'timeline.submissionDeadline': 1 });
tenderSchema.index({ createdAt: -1 });
tenderSchema.index({ 'items.itemCode': 1 });

// Virtual for total estimated value
tenderSchema.virtual('totalEstimatedValue').get(function() {
  if (!this.items || !Array.isArray(this.items)) return 0;
  return this.items.reduce((sum, item) => sum + (item.estimatedBudget || 0), 0);
});

// Virtual for days remaining
tenderSchema.virtual('daysRemaining').get(function() {
  if (!this.timeline.submissionDeadline) return null;
  const days = Math.ceil((this.timeline.submissionDeadline - new Date()) / (1000 * 60 * 60 * 24));
  return Math.max(0, days);
});

// Virtual for isActive
tenderSchema.virtual('isActive').get(function() {
  return this.status === 'PUBLISHED' && 
         this.timeline.submissionDeadline > new Date();
});

// Virtual for bidCount - if you have this
tenderSchema.virtual('bidCount').get(function() {
  return this.bidStatistics?.totalBids || 0;
});

// Pre-save middleware to generate tender number
tenderSchema.pre('save', async function(next) {
  if (this.isNew && !this.tenderNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Tender').countDocuments();
    this.tenderNumber = `HOSP/${year}/TND/${String(count + 1).padStart(4, '0')}`;
  }
  
  // Calculate total estimated budget
  this.budget = this.budget || {};
  this.budget.totalEstimated = this.items.reduce((sum, item) => sum + (item.estimatedBudget || 0), 0);
  
  next();
});

// Validate evaluation criteria weights sum to 100
tenderSchema.pre('save', function(next) {
  const weights = this.evaluationCriteria;
  const total = weights.technicalWeight + weights.financialWeight + 
                weights.deliveryWeight + weights.complianceWeight;
  
  if (total !== 100) {
    next(new Error('Evaluation criteria weights must sum to 100%'));
  }
  next();
});

// Add audit trail
tenderSchema.methods.addAuditTrail = function(action, userId, ipAddress, details = {}) {
  this.auditTrail.push({
    action,
    user: userId,
    timestamp: new Date(),
    details,
    ipAddress
  });
  return this.save();
};

// Update bid statistics
// tenderSchema.methods.updateBidStatistics = async function() {
//   const Bid = mongoose.model('Bid');
//   const bids = await Bid.find({ tender: this._id });
  
//   const values = bids.map(b => b.totalBidValue).filter(v => v > 0);
  
//   this.bidStatistics = {
//     totalBids: bids.length,
//     shortlistedBids: bids.filter(b => b.status === 'SHORTLISTED').length,
//     technicalCompliantBids: bids.filter(b => b.technicalScore >= 80).length,
//     lowestBid: values.length > 0 ? Math.min(...values) : 0,
//     highestBid: values.length > 0 ? Math.max(...values) : 0,
//     averageBid: values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0
//   };
  
//   return this.save();
// };

tenderSchema.methods.updateBidStatistics = async function() {
  try {
    const Bid = mongoose.model('Bid');
    
    // Get all non-draft bids for this tender
    const bids = await Bid.find({ 
      tender: this._id, 
      status: { $ne: 'DRAFT' } 
    });

    const values = bids.map(b => b.totalBidValue).filter(v => v > 0);

    this.bidStatistics = {
      totalBids: bids.length,
      shortlistedBids: bids.filter(b => b.status === 'SHORTLISTED').length,
      technicalCompliantBids: bids.filter(b => b.technicalScore >= 80).length,
      lowestBid: values.length > 0 ? Math.min(...values) : 0,
      highestBid: values.length > 0 ? Math.max(...values) : 0,
      averageBid: values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0
    };

    await this.save();
    return this.bidStatistics;
  } catch (error) {
    console.error('Update bid statistics error:', error);
    throw error;
  }
};


tenderSchema.virtual('bidCount').get(function() {
  return this.bidStatistics?.totalBids || 0;
});

// Make sure toJSON includes virtuals
tenderSchema.set('toJSON', { virtuals: true });
tenderSchema.set('toObject', { virtuals: true });

const Tender = mongoose.model('Tender', tenderSchema);

export default Tender;