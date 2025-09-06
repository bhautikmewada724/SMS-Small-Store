const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category is required']
  },
  unit: {
    type: String,
    required: [true, 'Unit is required'],
    trim: true
  },
  costPrice: {
    type: Number,
    required: [true, 'Cost price is required'],
    min: 0
  },
  sellingPrice: {
    type: Number,
    required: [true, 'Selling price is required'],
    min: 0
  },
  stock: {
    type: Number,
    default: 0,
    min: 0
  },
  supplier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    default: null
  },
  sku: {
    type: String,
    trim: true,
    sparse: true
  },
  batch: {
    type: String,
    trim: true
  },
  expiryDate: {
    type: Date
  },
  minStock: {
    type: Number,
    default: 5,
    min: 0
  }
}, {
  timestamps: true
});

productSchema.index({ name: 'text', sku: 'text' });

module.exports = mongoose.model('Product', productSchema);
