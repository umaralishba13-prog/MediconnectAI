import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardPlus,
  Clock,
  FileText,
  Users,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { getTodayIso } from '../data/seedData';
import { Appointment, AvailabilityStatus } from '../types';
import { AppointmentStatusLabel, DoctorAvailabilityLabel } from './StatusText';

export function DoctorDashboard() {
  const {
    currentUser,
    doctors,
    appointments,
    records,
    updateDoctorAvailability,
    callNextPatientInQueue,
    updateAppointmentStatus,
    uploadMedicalRecord,
    updateDoctorSlots,
  } = useMediConnect();

  const today = getTodayIso();
  const activeDoctor = useMemo(() => {
    if (currentUser?.doctorId) {
      return doctors.find((d) => d.id === currentUser.doctorId) || doctors[0];
    }
    return doctors[0];
  }, [currentUser, doctors]);

  const [statusNoteDraft, setStatusNoteDraft] = useState(activeDoctor?.statusNote || '');
  const [selectedAptForConsult, setSelectedAptForConsult] = useState<Appointment | null>(null);
  const [prescriptionText, setPrescriptionText] = useState('');
  const [newSlotInput, setNewSlotInput] = useState('');

  if (!activeDoctor) return null;

  const todayAppointments = appointments
    .filter((a) => a.doctorId === activeDoctor.id && a.date === today)
    .sort((a, b) => a.queueOrder - b.queueOrder);

  const upcomingAppointments = appointments
    .filter((a) => a.doctorId === activeDoctor.id && a.date > today && a.status !== 'cancelled')
    .sort((a, b) => a.date.localeCompare(b.date));

  const activeWaitingCount = todayAppointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'checked-in'
  ).length;
  const completedTodayCount = todayAppointments.filter((a) => a.status === 'completed').length;
  const nowServing = todayAppointments.find((a) => a.status === 'in-consultation');

  const selectedPatientRecords = selectedAptForConsult
    ? records.filter((r) => r.patientId === selectedAptForConsult.patientId)
    : [];

  const handleAvailabilityPreset = (
    status: AvailabilityStatus,
    delayMinutes: number,
    defaultNote: string
  ) => {
    const note = statusNoteDraft.trim() || defaultNote;
    setStatusNoteDraft(defaultNote);
    updateDoctorAvailability(activeDoctor.id, status, delayMinutes, note);
  };

  const handleIssuePrescription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAptForConsult || !prescriptionText.trim()) return;

    uploadMedicalRecord({
      patientId: selectedAptForConsult.patientId,
      title: `OPD Consultation Prescription — ${activeDoctor.specialty}`,
      category: 'Prescription',
      recordDate: today,
      doctorName: activeDoctor.name,
      hospitalOrLab: activeDoctor.hospital,
      summaryNotes: prescriptionText.trim(),
    });

    updateAppointmentStatus(
      selectedAptForConsult.id,
      'completed',
      prescriptionText.trim()
    );
    setPrescriptionText('');
    setSelectedAptForConsult(null);
  };

  const handleAddSlot = () => {
    const clean = newSlotInput.trim().toUpperCase();
    if (!clean) return;
    if (!activeDoctor.slots.includes(clean)) {
      updateDoctorSlots(activeDoctor.id, [...activeDoctor.slots, clean]);
    }
    setNewSlotInput('');
  };

  const handleRemoveSlot = (slot: string) => {
    updateDoctorSlots(
      activeDoctor.id,
      activeDoctor.slots.filter((s) => s !== slot)
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700">Consultant OPD Workspace</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            {activeDoctor.name} — {activeDoctor.specialty}
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-600">
            <span>{activeDoctor.hospital}</span>
            <span>·</span>
            <span>{activeDoctor.city}</span>
            <span>·</span>
            <DoctorAvailabilityLabel
              status={activeDoctor.availabilityStatus}
              delayMinutes={activeDoctor.delayMinutes}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => callNextPatientInQueue(activeDoctor.id, today)}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap self-start lg:self-auto"
        >
          <ArrowRight className="w-4 h-4" />
          <span>Call Next Patient in Queue</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4">
          <p className="text-xs text-sky-800">Now In Consultation</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {nowServing ? nowServing.tokenNumber : 'None'}
          </p>
          <p className="text-xs text-slate-600 mt-1 truncate">
            {nowServing ? nowServing.patientName : 'Click Call Next Patient'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Waiting Queue Today</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1 inline-flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" />
            <span>{activeWaitingCount}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">{completedTodayCount} completed</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Upcoming Future Bookings</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {upcomingAppointments.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Scheduled next 7 days</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Clinic Pace</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1 inline-flex items-center gap-2">
            <Clock className="w-5 h-5 text-sky-600" />
            <span>{activeDoctor.avgConsultationMins} min</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Average per consultation</p>
        </div>
      </div>

      {/* Live Availability Broadcast Control */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Broadcast Real-Time Clinic Availability</h2>
            <p className="text-xs text-slate-500">
              Updates instantly for all booked patients and recalculates estimated queue wait times.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleAvailabilityPreset('in-clinic', 0, 'Seeing afternoon OPD patients on schedule')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                activeDoctor.availabilityStatus === 'in-clinic'
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              In Clinic · On Time
            </button>
            <button
              type="button"
              onClick={() => handleAvailabilityPreset('delayed', 15, 'Running 15 minutes behind schedule')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                activeDoctor.availabilityStatus === 'delayed'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              +15m Delay
            </button>
            <button
              type="button"
              onClick={() => handleAvailabilityPreset('in-surgery', 30, 'In urgent procedure · OPD resumes shortly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                activeDoctor.availabilityStatus === 'in-surgery'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              In Surgery (+30m)
            </button>
            <button
              type="button"
              onClick={() => handleAvailabilityPreset('on-leave', 0, 'Doctor unavailable today · Slots shifted')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                activeDoctor.availabilityStatus === 'on-leave'
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              On Leave
            </button>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={statusNoteDraft}
            onChange={(e) => setStatusNoteDraft(e.target.value)}
            placeholder="Custom status message for waiting patients..."
            className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg"
          />
          <button
            type="button"
            onClick={() =>
              updateDoctorAvailability(
                activeDoctor.id,
                activeDoctor.availabilityStatus,
                activeDoctor.delayMinutes,
                statusNoteDraft.trim() || activeDoctor.statusNote
              )
            }
            className="px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 whitespace-nowrap"
          >
            Update Status Note
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Today's Patient List */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Today&apos;s Patient Schedule ({today})</h2>
            <span className="text-xs text-slate-500 tabular-nums">{todayAppointments.length} bookings</span>
          </div>

          <div className="divide-y divide-slate-100">
            {todayAppointments.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No patients booked for today.</p>
            ) : (
              todayAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    selectedAptForConsult?.id === apt.id ? 'bg-sky-50/70' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded tabular-nums">
                        {apt.tokenNumber}
                      </span>
                      <span className="font-mono text-xs text-slate-600 tabular-nums">{apt.slot}</span>
                      <AppointmentStatusLabel status={apt.status} />
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {apt.patientName}{' '}
                      <span className="text-xs font-normal text-slate-500">· {apt.visitType}</span>
                    </p>
                    <p className="text-xs text-slate-600">{apt.reason}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedAptForConsult(apt)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>History &amp; Rx</span>
                    </button>
                    {apt.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => updateAppointmentStatus(apt.id, 'checked-in')}
                        className="px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100"
                      >
                        Check In
                      </button>
                    )}
                    {apt.status !== 'completed' && apt.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Done</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Organized Patient History + Digital Prescription + Slot Editor */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <ClipboardPlus className="w-4 h-4 text-teal-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Patient History &amp; Digital Prescription
              </h2>
            </div>

            {!selectedAptForConsult ? (
              <p className="text-xs text-slate-500 py-4">
                Select &quot;History &amp; Rx&quot; next to any patient in today&apos;s schedule to inspect their organized prior records and issue a digital prescription directly to their vault.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-sky-50/60 border border-sky-200 text-xs">
                  <p className="font-bold text-slate-900 text-sm">
                    {selectedAptForConsult.patientName} ({selectedAptForConsult.tokenNumber})
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    Phone: {selectedAptForConsult.patientPhone} · {selectedAptForConsult.visitType}
                  </p>
                  <p className="text-slate-700 mt-1">Reason: {selectedAptForConsult.reason}</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Prior Organized Records ({selectedPatientRecords.length})
                  </h3>
                  {selectedPatientRecords.length === 0 ? (
                    <p className="text-xs text-slate-500">No prior uploads from this patient.</p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {selectedPatientRecords.map((rec) => (
                        <div key={rec.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 text-xs">
                          <p className="font-semibold text-slate-900">
                            {rec.title}{' '}
                            <span className="font-normal text-slate-500">({rec.recordDate})</span>
                          </p>
                          <p className="text-slate-600 mt-1 leading-relaxed">{rec.summaryNotes}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <form onSubmit={handleIssuePrescription} className="space-y-3 pt-2 border-t border-slate-100">
                  <label className="block text-xs font-semibold text-slate-700">
                    Issue Digital Prescription &amp; Follow-Up Plan
                  </label>
                  <textarea
                    rows={3}
                    value={prescriptionText}
                    onChange={(e) => setPrescriptionText(e.target.value)}
                    placeholder="Enter structured medication guidance, tests advised, and follow-up date..."
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={!prescriptionText.trim()}
                    className="w-full py-2 px-4 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50"
                  >
                    Save Digital Prescription &amp; Complete Visit
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Slot Management */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-sky-600" />
              <h2 className="text-sm font-bold text-slate-900">Manage Daily OPD Time Slots</h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeDoctor.slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => handleRemoveSlot(slot)}
                  title="Click to remove slot"
                  className="px-2.5 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 tabular-nums"
                >
                  {slot} ×
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newSlotInput}
                onChange={(e) => setNewSlotInput(e.target.value)}
                placeholder="e.g., 06:30 PM"
                className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100"
              >
                Add Slot
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
