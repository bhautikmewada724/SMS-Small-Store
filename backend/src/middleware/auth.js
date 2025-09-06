const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: 'Invalid token.'
    });
  }
};

const ownerOnly = (req, res, next) => {
  if (req.user.role !== 'owner') {
    return res.status(403).json({
      success: false,
      error: 'Access denied. Owner privileges required.'
    });
  }
  next();
};

const staffOrOwner = (req, res, next) => {
  if (!['owner', 'staff'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      error: 'Access denied. Staff or owner privileges required.'
    });
  }
  next();
};

module.exports = auth;
module.exports.ownerOnly = ownerOnly;
module.exports.staffOrOwner = staffOrOwner;
