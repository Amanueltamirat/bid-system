/**
 * Mock ERP Service
 * In production, replace with real ERP API calls.
 * Currently reads from the ERP* collections (mock ERP database).
 */
import ERPItem from '../models/ERPItem.js';
import ERPSupplier from '../models/ERPSupplier.js';
import ERPBudget from '../models/ERPBudget.js';
import ERPSyncLog from '../models/ERPSyncLog.js';

class ERPService {
  // ─── Items ───────────────────────────────────────────
  async getItemStock(itemCode) {
    const item = await ERPItem.findOne({ itemCode });
    if (!item) return null;
    return this._formatStock(item);
  }

  async getStockForItems(itemCodes = []) {
    const items = await ERPItem.find({ itemCode: { $in: itemCodes } });
    return items.map(i => this._formatStock(i));
  }

  async getAllItems() {
    return ERPItem.find({ isActive: true }).lean();
  }

  _formatStock(item) {
    return {
      itemCode: item.itemCode,
      itemName: item.itemName,
      currentStock: item.currentStock,
      reorderLevel: item.reorderLevel,
      maxLevel: item.maxLevel,
      minLevel: item.minLevel,
      unit: item.unit,
      warehouse: item.warehouse,
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate,
      lastPurchasePrice: item.lastPurchasePrice,
      averageCost: item.averageCost,
      needsReorder: item.currentStock <= item.reorderLevel,
      eligibleForTender: item.currentStock <= item.reorderLevel,
    };
  }

  // ─── Suppliers ────────────────────────────────────────
  async getSupplierByCode(supplierCode) {
    return ERPSupplier.findOne({ supplierCode });
  }

  async getSupplierByEmail(email) {
    return ERPSupplier.findOne({ email: email?.toLowerCase() });
  }

  async isSupplierApproved(email) {
    const supplier = await this.getSupplierByEmail(email);
    if (!supplier) return { approved: false, reason: 'Supplier not found in ERP' };
    if (supplier.status === 'BLACKLISTED') {
      return { approved: false, reason: 'Supplier is blacklisted in ERP' };
    }
    if (supplier.status !== 'APPROVED') {
      return { approved: false, reason: `Supplier status: ${supplier.status}` };
    }
    return { approved: true, supplier };
  }

  async getApprovedSuppliers() {
    return ERPSupplier.find({ status: 'APPROVED' }).lean();
  }

  // ─── Budgets ──────────────────────────────────────────
  async getDepartmentBudget(department, fiscalYear) {
    return ERPBudget.findOne({ department, fiscalYear });
  }

  async checkBudgetAvailability(department, amount) {
    const fiscalYear = new Date().getFullYear();
    const budget = await this.getDepartmentBudget(department, fiscalYear);
    if (!budget) return { available: true, reason: 'No budget record' };
    return {
      available: budget.available >= amount,
      available_amount: budget.available,
      requested: amount,
      reason: budget.available < amount
        ? `Insufficient budget. Available: $${budget.available.toLocaleString()}`
        : 'Budget OK',
    };
  }

  // ─── Purchase Order (write-back simulation) ───────────
  async pushPurchaseOrder(tender, winningBids) {
    // Simulate pushing to ERP
    const poNumber = `PO-${Date.now()}`;
    await ERPSyncLog.create({
      syncType: 'PURCHASE_ORDER',
      direction: 'PUSH',
      status: 'SUCCESS',
      recordsProcessed: winningBids.length,
      message: `PO ${poNumber} created for tender ${tender.tenderNumber}`,
      completedAt: new Date(),
    });
    return { success: true, poNumber };
  }
}

export default new ERPService();