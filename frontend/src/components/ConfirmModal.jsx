import React from 'react';

const ConfirmModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = 'Confirm Action', 
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'warning' // warning, danger, info
}) => {
  if (!isOpen) return null;

  const typeColors = {
    warning: 'text-yellow-600',
    danger: 'text-red-600',
    info: 'text-blue-600'
  };

  const confirmButtonColors = {
    warning: 'btn-primary',
    danger: 'btn-danger',
    info: 'btn-primary'
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
      <div className="relative bg-white p-6 border w-96 shadow-lg rounded-md">
        <div className="mt-3">
          <div className="flex items-center">
            <div className={`flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full ${
              type === 'danger' ? 'bg-red-100' : 
              type === 'warning' ? 'bg-yellow-100' : 'bg-blue-100'
            } sm:mx-0 sm:h-10 sm:w-10`}>
              <span className={`text-xl ${typeColors[type]}`}>
                {type === 'danger' ? '⚠️' : type === 'warning' ? '⚠️' : 'ℹ️'}
              </span>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900" id="modal-title">
                {title}
              </h3>
              <div className="mt-2">
                <p className="text-sm text-gray-500">
                  {message}
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end space-x-4 mt-6">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={confirmButtonColors[type]}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
