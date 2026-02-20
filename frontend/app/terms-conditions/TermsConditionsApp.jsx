"use client";

import React, { useMemo, useRef, useEffect } from 'react';

import Link from 'next/link';



export default function TermsConditions() {
  const tocItems = useMemo(
    () => [
      { id: 'about', label: 'About Trustfun' },
      { id: 'eligibility', label: 'Eligibility' },
      { id: 'wallet-connection', label: 'Wallet Connection' },
      { id: 'platform-use', label: 'Platform Use' },
      { id: 'risks', label: 'Risks' },
      { id: 'fees', label: 'Fees' },
      { id: 'raydium-graduation', label: 'Raydium Graduation' },
      { id: 'prohibited-conduct', label: 'Prohibited Conduct' },
      { id: 'content-moderation', label: 'Content Moderation Standards' },
      { id: 'privacy', label: 'Privacy' },
      { id: 'intellectual-property', label: 'Intellectual Property' },
      { id: 'disclaimer', label: 'Disclaimer' },
      { id: 'limitation-of-liability', label: 'Limitation of Liability' },
      { id: 'indemnification', label: 'Indemnification' },
      { id: 'termination', label: 'Termination' },
      { id: 'governing-law', label: 'Governing Law & Dispute Resolution' },
      { id: 'third-party-services', label: 'Third-Party Services' },
      { id: 'user-content-dmca', label: 'User Content, IPFS & DMCA' },
      { id: 'changes', label: 'Changes to Terms' },
      { id: 'contact', label: 'Contact' },
    ],
    []
  );


  const renderSection = (id) => {
    switch (id) {
      case 'about':
        return (
          <section
            id="about"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">1. About Trustfun</h2>
            <p className="mb-2">
              Trustfun is a non-custodial front-end interface that allows users to interact with on-chain smart contracts deployed on the Solana blockchain, including contracts developed and maintained by the Raydium protocol ("Raydium"). We do not control or operate the underlying blockchain or smart contracts. Your use of the Services is at your own risk.
            </p>
            <p className="mb-2">
              We do not provide brokerage, custody, investment, legal, or tax advice. All interactions with Trustfun are self-directed and at your discretion.
            </p>
            <p className="mb-2">
              By accessing or using Trustfun, you agree to be bound by these Terms & Conditions, as well as our{' '}
              <Link href="/privacy-policy" className="text-yellow-400 underline">
                Privacy Policy
              </Link>{' '}
              and any other policies referenced herein. If you do not agree with any part of these Terms, you must not use the platform.
            </p>
          </section>
        );
      case 'eligibility':
        return (
          <section
            id="eligibility"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">2. Eligibility</h2>
            <p className="mb-2">
              You must be at least 18 years old and have the legal capacity to enter into these Terms. You may not use the Services if you are located in, incorporated in, or a resident of any jurisdiction subject to sanctions or restrictions, or where your use would violate applicable law.
            </p>
          </section>
        );
      case 'wallet-connection':
        return (
          <section
            id="wallet-connection"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">3. Wallet Connection</h2>
            <p className="mb-2">
              To use Trustfun, you must connect a third-party, non-custodial digital wallet ("Wallet"). We do not control your Wallet, and we cannot access, recover, or reverse transactions from your Wallet.
            </p>
          </section>
        );
      case 'platform-use':
        return (
          <section
            id="platform-use"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">4. Platform Use</h2>
            <p className="mb-2">
              You are responsible for your own actions and decisions when using Trustfun, including all trades, token launches, and wallet interactions. You must not use the platform for any unlawful, abusive, fraudulent, or manipulative activities.
            </p>
          </section>
        );
      case 'risks':
        return (
          <section
            id="risks"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">5. Risks</h2>
            <p className="mb-2">Using Trustfun and interacting with digital assets carries inherent risks, including but not limited to:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>Loss of digital assets due to user error, smart contract bugs, or malicious activity</li>
              <li>High volatility in asset value</li>
              <li>Regulatory uncertainty</li>
              <li>Permanent loss due to failed transactions</li>
            </ul>
            <p className="mb-2">You acknowledge and accept these risks. You are solely responsible for conducting your own due diligence and understanding the implications of your actions.</p>
          </section>
        );
      case 'fees':
        return (
          <section
            id="fees"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">6. Fees</h2>
            <p className="mb-2">
              Trustfun may charge fees for certain transactions, which will be transparently displayed before confirmation. Additional network (blockchain) fees may apply. By using Trustfun, you agree to pay all applicable fees as displayed on our{' '}
              <Link href="/fees" className="text-yellow-400 underline">
                Fees
              </Link>{' '}
              page. Our current fee structure includes fees for bonding curve transactions and Raydium DEX trading. Fees may be updated from time to time. It is your responsibility to review the current fee schedule before engaging in any transaction.
            </p>
            <p className="mb-2">We reserve the right to modify our fee structure at any time.</p>
          </section>
        );
      case 'raydium-graduation':
        return (
          <section
            id="raydium-graduation"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">7. Raydium Graduation & Automatic Migration</h2>
            <p className="mb-2">
              Trustfun.xyz operates a bonding curve trading system with automatic graduation to Raydium. Token graduation from bonding curve
              trading to Raydium is <b>fully automatic and algorithmic</b>, ensuring a fair and transparent process.
            </p>
            <ul className="list-disc pl-6 mb-2">
              <li>
                <b>Bonding Curve Trading:</b> Initial trading phase with automated market making through bonding curves.
              </li>
              <li>
                <b>Migration Process:</b> Token graduation to Raydium is <b>fully automatic</b> and occurs when all real tokens are sold from
                the bonding curve. No manual intervention is possible. Graduation costs are covered by the platform, not charged to users.
              </li>
              <li>
                <b>Automatic Graduation:</b> Graduation is determined purely by algorithmic criteria (bonding curve completion) and cannot be
                influenced by human intervention, ensuring a fair and transparent process.
              </li>
              <li>
                <b>Trading Cessation:</b> After graduation, trading stops on the bonding curve and continues on Raydium.
              </li>
              <li>
                <b>No Authority at Rest:</b> After graduation, token mint and freeze authorities are set to none per our program design.
              </li>
              <li>
                <b>Discretion & Dependencies:</b> Graduation scheduling and execution may depend on third‑party protocol availability,
                network conditions, and operational factors. We do not guarantee timelines, liquidity depth, price, or uninterrupted access.
              </li>
              <li>
                <b>Risk Notice:</b> DEX pools and market making involve volatility and impermanent loss risks. Users should assess risk
                tolerance before participating.
              </li>
            </ul>
            <p className="mb-2">
              By using Trustfun.xyz, you acknowledge and agree to the graduation process and any associated changes in trading mechanics, fees,
              or platform features.
            </p>
          </section>
        );
      case 'wallets-security':
        return (
          <section
            id="wallets-security"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">5. Wallets & Security</h2>
            <ul className="list-disc pl-6 mb-2">
              <li>You are responsible for maintaining the security of your wallet, private keys, and any credentials used to access Trustfun.xyz.</li>
              <li>We will never ask for your private keys or seed phrases. Never share this information with anyone.</li>
              <li>Any loss or compromise of your wallet or credentials may result in the loss of your digital assets. We are not responsible for any such losses.</li>
            </ul>
          </section>
        );
      case 'prohibited-conduct':
        return (
          <section
            id="prohibited-conduct"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">8. Prohibited Conduct</h2>
            <p className="mb-2">You agree not to:</p>
            <ul className="list-disc pl-6 mb-2">
              <li>Use the Services for unlawful purposes</li>
              <li>Violate applicable laws or regulations</li>
              <li>Attempt to exploit, reverse-engineer, or harm the interface or underlying smart contracts</li>
              <li>Engage in market manipulation, fraud, or abusive behavior</li>
              <li>Use Trustfun in a jurisdiction where it is prohibited</li>
            </ul>
          </section>
        );
      case 'content-moderation':
        return (
          <section
            id="content-moderation"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">9. Content Moderation Standards</h2>
            <p className="mb-2">The following moderation standards apply to content submitted to Trustfun:</p>

            <h3 className="text-lg font-semibold text-yellow-500 mb-2 mt-4">9.1. Content Quality and Accuracy</h3>
            <p className="mb-2">All content submitted must be factually correct, reasonably well-researched, and verifiable. Submissions must be free from spelling, grammatical, or formatting errors.</p>

            <h3 className="text-lg font-semibold text-yellow-500 mb-2 mt-4">9.2. Content Standards and Safety</h3>
            <p className="mb-2">Content containing hate speech, discriminatory language, slurs, harassment, explicit sexual material, or material that promotes violence, abuse, or unlawful conduct is strictly prohibited.</p>

            <h3 className="text-lg font-semibold text-yellow-500 mb-2 mt-4">9.3. Legal and Compliance Review</h3>
            <p className="mb-2">All content must comply with applicable laws, regulations, and industry standards, including copyright, trademark, and accessibility requirements.</p>

            <h3 className="text-lg font-semibold text-yellow-500 mb-2 mt-4">9.4. Eligibility of Digital Assets</h3>
            <p className="mb-2">Any coin, token, or digital asset referenced must demonstrate organic activity and meet minimum requirements including documented organic trading volume, verifiable unique holders, and appropriate market capitalization thresholds.</p>

            <h3 className="text-lg font-semibold text-yellow-500 mb-2 mt-4">9.5. Moderation Workflow</h3>
            <p className="mb-2">Review Method: All content is manually reviewed by Trustfun staff prior to publication. Decision Criteria: Content violating standards will be rejected. Escalation: Reports may be submitted to our support team.</p>

            <h3 className="text-lg font-semibold text-yellow-500 mb-2 mt-4">9.6. Enforcement</h3>
            <p className="mb-2">Trustfun may reject, restrict, or remove content that violates these standards. Violations may result in suspension or termination of access.</p>
          </section>
        );
      case 'privacy':
        return (
          <section id="privacy" className="mb-6 rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">10. Privacy</h2>
            <p className="mb-2">
              Your use of Trustfun.xyz is subject to our{' '}
              <Link href="/privacy-policy" className="text-yellow-400 underline">
                Privacy Policy
              </Link>
              . By using the platform, you consent to the collection and use of your information as described therein.
            </p>
          </section>
        );
      case 'intellectual-property':
        return (
          <section
            id="intellectual-property"
            className="mb-6 rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">11. Intellectual Property</h2>
            <p className="mb-2">
              All content, trademarks, logos, and intellectual property on Trustfun.xyz are owned by us or our licensors. You may not use,
              copy, or distribute any content from the platform without our express written permission.
            </p>
          </section>
        );
      case 'disclaimer':
        return (
          <section
            id="disclaimer"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">12. Disclaimer</h2>
            <p className="mb-2">
              The Services are provided "as is" and "as available" without warranties of any kind. We disclaim all implied warranties including merchantability, fitness for a particular purpose, and non-infringement.
            </p>
          </section>
        );
      case 'limitation-of-liability':
        return (
          <section
            id="limitation-of-liability"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">13. Limitation of Liability</h2>
            <p className="mb-2">
              To the maximum extent permitted by law, we shall not be liable for any indirect, incidental, consequential, or punitive damages arising from or related to your use of the Services.
            </p>
          </section>
        );
      case 'indemnification':
        return (
          <section
            id="indemnification"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">14. Indemnification</h2>
            <p className="mb-2">
              You agree to indemnify and hold harmless Trustfun, its operators, developers, affiliates, and service providers from any claims, damages, losses, or expenses arising from your use of the Services.
            </p>
          </section>
        );
      case 'termination':
        return (
          <section
            id="termination"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">15. Termination</h2>
            <p className="mb-2">
              We may terminate or suspend your access to the Services at any time, with or without notice, for any reason. These Terms survive termination.
            </p>
          </section>
        );
      case 'governing-law':
        return (
          <section
            id="governing-law"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">16. Governing Law & Dispute Resolution</h2>
            <p className="mb-2">
              These Terms shall be governed by the laws of the British Virgin Islands. You agree to resolve any disputes through binding arbitration.
            </p>
          </section>
        );
      case 'third-party-services':
        return (
          <section
            id="third-party-services"
            className="mb-6 rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">17. Third-Party Services</h2>
            <p className="mb-2">
              Charts are powered by{' '}
              <a
                href="https://www.tradingview.com/"
                className="text-yellow-400 underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                TradingView
              </a>
              . The charts and trading data visualization features on Trustfun.xyz are powered by TradingView.
              TradingView is an independent third-party service provider. All rights to the TradingView technology, including but not limited to
              its charts, indicators, and data visualization tools, are owned by TradingView, Inc. We integrate TradingView's services to
              enhance your trading experience, but we do not own or control TradingView's intellectual property.
            </p>
            <p className="mb-2">
              Your use of TradingView features through Trustfun.xyz is subject to TradingView's{' '}
              <a
                href="https://www.tradingview.com/policies/"
                className="text-yellow-400 underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Terms of Use
              </a>{' '}
              and{' '}
              <a
                href="https://www.tradingview.com/privacy-policy/"
                className="text-yellow-400 underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </a>
              . We encourage you to review these policies when using TradingView-powered features on our platform.
            </p>
          </section>
        );
      case 'limitation-of-liability':
        return (
          <section
            id="limitation-of-liability"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">9. Limitation of Liability</h2>
            <ul className="list-disc pl-6 mb-2">
              <li>Trustfun.xyz is provided on "as is" and "as available" basis. We make no warranties or guarantees regarding the platform's availability, accuracy, or reliability.</li>
              <li>We are not liable for any direct, indirect, incidental, or consequential losses or damages arising from your use of Trustfun.xyz, including but not limited to loss of funds, data, or opportunities.</li>
              <li>You are solely responsible for your use of the platform and any decisions you make based on information or services provided.</li>
            </ul>
          </section>
        );
      case 'user-content-dmca':
        return (
          <section
            id="user-content-dmca"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">18. User Content, IPFS & DMCA</h2>
            <p className="mb-2">
              By uploading content, you grant us a non‑exclusive license to host, cache, display, and pin via IPFS/Pinata. You warrant you have
              rights to the content and it does not infringe third‑party IP. Because IPFS is public/immutable, removal may be impossible once
              mirrored. For takedowns, contact our DMCA agent via Telegram Support.
            </p>
          </section>
        );
      case 'changes':
        return (
          <section
            id="changes"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">19. Changes to Terms</h2>
            <p className="mb-2">
              We may update these Terms & Conditions at any time. Changes will be posted on this page and your continued use of Trustfun.xyz
              constitutes acceptance of the updated Terms. If you do not agree to the changes, you must stop using the platform.
            </p>
          </section>
        );
      case 'contact':
        return (
          <section
            id="contact"
            className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-10 hover:border-yellow-500/30 transition-colors"
          >
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">20. Contact</h2>
            <p className="mb-2">
              If you have any questions or concerns about these Terms & Conditions, please contact us at{' '}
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
              Terms & Conditions
            </h1>
            <p className="mt-2 max-w-2xl text-gray-300">
              Legal Terms and Conditions for Using Trustfun - Trading Platform Rules, Risks, and User Guidelines.
            </p>
          </div>
        </div>

        {/* Mobile: per spec, show full page details, no topic selection UI */}

        <div className="max-w-4xl mx-auto px-4 pb-12">
          <div>
            {tocItems.map((item) => (
              <React.Fragment key={item.id}>{renderSection(item.id)}</React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}