import { useState, useEffect, lazy, Suspense } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FaEdit, 
  FaHistory, 
  FaFilePrescription, 
  FaUserMd, 
  FaPills, 
  FaHospital, 
  FaBars, 
  FaTimes 
} from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import RequestList from '../components/cards/Prescriptions_Component/RequestList';
import { toast } from 'react-toastify';
import type { 
  PractitionerContactInfo, 
  Patient, 
  MedicationRequest, 
  Practitioner, 
  Medication, 
  Stock, 
  Pharmacy as PharmacyType 
} from "../types/Pharmacy";

// Lazy-loaded components
const PatientDetails = lazy(() => import('../components/cards/Prescriptions_Component/PatientDetails'));
const PractitionerDetails = lazy(() => import('../components/cards/Prescriptions_Component/practitionerDetails'));
const MedicationDetails = lazy(() => import('../components/cards/Prescriptions_Component/MedicationDetails'));
const Pharmacy = lazy(() => import('../components/cards/Prescriptions_Component/Pharmacy'));

const PrescriptionDetails = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [requests, setRequests] = useState<MedicationRequest[]>([]);
  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);
  const [, setMedications] = useState<Medication[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [, setPharmacies] = useState<PharmacyType[]>([]);
  const [patientContacts, setPatientContacts] = useState<PractitionerContactInfo[]>([]);
  const [practitionerContacts, setPractitionerContacts] = useState<PractitionerContactInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<MedicationRequest | null>(null);
  const [currentMedication, setCurrentMedication] = useState<Medication | null>(null);
  const [isMedicationAvailable, setIsMedicationAvailable] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showRequestList, setShowRequestList] = useState(true);
  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: <FaFilePrescription className="text-lg" /> },
    { id: 'patient', label: 'Patient', icon: <FaUserMd className="text-lg" /> },
    { id: 'medication', label: 'Medication', icon: <FaPills className="text-lg" /> },
    { id: 'pharmacy', label: 'Pharmacy', icon: <FaHospital className="text-lg" /> },
    { id: 'history', label: 'History', icon: <FaHistory className="text-lg" /> }
  ];

  // Check screen size
  useEffect(() => {
    const checkIfMobile = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      if (mobile) {
        setShowRequestList(true);
      }
    };
    
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  const fetchPatient = async (id: string): Promise<Patient> => {
    const response = await fetch(`${serverUrl}/api/patient/${id}`);
    if (!response.ok) throw new Error('Patient not found');
    return await response.json();
  };

  const fetchRequests = async (patientId: string): Promise<MedicationRequest[]> => {
    const response = await fetch(`${serverUrl}/api/med-req/p/${patientId}`);
    if (!response.ok) throw new Error('Failed to fetch medication requests');
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  };

  const fetchPractitioners = async (): Promise<Practitioner[]> => {
    const response = await fetch(`${serverUrl}/api/practitioner`);
    if (!response.ok) throw new Error('Failed to fetch practitioners');
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  };

  const fetchMedications = async (): Promise<Medication[]> => {
    const response = await fetch(`${serverUrl}/api/medication`);
    if (!response.ok) throw new Error('Failed to fetch medications');
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  };

  const fetchMedicationById = async (id: string): Promise<Medication> => {
    const response = await fetch(`${serverUrl}/api/medication/${id}`);
    if (!response.ok) throw new Error('Medication not found');
    return await response.json();
  };

  const fetchStocks = async (): Promise<Stock[]> => {
    const response = await fetch(`${serverUrl}/api/stock`);
    if (!response.ok) throw new Error('Failed to fetch stock');
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  };

  const fetchPharmacies = async (): Promise<PharmacyType[]> => {
    const response = await fetch(`${serverUrl}/api/Pharmacy`);
    if (!response.ok) throw new Error('Failed to fetch pharmacies');
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  };

  const fetchPatientContacts = async (patientId: string): Promise<PractitionerContactInfo[]> => {
    try {
      const response = await fetch(`${serverUrl}/api/pat-contact-point/patient/${patientId}`);
      if (!response.ok) return [];
      const data = await response.json();
      return Array.isArray(data) ? data : [data];
    } catch (err) {
      console.error('Error fetching patient contacts:', err);
      return [];
    }
  };

  const fetchPractitionerContacts = async (practitionerId: string): Promise<PractitionerContactInfo[]> => {
    try {
      const response = await fetch(`${serverUrl}/api/pract-contact-point/practitioner/${practitionerId}`);
      if (!response.ok) return [];
      const data = await response.json();
      return Array.isArray(data) ? data : [data];
    } catch (err) {
      console.error('Error fetching practitioner contacts:', err);
      return [];
    }
  };

  const extractMedicationIdFromDosage = (dosageInstruction: string): string | null => {
    const parts = dosageInstruction.split('|');
    return parts.length > 1 ? parts[parts.length - 1].trim() : null;
  };

  const checkMedicationAvailability = (medicationId: string): boolean => {
    if (!medicationId) return false;
    const medicationStock = stocks.filter(s => s.medicationId === medicationId);
    const totalAvailable = medicationStock.reduce((sum: number, stock: Stock) => sum + Number(stock.quantity), 0);
    return totalAvailable > 0;
  };

  const handleEditRequest = () => {
    if (!selectedRequest || !patient) return;
    const medicationId = extractMedicationIdFromDosage(selectedRequest.dosageInstruction);
    navigate('/dashboard/edit-medication-request', {
      state: {
        patientId,
        patientName: patient.name,
        requestToEdit: selectedRequest,
        medicationId
      }
    });
  };

  const handleViewRequest = async (request: MedicationRequest) => {
    try {
      setDetailsLoading(true);
      setSelectedRequest(request);
      
      const medicationId = extractMedicationIdFromDosage(request.dosageInstruction);
      
      if (medicationId) {
        try {
          const medication = await fetchMedicationById(medicationId);
          setCurrentMedication(medication);
          setIsMedicationAvailable(checkMedicationAvailability(medicationId));
        } catch (error) {
          console.error('Error fetching medication:', error);
          setCurrentMedication(null);
          setIsMedicationAvailable(false);
        }
      } else {
        setCurrentMedication(null);
        setIsMedicationAvailable(false);
      }
      
      const contacts = await fetchPractitionerContacts(request.requesterId);
      setPractitionerContacts(contacts);
      
    } catch (error) {
      console.error('Error loading request details:', error);
      toast.error('Failed to load request details');
    } finally {
      setDetailsLoading(false);
    }
  };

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

  const getStockForMedication = (medicationId: string): Stock[] => {
    return stocks.filter(stock => stock.medicationId === medicationId);
  };

  const getTotalAvailableQuantity = (medicationId: string): number => {
    return getStockForMedication(medicationId).reduce((sum, stock) => sum + Number(stock.quantity), 0);
  };

  useEffect(() => {
    const loadData = async () => {
      if (!patientId) {
        setError('Invalid patient ID');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const [
          patientData, 
          requestsData, 
          practitionersData, 
          medicationsData, 
          stocksData, 
          pharmaciesData,
          contactsData
        ] = await Promise.all([
          fetchPatient(patientId),
          fetchRequests(patientId),
          fetchPractitioners(),
          fetchMedications(),
          fetchStocks(),
          fetchPharmacies(),
          fetchPatientContacts(patientId)
        ]);

        setPatient(patientData);
        setRequests(requestsData);
        setPractitioners(practitionersData);
        setMedications(medicationsData);
        setStocks(stocksData);
        setPharmacies(pharmaciesData);
        setPatientContacts(contactsData);

        if (requestsData.length > 0) {
          handleViewRequest(requestsData[0]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [patientId]);

  const renderOverviewTab = () => (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-xl shadow-lg overflow-hidden border border-gray-200 bg-white/80 backdrop-blur-sm"
    >
      <div 
        className="bg-[url('https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')] bg-cover bg-center p-5 text-white relative"
        style={{ backgroundPosition: 'center 30%' }}
      >
        <div className="absolute inset-0 bg-gray-600/70"></div>
        <div className="relative z-10 flex items-center space-x-3">
          <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold">Request Overview</h1>
            <p className="text-purple-100">Prescription reference information</p>
          </div>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <label className="block text-xs font-semibold text-purple-600 uppercase tracking-wider mb-2">Status</label>
            <div className="flex items-center">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                selectedRequest?.status === 'active' ? 'bg-green-100 text-green-800' :
                selectedRequest?.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                selectedRequest?.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                'bg-yellow-100 text-yellow-800'
              }`}>
                {selectedRequest?.status}
              </span>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <label className="block text-xs font-semibold text-purple-600 uppercase tracking-wider mb-2">Intent</label>
            <p className="text-gray-800 font-medium capitalize">{selectedRequest?.intent}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <label className="block text-xs font-semibold text-purple-600 uppercase tracking-wider mb-2">Authored On</label>
            <div className="flex items-center space-x-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-800 font-medium">
                {selectedRequest ? formatDate(selectedRequest.authoredOn) : 'N/A'}
              </p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <label className="block text-xs font-semibold text-purple-600 uppercase tracking-wider mb-2">Quantity</label>
            <div className="flex items-center space-x-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <p className="text-gray-800 font-medium">
                {selectedRequest?.dispenseRequestQuantity || 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gray-50 px-4 py-2 border-t border-gray-200 text-right">
        <p className="text-xs text-gray-500">
          Last updated: {new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </p>
      </div>
    </motion.div>
  );

  const renderStockAvailability = () => (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-6 bg-white/80 backdrop-blur-sm"
    >
      <div className="bg-gradient-to-r from-blue-50 to-white p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center">
            <svg className="w-5 h-5 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Stock Availability
          </h3>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
            isMedicationAvailable 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {isMedicationAvailable ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>
      </div>

      <div className="p-4">
        {isMedicationAvailable ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-blue-50 p-3 rounded-lg">
              <div className="flex items-center">
                <svg className="w-4 h-4 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm font-medium text-gray-700">
                  Total Available: 
                </span>
              </div>
              <span className="text-lg font-bold text-blue-600">
                {currentMedication ? getTotalAvailableQuantity(currentMedication.medicationId) : 0}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Batch Number
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Expiry Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentMedication ? (
                    getStockForMedication(currentMedication.medicationId).map((stock) => {
                      const expiryDate = stock.expiryDate instanceof Date ? stock.expiryDate : new Date(stock.expiryDate);
                      const isExpired = expiryDate < new Date();
                      
                      return (
                        <tr key={stock.stockId} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 font-mono">
                            {stock.batchNumber}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                            {stock.quantity}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                            <div className="flex items-center">
                              <svg className="w-4 h-4 text-gray-400 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              {formatDate(stock.expiryDate instanceof Date ? stock.expiryDate.toISOString() : stock.expiryDate)}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              isExpired 
                                ? 'bg-red-100 text-red-800' 
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {isExpired ? 'Expired' : 'Active'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-3 text-center text-sm text-gray-500">
                        No stock information available
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-6 bg-red-50 rounded-lg border border-red-100">
            <svg className="w-10 h-10 text-red-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h4 className="text-lg font-medium text-red-800 mb-1">Out of Stock</h4>
            <p className="text-sm text-red-600 text-center">
              This medication is currently unavailable. Please check back later or contact support.
            </p>
          </div>
        )}
      </div>

      {isMedicationAvailable && (
        <div className="bg-gray-50 px-4 py-2 border-t border-gray-200 text-right">
          <p className="text-xs text-gray-500">
            Last updated: {new Date().toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>
      )}
    </motion.div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'patient':
        return (
          <Suspense fallback={
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
            </div>
          }>
            <PatientDetails patient={patient!} patientContacts={patientContacts} />
          </Suspense>
        );
      case 'medication':
        return currentMedication ? (
          <>
            <Suspense fallback={
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
              </div>
            }>
              <MedicationDetails
                medication={currentMedication}
                stock={stocks.find(s => s.medicationId === currentMedication.medicationId)}
                status={selectedRequest?.status as 'draft' | 'active' | 'completed' | 'cancelled'}
                onSendToPharmacy={() => {}}
                requestId={selectedRequest?.requestId}
              />
            </Suspense>
            {renderStockAvailability()}
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">No medication selected</div>
        );
      case 'pharmacy':
        return selectedRequest ? (
          <Suspense fallback={
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
            </div>
          }>
            <Pharmacy requestId={selectedRequest.requestId} />
          </Suspense>
        ) : (
          <div className="text-center py-8 text-gray-500">No request selected</div>
        );
      case 'history':
        return (
          <Suspense fallback={
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
            </div>
          }>
            {(() => {
              const practitioner = practitioners.find(p => p.practitionerId === selectedRequest?.requesterId);
              return practitioner ? (
                <PractitionerDetails
                  practitioner={practitioner}
                  practitionerContacts={practitionerContacts}
                />
              ) : (
                <div className="text-center py-8 text-gray-500">No practitioner information available</div>
              );
            })()}
          </Suspense>
        );
      default:
        return <div className="text-center py-8 text-gray-500">Select a tab to view content</div>;
    }
  };

  const toggleView = () => {
    setShowRequestList(!showRequestList);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border-l-4 border-red-500 rounded-md shadow-sm">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error loading data</h3>
            <div className="mt-2 text-sm text-red-700">
              <p>{error}</p>
            </div>
            <div className="mt-4">
              <button
                onClick={() => window.location.reload()}
                className="text-sm font-medium text-red-700 hover:text-red-600 focus:outline-none"
              >
                <span aria-hidden="true">&rarr;</span> Try again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="p-6 bg-yellow-50 border-l-4 border-yellow-400 rounded-md shadow-sm">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-yellow-700">Patient not found</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full mx-auto overflow-y-hidden" style={{
      backgroundImage: "url('https://www.heropatterns.com/static/svg/xs-light.svg')",
      backgroundBlendMode: "multiply",
      backgroundColor: "rgba(231, 231, 231, 0.98)"
    }}>
      {/* Mobile Toggle Button */}
      {isMobile && (
        <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-sm shadow-sm p-2 flex justify-between items-center border-b border-gray-200">
          <button
            onClick={toggleView}
            className="flex items-center text-gray-700 hover:text-purple-600 transition-colors"
          >
            {showRequestList ? (
              <>
                <FaTimes className="mr-2 text-red-500" />
                <span>Close Requests</span>
              </>
            ) : (
              <>
                <FaBars className="mr-2 text-purple-500" />
                <span>Show Requests</span>
              </>
            )}
          </button>
          {!showRequestList && (
            <span className="text-sm text-gray-600">
              {selectedRequest ? "Viewing Request" : "No Request Selected"}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left side - Request List */}
        {patient && (isMobile ? showRequestList : true) && (
          <div className={`${isMobile ? 'w-full' : 'lg:w-1/3'}`}>
            <RequestList
              requests={requests}
              selectedRequest={selectedRequest}
              patient={patient}
              onViewRequest={(request) => {
                handleViewRequest(request);
                if (isMobile) setShowRequestList(false);
              }}
            />
          </div>
        )}

        {/* Right side - Details view */}
        {(isMobile ? !showRequestList : true) && (
          <div className={`${isMobile ? 'w-full' : 'lg:w-2/3'} h-[calc(95vh-3rem)] rounded-b-xl overflow-y-auto`}>
            {/* Premium Toggle Menu */}
            <div className="sticky top-0 z-20 w-full bg-white/50 backdrop-blur-lg shadow-sm border-b border-gray-200">
              {/* Desktop Menu */}
              <div className="hidden md:block px-4 py-2">
                <div className="flex items-center justify-between">
                  <div className="flex space-x-1">
                    {menuItems.map((item) => (
                      <motion.button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className={`
                          px-4 py-2.5 text-sm font-medium rounded-lg flex items-center transition-all duration-200
                          ${
                            activeTab === item.id
                              ? 'text-purple-600 bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 shadow-inner'
                              : 'text-gray-600 hover:text-purple-500 hover:bg-purple-50/50'
                          }
                        `}
                      >
                        <span className="mr-2">{item.icon}</span>
                        {item.label}
                        {activeTab === item.id && (
                          <motion.span 
                            className="ml-2 h-2 w-2 rounded-full bg-purple-500"
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                          />
                        )}
                      </motion.button>
                    ))}
                  </div>
                  
                  <motion.button
                    onClick={handleEditRequest}
                    disabled={!selectedRequest}
                    whileHover={{ scale: selectedRequest ? 1.05 : 1 }}
                    whileTap={{ scale: selectedRequest ? 0.95 : 1 }}
                    className={`
                      px-4 py-2 rounded-lg flex items-center transition-all duration-200 shadow-sm
                      ${
                        selectedRequest 
                          ? 'bg-gradient-to-br from-purple-600 to-purple-500 text-white hover:shadow-md hover:from-purple-700 hover:to-purple-600'
                          : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                      }
                    `}
                  >
                    <FaEdit className="mr-2" />
                    <span>Edit</span>
                  </motion.button>
                </div>
              </div>

              {/* Mobile Menu */}
              <div className="md:hidden bg-white/80 backdrop-blur-sm">
                <div className="px-1 py-3">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => setIsMenuOpen(!isMenuOpen)}
                      className="flex items-center text-gray-700 hover:text-purple-600 transition-colors"
                    >
                      <span className="mr-2 font-medium text-purple-600">
                        {menuItems.find(item => item.id === activeTab)?.label}
                      </span>
                      <motion.div
                        animate={{ rotate: isMenuOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </motion.div>
                    </button>
                    
                    <button
                      onClick={handleEditRequest}
                      disabled={!selectedRequest}
                      className={`
                        px-3 py-1.5 rounded-lg flex items-center text-sm transition-all
                        ${
                          selectedRequest 
                            ? 'bg-gradient-to-br from-purple-600 to-purple-500 text-white shadow-sm'
                            : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        }
                      `}
                    >
                      <FaEdit className="mr-1" />
                      <span>Edit</span>
                    </button>
                  </div>
                  
                  {/* Dropdown Menu */}
                  <AnimatePresence>
                    {isMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-2 pb-1 space-y-1">
                          {menuItems.map((item) => (
                            <motion.button
                              key={item.id}
                              onClick={() => {
                                setActiveTab(item.id);
                                setIsMenuOpen(false);
                              }}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              className={`
                                w-full px-3 py-2.5 text-left flex items-center rounded-lg transition-colors
                                ${
                                  activeTab === item.id
                                    ? 'bg-purple-100 text-purple-700 font-medium'
                                    : 'text-gray-700 hover:bg-gray-100'
                                }
                              `}
                            >
                              <span className="mr-3">{item.icon}</span>
                              {item.label}
                              {activeTab === item.id && (
                                <span className="ml-auto h-2 w-2 rounded-full bg-purple-500"></span>
                              )}
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Tab Content */}
            <div className="mt-1 px-1 shadow-sm">
              {!selectedRequest ? (
                <div className="text-center py-8 text-gray-500">
                  {requests.length === 0 ? (
                    <p>No medication requests available.</p>
                  ) : (
                    <p>Select a request to view details</p>
                  )}
                </div>
              ) : detailsLoading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {renderTabContent()}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PrescriptionDetails;