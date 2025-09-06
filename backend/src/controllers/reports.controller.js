const Product = require('../models/Product');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const { generateInventoryCSV, generateSalesCSV, generatePurchasesCSV, generateProfitCSV } = require('../utils/csv');
const { generateReportPDF } = require('../utils/pdf');
const { sendSuccess, sendError, sendBadRequest } = require('../utils/response');

const getInventoryReport = async (req, res) => {
  try {
    const { format = 'json' } = req.query;
    
    const products = await Product.find()
      .populate('category', 'name')
      .populate('supplier', 'name')
      .sort({ name: 1 });
    
    if (format === 'csv') {
      const csv = generateInventoryCSV(products);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=inventory-report.csv');
      return res.send(csv);
    }
    
    if (format === 'pdf') {
      const headers = ['Name', 'SKU', 'Category', 'Stock', 'Cost Price', 'Selling Price'];
      const data = products.map(p => ({
        Name: p.name,
        SKU: p.sku || '',
        Category: p.category?.name || '',
        Stock: p.stock,
        'Cost Price': `$${p.costPrice.toFixed(2)}`,
        'Selling Price': `$${p.sellingPrice.toFixed(2)}`
      }));
      
      const pdfBuffer = await generateReportPDF('Inventory Report', data, headers);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=inventory-report.pdf');
      return res.send(pdfBuffer);
    }
    
    sendSuccess(res, { products });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getSalesReport = async (req, res) => {
  try {
    const { format = 'json', from, to, product, customer } = req.query;
    
    const filter = {};
    
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }
    
    if (customer) {
      filter.customerName = { $regex: customer, $options: 'i' };
    }
    
    if (product) {
      filter['items.product'] = product;
    }
    
    const sales = await Sale.find(filter)
      .populate('items.product', 'name sku')
      .sort({ createdAt: -1 });
    
    // Add calculated fields for CSV/PDF
    const salesWithCalc = sales.map(sale => {
      const subtotal = sale.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
      return {
        ...sale.toObject(),
        subtotal
      };
    });
    
    if (format === 'csv') {
      const csv = generateSalesCSV(salesWithCalc);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=sales-report.csv');
      return res.send(csv);
    }
    
    if (format === 'pdf') {
      const headers = ['Invoice', 'Customer', 'Items', 'Total', 'Date'];
      const data = salesWithCalc.map(s => ({
        Invoice: s.invoiceNumber,
        Customer: s.customerName || 'Walk-in',
        Items: s.items.length,
        Total: `$${s.total.toFixed(2)}`,
        Date: new Date(s.createdAt).toLocaleDateString()
      }));
      
      const pdfBuffer = await generateReportPDF('Sales Report', data, headers);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=sales-report.pdf');
      return res.send(pdfBuffer);
    }
    
    sendSuccess(res, { sales: salesWithCalc });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getPurchasesReport = async (req, res) => {
  try {
    const { format = 'json', from, to, product, supplier } = req.query;
    
    const filter = {};
    
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }
    
    if (supplier) {
      filter.supplier = supplier;
    }
    
    if (product) {
      filter['items.product'] = product;
    }
    
    const purchases = await Purchase.find(filter)
      .populate('supplier', 'name')
      .populate('items.product', 'name sku')
      .sort({ createdAt: -1 });
    
    // Add calculated fields for CSV/PDF
    const purchasesWithCalc = purchases.map(purchase => {
      const subtotal = purchase.items.reduce((sum, item) => sum + (item.quantity * item.unitCost), 0);
      return {
        ...purchase.toObject(),
        subtotal
      };
    });
    
    if (format === 'csv') {
      const csv = generatePurchasesCSV(purchasesWithCalc);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=purchases-report.csv');
      return res.send(csv);
    }
    
    if (format === 'pdf') {
      const headers = ['Supplier', 'Items', 'Total', 'Date'];
      const data = purchasesWithCalc.map(p => ({
        Supplier: p.supplier?.name || '',
        Items: p.items.length,
        Total: `$${p.total.toFixed(2)}`,
        Date: new Date(p.createdAt).toLocaleDateString()
      }));
      
      const pdfBuffer = await generateReportPDF('Purchases Report', data, headers);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=purchases-report.pdf');
      return res.send(pdfBuffer);
    }
    
    sendSuccess(res, { purchases: purchasesWithCalc });
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

const getProfitReport = async (req, res) => {
  try {
    const { format = 'json', from, to } = req.query;
    
    const filter = {};
    
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }
    
    // Get sales and purchases for the period
    const sales = await Sale.find(filter);
    const purchases = await Purchase.find(filter);
    
    // Calculate totals
    const totalSalesRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);
    const totalPurchaseCost = purchases.reduce((sum, purchase) => sum + purchase.total, 0);
    const grossProfit = totalSalesRevenue - totalPurchaseCost;
    const profitMargin = totalSalesRevenue > 0 ? (grossProfit / totalSalesRevenue) * 100 : 0;
    
    const profitData = {
      period: `${from || 'Beginning'} to ${to || 'Today'}`,
      salesRevenue: totalSalesRevenue.toFixed(2),
      purchaseCost: totalPurchaseCost.toFixed(2),
      grossProfit: grossProfit.toFixed(2),
      profitMargin: profitMargin.toFixed(2),
      salesCount: sales.length,
      purchasesCount: purchases.length
    };
    
    if (format === 'csv') {
      const csv = generateProfitCSV([profitData]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=profit-report.csv');
      return res.send(csv);
    }
    
    if (format === 'pdf') {
      const headers = ['Metric', 'Value'];
      const data = [
        { Metric: 'Period', Value: profitData.period },
        { Metric: 'Sales Revenue', Value: `$${profitData.salesRevenue}` },
        { Metric: 'Purchase Cost', Value: `$${profitData.purchaseCost}` },
        { Metric: 'Gross Profit', Value: `$${profitData.grossProfit}` },
        { Metric: 'Profit Margin', Value: `${profitData.profitMargin}%` },
        { Metric: 'Sales Count', Value: profitData.salesCount },
        { Metric: 'Purchases Count', Value: profitData.purchasesCount }
      ];
      
      const pdfBuffer = await generateReportPDF('Profit Report', data, headers);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=profit-report.pdf');
      return res.send(pdfBuffer);
    }
    
    sendSuccess(res, profitData);
  } catch (error) {
    sendError(res, 500, error.message);
  }
};

module.exports = {
  getInventoryReport,
  getSalesReport,
  getPurchasesReport,
  getProfitReport
};
