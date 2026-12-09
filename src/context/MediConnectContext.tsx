import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  SEED_APPOINTMENTS,
  SEED_DOCTORS,
  SEED_RECORDS,
  SEED_REMINDERS,
  SEED_USERS,
  getTodayIso,
} from '../data/seedData';
import {
  Appointment,
  AppointmentStatus,
  AvailabilityStatus,
  Doctor,
  MedicalRecord,
  RecordCategory,
  ReminderItem,
  ToastMessage,
  UserAccount,
  UserRole,
} from '../types';

const STORAGE_KEY = 'mediconnect_demo_state_v1';

interface PersistedState {
  users: UserAccount[];
  doctors: Doctor[];
  appointments: Appointment[];
  records: MedicalRecord[];
  reminders: ReminderItem[];
  currentUserId: string | null;
}

interface RegisterPatientInput {
  name: string;
  email: string;
  phone: string;
  city: string;
  age: number;
  bloodGroup: string;
  allergies: string;
  password: string;
}

interface BookAppointmentInput {
  doctorId: string;
  date: string;
  slot: string;
  visitType: 'New Consultation' | 'Follow-up' | 'Report Review';
  reason: string;
  patientName?: string;
  patientPhone?: string;
}

interface UploadRecordInput {
  patientId?: string;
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
}

interface AddDoctorInput {
  name: string;
  specialty: string;
  qualifications: string;
  pmdcNumber: string;
  hospital: string;
  clinicAddress: string;
  city: string;
  experienceYears: number;
  feePkr: number;
  avgConsultationMins: number;
  bio: string;
  slots: string[];
}

interface MediConnectContextValue {
  users: UserAccount[];
  doctors: Doctor[];
  appointments: Appointment[];
  records: MedicalRecord[];
  reminders: ReminderItem[];
  currentUser: UserAccount | null;
  toasts: ToastMessage[];
  geminiConfigured: boolean | null;
  dismissToast: (id: string) => void;
  showToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  loginWithCredentials: (email: string, password: string) => boolean;
  registerPatient: (input: RegisterPatientInput) => boolean;
  switchDemoRole: (role: UserRole) => void;
  logout: () => void;
  updatePatientPreferences: (updates: Partial<Pick<UserAccount, 'reminderSms' | 'reminderEmail' | 'allergies' | 'emergencyContact' | 'city' | 'phone'>>) => void;
  bookAppointment: (input: BookAppointmentInput) => Appointment | null;
  rescheduleAppointment: (appointmentId: string, newDate: string, newSlot: string) => boolean;
  cancelAppointment: (appointmentId: string, reason?: string) => void;
  updateAppointmentStatus: (appointmentId: string, status: AppointmentStatus, notes?: string) => void;
  confirmReminderAttendance: (reminderId: string, appointmentId: string) => void;
  updateDoctorAvailability: (
    doctorId: string,
    status: AvailabilityStatus,
    delayMinutes: number,
    statusNote: string
  ) => void;
  toggleDoctorVerified: (doctorId: string) => void;
  updateDoctorFee: (doctorId: string, feePkr: number) => void;
  updateDoctorSlots: (doctorId: string, slots: string[]) => void;
  addDoctor: (input: AddDoctorInput) => Doctor | null;
  callNextPatientInQueue: (doctorId: string, date: string) => void;
  uploadMedicalRecord: (input: UploadRecordInput) => MedicalRecord | null;
  deleteMedicalRecord: (recordId: string) => void;
  getEstimatedWaitMinutes: (doctorId: string, date: string, targetQueueOrder?: number) => number;
  getBookedSlotsForDoctorDate: (doctorId: string, date: string, excludeAppointmentId?: string) => string[];
  resetDemoData: () => void;
}

const MediConnectContext = createContext<MediConnectContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.doctors) && Array.isArray(parsed.appointments)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    users: SEED_USERS,
    doctors: SEED_DOCTORS,
    appointments: SEED_APPOINTMENTS,
    records: SEED_RECORDS,
    reminders: SEED_REMINDERS,
    currentUserId: 'pat-zainab-raza',
  };
}

