import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  MapPin,
  RefreshCw,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { getTodayIso } from '../data/seedData';
import { AppointmentStatusLabel, DoctorAvailabilityLabel, DoctorAvatar } from './StatusText';

interface LiveQueueBoardProps {
  initialDoctorId?: string;
}

function maskPatientName(name: string, canSeeFull: boolean): string {
  if (canSeeFull) return name;
  return name
    .split(' ')
    .map((part) => (part.length <= 1 ? part : `${part[0]}${'*'.repeat(Math.min(4, part.length - 1))}`))
    .join(' ');
}

export function LiveQueueBoard({ initialDoctorId }: LiveQueueBoardProps) {
  const {
    doctors,
    appointments,
    currentUser,
    callNextPatientInQueue,
    updateAppointmentStatus,
    getEstimatedWaitMinutes,
  } = useMediConnect();

  const today = getTodayIso();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    initialDoctorId || doctors[0]?.id || ''
  );

  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === selectedDoctorId) || doctors[0],
    [doctors, selectedDoctorId]
  );

  const dayQueue = useMemo(() => {
    if (!selectedDoctor) return [];
    return appointments
      .filter(
        (a) =>
          a.doctorId === selectedDoctor.id &&
          a.date === today &&
          a.status !== 'cancelled'
      )
      .sort((a, b) => a.queueOrder - b.queueOrder);
  }, [appointments, selectedDoctor, today]);

  const nowServing = dayQueue.find((a) => a.status === 'in-consultation');
  const waitingList = dayQueue.filter(
    (a) => a.status === 'checked-in' || a.status === 'confirmed'
  );
  const completedCount = dayQueue.filter((a) => a.status === 'completed').length;

  const isStaff =
    currentUser?.role === 'admin' ||
    (currentUser?.role === 'doctor' && currentUser.doctorId === selectedDoctor?.id);

  if (!selectedDoctor) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700">Live Outpatient Queue Display</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            Digital Token Queue & Estimated Wait Times
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track real-time token movement from home so you arrive just in time—avoiding crowded waiting rooms.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Select clinic queue"
            value={selectedDoctor.id}
            onChange={(e) => setSelectedDoctorId(e.target.value)}
            className="px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
          >
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name} — {doc.specialty} ({doc.city})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Doctor Clinic Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <DoctorAvatar name={selectedDoctor.name} photoUrl={selectedDoctor.photoUrl} size="md" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold text-slate-900">{selectedDoctor.name}</h2>
              <span className="text-xs text-slate-400">·</span>
              <DoctorAvailabilityLabel
                status={selectedDoctor.availabilityStatus}
                delayMinutes={selectedDoctor.delayMinutes}
              />
            </div>
            <p className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2">
              <span>{selectedDoctor.specialty}</span>
              <span className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {selectedDoctor.hospital}, {selectedDoctor.city}
              </span>
            </p>
            <p className="text-xs text-slate-500 mt-1">{selectedDoctor.statusNote}</p>
          </div>
        </div>

        {isStaff && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => callNextPatientInQueue(selectedDoctor.id, today)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4" />
              <span>Call Next Token</span>
            </button>
          </div>
        )}
      </div>

      {/* Queue Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4">
          <p className="text-xs font-medium text-sky-800">Now Serving Token</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {nowServing ? nowServing.tokenNumber : 'Standby'}
          </p>
          <p className="text-xs text-slate-600 mt-1 truncate">
            {nowServing
              ? maskPatientName(
                  nowServing.patientName,
                  isStaff || nowServing.patientId === currentUser?.id
                )
              : 'Ready for next patient'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Patients Ahead in Queue</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1 inline-flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" />
            <span>{waitingList.length}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedCount} completed today
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Est. Wait (New Arrival)</p>
          <p className="text-2xl font-mono font-bold text-teal-700 tabular-nums mt-1 inline-flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600" />
            <span>~{getEstimatedWaitMinutes(selectedDoctor.id, today)} min</span>
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            ~{selectedDoctor.avgConsultationMins} min / consult
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Schedule Variance</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1 inline-flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-sky-600" />
            <span>
              {selectedDoctor.delayMinutes > 0
                ? `+${selectedDoctor.delayMinutes}m`
                : '0m'}
            </span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {selectedDoctor.delayMinutes > 0 ? 'Clinic delay factored in' : 'Running on schedule'}
          </p>
        </div>
      </div>

      {/* Token Queue Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Today&apos;s Active Token Sequence ({today})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Patient names masked for privacy except your own booking
          </span>
        </div>

        {dayQueue.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No appointments scheduled for {selectedDoctor.name} today yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Slot Time</th>
                  <th className="py-3 px-4">Visit Type</th>
                  <th className="py-3 px-4">Est. Wait</th>
                  <th className="py-3 px-4">Queue Status</th>
                  {isStaff && <th className="py-3 px-4 text-right">Queue Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {dayQueue.map((apt) => {
                  const isOwnBooking = currentUser?.id === apt.patientId;
                  const waitMins =
                    apt.status === 'completed' || apt.status === 'in-consultation'
                      ? 0
                      : getEstimatedWaitMinutes(selectedDoctor.id, today, apt.queueOrder);

                  return (
                    <tr
                      key={apt.id}
                      className={
                        apt.status === 'in-consultation'
                          ? 'bg-teal-50/50'
                          : isOwnBooking
                            ? 'bg-sky-50/40'
                            : 'hover:bg-slate-50/60'
                      }
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                        {apt.tokenNumber}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {maskPatientName(apt.patientName, isStaff || isOwnBooking)}
                        {isOwnBooking && (
                          <span className="ml-2 text-xs text-teal-700 font-medium">(You)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                        {apt.slot}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{apt.visitType}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-800 tabular-nums">
                        {apt.status === 'completed'
                          ? 'Done'
                          : apt.status === 'in-consultation'
                            ? 'Now'
                            : `~${waitMins} min`}
                      </td>
                      <td className="py-3 px-4">
                        <AppointmentStatusLabel status={apt.status} />
                      </td>
                      {isStaff && (
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            {apt.status === 'confirmed' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(apt.id, 'checked-in')}
                                className="px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100"
                              >
                                Check In
                              </button>
                            )}
                            {apt.status === 'checked-in' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(apt.id, 'in-consultation')}
                                className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100"
                              >
                                Start Consult
                              </button>
                            )}
                            {apt.status === 'in-consultation' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                                className="px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                              >
                                Complete
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
