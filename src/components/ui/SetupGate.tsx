import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ListChecks } from 'lucide-react';
import { useERP } from '../../context/ERPContext';

export type SetupNeed = 'products' | 'distributors' | 'shops' | 'deliveries';

const NEEDS: Record<SetupNeed, { to: string; en: string; si: string }> = {
  products: { to: '/products', en: 'Add a product', si: 'භාණ්ඩයක් එක් කරන්න' },
  distributors: { to: '/distributors', en: 'Add a distributor', si: 'බෙදාහරින්නෙක් එක් කරන්න' },
  shops: { to: '/routes', en: 'Add a route and shop', si: 'මාර්ගයක් සහ කඩයක් එක් කරන්න' },
  deliveries: { to: '/billing', en: 'Create a delivery invoice', si: 'බිල්පතක් සාදන්න' },
};

/** Shows what must be entered first, instead of a screen full of empty lists. */
export const SetupGate: React.FC<{ needs: SetupNeed[]; children: React.ReactNode }> = ({ needs, children }) => {
  const { state } = useERP();
  const si = state.settings.language === 'si';
  const missing = needs.filter((n) => state[n].length === 0);
  if (missing.length === 0) return <>{children}</>;
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[#4A2C20]/10 bg-white p-6 shadow-card dark:bg-[#241D1A] dark:border-white/10">
      <ListChecks className="h-7 w-7 text-[#C89545]" />
      <h2 className="mt-3 text-lg font-extrabold text-[#4A2C20] dark:text-white">
        {si ? 'මුලින්ම මේවා ඇතුළත් කරන්න' : 'Add these first'}
      </h2>
      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
        {si ? 'ඉන්පසු මෙම පිටුව භාවිත කළ හැක.' : 'This page is ready to use once they are in.'}
      </p>
      <div className="mt-4 space-y-2">
        {missing.map((n) => (
          <Link key={n} to={NEEDS[n].to} className="flex items-center justify-between rounded-xl bg-[#4A2C20] px-4 py-3 text-sm font-bold text-white hover:bg-[#341E15]">
            {si ? NEEDS[n].si : NEEDS[n].en} <ArrowRight className="h-4 w-4" />
          </Link>
        ))}
      </div>
    </div>
  );
};
