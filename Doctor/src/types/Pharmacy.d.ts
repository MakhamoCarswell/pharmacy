export interface Practitioner {
  practitionerId: string;
  identifier: string;
  name: string;
  role: string;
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
  birthDate: string;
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
  quantity: "home" | "work" | "temp" | "old" | "mobile";
  batchNumber: string;
  expiryDate: Date;
  isActive: boolean;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
}

export type MedicationRequest = {
  [x: string]: unknown;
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
  whenPrepared: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate: Date;
  deletedBy?: string;
  deletedDate: Date;
  deletedDate: string | null;
  inProgressAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  enteredInError: string | null;
  quantity?: { value: number }
};
export interface Medication {
  name: ReactNode;
  amountValue: ReactNode;
  amountUnit: ReactNode;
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
}

export type Pharmacy = {
  pharmacyId: string;
  identifier: string;
  name: string;
  type: string;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy?: string | null;
  updatedDate?: string | null;
  deletedBy?: string | null;
  deletedDate?: string | null;
};

export interface PharmacyContactInfo {
  contactId: string;
  pharmacyId: string;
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
    role: string;
  };
  date: string;
  status: 'pending' | 'processing' | 'ready' | 'completed' | 'cancelled';
};

// notification types
export interface Practitioner {
  practitionerId: string;
  name: string;
  role: string;
  identifier: string;
  isActive: number;
}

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

export interface Message {
  senderUID: string;
  text: string;
  attachment?: string;
}

export interface Notification {
  [x: string]: string;
  notificationId: string;
  type: "message" | "groupChat" | "systemAlert" | "order" | "diary";
  sendTo: SendTo;
  viewedBy: ViewedBy;
  origin: Origin;
  message: Message;
  createdAt: string;
}
type Patient = {
  patientId: string;
  identifier: string;
  name: string;
  birthDate: string;
  gender: string;
};

type Practitioner = {
  practitionerId: string;
  identifier: string;
  name: string;
  role: string;
};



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

