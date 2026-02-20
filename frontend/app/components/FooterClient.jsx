"use client";

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import QRCode from 'qrcode';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { Copy as CopyIcon, HelpCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useWallet } from '@solana/wallet-adapter-react';
import useWalletStore from '../../src/store/stores/walletStore';
import { useSolPrice } from '../../src/contexts/solPriceContext';
import { copyAddress } from '../../src/utils/copyToClipboard';
import { motion, AnimatePresence } from 'framer-motion';

// Instant Tooltip Component
const InstantTooltip = ({ children, content }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPosition({
        top: rect.top - 8,
        left: rect.left + rect.width / 2
      });
    }
  };

  useEffect(() => {
    if (isVisible) {
      updatePosition();
      const handleUpdate = () => updatePosition();
      window.addEventListener('scroll', handleUpdate);
      window.addEventListener('resize', handleUpdate);
      return () => {
        window.removeEventListener('scroll', handleUpdate);
        window.removeEventListener('resize', handleUpdate);
      };
    }
  }, [isVisible]);

  return (
    <>
      <div
        ref={triggerRef}
        className="relative"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
      >
        {children}
      </div>
      {isVisible && typeof window !== 'undefined' && content && createPortal(
        <div
          className="fixed px-3 py-2 bg-black/90 backdrop-blur-md text-yellow-400 text-xs rounded-lg border border-yellow-500/60 whitespace-nowrap z-[2147483647] pointer-events-none shadow-lg font-mono font-bold tracking-wider"
          style={{
            top: `${position.top}px`,
            left: `${position.left}px`,
            transform: 'translateX(-50%) translateY(-100%)'
          }}
        >
          {content}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-black/90"></div>
        </div>,
        document.body
      )}
    </>
  );
};

