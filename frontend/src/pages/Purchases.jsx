import React, { useState, useEffect } from 'react';
import { purchases, suppliers, products } from '../api/endpoints';
import { useAuth } from '../state/authContext';
import Table from '../components/Table';
import Pagination from '../components/Pagination';
import FormField from '../components/FormField';
import ConfirmModal from '../components/ConfirmModal';

const Purchases = () => {
  const { user, isOwner } = useAuth();
  const [purchaseList, setPurchaseList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create, edit, view
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, purchase: null });
  const [filters, setFilters] = useState({
    supplier: '',
    from: '',
    to: '',
    page: 1,
    limit: 10
  });
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    limit: 10,
    hasNextPage: false,
    hasPrevPage: false
  });
  const [formData, setFormData] = useState({
    supplier: '',
    items: [{ product: '', quantity: 1, unitCost: 0 }],
    discount: 0,
    tax: 0,
    notes: ''
  });

  // Fetch purchases
  const fetchPurchases = async () => {
    setLoading(true);
    try {
      const response = await purchases.getAll(filters);
      const responseData = response.data;
      
      // Handle the backend response structure: { success: true, data: { purchases, meta } }
      if (responseData.success && responseData.data) {
        setPurchaseList(Array.isArray(responseData.data.purchases) ? responseData.data.purchases : []);
        setPagination(responseData.data.meta || {
          page: 1,
          totalPages: 1,
          total: responseData.data.purchases ? responseData.data.purchases.length : 0,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false
        });
      } else {
        // Fallback for different response structures
        const purchaseData = responseData.purchases || responseData.data || responseData || [];
        setPurchaseList(Array.isArray(purchaseData) ? purchaseData : []);
        setPagination({
          page: 1,
          totalPages: 1,
          total: Array.isArray(purchaseData) ? purchaseData.length : 0,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false
        });
      }
    } catch (error) {
      console.error('Error fetching purchases:', error);
      alert('Error loading purchases');
      setPurchaseList([]);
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

  // Fetch suppliers for dropdown
  const fetchSuppliers = async () => {
    try {
      const response = await suppliers.getAll({ limit: 1000 });
      const { data: responseData } = response;
      
      // Handle the backend response structure
      if (responseData.success && responseData.data) {
        setSuppliersList(Array.isArray(responseData.data.suppliers) ? responseData.data.suppliers : []);
      } else {
        const supplierData = responseData.suppliers || responseData.data || responseData || [];
        setSuppliersList(Array.isArray(supplierData) ? supplierData : []);
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      setSuppliersList([]);
    }
  };

  // Fetch products for dropdown
  const fetchProducts = async () => {
    try {
      const response = await products.getAll({ limit: 1000 });
      const { data: responseData } = response;
      
      // Handle the backend response structure
      if (responseData.success && responseData.data) {
        setProductsList(Array.isArray(responseData.data.products) ? responseData.data.products : []);
      } else {
        const productData = responseData.products || responseData.data || responseData || [];
        setProductsList(Array.isArray(productData) ? productData : []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProductsList([]);
    }
  };

  useEffect(() => {
    fetchPurchases();
    fetchSuppliers();
    fetchProducts();
  }, [filters]);

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key !== 'page' ? 1 : value
    }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (modalMode === 'create') {
        await purchases.create(formData);
        alert('Purchase created successfully!');
      } else if (modalMode === 'edit') {
        await purchases.update(selectedPurchase._id, formData);
        alert('Purchase updated successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchPurchases();
    } catch (error) {
      console.error('Error saving purchase:', error);
      alert(error.response?.data?.message || 'Error saving purchase');
    } finally {
      setLoading(false);
    }
  };

  // Handle edit
  const handleEdit = (purchase) => {
    setSelectedPurchase(purchase);
    setFormData({
      supplier: purchase.supplier?._id || purchase.supplier || '',
      items: purchase.items?.map(item => ({
        product: item.product?._id || item.product || '',
        quantity: item.quantity || 1,
        unitCost: item.unitCost || 0
      })) || [{ product: '', quantity: 1, unitCost: 0 }],
      discount: purchase.discount || 0,
      tax: purchase.tax || 0,
      notes: purchase.notes || ''
    });
    setModalMode('edit');
    setShowModal(true);
  };

  // Handle view
  const handleView = (purchase) => {
    setSelectedPurchase(purchase);
    setModalMode('view');
    setShowModal(true);
  };

  // Handle delete
  const handleDelete = async () => {
    if (!deleteModal.purchase?._id) {
      return;
    }
    
    setLoading(true);
    try {
      await purchases.delete(deleteModal.purchase._id);
      alert('Purchase deleted successfully!');
      setDeleteModal({ show: false, purchase: null });
      fetchPurchases();
    } catch (error) {
      console.error('Error deleting purchase:', error);
      alert(error.response?.data?.message || 'Error deleting purchase');
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      supplier: '',
      items: [{ product: '', quantity: 1, unitCost: 0 }],
      discount: 0,
      tax: 0,
      notes: ''
    });
    setSelectedPurchase(null);
  };

  // Add item to form
  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { product: '', quantity: 1, unitCost: 0 }]
    }));
  };

  // Remove item from form
  const removeItem = (index) => {
    if (formData.items.length > 1) {
      setFormData(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }));
    }
  };

  // Update item in form
  const updateItem = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  // Calculate total
  const calculateTotal = () => {
    const subtotal = formData.items.reduce((total, item) => {
      return total + (parseFloat(item.quantity) * parseFloat(item.unitCost || 0));
    }, 0);
    
    const discountAmount = parseFloat(formData.discount || 0);
    const taxAmount = (subtotal - discountAmount) * (parseFloat(formData.tax || 0) / 100);
    const total = subtotal - discountAmount + taxAmount;
    
    return {
      subtotal: subtotal.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      total: total.toFixed(2)
    };
  };

  // Table columns
  const columns = [
    { 
      key: '_id', 
      label: 'Purchase ID',
      render: (value) => value ? value.slice(-8).toUpperCase() : 'N/A'
    },
    { 
      key: 'supplier', 
      label: 'Supplier',
      render: (value, row) => value?.name || 'N/A'
    },
    { 
      key: 'total', 
      label: 'Total Amount',
      render: (value) => `$${parseFloat(value || 0).toFixed(2)}`
    },
    { 
      key: 'items', 
      label: 'Items',
      render: (value) => Array.isArray(value) ? value.length : 0
    },
    { 
      key: 'createdAt', 
      label: 'Date',
      render: (value) => new Date(value).toLocaleDateString()
    }
  ];

  // Table actions
  const actions = [
    {
      label: 'View',
      onClick: handleView,
      className: 'text-blue-600 hover:text-blue-800'
    },
    {
      label: 'Edit',
      onClick: handleEdit,
      className: 'text-primary hover:text-primaryDark'
    },
    {
      label: 'Delete',
      onClick: (purchase) => setDeleteModal({ show: true, purchase }),
      className: 'text-danger hover:text-red-700'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Purchases</h1>
        <button
          onClick={() => {
            resetForm();
            setModalMode('create');
            setShowModal(true);
          }}
          className="btn-primary"
        >
          + New Purchase
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            label="Supplier"
            type="select"
            value={filters.supplier}
            onChange={(e) => handleFilterChange('supplier', e.target.value)}
            options={[
              { value: '', label: 'All Suppliers' },
              ...(Array.isArray(suppliersList) ? suppliersList : []).map(supplier => ({ 
                value: supplier._id, 
                label: supplier.name 
              }))
            ]}
          />
          
          <FormField
            label="From Date"
            type="date"
            value={filters.from}
            onChange={(e) => handleFilterChange('from', e.target.value)}
          />
          
          <FormField
            label="To Date"
            type="date"
            value={filters.to}
            onChange={(e) => handleFilterChange('to', e.target.value)}
          />
        </div>
      </div>

      {/* Purchases Table */}
      <Table
        columns={columns}
        data={purchaseList}
        actions={actions}
        loading={loading}
        canDelete={isOwner}
      />

      {/* Pagination */}
      {pagination?.totalPages > 1 && (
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

      {/* Create/Edit/View Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold">
                {modalMode === 'create' ? 'New Purchase' : 
                 modalMode === 'edit' ? 'Edit Purchase' : 'View Purchase'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            {modalMode === 'view' ? (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Purchase ID</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedPurchase?._id?.slice(-8).toUpperCase() || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Date</label>
                    <p className="mt-1 text-sm text-gray-900">{new Date(selectedPurchase?.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Supplier</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedPurchase?.supplier?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Total Amount</label>
                    <p className="mt-1 text-sm text-gray-900">${selectedPurchase?.total?.toFixed(2) || '0.00'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Discount</label>
                    <p className="mt-1 text-sm text-gray-900">${selectedPurchase?.discount?.toFixed(2) || '0.00'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Tax (%)</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedPurchase?.tax || 0}%</p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Notes</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedPurchase?.notes || 'No notes'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Items</label>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="min-w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit Cost</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedPurchase?.items?.map((item, index) => (
                          <tr key={index} className="border-t">
                            <td className="px-6 py-4 text-sm text-gray-900">{item.product?.name || 'N/A'}</td>
                            <td className="px-6 py-4 text-sm text-gray-900">{item.quantity}</td>
                            <td className="px-6 py-4 text-sm text-gray-900">${item.unitCost?.toFixed(2) || '0.00'}</td>
                            <td className="px-6 py-4 text-sm text-gray-900">${(item.quantity * item.unitCost)?.toFixed(2) || '0.00'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Supplier Selection */}
                <FormField
                  label="Supplier *"
                  type="select"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                  options={[
                    { value: '', label: 'Select Supplier' },
                    ...(Array.isArray(suppliersList) ? suppliersList : []).map(supplier => ({ 
                      value: supplier._id, 
                      label: supplier.name 
                    }))
                  ]}
                  required
                  disabled={modalMode === 'view'}
                />

                {/* Items */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium">Items</h3>
                    {modalMode !== 'view' && (
                      <button
                        type="button"
                        onClick={addItem}
                        className="btn-secondary text-sm"
                      >
                        + Add Item
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    {formData.items.map((item, index) => (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-3 border rounded-lg">
                        <FormField
                          label="Product"
                          type="select"
                          value={item.product}
                          onChange={(e) => {
                            const selectedProduct = productsList.find(p => p._id === e.target.value);
                            updateItem(index, 'product', e.target.value);
                            if (selectedProduct) {
                              updateItem(index, 'unitCost', selectedProduct.costPrice || 0);
                            }
                          }}
                          options={[
                            { value: '', label: 'Select Product' },
                            ...(Array.isArray(productsList) ? productsList : []).map(product => ({
                              value: product._id,
                              label: `${product.name} (Current Stock: ${product.stock})`
                            }))
                          ]}
                          disabled={modalMode === 'view'}
                        />
                        
                        <FormField
                          label="Quantity"
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                          min="1"
                          disabled={modalMode === 'view'}
                        />
                        
                        <FormField
                          label="Unit Cost"
                          type="number"
                          value={item.unitCost}
                          onChange={(e) => updateItem(index, 'unitCost', e.target.value)}
                          step="0.01"
                          min="0"
                          disabled={modalMode === 'view'}
                        />
                        
                        <div className="flex items-end">
                          <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Subtotal
                            </label>
                            <div className="text-lg font-semibold">
                              ${(parseFloat(item.quantity) * parseFloat(item.unitCost || 0)).toFixed(2)}
                            </div>
                          </div>
                          {modalMode !== 'view' && formData.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeItem(index)}
                              className="ml-2 text-red-600 hover:text-red-800"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Discount and Tax */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    label="Discount ($)"
                    type="number"
                    value={formData.discount}
                    onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                    step="0.01"
                    min="0"
                    disabled={modalMode === 'view'}
                  />
                  
                  <FormField
                    label="Tax (%)"
                    type="number"
                    value={formData.tax}
                    onChange={(e) => setFormData({ ...formData, tax: e.target.value })}
                    step="0.01"
                    min="0"
                    max="100"
                    disabled={modalMode === 'view'}
                  />
                </div>
                
                {/* Total Calculation */}
                <div className="border-t pt-4">
                  <div className="text-right space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>${calculateTotal().subtotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount:</span>
                      <span>-${calculateTotal().discountAmount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax ({formData.tax || 0}%):</span>
                      <span>${calculateTotal().taxAmount}</span>
                    </div>
                    <div className="flex justify-between text-xl font-bold border-t pt-2">
                      <span>Total:</span>
                      <span>${calculateTotal().total}</span>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <FormField
                  label="Notes"
                  type="textarea"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  disabled={modalMode === 'view'}
                />

                {/* Actions */}
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn-secondary"
                  >
                    {modalMode === 'view' ? 'Close' : 'Cancel'}
                  </button>
                  
                  {modalMode !== 'view' && (
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={loading}
                    >
                      {loading ? 'Saving...' : modalMode === 'create' ? 'Create Purchase' : 'Update Purchase'}
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.show}
        title="Delete Purchase"
        message="Are you sure you want to delete this purchase? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ show: false, purchase: null })}
        loading={loading}
      />
    </div>
  );
};

export default Purchases;
