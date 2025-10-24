export interface Practitioner {
  practitionerId: string;
  identifier: string;
  name: string;
  role: string;
  isActive: boolean;
  picURL?: string;
  createdBy: string;
  createdDate: Date;
  updatedBy?: string;
  updatedDate?: Date;
  deletedBy?: string;
  deletedDate?: Date;
}
export interface PractitionerContactInfo {
  contactId: string;
  practitionerId: string;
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
  status: string;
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
  requestId: string;
  patientId: string;
  identifier: string;
  requesterId: string;
  authoredOn: string;
  dosageInstruction: string;
  dispenseRequestQuantity: number;
  status: string;
  pharmacyId: string;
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
};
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
  contactSystem: "phone" | "email" | "other";
  contactValue: string;
  contactUse: "work" | "billing" | "admin";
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
  entityData: any;
  createdBy: string;
};

export type LoginData = {
  username: string;
  password: string;
};

export type ResetData = {
  token: string;
  newPassword: string;
};

export type ChangePasswordData = {
  newPassword: string;
  authId: string;
  currentPassword: string;
  updatedBy: string;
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