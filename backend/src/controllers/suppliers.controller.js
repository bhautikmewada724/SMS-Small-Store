const Supplier = require('../models/Supplier');
const { sendSuccess, sendCreated, sendError, sendNotFound, sendBadRequest } = require('../utils/response');
const { getPagination, buildSortObject, buildSearchFilter, getPaginationMeta } = require('../utils/pagination');

const getSuppliers = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, q } = req.query;
    const { page: pageNum, limit: limitNum, skip } = getPagination(page, limit);
    const sort = buildSortObject(sortBy, sortOrder);
    const searchFilter = buildSearchFilter(q, ['name', 'email', 'phone']);
    
    const filter = { ...searchFilter };
    
    const suppliers = await Supplier.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await Supplier.countDocuments(filter);
    const meta = getPaginationMeta(total, pageNum, limitNum);
    
    sendSuccess(res, { suppliers, meta });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    
    if (!supplier) {
      return sendNotFound(res, 'Supplier not found');
    }
    
    sendSuccess(res, { supplier });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const createSupplier = async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    
    if (!name) {
      return sendBadRequest(res, 'Supplier name is required');
    }
    
    const supplier = new Supplier({
      name,
      email,
      phone,
      address
    });
    
    await supplier.save();
    
    sendCreated(res, { supplier }, 'Supplier created successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const updateSupplier = async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    const updateData = {};
    
    if (name) {
      updateData.name = name;
    }
    if (email !== undefined) {
      updateData.email = email;
    }
    if (phone !== undefined) {
      updateData.phone = phone;
    }
    if (address !== undefined) {
      updateData.address = address;
    }
    
    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!supplier) {
      return sendNotFound(res, 'Supplier not found');
    }
    
    sendSuccess(res, { supplier }, 'Supplier updated successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    
    if (!supplier) {
      return sendNotFound(res, 'Supplier not found');
    }
    
    sendSuccess(res, null, 'Supplier deleted successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier
};
