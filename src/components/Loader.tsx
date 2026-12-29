import { useCallback, useEffect, useRef, useState } from 'react';
import { LOGO_GIF_URL } from '../data/siteData';

// Mukesh_ghost_style_1ce595af.gif has 190 frames at 50ms each (9,500ms total).
// Advance at 9,400ms so the logo transitions out right as frame 189 finishes erasing,
// preventing a flash of frame 0 restarting.
const GIF_PLAYBACK_MS = 9400;
const WELCOME_DURATION_MS = 2600;
const MAX_LOGO_LOAD_WAIT_MS = 3500;
const EXIT_DURATION_MS = 750;

type SplashPhase = 'waiting' | 'logo' | 'welcome' | 'exiting';

interface LoaderProps {
  onExitStart?: () => void;
}

export function Loader({ onExitStart }: LoaderProps) {
  const [phase, setPhase] = useState<SplashPhase>('waiting');
  const [mounted, setMounted] = useState(true);

  const phaseRef = useRef<SplashPhase>('waiting');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onExitStartRef = useRef(onExitStart);
  const startedLogoRef = useRef(false);
  const loadFallbackTimerRef = useRef<number | undefined>(undefined);
  const stageTimerRef = useRef<number | undefined>(undefined);
  const unmountTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    onExitStartRef.current = onExitStart;
  }, [onExitStart]);

  const clearAllTimers = useCallback(() => {
    if (loadFallbackTimerRef.current !== undefined) {
      window.clearTimeout(loadFallbackTimerRef.current);
      loadFallbackTimerRef.current = undefined;
    }
    if (stageTimerRef.current !== undefined) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = undefined;
    }
    if (unmountTimerRef.current !== undefined) {
      window.clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = undefined;
    }
  }, []);

  const triggerExit = useCallback(() => {
    if (phaseRef.current === 'exiting') return;
    phaseRef.current = 'exiting';
    clearAllTimers();
    setPhase('exiting');
    onExitStartRef.current?.();
    unmountTimerRef.current = window.setTimeout(() => {
      setMounted(false);
    }, EXIT_DURATION_MS);
  }, [clearAllTimers]);

  const startWelcomePhase = useCallback(() => {
    if (phaseRef.current === 'welcome' || phaseRef.current === 'exiting') return;
    phaseRef.current = 'welcome';
    clearAllTimers();
    setPhase('welcome');
    stageTimerRef.current = window.setTimeout(() => {
      triggerExit();
    }, WELCOME_DURATION_MS);
  }, [clearAllTimers, triggerExit]);

  const startLogoPhase = useCallback(() => {
    if (startedLogoRef.current || phaseRef.current === 'welcome' || phaseRef.current === 'exiting') {
      return;
    }
    startedLogoRef.current = true;
    phaseRef.current = 'logo';
    if (loadFallbackTimerRef.current !== undefined) {
      window.clearTimeout(loadFallbackTimerRef.current);
      loadFallbackTimerRef.current = undefined;
    }
    setPhase('logo');
    stageTimerRef.current = window.setTimeout(() => {
      startWelcomePhase();
    }, GIF_PLAYBACK_MS);
  }, [startWelcomePhase]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      startLogoPhase();
    } else {
      loadFallbackTimerRef.current = window.setTimeout(() => {
        startWelcomePhase();
      }, MAX_LOGO_LOAD_WAIT_MS);
    }

    return () => {
      startedLogoRef.current = false;
      phaseRef.current = 'waiting';
      clearAllTimers();
    };
  }, [clearAllTimers, startLogoPhase, startWelcomePhase]);

  if (!mounted) return null;

  const isLogoVisible = phase === 'waiting' || phase === 'logo';
  const isWelcomeVisible = phase === 'welcome' || phase === 'exiting';

  const loaderClass = [
    phase === 'logo' ? 'splash-phase-logo' : '',
    phase === 'welcome' ? 'splash-phase-welcome' : '',
    phase === 'exiting' ? 'loader-exit' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      id="loader"
      className={loaderClass || undefined}
      role="status"
      aria-live="polite"
      aria-hidden={phase === 'exiting'}
    >
      {isLogoVisible && (
        <div className="splash-stage splash-stage-logo">
          <img
            ref={imgRef}
            src={LOGO_GIF_URL}
            alt="Mukesh B Logo"
            className="splash-logo-gif"
            fetchPriority="high"
            decoding="sync"
            onLoad={startLogoPhase}
            onError={startWelcomePhase}
          />
        </div>
      )}

      {isWelcomeVisible && (
        <div className="splash-stage splash-stage-welcome">
          <div className="splash-welcome-glow" aria-hidden="true" />
          <div className="splash-welcome-card">
            <h1 className="splash-welcome-heading">
              <span className="splash-word splash-word-one">Welcome,</span>{' '}
              <span className="splash-word splash-word-two color">Everyone!</span>
            </h1>
            <span className="splash-welcome-line" aria-hidden="true" />
          </div>
        </div>
      )}

      <button
        type="button"
        className="splash-skip-btn"
        onClick={triggerExit}
        aria-label="Skip intro"
      >
        Skip
      </button>
    </div>
  );
}
