import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Loader2,
  Mic,
  MicOff,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { EmergencyPanel, EmergencyStepsList } from './components/EmergencyPanel';
import { LearnTricksTab } from './components/LearnTricksTab';
import { ResultPanel } from './components/ResultPanel';
import { ReviewerDemoCheck } from './components/ReviewerDemoCheck';
import type { CheckResult } from './lib/localRuleEngine';
import { evaluateLocally } from './lib/localRuleEngine';
import type { SampleScenario, TapCardOption } from './lib/scamData';
import { SAMPLE_SCENARIOS, TAP_CARD_OPTIONS } from './lib/scamData';

type ActiveTab = 'check' | 'learn';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('check');
  const [largeText, setLargeText] = useState(false);
  const [showEmergencyPanel, setShowEmergencyPanel] = useState(false);

  const [selectedCardIds, setSelectedCardIds] = useState<TapCardOption['id'][]>([]);
  const [callerText, setCallerText] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [checkOutput, setCheckOutput] = useState<{
    result: CheckResult;
    usedFallback: boolean;
    fallbackMessage?: string;
  } | null>(null);

  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micMessage, setMicMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [showDemoCheck, setShowDemoCheck] = useState(false);
  const mainTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSpeechSupported(getSpeechRecognitionConstructor() !== null);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.classList.add('text-scale-large');
    } else {
      root.classList.remove('text-scale-large');
    }
  }, [largeText]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const handleToggleSpeech = () => {
    if (isListening) {
      stopListening();
      return;
    }

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setSpeechSupported(false);
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const parts: string[] = [];
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result && result[0]?.transcript) {
            parts.push(result[0].transcript.trim());
          }
        }
        const spokenText = parts.join(' ').trim();
        if (spokenText) {
          setCallerText((prev) => (prev.trim() ? `${prev.trim()} ${spokenText}` : spokenText));
          setFormError(null);
          setMicMessage(null);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        recognitionRef.current = null;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicMessage('Microphone access was blocked. Please type what they said instead.');
        } else if (event.error === 'no-speech') {
          setMicMessage('No voice was heard. Tap to speak again or type below.');
        } else {
          setMicMessage('Voice input could not start. Please type what they said instead.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setMicMessage(null);
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setMicMessage('Voice input could not start. Please type what they said instead.');
    }
  };

  const toggleCard = (id: TapCardOption['id']) => {
    setFormError(null);
    setSelectedCardIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplySample = (sample: SampleScenario) => {
    stopListening();
    setSelectedCardIds([...sample.selectedCardIds]);
    setCallerText(sample.text);
    setFormError(null);
    setMicMessage(null);
  };

  const handleClearForm = () => {
    stopListening();
    setSelectedCardIds([]);
    setCallerText('');
    setFormError(null);
    setMicMessage(null);
  };

  const handleCheckNow = async (event: React.FormEvent) => {
    event.preventDefault();
    stopListening();

    const trimmedText = callerText.trim();
    if (selectedCardIds.length === 0 && trimmedText.length === 0) {
      setFormError('Please tap at least one box above or type what the caller said.');
      return;
    }

    setFormError(null);
    setIsChecking(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 16500);

    try {
      const response = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedCardIds,
          callerText: trimmedText,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as { error?: string };
        if (response.status === 400 && errorData.error) {
          setFormError(errorData.error);
          setIsChecking(false);
          return;
        }
        throw new Error('Server check unavailable');
      }

      const data = (await response.json()) as {
        result: CheckResult;
        usedFallback?: boolean;
        fallbackMessage?: string;
      };

      setCheckOutput({
        result: data.result,
        usedFallback: Boolean(data.usedFallback),
        fallbackMessage: data.fallbackMessage,
      });
      mainTopRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch {
      const localResult = evaluateLocally(selectedCardIds, trimmedText);
      setCheckOutput({
        result: localResult,
        usedFallback: true,
        fallbackMessage:
          'We used our fast built-in safety rules so you get an instant answer.',
      });
      mainTopRef.current?.scrollIntoView({ behavior: 'smooth' });
    } finally {
      clearTimeout(timeoutId);
      setIsChecking(false);
    }
  };

  const handleOpenEmergency = () => {
    stopListening();
    setActiveTab('check');
    setShowEmergencyPanel(true);
    mainTopRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-950">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-slate-950 focus:px-5 focus:py-3 focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto max-w-2xl px-4 py-5 sm:px-6 sm:py-8">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-4 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0f4c81] text-white">
              <ShieldCheck className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="text-[1.35rem] sm:text-[1.6rem] font-extrabold tracking-tight text-slate-950">
              Fraud Shield: Hook Breaker
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setLargeText((prev) => !prev)}
            aria-pressed={largeText}
            aria-label={
              largeText
                ? 'A+ Standard text: switch to standard text size'
                : 'A+ Larger text: make text larger'
            }
            className={`flex min-h-[56px] min-w-[64px] shrink-0 items-center justify-center gap-2 rounded-2xl border-2 px-4 font-extrabold transition-colors ${
              largeText
                ? 'border-[#0f4c81] bg-[#0f4c81] text-white'
                : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>A+</span>
            <span className="text-[0.85rem] font-bold">
              {largeText ? 'Standard text' : 'Larger text'}
            </span>
          </button>
        </header>

        {/* Two Main Tabs */}
        <nav aria-label="Main sections" className="pb-6">
          <div
            role="tablist"
            aria-label="Fraud Shield sections"
            className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-2"
          >
            <button
              type="button"
              role="tab"
              id="tab-check"
              aria-label="Check Now"
              aria-selected={activeTab === 'check'}
              aria-controls="panel-check"
              onClick={() => {
                setActiveTab('check');
              }}
              className={`min-h-[56px] rounded-xl px-4 py-3 font-bold transition-colors ${
                activeTab === 'check'
                  ? 'bg-[#0f4c81] text-white'
                  : 'bg-transparent text-slate-800 hover:bg-slate-100'
              }`}
            >
              Check Now
            </button>
            <button
              type="button"
              role="tab"
              id="tab-learn"
              aria-label="Learn the Tricks"
              aria-selected={activeTab === 'learn'}
              aria-controls="panel-learn"
              onClick={() => {
                stopListening();
                setActiveTab('learn');
              }}
              className={`min-h-[56px] rounded-xl px-4 py-3 font-bold transition-colors ${
                activeTab === 'learn'
                  ? 'bg-[#0f4c81] text-white'
                  : 'bg-transparent text-slate-800 hover:bg-slate-100'
              }`}
            >
              Learn the Tricks
            </button>
          </div>
        </nav>

        <main id="main-content" ref={mainTopRef} className="space-y-6">
          {/* Always-visible big red emergency button */}
          {!showEmergencyPanel && (
            <button
              type="button"
              onClick={handleOpenEmergency}
              aria-label="I already sent money or shared an OTP. Open urgent recovery steps."
              className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl bg-red-700 px-6 py-4 text-center font-bold text-white shadow-sm transition-colors hover:bg-red-800 active:scale-[0.99] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
            >
              <ShieldAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span>I already sent money or shared an OTP</span>
            </button>
          )}

          {activeTab === 'check' && (
            <div
              role="tabpanel"
              id="panel-check"
              aria-labelledby="tab-check"
              className="space-y-6"
            >
              {/* Top calm banner */}
              <div
                role="region"
                aria-label="Reassurance reminder"
                aria-live="polite"
                className="rounded-3xl border border-sky-200 bg-sky-50 p-5 sm:p-6 text-slate-950"
              >
                <p className="font-bold leading-snug text-sky-950">
                  You can hang up right now. Real police, banks and courts will never mind.
                </p>
              </div>

              {showEmergencyPanel ? (
                <EmergencyPanel onBack={() => setShowEmergencyPanel(false)} />
              ) : checkOutput ? (
                <ResultPanel
                  result={checkOutput.result}
                  usedFallback={checkOutput.usedFallback}
                  fallbackMessage={checkOutput.fallbackMessage}
                  onCheckAgain={() => {
                    setCheckOutput(null);
                    mainTopRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              ) : (
                <form onSubmit={handleCheckNow} noValidate className="space-y-7">
                  {/* Seven big tap cards */}
                  <section aria-labelledby="tap-cards-heading" className="space-y-4">
                    <h2
                      id="tap-cards-heading"
                      className="text-[1.35rem] sm:text-[1.5rem] font-bold leading-snug text-slate-950"
                    >
                      What is the caller or message doing? Tap all that apply.
                    </h2>

                    <div className="space-y-3" role="group" aria-labelledby="tap-cards-heading">
                      {TAP_CARD_OPTIONS.map((option) => {
                        const isSelected = selectedCardIds.includes(option.id);
                        return (
                          <button
                            key={option.id}
                            id={`scam-cue-${option.id}`}
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={option.label}
                            onClick={() => toggleCard(option.id)}
                            className={`flex min-h-[64px] w-full items-center gap-4 rounded-2xl border-2 px-5 py-4 text-left transition-colors focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81] ${
                              isSelected
                                ? 'border-[#0f4c81] bg-sky-50 text-slate-950'
                                : 'border-slate-300 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                            }`}
                          >
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${
                                isSelected
                                  ? 'border-[#0f4c81] bg-[#0f4c81] text-white'
                                  : 'border-slate-400 bg-white'
                              }`}
                              aria-hidden="true"
                            >
                              {isSelected && <Check className="h-5 w-5 stroke-[3]" />}
                            </span>
                            <span className="font-semibold leading-snug">
                              {option.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Optional text box + voice input */}
                  <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label
                        htmlFor="caller-text-input"
                        className="font-bold text-slate-950"
                      >
                        Or type what they said
                      </label>

                      {speechSupported && (
                        <button
                          type="button"
                          onClick={handleToggleSpeech}
                          aria-pressed={isListening}
                          aria-label={
                            isListening
                              ? 'Stop listening to voice input'
                              : 'Tap to speak what they said'
                          }
                          className={`flex min-h-[56px] items-center gap-2.5 rounded-xl border-2 px-5 py-3 font-bold transition-colors focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81] ${
                            isListening
                              ? 'border-red-700 bg-red-50 text-red-900'
                              : 'border-[#0f4c81] bg-sky-50 text-[#0f4c81] hover:bg-sky-100'
                          }`}
                        >
                          {isListening ? (
                            <>
                              <MicOff className="h-5 w-5 shrink-0" aria-hidden="true" />
                              <span>Stop listening</span>
                            </>
                          ) : (
                            <>
                              <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
                              <span>Tap to speak</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {isListening && (
                      <p role="status" aria-live="polite" className="font-semibold text-[#0f4c81]">
                        Listening now. Speak clearly in English…
                      </p>
                    )}

                    {micMessage && (
                      <p role="status" aria-live="polite" className="rounded-xl bg-amber-50 p-3 font-medium text-amber-950">
                        {micMessage}
                      </p>
                    )}

                    <textarea
                      id="caller-text-input"
                      aria-label="Or type what they said"
                      rows={4}
                      maxLength={2000}
                      value={callerText}
                      onChange={(e) => {
                        setCallerText(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="Example: They said I am under digital arrest and asked me to transfer money."
                      className="min-h-[128px] w-full rounded-2xl border-2 border-slate-300 bg-white p-4 text-slate-950 placeholder:text-slate-500 focus:border-[#0f4c81] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
                    />

                    <p className="font-medium text-slate-700">
                      Please don&apos;t type OTPs, card numbers or passwords.
                    </p>
                  </section>

                  {/* Three sample buttons */}
                  <section aria-labelledby="samples-heading" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 id="samples-heading" className="font-bold text-slate-800">
                        Try an example
                      </h3>
                      <button
                        type="button"
                        onClick={handleClearForm}
                        aria-label="Clear selected options and typed text"
                        className="flex min-h-[56px] items-center gap-2 rounded-xl px-4 py-2 font-semibold text-slate-700 hover:bg-slate-200 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
                      >
                        <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>Clear</span>
                      </button>
                    </div>

                    <div className="space-y-3" role="group" aria-labelledby="samples-heading">
                      {SAMPLE_SCENARIOS.map((sample) => (
                        <button
                          key={sample.id}
                          id={`sample-${sample.id}`}
                          type="button"
                          onClick={() => handleApplySample(sample)}
                          aria-label={`Fill example: ${sample.buttonLabel}`}
                          className="flex min-h-[56px] w-full flex-col items-start gap-1.5 rounded-2xl border border-slate-300 bg-white px-5 py-4 text-left text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
                        >
                          <div className="flex w-full items-center justify-between gap-3">
                            <span className="font-bold text-slate-950">{sample.buttonLabel}</span>
                            <span className="shrink-0 font-bold text-[#0f4c81]">
                              Fill example
                            </span>
                          </div>
                          <span className="text-[0.9rem] font-normal leading-snug text-slate-700">
                            {sample.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>

                  {formError && (
                    <div
                      role="alert"
                      aria-live="polite"
                      className="rounded-2xl border-2 border-red-700 bg-red-50 p-4 font-bold text-red-950"
                    >
                      {formError}
                    </div>
                  )}

                  {/* Big Check now button */}
                  <button
                    type="submit"
                    disabled={isChecking}
                    aria-busy={isChecking}
                    aria-label={isChecking ? 'Checking, please wait' : 'Check now'}
                    className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl bg-[#0f4c81] px-6 py-4 text-[1.15rem] font-extrabold text-white shadow-sm transition-colors hover:bg-[#0c3d68] disabled:cursor-wait disabled:opacity-85 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
                  >
                    {isChecking ? (
                      <>
                        <Loader2 className="h-6 w-6 animate-spin shrink-0" aria-hidden="true" />
                        <span>Checking, please wait…</span>
                      </>
                    ) : (
                      <span>Check now</span>
                    )}
                  </button>

                  {/* Plain-HTML Emergency Steps Reference */}
                  <section
                    aria-labelledby="emergency-steps-heading"
                    className="rounded-3xl border border-red-200 bg-white p-5 sm:p-6 space-y-4"
                  >
                    <h3
                      id="emergency-steps-heading"
                      className="text-[1.15rem] font-bold text-red-950"
                    >
                      Emergency steps if you already sent money or shared an OTP
                    </h3>
                    <EmergencyStepsList compact />
                  </section>
                </form>
              )}
            </div>
          )}

          {activeTab === 'learn' && (
            <div role="tabpanel" id="panel-learn" aria-labelledby="tab-learn">
              <LearnTricksTab />
            </div>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="mt-10 border-t border-slate-300 pt-6 pb-8 space-y-3 text-slate-700">
          <p>
            Private by design: nothing you tap or type is stored or logged.
          </p>
          <p>
            Cyber crime helpline:{' '}
            <a
              href="tel:1930"
              aria-label="Call 1930 cyber crime helpline"
              className="font-bold text-slate-950 underline"
            >
              1930
            </a>
            <span aria-hidden="true"> · </span>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open cybercrime.gov.in in a new tab"
              className="font-bold text-slate-950 underline"
            >
              cybercrime.gov.in
            </a>
            <span aria-hidden="true"> · </span>
            Emergency threat:{' '}
            <a
              href="tel:112"
              aria-label="Call 112 emergency threat helpline"
              className="font-bold text-slate-950 underline"
            >
              112
            </a>
          </p>

          <div>
            <button
              type="button"
              onClick={() => setShowDemoCheck((prev) => !prev)}
              aria-expanded={showDemoCheck}
              aria-label="Demo check (for reviewers): toggle local rule engine check"
              className="inline-flex min-h-[56px] items-center font-semibold text-[#0f4c81] underline hover:text-[#0c3d68] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
            >
              Demo check (for reviewers)
            </button>
          </div>

          {showDemoCheck && (
            <ReviewerDemoCheck onClose={() => setShowDemoCheck(false)} />
          )}
        </footer>
      </div>
    </div>
  );
}
