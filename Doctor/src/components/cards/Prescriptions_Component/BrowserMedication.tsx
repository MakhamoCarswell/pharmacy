import { useMemo, useState, useEffect, useCallback, type JSX } from 'react';
import { FaSearch, FaFlask, FaClipboardList, FaCalculator, FaTimes, FaHospital, FaClinicMedical, FaStore } from 'react-icons/fa';
import { Pill, Syringe, TestTube2 } from 'lucide-react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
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

interface PrescriptionTemplate {
  name: string;
  instructions: string;
  days: number;
  frequency: number;
}

interface BrowserMedicationProps {
  medications: Medication[];
  stocks: Stock[];
  pharmacies: Pharmacy[];
  selectedMedication: Medication | null;
  setSelectedMedication: (med: Medication | null) => void;
  quantity: number;
  setQuantity: (qty: number) => void;
  dosageInstruction: string;
  setDosageInstruction: (instruction: string) => void;
  dosageDays: number;
  setDosageDays: (days: number) => void;
  dosageFrequency: number;
  setDosageFrequency: (frequency: number) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedBatch: Stock | null;
  setSelectedBatch: (batch: Stock | null) => void;
  handleAddPrescription: () => void;
  selectedPharmacy: Pharmacy | null;
  setSelectedPharmacy: (pharmacy: Pharmacy | null) => void;
  showTemplates: boolean;
  setShowTemplates: (show: boolean) => void;
  calculateDosage: () => void;
}

interface MedicationSearchProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  medications: Medication[];
  stocks: Stock[];
  selectedMedication: Medication | null;
  setSelectedMedication: (med: Medication | null) => void;
  getAvailableQuantity: (id: string) => number;
  getMedicationIcon: (form: string) => JSX.Element;
  onClose: () => void;
  onSelect: () => void;
  pharmacies: Pharmacy[];
  selectedPharmacy: Pharmacy | null;
  setSelectedPharmacy: (pharmacy: Pharmacy | null) => void;
}

