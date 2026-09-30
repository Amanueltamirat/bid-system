import mongoose from 'mongoose';

const erpItemSchema = new mongoose.Schema({
  itemCode: { type: String, required: true, unique: true, trim: true },
  itemName: { type: String, required: true, trim: true },
  description: String,
  category: String,
  unit: { type: String, default: 'Piece' },

  // Inventory levels
  currentStock: { type: Number, default: 0 },
  reorderLevel: { type: Number, default: 0 },
  maxLevel: { type: Number, default: 0 },
  minLevel: { type: Number, default: 0 },

  // Location / Warehouse
  warehouse: { type: String, default: 'Main Store' },
  binLocation: String,

  // Batch / Expiry (for pharma)
  batchNumber: String,
  expiryDate: Date,

  // Pricing
  lastPurchasePrice: { type: Number, default: 0 },
  averageCost: { type: Number, default: 0 },

  // Status
  isActive: { type: Boolean, default: true },
  isConsumable: { type: Boolean, default: true },

  // ERP tracking
  erpItemId: String,
  lastSyncedAt: { type: Date, default: Date.now },
}, { timestamps: true });

erpItemSchema.index({ itemCode: 1 });
erpItemSchema.index({ itemName: 1 });
erpItemSchema.index({ currentStock: 1, reorderLevel: 1 });

// Virtual: needs reorder?
erpItemSchema.virtual('needsReorder').get(function() {
  return this.currentStock <= this.reorderLevel;
});

erpItemSchema.set('toJSON', { virtuals: true });
erpItemSchema.set('toObject', { virtuals: true });

export default mongoose.model('ERPItem', erpItemSchema);