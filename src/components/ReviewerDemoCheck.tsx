import { CheckCircle2, X, XCircle } from 'lucide-react';
import { evaluateLocally } from '../lib/localRuleEngine';
import { SAMPLE_SCENARIOS } from '../lib/scamData';

interface ReviewerDemoCheckProps {
  onClose: () => void;
}

export function ReviewerDemoCheck({ onClose }: ReviewerDemoCheckProps) {
  const results = SAMPLE_SCENARIOS.map((scenario) => {
    const output = evaluateLocally(scenario.selectedCardIds, scenario.text);
    const passed =
      output.riskLevel === scenario.expectedRiskLevel &&
      output.hookTacticsDetected.length > 0 &&
      output.doRightNow.length > 0 &&
      output.calmScriptToSay.length > 0 &&
      !/\bsafe\b|100%/i.test(
        `${output.plainVerdict} ${output.whyItIsDangerous} ${output.doRightNow.join(' ')} ${output.calmScriptToSay}`
      );
    return {
      scenario,
      output,
      passed,
    };
  });

  const allPassed = results.every((r) => r.passed);

  return (
    <section
      aria-labelledby="reviewer-demo-heading"
      className="mt-6 rounded-3xl border border-slate-300 bg-white p-6 space-y-5 text-slate-900"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 id="reviewer-demo-heading" className="text-[1.15rem] font-bold">
            Local rule engine check: {allPassed ? 'All 3 samples passed' : 'Check issues found'}
          </h3>
          <p className="text-slate-700">
            Runs all three sample cases through the offline rule engine without calling external APIs.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close demo check"
          className="flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-slate-800 hover:bg-slate-100"
        >
          <X className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Close</span>
        </button>
      </div>

      <ul className="space-y-3">
        {results.map(({ scenario, output, passed }) => (
          <li
            key={scenario.id}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">{scenario.buttonLabel}</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-bold ${
                  passed
                    ? 'bg-emerald-100 text-emerald-950'
                    : 'bg-red-100 text-red-950'
                }`}
              >
                {passed ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                )}
                <span>{passed ? 'PASS' : 'FAIL'}</span>
              </span>
            </div>
            <p className="text-slate-800">
              Result: <span className="font-semibold">{output.riskLevel}</span> — {output.plainVerdict}
            </p>
            <p className="text-slate-700">
              Tactics: {output.hookTacticsDetected.join(', ')}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
