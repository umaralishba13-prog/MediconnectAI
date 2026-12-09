import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { getTodayIso } from '../data/seedData';
import { MedicalRecord, RecordCategory } from '../types';

const RECORD_CATEGORIES: RecordCategory[] = [
  'Prescription',
  'Lab Report',
  'Imaging / Scan',
  'Discharge Summary',
];

export function MedicalRecordsVault() {
  const {
    currentUser,
    users,
    records,
    appointments,
    uploadMedicalRecord,
    deleteMedicalRecord,
    showToast,
  } = useMediConnect();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<MedicalRecord | null>(null);

  // Upload form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RecordCategory>('Prescription');
  const [recordDate, setRecordDate] = useState(getTodayIso());
  const [doctorName, setDoctorName] = useState('');
  const [hospitalOrLab, setHospitalOrLab] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [targetPatientId, setTargetPatientId] = useState('pat-zainab-raza');
  const [fileMeta, setFileMeta] = useState<{
    fileName: string;
    fileType: string;
    fileSizeKb: number;
    fileDataUrl: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState('');

  // Role-based access filtering to protect patient privacy
  const accessibleRecords = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'patient') {
      return records.filter((r) => r.patientId === currentUser.id);
    }
    if (currentUser.role === 'doctor') {
      const doctorPatientIds = new Set(
        appointments
          .filter((a) => a.doctorId === currentUser.doctorId && a.status !== 'cancelled')
          .map((a) => a.patientId)
      );
      return records.filter((r) => doctorPatientIds.has(r.patientId));
    }
    // Admin sees records list for clinic audit (notes masked unless authorized)
    return records;
  }, [currentUser, records, appointments]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accessibleRecords.filter((rec) => {
      if (selectedCategory !== 'All' && rec.category !== selectedCategory) return false;
      if (q) {
        const hay =
          `${rec.title} ${rec.doctorName} ${rec.hospitalOrLab} ${rec.summaryNotes} ${rec.patientName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accessibleRecords, selectedCategory, searchQuery]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = 2.5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setUploadError('File exceeds 2.5 MB demo storage limit. Please choose a smaller scan or PDF.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileMeta({
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
        fileDataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');

    if (!title.trim() || title.trim().length < 3) {
      setUploadError('Please enter a descriptive record title (e.g., Chughtai Lab CBC Report).');
      return;
    }
    if (!doctorName.trim() && currentUser?.role !== 'doctor') {
      setUploadError('Please specify the prescribing doctor or lab reference.');
      return;
    }
    if (!summaryNotes.trim()) {
      setUploadError('Please add brief notes or test values so the record is searchable during visits.');
      return;
    }

    uploadMedicalRecord({
      patientId:
        currentUser?.role === 'patient'
          ? currentUser.id
          : targetPatientId,
      title,
      category,
      recordDate,
      doctorName: doctorName.trim() || currentUser?.name || 'Attending Physician',
      hospitalOrLab: hospitalOrLab.trim() || 'MediConnect Partner Clinic',
      summaryNotes,
      fileName: fileMeta?.fileName || `${category.toLowerCase().replace(/[^a-z]/g, '_')}.txt`,
      fileType: fileMeta?.fileType || 'text/plain',
      fileSizeKb: fileMeta?.fileSizeKb || 2,
      fileDataUrl: fileMeta?.fileDataUrl,
    });

    setTitle('');
    setDoctorName('');
    setHospitalOrLab('');
    setSummaryNotes('');
    setFileMeta(null);
    setShowUploadForm(false);
  };

  const handleDownload = (rec: MedicalRecord) => {
    if (rec.fileDataUrl) {
      const a = document.createElement('a');
      a.href = rec.fileDataUrl;
      a.download = rec.fileName || `${rec.title}.pdf`;
      a.click();
      return;
    }
    const content = [
      `MEDICONNECT AI — CLINICAL RECORD SUMMARY`,
      `Title: ${rec.title}`,
      `Category: ${rec.category}`,
      `Patient: ${rec.patientName}`,
      `Date: ${rec.recordDate}`,
      `Doctor / Lab: ${rec.doctorName} (${rec.hospitalOrLab})`,
      ``,
      `Notes:`,
      rec.summaryNotes,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = rec.fileName || `${rec.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', 'Record downloaded', rec.fileName || rec.title);
  };

  if (!currentUser) {
    return (
      <section className="max-w-4xl mx-auto px-4 py-16 text-center space-y-3">
        <Lock className="w-8 h-8 text-teal-600 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Sign in to access Medical Records</h2>
        <p className="text-sm text-slate-600">
          Patient prescriptions, lab reports, and imaging scans are protected by role-based access control.
        </p>
      </section>
    );
  }

  const patientUsers = users.filter((u) => u.role === 'patient');

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Private Role-Protected Health Vault</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            Medical Records, Prescriptions & Lab Reports
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {currentUser.role === 'patient'
              ? 'Keep every paper prescription, Chughtai/Aga Khan lab report, and scan organized in one place for every clinic visit.'
              : currentUser.role === 'doctor'
                ? 'Review organized medical records shared by patients booked in your OPD schedule, or issue a digital prescription.'
                : 'Audit clinic record organization across facilities while clinical notes remain privacy-protected.'}
          </p>
        </div>

        {(currentUser.role === 'patient' || currentUser.role === 'doctor') && (
          <button
            type="button"
            onClick={() => setShowUploadForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>
              {currentUser.role === 'doctor' ? 'Issue Digital Prescription' : 'Upload Report / Prescription'}
            </span>
          </button>
        )}
      </div>

      {/* Upload / Issue Form */}
      {showUploadForm && (
        <form
          onSubmit={handleSaveRecord}
          className="bg-white border border-teal-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              {currentUser.role === 'doctor'
                ? 'Issue Digital Prescription to Patient Vault'
                : 'Upload Prescription or Diagnostic Report'}
            </h2>
            <button
              type="button"
              onClick={() => setShowUploadForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentUser.role === 'doctor' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Patient
                </label>
                <select
                  value={targetPatientId}
                  onChange={(e) => setTargetPatientId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {patientUsers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.city})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Record Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Cardiology OPD Prescription or HbA1c Report"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecordCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {RECORD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Record Date
              </label>
              <input
                type="date"
                value={recordDate}
                onChange={(e) => setRecordDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Doctor / Issuing Clinician
              </label>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder={currentUser.role === 'doctor' ? currentUser.name : 'e.g., Dr. Anam Khan'}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Hospital or Diagnostic Lab
              </label>
              <input
                type="text"
                value={hospitalOrLab}
                onChange={(e) => setHospitalOrLab(e.target.value)}
                placeholder="e.g., Chughtai Lab / Shifa OPD"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Clinical Summary / Key Values / Instructions
            </label>
            <textarea
              rows={3}
              value={summaryNotes}
              onChange={(e) => setSummaryNotes(e.target.value)}
              placeholder="Summarize key medicines, lab values, or follow-up instructions..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 px-3.5 py-2 border border-dashed border-sky-300 bg-sky-50/50 rounded-lg cursor-pointer hover:bg-sky-50 text-xs font-medium text-sky-900">
              <Upload className="w-4 h-4 text-sky-600" />
              <span>
                {fileMeta
                  ? `Attached: ${fileMeta.fileName} (${fileMeta.fileSizeKb} KB)`
                  : 'Attach Scan / PDF / Photo (max 2.5 MB)'}
              </span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.pdf,.txt"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowUploadForm(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700"
              >
                Save to Vault
              </button>
            </div>
          </div>

          {uploadError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
              {uploadError}
            </p>
          )}
        </form>
      )}

      {/* Search & Category Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search prescriptions, lab names, HbA1c, doctor..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {['All', ...RECORD_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-sky-100 text-sky-900 border border-sky-300'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Records List */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-base font-semibold text-slate-900">No medical records found</p>
          <p className="text-sm text-slate-500">
            Upload your past prescriptions or lab reports so your specialist has your complete medical history.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRecords.map((rec) => {
            const isAdminPrivacyMasked = currentUser.role === 'admin';
            return (
              <article
                key={rec.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium text-teal-700">{rec.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{rec.recordDate}</span>
                        {rec.fileSizeKb && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{rec.fileSizeKb} KB</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-1">{rec.title}</h3>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600">
                    Patient: <span className="font-medium text-slate-800">{rec.patientName}</span> ·{' '}
                    {rec.doctorName} · {rec.hospitalOrLab}
                  </p>

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {isAdminPrivacyMasked
                      ? 'Clinical notes protected under patient privacy policy (visible only to patient & attending physician).'
                      : rec.summaryNotes}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-slate-500 truncate">
                    {rec.fileName || 'digital_summary.txt'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isAdminPrivacyMasked && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewRecord(rec)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(rec)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </>
                    )}
                    {currentUser.role === 'patient' && (
                      <button
                        type="button"
                        onClick={() => deleteMedicalRecord(rec.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        aria-label={`Delete ${rec.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewRecord && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-sky-50/40">
              <div>
                <p className="text-xs font-medium text-teal-700">
                  {previewRecord.category} · {previewRecord.recordDate}
                </p>
                <h3 className="text-base font-bold text-slate-900">{previewRecord.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  <span className="font-semibold text-slate-800">Patient:</span> {previewRecord.patientName}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Clinician / Source:</span> {previewRecord.doctorName} ({previewRecord.hospitalOrLab})
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {previewRecord.summaryNotes}
              </div>
              {previewRecord.fileDataUrl && previewRecord.fileType?.startsWith('image/') && (
                <img
                  src={previewRecord.fileDataUrl}
                  alt={previewRecord.title}
                  className="w-full max-h-96 object-contain rounded-xl border border-slate-200 bg-slate-50"
                />
              )}
              {previewRecord.fileDataUrl && previewRecord.fileType === 'application/pdf' && (
                <iframe
                  title={previewRecord.title}
                  src={previewRecord.fileDataUrl}
                  className="w-full h-96 rounded-xl border border-slate-200"
                />
              )}
            </div>
            <div className="px-6 py-3 border-t border-slate-200 flex justify-end gap-2 bg-slate-50/60">
              <button
                type="button"
                onClick={() => handleDownload(previewRecord)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Copy</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
