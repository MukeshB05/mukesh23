import {
  EnemyEntity,
  ItemEntity,
  LevelTheme,
  PlayerState,
  ProjectileEntity,
  TILE_SIZE,
  TileType
} from './types';

export interface ThemePalette {
  skyTop: string;
  skyBottom: string;
  groundMain: string;
  groundDark: string;
  groundLight: string;
  groundCap: string;
  brickMain: string;
  brickDark: string;
  brickLight: string;
  pipeLight: string;
  pipeMid: string;
  pipeDark: string;
  hillColor: string;
  hillShade: string;
  cloudColor: string;
  cloudShade: string;
  bushColor: string;
  bushLight: string;
}

export const THEME_PALETTES: Record<LevelTheme, ThemePalette> = {
  overworld: {
    skyTop: '#5c94fc',
    skyBottom: '#8fb8ff',
    groundMain: '#c84c0c',
    groundDark: '#7c2400',
    groundLight: '#f89858',
    groundCap: '#2cb838',
    brickMain: '#c84c0c',
    brickDark: '#6b1d00',
    brickLight: '#fca044',
    pipeLight: '#80d010',
    pipeMid: '#00a800',
    pipeDark: '#005800',
    hillColor: '#00a800',
    hillShade: '#007800',
    cloudColor: '#ffffff',
    cloudShade: '#c8e0ff',
    bushColor: '#00a800',
    bushLight: '#80d010'
  },
  underground: {
    skyTop: '#06060a',
    skyBottom: '#101220',
    groundMain: '#005868',
    groundDark: '#002834',
    groundLight: '#38a8b8',
    groundCap: '#2090a8',
    brickMain: '#187088',
    brickDark: '#083848',
    brickLight: '#68c8d8',
    pipeLight: '#80d010',
    pipeMid: '#00a800',
    pipeDark: '#005800',
    hillColor: '#0c2c38',
    hillShade: '#061820',
    cloudColor: '#1a2e38',
    cloudShade: '#0d1920',
    bushColor: '#0c4050',
    bushLight: '#287888'
  },
  sky: {
    skyTop: '#2c6cf0',
    skyBottom: '#a6dcff',
    groundMain: '#e8a848',
    groundDark: '#9c5c18',
    groundLight: '#ffe088',
    groundCap: '#38c848',
    brickMain: '#d87828',
    brickDark: '#783808',
    brickLight: '#ffd080',
    pipeLight: '#88e838',
    pipeMid: '#18a820',
    pipeDark: '#0a5c10',
    hillColor: '#6ab4ff',
    hillShade: '#4a94ec',
    cloudColor: '#ffffff',
    cloudShade: '#d4ecff',
    bushColor: '#38b838',
    bushLight: '#98f060'
  },
  sunset: {
    skyTop: '#2b194d',
    skyBottom: '#e86f4c',
    groundMain: '#a83c18',
    groundDark: '#541808',
    groundLight: '#f0884c',
    groundCap: '#3c9838',
    brickMain: '#983018',
    brickDark: '#481008',
    brickLight: '#ec7c48',
    pipeLight: '#68c028',
    pipeMid: '#088820',
    pipeDark: '#044810',
    hillColor: '#482858',
    hillShade: '#2e183c',
    cloudColor: '#ffd6b8',
    cloudShade: '#e89678',
    bushColor: '#286830',
    bushLight: '#5ca844'
  },
  castle: {
    skyTop: '#0d0608',
    skyBottom: '#240c10',
    groundMain: '#686870',
    groundDark: '#2c2c34',
    groundLight: '#a8a8b4',
    groundCap: '#888894',
    brickMain: '#787884',
    brickDark: '#303038',
    brickLight: '#b8b8c4',
    pipeLight: '#a0a0a8',
    pipeMid: '#686870',
    pipeDark: '#303038',
    hillColor: '#241418',
    hillShade: '#140a0c',
    cloudColor: '#382024',
    cloudShade: '#241216',
    bushColor: '#383840',
    bushLight: '#585864'
  }
};

function drawRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  theme: LevelTheme,
  camX: number,
  viewW: number,
  viewH: number,
  time: number
) {
  const p = THEME_PALETTES[theme];
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, p.skyTop);
  grad.addColorStop(1, p.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  if (theme === 'castle') {
    // Subtle castle arches & torches in background
    const archSpan = 160;
    const offset = -(camX * 0.25) % archSpan;
    for (let x = offset - archSpan; x < viewW + archSpan; x += archSpan) {
      drawRect(ctx, x + 28, 70, 104, viewH - 70, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = 'rgba(255, 110, 40, 0.08)';
      ctx.beginPath();
      ctx.arc(x + 80, 170 + Math.sin(time * 5 + x) * 2, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (theme === 'underground') {
    // Subtle glowing cavern crystals / background brick ribs
    const ribSpan = 128;
    const offset = -(camX * 0.2) % ribSpan;
    for (let x = offset - ribSpan; x < viewW + ribSpan; x += ribSpan) {
      drawRect(ctx, x + 16, 32, 18, viewH - 64, 'rgba(32, 120, 144, 0.14)');
      drawRect(ctx, x + 82, 48, 8, viewH - 96, 'rgba(32, 120, 144, 0.09)');
    }
    return;
  }

  // Stars on sunset sky
  if (theme === 'sunset') {
    ctx.fillStyle = 'rgba(255,245,214,0.65)';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 97 - camX * 0.08) % (viewW + 40) + (viewW + 40)) % (viewW + 40) - 20;
      const sy = 20 + ((i * 43) % 130);
      const sz = i % 3 === 0 ? 3 : 2;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 3 + i);
      ctx.fillRect(sx, sy, sz, sz);
    }
    ctx.globalAlpha = 1;
    // Glowing sun disc
    ctx.fillStyle = '#ffbe76';
    ctx.beginPath();
    ctx.arc(viewW - 140, 130, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant parallax clouds
  const cloudSpan = 260;
  const cloudOffset = -(camX * 0.22 + time * 6) % cloudSpan;
  for (let i = -1; i <= Math.ceil(viewW / cloudSpan) + 1; i++) {
    const cx = cloudOffset + i * cloudSpan + 40;
    const cy = 54 + ((i + 10) % 3) * 34;
    drawCloud(ctx, cx, cy, i % 2 === 0 ? 1.1 : 0.85, p.cloudColor, p.cloudShade);
  }

  // Distant rolling hills (overworld / sunset / sky)
  const hillSpan = 320;
  const hillOffset = -(camX * 0.35) % hillSpan;
  const groundLine = viewH - TILE_SIZE * 2;
  for (let i = -1; i <= Math.ceil(viewW / hillSpan) + 1; i++) {
    const hx = hillOffset + i * hillSpan;
    const hh = theme === 'sky' ? 66 : i % 2 === 0 ? 96 : 62;
    drawHill(ctx, hx + 60, groundLine, hh, p.hillColor, p.hillShade);
  }

  if (theme === 'overworld' || theme === 'sunset') {
    const bushSpan = 240;
    const bushOffset = -(camX * 0.65) % bushSpan;
    for (let i = -1; i <= Math.ceil(viewW / bushSpan) + 1; i++) {
      drawBush(ctx, bushOffset + i * bushSpan + 110, groundLine, i % 2 === 0 ? 2 : 1, p.bushColor, p.bushLight);
    }
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, fill: string, shade: string) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  ctx.fillStyle = shade;
  ctx.fillRect(4, 18, 56, 12);
  ctx.fillStyle = fill;
  ctx.fillRect(0, 12, 64, 14);
  ctx.fillRect(10, 4, 44, 12);
  ctx.fillRect(20, 0, 24, 8);
  ctx.restore();
}

function drawHill(ctx: CanvasRenderingContext2D, x: number, baseY: number, h: number, color: string, shade: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - h, baseY);
  ctx.quadraticCurveTo(x, baseY - h * 1.45, x + h, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h * 0.72);
  ctx.quadraticCurveTo(x + h * 0.55, baseY - h * 0.45, x + h, baseY);
  ctx.lineTo(x, baseY);
  ctx.closePath();
  ctx.fill();
  // Cute hill spots
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x - 16, baseY - h * 0.34, 8, 8);
  ctx.fillRect(x + 12, baseY - h * 0.24, 6, 10);
  ctx.restore();
}

