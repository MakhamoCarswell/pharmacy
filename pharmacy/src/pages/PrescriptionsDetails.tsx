import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaUser, FaIdBadge, FaPhone, FaCalendarAlt, FaEnvelope, 
         FaStethoscope, FaCalendarDay, FaExclamationTriangle, FaBarcode, 
         FaFileMedical, FaCheckCircle, 
         FaBell, FaSyncAlt, FaChevronLeft, FaPills, FaPlus } from 'react-icons/fa';
import { useApi } from '../../lib/useApi';
import { FaUserMd } from 'react-icons/fa';

interface ContactPoint {
  contactSystem: string;
  contactValue: string;
}

interface PatientContactPoint extends ContactPoint {
  patientContactPointId?: string;
  patientId: string;
}

interface PractitionerContactPoint extends ContactPoint {
  practitionerContactPointId?: string;
  practitionerId: string;
}

interface Patient {
  patientId: string;
  name: string;
  identifier: string;
  birthDate: string;
  gender: string;
  picURL?: string;
}

interface Practitioner {
  practitionerId: string;
  name: string;
  identifier: string;
  role: string;
  picURL?: string;
}

interface Medication {
  medicationId: string;
  ingredient: string;
  form: string;
  code: string;
}

interface Stock {
  stockId: string;
  medicationId: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
}

interface MedicationRequest {
  requestId: string;
  identifier: string;
  status: string;
  patientId: string;
  medicationId?: string;
  requesterId: string;
  dispenseRequestQuantity?: number;
  authoredOn?: string | Date;
  isActive: boolean;
  createdBy: string;
  createdDate?: string | Date;
  updatedDate?: string | Date;
  deletedBy?: string;
  deletedDate?: string | Date;
  updatedBy?: string;
  dosageInstruction?: string;
  intent?: string;
}

interface MedicationDispense {
  dispenseId: string;
  identifier: string;
  status: string;
  patientId: string;
  medicationId: string;
  performerId: string;
  quantity?: number;
  authorizingPrescriptionId: string;
  whenPrepared?: string | Date;
  isActive: boolean;
  createdBy: string;
  createdDate?: string | Date;
  updatedBy: string;
  updatedDate?: string | Date;
}

interface Notification {
  type: string;
  sendTo: {
    all: boolean;
    special: {
      [key: string]: string;
    };
  };
  viewedBy: Record<string, boolean>;
  origin: {
    originName: string;
    priority: string;
    timeStamp: string;
  };
  message: {
    senderUID: string;
    text: string;
    comment: boolean;
  };
  createdAt: string;
}

const PrescriptionDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [prescription, setPrescription] = useState<MedicationRequest | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [doctor, setDoctor] = useState<Practitioner | null>(null);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [patientContacts, setPatientContacts] = useState<PatientContactPoint[]>([]);
  const [doctorContacts, setDoctorContacts] = useState<PractitionerContactPoint[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [dispenses, setDispenses] = useState<MedicationDispense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [creatingDispenseId, setCreatingDispenseId] = useState<string | null>(null);
  const [updatingDispenseId, setUpdatingDispenseId] = useState<string | null>(null);
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}') as Practitioner;

  const formatDateForDB = (date: Date | string | null): string | null => {
    if (!date) return null;
    const d = date instanceof Date ? date : new Date(date);
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const sendNotification = async (notificationData: Omit<Notification, 'createdAt'>) => {
    try {
      const response = await fetch(`${useApi}/api/notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...notificationData,
          createdAt: new Date().toISOString()
        })
      });

      if (!response.ok) {
        console.error('Failed to send notification');
      }
    } catch (err) {
      console.error('Notification error:', err);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        const prescriptionResponse = await fetch(`${useApi}/api/med-req/${id}`);
        if (!prescriptionResponse.ok) throw new Error('Failed to fetch prescription');
        const prescriptionData: MedicationRequest = await prescriptionResponse.json();
        setPrescription(prescriptionData);

        let medicationIds: string[] = [];
        if (prescriptionData.dosageInstruction) {
          const parts = prescriptionData.dosageInstruction.split('|');
          medicationIds = parts.slice(1).map(id => id.trim());
        }

        const [
          patientResponse,
          doctorResponse,
          medicationsResponse,
          patientContactsResponse,
          doctorContactsResponse,
          stocksResponse,
          dispensesResponse
        ] = await Promise.all([
          fetch(`${useApi}/api/patient/${prescriptionData.patientId}`),
          fetch(`${useApi}/api/practitioner/${prescriptionData.requesterId}`),
          medicationIds.length > 0 
            ? Promise.all(medicationIds.map(id => 
                fetch(`${useApi}/api/medication/${id}`).then(res => res.json())
              ))
            : Promise.resolve([]),
          fetch(`${useApi}/api/pat-contact-point?patientId=${prescriptionData.patientId}`),
          fetch(`${useApi}/api/pract-contact-point?practitionerId=${prescriptionData.requesterId}`),
          medicationIds.length > 0 
            ? Promise.all(medicationIds.map(id => 
                fetch(`${useApi}/api/stock?medicationId=${id}`).then(res => res.json())
              )).then(results => results.flat())
            : Promise.resolve([]),
          fetch(`${useApi}/api/med-dis/prescription/${prescriptionData.requestId}`)
        ]);

        if (!patientResponse.ok) throw new Error('Failed to fetch patient');
        const patientData: Patient = await patientResponse.json();
        setPatient(patientData);

        if (!doctorResponse.ok) throw new Error('Failed to fetch doctor');
        const doctorData: Practitioner = await doctorResponse.json();
        setDoctor(doctorData);

        setMedications(medicationsResponse);
        setPatientContacts(await patientContactsResponse.json());
        setDoctorContacts(await doctorContactsResponse.json());
        setStocks(stocksResponse);
        setDispenses(await dispensesResponse.json());

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const handleMessageDoctor = () => {
    if (doctor) {
      navigate(`/dashboard/notify_doctor/${doctor.practitionerId}`, {
        state: { prescriptionId: prescription?.identifier }
      });
    }
  };

  const handleNotifyPatient = () => {
    if (patient) {
      navigate(`/dashboard/notify_patient/${patient.patientId}`, {
        state: { prescriptionId: prescription?.identifier }
      });
    }
  };

  const handleUpdateStatus = () => {
    setShowStatusDialog(true);
    setSelectedStatus(prescription?.status || '');
  };

  const closeDialogs = () => {
    setShowStatusDialog(false);
    setSelectedStatus('');
  };

  const updatePrescriptionStatus = async () => {
    if (!selectedStatus || !prescription || !patient || !doctor) return;
    
    try {
      setUpdatingStatus(true);
      
      const updatePayload = {
        requestId: prescription.requestId,
        identifier: prescription.identifier,
        status: selectedStatus,
        patientId: prescription.patientId,
        medicationId: prescription.medicationId,
        requesterId: prescription.requesterId,
        dispenseRequestQuantity: prescription.dispenseRequestQuantity,
        authoredOn: prescription.authoredOn ? formatDateForDB(prescription.authoredOn) : null,
        isActive: prescription.isActive,
        createdBy: prescription.createdBy,
        createdDate: prescription.createdDate ? formatDateForDB(prescription.createdDate) : null,
        updatedDate: formatDateForDB(new Date()),
        deletedBy: prescription.deletedBy,
        deletedDate: prescription.deletedDate ? formatDateForDB(prescription.deletedDate) : null,
        updatedBy: currentPractitioner.practitionerId,
        dosageInstruction: prescription.dosageInstruction,
        intent: prescription.intent
      };

      const response = await fetch(`${useApi}/api/med-req/${prescription.requestId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatePayload)
      });

      if (!response.ok) throw new Error(`Server responded with ${response.status}`);

      setPrescription({ 
        ...prescription, 
        status: selectedStatus,
        updatedBy: currentPractitioner.practitionerId,
        updatedDate: new Date()
      });

      await sendNotification({
        type: "systemAlert",
        sendTo: {
          all: false,
          special: {
            userUID1: patient.identifier,
            userUID2: doctor.identifier,
          }
        },
        viewedBy: {},
        origin: {
          originName: "Prescription Status Update",
          priority: "normal",
          timeStamp: new Date().toISOString()
        },
        message: {
          senderUID: currentPractitioner.practitionerId,
          text: `Prescription ${prescription.identifier} status changed to ${selectedStatus}`,
          comment: true
        }
      });

      closeDialogs();
      alert('Prescription status updated successfully! Notification sent.');
      
    } catch (err) {
      console.error('Update error:', err);
      alert(`Failed to update status: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const createDispense = async (medicationId: string) => {
    if (!prescription || !patient || !doctor) return;
    
    try {
      setCreatingDispenseId(medicationId);
      
      const now = new Date();
      const medication = medications.find(m => m.medicationId === medicationId);
      const medicationName = medication ? `${medication.ingredient} (${medication.form})` : 'Unknown Medication';

      const dispensePayload = {
        identifier: `dispense-${now.getTime()}`,
        status: 'preparation',
        patientId: prescription.patientId,
        medicationId: medicationId,
        performerId: currentPractitioner.practitionerId,
        quantity: prescription.dispenseRequestQuantity,
        authorizingPrescriptionId: prescription.requestId,
        whenPrepared: formatDateForDB(now),
        isActive: 1,
        createdBy: currentPractitioner.practitionerId,
        createdDate: formatDateForDB(now),
        updatedBy: currentPractitioner.practitionerId,
        updatedDate: formatDateForDB(now)
      };

      const response = await fetch(`${useApi}/api/med-dis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dispensePayload)
      });

      if (!response.ok) throw new Error(`Server responded with ${response.status}`);

      const newDispense: MedicationDispense = await response.json();
      setDispenses([...dispenses, newDispense]);

      await sendNotification({
        type: "systemAlert",
        sendTo: {
          all: false,
          special: {
            userUID1: patient.identifier,
            userUID2: doctor.identifier,
          }
        },
        viewedBy: {},
        origin: {
          originName: "New Dispense Created",
          priority: "normal",
          timeStamp: now.toISOString()
        },
        message: {
          senderUID: currentPractitioner.practitionerId,
          text: `Dispense created for ${medicationName} (Prescription: ${prescription.identifier})`,
          comment: true
        }
      });
      
      alert(`Dispense for ${medicationName} created successfully!`);
      
    } catch (err) {
      console.error('Create dispense error:', err);
      alert(`Failed to create dispense: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setCreatingDispenseId(null);
    }
  };

  const updateDispenseStatus = async (dispenseId: string, newStatus: string) => {
    try {
      setUpdatingDispenseId(dispenseId);
      const dispenseToUpdate = dispenses.find(d => d.dispenseId === dispenseId);
      if (!dispenseToUpdate || !prescription || !patient || !doctor) return;
      
      const now = new Date();
      const medication = medications.find(m => m.medicationId === dispenseToUpdate.medicationId);
      const medicationName = medication ? `${medication.ingredient} (${medication.form})` : 'Unknown Medication';

      const updatePayload = {
        ...dispenseToUpdate,
        status: newStatus,
        updatedBy: currentPractitioner.practitionerId,
        updatedDate: formatDateForDB(now)
      };

      const response = await fetch(`${useApi}/api/med-dis/${dispenseId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatePayload)
      });

      if (!response.ok) throw new Error(`Server responded with ${response.status}`);

      const updatedDispense = await response.json();
      setDispenses(dispenses.map(d => 
        d.dispenseId === dispenseId ? updatedDispense : d
      ));

      await sendNotification({
        type: "systemAlert",
        sendTo: {
          all: false,
          special: {
            userUID1: patient.identifier,
            userUID2: doctor.identifier,
          }
        },
        viewedBy: {},
        origin: {
          originName: "Dispense Status Update",
          priority: "normal",
          timeStamp: now.toISOString()
        },
        message: {
          senderUID: currentPractitioner.practitionerId,
          text: `Dispense for ${medicationName} updated to ${newStatus} (Prescription: ${prescription.identifier})`,
          comment: true
        }
      });

      if (newStatus === 'completed') {
        const allCompleted = dispenses.every(d => 
          d.dispenseId === dispenseId ? true : d.status === 'completed'
        );
        
        if (allCompleted && prescription?.status !== 'completed') {
          setSelectedStatus('completed');
          await updatePrescriptionStatus();
        }
      }

      alert(`Dispense status updated to ${newStatus} for ${medicationName}`);
      
    } catch (err) {
      console.error('Update dispense error:', err);
      alert(`Failed to update dispense: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setUpdatingDispenseId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'stopped': return 'bg-red-100 text-red-800';
      case 'preparation': return 'bg-yellow-100 text-yellow-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'entered-in-error': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateInput: string | Date | null) => {
    if (!dateInput) return 'Pending';
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
        </div>
      </div>
    );
  }

  if (!prescription || !patient || !doctor) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative" role="alert">
          <span className="block sm:inline">Prescription data not found</span>
        </div>
      </div>
    );
  }

  let instructions: string[] = ["No instructions provided"];
  let medicationIds: string[] = [];
  
  if (prescription.dosageInstruction) {
    const parts = prescription.dosageInstruction.split('|');
    if (parts[0].includes('&&')) {
      instructions = parts[0].split('&&').map(i => i.trim());
    } else {
      instructions = [parts[0].trim()];
    }
    medicationIds = parts.slice(1).map(id => id.trim());
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <button 
          onClick={() => navigate(-1)} 
          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors flex items-center"
        >
          <FaChevronLeft className="mr-1" />
          Back
        </button>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-2 gap-6 mb-8'>
        {/* Patient Details Card */}
        <div className="bg-gray-100 rounded-xl shadow-sm overflow-hidden border border-gray-100 hover:shadow-md transition-shadow">
          <div className='bg-blue-600 px-4 py-3'>
            <h1 className='text-white font-semibold flex items-center'>
              <FaUser className="mr-2" />
              Patient Details
            </h1>
          </div>
          <div className="p-4 space-y-3">
            <DetailItem icon="user" label="Name" value={patient.name} />
            <hr className="border-t border-gray-300" />
            <DetailItem icon="id-badge" label="ID" value={patient.identifier} />
            <hr className="border-t border-gray-300" />
            <DetailItem
              icon="phone"
              label="Contact"
              value={patientContacts.find(c => c.contactSystem === 'phone')?.contactValue || 'Not available'}
            />
            <hr className="border-t border-gray-300" />
            <DetailItem
              icon="calendar"
              label="Age"
              value={`${new Date().getFullYear() - new Date(patient.birthDate).getFullYear()} years (${patient.gender})`}
            />
            <hr className="border-t border-gray-300" />
            <DetailItem
              icon="envelope"
              label="Email"
              value={patientContacts.find(c => c.contactSystem === 'email')?.contactValue || 'Not available'}
            />
          </div>
        </div>

        {/* Doctor Details Card */}
        <div className="rounded-xl shadow-sm overflow-hidden bg-gray-100 border border-gray-100 hover:shadow-md transition-shadow">
          <div className='bg-blue-600 px-4 py-3'>
            <h1 className='text-white font-semibold flex items-center'>
              <FaUserMd className="mr-2" />
              Doctor Details
            </h1>
          </div>
          <div className="p-4">
            <div className="flex flex-col space-y-4 mb-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-4 flex-1">
                  {doctor.picURL ? (
                    <img 
                      src={doctor.picURL} 
                      alt={doctor.name}
                      className="h-16 w-16 rounded-full object-cover border-2 border-blue-200"
                    />
                  ) : (
                    <div className="flex-shrink-0 h-16 w-16 bg-green-100 rounded-full flex items-center justify-center border-2 border-blue-200">
                      <span className="text-green-600 font-medium text-xl">
                        {doctor.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 truncate">{doctor.name}</h3>
                    <p className="text-sm text-gray-500">{doctor.role}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <DetailItem
                icon="phone"
                label="Contact"
                value={
                  doctorContacts.find(c => c.contactSystem === 'phone')?.contactValue ||
                  'Not available'
                }
              />
              <hr className="border-t border-gray-300" />
              <DetailItem
                icon="envelope"
                label="Email"
                value={
                  doctorContacts.find(c => c.contactSystem === 'email')?.contactValue ||
                  'Not available'
                }
              />
            </div>
          </div>
        </div>

        {/* Prescription Details Card */}
        <div className="rounded-xl shadow-sm overflow-hidden bg-gray-100 border border-gray-100 hover:shadow-md transition-shadow">
          <div className='bg-blue-600 px-4 py-3'>
            <h1 className='text-white font-semibold flex items-center'>
              <FaFileMedical className="mr-2" />
              Prescription Details
            </h1>
          </div>
          <div className='p-4 space-y-3 '>
            <DetailItem 
              icon="exclamation-triangle" 
              label="Status" 
              value={prescription.status} 
              badgeColor={getStatusBadge(prescription.status)}
            />
            <DetailItem icon="barcode" label="Prescription ID" value={prescription.identifier} />
            <div className="flex items-start">
              <div className="flex-shrink-0 h-5 w-5 text-blue-500 mr-3 mt-0.5">
                <FaUserMd />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-500">Instructions</p>
                <div className="text-sm text-gray-900">
                  {instructions.map((instruction, index) => (
                    <p key={index}>{index + 1}. {instruction}</p>
                  ))}
                </div>
              </div>
            </div>
            <DetailItem 
              icon="calendar-day" 
              label="Created Date" 
              value={prescription.createdDate ? formatDate(prescription.createdDate) : 'Not available'} 
            />
          </div>
        </div>

        {/* Timeline Card */}
        <div className=" rounded-xl bg-gray-100 shadow-sm overflow-hidden border border-gray-100 hover:shadow-md transition-shadow">
          <div className='bg-blue-600 px-4 py-3'>
            <h1 className='text-white font-semibold flex items-center'>
              <FaCalendarAlt className="mr-2" />
              Prescription Timeline
            </h1>
          </div>
          <div className='p-4 '>
            <div className="relative pb-8">
              {/* Active */}
              <div className="relative pb-4">
                <div className="absolute top-4 left-2.5 -bottom-4 w-0.5 bg-gray-200" aria-hidden="true"></div>
                <div className="relative flex items-start group">
                  <div className={`h-5 w-5 rounded-full flex items-center justify-center ring-4 ring-white ${
                    ['active', 'completed', 'cancelled', 'stopped'].includes(prescription.status) 
                      ? 'bg-blue-500' 
                      : 'bg-gray-300'
                  }`}>
                    {['active', 'completed', 'cancelled', 'stopped'].includes(prescription.status) && (
                      <FaCheckCircle className="h-3 w-3 text-white" />
                    )}
                  </div>
                  <div className="ml-4">
                    <div className="flex items-center">
                      <p className="font-medium text-gray-900">Active</p>
                      <span className="ml-2 text-xs text-gray-500">
                        {prescription.authoredOn ? formatDate(prescription.authoredOn) : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">Prescription is active</p>
                  </div>
                </div>
              </div>

              {/* Dispense Status */}
              {dispenses.length > 0 && (
                <div className="relative pb-4">
                  <div className="absolute top-4 left-2.5 -bottom-4 w-0.5 bg-gray-200" aria-hidden="true"></div>
                  <div className="relative flex items-start group">
                    <div className={`h-5 w-5 rounded-full flex items-center justify-center ring-4 ring-white ${
                      dispenses.some(d => ['completed', 'in-progress'].includes(d.status))
                        ? 'bg-blue-500'
                        : 'bg-gray-300'
                    }`}>
                      {dispenses.some(d => ['completed', 'in-progress'].includes(d.status)) && (
                        <FaCheckCircle className="h-3 w-3 text-white" />
                      )}
                    </div>
                    <div className="ml-4">
                      <div className="flex items-center">
                        <p className="font-medium text-gray-900">Dispensing</p>
                        <span className="ml-2 text-xs text-gray-500">
                          {dispenses[0].createdDate ? formatDate(dispenses[0].createdDate) : 'Pending'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        {dispenses.some(d => d.status === 'completed')
                          ? 'Medications dispensed'
                          : 'Medications being prepared'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Final Status */}
              <div className="relative">
                <div className="relative flex items-start group">
                  <div className={`h-5 w-5 rounded-full flex items-center justify-center ring-4 ring-white ${
                    ['completed', 'cancelled', 'stopped'].includes(prescription.status)
                      ? prescription.status === 'completed'
                        ? 'bg-green-500'
                        : 'bg-red-500'
                      : 'bg-gray-300'
                  }`}>
                    {['completed', 'cancelled', 'stopped'].includes(prescription.status) && (
                      prescription.status === 'completed'
                        ? <FaCheckCircle className="h-3 w-3 text-white" />
                        : <FaExclamationTriangle className="h-3 w-3 text-white" />
                    )}
                  </div>
                  <div className="ml-4">
                    <div className="flex items-center">
                      <p className="font-medium text-gray-900 capitalize">
                        {prescription.status}
                      </p>
                      <span className="ml-2 text-xs text-gray-500">
                        {prescription.updatedDate ? formatDate(prescription.updatedDate) : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {prescription.status === 'completed' 
                        ? 'Prescription completed successfully'
                        : prescription.status === 'cancelled'
                          ? 'Prescription was cancelled'
                          : prescription.status === 'stopped'
                            ? 'Prescription was stopped'
                            : 'Waiting for completion'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Medication Details Table */}
      <main className="bg-gray-50 p-6 rounded-sm shadow-md mb-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">Medication Details</h2>
          <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
            Last updated: {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        
        <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medication</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch Info</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Status</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dispense Status</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {medicationIds.map((medicationId) => {
                  const medication = medications.find(m => m.medicationId === medicationId);
                  const stock = stocks.find(s => s.medicationId === medicationId);
                  const dispense = dispenses.find(d => d.medicationId === medicationId);
                  const medicationName = medication ? `${medication.ingredient} (${medication.form})` : 'Unknown Medication';
                  
                  return (
                    <tr key={medicationId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900 flex items-center">
                          <FaPills className="mr-2 text-blue-500" />
                          {medicationName}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {prescription.dispenseRequestQuantity || 0} units
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {stock ? (
                          <>
                            <div className="text-sm text-gray-900">Batch: {stock.batchNumber}</div>
                            <div className="text-sm text-gray-500">
                              Expires: {new Date(stock.expiryDate).toLocaleDateString()}
                            </div>
                          </>
                        ) : (
                          <div className="text-sm text-gray-500">No batch information</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          !stock ? 'bg-gray-100 text-gray-800' :
                          Number(stock.quantity) <= 0 ? 'bg-red-100 text-red-800' :
                          Number(stock.quantity) < (prescription.dispenseRequestQuantity || 0) ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {!stock ? 'Not Available' :
                           Number(stock.quantity) <= 0 ? 'Out of Stock' :
                           Number(stock.quantity) < (prescription.dispenseRequestQuantity || 0) ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {dispense ? (
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(dispense.status)}`}>
                            {dispense.status}
                          </span>
                        ) : (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                            Not dispensed
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {dispense ? (
                          <div className="flex space-x-2">
                            <select
                              value={dispense.status}
                              onChange={(e) => updateDispenseStatus(dispense.dispenseId, e.target.value)}
                              disabled={updatingDispenseId === dispense.dispenseId}
                              className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                              <option value="preparation">Preparation</option>
                              <option value="in-progress">In Progress</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                              <option value="entered-in-error">Entered in Error</option>
                            </select>
                            {updatingDispenseId === dispense.dispenseId && (
                              <svg className="animate-spin h-4 w-4 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            )}
                          </div>
                        ) : (
                          <button
                            onClick={() => createDispense(medicationId)}
                            disabled={creatingDispenseId === medicationId}
                            className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded flex items-center"
                          >
                            {creatingDispenseId === medicationId ? (
                              <>
                                <svg className="animate-spin -ml-1 mr-2 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Creating...
                              </>
                            ) : (
                              <>
                                <FaPlus className="mr-1" />
                                Create Dispense
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Action Buttons */}
      <div className="flex flex-wrap justify-end gap-4 mt-6">
        <button 
          onClick={handleMessageDoctor}
          className='px-6 py-2 bg-green-600 border border-green-800 text-sm text-white rounded-lg hover:bg-green-700 transition-colors flex items-center shadow-md hover:shadow-lg'
        >
          <FaUserMd className="mr-2" />
          Message Doctor
        </button>
        <button 
          onClick={handleNotifyPatient}
          className='px-6 py-2 bg-blue-500  text-white rounded-lg border-blue-800 text-sm hover:bg-blue-600 transition-colors flex items-center shadow-md hover:shadow-lg'
        >
          <FaBell className="mr-2" />
          Notify Patient
        </button>
        <button 
          onClick={handleUpdateStatus}
          className='px-6 py-2 bg-blue-700 text-white rounded-lg border-blue-900 text-sm hover:bg-blue-800 transition-colors flex items-center shadow-md hover:shadow-lg'
        >
          <FaSyncAlt className="mr-2" />
          Update Status
        </button>
      </div>
      
      {/* Update Status Dialog */}
      {showStatusDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md transform transition-all">
            <div className="flex justify-between items-center border-b border-gray-200 px-6 py-4">
              <h2 className="text-xl font-bold text-gray-800">Update Prescription Status</h2>
              <button 
                onClick={closeDialogs} 
                className="text-gray-400 hover:text-gray-500 rounded-full p-1 hover:bg-gray-100"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-4">
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-3">Current Status: 
                  <span className={`ml-2 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    getStatusBadge(prescription.status)
                  }`}>
                    {prescription.status}
                  </span>
                </p>
                
                <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                  Select New Status
                </label>
                <select
                  id="status"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="stopped">Stopped</option>
                </select>
                
                {selectedStatus === 'completed' && (
                  <div className="mt-4 bg-blue-50 p-3 rounded-md">
                    <p className="text-sm text-blue-700">
                      <strong>Note:</strong> Changing status to "Completed" will automatically send a notification to the patient and doctor.
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div className="bg-gray-50 px-6 py-4 rounded-b-xl flex justify-end space-x-3">
              <button 
                onClick={closeDialogs} 
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Cancel
              </button>
              <button 
                onClick={updatePrescriptionStatus}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                disabled={!selectedStatus || selectedStatus === prescription.status || updatingStatus}
              >
                {updatingStatus ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Updating...
                  </>
                ) : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

type DetailItemProps = {
  icon: 
    | "user"
    | "id-badge"
    | "phone"
    | "calendar"
    | "envelope"
    | "user-md"
    | "stethoscope"
    | "calendar-day"
    | "exclamation-triangle"
    | "barcode"
    | "file-medical";
  label: string;
  value: React.ReactNode;
  badgeColor?: string;
};

function DetailItem({ icon, label, value, badgeColor = "" }: DetailItemProps) {
  const icons = {
    user: FaUser,
    "id-badge": FaIdBadge,
    phone: FaPhone,
    calendar: FaCalendarAlt,
    envelope: FaEnvelope,
    "user-md": FaUserMd,
    stethoscope: FaStethoscope,
    "calendar-day": FaCalendarDay,
    "exclamation-triangle": FaExclamationTriangle,
    barcode: FaBarcode,
    "file-medical": FaFileMedical,
  };

  const IconComponent = icons[icon];

  return (
    <div className="flex items-start">
      <div className="flex-shrink-0 h-5 w-5 text-blue-500 mr-3 mt-0.5">
        <IconComponent />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        {badgeColor ? (
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeColor}`}>
            {value}
          </span>
        ) : (
          <p className="text-sm text-gray-900 truncate">{value}</p>
        )}
      </div>
    </div>
  );
}

export default PrescriptionDetails;