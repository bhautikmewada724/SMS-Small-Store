import React, { useState, useEffect } from 'react';
import { suppliers } from '../api/endpoints';
import { useAuth } from '../state/authContext';
import Table from '../components/Table';
import Pagination from '../components/Pagination';
import FormField from '../components/FormField';
import ConfirmModal from '../components/ConfirmModal';

const Suppliers = () => {
  const { user, isOwner } = useAuth();
  const [supplierList, setSupplierList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create, edit
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, supplier: null });
  const [filters, setFilters] = useState({
    search: '',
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
    name: '',
    email: '',
    phone: '',
    address: ''
  });

  // Fetch suppliers
  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const response = await suppliers.getAll(filters);
      const responseData = response.data;
      
      // Handle the backend response structure: { success: true, data: { suppliers, meta } }
      if (responseData.success && responseData.data) {
        setSupplierList(Array.isArray(responseData.data.suppliers) ? responseData.data.suppliers : []);
        setPagination(responseData.data.meta || {
          page: 1,
          totalPages: 1,
          total: responseData.data.suppliers ? responseData.data.suppliers.length : 0,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false
        });
      } else {
        // Fallback for different response structures
        const supplierData = responseData.suppliers || responseData.data || responseData || [];
        setSupplierList(Array.isArray(supplierData) ? supplierData : []);
        setPagination({
          page: 1,
          totalPages: 1,
          total: Array.isArray(supplierData) ? supplierData.length : 0,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false
        });
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      alert('Error loading suppliers');
      setSupplierList([]);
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

  useEffect(() => {
    fetchSuppliers();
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
        await suppliers.create(formData);
        alert('Supplier created successfully!');
      } else {
        await suppliers.update(selectedSupplier._id, formData);
        alert('Supplier updated successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchSuppliers();
    } catch (error) {
      console.error('Error saving supplier:', error);
      alert(error.response?.data?.message || 'Error saving supplier');
    } finally {
      setLoading(false);
    }
  };

  // Handle edit
  const handleEdit = (supplier) => {
    setSelectedSupplier(supplier);
    setFormData({
      name: supplier.name,
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || ''
    });
    setModalMode('edit');
    setShowModal(true);
  };

  // Handle delete
  const handleDelete = async () => {
    if (!deleteModal.supplier?._id) {
      return;
    }
    
    setLoading(true);
    try {
      await suppliers.delete(deleteModal.supplier._id);
      alert('Supplier deleted successfully!');
      setDeleteModal({ show: false, supplier: null });
      fetchSuppliers();
    } catch (error) {
      console.error('Error deleting supplier:', error);
      alert(error.response?.data?.message || 'Error deleting supplier');
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      address: ''
    });
    setSelectedSupplier(null);
  };

  // Table columns
  const columns = [
    { key: 'name', label: 'Company Name', sortable: true },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { 
      key: 'address', 
      label: 'Address',
      render: (value) => value || '-'
    },
    { 
      key: 'createdAt', 
      label: 'Created',
      render: (value) => new Date(value).toLocaleDateString()
    },
    { 
      key: 'updatedAt', 
      label: 'Updated',
      render: (value) => new Date(value).toLocaleDateString()
    }
  ];

  // Table actions
  const actions = [
    {
      label: 'Edit',
      onClick: handleEdit,
      className: 'text-primary hover:text-primaryDark'
    },
    {
      label: 'Delete',
      onClick: (supplier) => setDeleteModal({ show: true, supplier }),
      className: 'text-danger hover:text-red-700'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Suppliers</h1>
        <button
          onClick={() => {
            resetForm();
            setModalMode('create');
            setShowModal(true);
          }}
          className="btn-primary"
        >
          + Add Supplier
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-64">
            <FormField
              label="Search Suppliers"
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search by name, email, or phone..."
            />
          </div>
        </div>
      </div>

      {/* Suppliers Table */}
      <Table
        columns={columns}
        data={supplierList}
        actions={actions}
        loading={loading}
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

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold">
                {modalMode === 'create' ? 'Add Supplier' : 'Edit Supplier'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <FormField
                label="Company Name *"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />

              <FormField
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />

              <FormField
                label="Phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />

              <FormField
                label="Address"
                type="textarea"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={3}
              />

              <div className="flex justify-end space-x-3 pt-4">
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
                  {loading ? 'Saving...' : modalMode === 'create' ? 'Create' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.show}
        title="Delete Supplier"
        message={`Are you sure you want to delete "${deleteModal.supplier?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ show: false, supplier: null })}
        loading={loading}
      />
    </div>
  );
};

export default Suppliers;