function drawBush(ctx: CanvasRenderingContext2D, x: number, baseY: number, bumps: number, color: string, light: string) {
  ctx.fillStyle = color;
  const w = 32 + bumps * 22;
  ctx.beginPath();
  ctx.roundRect(x, baseY - 16, w, 16, [12, 12, 0, 0]);
  ctx.fill();
  for (let i = 0; i < bumps; i++) {
    ctx.beginPath();
    ctx.arc(x + 18 + i * 22, baseY - 16, 12, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = light;
  ctx.fillRect(x + 10, baseY - 18, Math.max(10, w - 26), 4);
}

export function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: number,
  x: number,
  y: number,
  theme: LevelTheme,
  time: number,
  isTopExposed: boolean
) {
  if (tile === TileType.Empty) return;
  const s = TILE_SIZE;
  const p = THEME_PALETTES[theme];

  switch (tile) {
    case TileType.Ground: {
      drawRect(ctx, x, y, s, s, p.groundMain);
      // Cracked stone pattern
      drawRect(ctx, x, y + 15, s, 2, p.groundDark);
      drawRect(ctx, x + 15, y, 2, 16, p.groundDark);
      drawRect(ctx, x + 6, y + 17, 2, 15, p.groundDark);
      drawRect(ctx, x + 23, y + 17, 2, 15, p.groundDark);
      // Highlights
      drawRect(ctx, x + 2, y + 2, 12, 2, p.groundLight);
      drawRect(ctx, x + 18, y + 2, 12, 2, p.groundLight);
      drawRect(ctx, x + 9, y + 18, 12, 2, p.groundLight);
      if (isTopExposed && (theme === 'overworld' || theme === 'sky' || theme === 'sunset')) {
        drawRect(ctx, x, y, s, 7, p.groundCap);
        drawRect(ctx, x, y + 7, s, 2, '#006818');
        drawRect(ctx, x + 4, y + 1, 6, 3, '#98f060');
        drawRect(ctx, x + 18, y + 2, 8, 2, '#98f060');
      }
      break;
    }

    case TileType.Brick:
    case TileType.MultiCoinBrick: {
      drawRect(ctx, x, y, s, s, p.brickMain);
      drawRect(ctx, x, y, s, 2, p.brickLight);
      drawRect(ctx, x, y + 7, s, 2, p.brickDark);
      drawRect(ctx, x, y + 15, s, 2, p.brickDark);
      drawRect(ctx, x, y + 23, s, 2, p.brickDark);
      drawRect(ctx, x, y + 30, s, 2, p.brickDark);
      drawRect(ctx, x + 15, y, 2, 8, p.brickDark);
      drawRect(ctx, x + 7, y + 9, 2, 7, p.brickDark);
      drawRect(ctx, x + 23, y + 9, 2, 7, p.brickDark);
      drawRect(ctx, x + 15, y + 17, 2, 7, p.brickDark);
      drawRect(ctx, x + 7, y + 25, 2, 6, p.brickDark);
      drawRect(ctx, x + 23, y + 25, 2, 6, p.brickDark);
      break;
    }

    case TileType.QuestionCoin:
    case TileType.QuestionPower:
    case TileType.QuestionStar:
    case TileType.Question1Up: {
      const pulse = Math.floor(time * 4) % 4;
      const bodyColor = pulse === 0 ? '#fca044' : pulse === 1 ? '#f8c820' : pulse === 2 ? '#e88810' : '#f8b800';
      drawRect(ctx, x, y, s, s, '#3c1e00');
      drawRect(ctx, x + 2, y + 2, s - 4, s - 4, bodyColor);
      drawRect(ctx, x + 2, y + 2, s - 4, 2, '#fff4b8');
      drawRect(ctx, x + 2, y + 2, 2, s - 4, '#fff4b8');
      // Corner rivets
      drawRect(ctx, x + 4, y + 4, 2, 2, '#5c2800');
      drawRect(ctx, x + s - 6, y + 4, 2, 2, '#5c2800');
      drawRect(ctx, x + 4, y + s - 6, 2, 2, '#5c2800');
      drawRect(ctx, x + s - 6, y + s - 6, 2, 2, '#5c2800');
      // Shadowed "?" glyph
      const qColor = '#ffffff';
      const qShade = '#5c2800';
      // shadow
      drawRect(ctx, x + 12, y + 8, 10, 3, qShade);
      drawRect(ctx, x + 19, y + 10, 4, 7, qShade);
      drawRect(ctx, x + 15, y + 15, 6, 4, qShade);
      drawRect(ctx, x + 15, y + 22, 4, 4, qShade);
      // glyph
      drawRect(ctx, x + 10, y + 7, 10, 3, qColor);
      drawRect(ctx, x + 10, y + 9, 4, 4, qColor);
      drawRect(ctx, x + 17, y + 9, 4, 6, qColor);
      drawRect(ctx, x + 13, y + 14, 6, 4, qColor);
      drawRect(ctx, x + 13, y + 21, 4, 4, qColor);
      break;
    }

    case TileType.UsedBlock: {
      drawRect(ctx, x, y, s, s, '#281810');
      drawRect(ctx, x + 2, y + 2, s - 4, s - 4, '#8c5c3c');
      drawRect(ctx, x + 4, y + 4, 2, 2, '#281810');
      drawRect(ctx, x + s - 6, y + 4, 2, 2, '#281810');
      drawRect(ctx, x + 4, y + s - 6, 2, 2, '#281810');
      drawRect(ctx, x + s - 6, y + s - 6, 2, 2, '#281810');
      drawRect(ctx, x + 2, y + 2, s - 4, 2, '#b88460');
      break;
    }

    case TileType.HardBlock: {
      drawRect(ctx, x, y, s, s, p.groundDark);
      drawRect(ctx, x + 2, y + 2, s - 4, s - 4, p.groundMain);
      drawRect(ctx, x + 4, y + 4, s - 8, s - 8, p.groundLight);
      drawRect(ctx, x + 8, y + 8, s - 16, s - 16, p.groundMain);
      drawRect(ctx, x + 12, y + 12, 8, 8, p.groundDark);
      break;
    }

    case TileType.PipeTopLeft: {
      drawRect(ctx, x, y, s, s, '#002800');
      drawRect(ctx, x + 2, y + 2, s - 2, s - 4, p.pipeMid);
      drawRect(ctx, x + 4, y + 2, 8, s - 4, p.pipeLight);
      drawRect(ctx, x + 16, y + 2, 4, s - 4, '#d8f878');
      drawRect(ctx, x + 2, y + 2, s - 2, 4, '#d8f878');
      drawRect(ctx, x, y + s - 3, s, 3, '#003800');
      break;
    }

    case TileType.PipeTopRight: {
      drawRect(ctx, x, y, s, s, '#002800');
      drawRect(ctx, x, y + 2, s - 2, s - 4, p.pipeMid);
      drawRect(ctx, x + s - 12, y + 2, 10, s - 4, p.pipeDark);
      drawRect(ctx, x, y + 2, s - 2, 4, p.pipeLight);
      drawRect(ctx, x, y + s - 3, s, 3, '#003800');
      break;
    }

    case TileType.PipeBodyLeft: {
      drawRect(ctx, x + 3, y, s - 3, s, p.pipeMid);
      drawRect(ctx, x + 3, y, 2, s, '#002800');
      drawRect(ctx, x + 7, y, 7, s, p.pipeLight);
      drawRect(ctx, x + 16, y, 3, s, '#d8f878');
      break;
    }

    case TileType.PipeBodyRight: {
      drawRect(ctx, x, y, s - 3, s, p.pipeMid);
      drawRect(ctx, x + s - 12, y, 9, s, p.pipeDark);
      drawRect(ctx, x + s - 5, y, 2, s, '#002800');
      break;
    }

    case TileType.SidePipeTop: {
      drawRect(ctx, x, y, s, s, '#002800');
      drawRect(ctx, x + 2, y + 2, s - 2, s - 2, p.pipeMid);
      drawRect(ctx, x + 2, y + 5, s - 2, 7, p.pipeLight);
      break;
    }

    case TileType.SidePipeBottom: {
      drawRect(ctx, x, y, s, s, '#002800');
      drawRect(ctx, x + 2, y, s - 2, s - 2, p.pipeDark);
      drawRect(ctx, x + 2, y, s - 2, 10, p.pipeMid);
      break;
    }

    case TileType.CloudPlatform: {
      drawRect(ctx, x, y + 2, s, 14, '#e0f2fe');
      drawRect(ctx, x + 2, y, s - 4, 12, '#ffffff');
      drawRect(ctx, x + 4, y + 14, s - 8, 4, '#93c5fd');
      break;
    }

    case TileType.CastleStone: {
      drawRect(ctx, x, y, s, s, '#5c5c68');
      drawRect(ctx, x, y + 15, s, 2, '#24242c');
      drawRect(ctx, x + 15, y, 2, 16, '#24242c');
      drawRect(ctx, x + 7, y + 17, 2, 15, '#24242c');
      drawRect(ctx, x + 2, y + 2, 12, 2, '#9a9aa8');
      drawRect(ctx, x + 18, y + 2, 12, 2, '#9a9aa8');
      break;
    }

    case TileType.CastleBridge: {
      drawRect(ctx, x, y, s, 12, '#9c4a14');
      drawRect(ctx, x, y, s, 3, '#f09848');
      drawRect(ctx, x, y + 10, s, 4, '#4e2008');
      drawRect(ctx, x + 4, y + 4, 6, 4, '#4e2008');
      drawRect(ctx, x + 20, y + 4, 6, 4, '#4e2008');
      break;
    }

    case TileType.LavaTop: {
      const wave = Math.sin(time * 5 + x * 0.09) * 3;
      drawRect(ctx, x, y + 6, s, s - 6, '#e03110');
      drawRect(ctx, x, y + 4 + wave, s, 8, '#ff8818');
      drawRect(ctx, x + 4, y + 3 + wave, 10, 4, '#ffe066');
      drawRect(ctx, x + 20, y + 5 - wave * 0.6, 8, 3, '#fff3b0');
      break;
    }

    case TileType.Lava: {
      drawRect(ctx, x, y, s, s, '#c81c0c');
      drawRect(ctx, x + 6, y + 8, 8, 4, '#f86818');
      drawRect(ctx, x + 20, y + 20, 6, 4, '#f86818');
      break;
    }

    case TileType.Axe: {
      const bob = Math.sin(time * 6) * 2;
      drawRect(ctx, x + 14, y + 4 + bob, 4, 24, '#e0a038');
      drawRect(ctx, x + 6, y + 2 + bob, 20, 12, '#f8d038');
      drawRect(ctx, x + 4, y + 4 + bob, 24, 8, '#fff8b8');
      drawRect(ctx, x + 10, y + 6 + bob, 12, 4, '#e06010');
      break;
    }

    case TileType.FlagPole: {
      drawRect(ctx, x + 14, y, 4, s, '#186818');
      drawRect(ctx, x + 15, y, 2, s, '#98f060');
      break;
    }

    case TileType.FlagTop: {
      drawRect(ctx, x + 14, y + 14, 4, s - 14, '#186818');
      drawRect(ctx, x + 15, y + 14, 2, s - 14, '#98f060');
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(x + 16, y + 12, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9c4';
      ctx.fillRect(x + 12, y + 8, 3, 3);
      break;
    }

    default:
      break;
  }
}

export function drawCastleLandmark(ctx: CanvasRenderingContext2D, x: number, groundY: number) {
  // Classic end-of-stage fortress
  const baseW = 148;
  const left = x;
  // Main base
  drawRect(ctx, left, groundY - 88, baseW, 88, '#c86038');
  drawRect(ctx, left + 26, groundY - 148, 96, 62, '#c86038');
  // Brick lines
  ctx.fillStyle = '#782c10';
  for (let row = 0; row < 6; row++) {
    drawRect(ctx, left, groundY - row * 14, baseW, 2, '#782c10');
  }
  for (let row = 0; row < 4; row++) {
    drawRect(ctx, left + 26, groundY - 88 - row * 14, 96, 2, '#782c10');
  }
  // Battlements
  for (let i = 0; i < 6; i++) {
    drawRect(ctx, left + i * 26, groundY - 100, 18, 14, '#b85028');
  }
  for (let i = 0; i < 4; i++) {
    drawRect(ctx, left + 28 + i * 25, groundY - 160, 16, 14, '#b85028');
  }
  // Windows
  drawRect(ctx, left + 44, groundY - 128, 14, 20, '#100c0c');
  drawRect(ctx, left + 90, groundY - 128, 14, 20, '#100c0c');
  // Door arch
  drawRect(ctx, left + 54, groundY - 46, 40, 46, '#120a0a');
  ctx.fillStyle = '#120a0a';
  ctx.beginPath();
  ctx.arc(left + 74, groundY - 46, 20, Math.PI, 0);
  ctx.fill();
  // Top flag
  drawRect(ctx, left + 73, groundY - 196, 3, 38, '#ffffff');
  drawRect(ctx, left + 76, groundY - 194, 22, 14, '#e52521');
}

export function drawCoinSprite(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const phase = (time * 6 + x * 0.05) % (Math.PI * 2);
  const wScale = Math.max(0.24, Math.abs(Math.cos(phase)));
  const cx = Math.round(x + TILE_SIZE / 2);
  const cy = Math.round(y + TILE_SIZE / 2);
  const w = Math.round(18 * wScale);
  const h = 22;

  drawRect(ctx, cx - w / 2 - 1, cy - h / 2 - 1, w + 2, h + 2, '#9c5c00');
  drawRect(ctx, cx - w / 2, cy - h / 2, w, h, '#ffd700');
  if (w > 6) {
    drawRect(ctx, cx - w / 4, cy - h / 2 + 4, Math.max(2, w / 2), h - 8, '#fff4b0');
    drawRect(ctx, cx - 1, cy - 5, 2, 10, '#c88000');
  }
}

export function drawPlayer(ctx: CanvasRenderingContext2D, player: PlayerState, time: number) {
  if (player.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0 && !player.dead) {
    return;
  }

  ctx.save();
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  ctx.translate(Math.round(cx), Math.round(cy));
  if (player.facing < 0) ctx.scale(-1, 1);

  const starFlash = player.starTimer > 0;
  const cycle = Math.floor(time * 16) % 3;
  let hatColor = '#e52521';
  let shirtColor = '#e52521';
  let overallColor = '#1d56d8';
  const skinColor = '#ffcc99';
  const hairColor = '#5a2d0c';
  const shoeColor = '#6b2c0c';

  if (player.power === 'fire') {
    hatColor = '#f8fafc';
    shirtColor = '#f8fafc';
    overallColor = '#e52521';
  }
  if (starFlash) {
    if (cycle === 0) {
      hatColor = '#ffd700';
      shirtColor = '#ffd700';
      overallColor = '#04a777';
    } else if (cycle === 1) {
      hatColor = '#ff5c8a';
      shirtColor = '#fff';
      overallColor = '#0ea5e9';
    } else {
      hatColor = '#22c55e';
      shirtColor = '#fde047';
      overallColor = '#ef4444';
    }
  }

  const isBig = player.power !== 'small';
  const running = Math.abs(player.vx) > 15 && player.grounded && !player.crouching;
  const stride = running ? Math.sin(player.animTimer * 18) * 5 : 0;
  const jumping = !player.grounded;

  if (!isBig) {
    // Small hero (26x30 centered)
    const ox = -13;
    const oy = -15;
    // Cap
    drawRect(ctx, ox + 5, oy, 15, 6, hatColor);
    drawRect(ctx, ox + 3, oy + 4, 21, 3, hatColor);
    drawRect(ctx, ox + 11, oy + 1, 5, 3, '#fff');
    // Head / face
    drawRect(ctx, ox + 5, oy + 7, 15, 9, skinColor);
    drawRect(ctx, ox + 3, oy + 7, 4, 6, hairColor); // sideburn
    drawRect(ctx, ox + 15, oy + 9, 2, 3, '#111'); // eye
    drawRect(ctx, ox + 13, oy + 13, 8, 2, hairColor); // mustache
    // Torso
    drawRect(ctx, ox + 4, oy + 16, 17, 7, shirtColor);
    drawRect(ctx, ox + 6, oy + 16, 13, 9, overallColor);
    drawRect(ctx, ox + 8, oy + 18, 2, 2, '#ffd700');
    drawRect(ctx, ox + 15, oy + 18, 2, 2, '#ffd700');
    // Arms
    drawRect(ctx, ox + (jumping ? 18 : 2), oy + (jumping ? 11 : 17), 5, 5, shirtColor);
    // Feet
    drawRect(ctx, ox + 4 - stride * 0.5, oy + 25, 8, 5, shoeColor);
    drawRect(ctx, ox + 14 + stride * 0.5, oy + 25, 8, 5, shoeColor);
  } else {
    // Big / Fire hero (28x54 or crouched 28x36)
    const crouchDrop = player.crouching ? 16 : 0;
    const ox = -14;
    const oy = -player.h / 2 + (player.crouching ? -4 : 0);

    // Cap
    drawRect(ctx, ox + 5, oy, 18, 8, hatColor);
    drawRect(ctx, ox + 3, oy + 6, 24, 4, hatColor);
    drawRect(ctx, ox + 12, oy + 2, 6, 4, '#fff');
    // Head
    drawRect(ctx, ox + 5, oy + 10, 18, 12, skinColor);
    drawRect(ctx, ox + 2, oy + 10, 5, 9, hairColor);
    drawRect(ctx, ox + 17, oy + 13, 3, 4, '#111'); // eye
    drawRect(ctx, ox + 14, oy + 18, 10, 3, hairColor); // mustache
    // Body
    drawRect(ctx, ox + 4, oy + 22, 20, Math.max(10, 16 - crouchDrop * 0.4), shirtColor);
    drawRect(ctx, ox + 6, oy + 22, 16, Math.max(12, 22 - crouchDrop * 0.5), overallColor);
    // Buttons
    drawRect(ctx, ox + 8, oy + 25, 3, 3, '#ffd700');
    drawRect(ctx, ox + 17, oy + 25, 3, 3, '#ffd700');
    // Arm
    if (jumping) {
      drawRect(ctx, ox + 21, oy + 14, 6, 9, shirtColor);
      drawRect(ctx, ox + 22, oy + 11, 5, 4, skinColor);
    } else {
      drawRect(ctx, ox + 1, oy + 23, 5, 8, shirtColor);
      drawRect(ctx, ox + 22, oy + 23, 5, 8, shirtColor);
    }
    // Legs + shoes
    const legY = oy + player.h - 10 + (player.crouching ? 4 : 0);
    drawRect(ctx, ox + 5 - stride, legY - 2, 9, 6, overallColor);
    drawRect(ctx, ox + 15 + stride, legY - 2, 9, 6, overallColor);
    drawRect(ctx, ox + 3 - stride, legY + 3, 11, 7, shoeColor);
    drawRect(ctx, ox + 14 + stride, legY + 3, 11, 7, shoeColor);
  }

  ctx.restore();
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, time: number) {
  if (!e.alive) return;
  ctx.save();
  const x = Math.round(e.x);
  const y = Math.round(e.y);
  const step = Math.floor(time * 8 + e.id) % 2;

  switch (e.kind) {
    case 'goomba': {
      if (e.squished) {
        drawRect(ctx, x, y + e.h - 10, e.w, 10, '#8c4418');
        drawRect(ctx, x + 5, y + e.h - 8, 6, 3, '#fff');
        drawRect(ctx, x + e.w - 11, y + e.h - 8, 6, 3, '#fff');
        break;
      }
      // Mushroom cap
      ctx.fillStyle = '#9c4a14';
      ctx.beginPath();
      ctx.roundRect(x, y, e.w, 18, [12, 12, 4, 4]);
      ctx.fill();
      drawRect(ctx, x + 4, y + 3, 6, 3, '#d87838');
      // Face / stem
      drawRect(ctx, x + 6, y + 16, e.w - 12, 10, '#f5d0a9');
      // Eyes & brows
      drawRect(ctx, x + 6, y + 8, 6, 6, '#fff');
      drawRect(ctx, x + 16, y + 8, 6, 6, '#fff');
      drawRect(ctx, x + 8, y + 10, 3, 4, '#000');
      drawRect(ctx, x + 17, y + 10, 3, 4, '#000');
      drawRect(ctx, x + 5, y + 6, 7, 2, '#281000');
      drawRect(ctx, x + 16, y + 6, 7, 2, '#281000');
      // Feet
      const off = step === 0 ? 0 : 3;
      drawRect(ctx, x + 2, y + 23 + off * 0.4, 10, 6, '#281000');
      drawRect(ctx, x + e.w - 12, y + 23 + (3 - off) * 0.4, 10, 6, '#281000');
      break;
    }

    case 'koopa': {
      if (e.shell) {
        drawRect(ctx, x + 2, y + 6, e.w - 4, e.h - 8, '#00a800');
        drawRect(ctx, x + 5, y + 4, e.w - 10, e.h - 10, '#80d010');
        drawRect(ctx, x + 6, y + 11, e.w - 12, 5, '#006800');
        drawRect(ctx, x + 2, y + e.h - 6, e.w - 4, 4, '#f8e0a0');
        break;
      }
      ctx.translate(x + e.w / 2, y + e.h / 2);
      if (e.facing > 0) ctx.scale(-1, 1);
      const ox = -e.w / 2;
      const oy = -e.h / 2;
      // Head
      drawRect(ctx, ox + 2, oy + 2, 12, 14, '#f8c848');
      drawRect(ctx, ox + 4, oy + 5, 4, 5, '#fff');
      drawRect(ctx, ox + 5, oy + 6, 2, 3, '#000');
      // Neck & shell
      drawRect(ctx, ox + 10, oy + 12, 16, 20, '#00a800');
      drawRect(ctx, ox + 12, oy + 14, 12, 12, '#80d010');
      drawRect(ctx, ox + 8, oy + 20, 4, 12, '#f8e0a0');
      // Feet
      drawRect(ctx, ox + (step ? 4 : 7), oy + 32, 9, 6, '#e89020');
      drawRect(ctx, ox + (step ? 15 : 13), oy + 32, 9, 6, '#e89020');
      break;
    }

    case 'piranha': {
      // Stem
      drawRect(ctx, x + 10, y + 16, 8, e.h - 16, '#00a800');
      drawRect(ctx, x + 11, y + 16, 3, e.h - 16, '#80d010');
      // Head
      ctx.fillStyle = '#e52521';
      ctx.beginPath();
      ctx.roundRect(x + 2, y, e.w - 4, 22, 10);
      ctx.fill();
      // White spots
      drawRect(ctx, x + 5, y + 4, 5, 5, '#fff');
      drawRect(ctx, x + 17, y + 6, 5, 5, '#fff');
      drawRect(ctx, x + 10, y + 13, 4, 4, '#fff');
      // Mouth opening
      const chomp = step === 0 ? 5 : 2;
      drawRect(ctx, x + 6, y, e.w - 12, chomp, '#180404');
      drawRect(ctx, x + 8, y + chomp - 1, 3, 3, '#fff');
      drawRect(ctx, x + 16, y + chomp - 1, 3, 3, '#fff');
      break;
    }

    case 'spiny': {
      drawRect(ctx, x + 2, y + 12, e.w - 4, e.h - 16, '#dc2626');
      drawRect(ctx, x + 4, y + 14, e.w - 8, 8, '#f87171');
      // Spikes
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 4 + i * 8, y + 12);
        ctx.lineTo(x + 8 + i * 8, y + 2);
        ctx.lineTo(x + 12 + i * 8, y + 12);
        ctx.fill();
      }
      drawRect(ctx, x + 6, y + 18, 5, 4, '#fff');
      drawRect(ctx, x + 7, y + 19, 2, 2, '#000');
      drawRect(ctx, x + (step ? 3 : 6), y + e.h - 5, 8, 5, '#7c2d12');
      drawRect(ctx, x + (step ? 15 : 13), y + e.h - 5, 8, 5, '#7c2d12');
      break;
    }

    case 'boss': {
      if (e.invulnTimer > 0 && Math.floor(time * 20) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }
      ctx.translate(x + e.w / 2, y + e.h / 2);
      if (e.facing > 0) ctx.scale(-1, 1);
      const ox = -e.w / 2;
      const oy = -e.h / 2;
      // Spiky dark-green carapace
      drawRect(ctx, ox + 22, oy + 14, 34, 36, '#14532d');
      drawRect(ctx, ox + 26, oy + 18, 26, 26, '#15803d');
      // Spikes
      ctx.fillStyle = '#fef3c7';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(ox + 28 + i * 10, oy + 14);
        ctx.lineTo(ox + 33 + i * 10, oy + 3);
        ctx.lineTo(ox + 38 + i * 10, oy + 14);
        ctx.fill();
      }
      // Body / belly
      drawRect(ctx, ox + 10, oy + 20, 26, 32, '#f59e0b');
      drawRect(ctx, ox + 12, oy + 24, 14, 24, '#fde68a');
      // Fierce head
      drawRect(ctx, ox + 2, oy + 4, 26, 22, '#22c55e');
      drawRect(ctx, ox + 0, oy + 12, 18, 12, '#f59e0b'); // snout
      // Horns
      drawRect(ctx, ox + 18, oy - 3, 6, 9, '#fef3c7');
      // Red eyes
      drawRect(ctx, ox + 6, oy + 8, 6, 6, '#dc2626');
      drawRect(ctx, ox + 7, oy + 9, 3, 4, '#fff');
      // Arms & feet
      drawRect(ctx, ox + 6, oy + 28 + step * 3, 12, 8, '#16a34a');
      drawRect(ctx, ox + 12 + step * 3, oy + 48, 14, 10, '#15803d');
      drawRect(ctx, ox + 32 - step * 3, oy + 48, 14, 10, '#15803d');
      // Tail
      drawRect(ctx, ox + 52, oy + 36, 10, 8, '#16a34a');
      break;
    }
  }

  ctx.restore();
}

