import React, { useState, useEffect } from 'react';
import { categories } from '../api/endpoints';
import { useAuth } from '../state/authContext';
import Table from '../components/Table';
import Pagination from '../components/Pagination';
import FormField from '../components/FormField';
import ConfirmModal from '../components/ConfirmModal';

const Categories = () => {
  const { user, isOwner } = useAuth();
  const [categoryList, setCategoryList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create, edit
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, category: null });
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
    parentCategory: ''
  });

  // Fetch categories
  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await categories.getAll(filters);
      const responseData = response.data;
      
      // Handle the backend response structure: { success: true, data: { categories, meta } }
      if (responseData.success && responseData.data) {
        setCategoryList(Array.isArray(responseData.data.categories) ? responseData.data.categories : []);
        setPagination(responseData.data.meta || {
          page: 1,
          totalPages: 1,
          total: responseData.data.categories ? responseData.data.categories.length : 0,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false
        });
      } else {
        // Fallback for different response structures
        const categoryData = responseData.categories || responseData.data || responseData || [];
        setCategoryList(Array.isArray(categoryData) ? categoryData : []);
        setPagination({
          page: 1,
          totalPages: 1,
          total: Array.isArray(categoryData) ? categoryData.length : 0,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false
        });
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      alert('Error loading categories');
      setCategoryList([]);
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
    fetchCategories();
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
        await categories.create(formData);
        alert('Category created successfully!');
      } else {
        await categories.update(selectedCategory._id, formData);
        alert('Category updated successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchCategories();
    } catch (error) {
      console.error('Error saving category:', error);
      alert(error.response?.data?.message || 'Error saving category');
    } finally {
      setLoading(false);
    }
  };

  // Handle edit
  const handleEdit = (category) => {
    setSelectedCategory(category);
    setFormData({
      name: category.name,
      parentCategory: category.parentCategory?._id || ''
    });
    setModalMode('edit');
    setShowModal(true);
  };

  // Handle delete
  const handleDelete = async () => {
    setLoading(true);
    try {
      await categories.delete(deleteModal.category._id);
      alert('Category deleted successfully!');
      setDeleteModal({ show: false, category: null });
      fetchCategories();
    } catch (error) {
      console.error('Error deleting category:', error);
      alert(error.response?.data?.message || 'Error deleting category');
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      parentCategory: ''
    });
    setSelectedCategory(null);
  };

  // Table columns
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { 
      key: 'parentCategory', 
      label: 'Parent Category',
      render: (value, row) => value?.name || '-'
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
      onClick: (category) => setDeleteModal({ show: true, category }),
      className: 'text-danger hover:text-red-700'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
        <button
          onClick={() => {
            resetForm();
            setModalMode('create');
            setShowModal(true);
          }}
          className="btn-primary"
        >
          + Add Category
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-64">
            <FormField
              label="Search Categories"
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search by name or description..."
            />
          </div>
        </div>
      </div>

      {/* Categories Table */}
      <Table
        columns={columns}
        data={categoryList}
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
                {modalMode === 'create' ? 'Add Category' : 'Edit Category'}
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
                label="Name *"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />

              <FormField
                label="Parent Category"
                type="select"
                value={formData.parentCategory}
                onChange={(e) => setFormData({ ...formData, parentCategory: e.target.value })}
                options={[
                  { value: '', label: 'None (Root Category)' },
                  ...(Array.isArray(categoryList) ? categoryList : [])
                    .filter(cat => cat._id !== selectedCategory?._id)
                    .map(cat => ({ value: cat._id, label: cat.name }))
                ]}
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
        title="Delete Category"
        message={`Are you sure you want to delete "${deleteModal.category?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ show: false, category: null })}
        loading={loading}
      />
    </div>
  );
};

export default Categories;
