import mongoose from 'mongoose';

const erpSyncLogSchema = new mongoose.Schema({
  syncType: {
    type: String,
    enum: ['ITEMS', 'SUPPLIERS', 'BUDGETS', 'STOCK_LEVELS', 'PURCHASE_ORDER'],
    required: true,
  },
  direction: {
    type: String,
    enum: ['PULL', 'PUSH'],
    default: 'PULL',
  },
  status: {
    type: String,
    enum: ['SUCCESS', 'PARTIAL', 'FAILED'],
    default: 'SUCCESS',
  },
  recordsProcessed: { type: Number, default: 0 },
  recordsFailed: { type: Number, default: 0 },
  message: String,
  errorDetails: mongoose.Schema.Types.Mixed,
  startedAt: { type: Date, default: Date.now },
  completedAt: Date,
  triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export default mongoose.model('ERPSyncLog', erpSyncLogSchema);