export function MediConnectProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota safeguard if huge file uploaded
    }
  }, [state]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => setGeminiConfigured(false));
  }, []);

  const showToast = (type: ToastMessage['type'], title: string, description?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  const loginWithCredentials = (email: string, password: string): boolean => {
    const normalized = email.trim().toLowerCase();
    const matched = state.users.find(
      (u) => u.email.toLowerCase() === normalized && (u.password ?? 'password123') === password
    );
    if (!matched) {
      showToast('error', 'Sign-in failed', 'No demo account matched that email and password.');
      return false;
    }
    setState((prev) => ({ ...prev, currentUserId: matched.id }));
    showToast('success', `Signed in as ${matched.name}`, `Active role: ${matched.role.toUpperCase()}`);
    return true;
  };

  const registerPatient = (input: RegisterPatientInput): boolean => {
    const emailNorm = input.email.trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === emailNorm)) {
      showToast('error', 'Email already registered', 'Use an existing sign-in or choose another email address.');
      return false;
    }
    const newUser: UserAccount = {
      id: `pat-${Date.now()}`,
      role: 'patient',
      name: input.name.trim(),
      email: emailNorm,
      phone: input.phone.trim(),
      city: input.city,
      age: input.age,
      bloodGroup: input.bloodGroup,
      allergies: input.allergies.trim() || 'None reported',
      password: input.password,
      reminderSms: true,
      reminderEmail: true,
      createdAt: getTodayIso(),
    };
    setState((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
      currentUserId: newUser.id,
    }));
    showToast('success', 'Patient account created', `Welcome to MediConnect AI, ${newUser.name}.`);
    return true;
  };

  const switchDemoRole = (role: UserRole) => {
    const target =
      role === 'patient'
        ? state.users.find((u) => u.id === 'pat-zainab-raza') || state.users.find((u) => u.role === 'patient')
        : state.users.find((u) => u.role === role);
    if (!target) return;
    setState((prev) => ({ ...prev, currentUserId: target.id }));
    showToast('info', `Switched to ${target.name}`, `Viewing ${role} portal in Demo Mode.`);
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentUserId: null }));
    showToast('info', 'Signed out', 'You can sign back in or pick a demo role anytime.');
  };

  const updatePatientPreferences = (
    updates: Partial<Pick<UserAccount, 'reminderSms' | 'reminderEmail' | 'allergies' | 'emergencyContact' | 'city' | 'phone'>>
  ) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u)),
    }));
    showToast('success', 'Patient preferences saved', 'Your reminder and profile settings are updated.');
  };

  const getBookedSlotsForDoctorDate = (
    doctorId: string,
    date: string,
    excludeAppointmentId?: string
  ): string[] => {
    return state.appointments
      .filter(
        (apt) =>
          apt.doctorId === doctorId &&
          apt.date === date &&
          apt.status !== 'cancelled' &&
          apt.id !== excludeAppointmentId
      )
      .map((apt) => apt.slot);
  };

  const getEstimatedWaitMinutes = (
    doctorId: string,
    date: string,
    targetQueueOrder?: number
  ): number => {
    const doctor = state.doctors.find((d) => d.id === doctorId);
    if (!doctor) return 0;

    const activeQueue = state.appointments
      .filter(
        (a) =>
          a.doctorId === doctorId &&
          a.date === date &&
          (a.status === 'confirmed' || a.status === 'checked-in' || a.status === 'in-consultation')
      )
      .sort((a, b) => a.queueOrder - b.queueOrder);

    const aheadCount = targetQueueOrder
      ? activeQueue.filter((a) => a.queueOrder < targetQueueOrder).length
      : activeQueue.length;

    const baseWait = aheadCount * doctor.avgConsultationMins;
    const activeConsultCredit = activeQueue.some((a) => a.status === 'in-consultation') ? Math.floor(doctor.avgConsultationMins / 2) : 0;
    return Math.max(0, baseWait - activeConsultCredit + doctor.delayMinutes);
  };

  const bookAppointment = (input: BookAppointmentInput): Appointment | null => {
    const doctor = state.doctors.find((d) => d.id === input.doctorId);
    if (!doctor) {
      showToast('error', 'Doctor not found', 'Please select a valid specialist.');
      return null;
    }

    const bookedSlots = getBookedSlotsForDoctorDate(input.doctorId, input.date);
    if (bookedSlots.includes(input.slot)) {
      showToast('error', 'Slot no longer available', `${input.slot} was just booked. Please pick another slot.`);
      return null;
    }

    const patient = currentUser && currentUser.role === 'patient'
      ? currentUser
      : state.users.find((u) => u.id === 'pat-zainab-raza')!;

    const sameDayAppointments = state.appointments.filter(
      (a) => a.doctorId === input.doctorId && a.date === input.date
    );
    const nextOrder = sameDayAppointments.reduce((max, a) => Math.max(max, a.queueOrder), 0) + 1;
    const tokenNumber = `T-${String(nextOrder).padStart(2, '0')}`;

    const newAppointment: Appointment = {
      id: `apt-${Date.now()}`,
      patientId: patient.id,
      patientName: input.patientName?.trim() || patient.name,
      patientPhone: input.patientPhone?.trim() || patient.phone,
      doctorId: doctor.id,
      doctorName: doctor.name,
      specialty: doctor.specialty,
      hospital: doctor.hospital,
      city: doctor.city,
      date: input.date,
      slot: input.slot,
      tokenNumber,
      queueOrder: nextOrder,
      visitType: input.visitType,
      reason: input.reason.trim(),
      status: 'confirmed',
      feePkr: doctor.feePkr,
      reminder24hSent: true,
      reminder2hSent: input.date === getTodayIso(),
      attendanceConfirmed: false,
      createdAt: getTodayIso(),
    };

    const newReminder: ReminderItem = {
      id: `rem-${Date.now()}`,
      patientId: newAppointment.patientId,
      appointmentId: newAppointment.id,
      title: `Automated Reminder · ${tokenNumber} (${doctor.name})`,
      message: `Scheduled for ${input.date} at ${input.slot} (${doctor.hospital}). Bring prior prescriptions or lab reports.`,
      scheduledFor: `${input.date} · ${input.slot}`,
      channel: 'SMS + In-App',
      status: 'upcoming',
    };

    setState((prev) => ({
      ...prev,
      appointments: [newAppointment, ...prev.appointments],
      reminders: [newReminder, ...prev.reminders],
    }));

    showToast(
      'success',
      `Appointment confirmed · Token ${tokenNumber}`,
      `${doctor.name} on ${input.date} at ${input.slot}. Reminder scheduled.`
    );
    return newAppointment;
  };

  const rescheduleAppointment = (appointmentId: string, newDate: string, newSlot: string): boolean => {
    const existing = state.appointments.find((a) => a.id === appointmentId);
    if (!existing) return false;

    const booked = getBookedSlotsForDoctorDate(existing.doctorId, newDate, appointmentId);
    if (booked.includes(newSlot)) {
      showToast('error', 'Slot unavailable', `${newSlot} on ${newDate} is already taken.`);
      return false;
    }

    const sameDayAppointments = state.appointments.filter(
      (a) => a.doctorId === existing.doctorId && a.date === newDate && a.id !== appointmentId
    );
    const nextOrder =
      existing.date === newDate
        ? existing.queueOrder
        : sameDayAppointments.reduce((max, a) => Math.max(max, a.queueOrder), 0) + 1;
    const tokenNumber = `T-${String(nextOrder).padStart(2, '0')}`;

    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              date: newDate,
              slot: newSlot,
              queueOrder: nextOrder,
              tokenNumber,
              status: 'confirmed',
              attendanceConfirmed: false,
            }
          : a
      ),
      reminders: prev.reminders.map((r) =>
        r.appointmentId === appointmentId
          ? {
              ...r,
              title: `Rescheduled Reminder · ${tokenNumber}`,
              message: `Updated slot with ${existing.doctorName} on ${newDate} at ${newSlot}.`,
              scheduledFor: `${newDate} · ${newSlot}`,
              status: 'upcoming',
            }
          : r
      ),
    }));

    showToast('success', 'Appointment rescheduled', `New slot: ${newDate} at ${newSlot} (${tokenNumber}).`);
    return true;
  };

  const cancelAppointment = (appointmentId: string, reason?: string) => {
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId
          ? { ...a, status: 'cancelled', notes: reason ? `Cancelled: ${reason}` : a.notes }
          : a
      ),
      reminders: prev.reminders.filter((r) => r.appointmentId !== appointmentId),
    }));
    showToast('info', 'Appointment cancelled', 'The time slot has been released back to the clinic schedule.');
  };

  const updateAppointmentStatus = (
    appointmentId: string,
    status: AppointmentStatus,
    notes?: string
  ) => {
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId ? { ...a, status, notes: notes !== undefined ? notes : a.notes } : a
      ),
    }));
    showToast('success', 'Queue status updated', `Appointment marked as ${status.replace('-', ' ')}.`);
  };

  const confirmReminderAttendance = (reminderId: string, appointmentId: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === reminderId ? { ...r, status: 'acknowledged' } : r
      ),
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId ? { ...a, attendanceConfirmed: true } : a
      ),
    }));
    showToast('success', 'Attendance confirmed', 'Your clinic token is locked in the active queue.');
  };

  const updateDoctorAvailability = (
    doctorId: string,
    status: AvailabilityStatus,
    delayMinutes: number,
    statusNote: string
  ) => {
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d) =>
        d.id === doctorId ? { ...d, availabilityStatus: status, delayMinutes, statusNote } : d
      ),
    }));
    showToast('success', 'Doctor availability updated', statusNote);
  };

  const toggleDoctorVerified = (doctorId: string) => {
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d) => (d.id === doctorId ? { ...d, verified: !d.verified } : d)),
    }));
    showToast('info', 'Doctor verification toggled', 'PMDC verification badge updated.');
  };

  const updateDoctorFee = (doctorId: string, feePkr: number) => {
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d) => (d.id === doctorId ? { ...d, feePkr } : d)),
    }));
    showToast('success', 'Consultation fee updated', `Fee set to PKR ${feePkr.toLocaleString()}.`);
  };

  const updateDoctorSlots = (doctorId: string, slots: string[]) => {
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d) => (d.id === doctorId ? { ...d, slots } : d)),
    }));
    showToast('success', 'Schedule slots updated', `${slots.length} appointment slots active.`);
  };

  const addDoctor = (input: AddDoctorInput): Doctor | null => {
    const newDoctor: Doctor = {
      id: `doc-${Date.now()}`,
      name: input.name.trim(),
      specialty: input.specialty,
      qualifications: input.qualifications.trim(),
      pmdcNumber: input.pmdcNumber.trim(),
      hospital: input.hospital.trim(),
      clinicAddress: input.clinicAddress.trim(),
      city: input.city,
      experienceYears: input.experienceYears,
      feePkr: input.feePkr,
      rating: 4.8,
      reviewCount: 1,
      avgConsultationMins: input.avgConsultationMins,
      availabilityStatus: 'in-clinic',
      delayMinutes: 0,
      statusNote: 'In clinic · Accepting appointments',
      languages: ['English', 'Urdu'],
      slots: input.slots,
      bio: input.bio.trim(),
      verified: true,
    };
    setState((prev) => ({
      ...prev,
      doctors: [newDoctor, ...prev.doctors],
    }));
    showToast('success', 'Specialist added', `${newDoctor.name} is now live in the directory.`);
    return newDoctor;
  };

  const callNextPatientInQueue = (doctorId: string, date: string) => {
    const dayQueue = state.appointments
      .filter((a) => a.doctorId === doctorId && a.date === date && a.status !== 'cancelled')
      .sort((a, b) => a.queueOrder - b.queueOrder);

    const currentInConsult = dayQueue.find((a) => a.status === 'in-consultation');
    const nextWaiting =
      dayQueue.find((a) => a.status === 'checked-in') ||
      dayQueue.find((a) => a.status === 'confirmed');

    if (!currentInConsult && !nextWaiting) {
      showToast('info', 'Queue complete', 'No waiting patients remain in today’s queue.');
      return;
    }

    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => {
        if (currentInConsult && a.id === currentInConsult.id) {
          return { ...a, status: 'completed' };
        }
        if (nextWaiting && a.id === nextWaiting.id) {
          return { ...a, status: 'in-consultation' };
        }
        return a;
      }),
    }));

    if (nextWaiting) {
      showToast(
        'success',
        `Now serving ${nextWaiting.tokenNumber}`,
        `${nextWaiting.patientName} called into consultation room.`
      );
    } else if (currentInConsult) {
      showToast(
        'success',
        `Completed ${currentInConsult.tokenNumber}`,
        'Consultation marked completed. Queue is currently clear.'
      );
    }
  };

  const uploadMedicalRecord = (input: UploadRecordInput): MedicalRecord | null => {
    const targetPatientId =
      input.patientId ||
      (currentUser?.role === 'patient' ? currentUser.id : 'pat-zainab-raza');
    const targetPatient = state.users.find((u) => u.id === targetPatientId);

    const newRecord: MedicalRecord = {
      id: `rec-${Date.now()}`,
      patientId: targetPatientId,
      patientName: targetPatient?.name || 'Patient',
      title: input.title.trim(),
      category: input.category,
      recordDate: input.recordDate,
      doctorName: input.doctorName.trim(),
      hospitalOrLab: input.hospitalOrLab.trim(),
      summaryNotes: input.summaryNotes.trim(),
      fileName: input.fileName,
      fileType: input.fileType,
      fileSizeKb: input.fileSizeKb,
      fileDataUrl: input.fileDataUrl,
      issuedByDoctorId: currentUser?.role === 'doctor' ? currentUser.doctorId : undefined,
      createdAt: getTodayIso(),
    };

    setState((prev) => ({
      ...prev,
      records: [newRecord, ...prev.records],
    }));
    showToast('success', 'Medical record saved', `"${newRecord.title}" added to the secure patient vault.`);
    return newRecord;
  };

  const deleteMedicalRecord = (recordId: string) => {
    setState((prev) => ({
      ...prev,
      records: prev.records.filter((r) => r.id !== recordId),
    }));
    showToast('info', 'Record removed', 'The selected record was removed from the vault.');
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
      users: SEED_USERS,
      doctors: SEED_DOCTORS,
      appointments: SEED_APPOINTMENTS,
      records: SEED_RECORDS,
      reminders: SEED_REMINDERS,
      currentUserId: 'pat-zainab-raza',
    };
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    showToast('info', 'Demo environment reset', 'Restored all sample Pakistani clinics, queues, and medical records.');
  };

  return (
    <MediConnectContext.Provider
      value={{
        users: state.users,
        doctors: state.doctors,
        appointments: state.appointments,
        records: state.records,
        reminders: state.reminders,
        currentUser,
        toasts,
        geminiConfigured,
        dismissToast,
        showToast,
        loginWithCredentials,
        registerPatient,
        switchDemoRole,
        logout,
        updatePatientPreferences,
        bookAppointment,
        rescheduleAppointment,
        cancelAppointment,
        updateAppointmentStatus,
        confirmReminderAttendance,
        updateDoctorAvailability,
        toggleDoctorVerified,
        updateDoctorFee,
        updateDoctorSlots,
        addDoctor,
        callNextPatientInQueue,
        uploadMedicalRecord,
        deleteMedicalRecord,
        getEstimatedWaitMinutes,
        getBookedSlotsForDoctorDate,
        resetDemoData,
      }}
    >
      {children}
    </MediConnectContext.Provider>
  );
}

export function useMediConnect() {
  const ctx = useContext(MediConnectContext);
  if (!ctx) {
    throw new Error('useMediConnect must be used inside MediConnectProvider');
  }
  return ctx;
}
