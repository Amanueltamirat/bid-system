import ERPItem from '../models/ERPItem.js';
import ERPSupplier from '../models/ERPSupplier.js';
import ERPBudget from '../models/ERPBudget.js';
import ERPSyncLog from '../models/ERPSyncLog.js';
import erpService from '../services/erp.service.js';

// GET /api/erp/items
export const getERPItems = async (req, res) => {
  try {
    const { search, category, needsReorder } = req.query;
    const filter = { isActive: true };
    if (category) filter.category = category;
    if (search) filter.$or = [
      { itemName: { $regex: search, $options: 'i' } },
      { itemCode: { $regex: search, $options: 'i' } },
    ];
    if (needsReorder === 'true') filter.$expr = { $lte: ['$currentStock', '$reorderLevel'] };

    const items = await ERPItem.find(filter).sort('itemName');
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/erp/items/:code
export const getERPItemByCode = async (req, res) => {
  const item = await ERPItem.findOne({ itemCode: req.params.code });
  if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
  res.json({ success: true, data: item });
};

// POST /api/erp/items/stock-batch
export const getStockBatch = async (req, res) => {
  const { itemCodes = [] } = req.body;
  const stock = await erpService.getStockForItems(itemCodes);
  res.json({ success: true, data: stock });
};

// GET /api/erp/suppliers
export const getERPSuppliers = async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;
  const suppliers = await ERPSupplier.find(filter).sort('companyName');
  res.json({ success: true, data: suppliers });
};

// POST /api/erp/suppliers/verify
export const verifySupplier = async (req, res) => {
  const { email, supplierCode } = req.body;
  let supplier;
  if (supplierCode) supplier = await ERPSupplier.findOne({ supplierCode });
  else if (email) supplier = await ERPSupplier.findOne({ email: email.toLowerCase() });

  if (!supplier) return res.json({ success: true, data: { approved: false, reason: 'Not in ERP' } });
  if (supplier.status === 'BLACKLISTED') {
    return res.json({ success: true, data: { approved: false, reason: 'Blacklisted', supplier } });
  }
  if (supplier.status !== 'APPROVED') {
    return res.json({ success: true, data: { approved: false, reason: `Status: ${supplier.status}`, supplier } });
  }
  res.json({ success: true, data: { approved: true, supplier } });
};

// GET /api/erp/budgets
export const getERPBudgets = async (req, res) => {
  const { department, fiscalYear } = req.query;
  const filter = {};
  if (department) filter.department = department;
  if (fiscalYear) filter.fiscalYear = Number(fiscalYear);
  const budgets = await ERPBudget.find(filter);
  res.json({ success: true, data: budgets });
};

// POST /api/erp/budgets/check
export const checkBudget = async (req, res) => {
  const { department, amount } = req.body;
  const result = await erpService.checkBudgetAvailability(department, amount);
  res.json({ success: true, data: result });
};

// GET /api/erp/sync-logs
export const getSyncLogs = async (req, res) => {
  const logs = await ERPSyncLog.find().sort('-createdAt').limit(100);
  res.json({ success: true, data: logs });
};