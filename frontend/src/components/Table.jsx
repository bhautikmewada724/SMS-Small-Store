import React from 'react';

const Table = ({ 
  columns = [], // Default to empty array
  data = [], // Default to empty array
  loading = false, 
  onSort, 
  sortBy, 
  sortOrder,
  onRowClick,
  actions = [], // Default to empty array
  canDelete = true // New prop to control delete visibility
}) => {
  // Ensure all props are valid
  const tableColumns = Array.isArray(columns) ? columns : [];
  const tableData = Array.isArray(data) ? data : [];
  const tableActions = Array.isArray(actions) ? actions : [];
  
  // Filter actions based on permissions
  const filteredActions = tableActions.filter(action => {
    if (action.label === 'Delete' && !canDelete) {
      return false;
    }
    return action.condition ? action.condition : true;
  });
  
  const handleSort = (column) => {
    if (onSort && column.sortable) {
      const newOrder = sortBy === column.key && sortOrder === 'asc' ? 'desc' : 'asc';
      onSort(column.key, newOrder);
    }
  };

  const getSortIcon = (column) => {
    if (!column.sortable || sortBy !== column.key) {
      return '';
    }
    return sortOrder === 'asc' ? ' ↑' : ' ↓';
  };

  if (loading) {
    return (
      <div className="card">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-4 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Handle case where no columns are provided
  if (tableColumns.length === 0) {
    return (
      <div className="card">
        <div className="text-center py-8 text-gray-500">
          No table structure defined
        </div>
      </div>
    );
  }

  return (
    <div className="card p-0 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              {tableColumns.map((column) => (
                <th
                  key={column.key || 'unknown'}
                  className={column.sortable ? 'cursor-pointer hover:bg-gray-100' : ''}
                  onClick={() => handleSort(column)}
                >
                  {column.label || column.key || 'Unknown'}
                  {getSortIcon(column)}
                </th>
              ))}
              {filteredActions.length > 0 && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {tableData.length === 0 ? (
              <tr>
                <td colSpan={tableColumns.length + (filteredActions.length > 0 ? 1 : 0)} className="text-center py-8 text-gray-500">
                  No data available
                </td>
              </tr>
            ) : (
              tableData.map((row, index) => {
                // Ensure row is an object
                const rowData = row && typeof row === 'object' ? row : {};
                
                return (
                  <tr 
                    key={rowData.id || rowData._id || index}
                    className={onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}
                    onClick={() => onRowClick && onRowClick(rowData)}
                  >
                    {tableColumns.map((column) => (
                      <td key={column.key || 'unknown'}>
                        {column.render 
                          ? column.render(rowData[column.key], rowData) 
                          : (rowData[column.key] || '-')
                        }
                      </td>
                    ))}
                    {filteredActions.length > 0 && (
                      <td>
                        <div className="flex space-x-2">
                          {filteredActions.map((action, actionIndex) => (
                            <button
                              key={actionIndex}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (action.onClick) {
                                  action.onClick(rowData);
                                }
                              }}
                              className={`px-3 py-1 text-sm rounded ${action.className || 'btn-secondary'}`}
                              title={action.label || 'Action'}
                            >
                              {action.icon || action.label || 'Action'}
                            </button>
                          ))}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Table;