export default function FooterClient() {
  const pathname = usePathname();
  const [legalOpen, setLegalOpen] = useState(false);
  const legalBtnRef = useRef(null);
  const legalMenuRef = useRef(null);

  // Use both wallet adapter and store for reliability
  const { publicKey } = useWallet();
  const walletFromStore = useWalletStore(state => state.wallet);
  const wallet = publicKey?.toString() || walletFromStore;
  const tokenBalances = useWalletStore(state => state.tokenBalances) || [];

  const [showDeposit, setShowDeposit] = useState(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [depositQr, setDepositQr] = useState('');
  const [liveSolBalance, setLiveSolBalance] = useState(null);

  // Use centralized SOL price store
  const { price: solPrice, isLoading: priceLoading } = useSolPrice();

  // USD to INR exchange rate
  const [usdToInr, setUsdToInr] = useState(null);

  // Fetch live USD to INR exchange rate
  useEffect(() => {
    const fetchExchangeRate = async () => {
      try {
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await response.json();
        setUsdToInr(data.rates.INR);
      } catch (error) {
        console.error('Failed to fetch exchange rate:', error);
      }
    };

    fetchExchangeRate();
    // Refresh every 60 seconds (same as SOL price)
    const interval = setInterval(fetchExchangeRate, 60000);
    return () => clearInterval(interval);
  }, []);

  // Dismiss legal menu on Esc or outside click
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setLegalOpen(false); };
    const onClick = (e) => {
      if (
        legalOpen &&
        legalMenuRef.current &&
        !legalMenuRef.current.contains(e.target) &&
        legalBtnRef.current &&
        !legalBtnRef.current.contains(e.target)
      ) {
        setLegalOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [legalOpen]);

  // Close legal menu on route change
  useEffect(() => {
    setLegalOpen(false);
  }, [pathname]);

  // Listen for global open event (from header/mobile menu)
  useEffect(() => {
    const handleOpen = () => setHowItWorksOpen(true);
    window.addEventListener('tf-open-how-it-works', handleOpen);
    return () => window.removeEventListener('tf-open-how-it-works', handleOpen);
  }, []);



  // Build QR and poll live SOL balance while deposit modal is open
  useEffect(() => {
    let balanceIntervalId;
    (async () => {
      try {
        if (!showDeposit || !wallet) return;
        const uri = `solana:${wallet}`;
        const qr = await QRCode.toDataURL(uri, { margin: 0, scale: 8, color: { dark: '#ffffff', light: '#000000' } });
        setDepositQr(qr);

        const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
        const connection = new Connection(rpcUrl, 'confirmed');
        const pubkey = new PublicKey(wallet);

        const fetchBalance = async () => {
          try {
            const lamports = await connection.getBalance(pubkey, { commitment: 'confirmed' });
            setLiveSolBalance(lamports / LAMPORTS_PER_SOL);
          } catch { }
        };

        await fetchBalance();
        balanceIntervalId = setInterval(fetchBalance, 5000);
      } catch { }
    })();
    return () => {
      if (balanceIntervalId) clearInterval(balanceIntervalId);
    };
  }, [showDeposit, wallet]);

  const isPulse = pathname?.startsWith('/pulse');
  const baseClasses = "w-full border-t border-[#232323] py-4 px-6 flex flex-col md:flex-row items-center justify-between text-xs text-gray-400 bg-[#0f0f0f]";
  const positionClasses = isPulse
    ? "z-[2147483500] pointer-events-auto fixed inset-x-0 bottom-20 md:bottom-0"
    : "fixed bottom-0 left-0 w-full z-[2147483500] pointer-events-auto";

  return (
    <footer className={`${baseClasses} ${positionClasses}`}>
      <div className="flex flex-col md:flex-row items-center justify-between w-full gap-4">
        <div className="flex items-center gap-4">
          <span className="mb-2 md:mb-0">© Trustfun.xyz 2026</span>
          <div className="flex items-center gap-3 pointer-events-auto">
            <a
              href="https://x.com/Trustfun_xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-80 transition-opacity duration-75"
              title="Follow us on X (Twitter)"
            >
              <img src="/x-social-media-white-icon.svg" alt="X (Twitter)" className="w-4 h-4" />
            </a>
            <a
              href="https://t.me/Trustfunxyz"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-80 transition-opacity duration-75"
              title="Join our Telegram"
            >
              <img src="/icons8-telegram-logo.svg" alt="Telegram" className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div className="flex items-center gap-4 pointer-events-auto">
          <div className="flex items-center gap-3 text-white">
            <InstantTooltip content={solPrice ? `Solana Price: $${solPrice.toFixed(2)} USD` : null}>
              <div className="flex items-center gap-2 cursor-help">
                <img src="/solana-sol-logo.svg" alt="Solana" className="w-4 h-4" />
                <span className="font-semibold">
                  {priceLoading ? (
                    <span className="animate-pulse">$---.--</span>
                  ) : solPrice ? (
                    `$${solPrice.toFixed(2)}`
                  ) : (
                    <span className="text-gray-500">$---.--</span>
                  )}
                </span>
              </div>
            </InstantTooltip>
            <span className="text-gray-500">|</span>
            {/* Solana Price in INR */}
            <InstantTooltip content={solPrice && usdToInr ? `Solana Price: ₹${(solPrice * usdToInr).toFixed(2)} INR` : null}>
              <div className="flex items-center cursor-help">
                <span className="font-semibold">
                  {solPrice && usdToInr ? (
                    `₹${(solPrice * usdToInr).toFixed(2)}`
                  ) : (
                    <span className="animate-pulse">₹---.--</span>
                  )}
                </span>
              </div>
            </InstantTooltip>
            <span className="text-gray-500">|</span>
            {/* USD to INR Rate */}
            <InstantTooltip content={usdToInr ? `USD to INR: ₹${usdToInr.toFixed(2)}` : null}>
              <div className="flex items-center gap-2 cursor-help">
                <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" alt="USD1" className="w-4 h-4" />
                <span className="font-semibold">
                  {usdToInr ? (
                    `₹${usdToInr.toFixed(2)}`
                  ) : (
                    <span className="animate-pulse">₹---.--</span>
                  )}
                </span>
              </div>
            </InstantTooltip>
            {wallet && (
              <button
                onClick={() => setShowDeposit(true)}
                className="text-xs px-2 py-1 rounded-md border border-yellow-400/40 text-yellow-300 hover:text-white hover:border-yellow-300 transition"
              >
                Deposit
              </button>
            )}
          </div>

          <span>|</span>

          <div className="relative">
            {/* Updated Terms Button to Question Mark Icon */}
            <button
              ref={legalBtnRef}
              onClick={() => setLegalOpen((v) => !v)}
              className={`flex items-center justify-center w-8 h-8 rounded-full border border-white/10 bg-[#0a0a0a] text-gray-400 hover:text-yellow-400 hover:border-yellow-500/50 transition ${legalOpen ? 'text-yellow-400 border-yellow-500/50 bg-yellow-500/10' : ''}`}
              aria-label="Legal Menu"
              aria-haspopup="menu"
              aria-expanded={legalOpen}
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <div
              ref={legalMenuRef}
              className={`absolute bottom-full mb-2 right-0 w-56 rounded-lg border border-white/10 bg-[#0b0b0b]/95 backdrop-blur-xl shadow-xl overflow-hidden transition-all duration-200 ${legalOpen ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-2 pointer-events-none'}`}
              role="menu"
            >
              <Link
                href="/privacy-policy"
                className="block px-3 py-2 text-sm text-gray-300 hover:bg-yellow-500/10 hover:text-yellow-400 transition"
                role="menuitem"
                onClick={() => setLegalOpen(false)}
              >
                Privacy Policy
              </Link>
              <div className="h-px bg-white/10" />
              <Link
                href="/terms-conditions"
                className="block px-3 py-2 text-sm text-gray-300 hover:bg-yellow-500/10 hover:text-yellow-400 transition"
                role="menuitem"
                onClick={() => setLegalOpen(false)}
              >
                Terms of Service
              </Link>
              <div className="h-px bg-white/10" />
              <Link
                href="/fees"
                className="block px-3 py-2 text-sm text-gray-300 hover:bg-yellow-500/10 hover:text-yellow-400 transition"
                role="menuitem"
                onClick={() => setLegalOpen(false)}
              >
                Fees
              </Link>
            </div>
          </div>
          <Link
            href="/how-it-works"
            className="text-xs text-gray-400 hover:text-yellow-400 transition-colors"
          >
            How it works
          </Link>
        </div>
      </div>

      {showDeposit && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80">
          <div className="bg-black/90 border border-[#232323] rounded-2xl p-5 w-full max-w-md relative">
            <button
              aria-label="Close"
              className="absolute top-3 right-3 text-yellow-400/70 hover:text-yellow-400"
              onClick={() => setShowDeposit(false)}
            >
              ✕
            </button>
            <h3 className="text-white text-lg font-bold mb-1">Deposit</h3>
            <p className="text-yellow-400/70 text-xs mb-4">Scan or copy your wallet address</p>
            <div className="flex flex-col items-center gap-3">
              <div className="bg-black border border-white/20 p-3 rounded-xl">
                {depositQr ? (
                  <img src={depositQr} alt="Deposit QR" className="w-56 h-56" />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-yellow-400/60">QR</div>
                )}
              </div>
              <div className="w-full">
                <div className="text-xs text-yellow-400/70 mb-1">Address</div>
                <div className="font-mono text-sm text-white break-all bg-black/40 border border-[#232323] rounded-lg p-3 flex items-center justify-between gap-2">
                  <span className="break-all whitespace-pre-wrap">{wallet || '—'}</span>
                  {wallet && (
                    <button
                      className="shrink-0 text-yellow-300 hover:text-white transition"
                      onClick={async () => {
                        await copyAddress(wallet);
                      }}
                      aria-label="Copy address"
                    >
                      <CopyIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <img src="/solana-sol-logo.svg" alt="Sol" className="w-4 h-4" />
                  <span className="text-white font-semibold">Balance:&nbsp;{(() => {
                    const storeSol = tokenBalances.find(t => t.mint === 'SOL');
                    const amt = liveSolBalance ?? storeSol?.amount ?? 0;
                    return `${Number(amt).toFixed(2)} SOL`;
                  })()}</span>
                  {(() => {
                    const storeSol = tokenBalances.find(t => t.mint === 'SOL');
                    const amt = liveSolBalance ?? storeSol?.amount ?? 0;
                    if (solPrice && typeof solPrice === 'number' && usdToInr) {
                      const inrValue = Number(amt) * solPrice * usdToInr;
                      return <span className="text-yellow-400/60 text-xs">(≈ ₹{inrValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })} INR)</span>;
                    }
                    return null;
                  })()}
                </div>

                <div className="mt-2 flex items-center gap-2 text-sm">
                  <img src="/USD1.PNG" alt="USD1" className="w-4 h-4 rounded-full" />
                  <span className="text-white font-semibold">{(() => {
                    const storeUsd1 = tokenBalances.find(t => t.mint === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB');
                    const amt = storeUsd1?.amount ?? 0;
                    return `Balance: ${Number(amt).toFixed(2)} USD1`;
                  })()}</span>
                  {(() => {
                    const storeUsd1 = tokenBalances.find(t => t.mint === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB');
                    const amt = storeUsd1?.amount ?? 0;
                    if (amt > 0 && usdToInr) {
                      const inrValue = Number(amt) * usdToInr;
                      return <span className="text-yellow-400/60 text-xs">(≈ ₹{inrValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })} INR)</span>;
                    }
                    return null;
                  })()}
                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
