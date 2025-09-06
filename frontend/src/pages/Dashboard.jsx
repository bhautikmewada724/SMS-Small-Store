import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { metrics, products, sales, purchases, categories, suppliers } from '../api/endpoints';
import { useUI } from '../state/uiContext';
import { useAuth } from '../state/authContext';
import Tile from '../components/Tile';
import FormField from '../components/FormField';

const Dashboard = () => {
  const navigate = useNavigate();
  const { setError, setLoading } = useUI();
  const { user, isOwner } = useAuth();
  const [dashboardData, setDashboardData] = useState({
    totalStockValue: '0.00',
    lowStockCount: 0,
    todaysSalesTotal: '0.00'
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  
  // Modal states
  const [showModal, setShowModal] = useState({ type: '', show: false });
  const [categoriesList, setCategoriesList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [loading, setLoadingState] = useState(false);
  
  // Form states
  const [productForm, setProductForm] = useState({
    name: '', category: '', unit: '', costPrice: '', sellingPrice: '', stock: '', supplier: '', sku: '', minStock: ''
  });
  const [saleForm, setSaleForm] = useState({
    customerName: '', items: [{ product: '', quantity: '', unitPrice: '' }], discount: 0, tax: 0
  });
  const [purchaseForm, setPurchaseForm] = useState({
    supplier: '', items: [{ product: '', quantity: '', unitCost: '' }], discount: 0, tax: 0
  });

  useEffect(() => {
    fetchDashboardData();
    fetchDropdownData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await metrics.getSummary();
      if (response.data && response.data.success && response.data.data) {
        setDashboardData(response.data.data);
      } else {
        // Fallback data if API response is unexpected
        setDashboardData({
          totalStockValue: '0.00',
          lowStockCount: 0,
          todaysSalesTotal: '0.00'
        });
      }
    } catch (error) {
      console.error('Dashboard data fetch error:', error);
      setError('Failed to load dashboard data');
      // Set fallback data on error
      setDashboardData({
        totalStockValue: '0.00',
        lowStockCount: 0,
        todaysSalesTotal: '0.00'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const [categoriesRes, suppliersRes, productsRes] = await Promise.all([
        categories.getAll(),
        suppliers.getAll(),
        products.getAll()
      ]);
      
      setCategoriesList(categoriesRes.data.data?.categories || []);
      setSuppliersList(suppliersRes.data.data?.suppliers || []);
      setProductsList(productsRes.data.data?.products || []);
    } catch (error) {
      console.error('Dropdown data fetch error:', error);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await metrics.search(query);
      if (response.data && response.data.success && response.data.data) {
        setSearchResults(Array.isArray(response.data.data) ? response.data.data : []);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    }
  };

  const openModal = (type) => {
    setShowModal({ type, show: true });
  };

  const closeModal = () => {
    setShowModal({ type: '', show: false });
    setProductForm({ name: '', category: '', unit: '', costPrice: '', sellingPrice: '', stock: '', supplier: '', sku: '', minStock: '' });
    setSaleForm({ customerName: '', items: [{ product: '', quantity: '', unitPrice: '' }], discount: 0, tax: 0 });
    setPurchaseForm({ supplier: '', items: [{ product: '', quantity: '', unitCost: '' }], discount: 0, tax: 0 });
  };

  const handleSubmit = async (type) => {
    setLoadingState(true);
    try {
      if (type === 'product') {
        await products.create(productForm);
        alert('Product added successfully!');
      } else if (type === 'sale') {
        await sales.create(saleForm);
        alert('Sale created successfully!');
      } else if (type === 'purchase') {
        await purchases.create(purchaseForm);
        alert('Purchase created successfully!');
      }
      closeModal();
      fetchDashboardData();
    } catch (error) {
      console.error('Form submission error:', error);
      alert('Error: ' + (error.response?.data?.error || 'Something went wrong'));
    } finally {
      setLoadingState(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.name || 'User'}! 👋
          </h1>
          <p className="text-gray-600 mt-1">
            {isOwner ? 'Store Owner Dashboard' : 'Staff Dashboard'} • {new Date().toLocaleDateString()}
          </p>
        </div>
        <div className="w-96">
          <FormField
            placeholder="Quick search products..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Search Results</h3>
          <div className="space-y-2">
            {searchResults.map((item) => (
              <div key={item._id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                <div>
                  <span className="font-medium">{item.name}</span>
                  {item.sku && <span className="text-gray-500 ml-2">({item.sku})</span>}
                  {item.category && <span className="text-gray-500 ml-2">- {item.category}</span>}
                </div>
                <span className="text-sm text-gray-600">Stock: {item.stock}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Metrics Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Tile
          title="Total Stock Value"
          value={`$${dashboardData.totalStockValue}`}
          subtitle="Current inventory value"
          icon="💰"
          color="primary"
        />
        
        <Tile
          title="Low Stock Items"
          value={dashboardData.lowStockCount}
          subtitle="Items below minimum stock"
          icon="⚠️"
          color={dashboardData.lowStockCount > 0 ? "warning" : "success"}
        />
        
        <Tile
          title="Today's Sales"
          value={`$${dashboardData.todaysSalesTotal}`}
          subtitle="Sales revenue today"
          icon="📈"
          color="success"
        />
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button 
            className="btn-primary flex flex-col items-center p-4"
            onClick={() => openModal('product')}
          >
            <span className="text-2xl mb-2">📦</span>
            <span>Add Product</span>
          </button>
          
          <button 
            className="btn-primary flex flex-col items-center p-4"
            onClick={() => openModal('sale')}
          >
            <span className="text-2xl mb-2">💰</span>
            <span>New Sale</span>
          </button>
          
          <button 
            className="btn-primary flex flex-col items-center p-4"
            onClick={() => openModal('purchase')}
          >
            <span className="text-2xl mb-2">🛒</span>
            <span>New Purchase</span>
          </button>
          
          <button 
            className="btn-primary flex flex-col items-center p-4"
            onClick={() => navigate('/reports')}
          >
            <span className="text-2xl mb-2">📊</span>
            <span>View Reports</span>
          </button>
          
          {isOwner && (
            <>
              <button 
                className="btn-secondary flex flex-col items-center p-4"
                onClick={() => navigate('/categories')}
              >
                <span className="text-2xl mb-2">🏷️</span>
                <span>Categories</span>
              </button>
              
              <button 
                className="btn-secondary flex flex-col items-center p-4"
                onClick={() => navigate('/suppliers')}
              >
                <span className="text-2xl mb-2">🏢</span>
                <span>Suppliers</span>
              </button>
              
              <button 
                className="btn-secondary flex flex-col items-center p-4"
                onClick={() => navigate('/settings')}
              >
                <span className="text-2xl mb-2">⚙️</span>
                <span>Settings</span>
              </button>
              
              <button 
                className="btn-secondary flex flex-col items-center p-4"
                onClick={() => navigate('/stock')}
              >
                <span className="text-2xl mb-2">📋</span>
                <span>Stock Adjustments</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Recent Activity Placeholder */}

      {/* Add Product Modal */}
      {showModal.type === 'product' && showModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold">Add New Product</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <FormField label="Name *" value={productForm.name} onChange={(e) => setProductForm({...productForm, name: e.target.value})} />
              <FormField label="Category" type="select" value={productForm.category} onChange={(e) => setProductForm({...productForm, category: e.target.value})} 
                options={[{value: '', label: 'Select Category'}, ...categoriesList.map(c => ({value: c._id, label: c.name}))]} />
              <FormField label="Unit" value={productForm.unit} onChange={(e) => setProductForm({...productForm, unit: e.target.value})} />
              <div className="grid grid-cols-2 gap-2">
                <FormField label="Cost Price" type="number" value={productForm.costPrice} onChange={(e) => setProductForm({...productForm, costPrice: e.target.value})} />
                <FormField label="Selling Price" type="number" value={productForm.sellingPrice} onChange={(e) => setProductForm({...productForm, sellingPrice: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField label="Stock" type="number" value={productForm.stock} onChange={(e) => setProductForm({...productForm, stock: e.target.value})} />
                <FormField label="Min Stock" type="number" value={productForm.minStock} onChange={(e) => setProductForm({...productForm, minStock: e.target.value})} />
              </div>
              <FormField label="SKU" value={productForm.sku} onChange={(e) => setProductForm({...productForm, sku: e.target.value})} />
              <div className="flex justify-end space-x-3 pt-4">
                <button onClick={closeModal} className="btn-secondary">Cancel</button>
                <button onClick={() => handleSubmit('product')} disabled={loading} className="btn-primary">
                  {loading ? 'Creating...' : 'Create Product'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Sale Modal */}
      {showModal.type === 'sale' && showModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold">New Sale</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <FormField label="Customer Name" value={saleForm.customerName} onChange={(e) => setSaleForm({...saleForm, customerName: e.target.value})} />
              <div className="border rounded p-3">
                <label className="block text-sm font-medium mb-2">Sale Items</label>
                {saleForm.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-3 gap-2 mb-2">
                    <FormField type="select" value={item.product} onChange={(e) => {
                      const newItems = [...saleForm.items];
                      newItems[index].product = e.target.value;
                      setSaleForm({...saleForm, items: newItems});
                    }} options={[{value: '', label: 'Select Product'}, ...productsList.map(p => ({value: p._id, label: p.name}))]} />
                    <FormField type="number" placeholder="Qty" value={item.quantity} onChange={(e) => {
                      const newItems = [...saleForm.items];
                      newItems[index].quantity = e.target.value;
                      setSaleForm({...saleForm, items: newItems});
                    }} />
                    <FormField type="number" placeholder="Price" value={item.unitPrice} onChange={(e) => {
                      const newItems = [...saleForm.items];
                      newItems[index].unitPrice = e.target.value;
                      setSaleForm({...saleForm, items: newItems});
                    }} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField label="Discount" type="number" value={saleForm.discount} onChange={(e) => setSaleForm({...saleForm, discount: e.target.value})} />
                <FormField label="Tax" type="number" value={saleForm.tax} onChange={(e) => setSaleForm({...saleForm, tax: e.target.value})} />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button onClick={closeModal} className="btn-secondary">Cancel</button>
                <button onClick={() => handleSubmit('sale')} disabled={loading} className="btn-primary">
                  {loading ? 'Creating...' : 'Create Sale'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Purchase Modal */}
      {showModal.type === 'purchase' && showModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold">New Purchase</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <FormField label="Supplier" type="select" value={purchaseForm.supplier} onChange={(e) => setPurchaseForm({...purchaseForm, supplier: e.target.value})}
                options={[{value: '', label: 'Select Supplier'}, ...suppliersList.map(s => ({value: s._id, label: s.name}))]} />
              <div className="border rounded p-3">
                <label className="block text-sm font-medium mb-2">Purchase Items</label>
                {purchaseForm.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-3 gap-2 mb-2">
                    <FormField type="select" value={item.product} onChange={(e) => {
                      const newItems = [...purchaseForm.items];
                      newItems[index].product = e.target.value;
                      setPurchaseForm({...purchaseForm, items: newItems});
                    }} options={[{value: '', label: 'Select Product'}, ...productsList.map(p => ({value: p._id, label: p.name}))]} />
                    <FormField type="number" placeholder="Qty" value={item.quantity} onChange={(e) => {
                      const newItems = [...purchaseForm.items];
                      newItems[index].quantity = e.target.value;
                      setPurchaseForm({...purchaseForm, items: newItems});
                    }} />
                    <FormField type="number" placeholder="Cost" value={item.unitCost} onChange={(e) => {
                      const newItems = [...purchaseForm.items];
                      newItems[index].unitCost = e.target.value;
                      setPurchaseForm({...purchaseForm, items: newItems});
                    }} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField label="Discount" type="number" value={purchaseForm.discount} onChange={(e) => setPurchaseForm({...purchaseForm, discount: e.target.value})} />
                <FormField label="Tax" type="number" value={purchaseForm.tax} onChange={(e) => setPurchaseForm({...purchaseForm, tax: e.target.value})} />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button onClick={closeModal} className="btn-secondary">Cancel</button>
                <button onClick={() => handleSubmit('purchase')} disabled={loading} className="btn-primary">
                  {loading ? 'Creating...' : 'Create Purchase'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
};

export default Dashboard;
