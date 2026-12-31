export type GameModeState =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER'
  | 'WARPING';

export type LevelTheme = 'overworld' | 'underground' | 'sky' | 'castle' | 'sunset';

export type PowerState = 'small' | 'big' | 'fire';

export const TILE_SIZE = 32; // logical world pixels per tile
export const VIEW_WIDTH = 640; // 20 tiles wide logical viewport
export const VIEW_HEIGHT = 448; // 14 tiles tall logical viewport

export enum TileType {
  Empty = 0,
  Ground = 1,
  Brick = 2,
  QuestionCoin = 3,
  QuestionPower = 4,
  QuestionStar = 5,
  Question1Up = 6,
  UsedBlock = 7,
  HardBlock = 8,
  PipeTopLeft = 9,
  PipeTopRight = 10,
  PipeBodyLeft = 11,
  PipeBodyRight = 12,
  CloudPlatform = 13,
  CastleStone = 14,
  CastleBridge = 15,
  Lava = 16,
  LavaTop = 17,
  Hidden1Up = 18,
  HiddenCoin = 19,
  MultiCoinBrick = 20,
  Axe = 21,
  FlagPole = 22,
  FlagTop = 23,
  SidePipeTop = 24,
  SidePipeBottom = 25
}

export type EnemyKind = 'goomba' | 'koopa' | 'piranha' | 'spiny' | 'boss';

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  alive: boolean;
  squished: boolean;
  squishTimer: number;
  shell: boolean;
  shellMoving: boolean;
  baseY: number;
  animTimer: number;
  hp: number;
  maxHp: number;
  fireCooldown: number;
  jumpCooldown: number;
  invulnTimer: number;
  active: boolean;
  patrolMinX?: number;
  patrolMaxX?: number;
}

export type ItemKind = 'mushroom' | 'flower' | 'star' | 'oneup' | 'coin_pop';

export interface ItemEntity {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  emerging: boolean;
  emergeTargetY: number;
  life: number;
  active: boolean;
}

export interface ProjectileEntity {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  bounces: number;
  life: number;
  active: boolean;
}

export interface MovingPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  baseX: number;
  baseY: number;
  dx: number;
  dy: number;
  speed: number;
  phase: number;
  kind: 'horizontal' | 'vertical' | 'fall';
  triggered: boolean;
  vy: number;
  prevX: number;
  prevY: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'debris' | 'spark' | 'smoke' | 'firework';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  vy: number;
}

export interface BumpBlock {
  tx: number;
  ty: number;
  offset: number;
  vel: number;
}

export interface CoinPickup {
  tx: number;
  ty: number;
  collected: boolean;
}

export interface PipeWarp {
  tx: number;
  ty: number;
  widthTiles: number;
  direction: 'down' | 'right';
  targetZone: 'bonus' | 'main';
  targetX: number; // tile col
  targetY: number; // tile row
  exitDir?: 'up' | 'none';
}

export interface EnemySpawn {
  kind: EnemyKind;
  tx: number;
  ty: number;
  patrolMin?: number;
  patrolMax?: number;
}

export interface PlatformSpawn {
  tx: number;
  ty: number;
  widthTiles: number;
  kind: 'horizontal' | 'vertical' | 'fall';
  rangeTiles: number;
  speed: number;
  phase?: number;
}

export interface LevelZone {
  id: string;
  theme: LevelTheme;
  cols: number;
  rows: number;
  tiles: number[][]; // [row][col]
  coins: Array<{ tx: number; ty: number }>;
  enemies: EnemySpawn[];
  platforms: PlatformSpawn[];
  warps: PipeWarp[];
  spawnTx: number;
  spawnTy: number;
  flagTx?: number;
  castleDoorTx?: number;
  hasBoss?: boolean;
  bossBridgeStartTx?: number;
  bossBridgeEndTx?: number;
  axeTx?: number;
  axeTy?: number;
}

export interface LevelDefinition {
  index: number;
  worldLabel: string; // e.g. '1-1'
  name: string;
  theme: LevelTheme;
  timeLimit: number;
  mainZone: LevelZone;
  bonusZone?: LevelZone;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  run: boolean;
  fireJustPressed: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  grounded: boolean;
  power: PowerState;
  starTimer: number;
  invulnTimer: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  fireCooldown: number;
  animTimer: number;
  skidding: boolean;
  crouching: boolean;
  dead: boolean;
  deathTimer: number;
  onPlatformId: number | null;
  flagSliding: boolean;
  victoryWalk: boolean;
  stompCombo: number;
}

export interface PersistentProgress {
  highScore: number;
  totalCoins: number;
  clearedLevels: number[];
  unlimitedLives: boolean;
  muted: boolean;
  loopCount: number;
}

export interface HudSnapshot {
  mode: GameModeState;
  score: number;
  highScore: number;
  coins: number;
  totalCoins: number;
  lives: number;
  unlimitedLives: boolean;
  worldLabel: string;
  levelName: string;
  levelIndex: number;
  totalLevels: number;
  timeLeft: number;
  power: PowerState;
  starActive: boolean;
  muted: boolean;
  loopNumber: number;
  clearedLevels: number[];
  bossHp: number;
  bossMaxHp: number;
  stageBonusPoints: number;
  stageTimeBonus: number;
}
