import React, { useRef, useEffect, useCallback } from 'react';

const VIDEO_URL = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_083109_283f3553-e28f-428b-a723-d639c617eb2b.mp4';
const FADE_DURATION = 0.5; // seconds

const VideoBackground = () => {
    const videoRef = useRef(null);
    const rafRef = useRef(null);

    const updateOpacity = useCallback(() => {
        const video = videoRef.current;
        if (!video || !video.duration || video.paused) {
            rafRef.current = requestAnimationFrame(updateOpacity);
            return;
        }

        const { currentTime, duration } = video;

        let opacity = 1;

        // Fade in during the first FADE_DURATION seconds
        if (currentTime < FADE_DURATION) {
            opacity = currentTime / FADE_DURATION;
        }
        // Fade out during the last FADE_DURATION seconds
        else if (currentTime > duration - FADE_DURATION) {
            opacity = (duration - currentTime) / FADE_DURATION;
        }

        video.style.opacity = Math.max(0, Math.min(1, opacity));
        rafRef.current = requestAnimationFrame(updateOpacity);
    }, []);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        // Start the rAF loop
        rafRef.current = requestAnimationFrame(updateOpacity);

        // Manual seamless loop with fade
        const handleEnded = () => {
            video.style.opacity = '0';
            setTimeout(() => {
                video.currentTime = 0;
                video.play().catch(() => {});
            }, 100);
        };

        video.addEventListener('ended', handleEnded);

        return () => {
            video.removeEventListener('ended', handleEnded);
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
            }
        };
    }, [updateOpacity]);

    return (
        <div
            className="absolute z-0 overflow-hidden pointer-events-none"
            style={{ top: '300px', inset: 'auto 0 0 0' }}
        >
            {/* Video element */}
            <video
                ref={videoRef}
                src={VIDEO_URL}
                muted
                playsInline
                autoPlay
                className="w-full h-full object-cover"
                style={{ opacity: 0 }}
            />

            {/* Gradient overlay — fades video edges into the background */}
            <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background" />
        </div>
    );
};

export default VideoBackground;
