import React, { useState } from 'react';
import { Lock, ShieldCheck, Stethoscope, UserCheck, UserPlus } from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { PAKISTAN_CITIES } from '../data/seedData';
import { UserRole } from '../types';

export function AuthScreen({ onSuccess }: { onSuccess: () => void }) {
  const { loginWithCredentials, registerPatient, switchDemoRole } = useMediConnect();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form
  const [loginEmail, setLoginEmail] = useState('zainab.raza@example.pk');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [errorMsg, setErrorMsg] = useState('');

  // Registration form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+92 ');
  const [city, setCity] = useState('Islamabad');
  const [age, setAge] = useState('30');
  const [bloodGroup, setBloodGroup] = useState('B+');
  const [allergies, setAllergies] = useState('');
  const [password, setPassword] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!loginEmail.includes('@') || !loginPassword) {
      setErrorMsg('Please enter a valid email address and password.');
      return;
    }
    const ok = loginWithCredentials(loginEmail, loginPassword);
    if (ok) {
      onSuccess();
    } else {
      setErrorMsg('Invalid email or password. Try one of the Demo Mode quick-sign-in roles below.');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (name.trim().length < 3) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 11) {
      setErrorMsg('Please enter a valid Pakistani mobile number (e.g., +92 300-1234567).');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    const ok = registerPatient({
      name,
      email,
      phone,
      city,
      age: Math.max(1, Number(age) || 30),
      bloodGroup,
      allergies,
      password,
    });
    if (ok) {
      onSuccess();
    }
  };

  const handleDemoSwitch = (role: UserRole) => {
    switchDemoRole(role);
    onSuccess();
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'login'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            New Patient Registration
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Sign in to MediConnect AI</h1>
              <p className="text-sm text-slate-600 mt-1">
                Access your appointments, live clinic queue tokens, and medical records vault.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors"
            >
              <Lock className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Create Patient Health Profile</h1>
              <p className="text-sm text-slate-600 mt-1">
                Register once to avoid manual paper forms at partner hospitals across Pakistan.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Ayesha Malik"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ayesha@example.pk"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300-1234567"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
                <input
                  type="number"
                  min={1}
                  max={115}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Known Drug Allergies (Optional)
              </label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="e.g., Penicillin, Sulfa drugs, or None"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Create Password (min. 6 characters)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Patient Account</span>
            </button>
          </form>
        )}
      </div>

      {/* Demo Mode Switcher Panel */}
      <aside className="lg:col-span-5 bg-sky-50/70 border border-sky-200 rounded-2xl p-6 space-y-5">
        <div>
          <p className="text-xs font-semibold text-teal-800">Functional Demo Mode</p>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            Instant Role-Based Prototype Access
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Firebase backend was skipped for this session, so MediConnect AI runs in a fully interactive local Demo Mode with fictional sample data and browser persistence. Switch portals anytime:
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => handleDemoSwitch('patient')}
            className="w-full text-left p-4 rounded-xl bg-white border border-slate-200 hover:border-teal-400 transition-colors flex items-start gap-3"
          >
            <UserCheck className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-slate-900">Patient Portal · Zainab Raza</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Book slots, view token T-03 wait time, upload lab reports, and use Gemini AI.
              </p>
              <p className="text-[11px] font-mono text-slate-500 mt-1">
                zainab.raza@example.pk / password123
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleDemoSwitch('doctor')}
            className="w-full text-left p-4 rounded-xl bg-white border border-slate-200 hover:border-sky-400 transition-colors flex items-start gap-3"
          >
            <Stethoscope className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-slate-900">Doctor Portal · Dr. Anam Khan</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Advance live OPD queue, set clinic delays, review patient history, and issue prescriptions.
              </p>
              <p className="text-[11px] font-mono text-slate-500 mt-1">
                dr.anam@mediconnect.pk / password123
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleDemoSwitch('admin')}
            className="w-full text-left p-4 rounded-xl bg-white border border-slate-200 hover:border-teal-400 transition-colors flex items-start gap-3"
          >
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-slate-900">Hospital Admin · Imran Qureshi</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Monitor daily appointments, manage doctors/fees, check in walk-ins, and oversee queues.
              </p>
              <p className="text-[11px] font-mono text-slate-500 mt-1">
                admin@mediconnect.pk / password123
              </p>
            </div>
          </button>
        </div>
      </aside>
    </section>
  );
}
