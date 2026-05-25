import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export const BootLoader = ({ onComplete }: { onComplete: () => void }) => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
      setTimeout(onComplete, 1200); // Wait for exit animation
    }, 3800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.05,
            filter: "blur(40px)",
            transition: { duration: 1, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#050505] overflow-hidden"
        >
          {/* Dynamic Background Glow */}
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.2, 0.4, 0.2],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            className="absolute w-[500px] h-[500px] bg-blue-600 rounded-full blur-[120px] pointer-events-none"
          />

          {/* Particles */}
          <div className="absolute inset-0">
            {[...Array(15)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 0 }}
                animate={{
                  opacity: [0, 1, 0],
                  y: -200,
                  x: (Math.random() - 0.5) * 100,
                }}
                transition={{
                  duration: 2 + Math.random() * 2,
                  repeat: Infinity,
                  delay: Math.random() * 2,
                }}
                className="absolute w-1 h-1 bg-blue-400 rounded-full blur-[1px]"
                style={{
                  left: `${Math.random() * 100}%`,
                  bottom: "20%",
                }}
              />
            ))}
          </div>

          <div className="relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: "easeOut" }}
            >
              <h1 className="text-6xl font-bold tracking-tighter text-white">
                Trip<span className="text-blue-500">Mate</span>
              </h1>
            </motion.div>

            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 2.5, ease: [0.65, 0, 0.35, 1], delay: 0.5 }}
              className="h-[1px] w-48 bg-gradient-to-r from-transparent via-blue-500 to-transparent mx-auto mt-6"
            />

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 3 }}
              className="mt-8 flex flex-col gap-1"
            >
              <p className="text-zinc-500 text-xs font-bold tracking-[0.3em] uppercase">
                Made by Sygnix
              </p>
              <p className="text-zinc-600 text-[10px]"> Bansode</p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
