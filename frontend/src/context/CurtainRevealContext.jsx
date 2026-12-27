import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const CurtainRevealContext = createContext({
  enterWithCurtain: (cb) => cb?.(),
});

export function CurtainRevealProvider({ children }) {
  const [curtain, setCurtain] = useState(null);

  const enterWithCurtain = useCallback((onNavigate, meta = {}) => {
    setCurtain({
      label: meta.label || 'Eco-Nexa AI',
      subtitle: meta.subtitle || 'Entering workspace…',
    });

    setTimeout(() => {
      onNavigate?.();
      setTimeout(() => {
        setCurtain(null);
      }, 420);
    }, 260);
  }, []);

  return (
    <CurtainRevealContext.Provider value={{ enterWithCurtain }}>
      {children}
      <AnimatePresence>
        {curtain && (
          <motion.div
            key="curtain-reveal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0B0B14]/95 backdrop-blur-xl text-white px-6 text-center pointer-events-auto"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.03, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="space-y-2"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                {curtain.label}
              </div>
              <p className="text-sm text-slate-300 font-medium">{curtain.subtitle}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </CurtainRevealContext.Provider>
  );
}

export function useCurtainReveal() {
  return useContext(CurtainRevealContext);
}
