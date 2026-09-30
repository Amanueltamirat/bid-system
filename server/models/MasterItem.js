import mongoose from 'mongoose';

const masterItemSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      enum: [
        'MEDICAL_DEVICE',
        'PHARMACEUTICAL',
        'SURGICAL_SUPPLY',
        'IMPLANT',
        'DIAGNOSTIC',
        'CONSUMABLE',
        'EQUIPMENT',
        'GENERAL',
      ],
      default: 'GENERAL',
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      trim: true,
      default: 'Piece',
    },
    // ⚠️ Array of department names (item can appear in multiple departments)
    departments: [
      {
        type: String,
        trim: true,
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    itemCode: { type: String, trim: true, index: true },
  },
  { timestamps: true }
);

// Index for fast filtering by department
masterItemSchema.index({ departments: 1 });
masterItemSchema.index({ itemName: 1 });

const MasterItem = mongoose.model('MasterItem', masterItemSchema);
export default MasterItem;