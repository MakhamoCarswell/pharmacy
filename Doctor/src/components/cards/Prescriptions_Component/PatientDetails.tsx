import React from 'react';
import { FaPhone, FaEnvelope, FaUser, FaBirthdayCake, FaVenusMars, FaIdCard } from 'react-icons/fa';
import { GiHealthNormal } from 'react-icons/gi';

// Type definitions
interface PractitionerContactInfo {
  contactId: string;
  contactSystem: string;
  contactValue: string;
  contactUse: string;
  isActive: boolean;
}

interface Patient {
  name: string;
  identifier: string;
  gender: string;
  birthDate: string;
}

type PatientDetailsProps = {
  patient: Patient;
  patientContacts: PractitionerContactInfo[];
};

const calculateAge = (birthDate: string): number => {
  try {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  } catch {
    return 0;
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

const PatientDetails: React.FC<PatientDetailsProps> = ({ patient, patientContacts }) => {
  const uniqueContacts = Array.from(
    new Map(
      patientContacts.map((c) => [`${c.contactSystem}-${c.contactValue}`, c])
    ).values()
  );

  return (
    <div className="bg-white rounded-lg md:rounded-xl shadow-md md:shadow-lg overflow-hidden border border-gray-100 transition-all hover:shadow-md md:hover:shadow-xl">
      {/* Header */}
      <div 
        className="bg-[url('https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')] bg-cover bg-center p-4 md:p-5 text-white relative"
        style={{ backgroundPosition: 'center 30%' }}
      >
        <div className="absolute inset-0 bg-gray-500/60"></div>
        <div className="relative z-10">
          <div className="flex items-center space-x-3 md:space-x-4">
            <div className="bg-white/20 p-2 md:p-3 rounded-full backdrop-blur-sm">
              <FaUser className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold line-clamp-1">{patient.name}</h2>
              <p className="text-blue-100 text-sm md:text-base">Patient Record</p>
            </div>
          </div>
        </div>
      </div>

      {/* Patient Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 p-4 md:p-6">
        {/* Basic Info */}
        <div className="space-y-3 md:space-y-4">
          <h3 className="text-base md:text-lg font-semibold text-gray-700 flex items-center">
            <GiHealthNormal className="mr-2 text-blue-500 w-4 h-4 md:w-5 md:h-5" />
            Personal Information
          </h3>
          
          <div className="flex items-start space-x-2 md:space-x-3">
            <div className="bg-blue-50 p-1.5 md:p-2 rounded-lg">
              <FaIdCard className="text-blue-600 w-4 h-4" />
            </div>
            <div>
              <p className="text-xs md:text-sm text-gray-500">Patient ID</p>
              <p className="font-medium text-sm md:text-base break-all">{patient.identifier}</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-2 md:space-x-3">
            <div className="bg-pink-50 p-1.5 md:p-2 rounded-lg">
              <FaVenusMars className="text-pink-600 w-4 h-4" />
            </div>
            <div>
              <p className="text-xs md:text-sm text-gray-500">Gender</p>
              <p className="font-medium text-sm md:text-base capitalize">{patient.gender}</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-2 md:space-x-3">
            <div className="bg-purple-50 p-1.5 md:p-2 rounded-lg">
              <FaBirthdayCake className="text-purple-600 w-4 h-4" />
            </div>
            <div>
              <p className="text-xs md:text-sm text-gray-500">Date of Birth</p>
              <p className="font-medium text-sm md:text-base">
                {formatDate(patient.birthDate)} 
                <span className="ml-1 md:ml-2 text-xs md:text-sm text-gray-500">({calculateAge(patient.birthDate)} years)</span>
              </p>
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-3 md:space-y-4">
          <h3 className="text-base md:text-lg font-semibold text-gray-700 flex items-center">
            <FaEnvelope className="mr-2 text-blue-500 w-4 h-4 md:w-5 md:h-5" />
            Contact Information
          </h3>
          
          {uniqueContacts.length > 0 ? (
            uniqueContacts.map((contact) => (
              <div key={contact.contactId} className="flex items-start space-x-2 md:space-x-3">
                <div className={`p-1.5 md:p-2 rounded-lg ${
                  contact.contactSystem === 'phone' ? 'bg-blue-50' : 
                  contact.contactSystem === 'email' ? 'bg-purple-50' : 'bg-gray-50'
                }`}>
                  {contact.contactSystem === 'phone' ? (
                    <FaPhone className="text-blue-600 w-4 h-4" />
                  ) : contact.contactSystem === 'email' ? (
                    <FaEnvelope className="text-purple-600 w-4 h-4" />
                  ) : (
                    <FaUser className="text-gray-600 w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1">
                    <p className="text-xs md:text-sm text-gray-500 capitalize">
                      {contact.contactUse} {contact.contactSystem}
                    </p>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                      contact.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {contact.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {contact.contactSystem === 'phone' ? (
                    <a 
                      href={`tel:${contact.contactValue}`} 
                      className="font-medium text-sm md:text-base text-blue-600 hover:text-blue-800 hover:underline transition-colors break-all"
                    >
                      {formatPhoneNumber(contact.contactValue)}
                    </a>
                  ) : contact.contactSystem === 'email' ? (
                    <a 
                      href={`mailto:${contact.contactValue}`} 
                      className="font-medium text-sm md:text-base text-purple-600 hover:text-purple-800 hover:underline transition-colors break-all"
                    >
                      {contact.contactValue}
                    </a>
                  ) : (
                    <p className="font-medium text-sm md:text-base text-gray-700 break-all">{contact.contactValue}</p>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="bg-gray-50 rounded-lg p-3 md:p-4 text-center">
              <p className="text-gray-500 italic text-sm md:text-base">No contact information available</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div 
        className="bg-[url('https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')] bg-cover bg-center px-4 py-2 md:px-6 md:py-3 border-t border-gray-200/50 relative"
        style={{ backgroundPosition: 'center 55%' }}
      >
        <div className="absolute inset-0 bg-gray-800/50"></div>
        <div className="relative z-10 text-right">
          <p className="text-xs md:text-sm text-white/90">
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
    </div>
  );
};

export default PatientDetails;