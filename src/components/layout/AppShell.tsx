import type { LucideIcon } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard, Croissant, Factory, Truck, MapPin, PackagePlus, Receipt,
  RotateCcw, Tag, Wallet, Scale, Boxes, BarChart3, Settings, Menu, X, Sun, Moon,
  Languages, RotateCw, ChevronLeft, ChevronRight, ShieldCheck, PanelLeftClose,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { getT } from '../../i18n/translations';
import { ToastContainer } from '../ui/Toast';
import { PrintableDocumentModal } from '../print/PrintableDocumentModal';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, updateSettings, resetDemo } = useERP();
  const t = getT(state.settings.language);
  const si = state.settings.language === 'si';
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileMenuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);

  const groups: { label: string; items: { to: string; label: string; icon: LucideIcon }[] }[] = [
    { label: si ? 'දළ විශ්ලේෂණය' : 'Overview', items: [
      { to: '/', label: t.nav.dashboard, icon: LayoutDashboard },
      { to: '/reports', label: t.nav.reports, icon: BarChart3 },
    ]},
    { label: si ? 'නිෂ්පාදන සහ තොග' : 'Bakery & inventory', items: [
      { to: '/products', label: t.nav.products, icon: Croissant },
      { to: '/production', label: t.nav.production, icon: Factory },
      { to: '/inventory', label: t.nav.inventory, icon: Boxes },
    ]},
    { label: si ? 'බෙදාහැරීම' : 'Distribution', items: [
      { to: '/distributors', label: t.nav.distributors, icon: Truck },
      { to: '/routes', label: t.nav.routes, icon: MapPin },
      { to: '/loading', label: t.nav.loading, icon: PackagePlus },
      { to: '/billing', label: t.nav.billing, icon: Receipt },
      { to: '/returns', label: t.nav.returns, icon: RotateCcw },
    ]},
    { label: si ? 'මූල්‍ය' : 'Finance', items: [
      { to: '/discounts', label: t.nav.discounts, icon: Tag },
      { to: '/payments', label: t.nav.payments, icon: Wallet },
      { to: '/settlement', label: t.nav.settlement, icon: Scale },
    ]},
    { label: si ? 'පද්ධතිය' : 'Workspace', items: [
      { to: '/settings', label: t.nav.settings, icon: Settings },
    ]},
  ];
  const navItems = groups.flatMap(g => g.items);
  const mobileQuickNav = [
    { to: '/', label: si ? 'මුල් පිටුව' : 'Home', icon: LayoutDashboard },
    { to: '/billing', label: si ? 'බිල්පත්' : 'Billing', icon: Receipt },
    { to: '/returns', label: si ? 'ආපසු' : 'Returns', icon: RotateCcw },
    { to: '/settlement', label: si ? 'පියවීම' : 'Settle', icon: Scale },
    { to: '/reports', label: si ? 'වාර්තා' : 'Reports', icon: BarChart3 },
  ];
  const pageLabel = navItems.find(i => i.to === location.pathname)?.label || t.brandName;
  const currentGroup = groups.find(g => g.items.some(i => i.to === location.pathname));
  const closeMenu = () => { setMobileOpen(false); mobileMenuButton.current?.focus(); };

  useEffect(() => {
    if (!mobileOpen) return;
    closeButton.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
      if (e.key === 'Tab') {
        const controls = drawer.current?.querySelectorAll<HTMLElement>('a[href], button, select, [tabindex="0"]');
        if (!controls?.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    const onResize = () => { if (window.innerWidth >= 1024) setMobileOpen(false); };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileOpen]);

  const handleReset = () => {
    if (window.confirm('Reset all Dilan Bake House demonstration data to the initial 30-day dataset?')) resetDemo();
  };
  const roleSelect = (
    <select aria-label="Demo role" value={state.settings.activeRole}
      onChange={e => updateSettings({ activeRole: e.target.value as 'admin' | 'distributor' | 'staff' })}
      className="shell-control text-xs font-bold" title="Demo role switcher (not production authentication)">
      <option value="admin">{t.roles.admin}</option>
      <option value="distributor">{t.roles.distributor}</option>
      <option value="staff">{t.roles.staff}</option>
    </select>
  );

  const brand = (compact: boolean) => (
    <div className="flex min-w-0 items-center gap-3">
      <img src={state.settings.logoUrl} alt="Dilan Bake House" className="h-10 w-10 shrink-0 rounded-[14px] object-cover shadow-md ring-1 ring-[#DFB66E]/45" />
      {!compact && <div className="min-w-0">
        <div className="truncate text-[14px] font-extrabold tracking-tight text-white">{t.brandName}</div>
        <div className="mt-0.5 truncate text-[11px] font-medium text-[#dcbc8c]">Bakery management</div>
      </div>}
    </div>
  );
  const renderNav = (compact: boolean, mobile = false) => (
    <nav aria-label="ERP modules" className="min-h-0 flex-1 overflow-y-auto px-3 pb-5 pt-3">
      {groups.map(group => <div key={group.label} className="nav-group">
        {!compact && <div className="nav-group-label">{group.label}</div>}
        {group.items.map(item => {
          const Icon = item.icon;
          return <NavLink key={item.to} end={item.to === '/'} to={item.to}
            onClick={mobile ? closeMenu : undefined}
            title={compact ? item.label : undefined} aria-label={compact ? item.label : undefined}
            className={({ isActive }) => 'erp-nav-link ' + (isActive ? 'is-active' : '') + (compact ? ' is-compact' : '')}>
            <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.85} />
            {!compact && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
            {!compact && <ChevronRight className="nav-chevron h-3.5 w-3.5" />}
          </NavLink>;
        })}
      </div>)}
    </nav>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="erp-shell min-h-screen flex text-[#242424] dark:text-[#F4EEE6]">
        <a href="#erp-main" className="skip-link">Skip to content</a>
        <aside className={`erp-sidebar no-print hidden lg:flex flex-col shrink-0 sticky top-0 h-dvh ${collapsed ? 'is-collapsed' : ''}`}>
          <div className={`flex flex-col gap-3 border-b border-white/10 py-5 ${collapsed ? 'items-center px-2' : 'px-5'}`}>
            {brand(collapsed)}
            <button onClick={() => setCollapsed(c => !c)} className="sidebar-toggle" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <><PanelLeftClose className="h-4 w-4" /><span>Collapse menu</span></>}
            </button>
          </div>
          {renderNav(collapsed)}
          <div className={`sidebar-footer ${collapsed ? 'justify-center px-2' : 'px-4'}`}>
            <div className="flex items-center gap-2.5">
              <span className="demo-shield"><ShieldCheck className="h-4 w-4" /></span>
              {!collapsed && <div><div className="text-xs font-bold text-white">{si ? 'ආදර්ශ පද්ධතිය' : 'Demo workspace'}</div><div className="text-[10px] text-[#dcbc8c]">Harsh Apex Digital Solutions</div></div>}
            </div>
          </div>
        </aside>

        <AnimatePresence>
          {mobileOpen && <motion.div className="no-print fixed inset-0 z-[70] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <button tabIndex={-1} className="absolute inset-0 bg-black/55 backdrop-blur-sm" aria-label="Close navigation" onClick={closeMenu} />
            <motion.div ref={drawer} role="dialog" aria-modal="true" aria-label="Navigation" initial={reduceMotion ? { opacity: 0 } : { x: '-100%' }} animate={{ x: 0, opacity: 1 }} exit={reduceMotion ? { opacity: 0 } : { x: '-100%' }} transition={{ type: 'tween', duration: 0.24 }}
              className="erp-sidebar relative z-10 flex h-dvh w-[300px] max-w-[86vw] flex-col rounded-r-[26px] shadow-2xl">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-5">
                {brand(false)}
                <button ref={closeButton} onClick={closeMenu} className="rounded-xl p-2 text-white hover:bg-white/10" aria-label="Close navigation"><X className="h-5 w-5" /></button>
              </div>
              {renderNav(false, true)}
              <div className="border-t border-white/10 p-4 flex gap-2 items-center flex-wrap">{roleSelect}<button onClick={handleReset} className="shell-control text-xs font-bold">Reset demo</button></div>
            </motion.div>
          </motion.div>}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="erp-topbar no-print sticky top-0 z-30 flex items-center justify-between gap-2 px-3 py-3 sm:px-6 lg:px-8 safe-top">
            <div className="flex min-w-0 items-center gap-2.5">
              <button ref={mobileMenuButton} onClick={() => setMobileOpen(true)} className="shell-control lg:hidden" aria-label="Open navigation" aria-expanded={mobileOpen}><Menu className="h-5 w-5" /></button>
              <div className="min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                  <span>{t.brandName}</span><ChevronRight className="h-3 w-3" /><span>{currentGroup?.label}</span>
                </div>
                <h1 className="truncate text-[15px] font-extrabold tracking-tight text-[#4A2C20] dark:text-white sm:text-lg">{pageLabel}</h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <span className="hidden xl:inline-flex demo-pill"><span className="demo-dot" />{t.demoBadge}</span>
              <div className="hidden sm:block">{roleSelect}</div>
              <button onClick={() => updateSettings({ language: si ? 'en' : 'si' })} className="shell-control gap-1.5 text-xs font-bold" aria-label="Switch English / Sinhala" title="Switch language"><Languages className="h-4 w-4" /><span>{si ? 'EN' : 'සිං'}</span></button>
              <button onClick={() => updateSettings({ theme: state.settings.theme === 'light' ? 'dark' : 'light' })} className="shell-control" aria-label="Toggle theme" title="Toggle theme">{state.settings.theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}</button>
              <button onClick={handleReset} className="shell-control hidden md:inline-flex gap-1.5 text-xs font-bold" aria-label={t.common.resetDemo} title={t.common.resetDemo}><RotateCw className="h-4 w-4" /><span className="hidden 2xl:inline">{t.common.resetDemo}</span></button>
            </div>
          </header>

          <main id="erp-main" tabIndex={-1} className="erp-main min-w-0 flex-1 p-3 sm:p-5 lg:p-7 pb-28 lg:pb-8 max-w-[1680px] w-full mx-auto">
            <div className="erp-page" data-route={location.pathname} key={location.pathname}>{children}</div>
          </main>

          <nav aria-label="Quick navigation" className="erp-bottom-nav no-print fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around lg:hidden safe-bottom">
            {mobileQuickNav.map(item => {
              const Icon = item.icon;
              return <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => 'erp-mobile-link ' + (isActive ? 'is-active' : '')}>
                <span><Icon className="h-5 w-5" strokeWidth={2} /></span><span>{item.label}</span>
              </NavLink>;
            })}
          </nav>
        </div>
        <ToastContainer />
        <PrintableDocumentModal />
      </div>
    </MotionConfig>
  );
};
