const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0
  }
});

const saleSchema = new mongoose.Schema({
  customerName: {
    type: String,
    trim: true
  },
  items: [saleItemSchema],
  discount: {
    type: Number,
    default: 0,
    min: 0
  },
  tax: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  invoiceNumber: {
    type: String,
    unique: true
  }
}, {
  timestamps: true
});

// Auto-generate invoice number
saleSchema.pre('save', async function(next) {
  if (!this.invoiceNumber) {
    let invoiceNumber;
    let isUnique = false;
    let attempts = 0;
    
    while (!isUnique && attempts < 10) {
      const count = await mongoose.model('Sale').countDocuments();
      invoiceNumber = `INV-${String(count + 1 + attempts).padStart(6, '0')}`;
      
      const existing = await mongoose.model('Sale').findOne({ invoiceNumber });
      if (!existing) {
        isUnique = true;
      } else {
        attempts++;
      }
    }
    
    if (!isUnique) {
      const timestamp = Date.now();
      invoiceNumber = `INV-${timestamp}`;
    }
    
    this.invoiceNumber = invoiceNumber;
  }
  next();
});

module.exports = mongoose.model('Sale', saleSchema);
