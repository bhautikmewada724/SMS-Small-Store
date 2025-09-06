const { Parser } = require('json2csv');

const exportToCSV = (data, fields) => {
  try {
    const parser = new Parser({ fields });
    return parser.parse(data);
  } catch (error) {
    throw new Error('Failed to generate CSV: ' + error.message);
  }
};

const generateInventoryCSV = (products) => {
  const fields = [
    { label: 'Name', value: 'name' },
    { label: 'SKU', value: 'sku' },
    { label: 'Category', value: 'category.name' },
    { label: 'Unit', value: 'unit' },
    { label: 'Cost Price', value: 'costPrice' },
    { label: 'Selling Price', value: 'sellingPrice' },
    { label: 'Stock', value: 'stock' },
    { label: 'Supplier', value: 'supplier.name' },
    { label: 'Batch', value: 'batch' },
    { label: 'Expiry Date', value: 'expiryDate' }
  ];
  
  return exportToCSV(products, fields);
};

const generateSalesCSV = (sales) => {
  const fields = [
    { label: 'Invoice Number', value: 'invoiceNumber' },
    { label: 'Customer', value: 'customerName' },
    { label: 'Items Count', value: 'items.length' },
    { label: 'Subtotal', value: 'subtotal' },
    { label: 'Discount', value: 'discount' },
    { label: 'Tax %', value: 'tax' },
    { label: 'Total', value: 'total' },
    { label: 'Date', value: 'createdAt' }
  ];
  
  return exportToCSV(sales, fields);
};

const generatePurchasesCSV = (purchases) => {
  const fields = [
    { label: 'Supplier', value: 'supplier.name' },
    { label: 'Items Count', value: 'items.length' },
    { label: 'Subtotal', value: 'subtotal' },
    { label: 'Discount', value: 'discount' },
    { label: 'Tax %', value: 'tax' },
    { label: 'Total', value: 'total' },
    { label: 'Date', value: 'createdAt' }
  ];
  
  return exportToCSV(purchases, fields);
};

const generateProfitCSV = (profitData) => {
  const fields = [
    { label: 'Period', value: 'period' },
    { label: 'Sales Revenue', value: 'salesRevenue' },
    { label: 'Purchase Cost', value: 'purchaseCost' },
    { label: 'Gross Profit', value: 'grossProfit' },
    { label: 'Profit Margin %', value: 'profitMargin' }
  ];
  
  return exportToCSV(profitData, fields);
};

module.exports = {
  exportToCSV,
  generateInventoryCSV,
  generateSalesCSV,
  generatePurchasesCSV,
  generateProfitCSV
};
