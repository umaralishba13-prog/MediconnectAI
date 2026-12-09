export type UserRole = 'patient' | 'doctor' | 'admin';

export type AvailabilityStatus = 'in-clinic' | 'delayed' | 'in-surgery' | 'on-leave';

export type AppointmentStatus =
  | 'confirmed'
  | 'checked-in'
  | 'in-consultation'
  | 'completed'
  | 'cancelled';

export type RecordCategory =
  | 'Prescription'
  | 'Lab Report'
  | 'Imaging / Scan'
  | 'Discharge Summary';

export interface UserAccount {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  city: string;
  password?: string;
  doctorId?: string;
  age?: number;
  bloodGroup?: string;
  allergies?: string;
  emergencyContact?: string;
  reminderSms?: boolean;
  reminderEmail?: boolean;
  createdAt: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  qualifications: string;
  pmdcNumber: string;
  hospital: string;
  clinicAddress: string;
  city: string;
  experienceYears: number;
  feePkr: number;
  rating: number;
  reviewCount: number;
  avgConsultationMins: number;
  availabilityStatus: AvailabilityStatus;
  delayMinutes: number;
  statusNote: string;
  languages: string[];
  slots: string[];
  photoUrl?: string;
  bio: string;
  verified: boolean;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  city: string;
  date: string; // YYYY-MM-DD
  slot: string; // e.g., "05:30 PM"
  tokenNumber: string; // e.g., "T-04"
  queueOrder: number;
  visitType: 'New Consultation' | 'Follow-up' | 'Report Review';
  reason: string;
  status: AppointmentStatus;
  feePkr: number;
  reminder24hSent: boolean;
  reminder2hSent: boolean;
  attendanceConfirmed: boolean;
  notes?: string;
  createdAt: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  patientName: string;
  title: string;
  category: RecordCategory;
  recordDate: string;
  doctorName: string;
  hospitalOrLab: string;
  summaryNotes: string;
  fileName?: string;
  fileType?: string;
  fileSizeKb?: number;
  fileDataUrl?: string;
  issuedByDoctorId?: string;
  createdAt: string;
}

export interface ReminderItem {
  id: string;
  patientId: string;
  appointmentId: string;
  title: string;
  message: string;
  scheduledFor: string;
  channel: 'SMS + In-App' | 'Email + In-App';
  status: 'upcoming' | 'acknowledged' | 'action-needed';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface PrepGuide {
  summary: string;
  questionsToAsk: string[];
  documentsToBring: string[];
  preparationTips: string[];
  safetyNote: string;
}

export type AppView =
  | 'home'
  | 'doctors'
  | 'queue'
  | 'assistant'
  | 'records'
  | 'dashboard'
  | 'auth';