const MedicationSearch = ({
  searchTerm,
  setSearchTerm,
  medications,
  stocks,
  selectedMedication,
  setSelectedMedication,
  getAvailableQuantity,
  getMedicationIcon,
  onClose,
  onSelect,
  pharmacies,
  selectedPharmacy,
  setSelectedPharmacy
}: MedicationSearchProps) => {
  const [localSearch, setLocalSearch] = useState(searchTerm);
  const [localSelectedPharmacy, setLocalSelectedPharmacy] = useState<Pharmacy | null>(selectedPharmacy);
  
  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(localSearch), 300);
    return () => clearTimeout(timer);
  }, [localSearch, setSearchTerm]);

  const filteredMedications = useMemo(() => {
    if (!localSearch && !localSelectedPharmacy) return medications;
    
    const term = localSearch.toLowerCase();
    return medications.filter(med => {
      const matchesSearch = !localSearch || 
        med.code.toLowerCase().includes(term) ||
        med.manufacturer.toLowerCase().includes(term) ||
        med.ingredient.toLowerCase().includes(term);
      
      const matchesPharmacy = !localSelectedPharmacy || 
        stocks.some((s: Stock) => 
          s.medicationId === med.medicationId && 
          s.pharmacyId === localSelectedPharmacy.pharmacyId &&
          s.quantity > 0
        );
      
      return matchesSearch && matchesPharmacy;
    });
  }, [medications, localSearch, localSelectedPharmacy, stocks]);

  const setDosageInstruction = useCallback((instruction: string) => {
    console.log('Setting dosage instruction:', instruction);
  }, []);

  const getPharmacyIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'hospital':
        return <FaHospital className="inline mr-1 text-red-500" />;
      case 'clinic':
        return <FaClinicMedical className="inline mr-1 text-blue-500" />;
      case 'community':
        return <FaStore className="inline mr-1 text-green-500" />;
      default:
        return <FaHospital className="inline mr-1 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
        <div className="grid grid-cols-12 gap-4 items-end">
          <div className="col-span-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
              <FaSearch className="h-4 w-4" />
            </div>
            <input
              type="text"
              placeholder="Search by name, NDC, manufacturer, or active ingredient..."
              className="block w-full pl-9 pr-8 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 text-sm shadow-sm"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              autoFocus
            />
            {localSearch && (
              <button
                onClick={() => setLocalSearch('')}
                className="absolute inset-y-0 right-0 pr-2 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Clear search"
              >
                <FaTimes className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="col-span-3">
            <label className="block text-xs font-medium text-gray-600 mb-1">Pharmacy</label>
            <select 
              className="block w-full pl-2 pr-8 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
              value={localSelectedPharmacy?.pharmacyId || ''}
              onChange={(e) => {
                const pharmacy = pharmacies.find(p => p.pharmacyId === e.target.value);
                setLocalSelectedPharmacy(pharmacy || null);
              }}
            >
              <option value="">All Pharmacies</option>
              {pharmacies.map(pharmacy => (
                <option key={pharmacy.pharmacyId} value={pharmacy.pharmacyId}>
                  {getPharmacyIcon(pharmacy.type)}
                  {pharmacy.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-600 mb-1">Form</label>
            <select 
              className="block w-full pl-2 pr-8 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="">All Forms</option>
              <option value="tablet">Tablet</option>
              <option value="capsule">Capsule</option>
              <option value="liquid">Liquid</option>
              <option value="injection">Injection</option>
            </select>
          </div>
          <div className="col-span-2">
            <button 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-3 rounded-md text-sm font-medium transition-colors"
              onClick={() => {
                setSelectedPharmacy(localSelectedPharmacy);
                setSearchTerm(localSearch);
              }}
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>
      
      <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm bg-white">
        {filteredMedications.length === 0 ? (
          <div className="p-6 text-center bg-gray-50 rounded-lg">
            <svg className="mx-auto h-10 w-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="mt-2 text-sm font-semibold text-gray-700">No matching medications</h3>
            <p className="mt-1 text-xs text-gray-500">Try different search criteria or use advanced filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code/NDC</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Manufacturer</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Form/Strength</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Active Ingredient</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-sm">
                {filteredMedications.map(med => (
                  <tr 
                    key={med.medicationId}
                    className={`hover:bg-gray-50 cursor-pointer ${
                      selectedMedication?.medicationId === med.medicationId ? 'bg-blue-50' : ''
                    }`}
                    onClick={() => {
                      setSelectedMedication(med);
                      setDosageInstruction(`Take as directed. ${med.manufacturer}, ${med.form}, ${med.ingredient}`);
                    }}
                  >
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-900">
                      {med.code}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-900">
                      {med.ingredient || med.code}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-500">
                      {med.manufacturer}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 p-1 rounded-md bg-blue-50 mr-2">
                          {getMedicationIcon(med.form)}
                        </div>
                        <div>
                          <span className="text-gray-900 capitalize">{med.form}</span>
                          {med.strength && (
                            <span className="block text-xs text-gray-500">{med.strength}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-500">
                      {med.ingredient}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        getAvailableQuantity(med.medicationId) > 10 ? 'bg-green-100 text-green-800' : 
                        getAvailableQuantity(med.medicationId) > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {getAvailableQuantity(med.medicationId)} available
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            {selectedMedication ? (
              <div className="flex items-center">
                <div className="flex-shrink-0 p-1.5 rounded-md bg-blue-100 mr-3">
                  {getMedicationIcon(selectedMedication.form)}
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">{selectedMedication.code} - {selectedMedication.manufacturer}</h4>
                  <p className="text-xs text-gray-500">{selectedMedication.form} • {selectedMedication.ingredient}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">No medication selected</p>
            )}
          </div>
          <div className="flex space-x-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 shadow-sm"
            >
              Cancel
            </button>
            <button 
              onClick={onSelect} 
              disabled={!selectedMedication}
              className={`px-4 py-2 text-sm font-medium rounded-md shadow-sm ${!selectedMedication ? 
                'bg-gray-300 text-gray-500 cursor-not-allowed' : 
                'bg-blue-600 text-white hover:bg-blue-700'} transition-colors`}
            >
              Confirm Selection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const BatchSelector = ({
  batches,
  selectedBatch,
  setSelectedBatch,
  pharmacies
}: {
  batches: Stock[];
  selectedBatch: Stock | null;
  setSelectedBatch: (batch: Stock | null) => void;
  pharmacies: Pharmacy[];
}) => {
  if (batches.length === 0) return null;


  const getPharmacyIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'hospital':
        return <FaHospital className="inline mr-1 text-red-500" />;
      case 'clinic':
        return <FaClinicMedical className="inline mr-1 text-blue-500" />;
      case 'community':
        return <FaStore className="inline mr-1 text-green-500" />;
      default:
        return <FaHospital className="inline mr-1 text-gray-500" />;
    }
  };

  return (
    <div className="mt-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Select Batch
        <span className="text-xs text-gray-500 ml-1">(Optional)</span>
      </label>
      <select
        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
        value={selectedBatch?.batchNumber || ''}
        onChange={(e) => {
          const batch = batches.find(b => b.batchNumber === e.target.value);
          setSelectedBatch(batch || null);
        }}
      >
        <option value="">Auto-select (system will choose)</option>
        {batches.map(batch => {
          const pharmacy = pharmacies.find(p => p.pharmacyId === batch.pharmacyId);
          return (
            <option key={batch.batchNumber} value={batch.batchNumber}>
              {batch.batchNumber} (Exp: {new Date(batch.expiryDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}, 
              Qty: {batch.quantity}, 
              {pharmacy && (
                <>
                  {getPharmacyIcon(pharmacy.type)}
                  {pharmacy.name}
                </>
              )}
              {batch.supplier && ` • ${batch.supplier}`}
            </option>
          );
        })}
      </select>
    </div>
  );
};

const DosageForm = ({
  dosageDays,
  setDosageDays,
  dosageFrequency,
  setDosageFrequency,
  dosageInstruction,
  setDosageInstruction,
  calculateDosage
}: {
  dosageDays: number;
  setDosageDays: (days: number) => void;
  dosageFrequency: number;
  setDosageFrequency: (frequency: number) => void;
  dosageInstruction: string;
  setDosageInstruction: (instruction: string) => void;
  calculateDosage: () => void;
}) => {
  const [showTemplates, setShowTemplates] = useState(false);
  
  const prescriptionTemplates: PrescriptionTemplate[] = [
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

  const applyTemplate = (template: PrescriptionTemplate) => {
    setDosageDays(template.days);
    setDosageFrequency(template.frequency);
    setDosageInstruction(template.instructions);
    calculateDosage();
    setShowTemplates(false);
  };

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center">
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
              max="365"
              className="block p-2 w-full sm:text-sm border border-gray-300 rounded-md bg-gray-50"
              value={dosageDays}
              onChange={(e) => setDosageDays(Math.max(1, parseInt(e.target.value) || 1))}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Times per day</label>
            <input
              type="number"
              min="1"
              max="24"
              className="block p-2 w-full sm:text-sm border border-gray-300 rounded-md bg-gray-50"
              value={dosageFrequency}
              onChange={(e) => setDosageFrequency(Math.max(1, Math.min(24, parseInt(e.target.value) || 1)))}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Total</label>
            <input
              type="text"
              className="block w-full p-2 sm:text-sm border-gray-300 rounded-md bg-gray-50"
              value={dosageDays * dosageFrequency}
              readOnly
            />
          </div>
        </div>
      )}
      
      <textarea
        className="mt-2 p-2 bg-gray-50 block w-full shadow-sm sm:text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
        rows={3}
        placeholder="Detailed dosage instructions..."
        value={dosageInstruction}
        onChange={(e) => setDosageInstruction(e.target.value)}
      />
    </div>
  );
};

const BrowserMedication = ({
  medications = [],
  stocks = [],
  pharmacies = [],
  selectedMedication,
  setSelectedMedication,
  quantity,
  setQuantity,
  dosageInstruction,
  setDosageInstruction,
  dosageDays,
  setDosageDays,
  dosageFrequency,
  setDosageFrequency,
  searchTerm = '',
  setSearchTerm,
  selectedBatch,
  setSelectedBatch,
  selectedPharmacy,
  setSelectedPharmacy,
  handleAddPrescription
}: BrowserMedicationProps) => {
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  
  const availableBatches = useMemo(() => {
    if (!selectedMedication) return [];
    
    return stocks
      .filter(s => 
        s.medicationId === selectedMedication.medicationId && 
        s.quantity > 0 &&
        (!selectedPharmacy || s.pharmacyId === selectedPharmacy.pharmacyId)
      )
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
  }, [stocks, selectedMedication, selectedPharmacy]);

  const getAvailableQuantity = useCallback((medicationId: string) => {
    if (selectedPharmacy) {
      return stocks.reduce((sum, stock) => 
        stock.medicationId === medicationId && 
        stock.pharmacyId === selectedPharmacy.pharmacyId && 
        stock.quantity > 0 
          ? sum + stock.quantity 
          : sum, 0);
    }
    return stocks.reduce((sum, stock) => 
      stock.medicationId === medicationId && stock.quantity > 0 
        ? sum + stock.quantity 
        : sum, 0);
  }, [stocks, selectedPharmacy]);

  const getMedicationIcon = useCallback((form: string) => {
    const formLower = form.toLowerCase();
    if (formLower.includes('injection')) return <Syringe className="w-4 h-4 text-blue-500" />;
    if (formLower.includes('tablet') || formLower.includes('capsule')) return <Pill className="w-4 h-4 text-green-500" />;
    if (formLower.includes('liquid') || formLower.includes('syrup')) return <TestTube2 className="w-4 h-4 text-yellow-500" />;
    return <FaFlask className="w-4 h-4 text-purple-500" />;
  }, []);

  const getPharmacyIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'hospital':
        return <FaHospital className="text-red-500" />;
      case 'clinic':
        return <FaClinicMedical className="text-blue-500" />;
      case 'community':
        return <FaStore className="text-green-500" />;
      default:
        return <FaHospital className="text-gray-500" />;
    }
  };

  const calculateDosage = useCallback(() => {
    setDosageInstruction(`Take ${quantity} ${selectedMedication?.form?.toLowerCase().includes('tablet') ? 'tablet' : 'unit'}${quantity > 1 ? 's' : ''} ${dosageFrequency} time${dosageFrequency > 1 ? 's' : ''} daily for ${dosageDays} day${dosageDays > 1 ? 's' : ''}`);
  }, [quantity, dosageFrequency, dosageDays, selectedMedication, setDosageInstruction]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6">
          <h2 className="text-xl font-semibold text-gray-800 flex items-center">
            <FaFlask className="text-blue-500 mr-2" />
            Add Medication Request
          </h2>
          
          <div className="mt-6 space-y-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowSearchDialog(true)}
                className="flex-1 flex justify-center items-center px-4 py-3 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-gradient-to-br from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all"
              >
                <FaSearch className="mr-2" />
                Search Medications
              </button>
              
              {selectedPharmacy && (
                <div className="flex items-center bg-blue-50 rounded-lg px-3 py-2 border border-blue-100">
                  <div className="mr-2">
                    {getPharmacyIcon(selectedPharmacy.type)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{selectedPharmacy.name}</div>
                    <div className="text-xs text-gray-500 capitalize">{selectedPharmacy.type}</div>
                  </div>
                  <button 
                    onClick={() => {
                      setSelectedPharmacy(null);
                      setSelectedMedication(null);
                    }}
                    className="ml-2 text-gray-400 hover:text-gray-500"
                  >
                    <FaTimes className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
            
            <Dialog 
              open={showSearchDialog} 
              onClose={() => setShowSearchDialog(false)}
              fullWidth
              maxWidth="md"
              PaperProps={{
                sx: {
                  borderRadius: '0',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                  overflow: 'hidden'
                }
              }}
            >
              <DialogTitle className="px-6 py-4 bg-gray-50">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg mb-3 font-semibold text-gray-800">Select Medication</h3>
                  <button 
                    onClick={() => setShowSearchDialog(false)}
                    className="text-gray-400 mt-3.5 hover:text-gray-500 focus:outline-none"
                  >
                    <FaTimes className="h-5 w-5" />
                  </button>
                </div>
              </DialogTitle>
              <DialogContent className="p-0">
                <MedicationSearch
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  medications={medications}
                  stocks={stocks}
                  selectedMedication={selectedMedication}
                  setSelectedMedication={setSelectedMedication}
                  getAvailableQuantity={getAvailableQuantity}
                  getMedicationIcon={getMedicationIcon}
                  onClose={() => setShowSearchDialog(false)}
                  onSelect={() => setShowSearchDialog(false)}
                  pharmacies={pharmacies}
                  selectedPharmacy={selectedPharmacy}
                  setSelectedPharmacy={setSelectedPharmacy}
                />
              </DialogContent>
            </Dialog>
            
            {selectedMedication && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-100 shadow-sm">
                <div className="flex items-start">
                  <div className="flex-shrink-0 p-2 rounded-lg bg-white border border-blue-200">
                    {getMedicationIcon(selectedMedication.form)}
                  </div>
                  <div className="ml-3 flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-gray-900">{selectedMedication.code}</h3>
                    <p className="text-sm text-gray-600">{selectedMedication.manufacturer}</p>
                    {selectedMedication.strength && (
                      <p className="text-xs text-gray-500 mt-1">Strength: {selectedMedication.strength}</p>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Available</label>
                    <div className="relative rounded-md shadow-sm">
                      <input
                        type="text"
                        className="block p-2 w-full pr-12 sm:text-sm border border-gray-300 rounded-md bg-gray-50"
                        value={getAvailableQuantity(selectedMedication.medicationId)}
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
                      max={getAvailableQuantity(selectedMedication.medicationId)}
                      className="block p-2 w-full sm:text-sm border border-gray-300 rounded-md bg-gray-50"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    />
                  </div>
                </div>
                
                <BatchSelector 
                  batches={availableBatches} 
                  selectedBatch={selectedBatch} 
                  setSelectedBatch={setSelectedBatch}
                  pharmacies={pharmacies}
                />
                
                <DosageForm
                  dosageDays={dosageDays}
                  setDosageDays={setDosageDays}
                  dosageFrequency={dosageFrequency}
                  setDosageFrequency={setDosageFrequency}
                  dosageInstruction={dosageInstruction}
                  setDosageInstruction={setDosageInstruction}
                  calculateDosage={calculateDosage}
                />
                
                <button
                  onClick={handleAddPrescription}
                  className="mt-4 w-full flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Add to Prescription List
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrowserMedication;