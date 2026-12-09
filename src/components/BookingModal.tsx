import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { addDaysIso } from '../data/seedData';
import { Appointment, Doctor } from '../types';
import { DoctorAvailabilityLabel, DoctorAvatar } from './StatusText';

interface BookingModalProps {
  doctor: Doctor | null;
  rescheduleTarget?: Appointment | null;
  onClose: () => void;
  onSuccessGoToDashboard?: () => void;
  onPrepareWithAi?: (appointment: Appointment) => void;
}

export function BookingModal({
  doctor,
  rescheduleTarget,
  onClose,
  onSuccessGoToDashboard,
  onPrepareWithAi,
}: BookingModalProps) {
  const {
    currentUser,
    appointments,
    bookAppointment,
    rescheduleAppointment,
    getBookedSlotsForDoctorDate,
    getEstimatedWaitMinutes,
  } = useMediConnect();

  const dateOptions = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysIso(i);
      const dt = new Date(`${iso}T12:00:00`);
      const label =
        i === 0
          ? 'Today'
          : i === 1
            ? 'Tomorrow'
            : dt.toLocaleDateString('en-PK', { weekday: 'short', month: 'short', day: 'numeric' });
      return { iso, label };
    });
  }, []);

  const [selectedDate, setSelectedDate] = useState(rescheduleTarget?.date || dateOptions[0].iso);
  const [selectedSlot, setSelectedSlot] = useState<string>(rescheduleTarget?.slot || '');
  const [visitType, setVisitType] = useState<'New Consultation' | 'Follow-up' | 'Report Review'>(
    rescheduleTarget?.visitType || 'New Consultation'
  );
  const [reason, setReason] = useState(rescheduleTarget?.reason || '');
  const [patientName, setPatientName] = useState(currentUser?.name || '');
  const [patientPhone, setPatientPhone] = useState(currentUser?.phone || '');
  const [formError, setFormError] = useState('');
  const [confirmedApt, setConfirmedApt] = useState<Appointment | null>(null);

  if (!doctor) return null;

  const bookedSlots = getBookedSlotsForDoctorDate(
    doctor.id,
    selectedDate,
    rescheduleTarget?.id
  );

  const sameDayActiveCount = appointments.filter(
    (a) => a.doctorId === doctor.id && a.date === selectedDate && a.status !== 'cancelled'
  ).length;

  const estimatedWaitMins = getEstimatedWaitMinutes(doctor.id, selectedDate);
  const previewToken = `T-${String(sameDayActiveCount + 1).padStart(2, '0')}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!selectedSlot) {
      setFormError('Please select an available appointment time slot.');
      return;
    }

    if (rescheduleTarget) {
      const ok = rescheduleAppointment(rescheduleTarget.id, selectedDate, selectedSlot);
      if (ok) {
        onClose();
      }
      return;
    }

    if (!reason.trim() || reason.trim().length < 5) {
      setFormError('Please describe your reason for visiting (at least 5 characters) to help the doctor prepare.');
      return;
    }

    if (!patientName.trim()) {
      setFormError('Patient full name is required.');
      return;
    }

    if (!patientPhone.trim() || patientPhone.trim().length < 10) {
      setFormError('Please provide a valid Pakistani mobile number for appointment reminders.');
      return;
    }

    const created = bookAppointment({
      doctorId: doctor.id,
      date: selectedDate,
      slot: selectedSlot,
      visitType,
      reason,
      patientName,
      patientPhone,
    });

    if (created) {
      setConfirmedApt(created);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={rescheduleTarget ? 'Reschedule Appointment' : `Book appointment with ${doctor.name}`}
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full shadow-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-sky-50/50">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {confirmedApt
                ? 'Appointment Confirmed'
                : rescheduleTarget
                  ? 'Reschedule Appointment'
                  : 'Book Specialist Appointment'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {doctor.hospital} · {doctor.city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close booking dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedApt ? (
          <div className="p-6 space-y-6">
            <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-5 flex items-start gap-4">
              <CheckCircle2 className="w-7 h-7 text-teal-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-display font-bold text-slate-900 text-base">
                  Digital Token {confirmedApt.tokenNumber} Issued
                </p>
                <p className="text-sm text-slate-700">
                  Confirmed with <span className="font-semibold">{confirmedApt.doctorName}</span> ({confirmedApt.specialty}) on{' '}
                  <span className="font-semibold tabular-nums">{confirmedApt.date}</span> at{' '}
                  <span className="font-semibold tabular-nums">{confirmedApt.slot}</span>.
                </p>
                <p className="text-xs text-teal-800 pt-1">
                  Automated 24-hour and 2-hour SMS/In-App reminders have been scheduled to {confirmedApt.patientPhone}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-slate-200 rounded-xl p-4 bg-slate-50/60">
              <div>
                <p className="text-xs text-slate-500">Digital Queue Token</p>
                <p className="text-xl font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {confirmedApt.tokenNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Current Est. Wait</p>
                <p className="text-xl font-mono font-semibold text-teal-700 tabular-nums mt-0.5">
                  ~{estimatedWaitMins} min
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Consultation Fee</p>
                <p className="text-xl font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  PKR {confirmedApt.feePkr.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {onPrepareWithAi && (
                <button
                  type="button"
                  onClick={() => {
                    onPrepareWithAi(confirmedApt);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Prepare Visit with Gemini AI</span>
                </button>
              )}
              {onSuccessGoToDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    onSuccessGoToDashboard();
                    onClose();
                  }}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap"
                >
                  Open My Appointments
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-start gap-4 pb-4 border-b border-slate-100">
              <DoctorAvatar name={doctor.name} photoUrl={doctor.photoUrl} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{doctor.name}</h3>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    PKR {doctor.feePkr.toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {doctor.specialty} · {doctor.qualifications}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <DoctorAvailabilityLabel
                    status={doctor.availabilityStatus}
                    delayMinutes={doctor.delayMinutes}
                  />
                  <span className="text-xs text-slate-400">·</span>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {doctor.clinicAddress}
                  </span>
                </div>
              </div>
            </div>

            {doctor.availabilityStatus === 'on-leave' && selectedDate === dateOptions[0].iso && (
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {doctor.name} is marked on leave today ({doctor.statusNote}). Please select tomorrow or a later date below.
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Select Appointment Date
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                {dateOptions.map((d) => {
                  const active = selectedDate === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d.iso);
                        setSelectedSlot('');
                      }}
                      className={`px-2.5 py-2 text-xs font-medium rounded-lg border text-center transition-colors ${
                        active
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300 hover:bg-sky-50/40'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-700">
                  Available Time Slots
                </label>
                <span className="text-xs text-slate-500 tabular-nums">
                  Next Token: {previewToken} · Est. Wait ~{estimatedWaitMins}m
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {doctor.slots.map((slot) => {
                  const isBooked = bookedSlots.includes(slot);
                  const isLeaveToday =
                    doctor.availabilityStatus === 'on-leave' &&
                    selectedDate === dateOptions[0].iso;
                  const disabled = isBooked || isLeaveToday;
                  const active = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-2 px-2.5 rounded-lg text-xs font-mono tabular-nums border transition-colors ${
                        disabled
                          ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                          : active
                            ? 'bg-sky-600 text-white border-sky-600 font-semibold'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-sky-400 hover:bg-sky-50/50'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            {!rescheduleTarget && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Visit Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['New Consultation', 'Follow-up', 'Report Review'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setVisitType(type)}
                        className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors ${
                          visitType === type
                            ? 'bg-sky-50 border-sky-500 text-sky-800'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Patient Name
                    </label>
                    <input
                      type="text"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="e.g., Zainab Raza"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Mobile Number (For SMS Reminders)
                    </label>
                    <input
                      type="tel"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="+92 300-1234567"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Symptoms / Reason for Consultation
                  </label>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Briefly note symptoms, lab reports to review, or follow-up reason..."
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                </div>
              </>
            )}

            {formError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {formError}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Calendar className="w-4 h-4 text-teal-600" />
                <span>Free cancellation & rescheduling</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap"
                >
                  <Clock className="w-4 h-4" />
                  <span>{rescheduleTarget ? 'Confirm New Slot' : 'Confirm Booking'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
