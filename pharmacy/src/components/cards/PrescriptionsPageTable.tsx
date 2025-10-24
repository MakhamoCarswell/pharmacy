import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  
  Patient,
  Practitioner,
  PrescriptionDisplay
} from '../../types/Pharmacy';

export interface Quantity {
  value: number;
  unit?: string;
}

export interface DispenseRequest {
  quantity?: Quantity;

}

export interface MedicationRequest {
  requestId: string;
  identifier: string;
  status: string;
  patientId: string;
  requesterId: string;
  dosageInstruction: string;
  authoredOn: string;
  dispenseRequest?: DispenseRequest;
  // Add other properties as needed
}

const PatientInfoRotator = ({ dob, gender }: { dob: string; gender: string }) => {
  const [showGender, setShowGender] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setShowGender(prev => !prev);
    }, 5000);
    return () => clearInterval(interval);
  }, []);
  

  return (
    <div className="text-sm text-gray-500 overflow-hidden h-6 relative">
      <div className={`transition-all duration-500 ${showGender ? 'translate-y-0' : '-translate-y-6'}`}>
        <div className="h-6">Gender: {gender.charAt(0).toUpperCase() + gender.slice(1)}</div>
        <div className="h-6">DOB: {dob}</div>
      </div>
    </div>
  );
};

