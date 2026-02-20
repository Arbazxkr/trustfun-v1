'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TermsModal = ({ isOpen, onAccept }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
    }
  }, [isOpen]);

  const handleAccept = () => {
    setIsVisible(false);
    setTimeout(() => {
      onAccept();
    }, 300);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="fixed inset-0 z-[999999] flex items-center justify-center p-2 sm:p-4"
          style={{
            backgroundColor: '#000000',
            backdropFilter: 'none',
          }}
        >


          <motion.div
            initial={{
              scale: 0.8,
              opacity: 0,
              y: 50,
              rotateX: -15
            }}
            animate={{
              scale: 1,
              opacity: 1,
              y: 0,
              rotateX: 0
            }}
            exit={{
              scale: 0.8,
              opacity: 0,
              y: 50,
              rotateX: -15
            }}
            transition={{
              duration: 0.5,
              ease: [0.25, 0.46, 0.45, 0.94],
              type: "spring",
              stiffness: 100,
              damping: 15
            }}
            className="relative w-full max-w-sm sm:max-w-md md:max-w-lg lg:max-w-xl mx-auto"
            style={{
              perspective: '1000px',
            }}
          >
            {/* Glossy Modal Container */}
            <div
              className="relative overflow-hidden rounded-3xl"
              style={{
                background: '#0a0a0a',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)'
              }}
            >

              {/* Content Container - Reduced padding */}
              <div className="relative rounded-3xl p-4" style={{ background: '#0a0a0a' }}>
                {/* Header - Reduced margin */}
                <motion.div
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="text-center mb-4"
                >
                  <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
                    <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-white mb-1">
                    How it works
                  </h2>
                </motion.div>

                {/* Terms Content - Compact spacing */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="rounded-xl p-3 mb-4 border border-white/10 overflow-y-auto max-h-[60vh]"
                  style={{ background: '#050505' }}
                >
                  <div className="space-y-3 text-gray-300">
                    <p className="text-xs leading-relaxed text-center font-medium">
                      Trustfun allows anyone to create coins. All coins created on Trustfun are <span className="text-green-400">fair-launched</span>, meaning everyone has equal access to buy and sell when the coin is first created.
                    </p>

                    <div className="space-y-2 mt-2">
                      <div className="flex items-start space-x-2">
                        <span className="font-bold text-white text-xs">Step 1:</span>
                        <p className="text-xs">pick a coin that you like</p>
                      </div>

                      <div className="flex items-start space-x-2">
                        <span className="font-bold text-white text-xs">Step 2:</span>
                        <p className="text-xs">buy the coin on the bonding curve</p>
                      </div>

                      <div className="flex items-start space-x-2">
                        <span className="font-bold text-white text-xs">Step 3:</span>
                        <p className="text-xs">sell at any time to lock in your profits or losses</p>
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-white/10 space-y-2">
                      <p className="font-bold text-white mb-1 text-xs">Create Token:</p>
                      <div className="flex items-start space-x-2">
                        <span className="font-bold text-white text-xs">1.</span>
                        <p className="text-xs">Click <span className="bg-white/10 px-1 rounded text-white">[create coin]</span></p>
                      </div>
                      <div className="flex items-start space-x-2">
                        <span className="font-bold text-white text-xs">2.</span>
                        <p className="text-xs">Choose a name, symbol (ticker), and upload an image</p>
                      </div>
                      <div className="flex items-start space-x-2">
                        <span className="font-bold text-white text-xs">3.</span>
                        <p className="text-xs">Click launch token, pay 0.025 SOL</p>
                      </div>
                      <p className="text-[10px] text-green-400 mt-1 pl-5">
                        Token is now created and tradable on the bonding curve
                      </p>
                    </div>

                    <div className="mt-4 text-center">
                      <p className="text-[10px] text-gray-400">
                        By clicking this button, you agree to the terms and conditions and certify that you are over 18 years old.
                      </p>
                    </div>
                  </div>
                </motion.div>

                {/* Action Button - Stacked Layout */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                  className="flex flex-col items-center justify-center gap-3"
                >
                  {/* Accept Button */}
                  <motion.button
                    whileHover={{
                      scale: 1.02,
                      boxShadow: "0 0 20px rgba(234, 179, 8, 0.4)"
                    }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleAccept}
                    className="w-full sm:w-auto px-8 py-3 bg-yellow-500 text-black font-bold rounded-xl text-sm sm:text-base transition-all duration-300 relative overflow-hidden group shadow-lg shadow-yellow-500/20"
                  >
                    <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <span className="relative z-10 flex items-center justify-center">
                      I'm ready for Fun
                    </span>
                  </motion.button>

                  <div className="text-[10px] text-gray-500 flex gap-2 justify-center">
                    <a href="/privacy" className="hover:text-yellow-500 transition-colors">Privacy policy</a>
                    <span>|</span>
                    <a href="/terms" className="hover:text-yellow-500 transition-colors">Terms of service</a>
                    <span>|</span>
                    <a href="/fees" className="hover:text-yellow-500 transition-colors">Fees</a>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TermsModal;
