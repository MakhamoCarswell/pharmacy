
import { useState, useEffect } from 'react';
import type { MedicationDispense } from '../../../types/Pharmacy';

const PrescriptionCard = () => {
  const [dispenses, setDispenses] = useState<MedicationDispense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        const response = await fetch(`${serverUrl}/api/med-dis`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch prescription data');
        }

        const data = await response.json();
        setDispenses(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Calculate prescription metrics
  const totalPrescriptions = dispenses.length;
  const newPrescriptions = dispenses.filter(p => p.status === 'preparation').length;
  const inProgressPrescriptions = dispenses.filter(p => p.status === 'in-progress').length;
  const completedPrescriptions = dispenses.filter(p => p.status === 'completed').length;
  const cancelledPrescriptions = dispenses.filter(p => p.status === 'cancelled').length;

  // Calculate percentages
  const newPrescriptionsPercentage = totalPrescriptions > 0 ? 
    Math.round((newPrescriptions / totalPrescriptions) * 100) : 0;
  const inProgressPercentage = totalPrescriptions > 0 ? 
    Math.round((inProgressPrescriptions / totalPrescriptions) * 100) : 0;
  const completedPercentage = totalPrescriptions > 0 ? 
    Math.round((completedPrescriptions / totalPrescriptions) * 100) : 0;
  const cancelledPercentage = totalPrescriptions > 0 ? 
    Math.round((cancelledPrescriptions / totalPrescriptions) * 100) : 0;

  if (loading) return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100 h-full flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
    </div>
  );

  if (error) return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100 p-4 text-red-500">
      Error: {error}
    </div>
  );

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100 hover:shadow-md transition-all duration-200">
      <div className='bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-2'>
        <h3 className='text-white font-semibold flex items-center text-sm'>
          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 00.994-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z" />
          </svg>
          Prescription Queue
        </h3>
      </div>
      
      <div className='p-3 space-y-1'>
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-medium text-gray-600">New</h2>
          <span className="text-base font-bold text-blue-600">
            {newPrescriptions}
          </span>
        </div>
        <div className='grid grid-cols-2 gap-1 items-center'>
          <div className='w-full bg-gray-200 rounded-full h-2'>
            <div 
              className='bg-blue-500 h-2 rounded-full' 
              style={{ width: `${newPrescriptionsPercentage}%` }}
            ></div>
          </div>
          <div className="flex justify-end">
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
              {newPrescriptionsPercentage}%
            </span>
          </div>
        </div>
        <hr className="border-t border-gray-200" />
      </div>
      
      <div className='p-3 space-y-1'>
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-medium text-gray-600">In Progress</h2>
          <span className="text-base font-bold text-yellow-600">
            {inProgressPrescriptions}
          </span>
        </div>
        <div className='grid grid-cols-2 gap-1 items-center'>
          <div className='w-full bg-gray-200 rounded-full h-2'>
            <div 
              className='bg-yellow-500 h-2 rounded-full' 
              style={{ width: `${inProgressPercentage}%` }}
            ></div>
          </div>
          <div className="flex justify-end">
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-yellow-100 text-yellow-800">
              {inProgressPercentage}%
            </span>
          </div>
        </div>
        <hr className="border-t border-gray-200" />
      </div>
      
      <div className='p-3 space-y-1'>
        <div className="flex justify-between items-center">
          <div className='flex flex-col'>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Completed:</span>
              <span className="text-sm font-bold text-green-600 ml-2">
                {completedPrescriptions}
              </span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-sm font-medium text-gray-600">Cancelled:</span>
              <span className="text-sm font-bold text-red-600 ml-2">
                {cancelledPrescriptions}
              </span>
            </div>
          </div>
        </div>
        <div className='grid grid-cols-2 gap-1 items-center'>
          <div className='w-full bg-gray-200 rounded-full h-2'>
            <div 
              className='bg-green-500 h-2 rounded-full' 
              style={{ width: `${completedPercentage}%` }}
            ></div>
          </div>
          <div className='w-full bg-gray-200 rounded-full h-2'>
            <div 
              className='bg-red-500 h-2 rounded-full' 
              style={{ width: `${cancelledPercentage}%` }}
            ></div>
          </div>
        </div>
      </div>
      
      <div className="flex px-3 py-2 bg-gray-50 items-center justify-between">
        <span className="text-sm font-bold text-gray-800">
          Total: {totalPrescriptions}
        </span>
        <button className="text-xs font-medium text-blue-600 hover:text-blue-800">
          View Report →
        </button>
      </div>
    </div>
  );
};

export default PrescriptionCard;