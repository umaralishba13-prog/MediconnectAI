import { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { getTodayIso } from '../data/seedData';
import { Appointment, Doctor } from '../types';
import { AppointmentStatusLabel } from './StatusText';

interface PatientDashboardProps {
  onOpenBookingSearch: () => void;
  onOpenRecords: () => void;
  onOpenQueue: (doctorId: string) => void;
  onReschedule: (appointment: Appointment, doctor: Doctor) => void;
  onPrepareWithAi: (appointment: Appointment) => void;
}

export function PatientDashboard({
  onOpenBookingSearch,
  onOpenRecords,
  onOpenQueue,
  onReschedule,
  onPrepareWithAi,
}: PatientDashboardProps) {
  const {
    currentUser,
    doctors,
    appointments,
    records,
    reminders,
    cancelAppointment,
    confirmReminderAttendance,
    updatePatientPreferences,
    getEstimatedWaitMinutes,
  } = useMediConnect();

  const [tab, setTab] = useState<'upcoming' | 'past' | 'reminders'>('upcoming');
  const today = getTodayIso();

  const myAppointments = useMemo(() => {
    if (!currentUser) return [];
    return appointments.filter((a) => a.patientId === currentUser.id);
  }, [appointments, currentUser]);

  const upcomingAppointments = myAppointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'checked-in' || a.status === 'in-consultation'
  );
  const pastAppointments = myAppointments.filter(
    (a) => a.status === 'completed' || a.status === 'cancelled'
  );
  const myRecords = records.filter((r) => r.patientId === currentUser?.id);
  const myReminders = reminders.filter((r) => r.patientId === currentUser?.id);

  if (!currentUser) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700">Patient Health Workspace</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            Welcome back, {currentUser.name}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {currentUser.city} · {currentUser.phone} · Blood Group {currentUser.bloodGroup || 'Not set'} · Allergies: {currentUser.allergies || 'None'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRecords}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <FileText className="w-4 h-4 text-sky-600" />
            <span>Medical Records ({myRecords.length})</span>
          </button>
          <button
            type="button"
            onClick={onOpenBookingSearch}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 whitespace-nowrap"
          >
            <Calendar className="w-4 h-4" />
            <span>Book New Appointment</span>
          </button>
        </div>
      </div>

      {/* Patient KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Upcoming Appointments</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {upcomingAppointments.length}
          </p>
          <p className="text-xs text-teal-700 mt-1">Automated reminders active</p>
        </div>

        <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4">
          <p className="text-xs text-sky-800">Next Today&apos;s Est. Wait</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {(() => {
              const todayApt = upcomingAppointments.find((a) => a.date === today);
              if (!todayApt) return 'None Today';
              const w = getEstimatedWaitMinutes(todayApt.doctorId, today, todayApt.queueOrder);
              return `~${w} mins`;
            })()}
          </p>
          <p className="text-xs text-slate-600 mt-1">Synced with clinic token queue</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Pending Reminders</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {myReminders.filter((r) => r.status !== 'acknowledged').length}
          </p>
          <p className="text-xs text-slate-500 mt-1">SMS &amp; In-App alerts</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Stored Health Records</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {myRecords.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Prescriptions, labs &amp; scans</p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('upcoming')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'upcoming' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Upcoming Visits ({upcomingAppointments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reminders')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'reminders' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Automated Reminders ({myReminders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('past')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'past' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Visit History ({pastAppointments.length})
        </button>
      </div>

      {tab === 'upcoming' && (
        <div className="space-y-4">
          {upcomingAppointments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-slate-900">No upcoming appointments booked</p>
              <p className="text-sm text-slate-500">
                Browse specialists by city and specialty to reserve a time slot and receive a digital token.
              </p>
              <button
                type="button"
                onClick={onOpenBookingSearch}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700"
              >
                Find a Specialist
              </button>
            </div>
          ) : (
            upcomingAppointments.map((apt) => {
              const doc = doctors.find((d) => d.id === apt.doctorId);
              const waitMins = getEstimatedWaitMinutes(apt.doctorId, apt.date, apt.queueOrder);

              return (
                <article
                  key={apt.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-sm font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-md tabular-nums">
                        Token {apt.tokenNumber}
                      </span>
                      <AppointmentStatusLabel status={apt.status} />
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs font-medium text-slate-600">{apt.visitType}</span>
                      {apt.attendanceConfirmed && (
                        <>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs font-medium text-emerald-700">Attendance Confirmed</span>
                        </>
                      )}
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {apt.doctorName} — {apt.specialty}
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {apt.hospital}, {apt.city}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono font-medium text-slate-800 tabular-nums">
                          {apt.date} at {apt.slot}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="inline-flex items-center gap-1 font-mono text-teal-700 tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          Est. wait ~{waitMins} mins
                        </span>
                      </p>
                    </div>

                    <p className="text-sm text-slate-700">
                      <span className="text-slate-500">Reason:</span> {apt.reason}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenQueue(apt.doctorId)}
                      className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap"
                    >
                      Track Queue
                    </button>
                    <button
                      type="button"
                      onClick={() => onPrepareWithAi(apt)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Prep with AI</span>
                    </button>
                    {doc && (
                      <button
                        type="button"
                        onClick={() => onReschedule(apt, doc)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Reschedule</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => cancelAppointment(apt.id, 'Cancelled by patient')}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 whitespace-nowrap"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'reminders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            {myReminders.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                No automated reminders pending right now. New bookings automatically schedule 24-hour and 2-hour alerts.
              </div>
            ) : (
              myReminders.map((rem) => (
                <div
                  key={rem.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Bell className="w-3.5 h-3.5 text-teal-600" />
                      <span className="font-medium text-teal-700">{rem.channel}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{rem.scheduledFor}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{rem.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{rem.message}</p>
                  </div>

                  <div className="shrink-0">
                    {rem.status === 'acknowledged' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirmed</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => confirmReminderAttendance(rem.id, rem.appointmentId)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 whitespace-nowrap"
                      >
                        Confirm Attendance
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit">
            <h3 className="text-sm font-bold text-slate-900">Reminder Channel Preferences</h3>
            <p className="text-xs text-slate-600">
              Reduce missed follow-ups with automatic 24-hour and 2-hour queue alerts.
            </p>
            <label className="flex items-center justify-between py-2 border-t border-slate-100 text-sm cursor-pointer">
              <span className="text-slate-700">SMS Alerts ({currentUser.phone})</span>
              <input
                type="checkbox"
                checked={Boolean(currentUser.reminderSms)}
                onChange={(e) => updatePatientPreferences({ reminderSms: e.target.checked })}
                className="w-4 h-4 accent-teal-600"
              />
            </label>
            <label className="flex items-center justify-between py-2 border-t border-slate-100 text-sm cursor-pointer">
              <span className="text-slate-700">Email Alerts</span>
              <input
                type="checkbox"
                checked={Boolean(currentUser.reminderEmail)}
                onChange={(e) => updatePatientPreferences({ reminderEmail: e.target.checked })}
                className="w-4 h-4 accent-teal-600"
              />
            </label>
          </aside>
        </div>
      )}

      {tab === 'past' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {pastAppointments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No past visits recorded yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pastAppointments.map((apt) => (
                <div key={apt.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {apt.date} · {apt.slot}
                      </span>
                      <AppointmentStatusLabel status={apt.status} />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1">
                      {apt.doctorName} ({apt.specialty})
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{apt.hospital}</p>
                    {apt.notes && (
                      <p className="text-xs text-slate-700 mt-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <span className="font-semibold">Doctor Note:</span> {apt.notes}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-sm font-semibold text-slate-800 tabular-nums">
                      PKR {apt.feePkr.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
