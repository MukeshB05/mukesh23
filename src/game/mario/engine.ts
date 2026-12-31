import { ALL_LEVELS, cloneZoneTiles } from './levels';
import { ChiptuneAudio } from './sound';
import {
  drawBackground,
  drawCastleLandmark,
  drawCoinSprite,
  drawEnemy,
  drawItem,
  drawPlayer,
  drawProjectile,
  drawTile
} from './sprites';
import {
  BumpBlock,
  CoinPickup,
  EnemyEntity,
  FloatingText,
  GameModeState,
  HudSnapshot,
  InputState,
  ItemEntity,
  LevelDefinition,
  LevelZone,
  MovingPlatform,
  Particle,
  PersistentProgress,
  PipeWarp,
  PlayerState,
  ProjectileEntity,
  TILE_SIZE,
  TileType,
  VIEW_HEIGHT,
  VIEW_WIDTH
} from './types';

const STORAGE_KEY = 'mukesh_super_mario_progress_v1';

const GRAVITY = 1520;
const FALL_GRAVITY = 1900;
const MAX_FALL = 740;
const WALK_ACCEL = 980;
const RUN_ACCEL = 1350;
const AIR_ACCEL = 820;
const FRICTION = 1150;
const WALK_MAX = 185;
const RUN_MAX = 278;
const JUMP_VEL = -595;
const RUN_JUMP_VEL = -625;
const COYOTE_TIME = 0.11;
const JUMP_BUFFER_TIME = 0.13;

function isSolidTile(t: number): boolean {
  return (
    t === TileType.Ground ||
    t === TileType.Brick ||
    t === TileType.QuestionCoin ||
    t === TileType.QuestionPower ||
    t === TileType.QuestionStar ||
    t === TileType.Question1Up ||
    t === TileType.UsedBlock ||
    t === TileType.HardBlock ||
    t === TileType.PipeTopLeft ||
    t === TileType.PipeTopRight ||
    t === TileType.PipeBodyLeft ||
    t === TileType.PipeBodyRight ||
    t === TileType.CastleStone ||
    t === TileType.CastleBridge ||
    t === TileType.MultiCoinBrick ||
    t === TileType.SidePipeTop ||
    t === TileType.SidePipeBottom
  );
}

function isOneWayTile(t: number): boolean {
  return t === TileType.CloudPlatform;
}

function isHazardTile(t: number): boolean {
  return t === TileType.Lava || t === TileType.LavaTop;
}

function loadProgress(): PersistentProgress {
  const defaults: PersistentProgress = {
    highScore: 0,
    totalCoins: 0,
    clearedLevels: [],
    unlimitedLives: true,
    muted: false,
    loopCount: 1
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistentProgress>;
    return {
      highScore: typeof parsed.highScore === 'number' ? Math.max(0, parsed.highScore) : 0,
      totalCoins: typeof parsed.totalCoins === 'number' ? Math.max(0, parsed.totalCoins) : 0,
      clearedLevels: Array.isArray(parsed.clearedLevels)
        ? parsed.clearedLevels.filter((n): n is number => typeof n === 'number')
        : [],
      unlimitedLives: typeof parsed.unlimitedLives === 'boolean' ? parsed.unlimitedLives : true,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      loopCount: typeof parsed.loopCount === 'number' ? Math.max(1, parsed.loopCount) : 1
    };
  } catch {
    return defaults;
  }
}

function saveProgress(p: PersistentProgress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage quota errors
  }
}

