import React from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import { useERP } from '../../context/ERPContext';

/** Dashboard checklist from an empty system to the first return; hides once complete. */
export const SetupGuide: React.FC = () => {
  const { state } = useERP();
  const si = state.settings.language === 'si';
  const steps = [
    { to: '/products', done: state.products.length > 0, en: 'Add your products', si: 'භාණ්ඩ එක් කරන්න' },
    { to: '/distributors', done: state.distributors.length > 0, en: 'Add a distributor', si: 'බෙදාහරින්නෙක් එක් කරන්න' },
    { to: '/routes', done: state.shops.length > 0, en: 'Add a route and shop', si: 'මාර්ගයක් සහ කඩයක් එක් කරන්න' },
    { to: '/production', done: state.productions.length > 0 || state.products.some((p) => p.stock > 0), en: 'Record production or stock', si: 'නිෂ්පාදනය හෝ තොගය සටහන් කරන්න' },
    { to: '/loading', done: state.stockLoadings.length > 0, en: 'Load the van', si: 'වාහනයට බඩු පටවන්න' },
    { to: '/billing', done: state.deliveries.length > 0, en: 'Create the first invoice', si: 'පළමු බිල්පත සාදන්න' },
    { to: '/returns', done: state.returns.length > 0, en: 'Try a return', si: 'ආපසු භාරගැනීමක් කර බලන්න' },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  const next = steps.findIndex((s) => !s.done);
  return (
    <section className="rounded-2xl border border-[#C89545]/40 bg-white p-4 shadow-card dark:bg-[#241D1A] sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-extrabold text-[#4A2C20] dark:text-white">{si ? 'පද්ධතිය පටන් ගන්න' : 'Get started'}</h3>
        <span className="text-xs font-bold text-stone-500">{doneCount} / {steps.length}</span>
      </div>
      <ol className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.to}>
            <Link to={s.to} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${
              i === next ? 'bg-[#4A2C20] text-white' : 'bg-[#F8F4ED] text-[#4A2C20] dark:bg-white/5 dark:text-stone-200'
            }`}>
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${s.done ? 'bg-[#16845B] text-white' : i === next ? 'bg-[#C89545] text-white' : 'bg-white text-[#4A2C20] dark:bg-white/10 dark:text-white'}`}>
                {s.done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={`flex-1 ${s.done ? 'opacity-60' : ''}`}>{si ? s.si : s.en}</span>
              <ChevronRight className="h-4 w-4 opacity-50" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
};
