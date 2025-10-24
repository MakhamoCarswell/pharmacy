import React, { useState } from 'react';
import { 
  FaPills, 
  FaChevronDown, 
  FaChevronUp, 
  FaFlask, 
  FaIndustry, 
  FaBarcode,
  FaCalendarAlt,
  FaBoxes,
  FaExclamationTriangle
} from 'react-icons/fa';
import { HiStatusOnline, HiStatusOffline } from 'react-icons/hi';
//import { grainBackgrounds } from '../../../background/grainBackgrounds';
import type { Medication, Stock } from "../../../types/Pharmacy";

interface MedicationDetailsProps {
  medication: Medication;
  stock?: Stock;
  status?: 'draft' | 'active' | 'completed' | 'cancelled';
  onSendToPharmacy: () => void;
  patientId?: string;
  patientName?: string;
  selectedRequest?: unknown;
  medicationId?: string;
  requestId?: string;
}

const MedicationDetails: React.FC<MedicationDetailsProps> = ({ 
  medication,
  requestId, 
  stock, 
  status = 'draft'
}) => {
  const [showDetails, setShowDetails] = useState(true);
  const [priority, setPriority] = useState<'normal' | 'high'>('normal');

  const formatDate = (dateString: string): string => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const statusConfig = {
    draft: { color: 'bg-yellow-100 text-yellow-800', icon: <HiStatusOffline className="text-yellow-500" /> },
    active: { color: 'bg-green-100 text-green-800', icon: <HiStatusOnline className="text-green-500" /> },
    completed: { color: 'bg-blue-100 text-blue-800', icon: <HiStatusOnline className="text-blue-500" /> },
    cancelled: { color: 'bg-red-100 text-red-800', icon: <FaExclamationTriangle className="text-red-500" /> }
  };

  return (
    <div className=" rounded-xl shadow-lg overflow-hidden ">
      {/* Header */}
      <div className="bg-[url('https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')] bg-cover bg-center p-6 text-white relative">
  {/* Overlay to make text more readable */}
  <div className="absolute inset-0 bg-black/40"></div>
  <div className="relative z-10">
    <div className="flex justify-between items-center">
      <div className="flex items-center space-x-4">
        <div className="bg-white/20 p-3 rounded-lg backdrop-blur-sm">
          <FaPills className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Prescription Details</h1>
          <p className="text-amber-100">Medication ID: {medication.medicationId}</p>
        </div>
      </div>
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg flex items-center text-sm font-medium transition-colors"
      >
        {showDetails ? (
          <>
            <span>Hide Details</span>
            <FaChevronUp className="ml-2" />
          </>
        ) : (
          <>
            <span>Show Details</span>
            <FaChevronDown className="ml-2" />
          </>
        )}
      </button>
    </div>
  </div>
</div>

      {/* Main Content */}
      {showDetails && (
        <div className="p-2 space-y-6">
          {/* Medication Summary Card */}
          <div className="bg-gradient-to-r from-blue-100/70 to-pink-100/50 rounded-lg border border-gray-300/50 p-5 shadow-sm"
           
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-3">
                <div className="bg-amber-50 p-3 rounded-lg">
                  <FaPills className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Medication</h3>
                  <p className="text-lg font-semibold text-gray-800">{medication.ingredient}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <FaFlask className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Form</h3>
                  <p className="text-lg font-semibold text-gray-800 capitalize">{medication.form}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="bg-purple-50 p-3 rounded-lg">
                  <FaIndustry className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Manufacturer</h3>
                  <p className="text-lg font-semibold text-gray-800">{medication.manufacturer}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Details Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Basic Information */}
              
              <div className="bg-white/50 rounded-lg p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <FaPills className="text-amber-600 mr-2" />
                  Basic Information
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                        Product Code
                      </label>
                      <p className="text-sm font-medium text-gray-800 font-mono">{medication.code}</p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                        Status
                      </label>
                      <div className="flex items-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusConfig[status].color}`}>
                          {statusConfig[status].icon}
                          <span className="ml-1">{status}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1"
                    
                    >
                      Active Ingredient
                    </label>
                    <p className="text-sm font-medium text-gray-800">{medication.ingredient}</p>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as 'normal' | 'high')}
                      className={`mt-1 block w-full pl-3 pr-10 py-2 text-base border rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                        priority === 'high' 
                          ? 'border-red-300 bg-red-50 text-red-800 focus:ring-red-500' 
                          : 'border-gray-300 bg-gray-50 focus:ring-amber-500'
                      }`}
                    >
                      <option value="normal">Normal Priority</option>
                      <option value="high">High Priority</option>
                    </select>
                    {priority === 'high' && (
                      <p className="mt-2 text-sm text-red-600">
                        This medication will be prioritized for processing
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Stock Information */}
              {stock && (
                <div className="bg-white/50 rounded-lg p-5 shadow-sm"
                 
                >
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <FaBoxes className="text-amber-600 mr-2" />
                    Stock Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                        Available Quantity
                      </label>
                      <p className="text-xl font-bold text-gray-800">{stock.quantity} units</p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                        Batch Number
                      </label>
                      <div className="flex items-center">
                        <FaBarcode className="text-gray-400 mr-2" />
                        <p className="text-xl font-bold text-gray-800 font-mono">{stock.batchNumber}</p>
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                        Expiry Date
                      </label>
                      <div className="flex items-center">
                        <FaCalendarAlt className="text-gray-400 mr-2" />
                        <p className="text-xl font-bold text-gray-800">
                          {formatDate(typeof stock.expiryDate === 'string' ? stock.expiryDate : stock.expiryDate.toISOString())}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Status Information */}
              <div className="bg-white/50 rounded-lg p-5 shadow-sm"
              
              >
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <HiStatusOnline className="text-amber-600 mr-2" />
                  Prescription Status
                </h3>
                <div className="space-y-2 ">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Current Status:</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusConfig[status].color} flex items-center`}>
                      {statusConfig[status].icon}
                      <span className="ml-1 capitalize">{status}</span>
                    </span>
                  </div>
                  {status === 'draft' && (
                    <p className="text-sm text-gray-500 mt-2">
                      This prescription is in draft status and hasn't been sent to the pharmacy yet.
                    </p>
                  )}
                  {status === 'active' && (
                    <p className="text-sm text-green-600 mt-2">
                      This prescription has been successfully sent to the pharmacy.
                    </p>
                  )}
                  {status === 'completed' && (
                    <p className="text-sm text-blue-600 mt-2">
                      This prescription has been completed by the pharmacy.
                    </p>
                  )}
                  {status === 'cancelled' && (
                    <p className="text-sm text-red-600 mt-2">
                      This prescription has been cancelled and is no longer active.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Request ID Footer */}
          <div className="bg-gray-50/50 shadow-md px-6 py-3 rounded-lg border border-gray-200 flex justify-between items-center"
          
          >
            <p className="text-sm text-black">
              Prescription ID: {requestId}
            </p>
            <p className="text-sm text-black">
              Medication ID: {medication.medicationId}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicationDetails;