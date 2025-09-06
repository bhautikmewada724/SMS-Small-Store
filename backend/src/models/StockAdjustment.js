const mongoose = require('mongoose');

const stockAdjustmentSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product is required']
  },
  type: {
    type: String,
    enum: ['increase', 'decrease'],
    required: [true, 'Adjustment type is required']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: 1
  },
  reason: {
    type: String,
    required: [true, 'Reason is required'],
    trim: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('StockAdjustment', stockAdjustmentSchema);
