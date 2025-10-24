import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaFlask, FaHistory, FaChartLine, FaExclamationTriangle, FaStore, FaClinicMedical, FaHospital } from 'react-icons/fa';
import { TestTube2, Pill, Syringe, Calendar, User } from 'lucide-react';
import axios from 'axios';
import { format } from 'date-fns';

import BrowserMedication from './BrowserMedication';
import { parseISO } from 'date-fns/parseISO';
import type { Pharmacy } from '../../../types/Pharmacy';

interface Medication {
  medicationId: string;
  code: string;
  status: string;
  manufacturer: string;
  form: string;
  ingredient: string;
  strength?: string;
}

interface Stock {
  stockId: string;
  medicationId: string;
  quantity: number;
  batchNumber: string;
  expiryDate: string;
  supplier?: string;
  pharmacyId: string;
}

interface PrescriptionItem {
  medicationId: string;
  medicationName: string;
  quantity: number;
  dosageInstruction: string;
  manufacturer: string;
  form: string;
  ingredient: string;
  batchNumber?: string;
  expiryDate?: string;
}

interface Dispense {
  dispenseId: string;
  identifier: string;
  status: string;
  patientId: string;
  medicationId: string;
  performerId: string;
  quantity: number;
  authorizingPrescriptionId: string;
  whenPrepared: string;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy?: string;
  updatedDate?: string;
}

interface Practitioner {
  practitionerId: string;
  name: string;
}

