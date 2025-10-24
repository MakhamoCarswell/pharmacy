/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState } from 'react';
import { FaHospital, FaMapMarkerAlt, FaPhone, FaGlobe, FaExternalLinkAlt, FaInfoCircle } from 'react-icons/fa';
import { HiStatusOnline, HiStatusOffline } from 'react-icons/hi';
//import { grainBackgrounds } from '../../../background/grainBackgrounds';


export type Pharmacy = {
  pharmacyId: string;
  name: string;
  type: string;
  isActive: boolean;
  identifier: string;
  address?: string;
  phone?: string;
  website?: string;
};

interface PharmacyInfoProps {
  pharmacies: Pharmacy[];
  selectedPharmacy: Pharmacy | null;
  onPharmacyChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}

const PharmacyInfo: React.FC<PharmacyInfoProps> = ({ pharmacies, selectedPharmacy, onPharmacyChange }) => {
  const selectRef = useRef<HTMLSelectElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const [displayText, setDisplayText] = useState('');
  const [enrichedPharmacy, setEnrichedPharmacy] = useState<Pharmacy | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedPharmacy) {
      setDisplayText(`${selectedPharmacy.name} (${selectedPharmacy.type})`);
      fetchPharmacyDetails(selectedPharmacy.pharmacyId);
    } else {
      setDisplayText('Select a pharmacy');
      setEnrichedPharmacy(null);
    }
  }, [selectedPharmacy]);

  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

  const fetchPharmacyDetails = async (pharmacyId: string) => {
    setLoading(true);
    try {
      const [locationRes, contactRes] = await Promise.all([
        fetch(`${serverUrl}/api/pharmacy-location/pharmacy/${pharmacyId}`),
        fetch(`${serverUrl}/api/pharm-contact-point/pharmacy/${pharmacyId}`)
      ]);

      const [locationData, contactData] = await Promise.all([
        locationRes.json(),
        contactRes.json()
      ]);

      const websiteContact = contactData.find((contact: any) => contact.contactSystem === 'website');
      const phoneContact = contactData.find((contact: any) => contact.contactSystem === 'phone');

      setEnrichedPharmacy({
        ...selectedPharmacy!,
        address: locationData[0]?.address || '',
        phone: phoneContact?.contactValue || '',
        website: websiteContact?.contactValue || ''
      });
    } catch (error) {
      console.error('Error fetching pharmacy details:', error);
      setEnrichedPharmacy(selectedPharmacy);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const animate = () => {
      if (!containerRef.current || !textRef.current || !displayText) return;

      const containerWidth = containerRef.current.clientWidth;
      const textWidth = textRef.current.scrollWidth;

      if (textWidth > containerWidth) {
        const currentPosition = textRef.current.style.transform 
          ? parseInt(textRef.current.style.transform.replace('translateX(', '').replace('px)', '')) 
          : 0;

        let newPosition = currentPosition - 0.5;

        if (-newPosition >= textWidth) {
          newPosition = 0;
        }

        textRef.current.style.transform = `translateX(${newPosition}px)`;
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [displayText]);

  const displayedPharmacy = enrichedPharmacy || selectedPharmacy;

  const formatPhoneNumber = (phone: string): string => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    return phone;
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-700 to-purple-700 p-6 text-white">
        <div className="flex items-center space-x-4">
          <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
            <FaHospital className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Pharmacy Information</h1>
            <p className="text-indigo-100">Select and view pharmacy details</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6 space-y-6" >
        {/* Pharmacy Selector */}
        <div>
          <label htmlFor="pharmacy-select" className="block text-sm font-medium text-gray-700 mb-2">
            Select Pharmacy
          </label>
          <div className="relative overflow-hidden rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors duration-200 shadow-sm">
            <select
              id="pharmacy-select"
              ref={selectRef}
              className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
              value={selectedPharmacy?.pharmacyId || ''}
              onChange={onPharmacyChange}
            >
              <option value="" disabled>Select a pharmacy</option>
              {pharmacies.map(pharmacy => (
                <option key={pharmacy.pharmacyId} value={pharmacy.pharmacyId}>
                  {pharmacy.name} ({pharmacy.type})
                </option>
              ))}
            </select>
            
            <div 
              ref={containerRef}
              className="relative h-12 flex items-center pl-4 pr-10 overflow-hidden bg-white"
            >
              <div 
                ref={textRef}
                className="absolute whitespace-nowrap flex"
                style={{ transition: 'transform 0.1s linear' }}
              >
                <span className="pr-6 text-gray-700 font-medium">{displayText}</span>
                <span className="pr-6 text-gray-700 font-medium">{displayText}</span>
              </div>
              
              <div className="absolute right-0 pr-3 pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Pharmacy Details */}
        {displayedPharmacy ? (
          <div className="bg-gray-50 rounded-xl overflow-hidden border border-gray-200" >
            {loading ? (
              <div className="flex justify-center items-center p-8">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
                {/* Left Column */}
                <div className="space-y-4">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <div className="bg-indigo-100 p-3 rounded-lg">
                        <FaHospital className="w-5 h-5 text-indigo-600" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">{displayedPharmacy.name}</h3>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="bg-indigo-100 text-indigo-800 text-xs font-medium px-2.5 py-0.5 rounded-full capitalize">
                          {displayedPharmacy.type}
                        </span>
                        <div className="flex items-center">
                          {displayedPharmacy.isActive ? (
                            <HiStatusOnline className="w-4 h-4 text-green-500 mr-1" />
                          ) : (
                            <HiStatusOffline className="w-4 h-4 text-gray-400 mr-1" />
                          )}
                          <span className="text-xs text-gray-500">
                            {displayedPharmacy.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-lg border border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <FaInfoCircle className="text-indigo-500 mr-2" />
                      Identification
                    </h4>
                    <div className="grid grid-cols-1 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                          Pharmacy ID
                        </label>
                        <p className="text-sm font-mono font-medium text-gray-800">
                          {displayedPharmacy.identifier}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  {displayedPharmacy.address && (
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                        <FaMapMarkerAlt className="text-indigo-500 mr-2" />
                        Location
                      </h4>
                      <p className="text-sm text-gray-800">{displayedPharmacy.address}</p>
                      {displayedPharmacy.address && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayedPharmacy.address)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-xs text-indigo-600 hover:text-indigo-800 hover:underline mt-2"
                        >
                          <FaExternalLinkAlt className="mr-1" /> View on Map
                        </a>
                      )}
                    </div>
                  )}

                  {(displayedPharmacy.phone || displayedPharmacy.website) && (
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                        <FaPhone className="text-indigo-500 mr-2" />
                        Contact
                      </h4>
                      <div className="space-y-3">
                        {displayedPharmacy.phone && (
                          <div className="flex items-center">
                            <div className="bg-blue-100 p-2 rounded-lg mr-3">
                              <FaPhone className="w-4 h-4 text-blue-600" />
                            </div>
                            <div>
                              <a 
                                href={`tel:${displayedPharmacy.phone}`}
                                className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
                              >
                                {formatPhoneNumber(displayedPharmacy.phone)}
                              </a>
                            </div>
                          </div>
                        )}
                        {displayedPharmacy.website && (
                          <div className="flex items-center">
                            <div className="bg-purple-100 p-2 rounded-lg mr-3">
                              <FaGlobe className="w-4 h-4 text-purple-600" />
                            </div>
                            <div>
                              <a 
                                href={displayedPharmacy.website.startsWith('http') ? displayedPharmacy.website : `https://${displayedPharmacy.website}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-medium text-purple-600 hover:text-purple-800 hover:underline"
                              >
                                {displayedPharmacy.website.replace(/^https?:\/\//, '')}
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-gray-50 p-8 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-center">
            <div className="bg-indigo-100 p-4 rounded-full mb-4">
              <FaHospital className="w-8 h-8 text-indigo-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-600 mb-1">No Pharmacy Selected</h3>
            <p className="text-gray-400 text-sm max-w-md">
              Please select a pharmacy from the dropdown above to view detailed information
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PharmacyInfo;