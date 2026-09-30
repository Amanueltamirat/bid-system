import mongoose from 'mongoose';

const erpBudgetSchema = new mongoose.Schema({
  department: { type: String, required: true },
  fiscalYear: { type: Number, required: true },

  annualBudget: { type: Number, default: 0 },
  committed: { type: Number, default: 0 },    // approved POs
  spent: { type: Number, default: 0 },         // invoiced / paid
  available: { type: Number, default: 0 },     // annualBudget - committed - spent

  costCenter: String,
  currency: { type: String, default: 'USD' },
  notes: String,
}, { timestamps: true });

erpBudgetSchema.index({ department: 1, fiscalYear: 1 }, { unique: true });

erpBudgetSchema.pre('save', function(next) {
  this.available = (this.annualBudget || 0) - (this.committed || 0) - (this.spent || 0);
  next();
});

export default mongoose.model('ERPBudget', erpBudgetSchema);