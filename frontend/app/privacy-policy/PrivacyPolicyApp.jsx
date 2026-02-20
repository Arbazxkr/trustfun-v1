"use client";

import React, { useMemo, useRef, useEffect } from 'react';




export default function PrivacyPolicy() {
  const tocItems = useMemo(
    () => [
      { id: 'overview', label: 'Overview' },
      { id: 'collect', label: 'Information We Collect' },
      { id: 'use', label: 'Use of Information' },
      { id: 'sharing', label: 'Sharing of Information' },
      { id: 'cookies', label: 'Cookies & Tracking' },
      { id: 'analytics', label: 'Analytics' },
      { id: 'legal-basis', label: 'Legal Basis' },
      { id: 'retention', label: 'Data Retention' },
      { id: 'security', label: 'Data Security' },
      { id: 'blockchain', label: 'Blockchain Transparency' },
      { id: 'age', label: 'Age Restrictions' },
      { id: 'rights', label: 'Your Rights' },
      { id: 'transfers', label: 'International Users' },
      { id: 'third-party', label: 'Third-Party Links' },
      { id: 'changes', label: 'Changes to This Policy' },
      { id: 'graduation', label: 'Raydium Graduation Data' },
      { id: 'contact', label: 'Contact Us' },
    ],
    []
  );



  const renderSection = (id) => {
    switch (id) {
      case 'overview':
        return (
          <section id="overview" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <p className="mb-2">
              This Privacy Policy explains how Trustfun ("we", "our", or "us") collects, uses, discloses, and protects your information when you use our website and services (collectively, the "Platform").
            </p>
            <p className="mb-2">
              By using Trustfun, you agree to the collection and use of your information in accordance with this Privacy Policy. If you do not agree, please do not use our services.
            </p>
          </section>
        );
      case 'collect':
        return (
          <section id="collect" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">1. Information We Collect</h2>
            <p className="mb-2">We collect the following information:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>Wallet Information: Public blockchain wallet addresses.</li>
              <li>Usage Data: IP address, device info, browser type, operating system, pages visited, time spent, and referral sources.</li>
              <li>Communication Data: Information you provide when you contact us.</li>
              <li>Account Data: If you log in with Google, we may process your Google ID, email, display name and avatar strictly for authentication.</li>
            </ul>
            <p className="mb-2">We do not collect sensitive personal information unless voluntarily provided.</p>
          </section>
        );
      case 'use':
        return (
          <section id="use" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">2. Use of Information</h2>
            <p className="mb-2">We use your data to:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>Provide and operate the Platform</li>
              <li>Improve our features and user experience</li>
              <li>Communicate with you</li>
              <li>Comply with legal obligations</li>
              <li>Detect and prevent fraud or malicious activity</li>
            </ul>
          </section>
        );
      case 'sharing':
        return (
          <section id="sharing" className="rounded-xl border border-white/10 bg-[#0a0a0a] p-6 mb-6">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">3. Sharing of Information</h2>
            <p className="mb-2">We do not sell your personal data. We may share your data:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>With service providers assisting with the Platform</li>
              <li>To comply with legal obligations</li>
              <li>In the event of a corporate transaction (e.g. merger, acquisition)</li>
              <li>With your consent or at your direction</li>
            </ul>
          </section>
        );
      case 'cookies':
        return (
          <section id="cookies" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">4. Cookies & Tracking</h2>
            <p className="mb-2">We use cookies and similar technologies to:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>Authenticate users</li>
              <li>Track site usage</li>
              <li>Enhance performance</li>
            </ul>
            <p className="mb-2">You can control cookies through your browser settings. Blocking cookies may limit functionality.</p>
          </section>
        );
      case 'analytics':
        return (
          <section id="analytics" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">5. Analytics</h2>
            <p className="mb-2">
              We may use analytics services (e.g. Google Analytics) to understand how users interact with our Platform. These services use cookies and collect data in aggregate form.
            </p>
          </section>
        );
      case 'legal-basis':
        return (
          <section id="legal-basis" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">6. Legal Basis</h2>
            <p className="mb-2">We process data based on:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>Your consent</li>
              <li>The need to perform a contract</li>
              <li>Compliance with legal obligations</li>
              <li>Legitimate interests in operating Trustfun</li>
            </ul>
          </section>
        );
      case 'age':
        return (
          <section id="age" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">10. Age Restrictions</h2>
            <p className="mb-2">Trustfun is not intended for individuals under the age of 18. If you believe a child has provided us with personal data, please contact us.</p>
          </section>
        );
      case 'rights':
        return (
          <section id="rights" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">11. Your Rights</h2>
            <p className="mb-2">Depending on your location, you may have the right to:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>Access your personal data</li>
              <li>Correct or update it</li>
              <li>Request deletion (where applicable)</li>
              <li>Object to processing</li>
              <li>Withdraw consent</li>
            </ul>
            <p className="mb-2">To exercise your rights, contact us via Telegram with sufficient information to verify your identity.</p>
          </section>
        );
      case 'transfers':
        return (
          <section id="transfers" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">12. International Users</h2>
            <p className="mb-2">By using the Platform, you acknowledge that your information may be transferred and processed outside of your jurisdiction.</p>
          </section>
        );
      case 'third-party':
        return (
          <section id="third-party" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">13. Third-Party Links</h2>
            <p className="mb-2">Our Platform may link to third-party sites. We are not responsible for their practices. Review their privacy policies separately.</p>
          </section>
        );
      case 'retention':
        return (
          <section id="retention" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">7. Data Retention</h2>
            <p className="mb-2">We retain your data as long as necessary to:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>Provide the Services</li>
              <li>Fulfill legal requirements</li>
              <li>Improve our services</li>
            </ul>
            <p className="mb-2">Blockchain data is immutable and cannot be erased.</p>
          </section>
        );
      case 'security':
        return (
          <section id="security" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">8. Data Security</h2>
            <p className="mb-2">We implement reasonable safeguards to protect your information. However, no system is completely secure. Users are responsible for securing their wallets and private keys.</p>
          </section>
        );
      case 'blockchain':
        return (
          <section id="blockchain" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">9. Blockchain Transparency</h2>
            <p className="mb-2">
              Transactions on public blockchains like Solana are transparent and permanently recorded. This includes wallet addresses and on-chain activity. Blockchain data is not subject to deletion under this Privacy Policy.
            </p>
          </section>
        );
      case 'ipfs':
        return (
          <section id="ipfs" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">4.1. Raydium Graduation Data Collection</h2>
            <p className="mb-2">When tokens graduate to Raydium, we may collect additional information related to the graduation process:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>
                <b>Graduation Data:</b> Information about token graduation from bonding curve to Raydium, including timing and liquidity
                transfers.
              </li>
              <li>
                <b>Metadata Stored:</b> Transaction signatures, pool addresses, timestamps, and provisioned liquidity amounts for
                operational audit and reliability.
              </li>
              <li>
                <b>Keys & Custody:</b> We do not store user private keys. Graduation is performed by platform‑controlled infrastructure and
                recorded on-chain.
              </li>
            </ul>
            <p className="mb-2">
              This data is used to track graduation success rates, improve the graduation process, and plan future platform enhancements. All
              data collection follows the same privacy standards as our main platform.
            </p>
            <p className="mb-2">
              Graduation metadata may be retained for up to 24 months for operational, compliance, and abuse‑prevention purposes.
            </p>
          </section>
        );
      /*
      case 'creator':
        return (
          <section id="creator" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">4.2. Image Moderation (NSFW)</h2>
            <p className="mb-2">
              We automatically analyze uploaded images/GIFs using AWS Rekognition (region: us‑west‑2) to detect potentially NSFW content. We may
              store the detected labels and confidence for safety/audit purposes. Automated decisions may occur (e.g., blurring). If you believe
              your content was misclassified, contact support to appeal.
            </p>
          </section>
        );
      */
      case 'cookies':
        return (
          <section id="cookies" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">4.3. Decentralized Storage (IPFS/Pinata)</h2>
            <p className="mb-2">
              When you choose to pin content to IPFS via Pinata, your uploads become public and may be immutable or mirrored by third parties.
              Removal requests may be ineffective once content has propagated across the network.
            </p>
          </section>
        );
      case 'realtime':
        return (
          <section id="realtime" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">4.3. Creator Dashboard Data Collection</h2>
            <p className="mb-2">The Creator Dashboard collects and processes data to provide comprehensive creator analytics:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>
                <b>Earnings Data:</b> Real-time tracking of creator earnings from token trades.
              </li>
              <li>
                <b>Token Balances:</b> Your SOL and SPL token balances for portfolio management.
              </li>
              <li>
                <b>Launched Tokens:</b> Information about tokens you've created, including earnings and launch dates.
              </li>
              <li>
                <b>Trading History:</b> Your personal trading activity for portfolio tracking and analysis.
              </li>
            </ul>
            <p className="mb-2">
              This data is used to provide accurate earnings tracking and portfolio management. All personal data
              is protected and only used for dashboard functionality.
            </p>
          </section>
        );
      case 'security':
        return (
          <section id="security" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">5. Cookies & Analytics</h2>
            <p className="mb-2">
              We use cookies and similar technologies to provide essential site functionality, remember your preferences, and analyze usage. You
              can control cookies through your browser settings, but disabling cookies may affect your experience on Trustfun.xyz.
            </p>
            <p className="mb-2">
              We may use Google Analytics or similar tools to collect aggregated, anonymized data about site usage. For more information on how
              Google Analytics collects and processes data, visit{' '}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                className="text-yellow-400 underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google’s Privacy & Terms
              </a>
              .
            </p>
          </section>
        );
      case 'retention':
        return (
          <section id="retention" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">5.1 Realtime & Analytics</h2>
            <p className="mb-2">
              We use realtime technologies (e.g., Socket.IO and NATS) to deliver live metrics and trading data. Where enabled, we may use
              analytics (e.g., Google Analytics or Mixpanel) to improve performance and safety. You can opt‑out of non‑essential analytics where
              required by law.
            </p>
          </section>
        );
      case 'rights':
        return (
          <section id="rights" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">6. Data Security</h2>
            <ul className="list-disc pl-6 mb-2">
              <li>
                While we use reasonable measures to protect your information, no method of transmission or storage is completely secure. Use
                Trustfun.xyz at your own risk.
              </li>
              <li>You are responsible for maintaining the security of your wallet and device. Never share your private keys or seed phrases with anyone.</li>
            </ul>
          </section>
        );
      case 'transfers':
        return (
          <section id="transfers" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">6.1 Data Retention</h2>
            <p className="mb-2">
              We retain logs and operational records for as long as necessary to operate the service, comply with legal obligations, resolve
              disputes, and enforce agreements. On‑chain and IPFS content may be permanent and cannot be deleted by us.
            </p>
          </section>
        );
      case 'changes':
        return (
          <section id="changes" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">14. Changes to This Policy</h2>
            <p className="mb-2">We may update this Privacy Policy. The latest version will be posted on our site with an updated date.</p>
            <div className="mt-4">
              <a href="#top" className="text-yellow-400 hover:underline text-sm">
                Back to top ↑
              </a>
            </div>
          </section>
        );
      case 'graduation':
        return (
          <section id="graduation" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">15. Raydium Graduation Data</h2>
            <p className="mb-2">When tokens graduate to Raydium, we collect graduation data including transaction signatures, pool addresses, and timestamps for operational audit and reliability. This data is used to track success rates and improve the graduation process.</p>
          </section>
        );
      case 'contact':
        return (
          <section id="contact" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-10 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">16. Contact Us</h2>
            <p className="mb-2">
              If you have any questions or concerns about this Privacy Policy, please contact us at{' '}
              <a href="https://t.me/Trustfunxyz" className="text-yellow-400 underline">
                Telegram Support
              </a>
              .
            </p>
            <div className="mt-4">
              <a href="#top" className="text-yellow-400 hover:underline text-sm">
                Back to top ↑
              </a>
            </div>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen text-white relative bg-[#0f0f0f]">
      <div className="relative z-10">
        <div id="top" className="relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 pt-14 pb-10 relative">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs text-gray-400">Last updated: {new Date().toLocaleDateString()}</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-500">
              Privacy Policy
            </h1>
            <p className="mt-2 max-w-2xl text-gray-300">How we collect, use, and protect your information on Trustfun trading platform.</p>
          </div>
        </div>

        {/* Mobile: per spec, show full page details, no topic selection UI */}

        <div className="max-w-4xl mx-auto px-4 pb-12">
          <div>
            {tocItems.map((item) => <React.Fragment key={item.id}>{renderSection(item.id)}</React.Fragment>)}
          </div>
        </div>
      </div>
    </div>
  );
}