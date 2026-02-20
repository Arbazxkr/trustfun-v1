import React from 'react';
import { Composition } from 'remotion';
import { TerminalVideo } from './Terminal';
import { TrustfunHowItWorks } from './TrustfunHowItWorks';

export const RemotionRoot = () => {
    return (
        <>
            <Composition
                id="TerminalVideo"
                component={TerminalVideo}
                durationInFrames={900}
                fps={30}
                width={1280}
                height={720}
            />
            <Composition
                id="TrustfunHowItWorks"
                component={TrustfunHowItWorks}
                durationInFrames={1500} // ~25s @ 60fps
                fps={60}
                width={1920}
                height={1080}
            />
        </>
    );
};
