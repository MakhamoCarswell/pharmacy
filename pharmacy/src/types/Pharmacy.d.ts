export interface Practitioner {
  practitionerId: string;
  identifier: string;
  name: string;
  role: string;
  picURL?: string | null;
  isActive: boolean;
  createdBy: string;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdDate?: Date | null;
  updatedDate?: Date | null;
  deletedDate?: Date | null;
}
export interface PractitionerContactInfo {
  contactId: string;
  practitionerId: string;
  contactSystem: "phone" | "email" | "other" | "url";
  contactValue: string;
  contactUse: "home" | "work" | "temp" | "old" | "mobile";
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
}

export interface Patient {
  patientId: string;
  identifier: string;
  name: string;
  birthDate: Date;
  gender: string;
  isActive: boolean;
  createdBy: string;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdDate?: Date | null;
  updatedDate?: Date | null;
  deletedDate?: Date | null;
}

export interface PatientContactInfo {
  contactId: string;
  patientId: string;
  contactSystem: "phone" | "email" | "other";
  contactValue: string;
  contactUse: "home" | "work" | "temp" | "old" | "mobile";
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
}

export interface Stock {
  stockId: string;
  pharmacyId: string;
  medicationId: "phone" | "email" | "other";
  status: "available" | "unavailable" | "pending";
  //quantity: "home" | "work" | "temp" | "old" | "mobile";
  batchNumber: string;
  expiryDate: Date;
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
  quantity: number; 
}

export type MedicationRequest = {
  medicationId: unknown;
  dispenseRequest: unknown;
  requestId: string;
  patientId: string;
  identifier: string;
  requesterId: string;
  authoredOn: string;
  dosageInstruction: string;
  dispenseRequestQuantity: number;
  status: string;
  intent: string;
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
};

export type MedicationDispense = {
  expiryDate: boolean;
  dispenseId: string;
  identifier: string;
  status: string;
  patientId: string;
  medicationId: string;
  performerId: string;
  quantity: number;
  authorizingPrescriptionId: string;
  whenPrepared: Date;
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate: Date;
  deletedBy?: string;
  deletedDate: Date;
  dispenseRequest?: DispenseRequest;
  inProgressAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  enteredInError: string | null;
};
export interface DispenseRequest {
  quantity?: {
    value?: number;
    unit?: string;
  };
  // other properties if they exist
}
export interface Medication {
  medicationId: string;
  code: string;
  status: "active" | "inactive" | "entered-in-error";
  manufacturer?: string;
  form:
    | "tablet"
    | "capsule"
    | "injection"
    | "cream"
    | "syrup"
    | "ointment"
    | "patch"
    | "suppository"
    | "solution"
    | null;
  ingredient?: string;
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string | null;
  updatedDate?: Date | null;
  deletedBy?: string | null;
  deletedDate?: Date | null;
  name?: string | null;
}

export type Pharmacy = {
  pharmacyId: string;
  identifier: string;
  name: string;
  type: string;
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate: Date;
  deletedBy?: string;
  deletedDate: Date;
};

export interface PharmacyContactInfo {
  contactId: string;
  pharmacyId: string;

  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
}

export interface PharmacyLocation {
  locationId: string;
  pharmacyId: string;
  address: string;
  longitude: number;
  latitude: number;
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
}
export interface Admin {
  adminId: string;
  name: string;
  role: "superadmin" | "pharmacymanager";
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string | null;
  updatedDate?: Date | null;
  deletedBy?: string | null;
  deletedDate?: Date | null;
}
export interface Auth {
  authId: string;
  username: string;
  passwordHash: string;
  entityType: string;
  entityId: string;
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string | null;
  updatedDate?: Date | null;
  deletedBy?: string | null;
  deletedDate?: Date | null;
}

export type RegisterData = {
  username: string;
  password: string;
  entityType: "patient" | "practitioner" | "admin";
  entityData: unknown;
  createdBy: string;
};

