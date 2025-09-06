import React, { useState } from 'react';
import { reports } from '../api/endpoints';
import FormField from '../components/FormField';

const Reports = () => {
    const [loading, setLoading] = useState({});
    const [filters, setFilters] = useState({
        inventory: { category: '', lowStock: false },
        sales: { startDate: '', endDate: '', customerId: '' },
        purchases: { startDate: '', endDate: '', supplierId: '' },
        profit: { startDate: '', endDate: '' }
    });

    // Handle filter changes
    const handleFilterChange = (reportType, key, value) => {
        setFilters(prev => ({
            ...prev,
            [reportType]: {
                ...prev[reportType],
                [key]: value
            }
        }));
    };

    // Download report
    const downloadReport = async (reportType, format) => {
        const loadingKey = `${reportType}_${format}`;
        setLoading(prev => ({ ...prev, [loadingKey]: true }));

        try {
            let response;
            const params = filters[reportType];

            switch (reportType) {
                case 'inventory':
                    response = await reports.getInventory({ ...params, format });
                    break;
                case 'sales':
                    response = await reports.getSales({ ...params, format });
                    break;
                case 'purchases':
                    response = await reports.getPurchases({ ...params, format });
                    break;
                case 'profit':
                    response = await reports.getProfit({ ...params, format });
                    break;
                default:
                    throw new Error('Invalid report type');
            }

            // Create download link
            const blob = new Blob([response.data], {
                type: format === 'csv' ? 'text/csv' : 'application/pdf'
            });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${reportType}_report_${new Date().toISOString().split('T')[0]}.${format}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            alert(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report downloaded successfully!`);
        } catch (error) {
            console.error('Error downloading report:', error);
            alert(error.response?.data?.message || 'Error downloading report');
        } finally {
            setLoading(prev => ({ ...prev, [loadingKey]: false }));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
               
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Inventory Report */}
                <div className="card">
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                        📦 Inventory Report
                    </h3>
                    <p className="text-gray-600 mb-4">
                        Export current inventory with stock levels, values, and product details.
                    </p>

                    <div className="space-y-3 mb-4">
                        <FormField
                            label="Category Filter"
                            type="select"
                            value={filters.inventory.category}
                            onChange={(e) => handleFilterChange('inventory', 'category', e.target.value)}
                            options={[
                                { value: '', label: 'All Categories' },
                                // Add category options here if needed
                            ]}
                        />

                        <div className="flex items-center">
                            <label className="flex items-center">
                                <input
                                    type="checkbox"
                                    checked={filters.inventory.lowStock}
                                    onChange={(e) => handleFilterChange('inventory', 'lowStock', e.target.checked)}
                                    className="mr-2"
                                />
                                Low Stock Items Only
                            </label>
                        </div>
                    </div>

                    <div className="flex space-x-2">
                        <button
                            onClick={() => downloadReport('inventory', 'csv')}
                            disabled={loading.inventory_csv}
                            className="btn-primary flex-1"
                        >
                            {loading.inventory_csv ? 'Generating...' : 'Download CSV'}
                        </button>
                        
                    </div>
                </div>

                {/* Sales Report */}
                <div className="card">
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                        💰 Sales Report
                    </h3>
                    <p className="text-gray-600 mb-4">
                        Export sales data with date filters, customer details, and revenue analysis.
                    </p>

                    <div className="space-y-3 mb-4">
                        <div className="grid grid-cols-2 gap-2">
                            <FormField
                                label="Start Date"
                                type="date"
                                value={filters.sales.startDate}
                                onChange={(e) => handleFilterChange('sales', 'startDate', e.target.value)}
                            />

                            <FormField
                                label="End Date"
                                type="date"
                                value={filters.sales.endDate}
                                onChange={(e) => handleFilterChange('sales', 'endDate', e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex space-x-2">
                        <button
                            onClick={() => downloadReport('sales', 'csv')}
                            disabled={loading.sales_csv}
                            className="btn-primary flex-1"
                        >
                            {loading.sales_csv ? 'Generating...' : 'Download CSV'}
                        </button>
                     
                    </div>
                </div>

                {/* Purchase Report */}
                <div className="card">
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                        🛒 Purchase Report
                    </h3>
                    <p className="text-gray-600 mb-4">
                        Export purchase orders with supplier information and cost analysis.
                    </p>

                    <div className="space-y-3 mb-4">
                        <div className="grid grid-cols-2 gap-2">
                            <FormField
                                label="Start Date"
                                type="date"
                                value={filters.purchases.startDate}
                                onChange={(e) => handleFilterChange('purchases', 'startDate', e.target.value)}
                            />

                            <FormField
                                label="End Date"
                                type="date"
                                value={filters.purchases.endDate}
                                onChange={(e) => handleFilterChange('purchases', 'endDate', e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex space-x-2">
                        <button
                            onClick={() => downloadReport('purchases', 'csv')}
                            disabled={loading.purchases_csv}
                            className="btn-primary flex-1"
                        >
                            {loading.purchases_csv ? 'Generating...' : 'Download CSV'}
                        </button>
                      
                    </div>
                </div>

                {/* Profit Report */}
                <div className="card">
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                        📈 Profit Report
                    </h3>
                    <p className="text-gray-600 mb-4">
                        Export profit analysis with revenue, costs, and margin calculations.
                    </p>

                    <div className="space-y-3 mb-4">
                        <div className="grid grid-cols-2 gap-2">
                            <FormField
                                label="Start Date"
                                type="date"
                                value={filters.profit.startDate}
                                onChange={(e) => handleFilterChange('profit', 'startDate', e.target.value)}
                            />

                            <FormField
                                label="End Date"
                                type="date"
                                value={filters.profit.endDate}
                                onChange={(e) => handleFilterChange('profit', 'endDate', e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex space-x-2">
                        <button
                            onClick={() => downloadReport('profit', 'csv')}
                            disabled={loading.profit_csv}
                            className="btn-primary flex-1"
                        >
                            {loading.profit_csv ? 'Generating...' : 'Download CSV'}
                        </button>
                      
                    </div>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="card">
                <h3 className="text-lg font-semibold mb-4">📊 Quick Export Options</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <button
                        onClick={() => downloadReport('inventory', 'csv')}
                        disabled={loading.inventory_csv}
                        className="btn-outline flex flex-col items-center py-4"
                    >
                        <span className="text-2xl mb-2">📦</span>
                        <span className="text-sm">Current Inventory</span>
                    </button>

                    <button
                        onClick={() => downloadReport('sales', 'csv')}
                        disabled={loading.sales_csv}
                        className="btn-outline flex flex-col items-center py-4"
                    >
                        <span className="text-2xl mb-2">💰</span>
                        <span className="text-sm">This Month Sales</span>
                    </button>

                    <button
                        onClick={() => downloadReport('purchases', 'csv')}
                        disabled={loading.purchases_csv}
                        className="btn-outline flex flex-col items-center py-4"
                    >
                        <span className="text-2xl mb-2">🛒</span>
                        <span className="text-sm">Recent Purchases</span>
                    </button>

                    <button
                        onClick={() => downloadReport('profit', 'pdf')}
                        disabled={loading.profit_pdf}
                        className="btn-outline flex flex-col items-center py-4"
                    >
                        <span className="text-2xl mb-2">📈</span>
                        <span className="text-sm">Profit Summary</span>
                    </button>
                </div>
            </div>

        </div>
    );
};

export default Reports;
