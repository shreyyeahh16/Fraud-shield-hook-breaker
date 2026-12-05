import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  OctagonAlert,
  Phone,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CheckResult } from '../lib/localRuleEngine';
import { TRUSTED_CONTACTS } from '../lib/scamData';

interface ResultPanelProps {
  result: CheckResult;
  usedFallback: boolean;
  fallbackMessage?: string;
  onCheckAgain: () => void;
}

export function ResultPanel({
  result,
  usedFallback,
  fallbackMessage,
  onCheckAgain,
}: ResultPanelProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const supportsSpeech =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (supportsSpeech) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supportsSpeech]);

  const handleReadAloud = () => {
    if (!supportsSpeech) {
      setSpeechNotice('Read out loud is not supported on this browser.');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(result.calmScriptToSay);
      utterance.lang = 'en-IN';
      utterance.rate = 0.92;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeechNotice('Could not play audio on this device.');
      };
      setSpeechNotice(null);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
      setSpeechNotice('Could not play audio on this device.');
    }
  };

  const verdictConfig =
    result.riskLevel === 'HIGH_RISK'
      ? {
          heading: 'High risk. Stop and verify.',
          containerClass: 'border-2 border-red-700 bg-red-50 text-red-950',
          iconWrapClass: 'bg-red-700 text-white',
          Icon: OctagonAlert,
        }
      : result.riskLevel === 'SUSPICIOUS'
        ? {
            heading: 'Suspicious. Slow down and verify.',
            containerClass: 'border-2 border-amber-700 bg-amber-50 text-amber-950',
            iconWrapClass: 'bg-amber-700 text-white',
            Icon: AlertTriangle,
          }
        : {
            heading: 'Not clear. Verify before you act.',
            containerClass: 'border-2 border-slate-600 bg-slate-100 text-slate-900',
            iconWrapClass: 'bg-slate-700 text-white',
            Icon: HelpCircle,
          };

  const VerdictIcon = verdictConfig.Icon;

  const whatsappText = encodeURIComponent(
    `Family safety alert: I just got a suspicious call or message (${verdictConfig.heading}). ${result.whyItIsDangerous} Let us always check by calling each other on our saved numbers first.`
  );
  const whatsappUrl = `https://wa.me/?text=${whatsappText}`;

  return (
    <div className="space-y-6" aria-live="polite">
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-slate-300 bg-white px-5 py-3.5 text-slate-800"
      >
        <p className="text-[0.95rem] font-bold text-slate-900">
          {usedFallback ? 'Checked with basic offline rules' : 'Checked with AI'}
        </p>
        {usedFallback && fallbackMessage && (
          <p className="mt-0.5 text-[0.9rem] text-slate-700">{fallbackMessage}</p>
        )}
      </div>

      {/* Huge Verdict Card */}
      <section
        aria-labelledby="result-verdict-heading"
        className={`rounded-3xl p-6 sm:p-8 shadow-sm ${verdictConfig.containerClass}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${verdictConfig.iconWrapClass}`}
          >
            <VerdictIcon className="h-9 w-9" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2
              id="result-verdict-heading"
              className="text-[1.5rem] sm:text-[1.75rem] font-extrabold leading-tight"
            >
              {verdictConfig.heading}
            </h2>
            <p className="font-semibold opacity-90">{result.plainVerdict}</p>
          </div>
        </div>
      </section>

      {/* Tactics Detected */}
      <section aria-labelledby="tactics-heading" className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 space-y-4">
        <h3 id="tactics-heading" className="text-[1.2rem] font-bold text-slate-900">
          Hook tricks spotted
        </h3>
        <ul className="flex flex-wrap gap-3" aria-label="Detected scam tactics">
          {result.hookTacticsDetected.map((tactic) => (
            <li
              key={tactic}
              className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 font-semibold text-slate-900"
            >
              {tactic}
            </li>
          ))}
        </ul>
      </section>

      {/* Why this is dangerous */}
      <section aria-labelledby="why-dangerous-heading" className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 space-y-3">
        <h3 id="why-dangerous-heading" className="text-[1.2rem] font-bold text-slate-900">
          Why this is dangerous
        </h3>
        <p className="text-slate-800 leading-relaxed">{result.whyItIsDangerous}</p>
      </section>

      {/* Do this right now */}
      <section aria-labelledby="do-now-heading" className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 space-y-4">
        <h3 id="do-now-heading" className="text-[1.2rem] font-bold text-slate-900">
          Do this right now
        </h3>
        <ol className="space-y-3" aria-label="Recommended immediate actions">
          {result.doRightNow.map((step, index) => (
            <li
              key={`${index}-${step}`}
              aria-label={`Step ${index + 1}: ${step}`}
              className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-bold text-white tabular-nums">
                {index + 1}
              </span>
              <span className="pt-0.5 font-medium text-slate-900">
                <span className="font-bold text-slate-950">Step {index + 1}: </span>
                {step}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Say this to end the call */}
      <section aria-labelledby="script-heading" className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 space-y-4">
        <h3 id="script-heading" className="text-[1.2rem] font-bold text-slate-900">
          Say this to end the call
        </h3>
        <blockquote className="rounded-2xl border border-slate-300 bg-slate-50 p-5 sm:p-6 text-[1.15rem] font-semibold leading-relaxed text-slate-950">
          &ldquo;{result.calmScriptToSay}&rdquo;
        </blockquote>

        {supportsSpeech && (
          <button
            type="button"
            onClick={handleReadAloud}
            aria-pressed={isSpeaking}
            aria-label={isSpeaking ? 'Stop reading script aloud' : 'Read out loud'}
            className="flex min-h-[56px] w-full sm:w-auto items-center justify-center gap-3 rounded-2xl border-2 border-[#0f4c81] bg-white px-6 py-3 font-bold text-[#0f4c81] transition-colors hover:bg-sky-50 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
          >
            {isSpeaking ? (
              <>
                <VolumeX className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span>Stop reading</span>
              </>
            ) : (
              <>
                <Volume2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span>Read out loud</span>
              </>
            )}
          </button>
        )}

        {speechNotice && (
          <p className="text-slate-700" role="status">
            {speechNotice}
          </p>
        )}
      </section>

      {/* Action Buttons */}
      <section aria-label="Help and reporting actions" className="space-y-3 pt-1">
        <a
          href={`tel:${TRUSTED_CONTACTS.helplineNumber}`}
          aria-label="Call 1930 National Cyber Crime Helpline"
          className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl bg-[#0f4c81] px-6 py-4 font-bold text-white transition-colors hover:bg-[#0c3d68] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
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

        <a
          href={TRUSTED_CONTACTS.chakshuUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Report this number on Chakshu portal in a new tab"
          className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl border-2 border-slate-400 bg-white px-6 py-4 font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
        >
          <ExternalLink className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>Report this number on Chakshu</span>
        </a>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Send a warning to my family on WhatsApp in a new tab"
          className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl border-2 border-emerald-800 bg-emerald-50 px-6 py-4 font-bold text-emerald-950 transition-colors hover:bg-emerald-100 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
        >
          <MessageCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>Send a warning to my family</span>
        </a>

        <button
          type="button"
          onClick={onCheckAgain}
          aria-label="Check again for another call or message"
          className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl border border-slate-300 bg-slate-100 px-6 py-4 font-bold text-slate-900 transition-colors hover:bg-slate-200 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
        >
          <RotateCcw className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>Check again</span>
        </button>
      </section>
    </div>
  );
}