export function drawItem(ctx: CanvasRenderingContext2D, item: ItemEntity, time: number) {
  if (!item.active) return;
  const x = Math.round(item.x);
  const y = Math.round(item.y);

  switch (item.kind) {
    case 'mushroom':
    case 'oneup': {
      const cap = item.kind === 'oneup' ? '#22c55e' : '#e52521';
      drawRect(ctx, x + 5, y + 16, 18, 12, '#fde6c4');
      ctx.fillStyle = cap;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 2, 26, 16, [12, 12, 3, 3]);
      ctx.fill();
      drawRect(ctx, x + 5, y + 6, 6, 6, '#fff');
      drawRect(ctx, x + 17, y + 6, 6, 6, '#fff');
      drawRect(ctx, x + 10, y + 19, 3, 5, '#111');
      drawRect(ctx, x + 16, y + 19, 3, 5, '#111');
      break;
    }

    case 'flower': {
      drawRect(ctx, x + 12, y + 16, 4, 12, '#16a34a');
      drawRect(ctx, x + 5, y + 20, 8, 5, '#22c55e');
      drawRect(ctx, x + 15, y + 20, 8, 5, '#22c55e');
      const outer = Math.floor(time * 10) % 2 === 0 ? '#f97316' : '#ef4444';
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.ellipse(x + 14, y + 10, 12, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      drawRect(ctx, x + 7, y + 6, 14, 8, '#fde047');
      drawRect(ctx, x + 10, y + 8, 8, 4, '#fff');
      drawRect(ctx, x + 11, y + 8, 2, 4, '#111');
      drawRect(ctx, x + 15, y + 8, 2, 4, '#111');
      break;
    }

    case 'star': {
      const hue = Math.floor(time * 14) % 3;
      const color = hue === 0 ? '#fde047' : hue === 1 ? '#fb923c' : '#f8fafc';
      const cx = x + 14;
      const cy = y + 14;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 14 : 6;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      drawRect(ctx, cx - 4, cy - 3, 2, 5, '#111');
      drawRect(ctx, cx + 2, cy - 3, 2, 5, '#111');
      break;
    }

    case 'coin_pop': {
      drawCoinSprite(ctx, x - 2, y - 2, time * 2.5);
      break;
    }
  }
}

export function drawProjectile(ctx: CanvasRenderingContext2D, pr: ProjectileEntity, time: number) {
  if (!pr.active) return;
  const cx = Math.round(pr.x + pr.w / 2);
  const cy = Math.round(pr.y + pr.h / 2);
  if (pr.fromPlayer) {
    const spin = Math.floor(time * 24) % 2;
    ctx.fillStyle = spin === 0 ? '#ff6b00' : '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Boss fire breath
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(pr.x - 4, pr.y, pr.w + 8, pr.h, 6);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(pr.x + 2, pr.y + 3, pr.w - 2, pr.h - 6);
  }
}
