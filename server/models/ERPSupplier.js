import mongoose from 'mongoose';

const erpSupplierSchema = new mongoose.Schema({
  supplierCode: { type: String, required: true, unique: true, trim: true },
  companyName: { type: String, required: true, trim: true },
  legalName: String,
  taxId: String,
  registrationNumber: String,

  // Status in ERP
  status: {
    type: String,
    enum: ['APPROVED', 'PENDING', 'SUSPENDED', 'BLACKLISTED', 'INACTIVE'],
    default: 'PENDING',
  },

  // Contact
  email: String,
  phone: String,
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String,
  },

  // Category / Scope
  categories: [String],  // e.g. ['PHARMACEUTICAL', 'SURGICAL_SUPPLY']

  // Financial
  paymentTerms: {
  type: String,
  enum: [
    '100%_ADVANCE',
    '15_DAYS',
    '30_DAYS',
    '45_DAYS',
    '60_DAYS',
    '90_DAYS',
    'LC_AT_SIGHT',
    'CONSIGNMENT',
    'OTHER',
  ],
  default: '30_DAYS',
},
  currency: { type: String, default: 'BIRR' },
  creditLimit: { type: Number, default: 0 },

  // Performance
  rating: { type: Number, min: 0, max: 5, default: 0 },
  onTimeDeliveryRate: { type: Number, default: 0 }, // percentage
  qualityScore: { type: Number, default: 0 },

  // Blacklist
  blacklistReason: String,
  blacklistedAt: Date,
  blacklistedBy: String,

  // ERP tracking
  erpSupplierId: String,
  lastSyncedAt: { type: Date, default: Date.now },
}, { timestamps: true });

erpSupplierSchema.index({ supplierCode: 1 });
erpSupplierSchema.index({ companyName: 1 });
erpSupplierSchema.index({ status: 1 });

export default mongoose.model('ERPSupplier', erpSupplierSchema);