import MasterItem from '../models/MasterItem.js';
import mongoose from 'mongoose';
import erpService from '../services/erp.service.js';
import ERPItem from '../models/ERPItem.js'

// @desc    Get all master items (with optional department filter)
// @route   GET /api/master-items?department=Pharmacy
export const getMasterItems = async (req, res) => {
  try {
    const { department, search, category } = req.query;
    const filter = { isActive: true };

    if (department) {
      filter.departments = department;
    }

    if (category) {
      filter.category = category;
    }

    if (search) {
      filter.$or = [
        { itemName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await MasterItem.find(filter).sort('itemName');
    res.json({ success: true, data: items });
  } catch (error) {
    console.error('Get master items error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get a single master item
// @route   GET /api/master-items/:id
export const getMasterItem = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid ID' });
    }
    const item = await MasterItem.findById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a master item
// @route   POST /api/master-items
export const createMasterItem = async (req, res) => {
  try {
    const { itemName, description, category, unit, departments, isActive } = req.body;

    // departments should be an array
    if (departments && !Array.isArray(departments)) {
      return res.status(400).json({ success: false, message: 'departments must be an array' });
    }

    const item = await MasterItem.create({
      itemName,
      description,
      category,
      unit,
      departments: departments || [],
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({ success: true, data: item, message: 'Master item created' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Item name already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a master item
// @route   PUT /api/master-items/:id
export const updateMasterItem = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Ensure departments is array if provided
    if (updates.departments && !Array.isArray(updates.departments)) {
      return res.status(400).json({ success: false, message: 'departments must be an array' });
    }

    const item = await MasterItem.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    res.json({ success: true, data: item, message: 'Master item updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a master item
// @route   DELETE /api/master-items/:id
export const deleteMasterItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await MasterItem.findByIdAndDelete(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    res.json({ success: true, message: 'Master item deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get list of distinct departments
// @route   GET /api/master-items/departments
export const getDepartments = async (req, res) => {
  try {
    const departments = await MasterItem.distinct('departments');
    res.json({ success: true, data: departments.filter(Boolean) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
;

// GET /api/master-items/with-stock?department=PHARMACY

export const getMasterItemsWithStock = async (req, res) => {
  try {
    const { department, search } = req.query;
    const filter = { isActive: true };
    if (department) filter.departments = department;
    if (search) filter.itemName = { $regex: search, $options: 'i' };

    const masterItems = await MasterItem.find(filter).lean();

    // ─── Fetch ALL ERP items (simple and reliable for mock) ───
    const allERPItems = await ERPItem.find({}).lean();

    // Build two maps for fast lookup
    const byCode = {};
    const byName = {};
    allERPItems.forEach(e => {
      if (e.itemCode) byCode[e.itemCode] = e;
      if (e.itemName) byName[e.itemName.toLowerCase().trim()] = e;
    });

    // Enrich
    const enriched = masterItems.map(item => {
      // 1) try itemCode
      let stock = item.itemCode ? byCode[item.itemCode] : null;

      // 2) fallback by itemName (case-insensitive, trimmed)
      if (!stock && item.itemName) {
        stock = byName[item.itemName.toLowerCase().trim()];
      }

      return {
        ...item,
        stock: stock ? {
          currentStock: stock.currentStock,
          reorderLevel: stock.reorderLevel,
          maxLevel: stock.maxLevel,
          unit: stock.unit,
          warehouse: stock.warehouse,
          needsReorder: stock.currentStock <= stock.reorderLevel,
        } : null,
        eligibleForTender: stock ? stock.currentStock <= stock.reorderLevel : true,
      };
    });

    res.json({ success: true, data: enriched });
  } catch (err) {
    console.error('getMasterItemsWithStock error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};