function aabb(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export class MarioGameEngine {
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (hud: HudSnapshot) => void;
  public audio = new ChiptuneAudio();

  private rafId: number | null = null;
  private lastTime = 0;
  private globalTime = 0;
  private hudEmitTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private mode: GameModeState = 'TITLE';
  private progress: PersistentProgress = loadProgress();

  private levelIndex = 0;
  private level: LevelDefinition = ALL_LEVELS[0];
  private zone: LevelZone = ALL_LEVELS[0].mainZone;
  private tiles: number[][] = [];
  private coinPickups: CoinPickup[] = [];
  private enemies: EnemyEntity[] = [];
  private items: ItemEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private platforms: MovingPlatform[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private bumpBlocks: BumpBlock[] = [];
  private multiCoinCounts = new Map<string, number>();

  private savedMainTiles: number[][] | null = null;
  private savedMainCoins: CoinPickup[] | null = null;
  private savedMainEnemies: EnemyEntity[] | null = null;
  private savedMainPlatforms: MovingPlatform[] | null = null;
  private highScoreDirty = false;
  private lastSaveTime = 0;

  private entitySeq = 1;
  private score = 0;
  private coins = 0;
  private lives = 3;
  private timeLeft = 400;
  private camX = 0;
  private flagY = 0;
  private flagTargetY = 0;
  private flagDown = false;
  private stageBonusPoints = 0;
  private stageTimeBonus = 0;
  private clearTimer = 0;
  private bridgeCollapseTimer = 0;
  private bridgeCollapseCol = -1;
  private bossDefeated = false;

  private warpTimer = 0;
  private pendingWarp: PipeWarp | null = null;

  private player: PlayerState = this.createPlayer(96, 300, 'small');
  private input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    jumpJustPressed: false,
    run: false,
    fireJustPressed: false
  };

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (hud: HudSnapshot) => void) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.onHudUpdate = onHudUpdate;
    this.audio.setMuted(this.progress.muted);

    this.loadLevel(0, false, true);
    this.emitHud(true);
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private createPlayer(x: number, y: number, power: 'small' | 'big' | 'fire'): PlayerState {
    const h = power === 'small' ? 30 : 52;
    return {
      x,
      y: y - h,
      w: power === 'small' ? 24 : 26,
      h,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      power,
      starTimer: 0,
      invulnTimer: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      fireCooldown: 0,
      animTimer: 0,
      skidding: false,
      crouching: false,
      dead: false,
      deathTimer: 0,
      onPlatformId: null,
      flagSliding: false,
      victoryWalk: false,
      stompCombo: 0
    };
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.stopMusic();
  }

  setInputKey(
    key: 'left' | 'right' | 'up' | 'down' | 'jump' | 'run' | 'fire',
    pressed: boolean
  ) {
    if (pressed) this.audio.unlock();
    if (key === 'jump') {
      if (pressed && !this.input.jump) this.input.jumpJustPressed = true;
      this.input.jump = pressed;
    } else if (key === 'fire') {
      if (pressed) this.input.fireJustPressed = true;
      this.input.run = pressed;
    } else {
      this.input[key] = pressed;
    }
  }

  toggleMute() {
    this.progress.muted = !this.progress.muted;
    this.audio.setMuted(this.progress.muted);
    saveProgress(this.progress);
    this.emitHud(true);
  }

  setUnlimitedLives(enabled: boolean) {
    this.progress.unlimitedLives = enabled;
    if (!enabled && this.lives < 1) this.lives = 3;
    saveProgress(this.progress);
    this.emitHud(true);
  }

  startNewGame(levelIdx = 0) {
    this.audio.unlock();
    this.score = 0;
    this.coins = 0;
    this.lives = 3;
    this.loadLevel(levelIdx, true, false);
    this.mode = 'PLAYING';
    this.audio.startMusic(this.zone.theme);
    this.emitHud(true);
  }

  selectLevel(levelIdx: number) {
    this.audio.unlock();
    this.lives = Math.max(3, this.lives);
    this.loadLevel(levelIdx, true, false);
    this.mode = 'PLAYING';
    this.audio.startMusic(this.zone.theme);
    this.emitHud(true);
  }

  nextLevelOrLoop() {
    this.audio.unlock();
    if (this.levelIndex + 1 < ALL_LEVELS.length) {
      this.loadLevel(this.levelIndex + 1, false, false);
      this.mode = 'PLAYING';
      this.audio.startMusic(this.zone.theme);
    } else {
      // Endless Loop / New Game+!
      this.progress.loopCount += 1;
      saveProgress(this.progress);
      this.loadLevel(0, false, false);
      this.mode = 'PLAYING';
      this.audio.startMusic(this.zone.theme);
    }
    this.emitHud(true);
  }

  replayLevel() {
    this.audio.unlock();
    this.loadLevel(this.levelIndex, false, false);
    this.mode = 'PLAYING';
    this.audio.startMusic(this.zone.theme);
    this.emitHud(true);
  }

  togglePause() {
    if (this.mode === 'PLAYING') {
      this.mode = 'PAUSED';
      this.audio.stopMusic();
      this.emitHud(true);
    } else if (this.mode === 'PAUSED') {
      this.mode = 'PLAYING';
      this.audio.startMusic(this.player.starTimer > 0 ? 'star' : this.zone.theme);
      this.emitHud(true);
    }
  }

  returnToTitle() {
    this.mode = 'TITLE';
    this.audio.stopMusic();
    this.loadLevel(0, true, true);
    this.emitHud(true);
  }

  private loadLevel(index: number, resetPower: boolean, isTitlePreview: boolean) {
    const safeIdx = ((index % ALL_LEVELS.length) + ALL_LEVELS.length) % ALL_LEVELS.length;
    this.levelIndex = safeIdx;
    this.level = ALL_LEVELS[safeIdx];
    this.zone = this.level.mainZone;
    this.savedMainTiles = null;
    this.savedMainCoins = null;
    this.savedMainEnemies = null;
    this.savedMainPlatforms = null;

    this.tiles = cloneZoneTiles(this.zone);
    this.coinPickups = this.zone.coins.map((c) => ({ tx: c.tx, ty: c.ty, collected: false }));
    this.enemies = this.zone.enemies.map((sp) => this.spawnEnemy(sp));
    this.platforms = this.zone.platforms.map((p) => ({
      id: this.entitySeq++,
      x: p.tx * TILE_SIZE,
      y: p.ty * TILE_SIZE,
      w: p.widthTiles * TILE_SIZE,
      h: 14,
      baseX: p.tx * TILE_SIZE,
      baseY: p.ty * TILE_SIZE,
      dx: p.kind === 'horizontal' ? p.rangeTiles * TILE_SIZE : 0,
      dy: p.kind === 'vertical' ? p.rangeTiles * TILE_SIZE : 0,
      speed: p.speed,
      phase: p.phase ?? 0,
      kind: p.kind,
      triggered: false,
      vy: 0,
      prevX: p.tx * TILE_SIZE,
      prevY: p.ty * TILE_SIZE
    }));
    this.items = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.bumpBlocks = [];
    this.multiCoinCounts.clear();

    const keepPower = resetPower ? 'small' : this.player.power;
    this.player = this.createPlayer(
      this.zone.spawnTx * TILE_SIZE,
      (this.zone.spawnTy + 1) * TILE_SIZE,
      isTitlePreview ? 'small' : keepPower
    );
    this.timeLeft = this.level.timeLimit;
    this.camX = 0;
    this.flagY = (12 - 9.5) * TILE_SIZE;
    this.flagTargetY = (12 - 2) * TILE_SIZE;
    this.flagDown = false;
    this.stageBonusPoints = 0;
    this.stageTimeBonus = 0;
    this.clearTimer = 0;
    this.bridgeCollapseTimer = 0;
    this.bridgeCollapseCol = -1;
    this.bossDefeated = false;
    this.pendingWarp = null;
    this.warpTimer = 0;
  }

  private spawnEnemy(sp: LevelZone['enemies'][number]): EnemyEntity {
    const id = this.entitySeq++;
    const x = sp.tx * TILE_SIZE;
    const y = sp.ty * TILE_SIZE;
    const speedBoost = 1 + Math.min(0.45, (this.progress.loopCount - 1) * 0.14);

    switch (sp.kind) {
      case 'goomba':
        return {
          id,
          kind: 'goomba',
          x,
          y,
          w: 28,
          h: 28,
          vx: -58 * speedBoost,
          vy: 0,
          facing: -1,
          alive: true,
          squished: false,
          squishTimer: 0,
          shell: false,
          shellMoving: false,
          baseY: y,
          animTimer: 0,
          hp: 1,
          maxHp: 1,
          fireCooldown: 0,
          jumpCooldown: 0,
          invulnTimer: 0,
          active: false
        };
      case 'koopa':
        return {
          id,
          kind: 'koopa',
          x,
          y,
          w: 28,
          h: 38,
          vx: -62 * speedBoost,
          vy: 0,
          facing: -1,
          alive: true,
          squished: false,
          squishTimer: 0,
          shell: false,
          shellMoving: false,
          baseY: y,
          animTimer: 0,
          hp: 1,
          maxHp: 1,
          fireCooldown: 0,
          jumpCooldown: 0,
          invulnTimer: 0,
          active: false
        };
      case 'piranha':
        return {
          id,
          kind: 'piranha',
          x,
          y: y + 12,
          w: 28,
          h: 34,
          vx: 0,
          vy: 0,
          facing: -1,
          alive: true,
          squished: false,
          squishTimer: 0,
          shell: false,
          shellMoving: false,
          baseY: y,
          animTimer: Math.random() * 4,
          hp: 1,
          maxHp: 1,
          fireCooldown: 0,
          jumpCooldown: 0,
          invulnTimer: 0,
          active: true
        };
      case 'spiny':
        return {
          id,
          kind: 'spiny',
          x,
          y,
          w: 28,
          h: 28,
          vx: -68 * speedBoost,
          vy: 0,
          facing: -1,
          alive: true,
          squished: false,
          squishTimer: 0,
          shell: false,
          shellMoving: false,
          baseY: y,
          animTimer: 0,
          hp: 1,
          maxHp: 1,
          fireCooldown: 0,
          jumpCooldown: 0,
          invulnTimer: 0,
          active: false
        };
      case 'boss': {
        const hp = this.levelIndex >= 7 ? 7 : 5;
        return {
          id,
          kind: 'boss',
          x,
          y,
          w: 62,
          h: 58,
          vx: -54 * speedBoost,
          vy: 0,
          facing: -1,
          alive: true,
          squished: false,
          squishTimer: 0,
          shell: false,
          shellMoving: false,
          baseY: y,
          animTimer: 0,
          hp,
          maxHp: hp,
          fireCooldown: 1.4,
          jumpCooldown: 2.1,
          invulnTimer: 0,
          active: false,
          patrolMinX: (sp.patrolMin ?? 0) * TILE_SIZE,
          patrolMaxX: (sp.patrolMax ?? this.zone.cols - 2) * TILE_SIZE
        };
      }
    }
  }

  private loop = (now: number) => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.globalTime += dt;

    if (this.mode === 'PLAYING' || this.mode === 'WARPING') {
      this.update(dt);
    } else if (this.mode === 'TITLE') {
      // Gentle living background camera pan on title screen
      this.camX = Math.sin(this.globalTime * 0.14) * 140 + 140;
    }

    this.render();
    this.input.jumpJustPressed = false;
    this.input.fireJustPressed = false;

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private emitHud(force: boolean) {
    if (!force && this.mode === 'TITLE') return;
    if (this.highScoreDirty && (force || this.globalTime - this.lastSaveTime >= 1.2)) {
      this.highScoreDirty = false;
      this.lastSaveTime = this.globalTime;
      saveProgress(this.progress);
    }
    const boss = this.enemies.find((e) => e.kind === 'boss' && e.alive);
    this.onHudUpdate({
      mode: this.mode,
      score: this.score,
      highScore: this.progress.highScore,
      coins: this.coins,
      totalCoins: this.progress.totalCoins,
      lives: this.lives,
      unlimitedLives: this.progress.unlimitedLives,
      worldLabel: this.level.worldLabel,
      levelName: this.level.name,
      levelIndex: this.levelIndex,
      totalLevels: ALL_LEVELS.length,
      timeLeft: Math.ceil(Math.max(0, this.timeLeft)),
      power: this.player.power,
      starActive: this.player.starTimer > 0,
      muted: this.progress.muted,
      loopNumber: this.progress.loopCount,
      clearedLevels: [...this.progress.clearedLevels],
      bossHp: boss ? boss.hp : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      stageBonusPoints: this.stageBonusPoints,
      stageTimeBonus: this.stageTimeBonus
    });
  }

  private addScore(points: number, x?: number, y?: number, color = '#fff') {
    this.score += points;
    if (this.score > this.progress.highScore) {
      this.progress.highScore = this.score;
      this.highScoreDirty = true;
    }
    if (x !== undefined && y !== undefined) {
      this.floatingTexts.push({
        x,
        y,
        text: `+${points}`,
        color,
        life: 0.75,
        maxLife: 0.75,
        vy: -56
      });
    }
  }

  private addCoin(x?: number, y?: number) {
    this.coins += 1;
    this.progress.totalCoins += 1;
    this.addScore(100, x, y, '#ffd700');
    this.audio.sfxCoin();
    if (this.coins >= 100) {
      this.coins -= 100;
      this.grantOneUp(x ?? this.player.x, y ?? this.player.y);
    }
  }

  private grantOneUp(x: number, y: number) {
    this.lives += 1;
    this.audio.sfxOneUp();
    this.floatingTexts.push({
      x,
      y: y - 16,
      text: '1-UP!',
      color: '#4ade80',
      life: 1.0,
      maxLife: 1.0,
      vy: -52
    });
  }

  private triggerShake(intensity = 5, duration = 0.16) {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }

  private spawnParticles(x: number, y: number, color: string, count: number, kind: Particle['kind'] = 'spark') {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = kind === 'debris' ? 120 + Math.random() * 140 : 60 + Math.random() * 180;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: kind === 'debris' ? -240 - Math.random() * 180 : Math.sin(ang) * spd - 60,
        size: kind === 'debris' ? 8 : 4 + Math.random() * 4,
        color,
        life: kind === 'firework' ? 0.8 + Math.random() * 0.4 : 0.45 + Math.random() * 0.35,
        maxLife: 0.9,
        gravity: kind === 'smoke' ? -40 : 680,
        kind
      });
    }
  }

  private update(dt: number) {
    if (this.shakeTimer > 0) this.shakeTimer -= dt;

    // Pipe warp sequence
    if (this.mode === 'WARPING') {
      this.warpTimer -= dt;
      if (this.warpTimer <= 0 && this.pendingWarp) {
        this.executeWarp(this.pendingWarp);
        this.pendingWarp = null;
        this.mode = 'PLAYING';
      }
      return;
    }

    // Bridge collapse animation after touching Castle Axe
    if (this.bridgeCollapseTimer > 0 && this.zone.bossBridgeEndTx !== undefined && this.zone.bossBridgeStartTx !== undefined) {
      this.bridgeCollapseTimer -= dt;
      if (this.bridgeCollapseTimer <= 0 && this.bridgeCollapseCol >= this.zone.bossBridgeStartTx) {
        this.tiles[9][this.bridgeCollapseCol] = TileType.Empty;
        this.spawnParticles(this.bridgeCollapseCol * TILE_SIZE + 16, 9 * TILE_SIZE + 8, '#f97316', 5, 'debris');
        this.bridgeCollapseCol -= 1;
        this.bridgeCollapseTimer = 0.05;
        this.triggerShake(4, 0.08);
      }
    }

    // Stage clear sequence (flagpole slide or boss victory)
    if (this.player.flagSliding || this.player.victoryWalk || this.bossDefeated) {
      this.updateStageClearSequence(dt);
      this.updateParticlesAndText(dt);
      this.updateBumpBlocks(dt);
      return;
    }

    // Countdown timer
    if (!this.player.dead) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.killPlayer();
      }
    }

    // Timers
    if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
    if (this.player.fireCooldown > 0) this.player.fireCooldown -= dt;
    if (this.player.starTimer > 0) {
      this.player.starTimer -= dt;
      if (this.player.starTimer <= 0) {
        this.audio.startMusic(this.zone.theme);
      }
    }

    this.updatePlatforms(dt);
    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateItems(dt);
    this.updateProjectiles(dt);
    this.updateCoinPickups();
    this.updateBumpBlocks(dt);
    this.updateParticlesAndText(dt);

    // Camera with smooth forward lookahead
    const worldW = this.zone.cols * TILE_SIZE;
    const targetCamX = Math.max(
      0,
      Math.min(worldW - VIEW_WIDTH, this.player.x - VIEW_WIDTH * 0.38)
    );
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);
  }

  private updateStageClearSequence(dt: number) {
    this.clearTimer += dt;
    if (this.player.flagSliding) {
      this.player.y += 170 * dt;
      this.flagY = Math.min(this.flagTargetY, this.flagY + 170 * dt);
      const groundBottom = 11 * TILE_SIZE - this.player.h;
      if (this.player.y >= groundBottom) {
        this.player.y = groundBottom;
        this.player.flagSliding = false;
        this.player.victoryWalk = true;
        this.player.facing = 1;
        this.audio.sfxStageClear();
        this.spawnParticles(this.player.x + 24, this.player.y - 40, '#ffd700', 14, 'firework');
      }
    } else if (this.player.victoryWalk) {
      this.player.vx = 105;
      this.player.x += this.player.vx * dt;
      this.player.animTimer += dt;
      const castleX = (this.zone.castleDoorTx ?? this.zone.cols - 3) * TILE_SIZE;
      if (this.player.x >= castleX || this.clearTimer > 3.2) {
        this.finishStageClear();
      }
    } else if (this.bossDefeated && this.clearTimer > 2.4) {
      this.finishStageClear();
    }
  }

  private finishStageClear() {
    this.stageTimeBonus = Math.ceil(Math.max(0, this.timeLeft)) * 10;
    this.addScore(this.stageTimeBonus);
    if (!this.progress.clearedLevels.includes(this.levelIndex)) {
      this.progress.clearedLevels.push(this.levelIndex);
      saveProgress(this.progress);
    }
    if (this.levelIndex >= ALL_LEVELS.length - 1) {
      this.mode = 'VICTORY';
    } else {
      this.mode = 'STAGE_CLEAR';
    }
    this.emitHud(true);
  }

  private updatePlatforms(dt: number) {
    for (const p of this.platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      if (p.kind === 'horizontal' || p.kind === 'vertical') {
        p.phase += p.speed * dt;
        p.x = p.baseX + Math.sin(p.phase) * p.dx;
        p.y = p.baseY + Math.sin(p.phase) * p.dy;
      } else if (p.kind === 'fall' && p.triggered) {
        p.vy += 680 * dt;
        p.y += p.vy * dt;
      }
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    if (p.dead) {
      p.deathTimer += dt;
      p.vy += 1200 * dt;
      p.y += p.vy * dt;
      if (p.deathTimer > 1.8) {
        if (this.progress.unlimitedLives || this.lives > 1) {
          if (!this.progress.unlimitedLives) this.lives -= 1;
          this.loadLevel(this.levelIndex, true, false);
          this.audio.startMusic(this.zone.theme);
        } else {
          this.lives = 0;
          this.mode = 'GAME_OVER';
        }
        this.emitHud(true);
      }
      return;
    }

    // Carry player on moving platform
    if (p.onPlatformId !== null) {
      const plat = this.platforms.find((pl) => pl.id === p.onPlatformId);
      if (plat) {
        p.x += plat.x - plat.prevX;
        p.y += plat.y - plat.prevY;
      }
    }

    // Fireball shooting
    if (this.input.fireJustPressed && p.power === 'fire' && p.fireCooldown <= 0) {
      const activePlayerShots = this.projectiles.filter((pr) => pr.active && pr.fromPlayer).length;
      if (activePlayerShots < 3) {
        p.fireCooldown = 0.22;
        this.audio.sfxFireball();
        this.projectiles.push({
          id: this.entitySeq++,
          fromPlayer: true,
          x: p.facing > 0 ? p.x + p.w - 4 : p.x - 10,
          y: p.y + 14,
          w: 14,
          h: 14,
          vx: p.facing * 390,
          vy: 140,
          bounces: 0,
          life: 2.2,
          active: true
        });
      }
    }

    // Crouch when big
    p.crouching = p.power !== 'small' && this.input.down && p.grounded;

    // Horizontal motion
    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const maxSpeed = this.input.run ? RUN_MAX : WALK_MAX;
    const accel = p.grounded ? (this.input.run ? RUN_ACCEL : WALK_ACCEL) : AIR_ACCEL;

    p.skidding = false;
    if (moveDir !== 0 && !p.crouching) {
      if (p.grounded && Math.sign(p.vx) !== 0 && Math.sign(p.vx) !== moveDir && Math.abs(p.vx) > 90) {
        p.skidding = true;
      }
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > maxSpeed) {
        p.vx = Math.sign(p.vx) * maxSpeed;
      }
      p.facing = moveDir > 0 ? 1 : -1;
    } else {
      const decel = FRICTION * dt;
      if (Math.abs(p.vx) <= decel) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel;
    }

    if (Math.abs(p.vx) > 10 && p.grounded) p.animTimer += dt * (this.input.run ? 1.35 : 1);

    // Coyote time & jump buffering
    if (p.grounded) p.coyoteTimer = COYOTE_TIME;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (this.input.jumpJustPressed) p.jumpBufferTimer = JUMP_BUFFER_TIME;
    else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = this.input.run && Math.abs(p.vx) > 150 ? RUN_JUMP_VEL : JUMP_VEL;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.onPlatformId = null;
      this.audio.sfxJump(p.power !== 'small');
    }

    // Variable jump height (short hop when button released early)
    const grav = p.vy < 0 && !this.input.jump ? FALL_GRAVITY * 1.25 : p.vy > 0 ? FALL_GRAVITY : GRAVITY;
    p.vy = Math.min(MAX_FALL, p.vy + grav * dt);

    // Horizontal move & collision
    p.x += p.vx * dt;
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    }
    const maxWorldX = this.zone.cols * TILE_SIZE - p.w;
    if (p.x > maxWorldX) {
      p.x = maxWorldX;
      p.vx = 0;
    }
    this.resolveHorizontalTileCollision(p);

    // Vertical move & collision
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.grounded = false;
    p.onPlatformId = null;
    this.resolveVerticalTileCollision(p, prevBottom);

    // Moving platform landing check
    if (p.vy >= 0) {
      for (const plat of this.platforms) {
        if (
          p.x + p.w > plat.x + 2 &&
          p.x < plat.x + plat.w - 2 &&
          prevBottom <= plat.y + 8 &&
          p.y + p.h >= plat.y
        ) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.grounded = true;
          p.onPlatformId = plat.id;
          p.stompCombo = 0;
          if (plat.kind === 'fall') plat.triggered = true;
        }
      }
    }

    // Check pipe warp triggers
    this.checkPipeWarps();

    // Check special interactive tiles (Flagpole, Axe, Lava)
    this.checkSpecialTiles();

    // Pit fall
    if (p.y > this.zone.rows * TILE_SIZE + 80) {
      this.killPlayer();
    }
  }

  private resolveHorizontalTileCollision(p: PlayerState) {
    const startRow = Math.max(0, Math.floor((p.y + 2) / TILE_SIZE));
    const endRow = Math.min(this.zone.rows - 1, Math.floor((p.y + p.h - 2) / TILE_SIZE));
    const startCol = Math.max(0, Math.floor(p.x / TILE_SIZE));
    const endCol = Math.min(this.zone.cols - 1, Math.floor((p.x + p.w) / TILE_SIZE));

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        if (!isSolidTile(this.tiles[r][c])) continue;
        const tx = c * TILE_SIZE;
        const ty = r * TILE_SIZE;
        if (aabb(p.x, p.y, p.w, p.h, tx, ty, TILE_SIZE, TILE_SIZE)) {
          if (p.vx > 0) p.x = tx - p.w;
          else if (p.vx < 0) p.x = tx + TILE_SIZE;
          p.vx = 0;
        }
      }
    }
  }

  private resolveVerticalTileCollision(p: PlayerState, prevBottom: number) {
    const startRow = Math.max(0, Math.floor(p.y / TILE_SIZE));
    const endRow = Math.min(this.zone.rows - 1, Math.floor((p.y + p.h) / TILE_SIZE));
    const startCol = Math.max(0, Math.floor((p.x + 2) / TILE_SIZE));
    const endCol = Math.min(this.zone.cols - 1, Math.floor((p.x + p.w - 2) / TILE_SIZE));

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const t = this.tiles[r][c];
        const tx = c * TILE_SIZE;
        const ty = r * TILE_SIZE;

        if (isOneWayTile(t) && p.vy >= 0 && prevBottom <= ty + 8) {
          if (aabb(p.x + 2, p.y, p.w - 4, p.h, tx, ty, TILE_SIZE, 12)) {
            p.y = ty - p.h;
            p.vy = 0;
            p.grounded = true;
            p.stompCombo = 0;
          }
          continue;
        }

        if (!isSolidTile(t)) continue;
        if (aabb(p.x + 1, p.y, p.w - 2, p.h, tx, ty, TILE_SIZE, TILE_SIZE)) {
          if (p.vy > 0) {
            p.y = ty - p.h;
            p.vy = 0;
            p.grounded = true;
            p.stompCombo = 0;
          } else if (p.vy < 0) {
            p.y = ty + TILE_SIZE;
            p.vy = 0;
            this.hitBlockFromBelow(c, r);
          }
        }
      }
    }
  }

  private hitBlockFromBelow(tx: number, ty: number) {
    const t = this.tiles[ty]?.[tx];
    if (t === undefined || t === TileType.Empty) return;

    const addBump = () => {
      const existing = this.bumpBlocks.find((b) => b.tx === tx && b.ty === ty);
      if (existing) {
        existing.offset = -1;
        existing.vel = -180;
      } else {
        this.bumpBlocks.push({ tx, ty, offset: -1, vel: -180 });
      }
    };

    const spawnX = tx * TILE_SIZE;
    const spawnY = ty * TILE_SIZE;

    if (t === TileType.QuestionCoin) {
      this.tiles[ty][tx] = TileType.UsedBlock;
      addBump();
      this.addCoin(spawnX, spawnY - 24);
      this.items.push({
        id: this.entitySeq++,
        kind: 'coin_pop',
        x: spawnX + 2,
        y: spawnY - 24,
        w: 24,
        h: 24,
        vx: 0,
        vy: -320,
        emerging: false,
        emergeTargetY: 0,
        life: 0.45,
        active: true
      });
    } else if (t === TileType.QuestionPower) {
      this.tiles[ty][tx] = TileType.UsedBlock;
      addBump();
      this.audio.sfxPowerUpAppear();
      const kind = this.player.power === 'small' ? 'mushroom' : 'flower';
      this.items.push({
        id: this.entitySeq++,
        kind,
        x: spawnX + 2,
        y: spawnY,
        w: 28,
        h: 28,
        vx: kind === 'mushroom' ? 92 : 0,
        vy: 0,
        emerging: true,
        emergeTargetY: spawnY - TILE_SIZE,
        life: 99,
        active: true
      });
    } else if (t === TileType.QuestionStar) {
      this.tiles[ty][tx] = TileType.UsedBlock;
      addBump();
      this.audio.sfxPowerUpAppear();
      this.items.push({
        id: this.entitySeq++,
        kind: 'star',
        x: spawnX + 2,
        y: spawnY,
        w: 28,
        h: 28,
        vx: 110,
        vy: -280,
        emerging: true,
        emergeTargetY: spawnY - TILE_SIZE,
        life: 99,
        active: true
      });
    } else if (t === TileType.Question1Up) {
      this.tiles[ty][tx] = TileType.UsedBlock;
      addBump();
      this.audio.sfxPowerUpAppear();
      this.items.push({
        id: this.entitySeq++,
        kind: 'oneup',
        x: spawnX + 2,
        y: spawnY,
        w: 28,
        h: 28,
        vx: 95,
        vy: 0,
        emerging: true,
        emergeTargetY: spawnY - TILE_SIZE,
        life: 99,
        active: true
      });
    } else if (t === TileType.MultiCoinBrick) {
      const key = `${tx},${ty}`;
      const left = this.multiCoinCounts.get(key) ?? 7;
      addBump();
      this.addCoin(spawnX, spawnY - 24);
      this.items.push({
        id: this.entitySeq++,
        kind: 'coin_pop',
        x: spawnX + 2,
        y: spawnY - 24,
        w: 24,
        h: 24,
        vx: 0,
        vy: -300,
        emerging: false,
        emergeTargetY: 0,
        life: 0.4,
        active: true
      });
      if (left <= 1) {
        this.tiles[ty][tx] = TileType.UsedBlock;
        this.multiCoinCounts.delete(key);
      } else {
        this.multiCoinCounts.set(key, left - 1);
      }
    } else if (t === TileType.Brick) {
      if (this.player.power !== 'small') {
        this.tiles[ty][tx] = TileType.Empty;
        this.audio.sfxBrickBreak();
        this.addScore(50);
        this.spawnParticles(spawnX + 16, spawnY + 16, '#c84c0c', 6, 'debris');
        this.triggerShake(3, 0.1);
      } else {
        addBump();
        this.audio.sfxBump();
      }
    } else {
      this.audio.sfxBump();
    }

    // Bounce any enemy standing right on top of the bumped block!
    for (const e of this.enemies) {
      if (!e.alive || e.kind === 'piranha' || e.kind === 'boss') continue;
      if (aabb(spawnX, spawnY - 12, TILE_SIZE, 16, e.x, e.y, e.w, e.h)) {
        e.alive = false;
        this.addScore(100, e.x, e.y);
        this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#fde047', 6, 'spark');
      }
    }
  }

  private checkPipeWarps() {
    const p = this.player;
    for (const w of this.zone.warps) {
      const wx = w.tx * TILE_SIZE;
      const wy = w.ty * TILE_SIZE;
      if (w.direction === 'down' && this.input.down && p.grounded) {
        if (
          p.x + p.w * 0.5 >= wx &&
          p.x + p.w * 0.5 <= wx + w.widthTiles * TILE_SIZE &&
          Math.abs(p.y + p.h - wy) < 10
        ) {
          this.pendingWarp = w;
          this.warpTimer = 0.45;
          this.mode = 'WARPING';
          this.audio.sfxPipe();
          return;
        }
      } else if (w.direction === 'right' && this.input.right) {
        if (Math.abs(p.x + p.w - wx) < 10 && p.y + p.h > wy && p.y < wy + 64) {
          this.pendingWarp = w;
          this.warpTimer = 0.45;
          this.mode = 'WARPING';
          this.audio.sfxPipe();
          return;
        }
      }
    }
  }

  private executeWarp(w: PipeWarp) {
    if (w.targetZone === 'bonus' && this.level.bonusZone) {
      this.savedMainTiles = this.tiles;
      this.savedMainCoins = this.coinPickups;
      this.savedMainEnemies = this.enemies;
      this.savedMainPlatforms = this.platforms;
      this.zone = this.level.bonusZone;
      this.tiles = cloneZoneTiles(this.zone);
      this.coinPickups = this.zone.coins.map((c) => ({ tx: c.tx, ty: c.ty, collected: false }));
      this.enemies = [];
      this.platforms = [];
      this.items = [];
      this.projectiles = [];
      this.player.x = w.targetX * TILE_SIZE;
      this.player.y = w.targetY * TILE_SIZE;
      this.player.vx = 0;
      this.player.vy = 0;
      this.camX = 0;
      this.audio.startMusic('underground');
    } else if (w.targetZone === 'main' && this.savedMainTiles) {
      this.zone = this.level.mainZone;
      this.tiles = this.savedMainTiles;
      this.coinPickups = this.savedMainCoins ?? [];
      this.enemies = this.savedMainEnemies ?? [];
      this.platforms = this.savedMainPlatforms ?? [];
      this.savedMainTiles = null;
      this.savedMainCoins = null;
      this.savedMainEnemies = null;
      this.savedMainPlatforms = null;
      this.items = [];
      this.projectiles = [];
      this.player.x = w.targetX * TILE_SIZE;
      this.player.y = w.targetY * TILE_SIZE - this.player.h;
      this.player.vx = 0;
      this.player.vy = w.exitDir === 'up' ? -220 : 0;
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.9);
      this.audio.startMusic(this.zone.theme);
    }
  }

  private checkSpecialTiles() {
    const p = this.player;
    const startRow = Math.max(0, Math.floor(p.y / TILE_SIZE));
    const endRow = Math.min(this.zone.rows - 1, Math.floor((p.y + p.h) / TILE_SIZE));
    const startCol = Math.max(0, Math.floor(p.x / TILE_SIZE));
    const endCol = Math.min(this.zone.cols - 1, Math.floor((p.x + p.w) / TILE_SIZE));

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const t = this.tiles[r][c];
        if (isHazardTile(t)) {
          this.killPlayer();
          return;
        }
        if ((t === TileType.FlagPole || t === TileType.FlagTop) && !this.flagDown) {
          this.flagDown = true;
          p.flagSliding = true;
          p.x = c * TILE_SIZE + 4;
          p.vx = 0;
          p.vy = 0;
          const heightRatio = Math.max(0.15, Math.min(1, (11 * TILE_SIZE - p.y) / (8 * TILE_SIZE)));
          this.stageBonusPoints = Math.round(heightRatio * 50) * 100;
          this.addScore(this.stageBonusPoints, p.x, p.y - 18, '#ffd700');
          this.audio.stopMusic();
          this.audio.sfxFlagpole();
          this.clearTimer = 0;
          return;
        }
        if (t === TileType.Axe && !this.bossDefeated) {
          this.tiles[r][c] = TileType.Empty;
          this.bossDefeated = true;
          this.bridgeCollapseCol = this.zone.bossBridgeEndTx ?? c - 1;
          this.bridgeCollapseTimer = 0.05;
          this.clearTimer = 0;
          this.stageBonusPoints = 5000;
          this.addScore(5000, c * TILE_SIZE, r * TILE_SIZE - 24, '#ffd700');
          const boss = this.enemies.find((e) => e.kind === 'boss' && e.alive);
          if (boss) {
            boss.alive = false;
            this.spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#f97316', 18, 'firework');
          }
          this.audio.stopMusic();
          this.audio.sfxBossDefeat();
          this.triggerShake(8, 0.45);
          return;
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;

    for (const e of this.enemies) {
      if (!e.alive) continue;

      if (e.squished) {
        e.squishTimer -= dt;
        if (e.squishTimer <= 0) e.alive = false;
        continue;
      }

      if (e.invulnTimer > 0) e.invulnTimer -= dt;

      // Activate when close to viewport
      if (!e.active && e.x < this.camX + VIEW_WIDTH + 96) {
        e.active = true;
      }
      if (!e.active) continue;

      if (e.kind === 'piranha') {
        e.animTimer += dt;
        const nearPlayer = Math.abs(p.x + p.w / 2 - (e.x + e.w / 2)) < 48;
        const wave = Math.sin(e.animTimer * 1.9);
        if (wave > -0.2 && !nearPlayer) {
          e.y = e.baseY - Math.max(0, wave) * 28 + 18;
        } else {
          e.y += (e.baseY + 34 - e.y) * Math.min(1, dt * 6);
        }
        if (!p.dead && aabb(p.x + 3, p.y + 3, p.w - 6, p.h - 6, e.x + 4, e.y + 4, e.w - 8, e.h - 8)) {
          if (p.starTimer > 0) {
            e.alive = false;
            this.addScore(200, e.x, e.y);
            this.spawnParticles(e.x + 14, e.y + 14, '#ef4444', 8, 'spark');
          } else {
            this.hurtPlayer();
          }
        }
        continue;
      }

      if (e.kind === 'boss') {
        e.facing = p.x < e.x ? -1 : 1;
        e.x += e.vx * dt;
        if (e.patrolMinX !== undefined && e.x < e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(e.vx);
        }
        if (e.patrolMaxX !== undefined && e.x + e.w > e.patrolMaxX + TILE_SIZE) {
          e.x = e.patrolMaxX + TILE_SIZE - e.w;
          e.vx = -Math.abs(e.vx);
        }
        e.vy += 1200 * dt;
        e.y += e.vy * dt;
        const floorRow = 9;
        if (e.y + e.h > floorRow * TILE_SIZE) {
          e.y = floorRow * TILE_SIZE - e.h;
          e.vy = 0;
        }
        e.jumpCooldown -= dt;
        if (e.jumpCooldown <= 0 && e.vy === 0) {
          e.vy = -420;
          e.jumpCooldown = 2.0 + Math.random() * 1.4;
        }
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && Math.abs(p.x - e.x) < 460) {
          e.fireCooldown = 1.6 + Math.random() * 1.1;
          this.audio.sfxFireball();
          this.projectiles.push({
            id: this.entitySeq++,
            fromPlayer: false,
            x: e.facing < 0 ? e.x - 18 : e.x + e.w,
            y: e.y + 16 + Math.random() * 20,
            w: 22,
            h: 12,
            vx: e.facing * 215,
            vy: 0,
            bounces: 0,
            life: 3.0,
            active: true
          });
        }
        if (!p.dead && aabb(p.x + 2, p.y + 2, p.w - 4, p.h - 4, e.x + 4, e.y + 6, e.w - 8, e.h - 8)) {
          if (p.starTimer > 0) {
            this.damageBoss(e, 2);
          } else {
            this.hurtPlayer();
          }
        }
        continue;
      }

      // Grounded walking enemies & moving shells
      e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * dt);
      e.x += e.vx * dt;

      // Turn at walls
      const midR = Math.floor((e.y + e.h / 2) / TILE_SIZE);
      const checkCol = Math.floor((e.vx > 0 ? e.x + e.w : e.x) / TILE_SIZE);
      if (checkCol <= 0 || checkCol >= this.zone.cols - 1 || isSolidTile(this.tiles[midR]?.[checkCol] ?? 0)) {
        e.vx = -e.vx;
        e.facing = e.vx >= 0 ? 1 : -1;
      }

      e.y += e.vy * dt;
      const footRow = Math.floor((e.y + e.h) / TILE_SIZE);
      const leftCol = Math.floor((e.x + 4) / TILE_SIZE);
      const rightCol = Math.floor((e.x + e.w - 4) / TILE_SIZE);
      if (
        isSolidTile(this.tiles[footRow]?.[leftCol] ?? 0) ||
        isSolidTile(this.tiles[footRow]?.[rightCol] ?? 0) ||
        isOneWayTile(this.tiles[footRow]?.[leftCol] ?? 0) ||
        isOneWayTile(this.tiles[footRow]?.[rightCol] ?? 0)
      ) {
        e.y = footRow * TILE_SIZE - e.h;
        e.vy = 0;
      }

      if (e.y > this.zone.rows * TILE_SIZE + 80) {
        e.alive = false;
        continue;
      }

      // Moving shell knocks out other enemies
      if (e.shellMoving) {
        for (const other of this.enemies) {
          if (other.id === e.id || !other.alive || other.squished || other.kind === 'boss') continue;
          if (aabb(e.x, e.y, e.w, e.h, other.x, other.y, other.w, other.h)) {
            other.alive = false;
            this.audio.sfxKick();
            this.addScore(200, other.x, other.y, '#fde047');
            this.spawnParticles(other.x + 14, other.y + 14, '#fde047', 6, 'spark');
          }
        }
      }

      // Player collision
      if (!p.dead && aabb(p.x + 2, p.y + 2, p.w - 4, p.h - 2, e.x + 2, e.y + 2, e.w - 4, e.h - 2)) {
        if (p.starTimer > 0) {
          e.alive = false;
          this.audio.sfxKick();
          this.addScore(200, e.x, e.y, '#fde047');
          this.spawnParticles(e.x + 14, e.y + 14, '#fde047', 8, 'spark');
          continue;
        }

        const isStomp = p.vy > 0 && p.y + p.h - p.vy * dt <= e.y + e.h * 0.62;
        if (isStomp && e.kind !== 'spiny') {
          p.vy = this.input.jump ? -460 : -340;
          p.stompCombo += 1;
          const pts = Math.min(1600, 100 * Math.pow(2, p.stompCombo - 1));
          if (e.kind === 'goomba') {
            e.squished = true;
            e.squishTimer = 0.45;
            e.vx = 0;
            this.audio.sfxStomp();
            this.addScore(pts, e.x, e.y);
          } else if (e.kind === 'koopa') {
            if (!e.shell) {
              e.shell = true;
              e.shellMoving = false;
              e.h = 26;
              e.y += 12;
              e.vx = 0;
              this.audio.sfxStomp();
              this.addScore(pts, e.x, e.y);
            } else {
              e.shellMoving = !e.shellMoving;
              e.vx = e.shellMoving ? (p.x < e.x ? 310 : -310) : 0;
              this.audio.sfxKick();
            }
          }
        } else if (e.shell && !e.shellMoving) {
          e.shellMoving = true;
          e.vx = p.x + p.w / 2 < e.x + e.w / 2 ? 320 : -320;
          p.invulnTimer = 0.16;
          this.audio.sfxKick();
          this.addScore(400, e.x, e.y, '#fde047');
        } else {
          this.hurtPlayer();
        }
      }
    }
  }

  private damageBoss(boss: EnemyEntity, amount: number) {
    if (boss.invulnTimer > 0) return;
    boss.hp -= amount;
    boss.invulnTimer = 0.25;
    this.triggerShake(4, 0.14);
    this.spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#f97316', 10, 'spark');
    if (boss.hp <= 0) {
      boss.alive = false;
      this.bossDefeated = true;
      this.clearTimer = 0;
      this.stageBonusPoints = 5000;
      this.addScore(5000, boss.x, boss.y - 16, '#ffd700');
      this.audio.stopMusic();
      this.audio.sfxBossDefeat();
      this.spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#ffd700', 20, 'firework');
    } else {
      this.audio.sfxKick();
    }
  }

  private updateItems(dt: number) {
    const p = this.player;
    for (const item of this.items) {
      if (!item.active) continue;

      if (item.kind === 'coin_pop') {
        item.vy += 900 * dt;
        item.y += item.vy * dt;
        item.life -= dt;
        if (item.life <= 0) item.active = false;
        continue;
      }

      if (item.emerging) {
        item.y -= 52 * dt;
        if (item.y <= item.emergeTargetY) {
          item.y = item.emergeTargetY;
          item.emerging = false;
        }
        continue;
      }

      if (item.kind !== 'flower') {
        item.vy = Math.min(MAX_FALL, item.vy + GRAVITY * dt);
        item.x += item.vx * dt;
        const midR = Math.floor((item.y + item.h / 2) / TILE_SIZE);
        const col = Math.floor((item.vx > 0 ? item.x + item.w : item.x) / TILE_SIZE);
        if (isSolidTile(this.tiles[midR]?.[col] ?? 0)) {
          item.vx = -item.vx;
        }
        item.y += item.vy * dt;
        const footR = Math.floor((item.y + item.h) / TILE_SIZE);
        const lc = Math.floor((item.x + 4) / TILE_SIZE);
        const rc = Math.floor((item.x + item.w - 4) / TILE_SIZE);
        if (isSolidTile(this.tiles[footR]?.[lc] ?? 0) || isSolidTile(this.tiles[footR]?.[rc] ?? 0)) {
          item.y = footR * TILE_SIZE - item.h;
          item.vy = item.kind === 'star' ? -420 : 0;
        }
      }

      if (!p.dead && aabb(p.x, p.y, p.w, p.h, item.x, item.y, item.w, item.h)) {
        item.active = false;
        if (item.kind === 'mushroom') {
          if (p.power === 'small') {
            p.power = 'big';
            p.y -= 22;
            p.h = 52;
            p.w = 26;
          }
          this.audio.sfxPowerUp();
          this.addScore(1000, item.x, item.y, '#4ade80');
        } else if (item.kind === 'flower') {
          if (p.power === 'small') {
            p.y -= 22;
            p.h = 52;
            p.w = 26;
          }
          p.power = 'fire';
          this.audio.sfxPowerUp();
          this.addScore(1000, item.x, item.y, '#fb923c');
        } else if (item.kind === 'star') {
          p.starTimer = 10.5;
          this.audio.sfxPowerUp();
          this.audio.startMusic('star');
          this.addScore(1000, item.x, item.y, '#fde047');
        } else if (item.kind === 'oneup') {
          this.grantOneUp(item.x, item.y);
        }
      }
    }
    this.items = this.items.filter((i) => i.active);
  }

  private updateProjectiles(dt: number) {
    const p = this.player;
    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      pr.life -= dt;
      if (pr.life <= 0) {
        pr.active = false;
        continue;
      }

      pr.x += pr.vx * dt;
      if (pr.fromPlayer) {
        pr.vy = Math.min(540, pr.vy + 1450 * dt);
        pr.y += pr.vy * dt;

        // Bounce on floor
        const footR = Math.floor((pr.y + pr.h) / TILE_SIZE);
        const col = Math.floor((pr.x + pr.w / 2) / TILE_SIZE);
        if (isSolidTile(this.tiles[footR]?.[col] ?? 0) || isOneWayTile(this.tiles[footR]?.[col] ?? 0)) {
          pr.y = footR * TILE_SIZE - pr.h;
          pr.vy = -340;
          pr.bounces += 1;
          if (pr.bounces > 5) pr.active = false;
        }
        // Hit wall
        const midR = Math.floor((pr.y + pr.h / 2) / TILE_SIZE);
        const sideCol = Math.floor((pr.vx > 0 ? pr.x + pr.w : pr.x) / TILE_SIZE);
        if (isSolidTile(this.tiles[midR]?.[sideCol] ?? 0)) {
          pr.active = false;
          this.spawnParticles(pr.x, pr.y, '#f97316', 4, 'spark');
          continue;
        }
        // Hit enemy
        for (const e of this.enemies) {
          if (!e.alive || e.squished) continue;
          if (aabb(pr.x, pr.y, pr.w, pr.h, e.x, e.y, e.w, e.h)) {
            pr.active = false;
            if (e.kind === 'boss') {
              this.damageBoss(e, 1);
            } else {
              e.alive = false;
              this.audio.sfxKick();
              this.addScore(200, e.x, e.y, '#fb923c');
              this.spawnParticles(e.x + 14, e.y + 14, '#f97316', 8, 'spark');
            }
            break;
          }
        }
      } else {
        // Boss fire breath hitting player
        if (!p.dead && aabb(pr.x, pr.y, pr.w, pr.h, p.x + 2, p.y + 2, p.w - 4, p.h - 4)) {
          pr.active = false;
          if (p.starTimer <= 0) this.hurtPlayer();
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.active);
  }

  private updateCoinPickups() {
    const p = this.player;
    if (p.dead) return;
    for (const c of this.coinPickups) {
      if (c.collected) continue;
      if (aabb(p.x, p.y, p.w, p.h, c.tx * TILE_SIZE + 4, c.ty * TILE_SIZE + 2, 24, 28)) {
        c.collected = true;
        this.addCoin(c.tx * TILE_SIZE, c.ty * TILE_SIZE);
        this.spawnParticles(c.tx * TILE_SIZE + 16, c.ty * TILE_SIZE + 16, '#ffd700', 5, 'spark');
      }
    }
  }

  private updateBumpBlocks(dt: number) {
    for (const b of this.bumpBlocks) {
      b.offset += b.vel * dt;
      b.vel += 1400 * dt;
      if (b.offset >= 0) b.offset = 0;
    }
    this.bumpBlocks = this.bumpBlocks.filter((b) => b.offset < 0);
  }

  private updateParticlesAndText(dt: number) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const ft of this.floatingTexts) {
      ft.y += ft.vy * dt;
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private hurtPlayer() {
    const p = this.player;
    if (p.invulnTimer > 0 || p.starTimer > 0 || p.dead) return;
    if (p.power === 'fire') {
      p.power = 'big';
      p.invulnTimer = 1.6;
      this.audio.sfxHurt();
      this.triggerShake(4, 0.16);
    } else if (p.power === 'big') {
      p.power = 'small';
      p.y += 22;
      p.h = 30;
      p.w = 24;
      p.invulnTimer = 1.6;
      this.audio.sfxHurt();
      this.triggerShake(4, 0.16);
    } else {
      this.killPlayer();
    }
  }

  private killPlayer() {
    const p = this.player;
    if (p.dead) return;
    p.dead = true;
    p.deathTimer = 0;
    p.vx = 0;
    p.vy = -480;
    this.audio.sfxDie();
    this.triggerShake(6, 0.22);
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(Math.round(sx), Math.round(sy));
    }

    drawBackground(ctx, this.zone.theme, this.camX, VIEW_WIDTH, VIEW_HEIGHT, this.globalTime);

    ctx.save();
    ctx.translate(-Math.round(this.camX), 0);

    // Draw end-stage castle landmark behind flagpole
    if (this.zone.castleDoorTx !== undefined) {
      drawCastleLandmark(ctx, (this.zone.castleDoorTx - 2) * TILE_SIZE, 12 * TILE_SIZE);
    }

    // Draw piranha plants behind pipes so they emerge cleanly from the rim
    for (const e of this.enemies) {
      if (e.kind !== 'piranha' || !e.alive) continue;
      if (e.x + e.w < this.camX - 40 || e.x > this.camX + VIEW_WIDTH + 40) continue;
      drawEnemy(ctx, e, this.globalTime);
    }

    // Draw visible tiles only
    const startCol = Math.max(0, Math.floor(this.camX / TILE_SIZE) - 1);
    const endCol = Math.min(this.zone.cols - 1, Math.ceil((this.camX + VIEW_WIDTH) / TILE_SIZE) + 1);

    for (let r = 0; r < this.zone.rows; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const t = this.tiles[r][c];
        if (t === TileType.Empty) continue;
        const bump = this.bumpBlocks.find((b) => b.tx === c && b.ty === r);
        const by = bump ? bump.offset : 0;
        const topExposed = r === 0 || this.tiles[r - 1][c] === TileType.Empty;
        drawTile(ctx, t, c * TILE_SIZE, r * TILE_SIZE + by, this.zone.theme, this.globalTime, topExposed);
      }
    }

    // Draw flagpole pennant
    if (this.zone.flagTx !== undefined) {
      const fx = this.zone.flagTx * TILE_SIZE + 14;
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(fx, this.flagY);
      ctx.lineTo(fx - 26, this.flagY + 12);
      ctx.lineTo(fx, this.flagY + 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(fx - 12, this.flagY + 8, 6, 6);
    }

    // Draw warp pipe subtle arrow indicators
    for (const w of this.zone.warps) {
      if (w.direction === 'down') {
        const ax = (w.tx + w.widthTiles / 2) * TILE_SIZE;
        const ay = w.ty * TILE_SIZE - 14 + Math.sin(this.globalTime * 5) * 3;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(ax - 7, ay);
        ctx.lineTo(ax + 7, ay);
        ctx.lineTo(ax, ay + 8);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw moving platforms
    for (const plat of this.platforms) {
      ctx.fillStyle = plat.kind === 'fall' ? '#f59e0b' : '#e2e8f0';
      ctx.fillRect(Math.round(plat.x), Math.round(plat.y), plat.w, plat.h);
      ctx.fillStyle = plat.kind === 'fall' ? '#b45309' : '#64748b';
      ctx.fillRect(Math.round(plat.x), Math.round(plat.y + plat.h - 4), plat.w, 4);
      ctx.fillStyle = '#fff';
      ctx.fillRect(Math.round(plat.x + 2), Math.round(plat.y + 2), plat.w - 4, 3);
    }

    // Draw coins
    for (const c of this.coinPickups) {
      if (c.collected) continue;
      if (c.tx < startCol - 1 || c.tx > endCol + 1) continue;
      drawCoinSprite(ctx, c.tx * TILE_SIZE, c.ty * TILE_SIZE, this.globalTime);
    }

    // Draw items
    for (const item of this.items) {
      drawItem(ctx, item, this.globalTime);
    }

    // Draw non-piranha enemies
    for (const e of this.enemies) {
      if (e.kind === 'piranha') continue;
      if (e.x + e.w < this.camX - 40 || e.x > this.camX + VIEW_WIDTH + 40) continue;
      drawEnemy(ctx, e, this.globalTime);
    }

    // Draw player
    drawPlayer(ctx, this.player, this.globalTime);

    // Draw projectiles
    for (const pr of this.projectiles) {
      drawProjectile(ctx, pr, this.globalTime);
    }

    // Draw particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(pt.size), Math.round(pt.size));
    }
    ctx.globalAlpha = 1;

    // Draw floating score popups
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = '#000';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;

    ctx.restore();
    ctx.restore();
  }
}
