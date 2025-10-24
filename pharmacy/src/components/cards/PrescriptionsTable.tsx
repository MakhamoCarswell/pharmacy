import { useState, useEffect } from 'react';
import { 
  FaSearch, 
  FaFilter, 
  FaChevronUp, 
  FaChevronDown,
  FaUser,
  FaPills,
  FaCalendarAlt,
  FaSortAmountDown,
  FaSortAmountUp,
  FaInfoCircle,
  
} from 'react-icons/fa';

import type { MedicationDispense, Medication, Patient } from '../../types/Pharmacy';
import React from 'react';

const statusOptions = [
  { value: 'all', label: 'All Statuses', color: 'bg-gray-100 text-gray-800' },
  { value: 'preparation', label: 'Preparation', color: 'bg-blue-100 text-blue-800' },
  { value: 'in-progress', label: 'In Progress', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'completed', label: 'Ready for Pickup', color: 'bg-green-100 text-green-800' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' },
];

interface Prescription {
  id: string;
  patientName: string;
  patientDob: string;
  patientGender: string;
  medication: string;
  quantity: number;
  dateFilled: string;
  status: string;
  dispenseId: string;
}

const PrescriptionsTable = () => {
  const [dispenses, setDispenses] = useState<MedicationDispense[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{key: keyof Prescription; direction: 'ascending' | 'descending'} | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        
        const [dispensesRes, medicationsRes, patientsRes] = await Promise.all([
          fetch(`${serverUrl}/api/med-dis`),
          fetch(`${serverUrl}/api/medication`),
          fetch(`${serverUrl}/api/patient`)
        ]);

        if (!dispensesRes.ok || !medicationsRes.ok || !patientsRes.ok) {
          throw new Error('Failed to fetch data');
        }

        const [dispensesData, medicationsData, patientsData] = await Promise.all([
          dispensesRes.json(),
          medicationsRes.json(),
          patientsRes.json()
        ]);

        setDispenses(dispensesData);
        setMedications(medicationsData);
        setPatients(patientsData);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const requestSort = (key: keyof Prescription) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  const getSortIcon = (key: keyof Prescription) => {
    if (!sortConfig || sortConfig.key !== key) return <FaSortAmountDown className="text-gray-400 ml-1" />;
    return sortConfig.direction === 'ascending' 
      ? <FaSortAmountUp className="text-blue-500 ml-1" /> 
      : <FaSortAmountDown className="text-blue-500 ml-1" />;
  };

  // Process data into prescriptions
  const processedPrescriptions: Prescription[] = dispenses
    .map(dispense => {
      const patient = patients.find(p => p.patientId === dispense.patientId);
      const medication = medications.find(m => m.medicationId === dispense.medicationId);
      
      return {
        id: dispense.identifier,
        patientName: patient?.name || 'Unknown',
        patientDob: patient?.birthDate ? new Date(patient.birthDate).toLocaleDateString() : 'N/A',
        patientGender: patient?.gender || 'N/A',
        medication: medication?.ingredient || 'Unknown medication',
        quantity: dispense.quantity,
        dateFilled: dispense.whenPrepared ? new Date(dispense.whenPrepared).toLocaleDateString() : 'N/A',
        status: dispense.status,
        dispenseId: dispense.dispenseId
      };
    });

  // Apply sorting
  const sortedPrescriptions = [...processedPrescriptions];
  if (sortConfig) {
    sortedPrescriptions.sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) {
        return sortConfig.direction === 'ascending' ? -1 : 1;
      }
      if (a[sortConfig.key] > b[sortConfig.key]) {
        return sortConfig.direction === 'ascending' ? 1 : -1;
      }
      return 0;
    });
  }

  // Apply search and status filters
  const filteredPrescriptions = sortedPrescriptions.filter(prescription => {
    const matchesSearch = 
      prescription.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prescription.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prescription.medication.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = selectedStatus === 'all' || prescription.status === selectedStatus;
    
    return matchesSearch && matchesStatus;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredPrescriptions.length / itemsPerPage);
  const paginatedPrescriptions = filteredPrescriptions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getStatusBadge = (status: string) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.color : 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (status: string) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.label : status;
  };

  const toggleRowExpand = (id: string) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 text-red-700 dark:text-red-200">
        <div className="flex items-center">
          <FaInfoCircle className="mr-2" />
          <div>
            <p className="font-bold">Error</p>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaSearch className="h-5 w-5 text-gray-400 dark:text-gray-500" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
              placeholder="Search prescriptions..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>
        
        <div className="flex gap-3">
          <div className="relative w-48">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaFilter className="h-5 w-5 text-gray-400 dark:text-gray-500" />
            </div>
            <select
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                onClick={() => requestSort('id')}
              >
                <div className="flex items-center">
                  Prescription ID
                  {getSortIcon('id')}
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                onClick={() => requestSort('patientName')}
              >
                <div className="flex items-center">
                  <FaUser className="mr-2" />
                  Patient
                  {getSortIcon('patientName')}
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                onClick={() => requestSort('medication')}
              >
                <div className="flex items-center">
                  <FaPills className="mr-2" />
                  Medication
                  {getSortIcon('medication')}
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                onClick={() => requestSort('dateFilled')}
              >
                <div className="flex items-center">
                  <FaCalendarAlt className="mr-2" />
                  Date Filled
                  {getSortIcon('dateFilled')}
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                onClick={() => requestSort('status')}
              >
                Status
                {getSortIcon('status')}
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                Details
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {paginatedPrescriptions.length > 0 ? (
              paginatedPrescriptions.map((prescription) => (
                <React.Fragment key={prescription.dispenseId}>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{prescription.id}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 dark:text-blue-300 font-medium">
                            {prescription.patientName.split(' ').map(n => n[0]).join('').toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">{prescription.patientName}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            DOB: {prescription.patientDob}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{prescription.medication}</div>
                      <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">Qty: {prescription.quantity}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-gray-300">{prescription.dateFilled}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full border ${getStatusBadge(prescription.status)}`}>
                        {getStatusText(prescription.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button 
                        onClick={() => toggleRowExpand(prescription.dispenseId)}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300"
                      >
                        {expandedRow === prescription.dispenseId ? <FaChevronUp /> : <FaChevronDown />}
                      </button>
                    </td>
                  </tr>
                  {expandedRow === prescription.dispenseId && (
                    <tr className="bg-gray-50 dark:bg-gray-700">
                      <td colSpan={6} className="px-6 py-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-gray-500 dark:text-gray-400">Patient Gender</p>
                            <p className="text-gray-900 dark:text-white">{prescription.patientGender}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-500 dark:text-gray-400">Prescription ID</p>
                            <p className="text-gray-900 dark:text-white">{prescription.id}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-500 dark:text-gray-400">Dispense ID</p>
                            <p className="text-gray-900 dark:text-white">{prescription.dispenseId}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-500 dark:text-gray-400">Status</p>
                            <p className="text-gray-900 dark:text-white">{getStatusText(prescription.status)}</p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center">
                  <div className="flex flex-col items-center justify-center py-8">
                    <FaInfoCircle className="h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">No prescriptions found</h3>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">
                      Try adjusting your search or filter criteria
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {filteredPrescriptions.length > 0 && (
        <div className="bg-white dark:bg-gray-800 px-6 py-3 flex flex-col md:flex-row items-center justify-between border-t border-gray-200 dark:border-gray-700">
          <div className="mb-4 md:mb-0">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
              <span className="font-medium">
                {Math.min(currentPage * itemsPerPage, filteredPrescriptions.length)}
              </span> of <span className="font-medium">{filteredPrescriptions.length}</span> results
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              className={`px-4 py-2 border rounded-md text-sm font-medium ${
                currentPage === 1 
                  ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed' 
                  : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
              }`}
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            >
              Previous
            </button>
            <div className="flex space-x-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                
                return (
                  <button
                    key={pageNum}
                    className={`px-4 py-2 border rounded-md text-sm font-medium ${
                      currentPage === pageNum 
                        ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500 text-blue-600 dark:text-blue-300' 
                        : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
                    }`}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button 
              className={`px-4 py-2 border rounded-md text-sm font-medium ${
                currentPage >= totalPages 
                  ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed' 
                  : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
              }`}
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrescriptionsTable;