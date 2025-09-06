const Sale = require('../models/Sale');
const Product = require('../models/Product');
const { generateInvoicePDF } = require('../utils/pdf');
const { sendSuccess, sendCreated, sendError, sendNotFound, sendBadRequest } = require('../utils/response');
const { getPagination, buildSortObject, getPaginationMeta } = require('../utils/pagination');

const getSales = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, customer, from, to } = req.query;
    const { page: pageNum, limit: limitNum, skip } = getPagination(page, limit);
    const sort = buildSortObject(sortBy, sortOrder);
    
    const filter = {};
    
    if (customer) {
      filter.customerName = { $regex: customer, $options: 'i' };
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
    
    const sales = await Sale.find(filter)
      .populate('items.product', 'name sku')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await Sale.countDocuments(filter);
    const meta = getPaginationMeta(total, pageNum, limitNum);
    
    sendSuccess(res, { sales, meta });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getSale = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('items.product', 'name sku unit');
    
    if (!sale) {
      return sendNotFound(res, 'Sale not found');
    }
    
    sendSuccess(res, { sale });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const createSale = async (req, res) => {
  try {
    const { customerName, items, discount = 0, tax = 0 } = req.body;
    
    if (!items || !items.length) {
      return sendBadRequest(res, 'Items are required');
    }
    
    // Check stock availability
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return sendBadRequest(res, `Product not found: ${item.product}`);
      }
      if (product.stock < item.quantity) {
        return sendBadRequest(res, `Insufficient stock for product: ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`);
      }
    }
    
    // Calculate total
    let subtotal = 0;
    for (const item of items) {
      if (!item.product || !item.quantity || !item.unitPrice) {
        return sendBadRequest(res, 'Each item must have product, quantity, and unitPrice');
      }
      subtotal += item.quantity * item.unitPrice;
    }
    
    const discountAmount = discount || 0;
    const taxAmount = (subtotal - discountAmount) * (tax / 100);
    const total = subtotal - discountAmount + taxAmount;
    
    const sale = new Sale({
      customerName,
      items,
      discount: discountAmount,
      tax,
      total
    });
    
    await sale.save();
    
    // Update product stock
    for (const item of items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: -item.quantity } }
      );
    }
    
    await sale.populate('items.product');
    
    sendCreated(res, { sale }, 'Sale created successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const updateSale = async (req, res) => {
  try {
    const { customerName, items, discount, tax } = req.body;
    
    const existingSale = await Sale.findById(req.params.id);
    if (!existingSale) {
      return sendNotFound(res, 'Sale not found');
    }
    
    // Revert previous stock changes
    for (const item of existingSale.items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: item.quantity } }
      );
    }
    
    // Check new stock availability
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return sendBadRequest(res, `Product not found: ${item.product}`);
      }
      if (product.stock < item.quantity) {
        return sendBadRequest(res, `Insufficient stock for product: ${product.name}`);
      }
    }
    
    // Calculate new total
    let subtotal = 0;
    for (const item of items) {
      subtotal += item.quantity * item.unitPrice;
    }
    
    const discountAmount = discount || 0;
    const taxAmount = (subtotal - discountAmount) * (tax / 100);
    const total = subtotal - discountAmount + taxAmount;
    
    const sale = await Sale.findByIdAndUpdate(
      req.params.id,
      {
        customerName,
        items,
        discount: discountAmount,
        tax,
        total
      },
      { new: true, runValidators: true }
    ).populate('items.product');
    
    // Apply new stock changes
    for (const item of items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: -item.quantity } }
      );
    }
    
    sendSuccess(res, { sale }, 'Sale updated successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const deleteSale = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);
    
    if (!sale) {
      return sendNotFound(res, 'Sale not found');
    }
    
    // Revert stock changes
    for (const item of sale.items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: item.quantity } }
      );
    }
    
    await Sale.findByIdAndDelete(req.params.id);
    
    sendSuccess(res, null, 'Sale deleted successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getInvoice = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('items.product', 'name sku unit');
    
    if (!sale) {
      return sendNotFound(res, 'Sale not found');
    }
    
    const pdfBuffer = await generateInvoicePDF(sale);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${sale.invoiceNumber}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  getSales,
  getSale,
  createSale,
  updateSale,
  deleteSale,
  getInvoice
};
