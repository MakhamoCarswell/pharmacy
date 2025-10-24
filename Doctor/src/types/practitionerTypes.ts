export interface Practitioner {
  practitionerId: string;
  identifier: string;
  active: boolean;
  name: string;
  firstName?: string;
  lastName?: string;
  prefix?: string;
  suffix?: string;
  gender?: 'male' | 'female' | 'other' | 'unknown';
  birthDate?: string;
  photo?: string;
  picURL?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  organizationId?: string;
  role?: string;
  specialty?: string;
  qualification?: string;
  communication?: {
    language: string;
    preferred: boolean;
  }[];
  meta?: {
    versionId: string;
    lastUpdated: string;
    source?: string;
  };
  extension?: {
    url: string;
    valueString?: string;
    valueBoolean?: boolean;
    valueInteger?: number;
    valueDecimal?: number;
  }[];
}

export interface PractitionerContactPoint {
  contactPointId: string;
  practitionerId: string;
  system: 'phone' | 'fax' | 'email' | 'pager' | 'url' | 'sms' | 'other';
  value: string;
  use: 'home' | 'work' | 'temp' | 'old' | 'mobile';
  rank?: number;
  period?: {
    start: string;
    end?: string;
  };
}

export interface PractitionerSearchParams {
  name?: string;
  identifier?: string;
  email?: string;
  phone?: string;
  role?: string;
  specialty?: string;
  organizationId?: string;
  active?: boolean;
  page?: number;
  limit?: number;
}

export interface PractitionerResponse {
  success: boolean;
  count: number;
  data: Practitioner[];
  total?: number;
  page?: number;
  limit?: number;
}

export interface PractitionerState {
  practitioners: Practitioner[];
  currentPractitioner: Practitioner | null;
  loading: boolean;
  error: string | null;
  searchParams: PractitionerSearchParams;
  total: number;
}