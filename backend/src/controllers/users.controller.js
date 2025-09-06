const User = require('../models/User');
const { sendSuccess, sendCreated, sendError, sendNotFound, sendBadRequest } = require('../utils/response');
const { getPagination, buildSortObject, buildSearchFilter, getPaginationMeta } = require('../utils/pagination');

const getUsers = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, q } = req.query;
    const { page: pageNum, limit: limitNum, skip } = getPagination(page, limit);
    const sort = buildSortObject(sortBy, sortOrder);
    const searchFilter = buildSearchFilter(q, ['name', 'email']);
    
    const filter = { ...searchFilter };
    
    const users = await User.find(filter)
      .select('-password')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await User.countDocuments(filter);
    const meta = getPaginationMeta(total, pageNum, limitNum);
    
    sendSuccess(res, { users, meta });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return sendNotFound(res, 'User not found');
    }
    
    sendSuccess(res, { user });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const updateUser = async (req, res) => {
  try {
    // Only owner can change roles
    if (req.body.role && req.user?.role !== 'owner') {
      return res.status(403).json({ success: false, error: 'Only owner can change roles' });
    }
    
    const { name, email, role } = req.body;
    const updateData = {};
    
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (role) updateData.role = role;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!user) {
      return sendNotFound(res, 'User not found');
    }
    
    sendSuccess(res, { user }, 'User updated successfully');
  } catch (error) {
    if (error.code === 11000) {
      return sendBadRequest(res, 'Email already exists');
    }
    sendError(res, 500, error.message);
  }
};

const deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    
    if (!user) {
      return sendNotFound(res, 'User not found');
    }
    
    sendSuccess(res, null, 'User deleted successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  getUsers,
  getUser,
  updateUser,
  deleteUser
};
