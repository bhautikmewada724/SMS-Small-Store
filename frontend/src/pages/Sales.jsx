import React, { useState, useEffect } from 'react';
import { sales, products } from '../api/endpoints';
import { useAuth } from '../state/authContext';
import Table from '../components/Table';
import Pagination from '../components/Pagination';
import FormField from '../components/FormField';
import ConfirmModal from '../components/ConfirmModal';

const Sales = () => {
  const { user, isOwner } = useAuth();
  const [salesList, setSalesList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create, edit, view
  const [selectedSale, setSelectedSale] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, sale: null });
  const [filters, setFilters] = useState({
    customer: '',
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
    customerName: '',
    items: [{ product: '', quantity: 1, unitPrice: 0 }],
    discount: 0,
    tax: 0
  });

  // Fetch sales
  const fetchSales = async () => {
    setLoading(true);
    try {
      const response = await sales.getAll(filters);
      const responseData = response.data;
      
      // Handle the backend response structure: { success: true, data: { sales, meta } }
      if (responseData.success && responseData.data) {
        setSalesList(Array.isArray(responseData.data.sales) ? responseData.data.sales : []);
        setPagination(responseData.data.meta || {
          page: 1,
          totalPages: 1,
          total: responseData.data.sales ? responseData.data.sales.length : 0,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false
        });
      } else {
        // Fallback for different response structures
        const salesData = responseData.sales || responseData.data || responseData || [];
        setSalesList(Array.isArray(salesData) ? salesData : []);
        setPagination({
          page: 1,
          totalPages: 1,
          total: Array.isArray(salesData) ? salesData.length : 0,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false
        });
      }
    } catch (error) {
      console.error('Error fetching sales:', error);
      alert('Error loading sales');
      setSalesList([]);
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

  // Fetch products for dropdown
  const fetchProducts = async () => {
    try {
      const response = await products.getAll({ limit: 1000 });
      const responseData = response.data;
      
      // Handle the backend response structure
      if (responseData.success && responseData.data) {
        setProductsList(Array.isArray(responseData.data.products) ? responseData.data.products : []);
      } else {
        const productsData = responseData.products || responseData.data || responseData || [];
        setProductsList(Array.isArray(productsData) ? productsData : []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProductsList([]);
    }
  };

  useEffect(() => {
    fetchSales();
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
      // Validate items
      if (!formData.items.length || formData.items.some(item => !item.product || !item.quantity || !item.unitPrice)) {
        alert('Please fill in all item details');
        return;
      }

      if (modalMode === 'create') {
        await sales.create(formData);
        alert('Sale created successfully!');
      } else {
        await sales.update(selectedSale._id, formData);
        alert('Sale updated successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchSales();
    } catch (error) {
      console.error('Error saving sale:', error);
      alert(error.response?.data?.error || 'Error saving sale');
    } finally {
      setLoading(false);
    }
  };

  // Handle view
  const handleView = (sale) => {
    setSelectedSale(sale);
    setModalMode('view');
    setShowModal(true);
  };

  // Handle edit
  const handleEdit = (sale) => {
    setSelectedSale(sale);
    setFormData({
      customerName: sale.customerName || '',
      items: sale.items.map(item => ({
        product: item.product._id || item.product,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      })),
      discount: sale.discount || 0,
      tax: sale.tax || 0
    });
    setModalMode('edit');
    setShowModal(true);
  };

  // Handle delete
  const handleDelete = async () => {
    if (!deleteModal.sale?._id) {
      return;
    }
    
    setLoading(true);
    try {
      await sales.delete(deleteModal.sale._id);
      alert('Sale deleted successfully!');
      setDeleteModal({ show: false, sale: null });
      fetchSales();
    } catch (error) {
      console.error('Error deleting sale:', error);
      alert(error.response?.data?.error || 'Error deleting sale');
    } finally {
      setLoading(false);
    }
  };

  // Handle invoice download
  const handleInvoice = async (sale) => {
    try {
      const response = await sales.getInvoice(sale._id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${sale.invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading invoice:', error);
      alert('Error downloading invoice');
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      customerName: '',
      items: [{ product: '', quantity: 1, unitPrice: 0 }],
      discount: 0,
      tax: 0
    });
    setSelectedSale(null);
  };

  // Handle item changes
  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    // Auto-fill unit price when product is selected
    if (field === 'product' && value) {
      const selectedProduct = productsList.find(p => p._id === value);
      if (selectedProduct) {
        newItems[index].unitPrice = selectedProduct.sellingPrice || 0;
      }
    }
    
    setFormData({ ...formData, items: newItems });
  };

  // Add new item
  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { product: '', quantity: 1, unitPrice: 0 }]
    });
  };

  // Remove item
  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  // Calculate totals
  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => {
      return sum + (item.quantity * item.unitPrice);
    }, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discountAmount = formData.discount || 0;
    const taxAmount = (subtotal - discountAmount) * ((formData.tax || 0) / 100);
    return subtotal - discountAmount + taxAmount;
  };

  // Table columns
  const columns = [
    { 
      key: 'invoiceNumber', 
      label: 'Invoice #',
      render: (value) => value || 'N/A'
    },
    { key: 'customerName', label: 'Customer' },
    { 
      key: 'totalAmount', 
      label: 'Total',
      render: (value) => `$${parseFloat(value || 0).toFixed(2)}`
    },
    { 
      key: 'items', 
      label: 'Items',
      render: (value) => (value || []).length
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
      label: 'Invoice',
      onClick: handleInvoice,
      className: 'text-green-600 hover:text-green-800'
    },
    {
      label: 'Delete',
      onClick: (sale) => setDeleteModal({ show: true, sale }),
      className: 'text-danger hover:text-red-700'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
        <button
          onClick={() => {
            resetForm();
            setModalMode('create');
            setShowModal(true);
          }}
          className="btn-primary"
        >
          + New Sale
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <FormField
            label="Search Customer"
            type="text"
            value={filters.customer}
            onChange={(e) => handleFilterChange('customer', e.target.value)}
            placeholder="Search by customer name..."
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

      {/* Sales Table */}
      <Table
        columns={columns}
        data={salesList}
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
                {modalMode === 'create' && 'New Sale'}
                {modalMode === 'edit' && 'Edit Sale'}
                {modalMode === 'view' && 'Sale Details'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            {modalMode === 'view' ? (
              // View Mode
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Invoice Number</label>
                    <div className="mt-1 text-sm text-gray-900">{selectedSale?.invoiceNumber}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Customer Name</label>
                    <div className="mt-1 text-sm text-gray-900">{selectedSale?.customerName || 'Walk-in Customer'}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Date</label>
                    <div className="mt-1 text-sm text-gray-900">
                      {selectedSale?.createdAt ? new Date(selectedSale.createdAt).toLocaleDateString() : '-'}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Total Amount</label>
                    <div className="mt-1 text-sm font-semibold text-gray-900">
                      ${parseFloat(selectedSale?.total || 0).toFixed(2)}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Items</label>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {(selectedSale?.items || []).map((item, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              {item.product?.name || 'Unknown Product'}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-900">{item.quantity}</td>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              ${parseFloat(item.unitPrice || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              ${parseFloat((item.quantity || 0) * (item.unitPrice || 0)).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {(selectedSale?.discount > 0 || selectedSale?.tax > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Discount</label>
                      <div className="mt-1 text-sm text-gray-900">
                        ${parseFloat(selectedSale?.discount || 0).toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Tax</label>
                      <div className="mt-1 text-sm text-gray-900">{selectedSale?.tax || 0}%</div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // Create/Edit Mode
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    label="Customer Name"
                    type="text"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    placeholder="Walk-in Customer"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Items *</label>
                  <div className="space-y-3">
                    {formData.items.map((item, index) => (
                      <div key={index} className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-5">
                          <FormField
                            label={index === 0 ? "Product" : ""}
                            type="select"
                            value={item.product}
                            onChange={(e) => handleItemChange(index, 'product', e.target.value)}
                            options={[
                              { value: '', label: 'Select Product' },
                              ...(Array.isArray(productsList) ? productsList : []).map(product => ({
                                value: product._id,
                                label: `${product.name} (Stock: ${product.stock})`
                              }))
                            ]}
                            required
                          />
                        </div>
                        <div className="col-span-2">
                          <FormField
                            label={index === 0 ? "Quantity" : ""}
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 0)}
                            min="1"
                            required
                          />
                        </div>
                        <div className="col-span-3">
                          <FormField
                            label={index === 0 ? "Unit Price" : ""}
                            type="number"
                            value={item.unitPrice}
                            onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                            min="0"
                            step="0.01"
                            required
                          />
                        </div>
                        <div className="col-span-1">
                          <div className="text-sm text-gray-900 text-center">
                            ${((item.quantity || 0) * (item.unitPrice || 0)).toFixed(2)}
                          </div>
                        </div>
                        <div className="col-span-1">
                          {formData.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeItem(index)}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={addItem}
                    className="mt-2 text-primary hover:text-primaryDark text-sm"
                  >
                    + Add Item
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    label="Discount ($)"
                    type="number"
                    value={formData.discount}
                    onChange={(e) => setFormData({ ...formData, discount: parseFloat(e.target.value) || 0 })}
                    min="0"
                    step="0.01"
                  />
                  <FormField
                    label="Tax (%)"
                    type="number"
                    value={formData.tax}
                    onChange={(e) => setFormData({ ...formData, tax: parseFloat(e.target.value) || 0 })}
                    min="0"
                    max="100"
                    step="0.01"
                  />
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Total Amount</label>
                    <div className="mt-1 text-lg font-semibold text-gray-900">
                      ${calculateTotal().toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn-secondary"
                    disabled={loading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={loading}
                  >
                    {loading ? 'Saving...' : modalMode === 'create' ? 'Create Sale' : 'Update Sale'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.show}
        title="Delete Sale"
        message={`Are you sure you want to delete sale "${deleteModal.sale?.invoiceNumber}"? This action cannot be undone and will restore the product stock.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ show: false, sale: null })}
        loading={loading}
      />
    </div>
  );
};

export default Sales;
