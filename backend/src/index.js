require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const swaggerDocs = require('./config/swagger');
const errorHandler = require('./middleware/error');

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/users.routes');
const categoryRoutes = require('./routes/categories.routes');
const productRoutes = require('./routes/products.routes');
const supplierRoutes = require('./routes/suppliers.routes');
const purchaseRoutes = require('./routes/purchases.routes');
const saleRoutes = require('./routes/sales.routes');
const stockRoutes = require('./routes/stock.routes');
const reportRoutes = require('./routes/reports.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger Documentation
swaggerDocs(app);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/reports', reportRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running!' });
});

// Dashboard metrics endpoint
app.get('/api/metrics/summary', require('./middleware/auth'), async (req, res) => {
  try {
    const Product = require('./models/Product');
    const Sale = require('./models/Sale');
    
    // Calculate total stock value
    const products = await Product.find();
    const totalStockValue = products.reduce((sum, product) => {
      return sum + (product.stock * product.costPrice);
    }, 0);
    
    // Count low stock products
    const lowStockCount = products.filter(product => {
      const threshold = product.minStock || 5;
      return product.stock <= threshold;
    }).length;
    
    // Today's sales total
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todaysSales = await Sale.find({
      createdAt: { $gte: today, $lt: tomorrow }
    });
    
    const todaysSalesTotal = todaysSales.reduce((sum, sale) => sum + sale.total, 0);
    
    res.json({
      success: true,
      data: {
        totalStockValue: totalStockValue.toFixed(2),
        lowStockCount,
        todaysSalesTotal: todaysSalesTotal.toFixed(2)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Quick search endpoint
app.get('/api/metrics/search', require('./middleware/auth'), async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.json({ success: true, data: [] });
    }
    
    const Product = require('./models/Product');
    const products = await Product.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { sku: { $regex: q, $options: 'i' } }
      ]
    }).limit(10).populate('category', 'name');
    
    res.json({
      success: true,
      data: products.map(product => ({
        _id: product._id,
        name: product.name,
        sku: product.sku,
        stock: product.stock,
        category: product.category?.name,
        type: 'product'
      }))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Swagger docs available at http://localhost:${PORT}/api/docs`);
});
