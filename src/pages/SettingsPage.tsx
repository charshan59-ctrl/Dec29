import React from 'react';
import { Settings, Trash2, Upload, Download, ShieldAlert, Languages, Sun, Moon, Printer } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import type { PrinterFormat, UserRole } from '../types/erp';

export const SettingsPage: React.FC = () => {
  const { state, updateSettings, clearAllData, restoreBackup, notify } = useERP();
  const { settings } = state;

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dilan-bake-house-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup downloaded.');
  };

  const importBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (file && window.confirm('Replace everything here with this backup?')) {
      const res = restoreBackup(await file.text());
      if (!res.ok) notify(res.error || 'Restore failed', 'error');
    }
    input.value = '';
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4">
        <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
          <Settings className="h-5 w-5 text-[#C89545]" />
          Business Profile & Branding
        </div>
        <div className="flex items-center gap-4">
          <img src={settings.logoUrl} alt="Dilan Bake House logo" className="h-16 w-16 rounded-full object-cover ring-2 ring-[#C89545]" />
          <div>
            <div className="font-extrabold">{settings.businessName}</div>
            <div className="text-xs text-stone-500">Developed by Harsh Apex Digital Solutions</div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <label className="block">
            <span className="text-xs font-semibold text-stone-500">Business Name</span>
            <input value={settings.businessName} onChange={(e) => updateSettings({ businessName: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 dark:bg-white/5 dark:border-white/10" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-stone-500">Contact Number</span>
            <input value={settings.phone} onChange={(e) => updateSettings({ phone: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 dark:bg-white/5 dark:border-white/10" />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs font-semibold text-stone-500">Address</span>
            <input value={settings.address} onChange={(e) => updateSettings({ address: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 dark:bg-white/5 dark:border-white/10" />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs font-semibold text-stone-500">Invoice Footer Note</span>
            <input value={settings.invoiceFooter} onChange={(e) => updateSettings({ invoiceFooter: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 dark:bg-white/5 dark:border-white/10" />
          </label>
        </div>
      </div>

      {/* Preferences */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-500"><Languages className="h-4 w-4 text-[#C89545]" /> Language</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button onClick={() => updateSettings({ language: 'en' })} className={`rounded-lg py-2 text-xs font-bold ${settings.language === 'en' ? 'bg-[#4A2C20] text-white' : 'bg-[#F8F4ED] dark:bg-white/10'}`}>English</button>
            <button onClick={() => updateSettings({ language: 'si' })} className={`rounded-lg py-2 text-xs font-bold ${settings.language === 'si' ? 'bg-[#4A2C20] text-white' : 'bg-[#F8F4ED] dark:bg-white/10'}`}>සිංහල</button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-500"><Sun className="h-4 w-4 text-[#C89545]" /> Theme</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button onClick={() => updateSettings({ theme: 'light' })} className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold ${settings.theme === 'light' ? 'bg-[#4A2C20] text-white' : 'bg-[#F8F4ED] dark:bg-white/10'}`}><Sun className="h-3.5 w-3.5" /> Light</button>
            <button onClick={() => updateSettings({ theme: 'dark' })} className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold ${settings.theme === 'dark' ? 'bg-[#4A2C20] text-white' : 'bg-[#F8F4ED] dark:bg-white/10'}`}><Moon className="h-3.5 w-3.5" /> Dark</button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-500"><Printer className="h-4 w-4 text-[#C89545]" /> Default Print</div>
          <div className="grid grid-cols-3 gap-1">
            {(['a4', '80mm', '58mm'] as PrinterFormat[]).map((f) => (
              <button key={f} onClick={() => updateSettings({ defaultPrinterFormat: f })} className={`rounded-lg py-2 text-[11px] font-bold uppercase ${settings.defaultPrinterFormat === f ? 'bg-[#4A2C20] text-white' : 'bg-[#F8F4ED] dark:bg-white/10'}`}>{f}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Role preview and data */}
      <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4">
        <div className="flex items-start gap-2 rounded-xl bg-[#C89545]/15 p-3 text-xs text-[#8C621F] dark:text-[#DFB66E]">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span><b>Trial version:</b> data is saved only in this browser on this device, and switching roles is a preview, not a login. Download a backup to keep or move your data.</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(['admin', 'distributor', 'staff'] as UserRole[]).map((role) => (
            <button key={role} onClick={() => updateSettings({ activeRole: role })} className={`rounded-xl py-2.5 text-xs font-bold uppercase ${settings.activeRole === role ? 'bg-[#C89545] text-white' : 'bg-[#F8F4ED] text-[#4A2C20] dark:bg-white/10 dark:text-white'}`}>
              {role}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 pt-2 border-t border-stone-100 dark:border-white/10">
          <button onClick={exportBackup} className="flex items-center gap-1.5 rounded-xl bg-[#16845B] px-4 py-2.5 text-xs font-bold text-white">
            <Download className="h-4 w-4" /> Download backup
          </button>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#4A2C20]/30 px-4 py-2.5 text-xs font-bold text-[#4A2C20] dark:border-white/20 dark:text-white">
            <Upload className="h-4 w-4" /> Restore backup
            <input type="file" accept="application/json,.json" className="sr-only" onChange={importBackup} />
          </label>
          <button
            onClick={() => {
              if (window.confirm('Delete ALL products, shops, distributors and transactions? This cannot be undone. Download a backup first if you need one.')) clearAllData();
            }}
            className="flex items-center gap-1.5 rounded-xl bg-[#C83C3C] px-4 py-2.5 text-xs font-bold text-white"
          >
            <Trash2 className="h-4 w-4" /> Clear all data
          </button>
        </div>
      </div>
    </div>
  );
};
