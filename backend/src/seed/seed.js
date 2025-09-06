require('dotenv').config({ path: '../../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const connectDB = require('../config/db');

const seedData = async () => {
  try {
    console.log('Connecting to database...');
    await connectDB();
    
    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Supplier.deleteMany({});
    
    // Create admin user
    console.log('Creating admin user...');
    const adminUser = new User({
      name: 'Store Admin',
      email: process.env.SEED_ADMIN_EMAIL || 'admin@store.com',
      password: process.env.SEED_ADMIN_PASSWORD || 'admin123',
      role: 'owner'
    });
    await adminUser.save();
    
    // Create staff user
    console.log('Creating staff user...');
    const staffUser = new User({
      name: 'Store Staff',
      email: 'staff@store.com',
      password: 'staff123',
      role: 'staff'
    });
    await staffUser.save();
    
    // Create categories
    console.log('Creating categories...');
    const categories = [
      { name: 'Electronics' },
      { name: 'Clothing' },
      { name: 'Food & Beverages' },
      { name: 'Home & Garden' },
      { name: 'Books' }
    ];
    
    const createdCategories = await Category.insertMany(categories);
    
    // Create suppliers
    console.log('Creating suppliers...');
    const suppliers = [
      {
        name: 'Tech Supplies Co.',
        email: 'contact@techsupplies.com',
        phone: '+1-555-0101',
        address: '123 Tech Street, Silicon Valley, CA'
      },
      {
        name: 'Fashion Wholesale Ltd.',
        email: 'orders@fashionwholesale.com',
        phone: '+1-555-0102',
        address: '456 Fashion Ave, New York, NY'
      },
      {
        name: 'Food Distributors Inc.',
        email: 'sales@fooddist.com',
        phone: '+1-555-0103',
        address: '789 Market Road, Chicago, IL'
      }
    ];
    
    const createdSuppliers = await Supplier.insertMany(suppliers);
    
    // Create products
    console.log('Creating products...');
    const products = [
      {
        name: 'Wireless Bluetooth Headphones',
        category: createdCategories[0]._id, // Electronics
        unit: 'piece',
        costPrice: 25.00,
        sellingPrice: 39.99,
        stock: 15,
        supplier: createdSuppliers[0]._id,
        sku: 'WBH001',
        minStock: 5
      },
      {
        name: 'USB-C Charging Cable',
        category: createdCategories[0]._id, // Electronics
        unit: 'piece',
        costPrice: 8.00,
        sellingPrice: 14.99,
        stock: 25,
        supplier: createdSuppliers[0]._id,
        sku: 'USBC001',
        minStock: 10
      },
      {
        name: 'Cotton T-Shirt',
        category: createdCategories[1]._id, // Clothing
        unit: 'piece',
        costPrice: 5.00,
        sellingPrice: 12.99,
        stock: 30,
        supplier: createdSuppliers[1]._id,
        sku: 'CTS001',
        minStock: 8
      },
      {
        name: 'Denim Jeans',
        category: createdCategories[1]._id, // Clothing
        unit: 'piece',
        costPrice: 15.00,
        sellingPrice: 29.99,
        stock: 20,
        supplier: createdSuppliers[1]._id,
        sku: 'DJ001',
        minStock: 5
      },
      {
        name: 'Organic Coffee Beans',
        category: createdCategories[2]._id, // Food & Beverages
        unit: 'kg',
        costPrice: 8.00,
        sellingPrice: 15.99,
        stock: 12,
        supplier: createdSuppliers[2]._id,
        sku: 'OCB001',
        batch: 'BATCH001',
        expiryDate: new Date('2025-12-31'),
        minStock: 3
      },
      {
        name: 'Green Tea Packets',
        category: createdCategories[2]._id, // Food & Beverages
        unit: 'box',
        costPrice: 3.00,
        sellingPrice: 7.99,
        stock: 40,
        supplier: createdSuppliers[2]._id,
        sku: 'GTP001',
        batch: 'BATCH002',
        expiryDate: new Date('2026-06-30'),
        minStock: 10
      },
      {
        name: 'Garden Tools Set',
        category: createdCategories[3]._id, // Home & Garden
        unit: 'set',
        costPrice: 22.00,
        sellingPrice: 44.99,
        stock: 8,
        supplier: createdSuppliers[0]._id,
        sku: 'GTS001',
        minStock: 3
      },
      {
        name: 'Cooking Recipe Book',
        category: createdCategories[4]._id, // Books
        unit: 'piece',
        costPrice: 6.00,
        sellingPrice: 12.99,
        stock: 18,
        sku: 'CRB001',
        minStock: 5
      },
      {
        name: 'Smartphone Case',
        category: createdCategories[0]._id, // Electronics
        unit: 'piece',
        costPrice: 4.00,
        sellingPrice: 9.99,
        stock: 2, // Low stock for demo
        supplier: createdSuppliers[0]._id,
        sku: 'SPC001',
        minStock: 5
      },
      {
        name: 'Winter Jacket',
        category: createdCategories[1]._id, // Clothing
        unit: 'piece',
        costPrice: 35.00,
        sellingPrice: 69.99,
        stock: 1, // Low stock for demo
        supplier: createdSuppliers[1]._id,
        sku: 'WJ001',
        minStock: 3
      }
    ];
    
    await Product.insertMany(products);
    
    console.log('✅ Seed data created successfully!');
    console.log('\nDemo Credentials:');
    console.log('Owner Account:');
    console.log(`Email: ${process.env.SEED_ADMIN_EMAIL || 'admin@store.com'}`);
    console.log(`Password: ${process.env.SEED_ADMIN_PASSWORD || 'admin123'}`);
    console.log('\nStaff Account:');
    console.log('Email: staff@store.com');
    console.log('Password: staff123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
};

seedData();
