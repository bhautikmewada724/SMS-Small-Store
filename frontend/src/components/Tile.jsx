import React from 'react';

const Tile = ({ title, value, subtitle, icon, color = 'primary', onClick }) => {
  const colorClasses = {
    primary: 'bg-primary text-white',
    success: 'bg-green-500 text-white',
    warning: 'bg-yellow-500 text-white',
    danger: 'bg-red-500 text-white',
    info: 'bg-blue-500 text-white',
  };

  const tileClass = `card ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''} ${colorClasses[color]}`;

  return (
    <div className={tileClass} onClick={onClick}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold mb-2">{title}</h3>
          <p className="text-2xl font-bold mb-1">{value}</p>
          {subtitle && (
            <p className="text-sm opacity-90">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className="text-3xl opacity-80 ml-4">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};

export default Tile;
