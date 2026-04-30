import React from 'react';
import { motion } from 'motion/react';

const LoadingScreen: React.FC = () => {
  return (
    <div className="min-h-[400px] w-full flex flex-col items-center justify-center p-8">
      <div className="relative">
        <motion.div 
          className="w-16 h-16 border-4 border-slate-100 rounded-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        />
        <motion.div 
          className="w-16 h-16 border-4 border-t-primary rounded-full absolute top-0 left-0"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      </div>
      <motion.p 
        className="mt-6 text-slate-400 text-xs font-bold uppercase tracking-[0.2em] animate-pulse"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        Cargando contenido...
      </motion.p>
    </div>
  );
};

export default LoadingScreen;
