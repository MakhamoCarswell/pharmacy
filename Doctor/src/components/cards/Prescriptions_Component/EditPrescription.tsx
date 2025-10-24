import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaHistory, FaFlask, FaCalculator, FaClipboardList, FaSave } from 'react-icons/fa';
import { Pill, Syringe, TestTube2 } from 'lucide-react';
import axios from 'axios';


interface Medication {
  medicationId: string;
  code: string;
  status: string;
  manufacturer: string;
  form: string;
  ingredient: string;
  strength?: string;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy?: string;
  updatedDate?: string;
  deletedBy?: string;
  deletedDate?: string;
}

interface Stock {
  stockId: string;
  medicationId: string;
  quantity: number;
  batchNumber: string;
  expiryDate: string;
  supplier?: string;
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

const EditMedicationRequest = () => {
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}');
  const location = useLocation();
  const navigate = useNavigate();
  interface MedicationRequest {
    requestId: string;
    dosageInstruction: string;
    dispenseRequestQuantity: number;
    status: string;
    intent?: 'order' | 'plan' | 'proposal';
  }

  const { patientId, patientName, medicationId, requestToEdit } = location.state as {
    patientId: string;
    patientName: string;
    medicationId: string;
    requestToEdit: MedicationRequest;
  };

  const [medication, setMedication] = useState<Medication | null>(null);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [dispenses, setDispenses] = useState<Dispense[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const [dosageInstruction, setDosageInstruction] = useState('');
  const [selectedBatch] = useState<Stock | null>(null);
  const [dosageDays, setDosageDays] = useState<number>(7);
  const [dosageFrequency, setDosageFrequency] = useState<number>(2);
  const [showTemplates, setShowTemplates] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [status, setStatus] = useState('active');
  const [intent, setIntent] = useState<'order' | 'plan' | 'proposal'>('order');
  const [notifyPharmacist, setNotifyPharmacist] = useState(false);
  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

  // Predefined prescription templates
  const prescriptionTemplates = [
    {
      name: "Standard Antibiotic Course",
      instructions: "Take 1 tablet twice daily for 7 days after meals",
      days: 7,
      frequency: 2
    },
    {
      name: "Pain Management",
      instructions: "Take 1 tablet every 6 hours as needed for pain",
      days: 3,
      frequency: 4
    },
    {
      name: "Chronic Condition",
      instructions: "Take 1 tablet daily in the morning",
      days: 30,
      frequency: 1
    }
  ];

  useEffect(() => {
    fetchMedication();
    fetchStocks();
    fetchDispenses();
    if (requestToEdit) {
      const [instruction] = requestToEdit.dosageInstruction.split('|');
      setDosageInstruction(instruction);
      setQuantity(requestToEdit.dispenseRequestQuantity);
      setStatus(requestToEdit.status);
      setIntent(requestToEdit.intent || 'order');
      setNotifyPharmacist(requestToEdit.status === 'active');
    }
  }, [medicationId, requestToEdit]);

  const fetchMedication = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/medication/${medicationId}`);
      setMedication(response.data as Medication);
    } catch (err) {
      console.error('Error fetching medication:', err);
      setError('Failed to load medication');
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

  

  const handleBack = () => {
    navigate(-1);
  };

  const calculateDosage = () => {
    const totalDoses = dosageDays * dosageFrequency;
    setQuantity(totalDoses);
    setDosageInstruction(`Take ${dosageFrequency} time(s) daily for ${dosageDays} days`);
  };

  const applyTemplate = (template: typeof prescriptionTemplates[0]) => {
    setDosageDays(template.days);
    setDosageFrequency(template.frequency);
    setDosageInstruction(template.instructions);
    calculateDosage();
    setShowTemplates(false);
  };

  const handleSubmit = async () => {
    if (!medication) {
      setError('No medication selected');
      return;
    }

    if (quantity <= 0) {
      setError('Quantity must be greater than 0');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const updatedMedication = {
        ...medication,
        updatedBy: currentPractitioner.practitionerId,
        updatedDate: new Date().toISOString()
      };

      await axios.put(`${serverUrl}/api/medication/${medicationId}`, updatedMedication);

      const now = new Date();
      const formattedDate = now.toISOString().replace(/\.\d{3}Z$/, '');
      
      const descriptionWithId = `${dosageInstruction}|${medicationId}`;

      await axios.put(`${serverUrl}/api/med-req/${requestToEdit.requestId}`, {
        status: notifyPharmacist ? 'active' : 'draft',
        intent,
        dosageInstruction: descriptionWithId,
        dispenseRequestQuantity: quantity,
        updatedBy: currentPractitioner.practitionerId,
        updatedDate: formattedDate,
        batchNumber: selectedBatch?.batchNumber,
        expiryDate: selectedBatch?.expiryDate
      });

      navigate(-1);
    } catch (err) {
      console.error('Error updating medication request:', err);
      setError('Failed to update medication request');
    } finally {
      setLoading(false);
    }
  };

  const getAvailableQuantity = (medicationId: string) => {
    return stocks.reduce((sum, stock) => 
      stock.medicationId === medicationId ? sum + stock.quantity : sum, 0);
  };

 

  const getMedicationIcon = (form: string) => {
    if (form.toLowerCase().includes('injection')) return <Syringe className="w-4 h-4 text-blue-500" />;
    if (form.toLowerCase().includes('tablet') || form.toLowerCase().includes('capsule')) return <Pill className="w-4 h-4 text-green-500" />;
    if (form.toLowerCase().includes('liquid') || form.toLowerCase().includes('syrup')) return <TestTube2 className="w-4 h-4 text-yellow-500" />;
    return <FaFlask className="w-4 h-4 text-purple-500" />;
  };

  return (
    <div className="mx-auto p-4 max-w-7xl">
      <div className="flex items-center mb-6">
        <button
          onClick={handleBack}
          className="p-2 rounded-full hover:bg-gray-100 transition-colors mr-4"
          aria-label="Go back"
        >
          <FaArrowLeft className="text-gray-600 text-lg" />
        </button>
        <h1 className="text-2xl font-bold text-gray-800">
          Edit Medication Request
        </h1>
      </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                  <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                  </svg>
                  Patient Details
                </h2>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                  ID: {patientId}
                </span>
              </div>
              
              <div className="mt-4">
                <div className="flex items-center space-x-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{patientName}</p>
                    <p className="text-sm text-gray-500 truncate">Patient</p>
                  </div>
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
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                <FaFlask className="text-blue-500 mr-2" />
                Medication Details
              </h2>
              
              {medication && (
                <div className="mt-4 bg-blue-50 rounded-lg p-4 border border-blue-100">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 p-2 rounded-lg bg-white border border-blue-200">
                      {getMedicationIcon(medication.form)}
                    </div>
                    <div className="ml-3 flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-gray-900">{medication.code}</h3>
                      <p className="text-sm text-gray-600">{medication.manufacturer}</p>
                      <div className="mt-1 flex">
                        <span className="text-xs text-gray-500 mr-2">{medication.form}</span>
                        <span className="text-xs text-gray-500">{medication.ingredient}</span>
                      </div>
                      {medication.strength && (
                        <p className="text-xs text-gray-500 mt-1">Strength: {medication.strength}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                    <input
                      type="text"
                      className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      value={medication?.code || ''}
                      onChange={(e) => medication && setMedication({...medication, code: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select
                      className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="discontinued">Discontinued</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Manufacturer</label>
                  <input
                    type="text"
                    className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    value={medication?.manufacturer || ''}
                    onChange={(e) => medication && setMedication({...medication, manufacturer: e.target.value})}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Form</label>
                    <input
                      type="text"
                      className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      value={medication?.form || ''}
                      onChange={(e) => medication && setMedication({...medication, form: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ingredient</label>
                    <input
                      type="text"
                      className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      value={medication?.ingredient || ''}
                      onChange={(e) => medication && setMedication({...medication, ingredient: e.target.value})}
                    />
                  </div>
                </div>
                
                {medication?.strength && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Strength</label>
                    <input
                      type="text"
                      className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      value={medication.strength}
                      onChange={(e) => medication && setMedication({...medication, strength: e.target.value})}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center">
              <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
              </svg>
              Prescription Details
            </h2>
            
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Available</label>
                  <div className="relative rounded-md shadow-sm">
                    <input
                      type="text"
                      className="block w-full pr-12 sm:text-sm border-gray-300 rounded-md bg-gray-50"
                      value={getAvailableQuantity(medicationId)}
                      readOnly
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <span className="text-gray-500 sm:text-sm">units</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    max={getAvailableQuantity(medicationId)}
                    className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  />
                </div>
              </div>
              
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-gray-700">Dosage Instructions</label>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setShowTemplates(!showTemplates)}
                      className="inline-flex items-center px-2.5 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <FaClipboardList className="mr-1" /> Templates
                    </button>
                    <button
                      onClick={calculateDosage}
                      className="inline-flex items-center px-2.5 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <FaCalculator className="mr-1" /> Calculate
                    </button>
                  </div>
                </div>
                
                {showTemplates && (
                  <div className="mt-2 border border-gray-200 rounded-md p-2 bg-white shadow-sm">
                    <h4 className="text-xs font-medium mb-2 text-gray-500">COMMON TEMPLATES</h4>
                    <div className="grid gap-2">
                      {prescriptionTemplates.map((template, index) => (
                        <div
                          key={index}
                          className="p-2 text-xs border border-gray-200 rounded cursor-pointer hover:bg-blue-50 transition-colors"
                          onClick={() => applyTemplate(template)}
                        >
                          <div className="font-medium text-gray-900">{template.name}</div>
                          <div className="text-gray-600">{template.instructions}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {!showTemplates && (
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Days</label>
                      <input
                        type="number"
                        min="1"
                        className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                        value={dosageDays}
                        onChange={(e) => setDosageDays(parseInt(e.target.value) || 1)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Times per day</label>
                      <input
                        type="number"
                        min="1"
                        max="24"
                        className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                        value={dosageFrequency}
                        onChange={(e) => setDosageFrequency(parseInt(e.target.value) || 1)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Total</label>
                      <input
                        type="text"
                        className="block w-full shadow-sm sm:text-sm border-gray-300 rounded-md bg-gray-50"
                        value={dosageDays * dosageFrequency}
                        readOnly
                      />
                    </div>
                  </div>
                )}
                
                <textarea
                  className="mt-2 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                  placeholder="Detailed dosage instructions..."
                  value={dosageInstruction}
                  onChange={(e) => setDosageInstruction(e.target.value)}
                />
              </div>
              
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
                    disabled={loading}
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
                      <>
                        <FaSave className="mr-2" />
                        Save Changes
                      </>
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

export default EditMedicationRequest;