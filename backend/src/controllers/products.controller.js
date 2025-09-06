const Product = require('../models/Product');
const { sendSuccess, sendCreated, sendError, sendNotFound, sendBadRequest } = require('../utils/response');
const { getPagination, buildSortObject, buildSearchFilter, getPaginationMeta } = require('../utils/pagination');

const getProducts = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, q, category, lowStock } = req.query;
    const { page: pageNum, limit: limitNum, skip } = getPagination(page, limit);
    const sort = buildSortObject(sortBy, sortOrder);
    const searchFilter = buildSearchFilter(q, ['name', 'sku']);
    
    const filter = { ...searchFilter };
    
    if (category) {
      filter.category = category;
    }
    
    if (lowStock === 'true') {
      filter.$expr = {
        $lte: ['$stock', { $ifNull: ['$minStock', 5] }]
      };
    }
    
    const products = await Product.find(filter)
      .populate('category', 'name')
      .populate('supplier', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await Product.countDocuments(filter);
    const meta = getPaginationMeta(total, pageNum, limitNum);
    
    sendSuccess(res, { products, meta });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name')
      .populate('supplier', 'name');
    
    if (!product) {
      return sendNotFound(res, 'Product not found');
    }
    
    sendSuccess(res, { product });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const createProduct = async (req, res) => {
  try {
    const {
      name, category, unit, costPrice, sellingPrice,
      stock, supplier, sku, batch, expiryDate, minStock
    } = req.body;
    
    if (!name || !category || !unit || costPrice === undefined || sellingPrice === undefined) {
      return sendBadRequest(res, 'Name, category, unit, cost price, and selling price are required');
    }
    
    const product = new Product({
      name,
      category,
      unit,
      costPrice,
      sellingPrice,
      stock: stock || 0,
      supplier: supplier || null,
      sku,
      batch,
      expiryDate,
      minStock: minStock || 5
    });
    
    await product.save();
    await product.populate(['category', 'supplier']);
    
    sendCreated(res, { product }, 'Product created successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const updateProduct = async (req, res) => {
  try {
    // Block price edits if not owner
    if (req.user?.role !== 'owner') {
      if ('costPrice' in req.body) {
        delete req.body.costPrice;
      }
      if ('sellingPrice' in req.body) {
        delete req.body.sellingPrice;
      }
    }
    
    const {
      name, category, unit, costPrice, sellingPrice,
      stock, supplier, sku, batch, expiryDate, minStock
    } = req.body;
    
    const updateData = {};
    if (name) updateData.name = name;
    if (category) updateData.category = category;
    if (unit) updateData.unit = unit;
    if (costPrice !== undefined) updateData.costPrice = costPrice;
    if (sellingPrice !== undefined) updateData.sellingPrice = sellingPrice;
    if (stock !== undefined) updateData.stock = stock;
    if (supplier !== undefined) updateData.supplier = supplier || null;
    if (sku !== undefined) updateData.sku = sku;
    if (batch !== undefined) updateData.batch = batch;
    if (expiryDate !== undefined) updateData.expiryDate = expiryDate;
    if (minStock !== undefined) updateData.minStock = minStock;
    
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate(['category', 'supplier']);
    
    if (!product) {
      return sendNotFound(res, 'Product not found');
    }
    
    sendSuccess(res, { product }, 'Product updated successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    
    if (!product) {
      return sendNotFound(res, 'Product not found');
    }
    
    sendSuccess(res, null, 'Product deleted successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct
};
