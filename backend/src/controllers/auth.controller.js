const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendSuccess, sendCreated, sendError, sendBadRequest, sendUnauthorized } = require('../utils/response');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '60m' });
};

const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    // Validation
    if (!name || !email || !password) {
      return sendBadRequest(res, 'Name, email, and password are required');
    }
    
    if (password.length < 6) {
      return sendBadRequest(res, 'Password must be at least 6 characters long');
    }
    
    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendBadRequest(res, 'User with this email already exists');
    }
    
    // Create user
    const user = new User({
      name,
      email,
      password,
      role: role || 'staff'
    });
    
    await user.save();
    
    const token = generateToken(user._id);
    
    sendCreated(res, {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    }, 'User registered successfully');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Validation
    if (!email || !password) {
      return sendBadRequest(res, 'Email and password are required');
    }
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return sendUnauthorized(res, 'Invalid credentials');
    }
    
    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendUnauthorized(res, 'Invalid credentials');
    }
    
    const token = generateToken(user._id);
    
    sendSuccess(res, {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    }, 'Login successful');
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getProfile = async (req, res) => {
  try {
    sendSuccess(res, {
      user: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role
      }
    });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  register,
  login,
  getProfile
};
