import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthScreen } from './components/AuthScreen';
import { BookingModal } from './components/BookingModal';
import { DoctorDashboard } from './components/DoctorDashboard';
import { DoctorDirectory } from './components/DoctorDirectory';
import { GeminiAssistantPage } from './components/GeminiAssistantPage';
import { LandingHome } from './components/LandingHome';
import { LiveQueueBoard } from './components/LiveQueueBoard';
import { MedicalRecordsVault } from './components/MedicalRecordsVault';
import { PatientDashboard } from './components/PatientDashboard';
import { ToastContainer } from './components/ToastContainer';
import { MediConnectProvider, useMediConnect } from './context/MediConnectContext';
import { AppView, Appointment, Doctor } from './types';

function MediConnectShell() {
  const { currentUser, logout } = useMediConnect();

  const [view, setView] = useState<AppView>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bookingDoctor, setBookingDoctor] = useState<Doctor | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [queueDoctorId, setQueueDoctorId] = useState<string | undefined>(undefined);
  const [prepAppointment, setPrepAppointment] = useState<Appointment | null>(null);

  const navigate = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenQueue = (doctorId?: string) => {
    setQueueDoctorId(doctorId);
    navigate('queue');
  };

  const handlePrepareWithAi = (apt: Appointment) => {
    setPrepAppointment(apt);
    navigate('assistant');
  };

  const navItems: { id: AppView; label: string }[] = [
    { id: 'doctors', label: 'Find Doctors' },
    { id: 'queue', label: 'Live Queue' },
    { id: 'assistant', label: 'AI Assistant' },
    { id: 'records', label: 'Records' },
    { id: 'dashboard', label: 'Dashboard' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 hover:text-teal-700 transition-colors whitespace-nowrap shrink-0"
          >
            MediConnect AI
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-teal-700 border-teal-600 font-semibold'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 max-w-[190px] truncate"
              >
                {currentUser.name}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  view === item.id
                    ? 'bg-teal-50 text-teal-800 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('auth');
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50"
              >
                Sign Out ({currentUser.role})
              </button>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'home' && (
          <LandingHome
            onNavigateDoctors={() => navigate('doctors')}
            onNavigateQueue={handleOpenQueue}
            onNavigateAssistant={() => navigate('assistant')}
            onNavigateRecords={() => navigate('records')}
            onNavigateDashboard={() => navigate('dashboard')}
            onBookDoctor={(doc) => {
              setRescheduleTarget(null);
              setBookingDoctor(doc);
            }}
          />
        )}

        {view === 'doctors' && (
          <DoctorDirectory
            onSelectDoctorToBook={(doc) => {
              setRescheduleTarget(null);
              setBookingDoctor(doc);
            }}
            onViewQueueForDoctor={(docId) => handleOpenQueue(docId)}
          />
        )}

        {view === 'queue' && <LiveQueueBoard initialDoctorId={queueDoctorId} />}

        {view === 'assistant' && (
          <GeminiAssistantPage
            prepAppointment={prepAppointment}
            onClearPrepAppointment={() => setPrepAppointment(null)}
          />
        )}

        {view === 'records' && <MedicalRecordsVault />}

        {view === 'auth' && <AuthScreen onSuccess={() => navigate('dashboard')} />}

        {view === 'dashboard' && (
          <>
            {!currentUser ? (
              <AuthScreen onSuccess={() => navigate('dashboard')} />
            ) : currentUser.role === 'patient' ? (
              <PatientDashboard
                onOpenBookingSearch={() => navigate('doctors')}
                onOpenRecords={() => navigate('records')}
                onOpenQueue={(docId) => handleOpenQueue(docId)}
                onReschedule={(apt, doc) => {
                  setRescheduleTarget(apt);
                  setBookingDoctor(doc);
                }}
                onPrepareWithAi={handlePrepareWithAi}
              />
            ) : currentUser.role === 'doctor' ? (
              <DoctorDashboard />
            ) : (
              <AdminDashboard />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-display font-bold text-slate-900 text-sm">MediConnect AI</p>
            <p>
              Demonstration prototype using fictional clinic &amp; patient data · Non-diagnostic health information assistant.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => navigate('doctors')} className="hover:text-slate-900">
              Specialists
            </button>
            <button type="button" onClick={() => navigate('queue')} className="hover:text-slate-900">
              Live Queue
            </button>
            <button type="button" onClick={() => navigate('assistant')} className="hover:text-slate-900">
              Gemini AI Guide
            </button>
            <button type="button" onClick={() => navigate('auth')} className="hover:text-slate-900">
              Switch Demo Role
            </button>
          </div>
        </div>
      </footer>

      {/* Booking / Rescheduling Modal */}
      {bookingDoctor && (
        <BookingModal
          doctor={bookingDoctor}
          rescheduleTarget={rescheduleTarget}
          onClose={() => {
            setBookingDoctor(null);
            setRescheduleTarget(null);
          }}
          onSuccessGoToDashboard={() => navigate('dashboard')}
          onPrepareWithAi={handlePrepareWithAi}
        />
      )}

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <MediConnectProvider>
      <MediConnectShell />
    </MediConnectProvider>
  );
}
