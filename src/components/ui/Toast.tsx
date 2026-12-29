import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useERP();

  return (
    <div className="no-print fixed bottom-20 right-4 z-[90] flex flex-col gap-2 md:bottom-6 max-w-sm w-[calc(100vw-2rem)]">
      <AnimatePresence>
        {toasts.map((t) => {
          const styles = {
            success: 'bg-[#16845B] text-white border-[#126B49]',
            error: 'bg-[#C83C3C] text-white border-[#A52F2F]',
            warning: 'bg-[#C89545] text-white border-[#A67830]',
            info: 'bg-[#4A2C20] text-white border-[#341E15]',
          }[t.tone];

          const Icon = {
            success: CheckCircle2,
            error: AlertCircle,
            warning: AlertTriangle,
            info: Info,
          }[t.tone];

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-elevated ${styles}`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button onClick={() => dismissToast(t.id)} className="opacity-80 hover:opacity-100">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
