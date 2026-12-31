import { useEffect, useRef, useState } from 'react';
import { MarioGameEngine } from '../game/mario/engine';
import { ALL_LEVELS } from '../game/mario/levels';
import { HudSnapshot, VIEW_HEIGHT, VIEW_WIDTH } from '../game/mario/types';

interface MarioGamePageProps {
  onExit: () => void;
}

const INITIAL_HUD: HudSnapshot = {
  mode: 'TITLE',
  score: 0,
  highScore: 0,
  coins: 0,
  totalCoins: 0,
  lives: 3,
  unlimitedLives: true,
  worldLabel: '1-1',
  levelName: 'Sunlit Plains',
  levelIndex: 0,
  totalLevels: ALL_LEVELS.length,
  timeLeft: 400,
  power: 'small',
  starActive: false,
  muted: false,
  loopNumber: 1,
  clearedLevels: [],
  bossHp: 0,
  bossMaxHp: 0,
  stageBonusPoints: 0,
  stageTimeBonus: 0
};

export function MarioGamePage({ onExit }: MarioGamePageProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MarioGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showStageSelect, setShowStageSelect] = useState(false);
  const [touchState, setTouchState] = useState<Record<string, boolean>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new MarioGameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    syncFullscreen();
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  const toggleFullscreen = async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const el = shellRef.current as (HTMLDivElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    }) | null;

    const currentlyFull = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
    try {
      if (currentlyFull) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
        setIsFullscreen(false);
      } else if (el && (el.requestFullscreen || el.webkitRequestFullscreen)) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
        setIsFullscreen(true);
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        if (orientation?.lock) {
          orientation.lock('landscape').catch(() => {});
        }
      } else {
        setIsFullscreen((prev) => !prev);
      }
    } catch {
      // Fallback: CSS fullscreen layout fills the viewport smoothly even in iOS Safari / iframes
      setIsFullscreen((prev) => !prev);
    }
  };

  useEffect(() => {
    const mapKey = (
      code: string
    ):
      | 'left'
      | 'right'
      | 'up'
      | 'down'
      | 'jump'
      | 'run'
      | 'fire'
      | 'pause'
      | 'mute'
      | 'fullscreen'
      | null => {
      switch (code) {
        case 'ArrowLeft':
        case 'KeyA':
          return 'left';
        case 'ArrowRight':
        case 'KeyD':
          return 'right';
        case 'ArrowUp':
        case 'KeyW':
          return 'up';
        case 'ArrowDown':
        case 'KeyS':
          return 'down';
        case 'Space':
        case 'KeyZ':
        case 'KeyK':
          return 'jump';
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyX':
        case 'KeyJ':
          return 'fire';
        case 'KeyP':
        case 'Escape':
          return 'pause';
        case 'KeyM':
          return 'mute';
        case 'KeyF':
          return 'fullscreen';
        default:
          return null;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const action = mapKey(e.code);
      if (!action) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      const engine = engineRef.current;
      if (!engine) return;
      if (action === 'pause') {
        if (showStageSelect) {
          setShowStageSelect(false);
        } else {
          engine.togglePause();
        }
        return;
      }
      if (action === 'mute') {
        engine.toggleMute();
        return;
      }
      if (action === 'fullscreen') {
        void toggleFullscreen();
        return;
      }
      engine.setInputKey(action, true);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const action = mapKey(e.code);
      if (!action || action === 'pause' || action === 'mute' || action === 'fullscreen') return;
      engineRef.current?.setInputKey(action, false);
    };

    const handleBlur = () => {
      const engine = engineRef.current;
      if (!engine) return;
      (['left', 'right', 'up', 'down', 'jump', 'fire'] as const).forEach((k) =>
        engine.setInputKey(k, false)
      );
      setTouchState({});
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [showStageSelect]);

  const bindTouchControl = (control: 'left' | 'right' | 'down' | 'jump' | 'fire') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setTouchState((prev) => ({ ...prev, [control]: true }));
      engineRef.current?.setInputKey(control, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setTouchState((prev) => ({ ...prev, [control]: false }));
      engineRef.current?.setInputKey(control, false);
    },
    onPointerCancel: () => {
      setTouchState((prev) => ({ ...prev, [control]: false }));
      engineRef.current?.setInputKey(control, false);
    },
    onLostPointerCapture: () => {
      setTouchState((prev) => ({ ...prev, [control]: false }));
      engineRef.current?.setInputKey(control, false);
    },
    onContextMenu: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
    }
  });

  const handlePickStage = (index: number) => {
    setShowStageSelect(false);
    engineRef.current?.selectLevel(index);
  };

  const powerLabel = hud.starActive
    ? 'STAR'
    : hud.power === 'fire'
      ? 'FIRE'
      : hud.power === 'big'
        ? 'SUPER'
        : 'SMALL';

  const isActivePlay = (hud.mode === 'PLAYING' || hud.mode === 'WARPING') && !showStageSelect;

  return (
    <div
      ref={shellRef}
      className={`mario-shell ${isFullscreen ? 'is-fullscreen' : ''} ${isActivePlay ? 'is-playing' : 'is-menu'}`}
      role="application"
      aria-label="Super Mario Bros Endless Edition"
    >
      {/* Top Arcade HUD Bar */}
      <header className="mario-hud">
        <div className="mario-hud-left">
          <button
            type="button"
            className="mario-btn mario-btn-ghost"
            onClick={onExit}
            aria-label="Back to website"
          >
            ← Site
          </button>
          <div className="mario-stat">
            <span className="mario-stat-label">SCORE</span>
            <span className="mario-stat-val">{String(hud.score).padStart(6, '0')}</span>
          </div>
          <div className="mario-stat mario-stat-coins">
            <span className="mario-stat-label">COINS</span>
            <span className="mario-stat-val">● {String(hud.coins).padStart(2, '0')}</span>
          </div>
        </div>

        <div className="mario-hud-center">
          <div className="mario-stat">
            <span className="mario-stat-label">WORLD</span>
            <span className="mario-stat-val">
              {hud.worldLabel}
              {hud.loopNumber > 1 ? ` +${hud.loopNumber - 1}` : ''}
            </span>
          </div>
          <div className="mario-stat">
            <span className="mario-stat-label">TIME</span>
            <span className="mario-stat-val">{String(hud.timeLeft).padStart(3, '0')}</span>
          </div>
          <div className="mario-stat">
            <span className="mario-stat-label">LIVES</span>
            <span className="mario-stat-val">{hud.unlimitedLives ? '∞' : hud.lives}</span>
          </div>
          <div className="mario-stat mario-stat-power">
            <span className="mario-stat-label">FORM</span>
            <span className="mario-stat-val">{powerLabel}</span>
          </div>
        </div>

        <div className="mario-hud-right">
          <button
            type="button"
            className="mario-btn mario-btn-ghost"
            onClick={() => setShowStageSelect((s) => !s)}
            aria-label="Open stage select"
          >
            Stages
          </button>
          <button
            type="button"
            className="mario-btn mario-btn-ghost"
            onClick={() => engineRef.current?.toggleMute()}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {hud.muted ? 'Muted' : 'Sound'}
          </button>
          <button
            type="button"
            className="mario-btn mario-btn-ghost mario-btn-fullscreen"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? 'Exit Full' : 'Full'}
          </button>
          {hud.mode === 'PLAYING' || hud.mode === 'PAUSED' ? (
            <button
              type="button"
              className="mario-btn mario-btn-ghost"
              onClick={() => engineRef.current?.togglePause()}
              aria-label={hud.mode === 'PAUSED' ? 'Resume game' : 'Pause game'}
            >
              {hud.mode === 'PAUSED' ? 'Resume' : 'Pause'}
            </button>
          ) : null}
        </div>
      </header>

      {/* Canvas Stage */}
      <main className="mario-stage">
        <div className="mario-screen-wrap">
          <canvas
            ref={canvasRef}
            width={VIEW_WIDTH}
            height={VIEW_HEIGHT}
            className="mario-canvas"
          />

          {/* Boss HP bar during Castle boss fights */}
          {hud.mode === 'PLAYING' && hud.bossMaxHp > 0 && (
            <div className="mario-boss-bar" role="status" aria-label={`Boss HP ${hud.bossHp} of ${hud.bossMaxHp}`}>
              <span className="mario-boss-label">FORTRESS BOSS</span>
              <div className="mario-boss-track">
                <div
                  className="mario-boss-fill"
                  style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
                />
              </div>
              <span className="mario-boss-count">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
          )}

          {/* TITLE OVERLAY */}
          {hud.mode === 'TITLE' && !showStageSelect && (
            <div className="mario-overlay">
              <div className="mario-panel mario-title-panel">
                <p className="mario-eyebrow">NO LIMITS ARCADE EDITION</p>
                <h1 className="mario-title">Super Mario Bros</h1>
                <p className="mario-subtitle">
                  4 Worlds · 8 Stages · Warp Pipes · Fire Power · Castle Bosses · Endless Loop
                </p>

                <div className="mario-actions">
                  <button
                    type="button"
                    className="mario-btn mario-btn-primary"
                    onClick={() => engineRef.current?.startNewGame(0)}
                  >
                    Play Game
                  </button>
                  <button
                    type="button"
                    className="mario-btn mario-btn-secondary"
                    onClick={() => setShowStageSelect(true)}
                  >
                    Stage Select (All Unlocked)
                  </button>
                </div>

                <div className="mario-mode-toggle" role="group" aria-label="Lives mode">
                  <button
                    type="button"
                    className={hud.unlimitedLives ? 'mario-mode-opt active' : 'mario-mode-opt'}
                    onClick={() => engineRef.current?.setUnlimitedLives(true)}
                  >
                    Unlimited Lives (∞)
                  </button>
                  <button
                    type="button"
                    className={!hud.unlimitedLives ? 'mario-mode-opt active' : 'mario-mode-opt'}
                    onClick={() => engineRef.current?.setUnlimitedLives(false)}
                  >
                    Classic 3 Lives
                  </button>
                </div>

                <div className="mario-records">
                  <span>BEST: {String(hud.highScore).padStart(6, '0')}</span>
                  <span>CLEARED: {hud.clearedLevels.length}/{hud.totalLevels}</span>
                  <span>TOTAL COINS: {hud.totalCoins}</span>
                </div>

                <p className="mario-controls-hint">
                  Arrows / WASD: Move · Space / Z: Jump · Shift / X: Run &amp; Fire · Down on marked pipe: Bonus Room
                </p>
              </div>
            </div>
          )}

          {/* PAUSED OVERLAY */}
          {hud.mode === 'PAUSED' && !showStageSelect && (
            <div className="mario-overlay">
              <div className="mario-panel">
                <h2 className="mario-modal-title">Paused</h2>
                <p className="mario-subtitle">
                  World {hud.worldLabel} — {hud.levelName}
                </p>
                <div className="mario-actions">
                  <button
                    type="button"
                    className="mario-btn mario-btn-primary"
                    onClick={() => engineRef.current?.togglePause()}
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    className="mario-btn mario-btn-secondary"
                    onClick={() => engineRef.current?.replayLevel()}
                  >
                    Restart Stage
                  </button>
                  <button
                    type="button"
                    className="mario-btn mario-btn-ghost"
                    onClick={() => engineRef.current?.returnToTitle()}
                  >
                    Title Screen
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE CLEAR OVERLAY */}
          {hud.mode === 'STAGE_CLEAR' && !showStageSelect && (
            <div className="mario-overlay">
              <div className="mario-panel">
                <p className="mario-eyebrow">WORLD {hud.worldLabel} COMPLETE</p>
                <h2 className="mario-modal-title">Stage Clear!</h2>
                <div className="mario-summary">
                  <div>
                    <span>Stage Bonus</span>
                    <strong>+{hud.stageBonusPoints}</strong>
                  </div>
                  <div>
                    <span>Time Bonus</span>
                    <strong>+{hud.stageTimeBonus}</strong>
                  </div>
                  <div>
                    <span>Total Score</span>
                    <strong>{String(hud.score).padStart(6, '0')}</strong>
                  </div>
                </div>
                <div className="mario-actions">
                  <button
                    type="button"
                    className="mario-btn mario-btn-primary"
                    onClick={() => engineRef.current?.nextLevelOrLoop()}
                  >
                    Next Stage
                  </button>
                  <button
                    type="button"
                    className="mario-btn mario-btn-secondary"
                    onClick={() => engineRef.current?.replayLevel()}
                  >
                    Replay
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VICTORY / ENDLESS LOOP OVERLAY */}
          {hud.mode === 'VICTORY' && !showStageSelect && (
            <div className="mario-overlay">
              <div className="mario-panel">
                <p className="mario-eyebrow">ALL 8 STAGES CONQUERED</p>
                <h2 className="mario-modal-title">Victory!</h2>
                <p className="mario-subtitle">
                  Final Score: {String(hud.score).padStart(6, '0')} · Best: {String(hud.highScore).padStart(6, '0')}
                </p>
                <div className="mario-actions">
                  <button
                    type="button"
                    className="mario-btn mario-btn-primary"
                    onClick={() => engineRef.current?.nextLevelOrLoop()}
                  >
                    Endless Loop +{hud.loopNumber}
                  </button>
                  <button
                    type="button"
                    className="mario-btn mario-btn-secondary"
                    onClick={() => setShowStageSelect(true)}
                  >
                    Stage Select
                  </button>
                  <button
                    type="button"
                    className="mario-btn mario-btn-ghost"
                    onClick={() => engineRef.current?.returnToTitle()}
                  >
                    Title Screen
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* GAME OVER (Classic 3-Life Mode Only) */}
          {hud.mode === 'GAME_OVER' && !showStageSelect && (
            <div className="mario-overlay">
              <div className="mario-panel">
                <p className="mario-eyebrow">CLASSIC MODE</p>
                <h2 className="mario-modal-title">Game Over</h2>
                <p className="mario-subtitle">
                  Score: {String(hud.score).padStart(6, '0')} · Best: {String(hud.highScore).padStart(6, '0')}
                </p>
                <div className="mario-actions">
                  <button
                    type="button"
                    className="mario-btn mario-btn-primary"
                    onClick={() => engineRef.current?.replayLevel()}
                  >
                    Retry World {hud.worldLabel}
                  </button>
                  <button
                    type="button"
                    className="mario-btn mario-btn-secondary"
                    onClick={() => {
                      engineRef.current?.setUnlimitedLives(true);
                      engineRef.current?.replayLevel();
                    }}
                  >
                    Switch to Unlimited Lives
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE SELECT OVERLAY (All 8 Unlocked) */}
          {showStageSelect && (
            <div className="mario-overlay">
              <div className="mario-panel mario-stages-panel">
                <div className="mario-stages-head">
                  <div>
                    <p className="mario-eyebrow">ALL STAGES UNLOCKED</p>
                    <h2 className="mario-modal-title">Select World</h2>
                  </div>
                  <button
                    type="button"
                    className="mario-btn mario-btn-ghost"
                    onClick={() => setShowStageSelect(false)}
                  >
                    Close
                  </button>
                </div>

                <div className="mario-stage-grid">
                  {ALL_LEVELS.map((lvl) => {
                    const cleared = hud.clearedLevels.includes(lvl.index);
                    const isCurrent = hud.levelIndex === lvl.index;
                    return (
                      <button
                        key={lvl.worldLabel}
                        type="button"
                        className={`mario-stage-card ${isCurrent ? 'current' : ''} ${cleared ? 'cleared' : ''}`}
                        onClick={() => handlePickStage(lvl.index)}
                      >
                        <span className="mario-stage-world">World {lvl.worldLabel}</span>
                        <span className="mario-stage-name">{lvl.name}</span>
                        <span className="mario-stage-meta">
                          {lvl.theme.toUpperCase()} {cleared ? '· CLEARED' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile / Touch Controls */}
      <footer className="mario-touch-bar" aria-label="Touch game controls">
        <div className="mario-touch-dpad">
          <button
            type="button"
            className={`mario-touch-btn ${touchState.left ? 'pressed' : ''}`}
            aria-label="Move Left"
            {...bindTouchControl('left')}
          >
            ◀
          </button>
          <button
            type="button"
            className={`mario-touch-btn ${touchState.down ? 'pressed' : ''}`}
            aria-label="Crouch or enter warp pipe"
            {...bindTouchControl('down')}
          >
            ▼
          </button>
          <button
            type="button"
            className={`mario-touch-btn ${touchState.right ? 'pressed' : ''}`}
            aria-label="Move Right"
            {...bindTouchControl('right')}
          >
            ▶
          </button>
        </div>

        <div className="mario-touch-actions">
          <button
            type="button"
            className={`mario-touch-btn mario-touch-fire ${touchState.fire ? 'pressed' : ''}`}
            aria-label="Run or shoot fireball"
            {...bindTouchControl('fire')}
          >
            B · FIRE
          </button>
          <button
            type="button"
            className={`mario-touch-btn mario-touch-jump ${touchState.jump ? 'pressed' : ''}`}
            aria-label="Jump"
            {...bindTouchControl('jump')}
          >
            A · JUMP
          </button>
        </div>
      </footer>
    </div>
  );
}
