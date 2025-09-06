import React, { useState, useEffect } from 'react';
import { useAuth } from '../state/authContext';
import { users, auth } from '../api/endpoints';
import Table from '../components/Table';
import FormField from '../components/FormField';
import ConfirmModal from '../components/ConfirmModal';

const Settings = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [userList, setUserList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ show: false, user: null });
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Fetch users (owner only)
  const fetchUsers = async () => {
    if (user?.role !== 'owner') return;
    
    setLoading(true);
    try {
      const response = await users.getAll();
      console.log('Users API response:', response.data); // Debug log
      
      // Handle the backend response structure: { success: true, data: { users, meta } }
      if (response.data.success && response.data.data) {
        setUserList(Array.isArray(response.data.data.users) ? response.data.data.users : []);
      } else {
        // Fallback for different response structures
        setUserList(Array.isArray(response.data?.users) ? response.data.users : []);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      alert('Error loading users. Please check the console for details.');
      setUserList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setProfileData({
      name: user?.name || '',
      email: user?.email || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    
    if (user?.role === 'owner') {
      fetchUsers();
    }
  }, [user]);

  // Handle profile update
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const updateData = {
        name: profileData.name,
        email: profileData.email
      };

      // Add password if changing
      if (profileData.newPassword) {
        if (profileData.newPassword !== profileData.confirmPassword) {
          alert('New passwords do not match');
          return;
        }
        updateData.currentPassword = profileData.currentPassword;
        updateData.password = profileData.newPassword;
      }

      await users.update(user._id, updateData);
      alert('Profile updated successfully!');
      
      // Clear password fields
      setProfileData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }));
    } catch (error) {
      console.error('Error updating profile:', error);
      alert(error.response?.data?.message || 'Error updating profile');
    } finally {
      setLoading(false);
    }
  };

  // Handle user deletion
  const handleDeleteUser = async () => {
    if (!deleteModal.user?._id) {
      return;
    }
    
    setLoading(true);
    try {
      await users.delete(deleteModal.user._id);
      alert('User deleted successfully!');
      setDeleteModal({ show: false, user: null });
      fetchUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      alert(error.response?.data?.message || 'Error deleting user');
    } finally {
      setLoading(false);
    }
  };

  // User table columns
  const userColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email' },
    { 
      key: 'role', 
      label: 'Role',
      render: (value) => (
        <span className={`badge ${value === 'owner' ? 'badge-success' : 'badge-warning'}`}>
          {value}
        </span>
      )
    },
    { 
      key: 'createdAt', 
      label: 'Created',
      render: (value) => new Date(value).toLocaleDateString()
    }
  ];

  // User table actions
  const userActions = [
    {
      label: 'Delete',
      onClick: (userData) => setDeleteModal({ show: true, user: userData }),
      className: 'text-danger hover:text-red-700',
      condition: (userData) => userData._id !== user._id // Can't delete self
    }
  ];

  const tabs = [
    { id: 'profile', label: '👤 Profile', icon: '👤' },
    ...(user?.role === 'owner' ? [{ id: 'users', label: '👥 Users', icon: '👥' }] : []),
    // { id: 'system', label: '🔧 System', icon: '🔧' }
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
      
      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">👤 Profile Information</h3>
            
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <FormField
                label="Name"
                type="text"
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                required
              />
              
              <FormField
                label="Email"
                type="email"
                value={profileData.email}
                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                required
              />
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Change Password (Leave blank to keep current)
                </label>
                
                <div className="space-y-3">
                  <FormField
                    label="Current Password"
                    type="password"
                    value={profileData.currentPassword}
                    onChange={(e) => setProfileData({ ...profileData, currentPassword: e.target.value })}
                  />
                  
                  <FormField
                    label="New Password"
                    type="password"
                    value={profileData.newPassword}
                    onChange={(e) => setProfileData({ ...profileData, newPassword: e.target.value })}
                  />
                  
                  <FormField
                    label="Confirm New Password"
                    type="password"
                    value={profileData.confirmPassword}
                    onChange={(e) => setProfileData({ ...profileData, confirmPassword: e.target.value })}
                  />
                </div>
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? 'Updating...' : 'Update Profile'}
              </button>
            </form>
          </div>
          
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">🔐 Account Security</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Role</label>
                <div className="mt-1">
                  <span className={`badge ${user?.role === 'owner' ? 'badge-success' : 'badge-warning'}`}>
                    {user?.role}
                  </span>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Last Login</label>
                <div className="mt-1 text-sm text-gray-900">{new Date().toLocaleString()}</div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Account Created</label>
                <div className="mt-1 text-sm text-gray-900">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <button
                  onClick={logout}
                  className="btn-secondary w-full"
                >
                  🚪 Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Tab (Owner Only) */}
      {activeTab === 'users' && user?.role === 'owner' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">👥 User Management</h3>
            <div className="text-sm text-gray-600">
              Total Users: {Array.isArray(userList) ? userList.length : 0}
            </div>
          </div>
          
          <Table
            columns={userColumns}
            data={userList}
            actions={userActions}
            loading={loading}
          />
        
        </div>
      )}

      

      {/* Delete User Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.show}
        title="Delete User"
        message={`Are you sure you want to delete user "${deleteModal.user?.name}"? This action cannot be undone.`}
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteModal({ show: false, user: null })}
        loading={loading}
      />
    </div>
  );
};

export default Settings;