export interface Medication {
  medicationId: string;
  code: string;
  status: 'active' | 'inactive' | 'discontinued';
  manufacturer: string;
  form: 'tablet' | 'capsule' | 'injection' | 'cream' | 'syrup' | 'ointment' | 'patch' | 'suppository' | 'solution';
  ingredient: string;
  isActive: number;
  strength?: string;
  createdBy: string;
  createdDate: string;
  updatedBy: string | null;
  updatedDate: string | null;
  deletedBy: string | null;
  deletedDate: string | null;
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

export interface Notification {
  notificationId: string;
  type: string;
  sendTo: {
    all: boolean;
    special: {
      [key: string]: string;
    };
  };
  origin: {
    originName: string;
    priority: string;
    timeStamp: string;
  };
  message: {
    senderUID: string;
    text: string;
  };
  createdAt: string;
  order?: {
    orderPriority: string;
    cost: string;
    quantity: number;
    supplier: string;
    expectedDate: string;
    notes: string;
    status: string;
    wasNotified: boolean;
  };
  calendar?: {
    calendarPriority: string;
    updatedAt: string;
    topic: string;
    notes: string;
    setArlemDate: string;
    wasNotified: boolean;
  };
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
export type CombinedMedication = {
  status: string;
  form: ReactNode;
  batchNumber: ReactNode;
  medicationId: string;
  ingredient: string;
  code?: string;
  manufacturer?: string;
  stock?: number;
};
export interface Practitioner {
  practitionerId: string;
  picURL: string | null;
  identifier: string;
  name: string;
  role: string;
  isActive: number;
}

export interface Comment {
  sender: string;
  message: string;
  timestamp: string;
  react?: Record<string, string>;
  replyTo?: {
    sender: string;
    message: string;
  };
}

export type Comment = {
  sender: string;
  message: string;
  timestamp: string;
  react?: Record<string, string>;
  replyTo?: {
    sender: string;
    message: string;
  };
};

export interface Message {
  chat_uuid: string;
  sender: string;
  chat_uuid: string;
  senderUID: string;  
  text: string;       
  timestamp: string;
  message: string;
  timestamp: string;
  picsUrl?: Record<string, { url: string }>;
  react?: Record<string, string>;
  comments?: Record<string, Comment>;
};
export interface CombinedMedication extends Omit<Medication, 'status'> {
  stock: number;
  batchNumber: string;
  expiryDate: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'No Stock';
}
export type CombinedMedication = Medication & {
  stock: number;
  batchNumber: string;
  expiryDate: string;
  status: string;
};

export interface OrderDetails {
  quantity: number;
  supplier: string;
  priority: 'low' | 'high';
  notes: string;
  cost: string;
  expectedDate: string;
}

export interface Message {
  chat_uuid: string;
  timestamp: string;
  sender: string;
  message?: string;
  react?: Record<string, string>;
  comments?: Record<string, Comment>;
}

export interface Chat {
  correlationID: string;
  chatType: string;
  participants: {
    all: boolean;
    roles: Record<string, string>;
  };
  conversation: Record<string, Message>;
}
export type PrescriptionDisplay = {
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
    role: string;
    practitionerId?: string;
    picURL?: string;
    medicationId?: string;
    ingredient?: string;
  };
  date: string;
  status: 'pending' | 'processing' | 'ready' | 'completed' | 'cancelled';
};
export interface Practitioner {
  practitionerId: string;
  picURL: string | null;
  identifier: string;
  name: string;
  role: string;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy: string | null;
  updatedDate: string | null;
  deletedBy: string | null;
  deletedDate: string | null;
}

export interface Notification {
  notificationId: string;
  type: "message" | "systemAlert" | "direct-message";
  sendTo: {
    all: boolean;
    special: Record<string, string>;
  };
  origin: {
    originName: string;
    priority: 'low' | 'normal' | 'high' | 'critical';
    timeStamp?: string;
  };
  message: {
    senderUID: string;
    text: string;
    comment?: boolean;
  };
  viewedBy: Record<string, boolean>;
  createdAt: string;
  updatedAt: string;
}
export type GroupParticipant = {
  id: string;               // Participant's unique identifier (practitionerId)
  name: string;             // Participant's display name
  role: 'admin' | 'moderator' | 'normal';  // Participant's role in the group
  muted?: boolean;          // Whether participant is muted
  picURL?: string;          // Optional profile picture URL
  lastActive?: string;      // Optional last active timestamp
};

// You might also want these related types:

export type GroupParticipantRoles = 'admin' | 'moderator' | 'normal';

export type GroupParticipants = {
  all: boolean; // Whether all practitioners are included
  roles: Record<string, GroupParticipantRoles>; // Mapping of participant IDs to roles
};

export type GroupChat = {
  correlationID: string;    // e.g. "group_dev_team"
  chatType: 'group';
  group_name: string;
  group_rules?: string;     // Optional group rules
  ReadOnly: boolean;        // Whether group is read-only
  comments: boolean;        // Whether comments are enabled
  react: boolean;           // Whether reactions are enabled
  groupAvator?: string;     // Optional group avatar URL
  participants: GroupParticipants;
  isBlocked: Record<string, boolean>;  // Blocked participants
  isMuted: Record<string, boolean>;    // Muted participants
  conversation: Record<string, Message>; // Chat messages
  viewBy: Record<string, boolean>;     // Who has viewed messages
  createdAt?: string;       // Group creation timestamp
  updatedAt?: string;       // Last update timestamp
};
// types/Pharmacy.ts

// Base practitioner type (reuse from your existing types)
export type Practitioner = {
  practitionerId: string;
  identifier: string;
  name: string;
  role: string;
  picURL?: string;
  // Add any other practitioner fields you need
};

// Participant roles in a group
export type ParticipantRole = 'admin' | 'moderator' | 'normal';

// Group participant configuration
export type GroupParticipants = {
  all: boolean; // Whether all users are automatically added
  roles: Record<string, ParticipantRole>; // User ID -> role mapping
};

// Group chat message (extends your existing Message type)
export type GroupMessage = {
  chat_uuid: string;
  sender: string;
  senderUID: string;
  text: string;
  message: string;
  timestamp: string;
  senderDeleteAll?: boolean;
  senderPersonalDel?: boolean;
  senderPersonalEdit?: boolean;
  viewDelete?: Record<string, boolean>;
  viewReport?: Record<string, boolean>;
  picsUrl?: Record<string, {
    url: string;
    react?: Record<string, string>;
    comments?: Record<string, Comment>;
  }>;
  comments?: Record<string, Comment>;
  react?: Record<string, string>; // User ID -> reaction emoji
};

// Group chat comment
export type Comment = {
  sender: string;
  message: string;
  timestamp: string;
  react?: Record<string, string>; // User ID -> reaction emoji
  replyTo?: {
    sender: string;
    message: string;
  };
};

// Complete group chat type
export type GroupChat = {
  correlationID: string;
  chatType: 'group';
  group_name: string;
  group_rules: string;
  ReadOnly: boolean;
  comments: boolean;
  react: boolean;
  groupAvator?: string;
  participants: GroupParticipants;
  isBlocked: Record<string, boolean>; // User ID -> isBlocked
  isMuted: Record<string, boolean>; // User ID -> isMuted
  conversation: Record<string, GroupMessage>;
  viewBy: Record<string, boolean>; // Track who has viewed messages
};

// Type for creating a new group
export type CreateGroupRequest = {
  creatorUid: string;
  groupName: string;
  initialParticipants: {
    uid: string;
    roleId: ParticipantRole;
  }[];
};

// Type for adding participants to a group
export type AddParticipantRequest = {
  uid: string;
  roleId: ParticipantRole;
};

// Type for updating participant role
export type UpdateParticipantRoleRequest = {
  roleId: ParticipantRole;
};

// Type for muting a participant
export type MuteParticipantRequest = {
  muted: boolean;
};

export interface PharmacyInfoProps {
  requestId: string;
  stockId: string;
  pharmacy?: Pharmacy; // Optional if you need pharmacy data
}