export interface Practitioner {
  practitionerId: string;
  picURL?: string;
  identifier: string;
  name: string;
  role: string;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy?: string | null;
  updatedDate?: string | null;
  deletedBy?: string | null;
  deletedDate?: string | null;
  permissions?: string[];
  lastLogin?: string;
}

export interface NavItem {
  path: string;
  icon: React.ReactNode;
  label: string;
  exact?: boolean;
  badge?: number;
  onClick?: () => void;
  active?: boolean;
}

export interface AppConfig {
  apiBaseUrl: string;
  sessionTimeout: number;
  idleWarningTime: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  timestamp: Date;
  read: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
}