const AddDispense = () => {
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}') as Practitioner;
  const location = useLocation();
  const navigate = useNavigate();
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);
  const { patientId, patientName } = location.state as {
    patientId: string;
    patientName: string;
  };

  const [medications, setMedications] = useState<Medication[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [dispenses, setDispenses] = useState<Dispense[]>([]);
  const [, setShowAllMedications] = useState(false);
  const [selectedMedication, setSelectedMedication] = useState<Medication | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [dosageInstruction, setDosageInstruction] = useState('');
  const [prescriptionItems, setPrescriptionItems] = useState<PrescriptionItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [intent, setIntent] = useState<'order' | 'plan' | 'proposal'>('order');
  const [notifyPharmacist, setNotifyPharmacist] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBatch, setSelectedBatch] = useState<Stock | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [dosageDays, setDosageDays] = useState<number>(7);
  const [dosageFrequency, setDosageFrequency] = useState<number>(2);
  const [showTemplates, setShowTemplates] = useState(false);
  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

  // Statistics state
  const [stats, setStats] = useState({
    totalDispenses: 0,
    activeDispenses: 0,
    expiringSoon: 0,
    lowStockItems: 0
  });

  useEffect(() => {
    fetchMedications();
    fetchStocks();
    fetchDispenses();
    fetchPharmacies();
  }, []);

  useEffect(() => {
    if (dispenses.length > 0 && stocks.length > 0) {
      updateStatistics();
    }
  }, [dispenses, stocks]);

  const fetchMedications = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/medication`);
      setMedications(response.data as Medication[]);
    } catch (err) {
      console.error('Error fetching medications:', err);
      setError('Failed to load medications');
    }
  };

  const fetchStocks = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/stock`);
      setStocks(response.data as Stock[]);
    } catch (err) {
      console.error('Error fetching stocks:', err);
      setError('Failed to load stock information');
    }
  };

  const fetchDispenses = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/med-dis/p/${patientId}`);
      setDispenses(response.data as Dispense[]);
    } catch (err) {
      console.error('Error fetching dispenses:', err);
      setError('Failed to load dispense history');
    }
  };
  
  const fetchPharmacies = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/Pharmacy`);
      setPharmacies(response.data as Pharmacy[]);
    } catch (err) {
      console.error('Error fetching pharmacies:', err);
      setError('Failed to load pharmacy information');
    }
  };

  const updateStatistics = () => {
    setStats({
      totalDispenses: dispenses.length,
      activeDispenses: dispenses.filter(d => d.status === 'in-progress').length,
      expiringSoon: stocks.filter(s => {
        const expiryDate = new Date(s.expiryDate);
        const today = new Date();
        const diffTime = expiryDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= 30;
      }).length,
      lowStockItems: stocks.filter(s => s.quantity < 10).length
    });
  };

  const handleBack = () => {
    navigate(-1);
  };

  const handleAddPrescription = () => {
    if (!selectedMedication) return;

    const availableQuantity = selectedBatch ? selectedBatch.quantity : 
      stocks.reduce((sum, stock) => 
        stock.medicationId === selectedMedication.medicationId ? sum + stock.quantity : sum, 0);

    if (quantity > availableQuantity) {
      setError(`Only ${availableQuantity} items available in stock`);
      return;
    }

    const newItem: PrescriptionItem = {
      medicationId: selectedMedication.medicationId,
      medicationName: `${selectedMedication.code} (${selectedMedication.form})`,
      quantity,
      dosageInstruction,
      manufacturer: selectedMedication.manufacturer,
      form: selectedMedication.form,
      ingredient: selectedMedication.ingredient,
      batchNumber: selectedBatch?.batchNumber,
      expiryDate: selectedBatch?.expiryDate
    };

    setPrescriptionItems([...prescriptionItems, newItem]);
    setSelectedMedication(null);
    setQuantity(1);
    setDosageInstruction('');
    setError('');
    setShowAllMedications(false);
    setSelectedBatch(null);
  };

  const handleRemoveSelected = () => {
    setPrescriptionItems(prescriptionItems.filter(item => !selectedItems.includes(item.medicationId)));
    setSelectedItems([]);
  };

  const handleQuantityChange = (medId: string, newQuantity: number) => {
    setPrescriptionItems(prescriptionItems.map(item => 
      item.medicationId === medId ? { ...item, quantity: newQuantity } : item
    ));
  };

  const generateIdentifier = () => {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(Math.random() * 100);
    return `MR-${dateStr}-${randomNum}`;
  };

  const calculateDosage = () => {
    const totalDoses = dosageDays * dosageFrequency;
    setQuantity(totalDoses);
    setDosageInstruction(`Take ${dosageFrequency} time(s) daily for ${dosageDays} days`);
  };

  const handleSubmit = async () => {
  if (prescriptionItems.length === 0) {
    setError('Please add at least one medication');
    return;
  }

  if (!selectedPharmacy) {
    setError('Please select a pharmacy');
    return;
  }

  setLoading(true);
  setError('');

  try {
    const now = new Date();
    const formattedDate = now.toISOString().replace(/\.\d{3}Z$/, '');
    const identifier = generateIdentifier();
    
    // Combine all dosage instructions with && separator and wrap in []
    const combinedDosageInstructions = `[${prescriptionItems
      .map(item => item.dosageInstruction)
      .filter(instruction => instruction) // remove empty instructions
      .join('&&')}]`;
    
    // Combine medication IDs with | separator
    const medicationIds = prescriptionItems
      .map(item => item.medicationId)
      .join('|');
    
    // Combine batch numbers if they exist
    const batchNumbers = prescriptionItems
      .map(item => item.batchNumber || 'AUTO')
      .join('|');
    
    // Combine expiry dates if they exist
    const expiryDates = prescriptionItems
      .map(item => item.expiryDate || '')
      .join('|');

    // Create the final dosage instruction string
    const finalDosageInstruction = `${combinedDosageInstructions}|${medicationIds}`;

    await axios.post(`${serverUrl}/api/med-req`, {
      requestId: crypto.randomUUID(),
      identifier,
      status: notifyPharmacist ? 'active' : 'draft',
      intent,
      patientId,
      authoredOn: formattedDate,
      requesterId: currentPractitioner.practitionerId,
      dosageInstruction: finalDosageInstruction,
      dispenseRequestQuantity: prescriptionItems.reduce((sum, item) => sum + item.quantity, 0),
      isActive: 1,
      createdBy: currentPractitioner.practitionerId,
      createdDate: formattedDate,
      updatedBy: null,
      updatedDate: null,
      deletedBy: null,
      deletedDate: null,
      batchNumber: batchNumbers,
      pharmacyId: selectedPharmacy.pharmacyId,
      expiryDate: expiryDates
    });

    navigate(-1);
  } catch (err) {
    console.error('Error submitting prescription:', err);
    setError('Failed to submit prescription');
  } finally {
    setLoading(false);
  }
};

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'preparation': return 'bg-blue-500';
      case 'in-progress': return 'bg-green-500';
      case 'cancelled': return 'bg-red-500';
      case 'completed': return 'bg-sky-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status.toLowerCase()) {
      case 'preparation': return 'Preparation';
      case 'in-progress': return 'In progress';
      case 'cancelled': return 'Canceled';
      case 'completed': return 'Completed';
      default: return status;
    }
  };

  const getMedicationIcon = (form?: string) => {
    if (!form) return <FaFlask className="w-4 h-4 text-purple-500" />;
    if (form.toLowerCase().includes('injection')) return <Syringe className="w-4 h-4 text-blue-500" />;
    if (form.toLowerCase().includes('tablet') || form.toLowerCase().includes('capsule')) return <Pill className="w-4 h-4 text-green-500" />;
    if (form.toLowerCase().includes('liquid') || form.toLowerCase().includes('syrup')) return <TestTube2 className="w-4 h-4 text-yellow-500" />;
    return <FaFlask className="w-4 h-4 text-purple-500" />;
  };

  return (
    <div className="mx-auto p-4 max-w-7xl">
      {/* Header with Back Button */}
      <div className="flex items-center mb-6">
        <button
          onClick={handleBack}
          className="p-2 rounded-full hover:bg-gray-100 transition-colors mr-4"
          aria-label="Go back"
        >
          <FaArrowLeft className="text-gray-600 text-lg" />
        </button>
        <h1 className="text-2xl font-bold text-gray-800">
          Add New Medical Request
        </h1>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg shadow-sm">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600 mr-4">
              <TestTube2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Dispenses</p>
              <p className="text-xl font-semibold text-gray-900">{stats.totalDispenses}</p>
              <p className="text-xs text-gray-500 mt-1">All time</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600 mr-4">
              <Pill className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Active</p>
              <p className="text-xl font-semibold text-gray-900">{stats.activeDispenses}</p>
              <p className="text-xs text-gray-500 mt-1">Currently in progress</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 text-yellow-600 mr-4">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Expiring Soon</p>
              <p className="text-xl font-semibold text-gray-900">{stats.expiringSoon}</p>
              <p className="text-xs text-gray-500 mt-1">Within 30 days</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-red-100 text-red-600 mr-4">
              <FaExclamationTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Low Stock</p>
              <p className="text-xl font-semibold text-gray-900">{stats.lowStockItems}</p>
              <p className="text-xs text-gray-500 mt-1">Items below threshold</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Patient and Medication Selection */}
        <div className="space-y-6">
          {/* Enhanced Patient Card with More Details */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                  <User className="w-5 h-5 text-blue-500 mr-2" />
                  Patient Details
                </h2>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                  ID: {patientId}
                </span>
              </div>
              
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Full Name</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{patientName}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Last Dispense</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">
                    {dispenses.length > 0 ? 
                      format(parseISO(dispenses[0].whenPrepared), 'MMM dd, yyyy') : 
                      'Never'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Active Requests</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">
                    {dispenses.filter(d => d.status === 'in-progress').length}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Dispenses</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">
                    {dispenses.length}
                  </p>
                </div>
              </div>
              
              <div className="mt-6">
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <FaHistory className="mr-2" />
                  {showHistory ? 'Hide' : 'Show'} Medication History
                </button>
                
                {showHistory && (
                  <div className="mt-4 space-y-4">
                    {/* History Stats Cards */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-xs">
                        <div className="flex items-center">
                          <div className="p-3 rounded-full bg-blue-100 text-blue-600 mr-4">
                            <TestTube2 className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Dispenses</p>
                            <p className="text-xl font-semibold text-gray-900">
                              {dispenses.filter(d => d.status !== 'cancelled').length}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-xs">
                        <div className="flex items-center">
                          <div className="p-3 rounded-full bg-green-100 text-green-600 mr-4">
                            <Pill className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Active</p>
                            <p className="text-xl font-semibold text-gray-900">
                              {dispenses.filter(d => d.status === 'in-progress').length}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* History List */}
                    <div className="space-y-3">
                      {dispenses.slice(0, 3).map((dispense) => {
                        const medication = medications.find(m => m.medicationId === dispense.medicationId);
                        return (
                          <div key={dispense.dispenseId} className="p-4 bg-white rounded-lg border border-gray-200 shadow-xs hover:shadow-sm transition-shadow">
                            <div className="flex items-start">
                              <div className="p-2 rounded-lg bg-gray-100 mr-3">
                                {getMedicationIcon(medication?.form)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                  <p className="text-sm font-medium text-gray-900 truncate">
                                    {medication?.code || 'Unknown medication'} ({dispense.quantity})
                                  </p>
                                  <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(dispense.status)} text-white`}>
                                    {getStatusText(dispense.status)}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                  Dispensed on: {format(parseISO(dispense.whenPrepared), 'MMM dd, yyyy')}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    {dispenses.length > 3 && (
                      <button 
                        className="w-full mt-3 inline-flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        View Full History
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Medication Browser Component */}
          <BrowserMedication
            medications={medications}
            stocks={stocks}
            pharmacies={pharmacies} 
            selectedMedication={selectedMedication}
            setSelectedMedication={setSelectedMedication}
            quantity={quantity}
            setQuantity={setQuantity}
            dosageInstruction={dosageInstruction}
            setDosageInstruction={setDosageInstruction}
            dosageDays={dosageDays}
            setDosageDays={setDosageDays}
            dosageFrequency={dosageFrequency}
            setDosageFrequency={setDosageFrequency}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedBatch={selectedBatch}
            setSelectedBatch={setSelectedBatch}
            selectedPharmacy={selectedPharmacy} 
            setSelectedPharmacy={setSelectedPharmacy} 
            showTemplates={showTemplates}
            setShowTemplates={setShowTemplates}
            handleAddPrescription={handleAddPrescription}
            calculateDosage={calculateDosage}
          />
        </div>
        
        {/* Right Column - Enhanced Prescription Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center">
              <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
              </svg>
              Prescription Details
            </h2>
            
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6">
                <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                  <FaHospital className="text-blue-500 mr-2" />
                  Pharmacy Selection
                </h2>
                
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Pharmacy
                    <span className="text-xs text-gray-500 ml-1">(Required)</span>
                  </label>
                  
                  <div className="relative">
                    <select
                      className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                      value={selectedPharmacy?.pharmacyId || ''}
                      onChange={(e) => {
                        const pharmacy = pharmacies.find(p => p.pharmacyId === e.target.value);
                        setSelectedPharmacy(pharmacy || null);
                      }}
                      required
                    >
                      <option value="">Select a pharmacy...</option>
                      {pharmacies.map(pharmacy => (
                        <option key={pharmacy.pharmacyId} value={pharmacy.pharmacyId}>
                          {pharmacy.name} ({pharmacy.type})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {selectedPharmacy && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                      <div className="flex items-start">
                        <div className="flex-shrink-0 p-2 rounded-lg bg-white border border-blue-200">
                          {selectedPharmacy.type === 'hospital' ? (
                            <FaHospital className="w-5 h-5 text-red-500" />
                          ) : selectedPharmacy.type === 'clinic' ? (
                            <FaClinicMedical className="w-5 h-5 text-blue-500" />
                          ) : (
                            <FaStore className="w-5 h-5 text-green-500" />
                          )}
                        </div>
                        <div className="ml-3">
                          <h3 className="text-sm font-medium text-gray-900">{selectedPharmacy.name}</h3>
                          <p className="text-sm text-gray-600 capitalize">{selectedPharmacy.type}</p>
                          <p className="text-xs text-gray-500 mt-1">ID: {selectedPharmacy.identifier}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Prescription Summary */}
            <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <FaChartLine className="text-blue-500 mr-2" />
                  <span className="text-sm font-medium text-blue-800">Prescription Summary</span>
                </div>
                <span className="text-xs font-medium bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                  {prescriptionItems.length} {prescriptionItems.length === 1 ? 'Item' : 'Items'}
                </span>
              </div>
              
              {prescriptionItems.length > 0 && (
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-gray-500">Total Quantity:</span>
                    <span className="font-medium ml-1">
                      {prescriptionItems.reduce((sum, item) => sum + item.quantity, 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Forms:</span>
                    <span className="font-medium ml-1">
                      {[...new Set(prescriptionItems.map(item => item.form))].join(', ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Manufacturers:</span>
                    <span className="font-medium ml-1">
                      {[...new Set(prescriptionItems.map(item => item.manufacturer))].slice(0, 2).join(', ')}
                      {[...new Set(prescriptionItems.map(item => item.manufacturer))].length > 2 ? '...' : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Batch Numbers:</span>
                    <span className="font-medium ml-1">
                      {prescriptionItems.filter(item => item.batchNumber).length > 0 ? 
                        prescriptionItems.filter(item => item.batchNumber).length + ' specified' : 
                        'Auto-assigned'}
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selected Medications
                <span className="text-xs text-blue-500 ml-1">(Select to remove or edit)</span>
              </label>
              
              {prescriptionItems.length === 0 ? (
                <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No medications added</h3>
                  <p className="mt-1 text-sm text-gray-500">Search and add medications from the left panel</p>
                </div>
              ) : (
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Medication
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Qty
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Batch
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {prescriptionItems.map((item) => (
                          <tr 
                            key={item.medicationId}
                            className={`${selectedItems.includes(item.medicationId) ? 'bg-blue-50' : 'hover:bg-gray-50'} cursor-pointer transition-colors`}
                            onClick={() => {
                              if (selectedItems.includes(item.medicationId)) {
                                setSelectedItems(selectedItems.filter(id => id !== item.medicationId));
                              } else {
                                setSelectedItems([...selectedItems, item.medicationId]);
                              }
                            }}
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 p-1 rounded-md bg-gray-100">
                                  {getMedicationIcon(item.form)}
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-medium text-gray-900">{item.medicationName}</div>
                                  <div className="text-xs text-gray-500">{item.manufacturer}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <input
                                type="number"
                                min="1"
                                className="w-16 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-blue-500 focus:border-blue-500"
                                value={item.quantity}
                                onChange={(e) => handleQuantityChange(item.medicationId, parseInt(e.target.value) || 1)}
                                onClick={(e) => e.stopPropagation()}
                              />
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-xs text-gray-500">
                                {item.batchNumber || 'Auto'}
                                {item.expiryDate && (
                                  <div className="text-xs text-gray-400">
                                    {format(parseISO(item.expiryDate), 'MMM yyyy')}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  {selectedItems.length > 0 && (
                    <div className="flex justify-between items-center px-4 py-3 bg-gray-50 border-t border-gray-200">
                      <div className="text-sm text-gray-600">
                        {selectedItems.length} selected
                      </div>
                      <button
                        onClick={handleRemoveSelected}
                        className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      >
                        Remove Selected
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {/* Prescription Configuration */}
            <div className="mt-8 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Intent</label>
                <div className="flex items-center space-x-6">
                  {['order', 'plan', 'proposal'].map((option) => (
                    <div 
                      key={option}
                      className="flex items-center cursor-pointer"
                      onClick={() => setIntent(option as 'order' | 'plan' | 'proposal')}
                    >
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        intent === option ? 'border-blue-500' : 'border-gray-300'
                      }`}>
                        {intent === option && <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>}
                      </div>
                      <span className={`ml-2 text-sm ${
                        intent === option ? 'text-gray-900 font-medium' : 'text-gray-500'
                      }`}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Dosage Instructions</label>
                <textarea
                  className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  rows={4}
                  placeholder="Detailed instructions for selected medication..."
                  value={
                    selectedItems.length === 1 
                      ? prescriptionItems.find(item => item.medicationId === selectedItems[0])?.dosageInstruction || '' 
                      : ''
                  }
                  onChange={(e) => {
                    if (selectedItems.length === 1) {
                      const updatedItems = prescriptionItems.map(item => 
                        item.medicationId === selectedItems[0] 
                          ? { ...item, dosageInstruction: e.target.value } 
                          : item
                      );
                      setPrescriptionItems(updatedItems);
                    }
                  }}
                  disabled={selectedItems.length !== 1}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Prescriber</label>
                <input
                  type="text"
                  className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md bg-gray-50"
                  value={`${currentPractitioner.name || 'Dr. Unknown'} (${currentPractitioner.practitionerId})`}
                  readOnly
                />
              </div>
              
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div 
                  className="flex items-center cursor-pointer"
                  onClick={() => setNotifyPharmacist(!notifyPharmacist)}
                >
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    notifyPharmacist ? 'border-blue-500' : 'border-gray-300'
                  }`}>
                    {notifyPharmacist && <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>}
                  </div>
                  <span className={`ml-3 text-sm ${
                    notifyPharmacist ? 'text-gray-900 font-medium' : 'text-gray-500'
                  }`}>
                    Notify pharmacist immediately
                  </span>
                </div>
              </div>
              
              {/* Submission Summary */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Items:</span>
                  <span className="text-sm font-medium text-gray-900">{prescriptionItems.length}</span>
                </div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Total Quantity:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {prescriptionItems.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Status:</span>
                  <span className="text-sm font-medium text-blue-600">
                    {notifyPharmacist ? 'Active (Immediate Processing)' : 'Draft (Pending Review)'}
                  </span>
                </div>
              </div>
              
              <div className="pt-6 border-t border-gray-200">
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={handleBack}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    disabled={loading}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmit}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    disabled={loading || prescriptionItems.length === 0}
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      'Save Prescription'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddDispense;