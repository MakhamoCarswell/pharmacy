// components/tables/PrescriptionsTable.tsx
import { useState, useEffect } from 'react';
import type { MedicationDispense, Medication, Patient } from '../../../types/Pharmacy';

const statusOptions = [
  { value: 'all', label: 'All Statuses' },
  { value: 'preparation', label: 'Preparation' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Ready for Pickup' },
  { value: 'cancelled', label: 'Cancelled' },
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
  const [showGender, setShowGender] = useState(true);
  const [sortConfig, setSortConfig] = useState<{key: keyof Prescription; direction: 'ascending' | 'descending'} | null>(null);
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
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setShowGender(prev => !prev);
    }, 5000);

    return () => clearInterval(interval);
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
    if (!sortConfig || sortConfig.key !== key) return null;
    return sortConfig.direction === 'ascending' ? '↑' : '↓';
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
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'preparation':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Ready for pickup';
      case 'in-progress':
        return 'In progress';
      case 'preparation':
        return 'Preparation';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
    </div>
  );

  if (error) return (
    <div className="p-6 bg-red-50 border-l-4 border-red-500 text-red-700">
      <p className="font-bold">Error</p>
      <p>{error}</p>
    </div>
  );

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1">
          <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">
            Search Prescriptions
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              id="search"
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              placeholder="Search by ID, patient, medication..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>
        
        <div className="w-full md:w-64">
          <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
            Filter by Status
          </label>
          <select
            id="status"
            className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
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
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => requestSort('id')}
              >
                <div className="flex items-center">
                  Prescription ID
                  <span className="ml-1">{getSortIcon('id')}</span>
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => requestSort('patientName')}
              >
                <div className="flex items-center">
                  Patient
                  <span className="ml-1">{getSortIcon('patientName')}</span>
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => requestSort('medication')}
              >
                <div className="flex items-center">
                  Medication
                  <span className="ml-1">{getSortIcon('medication')}</span>
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => requestSort('dateFilled')}
              >
                <div className="flex items-center">
                  Date Filled
                  <span className="ml-1">{getSortIcon('dateFilled')}</span>
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => requestSort('status')}
              >
                <div className="flex items-center">
                  Status
                  <span className="ml-1">{getSortIcon('status')}</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedPrescriptions.length > 0 ? (
              paginatedPrescriptions.map((prescription) => (
                <tr key={prescription.dispenseId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{prescription.id}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-medium">
                          {prescription.patientName.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{prescription.patientName}</div>
                        <div className="text-sm text-gray-500 overflow-hidden h-6 relative">
                          <div className={`transition-all duration-500 ${showGender ? 'translate-y-0' : '-translate-y-6'}`}>
                            <div className="h-6">Gender: {prescription.patientGender}</div>
                            <div className="h-6">DOB: {prescription.patientDob}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{prescription.medication}</div>
                    <div className="text-sm text-blue-600 font-medium">Qty: {prescription.quantity}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{prescription.dateFilled}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full border ${getStatusBadge(prescription.status)}`}>
                      {getStatusText(prescription.status)}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">
                  No prescriptions found matching your criteria
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {/* Pagination */}
      <div className="bg-white px-6 py-3 flex flex-col md:flex-row items-center justify-between border-t border-gray-200">
        <div className="mb-4 md:mb-0">
          <p className="text-sm text-gray-700">
            Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
            <span className="font-medium">
              {Math.min(currentPage * itemsPerPage, filteredPrescriptions.length)}
            </span> of <span className="font-medium">{filteredPrescriptions.length}</span> results
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            className={`px-4 py-2 border rounded-md text-sm font-medium ${currentPage === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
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
                  className={`px-4 py-2 border rounded-md text-sm font-medium ${currentPage === pageNum ? 'bg-blue-50 border-blue-500 text-blue-600' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
          <button 
            className={`px-4 py-2 border rounded-md text-sm font-medium ${currentPage >= totalPages ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default PrescriptionsTable;