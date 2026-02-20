import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
const TrustfunLogo = '/Trustfunxyz.PNG';

const RocketLaunchAnimation = ({ onComplete, isVisible = false }) => {
  const [isLaunching, setIsLaunching] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (isVisible && !isLaunching) {
      startLaunchSequence();
    }
  }, [isVisible]);

  const startLaunchSequence = () => {
    setIsLaunching(true);

    // Trigger confetti at launch
    setTimeout(() => {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#66FF99', '#00FFC6', '#4ECDC4', '#FFD93D']
      });
    }, 500);

    // Show success message after animation
    setTimeout(() => {
      setShowSuccess(true);
      setIsLaunching(false);
    }, 2000);

    // Complete animation
    setTimeout(() => {
      setShowSuccess(false);
      onComplete?.();
    }, 4000);
  };

  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
    >
      <div className="text-center">
        {!showSuccess ? (
          // Launch Animation
          <motion.div
            animate={{ y: [-20, -100, -200] }}
            transition={{ duration: 2, ease: "easeOut" }}
            className="mb-4"
          >
            <img
              src={TrustfunLogo}
              alt="Trustfun Logo"
              className="w-24 h-24 mx-auto object-contain"
            />
          </motion.div>
        ) : (
          // Success Animation
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            className="mb-4"
          >
            <div className="w-24 h-24 mx-auto bg-gradient-to-r from-emerald-400 to-green-500 rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/30">
              <span className="text-4xl">✅</span>
            </div>
          </motion.div>
        )}

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-3xl font-bold text-accent mb-2"
        >
          {showSuccess ? 'Token Launched!' : 'Launching Token...'}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-gray-400"
        >
          {showSuccess
            ? 'Your token is now live on the blockchain'
            : 'Deploying to blockchain...'
          }
        </motion.p>
      </div>
    </motion.div>
  );
};

export default RocketLaunchAnimation; 