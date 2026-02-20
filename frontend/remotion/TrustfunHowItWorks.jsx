import { AbsoluteFill, useCurrentFrame, interpolate, spring, useVideoConfig, Video, Sequence } from 'remotion';
import React from 'react';

// Use a placeholder or import if available. Assuming user will fix path if needed.
// const videoSrc = require('../../out/video_30s.mp4'); 
// But dynamic require might fail. I'll use a string path and rely on Remotion handling or user moving it.
// Actually, I'll use the TerminalVideo component directly! No need for MP4 file! 
// This is much better: Composition inside Composition.
import { TerminalVideo } from './Terminal';

const TitleCard = ({ line1, line2, durationInFrames }) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    // Typewriter logic
    const chars1 = Math.floor(frame); // 1 char per frame
    const text1 = line1.substring(0, chars1);

    // Line 2 starts after line 1 finishes
    const start2 = line1.length + 10; // short pause
    const chars2 = Math.floor(Math.max(0, frame - start2));
    const text2 = line2.substring(0, chars2);

    const opacity = spring({ frame, fps, config: { damping: 200 } });

    return (
        <AbsoluteFill style={{ backgroundColor: 'black', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ textAlign: 'center', opacity }}>
                <h1 style={{ color: 'white', fontFamily: 'Inter, sans-serif', fontSize: 80, fontWeight: 'bold', margin: 0, lineHeight: 1.2 }}>
                    {text1}<span style={{ opacity: frame % 30 < 15 && chars1 < line1.length ? 1 : 0 }}>|</span>
                </h1>
                <h1 style={{ color: '#fbbf24', fontFamily: 'Inter, sans-serif', fontSize: 80, fontWeight: 'bold', margin: '20px 0 0 0', lineHeight: 1.2 }}>
                    {text2}<span style={{ opacity: frame % 30 < 15 && chars2 < line2.length && chars1 >= line1.length ? 1 : 0 }}>|</span>
                </h1>
            </div>
        </AbsoluteFill>
    );
};

export const TrustfunHowItWorks = () => {
    const { fps, durationInFrames } = useVideoConfig(); // Should be 60fps * 30s = 1800 frames?

    // Timings
    const card1Duration = 220;
    const card2Duration = 240;
    const videoDuration = 600; // 10s of Terminal video
    const card3Duration = 240;

    // Zoom logic for video
    // "Top aligned for first 2s, then zoom to top-left 125%"
    const videoStartFrame = card1Duration + card2Duration;
    const currentVideoFrame = useCurrentFrame() - videoStartFrame;

    const zoomProgress = spring({
        frame: currentVideoFrame - (2 * fps), // Start zoom after 2s
        fps,
        config: { damping: 200 }
    });

    const scale = interpolate(zoomProgress, [0, 1], [1, 1.25]);
    const translateY = interpolate(zoomProgress, [0, 1], [0, 100]); // Move down/up? Top-left zoom means translate positive Y and X?
    // Transform origin layout is easier.

    return (
        <AbsoluteFill style={{ backgroundColor: 'black' }}>
            <Sequence from={0} durationInFrames={card1Duration}>
                <TitleCard line1="Launch a token in seconds" line2="on Trustfun." durationInFrames={card1Duration} />
            </Sequence>

            <Sequence from={card1Duration} durationInFrames={card2Duration}>
                <TitleCard line1="Connect your wallet and run" line2="simple commands to deploy." durationInFrames={card2Duration} />
            </Sequence>

            <Sequence from={card1Duration + card2Duration} durationInFrames={videoDuration}>
                <AbsoluteFill style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    transformOrigin: 'top center',
                    transform: `scale(${scale}) translateY(${translateY}px)`
                }}>
                    {/* Reusing the Component directly! High quality vector! */}
                    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                        <TerminalVideo />
                    </div>
                </AbsoluteFill>
            </Sequence>

            <Sequence from={card1Duration + card2Duration + videoDuration} durationInFrames={card3Duration}>
                <TitleCard line1="Launch your token instantly" line2="on Solana with Trustfun." durationInFrames={card3Duration} />
            </Sequence>

            <Sequence from={card1Duration + card2Duration + videoDuration + card3Duration}>
                <AbsoluteFill style={{ backgroundColor: 'black', justifyContent: 'center', alignItems: 'center' }}>
                    <h1 style={{ color: '#fbbf24', fontSize: 100, fontFamily: 'sans-serif', fontWeight: 'bold' }}>Trustfun.xyz</h1>
                </AbsoluteFill>
            </Sequence>
        </AbsoluteFill>
    );
};
