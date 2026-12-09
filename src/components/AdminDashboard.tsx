import React, { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  CalendarCheck,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { MEDICAL_SPECIALTIES, PAKISTAN_CITIES, getTodayIso } from '../data/seedData';
import { AppointmentStatusLabel, DoctorAvailabilityLabel } from './StatusText';

export function AdminDashboard() {
  const {
    doctors,
    users,
    appointments,
    updateAppointmentStatus,
    cancelAppointment,
    toggleDoctorVerified,
    updateDoctorFee,
    addDoctor,
    resetDemoData,
    showToast,
  } = useMediConnect();

  const [tab, setTab] = useState<'appointments' | 'doctors' | 'patients'>('appointments');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showAddDoctor, setShowAddDoctor] = useState(false);

  // Add Doctor Form State
  const [docName, setDocName] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('Cardiology');
  const [docQual, setDocQual] = useState('');
  const [docPmdc, setDocPmdc] = useState('');
  const [docHospital, setDocHospital] = useState('');
  const [docAddress, setDocAddress] = useState('');
  const [docCity, setDocCity] = useState('Islamabad');
  const [docExp, setDocExp] = useState('10');
  const [docFee, setDocFee] = useState('3000');
  const [docBio, setDocBio] = useState('');
  const [docFormError, setDocFormError] = useState('');

  const today = getTodayIso();
  const todayAppointments = appointments.filter((a) => a.date === today);
  const activeWaiting = todayAppointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'checked-in' || a.status === 'in-consultation'
  ).length;
  const patientUsers = users.filter((u) => u.role === 'patient');

  const filteredAppointments = useMemo(() => {
    if (statusFilter === 'all') return appointments;
    return appointments.filter((a) => a.status === statusFilter);
  }, [appointments, statusFilter]);

  const handleAddDoctorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDocFormError('');

    if (!docName.trim() || !docHospital.trim() || !docPmdc.trim()) {
      setDocFormError('Doctor name, PMDC registration number, and hospital name are required.');
      return;
    }

    addDoctor({
      name: docName.startsWith('Dr.') ? docName : `Dr. ${docName}`,
      specialty: docSpecialty,
      qualifications: docQual.trim() || 'MBBS, FCPS',
      pmdcNumber: docPmdc,
      hospital: docHospital,
      clinicAddress: docAddress.trim() || `${docHospital}, ${docCity}`,
      city: docCity,
      experienceYears: Math.max(1, Number(docExp) || 8),
      feePkr: Math.max(500, Number(docFee) || 2500),
      avgConsultationMins: 15,
      bio:
        docBio.trim() ||
        `PMDC-verified ${docSpecialty} specialist practicing at ${docHospital}, ${docCity}.`,
      slots: ['04:00 PM', '04:15 PM', '04:30 PM', '04:45 PM', '05:00 PM', '05:15 PM', '05:30 PM'],
    });

    setDocName('');
    setDocQual('');
    setDocPmdc('');
    setDocHospital('');
    setDocAddress('');
    setDocBio('');
    setShowAddDoctor(false);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700">Hospital &amp; Clinic Operations Console</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            Admin Monitoring: Doctors, Patients &amp; Daily Queues
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor daily OPD load across partner clinics, manage specialist schedules, and replace manual paper registers.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={resetDemoData}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            Reset Demo Data
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('doctors');
              setShowAddDoctor(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Specialist</span>
          </button>
        </div>
      </div>

      {/* Operations KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total Appointments</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1 inline-flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-teal-600" />
            <span>{appointments.length}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">{todayAppointments.length} scheduled today</p>
        </div>

        <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4">
          <p className="text-xs text-sky-800">Active Clinic Queue Today</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1 inline-flex items-center gap-2">
            <Activity className="w-5 h-5 text-sky-600" />
            <span>{activeWaiting}</span>
          </p>
          <p className="text-xs text-slate-600 mt-1">Patients checked-in or waiting</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Verified Doctors</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1 inline-flex items-center gap-2">
            <Building2 className="w-5 h-5 text-teal-600" />
            <span>{doctors.filter((d) => d.verified).length}/{doctors.length}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Across 5 Pakistani cities</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Registered Patients</p>
          <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1 inline-flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-600" />
            <span>{patientUsers.length}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Digital registration profiles</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('appointments')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'appointments' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Daily Appointments ({appointments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('doctors')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'doctors' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Manage Doctors ({doctors.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('patients')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'patients' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Patient Directory ({patientUsers.length})
        </button>
      </div>

      {tab === 'appointments' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">All Clinic Appointments</h2>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'confirmed', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize ${
                    statusFilter === s
                      ? 'bg-sky-100 text-sky-900 border border-sky-300'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {s.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Doctor &amp; Facility</th>
                  <th className="py-3 px-4">Date &amp; Slot</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Fee (PKR)</th>
                  <th className="py-3 px-4 text-right">Reception Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                      {apt.tokenNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{apt.patientName}</p>
                      <p className="text-xs text-slate-500 font-mono">{apt.patientPhone}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{apt.doctorName}</p>
                      <p className="text-xs text-slate-500">
                        {apt.specialty} · {apt.city}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {apt.date} · {apt.slot}
                    </td>
                    <td className="py-3 px-4">
                      <AppointmentStatusLabel status={apt.status} />
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-right text-slate-900 tabular-nums">
                      {apt.feePkr.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {apt.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => updateAppointmentStatus(apt.id, 'checked-in')}
                            className="px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100"
                          >
                            Check In
                          </button>
                        )}
                        {(apt.status === 'confirmed' || apt.status === 'checked-in') && (
                          <button
                            type="button"
                            onClick={() => cancelAppointment(apt.id, 'Cancelled by clinic desk')}
                            className="px-2.5 py-1 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'doctors' && (
        <div className="space-y-4">
          {showAddDoctor && (
            <form
              onSubmit={handleAddDoctorSubmit}
              className="bg-white border border-teal-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">Onboard New Verified Specialist</h2>
                <button
                  type="button"
                  onClick={() => setShowAddDoctor(false)}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="Dr. Usman Ali"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Specialty</label>
                  <select
                    value={docSpecialty}
                    onChange={(e) => setDocSpecialty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {MEDICAL_SPECIALTIES.filter((s) => s !== 'All Specialties').map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">PMDC Number</label>
                  <input
                    type="text"
                    value={docPmdc}
                    onChange={(e) => setDocPmdc(e.target.value)}
                    placeholder="PMDC-70123-P"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hospital / Clinic</label>
                  <input
                    type="text"
                    value={docHospital}
                    onChange={(e) => setDocHospital(e.target.value)}
                    placeholder="Kulsum International Hospital"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <select
                    value={docCity}
                    onChange={(e) => setDocCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {PAKISTAN_CITIES.filter((c) => c !== 'All Cities').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fee (PKR)</label>
                  <input
                    type="number"
                    min={500}
                    step={100}
                    value={docFee}
                    onChange={(e) => setDocFee(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Qualifications</label>
                  <input
                    type="text"
                    value={docQual}
                    onChange={(e) => setDocQual(e.target.value)}
                    placeholder="MBBS, FCPS"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    min={1}
                    value={docExp}
                    onChange={(e) => setDocExp(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Address</label>
                  <input
                    type="text"
                    value={docAddress}
                    onChange={(e) => setDocAddress(e.target.value)}
                    placeholder="Blue Area, Islamabad"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Short Clinical Bio</label>
                <input
                  type="text"
                  value={docBio}
                  onChange={(e) => setDocBio(e.target.value)}
                  placeholder="Areas of focus and patient care..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              {docFormError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                  {docFormError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publish Doctor Profile</span>
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Specialist</th>
                  <th className="py-3 px-4">Hospital &amp; City</th>
                  <th className="py-3 px-4">PMDC ID</th>
                  <th className="py-3 px-4">Live Status</th>
                  <th className="py-3 px-4 text-right">Fee (PKR)</th>
                  <th className="py-3 px-4 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {doctors.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{doc.name}</p>
                      <p className="text-xs text-slate-500">{doc.specialty}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {doc.hospital} · {doc.city}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{doc.pmdcNumber}</td>
                    <td className="py-3 px-4">
                      <DoctorAvailabilityLabel
                        status={doc.availabilityStatus}
                        delayMinutes={doc.delayMinutes}
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {doc.feePkr.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateDoctorFee(doc.id, doc.feePkr + 200)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100"
                        >
                          +PKR 200
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleDoctorVerified(doc.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border ${
                            doc.verified
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{doc.verified ? 'Verified' : 'Unverified'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'patients' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Blood / Age</th>
                <th className="py-3 px-4 text-right">Appointments</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {patientUsers.map((pat) => {
                const count = appointments.filter((a) => a.patientId === pat.id).length;
                return (
                  <tr key={pat.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-semibold text-slate-900">{pat.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <p>{pat.email}</p>
                      <p className="font-mono">{pat.phone}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{pat.city}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {pat.bloodGroup || '—'} · {pat.age || '—'}y
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-right tabular-nums">{count}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            'info',
                            'Reminder test sent',
                            `Dispatched SMS check-in ping to ${pat.phone}.`
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100"
                      >
                        Send Reminder Ping
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
