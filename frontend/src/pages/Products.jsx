import React, { useState, useEffect } from 'react';
import { products, categories, suppliers } from '../api/endpoints';
import { useUI } from '../state/uiContext';
import { useAuth } from '../state/authContext';
import Table from '../components/Table';
import Pagination from '../components/Pagination';
import FormField from '../components/FormField';
import ConfirmModal from '../components/ConfirmModal';

const Products = () => {
  const { setError, setSuccess, setLoading } = useUI();
  const { user, isOwner } = useAuth();
  const [productList, setProductList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    q: '',
    category: '',
    lowStock: false
  });
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteProduct, setDeleteProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    unit: '',
    costPrice: '',
    sellingPrice: '',
    stock: '',
    supplier: '',
    sku: '',
    batch: '',
    expiryDate: '',
    minStock: '5'
  });

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchSuppliers();
  }, [filters]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await products.getAll(filters);
      const data = response.data;
      
      // Handle different response structures
      setProductList(data.products || data.data?.products || data.data || data || []);
      setPagination(data.pagination || data.data?.meta || data.meta || {
        page: 1,
        totalPages: 1,
        total: (data.products || data.data?.products || data.data || data || []).length,
        limit: 10,
        hasNextPage: false,
        hasPrevPage: false
      });
    } catch (error) {
      setError('Failed to load products');
      setProductList([]);
      setPagination({
        page: 1,
        totalPages: 1,
        total: 0,
        limit: 10,
        hasNextPage: false,
        hasPrevPage: false
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await categories.getAll({ limit: 100 });
      const data = response.data;
      setCategoriesList(data.categories || data.data?.categories || data.data || data || []);
    } catch (error) {
      console.error('Failed to load categories');
      setCategoriesList([]);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await suppliers.getAll({ limit: 100 });
      setSuppliersList(response.data.data.suppliers);
    } catch (error) {
      console.error('Failed to load suppliers');
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      
      if (editingProduct) {
        await products.update(editingProduct._id, formData);
        setSuccess('Product updated successfully');
      } else {
        await products.create(formData);
        setSuccess('Product created successfully');
      }
      
      setShowModal(false);
      setEditingProduct(null);
      resetForm();
      fetchProducts();
    } catch (error) {
      setError(error.response?.data?.error || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category?._id || '',
      unit: product.unit,
      costPrice: product.costPrice.toString(),
      sellingPrice: product.sellingPrice.toString(),
      stock: product.stock.toString(),
      supplier: product.supplier?._id || '',
      sku: product.sku || '',
      batch: product.batch || '',
      expiryDate: product.expiryDate ? product.expiryDate.split('T')[0] : '',
      minStock: product.minStock?.toString() || '5'
    });
    setShowModal(true);
  };

  const handleDelete = async () => {
    try {
      setLoading(true);
      await products.delete(deleteProduct._id);
      setSuccess('Product deleted successfully');
      setDeleteProduct(null);
      fetchProducts();
    } catch (error) {
      setError('Failed to delete product');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      unit: '',
      costPrice: '',
      sellingPrice: '',
      stock: '',
      supplier: '',
      sku: '',
      batch: '',
      expiryDate: '',
      minStock: '5'
    });
  };

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'sku', label: 'SKU', sortable: true },
    { 
      key: 'category', 
      label: 'Category', 
      render: (value) => value?.name || '-'
    },
    { key: 'unit', label: 'Unit' },
    { 
      key: 'costPrice', 
      label: 'Cost Price', 
      render: (value) => `$${value.toFixed(2)}`
    },
    { 
      key: 'sellingPrice', 
      label: 'Selling Price', 
      render: (value) => `$${value.toFixed(2)}`
    },
    { 
      key: 'stock', 
      label: 'Stock', 
      render: (value, row) => (
        <span className={`badge ${
          value <= (row.minStock || 5) ? 'badge-warning' : 'badge-success'
        }`}>
          {value}
        </span>
      )
    }
  ];

  const actions = [
    {
      label: 'Edit',
      onClick: handleEdit,
      className: 'btn-secondary'
    },
    {
      label: 'Delete',
      onClick: (product) => setDeleteProduct(product),
      className: 'btn-danger'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <button
          className="btn-primary"
          onClick={() => {
            resetForm();
            setEditingProduct(null);
            setShowModal(true);
          }}
        >
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <FormField
            placeholder="Search products..."
            value={filters.q}
            onChange={(e) => handleFilterChange('q', e.target.value)}
          />
          
          <FormField
            type="select"
            placeholder="All Categories"
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            options={(Array.isArray(categoriesList) ? categoriesList : []).map(cat => ({ value: cat._id, label: cat.name }))}
          />
          
          <div className="flex items-center">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={filters.lowStock}
                onChange={(e) => handleFilterChange('lowStock', e.target.checked)}
                className="mr-2"
              />
              Low Stock Only
            </label>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <Table
        columns={columns}
        data={productList}
        actions={actions}
        loading={false}
        canDelete={isOwner}
      />

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(page) => handleFilterChange('page', page)}
          hasNextPage={pagination.hasNextPage}
          hasPrevPage={pagination.hasPrevPage}
          totalItems={pagination.total}
          itemsPerPage={pagination.limit}
        />
      )}

      {/* Product Form Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 border w-full max-w-2xl shadow-lg rounded-md max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  label="Product Name"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                  required
                />
                
                <FormField
                  label="SKU"
                  value={formData.sku}
                  onChange={(e) => handleFormChange('sku', e.target.value)}
                />
                
                <FormField
                  label="Category"
                  type="select"
                  value={formData.category}
                  onChange={(e) => handleFormChange('category', e.target.value)}
                  options={(Array.isArray(categoriesList) ? categoriesList : []).map(cat => ({ value: cat._id, label: cat.name }))}
                  required
                />
                
                <FormField
                  label="Unit"
                  value={formData.unit}
                  onChange={(e) => handleFormChange('unit', e.target.value)}
                  placeholder="e.g., piece, kg, liter"
                  required
                />
                
                <FormField
                  label="Cost Price"
                  type="number"
                  value={formData.costPrice}
                  onChange={(e) => handleFormChange('costPrice', e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  required
                />
                
                <FormField
                  label="Selling Price"
                  type="number"
                  value={formData.sellingPrice}
                  onChange={(e) => handleFormChange('sellingPrice', e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  required
                />
                
                <FormField
                  label="Initial Stock"
                  type="number"
                  value={formData.stock}
                  onChange={(e) => handleFormChange('stock', e.target.value)}
                  placeholder="0"
                />
                
                <FormField
                  label="Minimum Stock"
                  type="number"
                  value={formData.minStock}
                  onChange={(e) => handleFormChange('minStock', e.target.value)}
                  placeholder="5"
                />
                
                <FormField
                  label="Supplier"
                  type="select"
                  value={formData.supplier}
                  onChange={(e) => handleFormChange('supplier', e.target.value)}
                  options={(Array.isArray(suppliersList) ? suppliersList : []).map(sup => ({ value: sup._id, label: sup.name }))}
                />
                
                <FormField
                  label="Batch"
                  value={formData.batch}
                  onChange={(e) => handleFormChange('batch', e.target.value)}
                />
                
                <FormField
                  label="Expiry Date"
                  type="date"
                  value={formData.expiryDate}
                  onChange={(e) => handleFormChange('expiryDate', e.target.value)}
                />
              </div>
              
              <div className="flex justify-end space-x-4 pt-4">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  {editingProduct ? 'Update' : 'Create'} Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deleteProduct}
        onClose={() => setDeleteProduct(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteProduct?.name}"? This action cannot be undone.`}
        type="danger"
        confirmText="Delete"
      />
    </div>
  );
};

export default Products;
