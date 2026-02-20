'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Zap, Activity, Coins, Shield, ExternalLink, HelpCircle, CheckCircle, AlertTriangle, Wallet, Languages, ArrowRight, TrendingUp, PartyPopper, Scale } from 'lucide-react';
import Link from 'next/link';
import { useSolPrice } from '../../src/contexts/solPriceContext';

export default function HowItWorksPage() {
    const [lang, setLang] = useState('en');
    const [usdToInr, setUsdToInr] = useState(null); // No fallback
    const { price: solPrice } = useSolPrice();

    // Fetch INR Rate (Consistent with Footer)
    useEffect(() => {
        const fetchRate = () => {
            fetch('https://api.exchangerate-api.com/v4/latest/USD')
                .then(res => {
                    if (!res.ok) throw new Error('Failed to fetch rates');
                    return res.json();
                })
                .then(data => {
                    if (data.rates && data.rates.INR) {
                        setUsdToInr(data.rates.INR);
                    }
                })
                .catch(err => {
                    console.error("Failed to fetch INR rate", err);
                });
        };

        fetchRate();
        const interval = setInterval(fetchRate, 60000);
        return () => clearInterval(interval);
    }, []);

    // Price Calculations
    const prices = useMemo(() => {
        const solVal = (solPrice && usdToInr) ? Math.floor(solPrice * usdToInr).toLocaleString('en-IN') : '...';
        const usd1Val = usdToInr ? usdToInr.toFixed(2) : '...';

        return {
            sol: solVal,
            usd1: usd1Val
        };
    }, [solPrice, usdToInr]);

    // Launch Fee Text
    const launchFeeINR = useMemo(() => {
        if (!solPrice || !usdToInr) return null;
        return (0.025 * solPrice * usdToInr).toFixed(0);
    }, [solPrice, usdToInr]);

    const feeText = launchFeeINR ? `~0.025 SOL (~₹${launchFeeINR})` : "~0.025 SOL";
    const feeTextHi = launchFeeINR ? `~0.025 SOL (~₹${launchFeeINR})` : "~0.025 SOL";

    // Dynamic Content
    const CONTENT = {
        en: {
            navTitle: "New User Guide",
            mainTitle: "How Trustfun Works",
            subtitle: "Turn ideas into assets in seconds. Simple, fast, and built for everyone.",

            market: {
                title: "Live Market Prices (INR)",
                sol: "1 Solana (SOL) =",
                usd1: "1 USD1 (Stable) ="
            },

            trustfun: {
                title: "What is Trustfun?",
                description: "Trustfun is a platform where anyone can turn an idea, meme, or trend into a tradable digital asset in under a minute.",
                points: [
                    { text: `Launch for just ${feeText}. Launch fee is a one-time network cost from Solana to create your token.`, icon: Zap },
                    { text: "No coding. No complex setup.", icon: Activity },
                    { text: "Built on Solana for low fees and fast transactions.", icon: CheckCircle }
                ]
            },

            token: {
                title: "What is a Token?",
                description: "A token is a digital item that represents an idea, meme, person, or community. People can buy or sell it online.",
                mechanics: {
                    up: { title: "Fair Launch", text: "No pre-sale. No team tokens." },
                    down: { title: "Bonding Curve", text: "As more people buy, price increases. As people sell, price decreases." }
                },
                note: "Token prices can go up or down. Only trade what you can afford to lose."
            },

            wallet: {
                title: "What is a Wallet?",
                description: "A wallet is an app that lets you store and use digital money like Solana (SOL). It works like a digital bank account, but you control it.",
                listTitle: "Your wallet allows you to:",
                points: [
                    "Hold Solana",
                    "Send and receive funds",
                    "Connect to websites like Trustfun"
                ],
                important: {
                    title: "Important",
                    bullets: [
                        "Never share your seed phrase.",
                        "If someone asks for it, it is a scam.",
                        "Whoever has your seed phrase controls your wallet."
                    ]
                }
            },

            fees: {
                title: "Creator Fees",
                description: "Creator Fees are rewards earned by the person who launched the token. You earn a percentage of each trade on your token. Creator fees do not expire.",
                subtext: "More trading = more fees.",
                stats: [
                    { label: "Trading Fee", value: "Automatic" },
                    { label: "Claimable", value: "Anytime" },
                    { label: "Expiry", value: "Never" }
                ]
            },

            start: {
                title: "How to Start",
                subtitle: "To use Trustfun, you need Solana (SOL) in a wallet.",
                steps: [
                    {
                        num: "1",
                        title: "Get a Wallet",
                        text: "Download a Solana-compatible wallet app.",
                        links: [
                            { name: "Solflare", url: "https://solflare.com/download" },
                            { name: "Trust Wallet", url: "https://trustwallet.com/download" },
                            { name: "Jupiter", url: "https://jup.ag/mobile" }
                        ]
                    },
                    {
                        num: "2",
                        title: "Get Solana (SOL)",
                        text: "Buy Solana inside the wallet or transfer from an exchange (Binance, Coinbase, Jupiter).",
                        note: "(Note: KYC is usually required for fiat purchases)"
                    },
                    {
                        num: "3",
                        title: "Connect",
                        text: "Mobile: Open wallet use native browser not external . Desktop: Use extension. Visit trustfun.xyz"
                    },
                    {
                        num: "4",
                        title: "Launch / Trade",
                        text: "Connect securely. You are ready to trade or launch tokens!"
                    }
                ]
            },

            afterLaunch: {
                title: "After You Launch",
                points: [
                    "Your token becomes publicly tradable.",
                    "Anyone can buy or sell it.",
                    "You earn creator fees from trading activity."
                ]
            },

            safety: {
                title: "Stay Safe",
                description: "The crypto space has many supportive people, but also bad actors.",
                points: [
                    "Be careful who you trust.",
                    "Only use official support channels.",
                    "Never share your seed phrase."
                ]
            },

            disclaimer: {
                title: "Disclaimer",
                text: [
                    "Trustfun does not provide financial advice.",
                    "Token trading involves risk and prices can be volatile.",
                    "Users are responsible for complying with applicable local laws."
                ]
            },

            cta: {
                button: "Start Launching",
                text: "Join the community driving value on Trustfun."
            }
        },

        hi: {
            navTitle: "नया यूज़र गाइड",
            mainTitle: "Trustfun कैसे काम करता है",
            subtitle: "सेकंड में विचारों को एसेट में बदलें। सरल, तेज़ और सभी के लिए।",

            market: {
                title: "बाज़ार भाव (INR)",
                sol: "1 Solana (SOL) =",
                usd1: "1 USD1 (Stable) ="
            },

            trustfun: {
                title: "Trustfun क्या है?",
                description: "Trustfun एक प्लेटफ़ॉर्म है जहाँ कोई भी विचार, meme, या ट्रेंड को एक मिनट में ट्रेडेबल डिजिटल एसेट में बदल सकता है।",
                points: [
                    { text: `${feeTextHi} में लॉन्च करें। लॉन्च शुल्क सोलाना की ओर से टोकन बनाने के लिए एक बार की नेटवर्क लागत है।`, icon: Zap },
                    { text: "कोई कोडिंग नहीं। इंस्टेंट लिक्विडिटी।", icon: Activity },
                    { text: "Solana पर बना: तेज़ और कम फीस।", icon: CheckCircle }
                ]
            },

            token: {
                title: "टोकन क्या है?",
                description: "टोकन एक डिजिटल आइटम है जो किसी विचार, meme, या समुदाय का प्रतिनिधित्व करता है। लोग इसे ऑनलाइन खरीद/बेच सकते हैं।",
                mechanics: {
                    up: { title: "फेयर लॉन्च", text: "कोई प्री-सेल नहीं। कोई टीम टोकन नहीं।" },
                    down: { title: "बोंडिंग कर्व", text: "जब लोग खरीदते हैं, कीमत बढ़ती है। जब बेचते हैं, कीमत घटती है।" }
                },
                note: "टोकन की कीमतें ऊपर या नीचे जा सकती हैं। केवल उतना ट्रेड करें जितना आप खोने का जोखिम उठा सकते हैं।"
            },

            wallet: {
                title: "वॉलेट (Wallet) क्या है?",
                description: "वॉलेट एक ऐप है जो आपको Solana (SOL) जैसे डिजिटल पैसे स्टोर और उपयोग करने की सुविधा देता है। यह आपके डिजिटल बैंक जैसा है।",
                listTitle: "आपका वॉलेट आपको अनुमति देता है:",
                points: [
                    "Solana होल्ड करना",
                    "फंड भेजना/प्राप्त करना",
                    "Trustfun से कनेक्ट करना"
                ],
                important: {
                    title: "महत्वपूर्ण",
                    bullets: [
                        "अपना सीड फ्रेज़ कभी शेयर न करें।",
                        "यदि कोई मांगे, तो वह स्कैम है।",
                        "सीड फ्रेज़ जिसके पास है, वॉलेट उसका है।"
                    ]
                }
            },

            fees: {
                title: "क्रिएटर फीस",
                description: "क्रिएटर फीस वो रिवॉर्ड है जो टोकन लॉन्च करने वाले को मिलता है। आप अपने टोकन के हर ट्रेड का एक प्रतिशत कमाते हैं। क्रिएटर फीस कभी एक्सपायर नहीं होती।",
                subtext: "अधिक ट्रेडिंग = अधिक फीस।",
                stats: [
                    { label: "ट्रेडिंग फीस", value: "ऑटोमैटिक" },
                    { label: "क्लेम करें", value: "कभी भी" },
                    { label: "एक्सपायरी", value: "कभी नहीं" }
                ]
            },

            start: {
                title: "शुरुआत कैसे करें?",
                subtitle: "Trustfun यूज़ करने के लिए, आपको वॉलेट में Solana (SOL) चाहिए।",
                steps: [
                    {
                        num: "1",
                        title: "वॉलेट डाउनलोड करें",
                        text: "Solana-कम्पैटिबल वॉलेट डाउनलोड करें।",
                        links: [
                            { name: "Solflare", url: "https://solflare.com/download" },
                            { name: "Trust Wallet", url: "https://trustwallet.com/download" },
                            { name: "Jupiter", url: "https://jup.ag/mobile" }
                        ]
                    },
                    {
                        num: "2",
                        title: "Solana (SOL) खरीदें",
                        text: "वॉलेट में Solana खरीदें या एक्सचेंज (Binance/Coinbase) से ट्रांसफर करें।",
                        note: "(नोट: KYC की आवश्यकता हो सकती है)"
                    },
                    {
                        num: "3",
                        title: "कनेक्ट करें",
                        text: "मोबाइल: वॉलेट इंटरनल ब्राउज़र का उपयोग करें, बाहरी नहीं। डेस्कटॉप: एक्सटेंशन। trustfun.xyz पर जाएं।"
                    },
                    {
                        num: "4",
                        title: "ट्रेड / लॉन्च",
                        text: "Connect securely. You are ready to trade or launch tokens!"
                    }
                ]
            },

            afterLaunch: {
                title: "लॉन्च के बाद",
                points: [
                    "आपका टोकन सार्वजनिक रूप से ट्रेडेबल हो जाता है।",
                    "कोई भी इसे खरीद या बेच सकता है।",
                    "आप ट्रेडिंग गतिविधि से क्रिएटर फीस कमाते हैं।"
                ]
            },

            safety: {
                title: "सुरक्षित रहें",
                description: "क्रिप्टो में अच्छे लोग हैं, लेकिन स्कैमर भी हैं।",
                points: [
                    "सावधान रहें कि आप किस पर भरोसा करते हैं।",
                    "केवल आधिकारिक सपोर्ट का उपयोग करें।",
                    "सीड फ्रेज़ कभी शेयर न करें।"
                ]
            },

            disclaimer: {
                title: "अस्वीकरण (Disclaimer)",
                text: [
                    "Trustfun वित्तीय सलाह प्रदान नहीं करता।",
                    "टोकन ट्रेडिंग में जोखिम होता है और कीमतें अस्थिर हो सकती हैं।",
                    "उपयोगकर्ता स्थानीय कानूनों का पालन करने के लिए स्वयं जिम्मेदार हैं।"
                ]
            },

            cta: {
                button: "लॉन्च शुरू करें",
                text: "Trustfun पर कम्युनिटी में शामिल हों।"
            }
        }
    };

    const t = CONTENT[lang];

    return (
        <div className="min-h-screen relative bg-[#0f0f0f] text-zinc-100 font-sans selection:bg-yellow-500/30 pb-20">
            {/* Background Elements - Clean background to match Terms page */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
            </div>

            {/* Top Navigation Bar */}
            <div className="border-b border-white/5 bg-[#0f0f0f]/80 backdrop-blur-md sticky top-0 z-50">
                <div className="container mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-yellow-500 font-bold text-lg tracking-tight">
                        <HelpCircle className="w-5 h-5" />
                        <span>Documentation</span>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Language Toggle */}
                        <button
                            onClick={() => setLang(l => l === 'en' ? 'hi' : 'en')}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 hover:border-white/20 transition-all text-xs font-medium text-zinc-400 hover:text-white"
                        >
                            <Languages className="w-3.5 h-3.5" />
                            <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-6 py-12 max-w-6xl relative z-10">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-10 max-w-3xl mx-auto"
                >
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-6">
                        {t.mainTitle}
                    </h1>
                    <p className="text-lg text-zinc-400 leading-relaxed">
                        {t.subtitle}
                    </p>
                </motion.div>


                {/* Grid Layout - Professional Structure */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    {/* 1. What is Trustfun? */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="bg-zinc-900/50 border border-white/5 rounded-xl p-8 hover:border-white/10 transition-colors backdrop-blur-sm"
                    >
                        <div className="w-12 h-12 bg-zinc-800 rounded-lg flex items-center justify-center mb-6">
                            <Zap className="w-6 h-6 text-yellow-500" />
                        </div>
                        <h2 className="text-xl font-bold text-white mb-4">{t.trustfun.title}</h2>
                        <p className="text-zinc-400 mb-6 leading-relaxed">
                            {t.trustfun.description}
                        </p>
                        <ul className="space-y-3">
                            {t.trustfun.points.map((point, i) => (
                                <li key={i} className="flex items-center gap-3 text-sm text-zinc-300">
                                    <point.icon className="w-4 h-4 text-zinc-500" />
                                    <span>{point.text}</span>
                                </li>
                            ))}
                        </ul>
                    </motion.div>

                    {/* 2. What is a Token? */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="bg-zinc-900/50 border border-white/5 rounded-xl p-8 hover:border-white/10 transition-colors backdrop-blur-sm"
                    >
                        <div className="w-12 h-12 bg-zinc-800 rounded-lg flex items-center justify-center mb-6">
                            <Coins className="w-6 h-6 text-yellow-500" />
                        </div>
                        <h2 className="text-xl font-bold text-white mb-4">{t.token.title}</h2>
                        <p className="text-zinc-400 mb-6 leading-relaxed">
                            {t.token.description}
                        </p>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                                <span className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">{t.token.mechanics.up.title}</span>
                                <p className="text-xs text-zinc-400 mt-1">{t.token.mechanics.up.text}</p>
                            </div>
                            <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                                <span className="text-xs font-semibold text-rose-500 uppercase tracking-wider">{t.token.mechanics.down.title}</span>
                                <p className="text-xs text-zinc-400 mt-1">{t.token.mechanics.down.text}</p>
                            </div>
                        </div>
                        {/* Risk Warning */}
                        <div className="mt-4 pt-4 border-t border-white/5 flex gap-2">
                            <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0" />
                            <p className="text-xs text-yellow-500/80 italic">{t.token.note}</p>
                        </div>
                    </motion.div>

                    {/* 3. Wallet */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                        className="bg-zinc-900/50 border border-white/5 rounded-xl p-8 hover:border-white/10 transition-colors backdrop-blur-sm"
                    >
                        <div className="w-12 h-12 bg-zinc-800 rounded-lg flex items-center justify-center mb-6">
                            <Wallet className="w-6 h-6 text-yellow-500" />
                        </div>
                        <h2 className="text-xl font-bold text-white mb-4">{t.wallet.title}</h2>
                        <p className="text-zinc-400 mb-6 leading-relaxed">
                            {t.wallet.description}
                        </p>
                        <div className="bg-rose-500/5 border border-rose-500/10 rounded-lg p-4">
                            <h4 className="flex items-center gap-2 text-rose-400 font-medium text-sm mb-2">
                                <AlertTriangle className="w-4 h-4" /> {t.wallet.important.title}
                            </h4>
                            <ul className="space-y-1">
                                {t.wallet.important.bullets.map((b, i) => (
                                    <li key={i} className="text-xs text-zinc-400 flex items-start gap-2">
                                        <span className="text-rose-500/50">•</span> {b}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </motion.div>

                    {/* 4. Creator Fees */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        transition={{ duration: 0.5, delay: 0.4 }}
                        className="bg-zinc-900/50 border border-white/5 rounded-xl p-8 hover:border-white/10 transition-colors backdrop-blur-sm"
                    >
                        <div className="w-12 h-12 bg-zinc-800 rounded-lg flex items-center justify-center mb-6">
                            <Activity className="w-6 h-6 text-yellow-500" />
                        </div>
                        <h2 className="text-xl font-bold text-white mb-4">{t.fees.title}</h2>
                        <p className="text-zinc-400 mb-6 leading-relaxed">
                            {t.fees.description}
                        </p>
                        <div className="grid grid-cols-3 gap-2 mt-auto">
                            {t.fees.stats.map((stat, i) => (
                                <div key={i} className="text-center p-3 bg-zinc-800/50 rounded-lg">
                                    <div className="text-[10px] uppercase text-zinc-500 font-bold tracking-wider mb-1">{stat.label}</div>
                                    <div className="text-sm font-medium text-white">{stat.value}</div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>

                {/* Full Width: Getting Started */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.6 }}
                    className="bg-zinc-900/80 backdrop-blur-md border border-white/5 rounded-xl p-8 md:p-12 mb-8"
                >
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-10 gap-4">
                        <div>
                            <h2 className="text-2xl font-bold text-white mb-2">{t.start.title}</h2>
                            <p className="text-zinc-400">{t.start.subtitle}</p>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                            {t.start.steps[0].links.map((link, i) => (
                                <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300 rounded-lg transition-colors">
                                    {link.name}
                                </a>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 px-2">
                        {t.start.steps.map((step, i) => (
                            <div key={i} className="relative group">
                                <div className="text-4xl font-bold text-zinc-800 mb-4 group-hover:text-yellow-500/20 transition-colors">
                                    {step.num}
                                </div>
                                <h3 className="text-white font-medium mb-2">{step.title}</h3>
                                <p className="text-sm text-zinc-400 leading-relaxed">
                                    {step.text}
                                </p>
                                {i < 3 && (
                                    <div className="hidden md:block absolute top-8 -right-4 w-8 h-[1px] bg-zinc-800" />
                                )}
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* After Launch Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.6 }}
                    className="bg-gradient-to-r from-zinc-900/80 to-zinc-800/80 backdrop-blur-md border border-yellow-500/10 rounded-xl p-8 mb-8"
                >
                    <div className="flex flex-col md:flex-row gap-6 items-center">
                        <div className="w-12 h-12 bg-yellow-500/10 rounded-full flex items-center justify-center shrink-0">
                            <PartyPopper className="w-6 h-6 text-yellow-500" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">{t.afterLaunch.title}</h3>
                            <ul className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {t.afterLaunch.points.map((pt, i) => (
                                    <li key={i} className="flex items-center gap-3 text-sm text-zinc-300">
                                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                                        <span>{pt}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </motion.div>

                {/* CTA */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                    className="text-center pt-8"
                >
                    <Link
                        href="/launch-token"
                        className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-semibold text-sm transition-all hover:translate-y-[-1px]"
                    >
                        <span>{t.cta.button}</span>
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                </motion.div>

                {/* Disclaimer */}
                <div className="mt-16 pt-8 border-t border-white/5 text-center">
                    <h4 className="flex items-center justify-center gap-2 text-[10px] items-center text-zinc-500 font-bold uppercase tracking-wider mb-4">
                        <Scale className="w-3 h-3" />
                        {t.disclaimer.title}
                    </h4>
                    <div className="text-[10px] text-zinc-600 space-y-1 max-w-2xl mx-auto">
                        {t.disclaimer.text.map((line, i) => (
                            <p key={i}>{line}</p>
                        ))}
                    </div>
                </div>

            </div>
        </div>
    );
}