export interface AuditTrail {
  auditId: string;
  entityType: string;
  entityId: string;
  action: "create" | "update" | "delete" | "read";
  performedBy: string;
  performedAt: Date;
  description: string;
  medium: "app" | "api" | "web" | "mobile" | "other";
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
} 
//==============Added for Pharmacy Module==================
export interface Prescription {
  id: string;
  patientName: string;
  patientDob: string;
  patientGender: string | undefined;
  medication: string;
  quantity: number;
  dateFilled: string;
  status: string;
  dispenseId: string;
};

export interface PrescriptionDisplay {
  id: string;
  displayId: string;
  patient: {
    name: string;
    dob: string;
    gender: string;
  };
  doctor: {
    name: string;
    medications: string;
    ingredient: string;
      picURL?: string | null;
    role: string;
    practitionerId: string;
    medicationId: string;
  };
  date: string;
  status: 'pending' | 'processing' | 'ready' | 'completed' | 'cancelled';
};

// notification types
export interface SpecialRecipients {
  [uid: string]: string;
}

export interface SendTo {
  all: boolean;
  special?: SpecialRecipients;
}

export interface ViewedBy {
  [uid: string]: string;
}

export interface Origin {
  originName: string;
  priority: "low" | "normal" | "high" | "critical";
  timeStamp: string;
}



export interface Calendar {
  calendarPriority: "normal" | "medium" | "high";
  updatedAt: string;
  topic: string;
  notes: string;
  setArlemDate: string;
  wasNotified: boolean;
}

export interface Notification {
  notificationId: string;
  type: "message" | "groupChat" | "systemAlert" | "order" | "diary";
  sendTo: SendTo;
  viewedBy: ViewedBy;
  origin: Origin;
  message: Message;
  createdAt: string;
  order?: OrderDetails;
  calendar?: Calendar;
}

type PatientContactPoint = {
  contactId: string;
  patientId: string;
  contactSystem: string;
  contactValue: string;
  contactUse: string;
};

type PractitionerContactPoint = {
  contactId: string;
  practitionerId: string;
  contactSystem: string;
  contactValue: string;
  contactUse: string;
};

export interface StockItem {
  stockId: string;
  pharmacyId: string;
  medicationId: string;
  status: 'available' | 'unavailable' | 'expired' | 'discarded';
  quantity: number;
  batchNumber: string;
  expiryDate: string;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy: string | null;
  updatedDate: string | null;
  deletedBy: string | null;
  deletedDate: string | null;
  medication?: Medication;
}


export interface StockFilterOptions {
  searchTerm: string;
  status: 'all' | 'available' | 'unavailable' | 'expired' | 'discarded';
  form: 'all' | Medication['form'];
  expiringWithin: number | 'all';
  quantityThreshold: number | 'all';
}

export interface DashboardContext {
  practitioner: {
    practitionerId: string;
    identifier: string;
    name: string;
    role: string;
  };
}

export interface OrderItem {
  medicationId: string;
  quantity: number;
  supplier: string;
  priority: 'low' | 'high';
  notes: string;
}

export interface Comment {
  sender: string;
  message: string;
  timestamp?: string;
  react?: Record<string, string>;
   replyTo?: {
    sender: string;
    message: string;
  };
}
export type ParticipantRole = 'admin' | 'normal';

export interface GroupChat {
  correlationID: string;
  group_name: string;
  participants: {
    roles: Record<string, ParticipantRole>;
  };
  conversation: Record<string, Message>;
}
export type CombinedMedication = Omit<Medication, "status"> & {
  stock: number;
  batchNumber: string;
  expiryDate: string;
  status: "In Stock" | "Low Stock" | "Out of Stock" | "No Stock";
};

export interface OrderDetails {
  quantity: number;
  supplier: string;
  notes: string;
  cost: string;
  expectedDate: string;
  orderPriority: "low" | "medium" | "high";
  status: 'completed' | 'pending' | 'in-progress' | 'cancelled';
}


export interface Chat {
  correlationID: string;
  chatType: string;
  participants: {
    all: boolean;
    roles: Record<string, ParticipantRole>;
  };
  conversation: Record<string, Message>;
}




export interface Message {
  chat_uuid: string;
  sender: string;
  senderUID: string;
  text: string;
  message: string;
  timestamp: string;
  react?: Record<string, string>;
  comments?: Record<string, Comment>;
  picsUrl?: Record<string, { url: string }>;
};
