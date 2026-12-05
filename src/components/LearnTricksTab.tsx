import { LEARN_TRICKS_CARDS } from '../lib/scamData';

export function LearnTricksTab() {
  return (
    <section aria-labelledby="learn-heading" className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 space-y-2">
        <h2 id="learn-heading" className="text-[1.4rem] sm:text-[1.6rem] font-bold text-slate-950">
          Learn the five common hook tricks
        </h2>
        <p className="text-slate-700">
          Scammers use fear and rush so you cannot think clearly. Read what they say and what you can do.
        </p>
      </div>

      <div className="space-y-5">
        {LEARN_TRICKS_CARDS.map((card, index) => (
          <article
            key={card.id}
            className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 space-y-5 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0f4c81] font-bold text-white tabular-nums"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <h3 className="text-[1.25rem] font-bold text-slate-950">
                {card.title}
              </h3>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 space-y-1.5">
                <p className="font-bold text-amber-950">What they say</p>
                <p className="text-slate-900">{card.whatTheySay}</p>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 space-y-1.5">
                <p className="font-bold text-emerald-950">What to do</p>
                <p className="text-slate-900">{card.whatToDo}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
