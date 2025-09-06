const Category = require('../models/Category');
const { sendSuccess, sendCreated, sendError, sendNotFound, sendBadRequest } = require('../utils/response');
const { getPagination, buildSortObject, buildSearchFilter, getPaginationMeta } = require('../utils/pagination');

const getCategories = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, q } = req.query;
    const { page: pageNum, limit: limitNum, skip } = getPagination(page, limit);
    const sort = buildSortObject(sortBy, sortOrder);
    const searchFilter = buildSearchFilter(q, ['name']);
    
    const filter = { ...searchFilter };
    
    const categories = await Category.find(filter)
      .populate('parentCategory', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await Category.countDocuments(filter);
    const meta = getPaginationMeta(total, pageNum, limitNum);
    
    sendSuccess(res, { categories, meta });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id).populate('parentCategory', 'name');
    
    if (!category) {
      return sendNotFound(res, 'Category not found');
    }
    
    sendSuccess(res, { category });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, parentCategory } = req.body;
    
    if (!name) {
      return sendBadRequest(res, 'Category name is required');
    }
    
    const category = new Category({
      name,
      parentCategory: parentCategory || null
    });
    
    await category.save();
    await category.populate('parentCategory', 'name');
    
    sendCreated(res, { category }, 'Category created successfully');
  } catch (error) {
    if (error.code === 11000) {
      return sendBadRequest(res, 'Category name already exists');
    }
    sendError(res, 500, error.message);
  }
};

const updateCategory = async (req, res) => {
  try {
    const { name, parentCategory } = req.body;
    const updateData = {};
    
    if (name) {
      updateData.name = name;
    }
    if (parentCategory !== undefined) {
      updateData.parentCategory = parentCategory || null;
    }
    
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('parentCategory', 'name');
    
    if (!category) {
      return sendNotFound(res, 'Category not found');
    }
    
    sendSuccess(res, { category }, 'Category updated successfully');
  } catch (error) {
    if (error.code === 11000) {
      return sendBadRequest(res, 'Category name already exists');
    }
    sendError(res, 500, error.message);
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    
    if (!category) {
      return sendNotFound(res, 'Category not found');
    }
    
    sendSuccess(res, null, 'Category deleted successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
};