const Prescriptions = () => {
  const [prescriptions, setPrescriptions] = useState<PrescriptionDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{key: keyof PrescriptionDisplay; direction: 'ascending' | 'descending'} | null>(null);
  const itemsPerPage = 10;

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'ready', label: 'Ready' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      try {
        // Fetch medication requests
        const medReqResponse = await fetch(`${serverUrl}/api/med-req`);
        if (!medReqResponse.ok) throw new Error('Failed to fetch medication requests');
        const medicationRequests: MedicationRequest[] = await medReqResponse.json();

        // Fetch ALL practitioners to avoid multiple API calls
        const practitionersResponse = await fetch(`${serverUrl}/api/practitioner`);
        if (!practitionersResponse.ok) throw new Error('Failed to fetch practitioners');
        const allPractitioners: Practitioner[] = await practitionersResponse.json();

        const transformedPrescriptions = await Promise.all(
          medicationRequests.map(async (request) => {
            // Fetch patient data
            const patientResponse = await fetch(`${serverUrl}/api/patient/${request.patientId}`);
            if (!patientResponse.ok) throw new Error(`Failed to fetch patient ${request.patientId}`);
            const patient: Patient = await patientResponse.json();

            // Find practitioner by requesterId
            const practitioner = allPractitioners.find(p => p.practitionerId === request.requesterId);

            // Extract medicationId from dosageInstruction
            let medicationId = '';
            let ingredient = '';
            
            if (request.dosageInstruction && request.dosageInstruction.includes('|')) {
              const parts = request.dosageInstruction.split('|');
              if (parts.length > 1) {
                medicationId = parts[1].trim();
              }
            }

            // Fetch medication details if we have a valid medicationId
            if (medicationId) {
              try {
                const medResponse = await fetch(`${serverUrl}/api/medication/${medicationId}`);
                if (medResponse.ok) {
                  const medication = await medResponse.json();
                  ingredient = medication.ingredient || '';
                }
              } catch (err) {
                console.error(`Failed to fetch medication ${medicationId}:`, err);
              }
            }

            // Map status
            let status: PrescriptionDisplay['status'];
            switch (request.status.toLowerCase()) {
              case 'active': status = 'processing'; break;
              case 'completed': status = 'completed'; break;
              case 'cancelled': status = 'cancelled'; break;
              case 'stopped': status = 'cancelled'; break;
              default: status = 'pending';
            }

            return {
              id: request.requestId,
              displayId: request.identifier,
              patient: {
                name: patient.name,
                dob: new Date(patient.birthDate).toLocaleDateString(),
                gender: patient.gender,
              },
              doctor: {
                name: practitioner?.name || 'Unknown Practitioner',
                medications: medicationId,
                role: practitioner?.role || 'Unknown Role',
                practitionerId: practitioner?.practitionerId || '',
                picURL: practitioner?.picURL,
                medicationId: medicationId,
                ingredient: ingredient
              },
              date: new Date(request.authoredOn).toLocaleDateString(),
              status: status,
              quantity: request.dispenseRequest?.quantity?.value || 0,
            };
          })
        );

        setPrescriptions(transformedPrescriptions);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Sorting functionality
  const requestSort = (key: keyof PrescriptionDisplay) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  const getSortIcon = (key: keyof PrescriptionDisplay) => {
    if (!sortConfig || sortConfig.key !== key) return null;
    return sortConfig.direction === 'ascending' ? '↑' : '↓';
  };

  // Process data with sorting
  const processedPrescriptions = [...prescriptions];
  if (sortConfig) {
    processedPrescriptions.sort((a, b) => {
      // Handle nested objects
      let aValue: unknown, bValue: unknown;
      if (sortConfig.key === 'patient') {
        aValue = a.patient.name;
        bValue = b.patient.name;
      } else if (sortConfig.key === 'doctor') {
        aValue = a.doctor.name;
        bValue = b.doctor.name;
      } else {
        aValue = a[sortConfig.key];
        bValue = b[sortConfig.key];
      }

      const aComp = typeof aValue === 'number' ? aValue : String(aValue);
      const bComp = typeof bValue === 'number' ? bValue : String(bValue);

      if (aComp < bComp) {
        return sortConfig.direction === 'ascending' ? -1 : 1;
      }
      if (aComp > bComp) {
        return sortConfig.direction === 'ascending' ? 1 : -1;
      }
      return 0;
    });
  }

  // Filter prescriptions based on search term and selected status
  const filteredPrescriptions = processedPrescriptions.filter(prescription => {
    const matchesSearch = 
      prescription.displayId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prescription.patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prescription.doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (prescription.doctor.ingredient && prescription.doctor.ingredient.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = selectedStatus === 'all' || prescription.status === selectedStatus;
    
    return matchesSearch && matchesStatus;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredPrescriptions.length / itemsPerPage);
  const paginatedPrescriptions = filteredPrescriptions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Status badge styling
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'ready':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'completed':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border-l-4 border-red-500 text-red-700">
        <p className="font-bold">Error</p>
        <p>{error}</p>
      </div>
    );
  }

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
                onClick={() => requestSort('displayId')}
              >
                <div className="flex items-center">
                  Prescription ID
                  <span className="ml-1">{getSortIcon('displayId')}</span>
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => requestSort('patient')}
              >
                <div className="flex items-center">
                  Patient
                  <span className="ml-1">{getSortIcon('patient')}</span>
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => requestSort('doctor')}
              >
                <div className="flex items-center">
                  Doctor
                  <span className="ml-1">{getSortIcon('doctor')}</span>
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => requestSort('date')}
              >
                <div className="flex items-center">
                  Date
                  <span className="ml-1">{getSortIcon('date')}</span>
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
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedPrescriptions.length > 0 ? (
              paginatedPrescriptions.map((prescription) => (
                <tr key={prescription.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{prescription.displayId}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-medium">
                          {prescription.patient.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{prescription.patient.name}</div>
                        <PatientInfoRotator 
                          dob={prescription.patient.dob} 
                          gender={prescription.patient.gender} 
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      {prescription.doctor.picURL ? (
                        <img 
                          src={prescription.doctor.picURL} 
                          alt={prescription.doctor.name}
                          className="flex-shrink-0 h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex-shrink-0 h-10 w-10 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-green-600 font-medium">
                            {prescription.doctor.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                          </span>
                        </div>
                      )}
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{prescription.doctor.name}</div>
                        
                        {prescription.doctor.ingredient && (
                          <div className="text-xs text-blue-500 mt-1">{prescription.doctor.ingredient}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{prescription.date}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full border ${getStatusBadge(prescription.status)}`}>
                      {prescription.status.charAt(0).toUpperCase() + prescription.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button 
                      onClick={() => navigate(`/dashboard/prescriptions/details/${prescription.id}`)} 
                      className="text-blue-600 hover:text-blue-900"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                  {prescriptions.length === 0 ? 'No prescriptions available' : 'No prescriptions found matching your criteria'}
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

export default Prescriptions;