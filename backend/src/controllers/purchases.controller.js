const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const { sendSuccess, sendCreated, sendError, sendNotFound, sendBadRequest } = require('../utils/response');
const { getPagination, buildSortObject, getPaginationMeta } = require('../utils/pagination');

const getPurchases = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, supplier, from, to } = req.query;
    const { page: pageNum, limit: limitNum, skip } = getPagination(page, limit);
    const sort = buildSortObject(sortBy, sortOrder);
    
    const filter = {};
    
    if (supplier) {
      filter.supplier = supplier;
    }
    
    if (from || to) {
      filter.createdAt = {};
      if (from) {
        filter.createdAt.$gte = new Date(from);
      }
      if (to) {
        filter.createdAt.$lte = new Date(to);
      }
    }
    
    const purchases = await Purchase.find(filter)
      .populate('supplier', 'name')
      .populate('items.product', 'name sku')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await Purchase.countDocuments(filter);
    const meta = getPaginationMeta(total, pageNum, limitNum);
    
    sendSuccess(res, { purchases, meta });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getPurchase = async (req, res) => {
  try {
    const purchase = await Purchase.findById(req.params.id)
      .populate('supplier', 'name email phone address')
      .populate('items.product', 'name sku unit');
    
    if (!purchase) {
      return sendNotFound(res, 'Purchase not found');
    }
    
    sendSuccess(res, { purchase });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const createPurchase = async (req, res) => {
  try {
    const { supplier, items, discount = 0, tax = 0 } = req.body;
    
    if (!supplier || !items || !items.length) {
      return sendBadRequest(res, 'Supplier and items are required');
    }
    
    // Calculate total
    let subtotal = 0;
    for (const item of items) {
      if (!item.product || !item.quantity || !item.unitCost) {
        return sendBadRequest(res, 'Each item must have product, quantity, and unitCost');
      }
      subtotal += item.quantity * item.unitCost;
    }
    
    const discountAmount = discount || 0;
    const taxAmount = (subtotal - discountAmount) * (tax / 100);
    const total = subtotal - discountAmount + taxAmount;
    
    const purchase = new Purchase({
      supplier,
      items,
      discount: discountAmount,
      tax,
      total
    });
    
    await purchase.save();
    
    // Update product stock
    for (const item of items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: item.quantity } }
      );
    }
    
    await purchase.populate(['supplier', 'items.product']);
    
    sendCreated(res, { purchase }, 'Purchase created successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const updatePurchase = async (req, res) => {
  try {
    const { supplier, items, discount, tax } = req.body;
    
    const existingPurchase = await Purchase.findById(req.params.id);
    if (!existingPurchase) {
      return sendNotFound(res, 'Purchase not found');
    }
    
    // Revert previous stock changes
    for (const item of existingPurchase.items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: -item.quantity } }
      );
    }
    
    // Calculate new total
    let subtotal = 0;
    for (const item of items) {
      subtotal += item.quantity * item.unitCost;
    }
    
    const discountAmount = discount || 0;
    const taxAmount = (subtotal - discountAmount) * (tax / 100);
    const total = subtotal - discountAmount + taxAmount;
    
    const purchase = await Purchase.findByIdAndUpdate(
      req.params.id,
      {
        supplier,
        items,
        discount: discountAmount,
        tax,
        total
      },
      { new: true, runValidators: true }
    ).populate(['supplier', 'items.product']);
    
    // Apply new stock changes
    for (const item of items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: item.quantity } }
      );
    }
    
    sendSuccess(res, { purchase }, 'Purchase updated successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const deletePurchase = async (req, res) => {
  try {
    const purchase = await Purchase.findById(req.params.id);
    
    if (!purchase) {
      return sendNotFound(res, 'Purchase not found');
    }
    
    // Revert stock changes
    for (const item of purchase.items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: -item.quantity } }
      );
    }
    
    await Purchase.findByIdAndDelete(req.params.id);
    
    sendSuccess(res, null, 'Purchase deleted successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  getPurchases,
  getPurchase,
  createPurchase,
  updatePurchase,
  deletePurchase
};
