import React from "react";

interface NotificationSkeletonProps {
  darkMode?: boolean;
}

const NotificationSkeleton: React.FC<NotificationSkeletonProps> = ({ darkMode }) => {
  return (
    <div className={`p-4 border-b ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
      <div className="flex items-start space-x-3">
        <div className={`h-10 w-10 rounded-full ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
        <div className="flex-1 space-y-2">
          <div className={`h-4 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`} style={{ width: '70%' }}></div>
          <div className={`h-3 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`} style={{ width: '90%' }}></div>
          <div className={`h-3 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`} style={{ width: '40%' }}></div>
        </div>
      </div>
    </div>
  );
};

export default NotificationSkeleton;