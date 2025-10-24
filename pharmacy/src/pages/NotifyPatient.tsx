import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  FaBell, 
  FaChevronLeft, 
  FaEnvelope, 
  FaPhone, 
  FaCommentAlt, 
  FaExclamationCircle,
  FaUser,
  FaInfoCircle,
  FaCheckCircle,
  FaPaperclip
} from 'react-icons/fa';
import type { Patient, PatientContactPoint } from '../types/Pharmacy';

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

const NotifyPatient = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [patientContacts, setPatientContacts] = useState<PatientContactPoint[]>([]);
  const [patientMessage, setPatientMessage] = useState('Your medication is ready for pickup.');
  const [notificationType, setNotificationType] = useState<'direct-message' | 'sms' | 'email'>('direct-message');
  const [priority, setPriority] = useState<'normal' | 'high'>('normal');
  const [sendingNotification, setSendingNotification] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [characterCount, setCharacterCount] = useState(0);
  const maxCharacters = 500;

  const prescriptionId = location.state?.prescriptionId;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch patient details
        const patientResponse = await fetch(`${API_BASE_URL}/api/patient/${id}`);
        if (!patientResponse.ok) throw new Error('Failed to fetch patient');
        const patientData: Patient = await patientResponse.json();
        setPatient(patientData);

        // Fetch all patient contacts and filter by patientId
        const patientContactsResponse = await fetch(`${API_BASE_URL}/api/pat-contact-point`);
        if (!patientContactsResponse.ok) throw new Error('Failed to fetch patient contacts');
        const allContacts: PatientContactPoint[] = await patientContactsResponse.json();
        const filteredContacts = allContacts.filter(contact => contact.patientId === id);
        setPatientContacts(filteredContacts);

        // Set default message if prescriptionId exists
        if (prescriptionId) {
          setPatientMessage(`Your prescription #${prescriptionId} is ready for pickup.`);
        }

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setLoading(false);
      }
    };

    fetchData();
  }, [id, prescriptionId]);

  useEffect(() => {
    setCharacterCount(patientMessage.length);
  }, [patientMessage]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setAttachments(prev => [...prev, ...files]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const sendPatientNotification = async () => {
    try {
      setSendingNotification(true);
      setError(null);
      setSuccess(false);
      
      if (!patientMessage.trim() || !patient) {
        throw new Error('Message cannot be empty');
      }

      if (characterCount > maxCharacters) {
        throw new Error(`Message exceeds ${maxCharacters} character limit`);
      }

      let contactValue = '';
      if (notificationType === 'email') {
        contactValue = patientContacts.find(c => c.contactSystem === 'email')?.contactValue || '';
        if (!contactValue) throw new Error('No email address available for this patient');
      } else if (notificationType === 'sms') {
        contactValue = patientContacts.find(c => c.contactSystem === 'phone')?.contactValue || '';
        if (!contactValue) throw new Error('No phone number available for this patient');
      }

      const originName = prescriptionId 
        ? `Prescription ${prescriptionId}` 
        : 'Pharmacy Notification';

      // Prepare form data for attachments
      const formData = new FormData();
      attachments.forEach(file => {
        formData.append('attachments', file);
      });

      const notificationData = {
        type: notificationType,
        receiver: patient.patientId,
        sendTo: {
          all: false,
          special: notificationType === 'direct-message' 
            ? { userUID1: patient.identifier }
            : { [notificationType === 'email' ? 'email' : 'phone']: contactValue }
        },
        viewedBy: {},
        origin: {
          originName: originName,
          priority: priority,
          timeStamp: new Date().toISOString()
        },
        message: {
          senderUID: "Pharmacist", // This should be the actual pharmacist ID in a real app
          text: patientMessage,
        },
        createdAt: new Date().toISOString(),
        prescriptionId: prescriptionId || null
      };

      formData.append('notification', JSON.stringify(notificationData));

      const response = await fetch(`${API_BASE_URL}/notification`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to send notification');
      }

      setSuccess(true);
      setTimeout(() => navigate(-1), 2000); // Go back after showing success
      
    } catch (err) {
      console.error('Error sending notification:', err);
      setError(err instanceof Error ? err.message : 'Failed to send notification. Please try again.');
    } finally {
      setSendingNotification(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading patient information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
          <button 
            onClick={() => navigate(-1)}
            className="absolute top-0 bottom-0 right-0 px-4 py-3"
          >
            <FaChevronLeft />
          </button>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-400 dark:border-yellow-700 text-yellow-700 dark:text-yellow-300 px-4 py-3 rounded relative" role="alert">
          <span className="block sm:inline">Patient data not found</span>
          <button 
            onClick={() => navigate(-1)}
            className="absolute top-0 bottom-0 right-0 px-4 py-3"
          >
            <FaChevronLeft />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-800 min-h-screen p-4 md:p-6">
      <div className="">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center px-4 py-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors shadow-sm"
          >
            <FaChevronLeft className="mr-2" />
            Back
          </button>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center">
            <FaBell className="mr-2 text-blue-500" />
            Notify Patient
          </h1>
          <div className="w-24"></div> {/* Spacer for alignment */}
        </div>

        {/* Main Content */}
        <div className="bg-white dark:bg-gray-700 rounded-xl shadow-md overflow-hidden">
          {/* Success Message */}
          {success && (
            <div className="bg-green-100 dark:bg-green-900/30 border border-green-400 dark:border-green-700 text-green-700 dark:text-green-300 px-4 py-3 flex items-center">
              <FaCheckCircle className="mr-2" />
              Notification sent successfully! You'll be redirected back shortly.
            </div>
          )}

          {/* Patient Information */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-600">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
              <FaUser className="mr-2 text-blue-500" />
              Patient Information
            </h2>
            <div className="bg-gray-50 dark:bg-gray-600 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{patient.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Patient ID: {patient.identifier}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <FaPhone className="mr-2 text-blue-500" />
                    <span className="text-gray-600 dark:text-gray-300">
                      {patientContacts.find(c => c.contactSystem === 'phone')?.contactValue || 'No phone number'}
                    </span>
                  </div>
                  <div className="flex items-center text-sm">
                    <FaEnvelope className="mr-2 text-blue-500" />
                    <span className="text-gray-600 dark:text-gray-300">
                      {patientContacts.find(c => c.contactSystem === 'email')?.contactValue || 'No email'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Prescription Info */}
          {prescriptionId && (
            <div className="p-6 border-b border-gray-200 dark:border-gray-600 bg-blue-50 dark:bg-blue-900/20">
              <div className="flex items-center">
                <FaInfoCircle className="mr-2 text-blue-500" />
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  <strong>Prescription Reference:</strong> #{prescriptionId}
                </p>
              </div>
            </div>
          )}

          {/* Notification Form */}
          <div className="p-6">
            <div className="space-y-6">
              {/* Notification Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notification Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setNotificationType('direct-message')}
                    className={`px-3 py-2 rounded-md text-sm font-medium border flex items-center justify-center transition-colors ${
                      notificationType === 'direct-message'
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                        : 'bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-500'
                    }`}
                  >
                    <FaCommentAlt className="mr-2" />
                    In-App
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotificationType('sms')}
                    className={`px-3 py-2 rounded-md text-sm font-medium border flex items-center justify-center transition-colors ${
                      notificationType === 'sms'
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                        : 'bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-500'
                    }`}
                  >
                    <FaPhone className="mr-2" />
                    SMS
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotificationType('email')}
                    className={`px-3 py-2 rounded-md text-sm font-medium border flex items-center justify-center transition-colors ${
                      notificationType === 'email'
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                        : 'bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-500'
                    }`}
                  >
                    <FaEnvelope className="mr-2" />
                    Email
                  </button>
                </div>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <div className="flex space-x-4">
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio h-4 w-4 text-blue-600 dark:text-blue-400"
                      checked={priority === 'normal'}
                      onChange={() => setPriority('normal')}
                    />
                    <span className="ml-2 text-gray-700 dark:text-gray-300">Normal</span>
                  </label>
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio h-4 w-4 text-red-600 dark:text-red-400"
                      checked={priority === 'high'}
                      onChange={() => setPriority('high')}
                    />
                    <span className="ml-2 text-gray-700 dark:text-gray-300 flex items-center">
                      <FaExclamationCircle className="mr-1 text-red-500" />
                      High Priority
                    </span>
                  </label>
                </div>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="patientMessage" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Message
                </label>
                <textarea
                  id="patientMessage"
                  rows={5}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-600 dark:text-white"
                  value={patientMessage}
                  onChange={(e) => setPatientMessage(e.target.value)}
                  maxLength={maxCharacters}
                />
                <div className={`text-xs mt-1 ${
                  characterCount > maxCharacters * 0.9 ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'
                }`}>
                  {characterCount}/{maxCharacters} characters
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {notificationType === 'sms'
                    ? `SMS will be sent to: ${patientContacts.find(c => c.contactSystem === 'phone')?.contactValue || 'No phone number available'}`
                    : notificationType === 'email'
                      ? `Email will be sent to: ${patientContacts.find(c => c.contactSystem === 'email')?.contactValue || 'No email available'}`
                      : 'In-app notification will be sent to the patient'}
                </p>
              </div>

              {/* Attachments (for email only) */}
              {notificationType === 'email' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Attachments
                  </label>
                  <div className="flex items-center">
                    <label className="cursor-pointer bg-gray-100 dark:bg-gray-600 hover:bg-gray-200 dark:hover:bg-gray-500 px-4 py-2 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center transition-colors">
                      <FaPaperclip className="mr-2" />
                      Add Files
                      <input 
                        type="file" 
                        className="hidden"
                        onChange={handleFileUpload}
                        multiple
                      />
                    </label>
                    <span className="ml-3 text-sm text-gray-500 dark:text-gray-400">
                      {attachments.length} file(s) attached
                    </span>
                  </div>
                  {attachments.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {attachments.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 dark:bg-gray-600 p-2 rounded">
                          <span className="text-sm text-gray-700 dark:text-gray-300 truncate max-w-xs">
                            {file.name}
                          </span>
                          <button 
                            onClick={() => removeAttachment(index)}
                            className="text-red-500 hover:text-red-700 dark:hover:text-red-400"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Preview */}
              <div className={`p-4 rounded-lg border ${
                priority === 'high' 
                  ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700' 
                  : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700'
              }`}>
                <h3 className={`text-sm font-medium mb-2 ${
                  priority === 'high' 
                    ? 'text-red-800 dark:text-red-300' 
                    : 'text-blue-800 dark:text-blue-300'
                }`}>
                  Preview
                </h3>
                <div className={`text-sm ${
                  priority === 'high' 
                    ? 'text-red-700 dark:text-red-300' 
                    : 'text-blue-700 dark:text-blue-300'
                }`}>
                  <p className="font-medium">
                    {prescriptionId ? `Prescription ${prescriptionId}` : 'Pharmacy Notification'}
                    {priority === 'high' && (
                      <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        priority === 'high' 
                          ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300' 
                          : 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                      }`}>
                        <FaExclamationCircle className="mr-1" /> High Priority
                      </span>
                    )}
                  </p>
                  <p className="mt-1">{patientMessage}</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-4">
                <button 
                  onClick={() => navigate(-1)} 
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-600 hover:bg-gray-50 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                  disabled={sendingNotification}
                >
                  Cancel
                </button>
                <button 
                  onClick={sendPatientNotification}
                  className={`px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white flex items-center focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors ${
                    priority === 'high' 
                      ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500' 
                      : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                  } ${sendingNotification ? 'opacity-75 cursor-not-allowed' : ''}`}
                  disabled={!patientMessage.trim() || sendingNotification || characterCount > maxCharacters}
                >
                  <FaBell className="mr-2" />
                  {sendingNotification ? 'Sending...' : `Send ${priority === 'high' ? 'Urgent ' : ''}Notification`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotifyPatient;