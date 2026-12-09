import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { AppointmentStatus, AvailabilityStatus } from '../types';

export function DoctorAvailabilityLabel({
  status,
  delayMinutes,
}: {
  status: AvailabilityStatus;
  delayMinutes?: number;
}) {
  if (status === 'in-clinic') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
        <span>In Clinic · On Time</span>
      </span>
    );
  }
  if (status === 'delayed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>Running +{delayMinutes || 15}m Late</span>
      </span>
    );
  }
  if (status === 'in-surgery') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap">
        <Stethoscope className="w-3.5 h-3.5 text-sky-600 shrink-0" />
        <span>In Procedure · Delayed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      <span>On Leave Today</span>
    </span>
  );
}

export function AppointmentStatusLabel({ status }: { status: AppointmentStatus }) {
  switch (status) {
    case 'confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <span>Confirmed</span>
        </span>
      );
    case 'checked-in':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Checked In</span>
        </span>
      );
    case 'in-consultation':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 whitespace-nowrap">
          <Stethoscope className="w-3.5 h-3.5 text-teal-600 shrink-0" />
          <span>In Consultation</span>
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Completed</span>
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span>Cancelled</span>
        </span>
      );
  }
}

export function DoctorAvatar({
  name,
  photoUrl,
  size = 'md',
}: {
  name: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [imgError, setImgError] = useState(false);

  const initials = name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const sizeClasses =
    size === 'sm'
      ? 'w-11 h-11 text-sm'
      : size === 'lg'
        ? 'w-20 h-20 text-xl'
        : 'w-14 h-14 text-base';

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClasses} rounded-xl object-cover border border-slate-200 bg-sky-50 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses} rounded-xl bg-gradient-to-br from-sky-50 to-teal-50 border border-sky-200 text-teal-800 font-display font-bold flex items-center justify-center shrink-0`}
      aria-label={name}
    >
      {initials || 'DR'}
    </div>
  );
}
