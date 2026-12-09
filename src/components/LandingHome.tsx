import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  FileText,
  MapPin,
  Search,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { getTodayIso } from '../data/seedData';
import { Doctor } from '../types';
import { DoctorAvailabilityLabel, DoctorAvatar } from './StatusText';

interface LandingHomeProps {
  onNavigateDoctors: () => void;
  onNavigateQueue: (doctorId?: string) => void;
  onNavigateAssistant: () => void;
  onNavigateRecords: () => void;
  onNavigateDashboard: () => void;
  onBookDoctor: (doctor: Doctor) => void;
}

export function LandingHome({
  onNavigateDoctors,
  onNavigateQueue,
  onNavigateAssistant,
  onNavigateRecords,
  onNavigateDashboard,
  onBookDoctor,
}: LandingHomeProps) {
  const { doctors, appointments, currentUser, switchDemoRole, getEstimatedWaitMinutes } =
    useMediConnect();
  const [heroImgError, setHeroImgError] = useState(false);
  const today = getTodayIso();

  const featuredDoctors = doctors.slice(0, 4);
  const activeTodayCount = appointments.filter(
    (a) => a.date === today && a.status !== 'cancelled'
  ).length;

  return (
    <div className="space-y-14 pb-16">
      {/* Hero Split */}
      <section className="bg-gradient-to-b from-sky-50/80 via-white to-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold text-teal-700">
                  Pakistan Outpatient Appointment &amp; Queue Platform
                </p>
                <h1
                  className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold text-slate-900 tracking-tight leading-[1.12]"
                  style={{ textWrap: 'balance' }}
                >
                  Skip crowded hospital waiting rooms with verified slots and live tokens.
                </h1>
                <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                  MediConnect AI connects patients across Islamabad, Lahore, Karachi, Rawalpindi, and Peshawar with PMDC-verified specialists, real-time OPD wait estimates, organized medical records, and non-diagnostic Gemini AI visit preparation.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onNavigateDoctors}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-teal-600 rounded-xl hover:bg-teal-700 transition-colors whitespace-nowrap"
                >
                  <Search className="w-4 h-4" />
                  <span>Find &amp; Book a Doctor</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateQueue()}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl hover:border-sky-300 hover:bg-sky-50/50 transition-colors whitespace-nowrap"
                >
                  <Clock className="w-4 h-4 text-sky-600" />
                  <span>Check Live Clinic Queue</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[280px] lg:min-h-[380px]">
              {!heroImgError ? (
                <div className="relative h-full w-full rounded-2xl overflow-hidden border border-slate-200 bg-sky-50">
                  <img
                    src="/src/assets/images/hero_mediconnect_clinic_1796801194588.jpg"
                    alt="Modern organized hospital outpatient reception in Islamabad"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-full w-full rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-teal-50 flex flex-col items-center justify-center p-8 text-center">
                  <Stethoscope className="w-12 h-12 text-teal-600 mb-3" />
                  <p className="font-display font-bold text-slate-900">
                    MediConnect AI Outpatient Network
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Digital scheduling and token queue management for Pakistani clinics
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 4-Column Quick Status & Demo Portal Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <button
              type="button"
              onClick={onNavigateDoctors}
              className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-teal-400 transition-colors"
            >
              <p className="text-xs text-slate-500">Verified Specialists</p>
              <p className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-1">
                {doctors.length} Active Doctors
              </p>
              <p className="text-xs text-teal-700 mt-1 inline-flex items-center gap-1">
                <span>Browse by city &amp; specialty</span>
                <ArrowRight className="w-3 h-3" />
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateQueue()}
              className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-sky-400 transition-colors"
            >
              <p className="text-xs text-slate-500">Live OPD Queue Today</p>
              <p className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-1">
                {activeTodayCount} Active Tokens
              </p>
              <p className="text-xs text-sky-700 mt-1 inline-flex items-center gap-1">
                <span>Track real-time wait minutes</span>
                <ArrowRight className="w-3 h-3" />
              </p>
            </button>

            <button
              type="button"
              onClick={onNavigateRecords}
              className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-teal-400 transition-colors"
            >
              <p className="text-xs text-slate-500">Medical Record Vault</p>
              <p className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-1">
                Reports &amp; Rx
              </p>
              <p className="text-xs text-teal-700 mt-1 inline-flex items-center gap-1">
                <span>Upload scans &amp; prescriptions</span>
                <ArrowRight className="w-3 h-3" />
              </p>
            </button>

            <button
              type="button"
              onClick={onNavigateAssistant}
              className="text-left bg-sky-50/70 border border-sky-200 rounded-xl p-4 hover:border-teal-400 transition-colors"
            >
              <p className="text-xs text-sky-800">Gemini Health Assistant</p>
              <p className="text-xl font-display font-bold text-slate-900 mt-1">
                Visit Prep &amp; Terms
              </p>
              <p className="text-xs text-teal-700 mt-1 inline-flex items-center gap-1">
                <span>Explain labs &amp; build questions</span>
                <ArrowRight className="w-3 h-3" />
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* Clearly Labelled Demo Mode Role Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-teal-800">
              Interactive Startup Demo Mode · Local Persistence Active
            </p>
            <p className="text-sm text-slate-700">
              Currently viewing as{' '}
              <span className="font-bold text-slate-900">
                {currentUser ? `${currentUser.name} (${currentUser.role})` : 'Guest Visitor'}
              </span>
              . Switch portals below to test patient booking, doctor queue calls, and admin operations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                switchDemoRole('patient');
                onNavigateDashboard();
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                currentUser?.role === 'patient'
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Patient Portal
            </button>
            <button
              type="button"
              onClick={() => {
                switchDemoRole('doctor');
                onNavigateDashboard();
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                currentUser?.role === 'doctor'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Doctor Portal
            </button>
            <button
              type="button"
              onClick={() => {
                switchDemoRole('admin');
                onNavigateDashboard();
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                currentUser?.role === 'admin'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Admin Console
            </button>
          </div>
        </div>
      </section>

      {/* Featured Specialists */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-teal-700">Available Specialists</p>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
              Book Directly with Real-Time Clinic Availability
            </h2>
          </div>
          <button
            type="button"
            onClick={onNavigateDoctors}
            className="text-sm font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>View all {doctors.length} specialists</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {featuredDoctors.map((doc) => {
            const estWait = getEstimatedWaitMinutes(doc.id, today);
            return (
              <article
                key={doc.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-sky-300 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <DoctorAvatar name={doc.name} photoUrl={doc.photoUrl} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{doc.name}</h3>
                        <p className="text-xs font-medium text-teal-700">
                          {doc.specialty} · {doc.qualifications}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                        PKR {doc.feePkr.toLocaleString()}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-1.5 inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {doc.hospital}, {doc.city}
                      </span>
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <DoctorAvailabilityLabel
                        status={doc.availabilityStatus}
                        delayMinutes={doc.delayMinutes}
                      />
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        Est. wait ~{estWait} min
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigateQueue(doc.id)}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Inspect Today&apos;s Token Queue
                  </button>
                  <button
                    type="button"
                    onClick={() => onBookDoctor(doc)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap"
                  >
                    Book Appointment
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Core Workflows Solving Pakistan's OPD Problems */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <p className="text-xs font-semibold text-teal-700">Built for Pakistan&apos;s Outpatient Reality</p>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Four Integrated Workflows Replacing Paper Registers &amp; Blind Waiting
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                01. Confirmed Time-Slot Booking &amp; Live Status
              </h3>
              <CalendarCheck className="w-5 h-5 text-teal-600 shrink-0" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Patients choose verified 15-minute slots online instead of making unanswered clinic phone calls or traveling from nearby towns only to find the doctor on leave.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                02. Digital Token Queue &amp; Delay Broadcasts
              </h3>
              <Clock className="w-5 h-5 text-sky-600 shrink-0" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              When a doctor is delayed by ward rounds or surgery, one click updates every patient&apos;s estimated wait time and sends automated reminders—preventing lobby overcrowding.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                03. Organized Patient Records &amp; Digital Rx
              </h3>
              <FileText className="w-5 h-5 text-teal-600 shrink-0" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Replaces faded paper parchis with a searchable, role-protected health vault where patients upload lab scans and doctors issue legible digital prescriptions.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                04. Gemini AI Consultation Preparation
              </h3>
              <Sparkles className="w-5 h-5 text-sky-600 shrink-0" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Helps patients understand lab terminology and prepare focused questions before entering the consultation room—strictly without diagnosing or prescribing.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
