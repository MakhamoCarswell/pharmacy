/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect } from 'react';
import axios from 'axios';

type ContactPoint = {
  contactId: string;
  practitionerId: string;
  contactSystem: 'phone' | 'email' | 'url';
  contactValue: string;
  contactUse: 'home' | 'work' | 'temp' | 'old' | 'mobile';
  isActive: number;
};

const CLOUDINARY_CONFIG = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
  uploadUrl: import.meta.env.VITE_CLOUDINARY_BASE_URL,
  apiKey: import.meta.env.VITE_CLOUDINARY_API_KEY,
  defaultTransformations: 'w_400,h_400,c_fill,g_face,q_auto,f_auto',
  advancedTransformations: 'w_800,h_800,c_fill,g_face,q_auto,f_auto,dpr_2'
};

const Settings = () => {
  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}');
  
  const [, setProfilePic] = useState<File | null>(null);
  const [previewPic, setPreviewPic] = useState<string | ArrayBuffer | null>(null);
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [practitionerData, setPractitionerData] = useState(currentPractitioner);
  const [, setContactPoints] = useState<ContactPoint[]>([]);
  const [editMode, setEditMode] = useState({
    phone: false,
    email: false,
    profile: false
  });

  const generateUniqueFilename = () => {
    const timestamp = new Date().getTime();
    return `practitioner_${currentPractitioner.practitionerId}_${timestamp}`;
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [practitionerResponse, contactsResponse] = await Promise.all([
        axios.get(`${serverUrl}/api/practitioner/${currentPractitioner.practitionerId}`),
        axios.get(`${serverUrl}/api/pract-contact-point`)
      ]);

      const practitioner = practitionerResponse.data as { [key: string]: unknown };
      setPractitionerData(practitioner);
      
      if (typeof practitioner.picURL === 'string' && practitioner.picURL) {
        setPreviewPic(practitioner.picURL);
      }

      const contactsData = contactsResponse.data as ContactPoint[];
      const filteredContacts = contactsData.filter(
        (contact: ContactPoint) => contact.practitionerId === currentPractitioner.practitionerId
      );
      setContactPoints(filteredContacts);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImageLoading(true);
      setProfilePic(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => setPreviewPic(reader.result);
      reader.readAsDataURL(file);

      // Prepare for Cloudinary upload
      const uniqueFilename = generateUniqueFilename();
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
      formData.append('cloud_name', CLOUDINARY_CONFIG.cloudName);
      formData.append('public_id', uniqueFilename);
      formData.append('folder', 'practitioner_profiles');
      formData.append('tags', `practitioner_${currentPractitioner.practitionerId}`);
      formData.append('context', `user_id=${currentPractitioner.practitionerId}`);

      // Upload to Cloudinary
      const uploadResponse = await fetch(CLOUDINARY_CONFIG.uploadUrl, {
        method: 'POST',
        body: formData,
      });

      if (!uploadResponse.ok) throw new Error('Image upload failed');

      const result = await uploadResponse.json();
      const standardUrl = `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/image/upload/${CLOUDINARY_CONFIG.defaultTransformations}/${result.public_id}.${result.format}`;
      const highResUrl = `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/image/upload/${CLOUDINARY_CONFIG.advancedTransformations}/${result.public_id}.${result.format}`;

      // Update practitioner - include updatedBy field
      await axios.put(
        `${serverUrl}/api/practitioner/${currentPractitioner.practitionerId}`,
        { 
          ...practitionerData, 
          picURL: standardUrl, 
          highResPicURL: highResUrl,
          updatedBy: currentPractitioner.practitionerId  // Add this required field
        }
      );

      // Update local storage and state
      const updatedPractitioner = {
        ...currentPractitioner,
        picURL: standardUrl,
        highResPicURL: highResUrl
      };
      localStorage.setItem("practitioner", JSON.stringify(updatedPractitioner));
      setPractitionerData(updatedPractitioner);

    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      setImageLoading(false);
    }
  };

  const handleSavePractitioner = async () => {
    try {
      setLoading(true);
      
      // Get the current practitioner ID for updatedBy
      const updatedBy = currentPractitioner.practitionerId;
      
      await axios.put(
        `${serverUrl}/api/practitioner/${currentPractitioner.practitionerId}`,
        { 
          ...practitionerData, 
          updatedBy: updatedBy  // Add this required field
        }
      );
      
      localStorage.setItem("practitioner", JSON.stringify(practitionerData));
      setEditMode({ ...editMode, profile: false });
      
    } catch (error) {
      console.error('Error saving practitioner:', error);
      alert('Failed to save profile changes');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !practitionerData.practitionerId) {
    return (
      <div className="flex justify-center items-center h-screen bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto bg-gray-100 rounded-xl shadow-2xl overflow-hidden">
        {/* Profile Settings */}
        <div className="mb-8 p-6 md:p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">PROFILE SETTINGS</h2>
            {!editMode.profile ? (
              <button 
                onClick={() => setEditMode({ ...editMode, profile: true })}
                className="flex items-center space-x-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all shadow-md"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span>Edit Profile</span>
              </button>
            ) : (
              <div className="flex space-x-3">
                <button 
                  onClick={() => setEditMode({ ...editMode, profile: false })}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSavePractitioner}
                  disabled={loading}
                  className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all shadow-md disabled:opacity-70"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row border-t border-gray-200 pt-6">
            {/* Left Side - Profile Picture */}
            <div className="w-full lg:w-1/3 pr-0 lg:pr-8 border-r-0 lg:border-r border-gray-200">
              <div className="flex flex-col items-center">
                <div className="relative mb-6">
                  {imageLoading ? (
                    <div className="w-48 h-48 rounded-full bg-gray-200 flex items-center justify-center animate-pulse">
                      <div className="flex flex-col items-center">
                        <svg className="animate-spin h-8 w-8 text-blue-500 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-600">Uploading...</span>
                      </div>
                    </div>
                  ) : previewPic ? (
                    <div className="relative group">
                      <img 
                        src={previewPic as string} 
                        alt="Profile" 
                        className="w-48 h-48 rounded-full object-cover border-4 border-white shadow-lg"
                      />
                      {editMode.profile && (
                        <div className="absolute inset-0 bg-black bg-opacity-40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                          <div className="bg-white bg-opacity-90 p-3 rounded-full shadow-md">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-48 h-48 rounded-full bg-gray-200 flex items-center justify-center border-4 border-dashed border-gray-300">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                  )}
                </div>

                {editMode.profile && (
                  <label className="w-full max-w-xs">
                    <div className={`cursor-pointer px-4 py-3 rounded-lg transition-all flex items-center justify-center space-x-2 ${
                      imageLoading 
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                        : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 shadow-md'
                    }`}>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>{imageLoading ? 'Uploading...' : 'Change Photo'}</span>
                    </div>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={handleImageUpload}
                      disabled={imageLoading}
                    />
                  </label>
                )}

                <div className="mt-8 w-full max-w-xs space-y-4">
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg shadow-sm">
                    <span className="text-sm font-medium text-gray-600">Status</span>
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      practitionerData.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {practitionerData.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg shadow-sm">
                    <span className="text-sm font-medium text-gray-600">Member Since</span>
                    <span className="text-sm text-gray-700">
                      {new Date().toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Form Fields */}
            <div className="w-full lg:w-2/3 pl-0 lg:pl-8 mt-8 lg:mt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="col-span-2">
                  <h3 className="text-xl font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">Personal Information</h3>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                  {editMode.profile ? (
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      value={practitionerData.name || ''}
                      onChange={(e) => setPractitionerData({...practitionerData, name: e.target.value})}
                    />
                  ) : (
                    <div className="px-4 py-2 text-gray-800 bg-white rounded-lg shadow-sm">
                      {practitionerData.name || 'Not specified'}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Identifier</label>
                  {editMode.profile ? (
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      value={practitionerData.identifier || ''}
                      onChange={(e) => setPractitionerData({...practitionerData, identifier: e.target.value})}
                    />
                  ) : (
                    <div className="px-4 py-2 text-gray-800 bg-white rounded-lg shadow-sm">
                      {practitionerData.identifier || 'Not specified'}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                  {editMode.profile ? (
                    <select
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all appearance-none bg-white"
                      value={practitionerData.role || ''}
                      onChange={(e) => setPractitionerData({...practitionerData, role: e.target.value})}
                    >
                      <option value="">Select Role</option>
                      <option value="doctor">Doctor</option>
                      <option value="nurse">Nurse</option>
                      <option value="admin">Admin</option>
                      <option value="pharmacist">Pharmacist</option>
                    </select>
                  ) : (
                    <div className="px-4 py-2 text-gray-800 bg-white rounded-lg shadow-sm capitalize">
                      {practitionerData.role || 'Not specified'}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <div className="px-4 py-2 text-gray-800 bg-white rounded-lg shadow-sm">
                    {currentPractitioner.email || 'Not specified'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;