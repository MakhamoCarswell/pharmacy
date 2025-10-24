import React from 'react';
import { FaPhone, FaEnvelope, FaIdBadge, FaClinicMedical, FaUserMd } from 'react-icons/fa';
import { HiStatusOnline, HiStatusOffline } from 'react-icons/hi';
import type { Practitioner, PractitionerContactInfo, MedicationRequest } from "../../../types/Pharmacy";
import { grainBackgrounds } from '../../../background/grainBackgrounds';

interface PractitionerDetailsProps {
  practitioner: Practitioner;
  practitionerContacts: PractitionerContactInfo[];
  reqeustId?: MedicationRequest | null;
}

const PractitionerDetails: React.FC<PractitionerDetailsProps> = ({ practitioner, practitionerContacts }) => {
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

  const uniqueContacts = Array.from(
    new Map(
      practitionerContacts.map((c) => [`${c.contactSystem}-${c.contactValue}`, c])
    ).values()
  );

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 transition-all hover:shadow-xl"
    >
      {/* Header with Practitioner Info */}
<div 
  className="bg-[url('https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')] bg-cover bg-center p-6 text-white relative"
  style={{ 
    backgroundPosition: 'center 30%',
    minHeight: '100px'
  }}
>
{/* Overlay to make text more readable */}
  <div className="absolute inset-0 bg-gray-500/60"></div>
  <div className="relative z-10 h-full flex flex-col justify-center" >
    <div className="flex items-start space-x-5">
      {/* Avatar */}
      <div className="flex-shrink-0 relative">
        {practitioner.picURL ? (
          <img 
            src={practitioner.picURL} 
            alt={practitioner.name}
            className="w-20 h-20 rounded-full object-cover border-4 border-white/30 shadow-lg backdrop-blur-sm"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/default-avatar-md.png';
            }}
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-indigo-200/80 border-4 border-white/30 shadow-lg flex items-center justify-center backdrop-blur-sm">
            <FaUserMd className="w-8 h-8 text-indigo-700" />
          </div>
        )}
        <div className="absolute -bottom-2 -right-2 bg-white rounded-full p-1 shadow-md">
          {practitioner.isActive ? (
            <HiStatusOnline className="w-5 h-5 text-green-500" />
          ) : (
            <HiStatusOffline className="w-5 h-5 text-gray-400" />
          )}
        </div>
      </div>

      {/* Basic Info */}
      <div className="flex-1" >
        <h1 className="text-2xl font-bold drop-shadow-md">{practitioner.name}</h1>
        <div className="flex items-center mt-2 space-x-3">
          <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium flex items-center backdrop-blur-sm">
            <FaClinicMedical className="mr-1" />
            {practitioner.role}
          </span>
          <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium flex items-center backdrop-blur-sm">
            <FaIdBadge className="mr-1" />
            ID: {practitioner.identifier}
          </span>
        </div>
      </div>
    </div>
  </div>
</div>

      {/* Details Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6" style={grainBackgrounds.subtle}>
{/* Professional Information */}
<div className="bg-white/50 backdrop-blur-sm rounded-lg p-5 border border-gray-200/70" style={{
               backgroundImage: "url('https://grainy-gradients.vercel.app/noise.svg')",
               backgroundBlendMode: "multiply",
               backgroundColor: "rgba(255, 255, 255, 0.98)"
             }}>
  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
    <FaUserMd className="text-indigo-600 mr-2" />
    Professional Details
  </h3>
  
  <div className="space-y-4">
    <div>
      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
        Full Name
      </label>
      <div className="bg-white/70 p-3 rounded-lg border border-gray-200/50 text-gray-800 font-medium backdrop-blur-sm">
        {practitioner.name}
      </div>
    </div>

    <div>
      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
        Specialization
      </label>
      <div className="bg-white/70 p-3 rounded-lg border border-gray-200/50 text-gray-800 font-medium backdrop-blur-sm">
        {practitioner.role}
      </div>
    </div>

    <div>
      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
        Practitioner ID
      </label>
      <div className="bg-white/70 p-3 rounded-lg border border-gray-200/50 text-gray-800 font-medium backdrop-blur-sm">
        {practitioner.identifier}
      </div>
    </div>
  </div>
</div>

{/* Contact Information */}
<div className="bg-white/50 backdrop-blur-sm rounded-lg p-5 border border-gray-200/70" style={{
               backgroundImage: "url('https://grainy-gradients.vercel.app/noise.svg')",
               backgroundBlendMode: "multiply",
               backgroundColor: "rgba(255, 255, 255, 0.98)"
             }}>
  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
    <FaPhone className="text-indigo-600 mr-2" />
    Contact Information
  </h3>

  {uniqueContacts.length > 0 ? (
    <div className="space-y-3">
      {uniqueContacts.map(contact => (
        <div key={contact.contactId} className="bg-white/70 rounded-lg border border-gray-200/50 p-3 backdrop-blur-sm">
          <div className="flex items-start space-x-3">
            <div className={`p-2 rounded-lg ${
              contact.contactSystem === 'phone' ? 'bg-blue-50/80 text-blue-600' : 
              contact.contactSystem === 'email' ? 'bg-purple-50/80 text-purple-600' : 
              'bg-gray-50/80 text-gray-600'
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
                  contact.isActive ? 'bg-green-100/80 text-green-800' : 'bg-gray-100/80 text-gray-500'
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
    <div className="bg-white/70 rounded-lg border border-gray-200/50 p-4 text-center backdrop-blur-sm">
      <p className="text-gray-500 italic">No contact information available</p>
    </div>
  )}
</div>
      </div>

      {/* Footer */}
<div className="bg-[url('https://images.unsplash.com/photo-1576091160550-2173dba999ef?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')] bg-cover bg-center px-6 py-3 border-t border-gray-200/50 relative">
        <div className="absolute inset-0 bg-gray-800/50"></div>
        <div className="relative z-10 text-right">
          <p className="text-sm text-white/90">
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

export default PractitionerDetails;