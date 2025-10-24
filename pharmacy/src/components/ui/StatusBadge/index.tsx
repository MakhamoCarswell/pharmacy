// src/components/ui/StatusBadge.tsx
import React from 'react';

type Status = 'active' | 'completed' | 'cancelled' | 'draft' | 'processing';

interface StatusBadgeProps {
  status: Status;
  count: number;
  className?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, count, className = '' }) => {
  const statusConfig = {
    active: {
      bg: 'bg-blue-50',
      text: 'text-blue-700',
      border: 'border-blue-100',
      short: 'A',
      label: 'Active'
    },
    completed: {
      bg: 'bg-purple-50',
      text: 'text-purple-700',
      border: 'border-purple-100',
      short: 'C',
      label: 'Completed'
    },
    cancelled: {
      bg: 'bg-red-50',
      text: 'text-red-700',
      border: 'border-red-100',
      short: 'X',
      label: 'Cancelled'
    },
    draft: {
      bg: 'bg-gray-50',
      text: 'text-gray-700',
      border: 'border-gray-100',
      short: 'D',
      label: 'Draft'
    },
    processing: {
      bg: 'bg-yellow-50',
      text: 'text-yellow-700',
      border: 'border-yellow-100',
      short: 'P',
      label: 'Processing'
    }
  };

  const config = statusConfig[status] || statusConfig.draft;

  return (
    <span 
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs leading-4 font-medium border ${config.bg} ${config.text} ${config.border} ${className}`}
      title={`${count} ${config.label.toLowerCase()} items`}
    >
      <span className="font-bold mr-1">{count}</span>
      {config.short}
    </span>
  );
};

export default StatusBadge;