import { useMemo, useState } from 'react';
import {
  Building2,
  CalendarPlus,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { MEDICAL_SPECIALTIES, PAKISTAN_CITIES, getTodayIso } from '../data/seedData';
import { Doctor } from '../types';
import { DoctorAvailabilityLabel, DoctorAvatar } from './StatusText';

interface DoctorDirectoryProps {
  onSelectDoctorToBook: (doctor: Doctor) => void;
  onViewQueueForDoctor: (doctorId: string) => void;
}

export function DoctorDirectory({
  onSelectDoctorToBook,
  onViewQueueForDoctor,
}: DoctorDirectoryProps) {
  const { doctors, getBookedSlotsForDoctorDate, getEstimatedWaitMinutes } = useMediConnect();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('All Specialties');
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [onlyAvailableToday, setOnlyAvailableToday] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'fee-low' | 'wait-low'>('rating');

  const today = getTodayIso();

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = doctors.filter((doc) => {
      if (selectedSpecialty !== 'All Specialties' && doc.specialty !== selectedSpecialty) {
        return false;
      }
      if (selectedCity !== 'All Cities' && doc.city !== selectedCity) {
        return false;
      }
      if (onlyAvailableToday && doc.availabilityStatus === 'on-leave') {
        return false;
      }
      if (q) {
        const haystack =
          `${doc.name} ${doc.specialty} ${doc.hospital} ${doc.city} ${doc.bio} ${doc.qualifications}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'fee-low') return a.feePkr - b.feePkr;
      if (sortBy === 'wait-low') {
        return getEstimatedWaitMinutes(a.id, today) - getEstimatedWaitMinutes(b.id, today);
      }
      return b.rating - a.rating;
    });
  }, [doctors, searchQuery, selectedSpecialty, selectedCity, onlyAvailableToday, sortBy, today, getEstimatedWaitMinutes]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700">Verified Specialist Directory</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            Find & Book PMDC-Verified Doctors Across Pakistan
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Check real-time clinic availability, transparent consultation fees in PKR, and live estimated wait times before leaving home.
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          Showing {filteredDoctors.length} of {doctors.length} specialists
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctor name, hospital, symptom, or specialty..."
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by City"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            >
              {PAKISTAN_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort specialists"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'rating' | 'fee-low' | 'wait-low')}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            >
              <option value="rating">Highest Rated</option>
              <option value="wait-low">Shortest Wait</option>
              <option value="fee-low">Lowest Fee</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center">
            <button
              type="button"
              onClick={() => setOnlyAvailableToday((v) => !v)}
              className={`w-full py-2.5 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                onlyAvailableToday
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              In Clinic Today
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {MEDICAL_SPECIALTIES.map((spec) => {
            const active = selectedSpecialty === spec;
            return (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpecialty(spec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-100 text-sky-900 border border-sky-300'
                    : 'bg-slate-50 text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {spec}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid */}
      {filteredDoctors.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">No specialists matched your current filters</p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try clearing the city or specialty filter, or search for a general physician under Internal Medicine.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCity('All Cities');
              setSelectedSpecialty('All Specialties');
              setOnlyAvailableToday(false);
            }}
            className="px-4 py-2 text-sm font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredDoctors.map((doc) => {
            const bookedToday = getBookedSlotsForDoctorDate(doc.id, today);
            const openSlotsToday = doc.slots.filter((s) => !bookedToday.includes(s));
            const estWait = getEstimatedWaitMinutes(doc.id, today);

            return (
              <article
                key={doc.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-sky-300 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <DoctorAvatar name={doc.name} photoUrl={doc.photoUrl} size="lg" />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-bold text-slate-900 leading-snug">
                            {doc.name}
                          </h2>
                          <p className="text-sm font-medium text-teal-700">
                            {doc.specialty} · {doc.experienceYears} yrs exp
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                            PKR {doc.feePkr.toLocaleString()}
                          </p>
                          <p className="text-xs text-slate-500 inline-flex items-center gap-1 justify-end tabular-nums">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                            <span>{doc.rating.toFixed(1)}</span>
                            <span>({doc.reviewCount})</span>
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 mt-1">{doc.qualifications}</p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {doc.hospital}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {doc.city}
                        </span>
                        {doc.verified && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                              <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
                              {doc.pmdcNumber}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">{doc.bio}</p>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <DoctorAvailabilityLabel
                        status={doc.availabilityStatus}
                        delayMinutes={doc.delayMinutes}
                      />
                      <p className="text-xs text-slate-500">{doc.statusNote}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Current Est. Wait</p>
                      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-teal-600" />
                        <span>
                          {doc.availabilityStatus === 'on-leave'
                            ? 'Tomorrow'
                            : `~${estWait} mins`}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-600 tabular-nums">
                    {doc.availabilityStatus === 'on-leave'
                      ? `${doc.slots.length} slots open tomorrow`
                      : openSlotsToday.length > 0
                        ? `Next slot today: ${openSlotsToday[0]} (${openSlotsToday.length} open)`
                        : 'Today full · Tomorrow open'}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewQueueForDoctor(doc.id)}
                      className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                    >
                      Live Queue
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectDoctorToBook(doc)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Book Slot</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
