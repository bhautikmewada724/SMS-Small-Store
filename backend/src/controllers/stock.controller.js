const StockAdjustment = require('../models/StockAdjustment');
const Product = require('../models/Product');
const { sendSuccess, sendCreated, sendError, sendBadRequest } = require('../utils/response');
const { getPagination, buildSortObject, getPaginationMeta } = require('../utils/pagination');

const getStockAdjustments = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, product, type } = req.query;
    const { page: pageNum, limit: limitNum, skip } = getPagination(page, limit);
    const sort = buildSortObject(sortBy, sortOrder);
    
    const filter = {};
    
    if (product) {
      filter.product = product;
    }
    
    if (type) {
      filter.type = type;
    }
    
    const adjustments = await StockAdjustment.find(filter)
      .populate('product', 'name sku')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await StockAdjustment.countDocuments(filter);
    const meta = getPaginationMeta(total, pageNum, limitNum);
    
    sendSuccess(res, { adjustments, meta });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const createStockAdjustment = async (req, res) => {
  try {
    const { product, type, quantity, reason } = req.body;
    
    if (!product || !type || !quantity || !reason) {
      return sendBadRequest(res, 'Product, type, quantity, and reason are required');
    }
    
    if (!['increase', 'decrease'].includes(type)) {
      return sendBadRequest(res, 'Type must be either increase or decrease');
    }
    
    const productDoc = await Product.findById(product);
    if (!productDoc) {
      return sendBadRequest(res, 'Product not found');
    }
    
    // Check if decrease doesn't result in negative stock
    if (type === 'decrease' && productDoc.stock < quantity) {
      return sendBadRequest(res, `Cannot decrease stock. Current stock: ${productDoc.stock}, Requested decrease: ${quantity}`);
    }
    
    const adjustment = new StockAdjustment({
      product,
      type,
      quantity,
      reason
    });
    
    await adjustment.save();
    
    // Update product stock
    const stockDelta = type === 'increase' ? quantity : -quantity;
    await Product.findByIdAndUpdate(
      product,
      { $inc: { stock: stockDelta } }
    );
    
    await adjustment.populate('product', 'name sku');
    
    sendCreated(res, { adjustment }, 'Stock adjustment created successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  getStockAdjustments,
  createStockAdjustment
};
