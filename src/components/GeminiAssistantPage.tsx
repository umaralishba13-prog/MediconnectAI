import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  ClipboardList,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';
import { Appointment, PrepGuide } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const STARTER_QUESTIONS = [
  'Explain common CBC, HbA1c, and Lipid Profile lab terms in simple words.',
  'How do I know whether to book a Neurologist or an Orthopedic specialist for neck pain and dizziness?',
  'What questions and documents should I bring to a Cardiology appointment for high blood pressure?',
  'What does "fasting lipid profile" mean and how should I prepare before giving the blood sample?',
];

export function GeminiAssistantPage({
  prepAppointment,
  onClearPrepAppointment,
}: {
  prepAppointment?: Appointment | null;
  onClearPrepAppointment?: () => void;
}) {
  const { geminiConfigured } = useMediConnect();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: 'Assalam-o-Alaikum. I am the MediConnect AI Health Information Assistant. Ask me to explain medical terms or lab test names, compare which specialist fits your concern, or help you prepare questions for an upcoming clinic visit. Please note: I do not diagnose conditions or prescribe medicines.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState('');

  // Pre-Consultation Prep Guide state
  const [prepSpecialty, setPrepSpecialty] = useState(prepAppointment?.specialty || 'Cardiology');
  const [prepDoctorName, setPrepDoctorName] = useState(prepAppointment?.doctorName || 'Dr. Anam Khan');
  const [prepReason, setPrepReason] = useState(
    prepAppointment?.reason || 'Occasional palpitations and morning blood pressure check'
  );
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepError, setPrepError] = useState('');
  const [prepGuide, setPrepGuide] = useState<PrepGuide | null>(null);

  useEffect(() => {
    if (prepAppointment) {
      setPrepSpecialty(prepAppointment.specialty);
      setPrepDoctorName(prepAppointment.doctorName);
      setPrepReason(prepAppointment.reason);
      handleGeneratePrep(
        prepAppointment.specialty,
        prepAppointment.doctorName,
        prepAppointment.reason
      );
    }
  }, [prepAppointment]);

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    setChatError('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          contextNote: prepAppointment
            ? `Patient has an upcoming ${prepAppointment.specialty} appointment with ${prepAppointment.doctorName} for: ${prepAppointment.reason}`
            : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data?.error || 'Unable to get a response from Gemini AI.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
        },
      ]);
    } catch {
      setChatError('Network error while connecting to the Gemini Health Assistant.');
    } finally {
      setIsSending(false);
    }
  };

  const handleGeneratePrep = async (
    specialtyArg = prepSpecialty,
    doctorArg = prepDoctorName,
    reasonArg = prepReason
  ) => {
    if (!reasonArg.trim()) {
      setPrepError('Please describe the reason for your upcoming consultation.');
      return;
    }
    setPrepError('');
    setPrepLoading(true);
    try {
      const res = await fetch('/api/ai/prep-checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          specialty: specialtyArg,
          doctorName: doctorArg,
          reason: reasonArg,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPrepError(data?.error || 'Failed to generate consultation checklist.');
        return;
      }
      setPrepGuide(data as PrepGuide);
    } catch {
      setPrepError('Network error while generating your consultation preparation checklist.');
    } finally {
      setPrepLoading(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Powered by Google Gemini AI</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            Health Information & Consultation Prep Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Understand lab terminology, clarify which medical specialty fits your need, and prepare organized questions before meeting your doctor.
          </p>
        </div>

        {prepAppointment && onClearPrepAppointment && (
          <button
            type="button"
            onClick={onClearPrepAppointment}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline self-start md:self-auto"
          >
            Clear linked appointment context
          </button>
        )}
      </div>

      {/* Clinical Boundary Notice */}
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 leading-relaxed">
          <span className="font-semibold text-slate-900">Medical Safety Boundary:</span>{' '}
          MediConnect AI provides educational health information and visit preparation only. It does{' '}
          <span className="font-semibold">not</span> diagnose diseases, interpret personal test results as clinical diagnoses, or prescribe medicines. For emergencies (chest pain, breathing difficulty, sudden weakness), call <span className="font-mono font-semibold">1122</span> or visit the nearest hospital ER immediately.
          {geminiConfigured === false && (
            <span className="block mt-1 text-amber-800 font-medium">
              Note: Server GEMINI_API_KEY is currently not configured in environment secrets; AI requests will report configuration status.
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Q&A Chat */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-600" />
              <h2 className="text-sm font-bold text-slate-900">Ask a General Health Question</h2>
            </div>
            <span className="text-xs text-slate-500">Non-diagnostic</span>
          </div>

          {/* Starter Prompts */}
          <div className="px-5 py-3 border-b border-slate-100 bg-sky-50/30 flex flex-wrap gap-2">
            {STARTER_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                disabled={isSending}
                className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-teal-400 hover:text-teal-800 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-4 h-[410px] overflow-y-auto">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-xl px-4 py-3 text-xs text-slate-500 bg-slate-50 border border-slate-200">
                  MediConnect AI is reviewing your question...
                </div>
              </div>
            )}
          </div>

          {chatError && (
            <div className="mx-5 mb-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{chatError}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-4 border-t border-slate-200 flex items-center gap-2 bg-white"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about medical terms, lab reports, or preparing for a visit..."
              className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50 transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Ask</span>
            </button>
          </form>
        </div>

        {/* Right: Structured Consultation Prep Checklist */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <ClipboardList className="w-4 h-4 text-sky-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Consultation Preparation Builder
            </h2>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Specialty
                </label>
                <input
                  type="text"
                  value={prepSpecialty}
                  onChange={(e) => setPrepSpecialty(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Doctor Name (Optional)
                </label>
                <input
                  type="text"
                  value={prepDoctorName}
                  onChange={(e) => setPrepDoctorName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Visit
              </label>
              <textarea
                rows={2}
                value={prepReason}
                onChange={(e) => setPrepReason(e.target.value)}
                placeholder="e.g., Follow-up for diabetes HbA1c review and fatigue"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <button
              type="button"
              onClick={() => handleGeneratePrep()}
              disabled={prepLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-50 transition-colors"
            >
              <CheckSquare className="w-4 h-4" />
              <span>{prepLoading ? 'Generating Checklist...' : 'Generate Visit Checklist'}</span>
            </button>
          </div>

          {prepError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {prepError}
            </div>
          )}

          {prepGuide && (
            <div className="pt-3 border-t border-slate-100 space-y-4 text-xs">
              <p className="text-slate-700 leading-relaxed">{prepGuide.summary}</p>

              <div>
                <h3 className="font-bold text-slate-900 mb-1.5">Questions to Ask Your Doctor</h3>
                <ul className="space-y-1 text-slate-700 list-disc pl-4">
                  {prepGuide.questionsToAsk.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 mb-1.5">Documents & Reports to Bring</h3>
                <ul className="space-y-1 text-slate-700 list-disc pl-4">
                  {prepGuide.documentsToBring.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 mb-1.5">Before You Leave Home</h3>
                <ul className="space-y-1 text-slate-700 list-disc pl-4">
                  {prepGuide.preparationTips.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                {prepGuide.safetyNote}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
