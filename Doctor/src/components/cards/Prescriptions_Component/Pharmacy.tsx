import React, { useEffect, useState } from 'react';
import { 
  FaMapMarkerAlt, 
  FaPhone, 
  FaHospital, 
  FaPills, 
  FaExclamationCircle, 
  FaInfoCircle,
  FaExternalLinkAlt,
  FaEnvelope
} from 'react-icons/fa';
import { HiStatusOnline, HiStatusOffline } from 'react-icons/hi';
import type {
  Pharmacy as PharmacyType,
  PharmacyLocation,
  PharmacyContactInfo,
  MedicationRequest,
  Medication,
} from "../../../types/Pharmacy";
//import { grainBackgrounds } from '../../../background/grainBackgrounds';

interface PharmacyProps { 
  requestId: string;
}

const Pharmacy: React.FC<PharmacyProps> = ({ requestId }) => {
  const [pharmacy, setPharmacy] = useState<PharmacyType | null>(null);
  const [pharmacyContacts, setPharmacyContacts] = useState<PharmacyContactInfo[]>([]);
  const [pharmacyLocations, setPharmacyLocations] = useState<PharmacyLocation[]>([]);
  const [medicationRequest, setMedicationRequest] = useState<MedicationRequest | null>(null);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [partialErrors, setPartialErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchPharmacyData = async () => {
      try {
        setLoading(true);
        setError(null);
        setPartialErrors({});
        
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        
        // First fetch the medication request
        const medRequestResponse = await fetch(`${serverUrl}/api/med-req/${requestId}`);
        if (!medRequestResponse.ok) {
          throw new Error('Failed to fetch medication request');
        }
        const medRequest: MedicationRequest = await medRequestResponse.json();
        setMedicationRequest(medRequest);
        
        // Extract pharmacy ID and medication IDs
        const pharmacyId = medRequest.pharmacyId;
        if (!pharmacyId) {
          throw new Error('Medication request does not have an associated pharmacy');
        }
        
        // Parse the dosage instruction to get medication IDs
        let medicationIds: string[] = [];
        if (medRequest.dosageInstruction) {
          const parts = medRequest.dosageInstruction.split('|');
          if (parts.length > 1) {
            medicationIds = parts.slice(1);
          }
        }

        // Fetch pharmacy data first as it's essential
        const pharmacyResponse = await fetch(`${serverUrl}/api/pharmacy/${pharmacyId}`);
        if (!pharmacyResponse.ok) {
          throw new Error('Failed to fetch pharmacy information');
        }
        const pharmacyData = await pharmacyResponse.json();
        setPharmacy(pharmacyData);

        // Then fetch other data in parallel
        const fetchPromises = [
          fetch(`${serverUrl}/api/pharm-contact-point/pharmacy/${pharmacyId}`)
            .then(res => {
              if (!res.ok) throw new Error('Failed to fetch contact information');
              return res.json();
            })
            .then(data => setPharmacyContacts(data))
            .catch(err => {
              setPartialErrors(prev => ({
                ...prev,
                contacts: err.message || 'Could not load contact information'
              }));
              return [];
            }),
          
          fetch(`${serverUrl}/api/pharmacy-location/pharmacy/${pharmacyId}`)
            .then(res => {
              if (!res.ok) throw new Error('Failed to fetch location information');
              return res.json();
            })
            .then(data => setPharmacyLocations(data))
            .catch(err => {
              setPartialErrors(prev => ({
                ...prev,
                locations: err.message || 'Could not load location information'
              }));
              return [];
            }),
        ];

        // Only fetch medications if we have IDs
        if (medicationIds.length > 0) {
          fetchPromises.push(
            fetch(`${serverUrl}/api/medication/bulk`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ medicationIds })
            })
            .then(res => {
              if (!res.ok) throw new Error('Failed to fetch medications');
              return res.json();
            })
            .then(data => setMedications(data))
            .catch(err => {
              setPartialErrors(prev => ({
                ...prev,
                medications: err.message || 'Could not load medication details'
              }));
              return [];
            })
          );
        }

        await Promise.all(fetchPromises);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setLoading(false);
      }
    };

    fetchPharmacyData();
  }, [requestId]);

  const formatPhoneNumber = (contactValue: string): string => {
    const digits = contactValue.replace(/\D/g, '');
    if (digits.length === 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    if (digits.length > 10) {
      const country = digits.slice(0, digits.length - 10);
      const area = digits.slice(-10, -7);
      const mid = digits.slice(-7, -4);
      const last = digits.slice(-4);
      return `+${country} (${area}) ${mid}-${last}`;
    }
    return contactValue;
  };

  const parseDosageInstructions = () => {
    if (!medicationRequest?.dosageInstruction) return { instructions: [], medicationIds: [] };
    
    const parts = medicationRequest.dosageInstruction.split('|');
    if (parts.length === 0) return { instructions: [], medicationIds: [] };
    
    const instructionPart = parts[0];
    let instructions: string[] = [];
    
    if (instructionPart.startsWith('[') && instructionPart.endsWith(']')) {
      const content = instructionPart.slice(1, -1);
      instructions = content.split('&&').filter((i: string) => i.trim() !== '');
    } else {
      instructions = [instructionPart];
    }
    
    const medicationIds = parts.slice(1);
    
    return { instructions, medicationIds };
  };

  const renderStatusCard = (type: 'info' | 'warning' | 'error', message: string, action?: string) => {
    const config = {
      info: { icon: <FaInfoCircle />, bg: 'bg-blue-50', border: 'border-blue-100', iconColor: 'text-blue-500', text: 'text-blue-700' },
      warning: { icon: <FaExclamationCircle />, bg: 'bg-yellow-50', border: 'border-yellow-100', iconColor: 'text-yellow-500', text: 'text-yellow-700' },
      error: { icon: <FaExclamationCircle />, bg: 'bg-red-50', border: 'border-red-100', iconColor: 'text-red-500', text: 'text-red-700' }
    }[type];

    return (
      <div className={`flex items-start p-4 mb-4 ${config.bg} border ${config.border} rounded-lg`}>
        <span className={`${config.iconColor} mr-3 mt-0.5`}>{config.icon}</span>
        <div>
          <p className={`text-sm ${config.text}`}>{message}</p>
          {action && <p className={`text-xs ${config.text} mt-1 opacity-80`}>{action}</p>}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500 mb-4"></div>
        <p className="text-gray-600">Loading pharmacy information...</p>
        <p className="text-sm text-gray-500 mt-2">Prescription ID: {requestId}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        {renderStatusCard(
          'error',
          "We're having trouble loading the pharmacy details",
          "Please try again later or contact support if the problem continues"
        )}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Prescription Reference</h3>
          <p className="text-xs text-gray-500">Request ID: {requestId}</p>
        </div>
      </div>
    );
  }

  if (!pharmacy || !medicationRequest) {
    return (
      <div className="p-6">
        {renderStatusCard(
          'info',
          "No pharmacy information is available for this prescription",
          "Please check with your healthcare provider for details"
        )}
      </div>
    );
  }

  const { instructions, medicationIds } = parseDosageInstructions();
  const primaryLocation = pharmacyLocations[0];


  return (
    <div className="rounded-xl overflow-hidden h-full shadow-lg">
      {/* Header Section */}
      <div className="text-black p-2 relative bg-gradient-to-r from-blue-300 to-pink-300">
        <div className="flex items-start space-x-5">
          {/* Pharmacy Logo */}
          <div className="flex-shrink-0 relative" >
            <div className="w-16 h-16 rounded-full bg-white/20 border-4 border-white/30 shadow-lg flex items-center justify-center">
              <FaHospital className="w-8 h-8 text-white" />
            </div>
            <div className="absolute -bottom-2 -right-2 bg-white rounded-full p-1 shadow-md">
              {pharmacy.isActive ? (
                <HiStatusOnline className="w-5 h-5 text-green-500" />
              ) : (
                <HiStatusOffline className="w-5 h-5 text-gray-400" />
              )}
            </div>
          </div>

          {/* Pharmacy Info */}
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{pharmacy.name}</h1>
            <div className="flex items-center mt-2 space-x-3">
              <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium">
                {pharmacy.type || 'Pharmacy'}
              </span>
              <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium">
                ID: {pharmacy.identifier}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
        {/* Left Column - Key Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Error/Warning Messages */}
          {error && renderStatusCard(
            'error',
            "We couldn't load all the pharmacy details",
            "Please try refreshing the page or contact support if the problem continues"
          )}

          {Object.keys(partialErrors).length > 0 && (
            <div className="space-y-3">
              {partialErrors.contacts && renderStatusCard(
                'warning',
                "Contact information couldn't be loaded",
                "Your prescription should have the pharmacy's contact details"
              )}
              {partialErrors.locations && renderStatusCard(
                'warning',
                "Location details couldn't be loaded",
                "Please check your prescription for the pharmacy address"
              )}
              {partialErrors.medications && renderStatusCard(
                'warning',
                "Some medication details couldn't be loaded",
                "Your prescription contains all necessary information for the pharmacy"
              )}
            </div>
          )}

          {/* Medications Section */}
          {medicationIds.length > 0 && (
            <div className="bg-gradient-to-r from-blue-100/40 to-purple-200/40 shadow-sm border border-blue-50/50 rounded-lg p-5">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <FaPills className="text-indigo-600 mr-2" />
                Prescribed Medications
              </h3>
              
              <div className="space-y-4">
                {medicationIds.map((medId, index) => {
                  const medication = medications.find(m => m.medicationId === medId);
                  const instruction = instructions[index] || 'Take as directed';
                  
                  return (
                    <div key={medId} className="bg-white rounded-lg border border-gray-200 p-4">
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0 p-2 bg-indigo-50 rounded-lg">
                          <FaPills className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-md font-medium text-gray-900">
                            {medication?.code || `Medication ${index + 1}`}
                          </h4>
                          {medication && (
                            <div className="mt-1 text-sm text-gray-500 space-y-1">
                              {medication.manufacturer && (
                                <p>Manufacturer: {medication.manufacturer}</p>
                              )}
                              {medication.form && (
                                <p>Form: {medication.form}</p>
                              )}
                            </div>
                          )}
                          <div className="mt-3 bg-blue-50 border border-blue-100 rounded-lg p-3">
                            <h5 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
                              Dosage Instructions
                            </h5>
                            <p className="text-sm text-gray-800">{instruction}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Contact & Location */}
        <div className="space-y-6" >
          {/* Contact Information */}
          <div className="bg-gradient-to-r from-blue-100/40 to-purple-200/40 shadow-sm border border-blue-50/50 rounded-lg p-5">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <FaPhone className="text-indigo-600 mr-2" />
              Contact Information
            </h3>

            {pharmacyContacts.length > 0 ? (
              <div className="space-y-3">
                {pharmacyContacts.map(contact => (
                  <div key={contact.contactId} className="bg-white rounded-lg border border-gray-200 p-3">
                    <div className="flex items-start space-x-3">
                      <div className={`p-2 rounded-lg ${
                        contact.contactSystem === 'phone' ? 'bg-blue-50 text-blue-600' : 
                        'bg-purple-50 text-purple-600'
                      }`}>
                        {contact.contactSystem === 'phone' ? (
                          <FaPhone className="w-4 h-4" />
                        ) : (
                          <FaEnvelope className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <span className="text-sm font-medium text-gray-700 capitalize">
                            {contact.contactUse}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            contact.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {contact.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        {contact.contactSystem === 'phone' ? (
                          <a 
                            href={`tel:${contact.contactValue}`} 
                            className="text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium block mt-1"
                          >
                            {formatPhoneNumber(contact.contactValue)}
                          </a>
                        ) : (
                          <a 
                            href={`mailto:${contact.contactValue}`} 
                            className="text-purple-600 hover:text-purple-800 hover:underline text-sm font-medium block mt-1"
                          >
                            {contact.contactValue}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              renderStatusCard(
                'info',
                "Contact information isn't available",
                "Please check your prescription or visit in person"
              )
            )}
          </div>

          {/* Location Information */}
          {primaryLocation && (
            <div className="bg-gray-50 rounded-lg p-5">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <FaMapMarkerAlt className="text-indigo-600 mr-2" />
                Pharmacy Location
              </h3>

              <div className="bg-white rounded-lg border border-gray-200 p-4" 
              
              >
                <div className="space-y-3">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-1">Address</h4>
                    <p className="text-gray-800">{primaryLocation.address}</p>
                  </div>

                  {(primaryLocation.latitude || primaryLocation.longitude) && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-1">Latitude</h4>
                        <p className="text-gray-800">{primaryLocation.latitude || '—'}</p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-1">Longitude</h4>
                        <p className="text-gray-800">{primaryLocation.longitude || '—'}</p>
                      </div>
                    </div>
                  )}

                  <a 
                    href={`https://www.google.com/maps/search/?api=1&query=${primaryLocation.latitude},${primaryLocation.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm text-indigo-600 hover:text-indigo-800 hover:underline mt-2"
                  >
                    <FaExternalLinkAlt className="mr-1" /> View on Google Maps
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-between items-center">
        <p className="text-sm text-gray-500">
          Prescription ID: {requestId}
        </p>
        <p className="text-sm text-gray-500">
          Last updated: {new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </p>
      </div>
    </div>
  );
};

export default Pharmacy;