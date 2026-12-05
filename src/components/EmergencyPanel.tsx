import { ArrowLeft, ExternalLink, Phone, ShieldAlert } from 'lucide-react';
import { EMERGENCY_STEPS, TRUSTED_CONTACTS } from '../lib/scamData';

interface EmergencyStepsListProps {
  compact?: boolean;
}

/**
 * Renders the ordered emergency recovery steps as plain, labeled HTML list items.
 */
export function EmergencyStepsList({ compact = false }: EmergencyStepsListProps) {
  return (
    <ol
      className={compact ? 'space-y-3' : 'space-y-4'}
      aria-label="Five urgent recovery steps"
    >
      {EMERGENCY_STEPS.map((step, index) => (
        <li
          key={step}
          aria-label={`Step ${index + 1}: ${step}`}
          className={
            compact
              ? 'flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50/60 p-4 text-slate-900'
              : 'flex items-start gap-4 rounded-2xl border border-red-200 bg-white p-4 sm:p-5'
          }
        >
          <span
            className={
              compact
                ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-700 text-[0.9rem] font-bold text-white tabular-nums'
                : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-700 font-bold text-white tabular-nums'
            }
          >
            {index + 1}
          </span>
          <span className={compact ? 'pt-0.5 font-medium' : 'pt-1 font-medium text-slate-900'}>
            <span className="font-bold text-red-900">Step {index + 1}: </span>
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}

interface EmergencyPanelProps {
  onBack: () => void;
}

export function EmergencyPanel({ onBack }: EmergencyPanelProps) {
  return (
    <section
      aria-labelledby="emergency-heading"
      aria-live="polite"
      className="rounded-3xl border-2 border-red-700 bg-red-50 p-6 sm:p-8 shadow-sm space-y-6"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-red-700 text-white">
          <ShieldAlert className="h-8 w-8" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-red-800">Urgent recovery steps</p>
          <h2 id="emergency-heading" className="text-[1.4rem] sm:text-[1.65rem] font-bold leading-snug text-red-950">
            Don&apos;t panic. Act in the next hour.
          </h2>
        </div>
      </div>

      <p className="text-slate-900">
        Acting quickly gives your bank and cyber police the best chance to freeze the money. Follow these five steps in order:
      </p>

      <EmergencyStepsList />

      <div className="space-y-3 pt-2">
        <a
          href={`tel:${TRUSTED_CONTACTS.helplineNumber}`}
          aria-label="Call 1930 National Cyber Crime Helpline"
          className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl bg-red-700 px-6 py-4 font-bold text-white transition-colors hover:bg-red-800 active:scale-[0.99] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
        >
          <Phone className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>Call 1930</span>
        </a>

        <a
          href={TRUSTED_CONTACTS.cybercrimeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open cybercrime.gov.in reporting portal in a new tab"
          className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl border-2 border-slate-900 bg-white px-6 py-4 font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
        >
          <ExternalLink className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>Open cybercrime.gov.in</span>
        </a>

        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Check Now screen"
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
        >
          <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>Back to Check Now</span>
        </button>
      </div>
    </section>
  );
}
