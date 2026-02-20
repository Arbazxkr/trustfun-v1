import { AbsoluteFill, useVideoConfig, useCurrentFrame, interpolate, spring } from 'remotion';
import React from 'react';

const AnimatedCheck = ({ delay }) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const progress = spring({
        frame: frame - delay,
        fps,
        config: { damping: 100, stiffness: 200 }
    });

    const pathLength = 100; // Approximate
    const strokeDashoffset = interpolate(progress, [0, 1], [pathLength, 0]);

    const opacity = interpolate(progress, [0, 0.2], [0, 1]);

    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginLeft: 10, opacity }}>
            <path
                d="M20 6L9 17L4 12"
                stroke="#10b981"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                    strokeDasharray: pathLength,
                    strokeDashoffset,
                }}
            />
        </svg>
    );
};

const TerminalLine = ({ text, startFrame, showCheck, checkDelay = 40 }) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    // Typing effect
    const progress = spring({
        frame: frame - startFrame,
        fps,
        config: { damping: 200 },
    });

    const charsShown = Math.floor(text.length * progress);
    const visibleText = text.substring(0, charsShown);

    return (
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16, fontFamily: 'monospace', fontSize: 24, fontWeight: 'bold', height: 36 }}>
            <span style={{ color: '#aaa', marginRight: 12 }}>{'>'}</span>
            <span style={{ color: '#0f0f0f' }}>{visibleText}</span>
            {showCheck && (
                <AnimatedCheck delay={startFrame + (text.length * 2) + checkDelay} />
            )}
        </div>
    );
};

export const TerminalVideo = () => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const opacity = spring({
        frame,
        fps,
        config: { damping: 200 },
    });

    // Content tailored for a 30s video
    return (
        <AbsoluteFill style={{ backgroundColor: '#ffffff', justifyContent: 'center', alignItems: 'center' }}>
            {/* Window Container */}
            <div style={{
                width: '90%',
                height: '80%',
                backgroundColor: '#fff',
                borderRadius: 24,
                boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 0.2)',
                border: '1px solid #e5e7eb',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                opacity,
                transform: `scale(${interpolate(opacity, [0, 1], [0.95, 1])})`
            }}>
                {/* Top Bar */}
                <div style={{
                    height: 56,
                    borderBottom: '1px solid #f3f4f6',
                    display: 'flex',
                    alignItems: 'center',
                    paddingLeft: 24,
                    backgroundColor: '#f9fafb'
                }}>
                    <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#ef4444', marginRight: 10 }}></div>
                    <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#f59e0b', marginRight: 10 }}></div>
                    <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#10b981' }}></div>
                    <div style={{ flex: 1, textAlign: 'center', color: '#9ca3af', fontSize: 15, fontFamily: 'sans-serif', fontWeight: 500, paddingRight: 70 }}>
                        trustfun-cli — zsh — 30s Demo
                    </div>
                </div>

                {/* Terminal Body */}
                <div style={{ flex: 1, padding: 48, paddingTop: 40, display: 'flex', flexDirection: 'column' }}>
                    <TerminalLine text="trustfun init" startFrame={30} showCheck={true} />
                    <TerminalLine text="Connect Wallet..." startFrame={150} showCheck={true} />
                    <TerminalLine text="Create Token --auto" startFrame={270} showCheck={true} />
                    <TerminalLine text="Launch Market (Bonding Curve)" startFrame={390} showCheck={true} />
                    <TerminalLine text="Monitoring Trading Volume..." startFrame={550} showCheck={true} />
                    <TerminalLine text="Creator Fees: +12.5 SOL [Claim]" startFrame={700} showCheck={true} checkDelay={20} />

                    {/* Blinking Cursor */}
                    {(frame > 820) && (
                        <div style={{
                            width: 12,
                            height: 28,
                            backgroundColor: '#0f0f0f',
                            marginTop: 8,
                            animation: 'blink 1s step-end infinite',
                            display: Math.floor(frame / 30) % 2 === 0 ? 'block' : 'none'
                        }}></div>
                    )}
                </div>
            </div>
        </AbsoluteFill>
    );
};
