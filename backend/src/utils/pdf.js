const PDFDocument = require('pdfkit');

const generateInvoicePDF = (sale) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];
      
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      // Header
      doc.fontSize(20).text('INVOICE', 50, 50);
      doc.fontSize(12);
      doc.text(`Invoice #: ${sale.invoiceNumber}`, 50, 80);
      doc.text(`Date: ${new Date(sale.createdAt).toLocaleDateString()}`, 50, 95);
      
      if (sale.customerName) {
        doc.text(`Customer: ${sale.customerName}`, 50, 110);
      }
      
      // Items table header
      const startY = 150;
      doc.text('Item', 50, startY);
      doc.text('Qty', 200, startY);
      doc.text('Unit Price', 300, startY);
      doc.text('Total', 450, startY);
      
      // Draw line under header
      doc.moveTo(50, startY + 15).lineTo(550, startY + 15).stroke();
      
      // Items
      let currentY = startY + 30;
      let subtotal = 0;
      
      sale.items.forEach(item => {
        const itemTotal = item.quantity * item.unitPrice;
        subtotal += itemTotal;
        
        doc.text(item.product.name, 50, currentY);
        doc.text(item.quantity.toString(), 200, currentY);
        doc.text(`$${item.unitPrice.toFixed(2)}`, 300, currentY);
        doc.text(`$${itemTotal.toFixed(2)}`, 450, currentY);
        
        currentY += 20;
      });
      
      // Totals
      currentY += 20;
      doc.text(`Subtotal: $${subtotal.toFixed(2)}`, 350, currentY);
      
      if (sale.discount > 0) {
        currentY += 15;
        doc.text(`Discount: -$${sale.discount.toFixed(2)}`, 350, currentY);
      }
      
      if (sale.tax > 0) {
        const taxAmount = (subtotal - sale.discount) * (sale.tax / 100);
        currentY += 15;
        doc.text(`Tax (${sale.tax}%): $${taxAmount.toFixed(2)}`, 350, currentY);
      }
      
      currentY += 20;
      doc.fontSize(14).text(`Total: $${sale.total.toFixed(2)}`, 350, currentY);
      
      // Footer
      doc.fontSize(10).text('Thank you for your business!', 50, doc.page.height - 100);
      
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

const generateReportPDF = (title, data, headers) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];
      
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      // Header
      doc.fontSize(18).text(title, 50, 50);
      doc.fontSize(10).text(`Generated on: ${new Date().toLocaleString()}`, 50, 75);
      
      // Table headers
      const startY = 120;
      const colWidth = 100;
      
      headers.forEach((header, index) => {
        doc.text(header, 50 + (index * colWidth), startY);
      });
      
      // Draw line under headers
      doc.moveTo(50, startY + 15).lineTo(50 + (headers.length * colWidth), startY + 15).stroke();
      
      // Data rows
      let currentY = startY + 25;
      
      data.forEach(row => {
        if (currentY > doc.page.height - 100) {
          doc.addPage();
          currentY = 50;
        }
        
        Object.values(row).forEach((value, index) => {
          if (index < headers.length) {
            doc.text(String(value), 50 + (index * colWidth), currentY);
          }
        });
        
        currentY += 15;
      });
      
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generateInvoicePDF,
  generateReportPDF
};
