import {
  EnemySpawn,
  LevelDefinition,
  LevelTheme,
  LevelZone,
  PipeWarp,
  PlatformSpawn,
  TileType
} from './types';

function createGrid(rows: number, cols: number, fill = TileType.Empty): number[][] {
  return Array.from({ length: rows }, () => Array(cols).fill(fill));
}

function fillRect(
  tiles: number[][],
  tx: number,
  ty: number,
  w: number,
  h: number,
  tile: TileType
) {
  const rows = tiles.length;
  const cols = tiles[0].length;
  for (let r = ty; r < ty + h; r++) {
    if (r < 0 || r >= rows) continue;
    for (let c = tx; c < tx + w; c++) {
      if (c < 0 || c >= cols) continue;
      tiles[r][c] = tile;
    }
  }
}

function addGround(tiles: number[][], cols: number, startRow = 12) {
  fillRect(tiles, 0, startRow, cols, tiles.length - startRow, TileType.Ground);
}

function carvePit(tiles: number[][], tx: number, width: number, startRow = 12) {
  fillRect(tiles, tx, startRow, width, tiles.length - startRow, TileType.Empty);
}

function addPipe(tiles: number[][], tx: number, topRow: number, bottomRow = 11) {
  tiles[topRow][tx] = TileType.PipeTopLeft;
  tiles[topRow][tx + 1] = TileType.PipeTopRight;
  for (let r = topRow + 1; r <= bottomRow; r++) {
    tiles[r][tx] = TileType.PipeBodyLeft;
    tiles[r][tx + 1] = TileType.PipeBodyRight;
  }
}

function addStairs(tiles: number[][], tx: number, groundRow: number, height: number, dir: 'up' | 'down') {
  for (let i = 0; i < height; i++) {
    const col = tx + i;
    const h = dir === 'up' ? i + 1 : height - i;
    fillRect(tiles, col, groundRow - h, 1, h, TileType.HardBlock);
  }
}

function addFlagpole(tiles: number[][], tx: number, groundRow = 12) {
  tiles[groundRow - 1][tx] = TileType.HardBlock;
  for (let r = groundRow - 9; r <= groundRow - 2; r++) {
    tiles[r][tx] = TileType.FlagPole;
  }
  tiles[groundRow - 10][tx] = TileType.FlagTop;
}

function addCoinArc(
  coins: Array<{ tx: number; ty: number }>,
  startTx: number,
  endTx: number,
  baseRow: number,
  peakLift = 2
) {
  const span = Math.max(1, endTx - startTx);
  for (let tx = startTx; tx <= endTx; tx++) {
    const t = (tx - startTx) / span;
    const lift = Math.round(Math.sin(t * Math.PI) * peakLift);
    coins.push({ tx, ty: baseRow - lift });
  }
}

function addCoinRow(coins: Array<{ tx: number; ty: number }>, startTx: number, count: number, ty: number) {
  for (let i = 0; i < count; i++) {
    coins.push({ tx: startTx + i, ty });
  }
}

function buildBonusRoom(theme: LevelTheme, returnTx: number, returnTy: number): LevelZone {
  const rows = 14;
  const cols = 20;
  const tiles = createGrid(rows, cols);
  addGround(tiles, cols, 12);
  // Ceiling and side walls
  fillRect(tiles, 0, 0, cols, 2, TileType.Brick);
  fillRect(tiles, 0, 0, 1, rows, TileType.Brick);
  fillRect(tiles, cols - 1, 0, 1, rows, TileType.Brick);
  // Coin mound
  fillRect(tiles, 4, 9, 10, 3, TileType.HardBlock);
  fillRect(tiles, 6, 8, 6, 1, TileType.Brick);
  tiles[5][9] = TileType.QuestionStar;
  // Exit side pipe on right
  tiles[10][17] = TileType.SidePipeTop;
  tiles[11][17] = TileType.SidePipeBottom;
  tiles[10][18] = TileType.PipeBodyLeft;
  tiles[11][18] = TileType.PipeBodyRight;

  const coins: Array<{ tx: number; ty: number }> = [];
  addCoinRow(coins, 5, 8, 7);
  addCoinRow(coins, 4, 10, 6);
  addCoinRow(coins, 6, 6, 4);

  return {
    id: 'bonus',
    theme,
    cols,
    rows,
    tiles,
    coins,
    enemies: [],
    platforms: [],
    warps: [
      {
        tx: 17,
        ty: 10,
        widthTiles: 1,
        direction: 'right',
        targetZone: 'main',
        targetX: returnTx,
        targetY: returnTy,
        exitDir: 'up'
      }
    ],
    spawnTx: 2,
    spawnTy: 3
  };
}

// ---------------- WORLD 1-1: Sunlit Plains (Classic Overworld) ----------------
function buildLevel1_1(): LevelDefinition {
  const rows = 14;
  const cols = 128;
  const tiles = createGrid(rows, cols);
  const coins: Array<{ tx: number; ty: number }> = [];
  const enemies: EnemySpawn[] = [];
  const platforms: PlatformSpawn[] = [];
  const warps: PipeWarp[] = [];

  addGround(tiles, cols, 12);

  // Opening iconic ? and brick cluster
  tiles[8][14] = TileType.QuestionCoin;
  tiles[8][18] = TileType.Brick;
  tiles[8][19] = TileType.QuestionPower;
  tiles[8][20] = TileType.Brick;
  tiles[8][21] = TileType.QuestionCoin;
  tiles[8][22] = TileType.Brick;
  tiles[4][20] = TileType.QuestionCoin;
  addCoinArc(coins, 14, 16, 10, 1);

  // Pipe valley with warp pipe on pipe #3
  addPipe(tiles, 27, 10);
  addPipe(tiles, 35, 9);
  addPipe(tiles, 44, 8);
  warps.push({
    tx: 44,
    ty: 8,
    widthTiles: 2,
    direction: 'down',
    targetZone: 'bonus',
    targetX: 2,
    targetY: 3
  });
  addPipe(tiles, 55, 9);
  enemies.push({ kind: 'piranha', tx: 35.5, ty: 8.1 });
  enemies.push({ kind: 'piranha', tx: 55.5, ty: 8.1 });

  // First pit (3 tiles wide, super safe)
  carvePit(tiles, 62, 3);
  addCoinArc(coins, 61, 65, 10, 2);

  // Brick run + multi-coin brick + star
  tiles[8][69] = TileType.Brick;
  tiles[8][70] = TileType.QuestionPower;
  tiles[8][71] = TileType.Brick;
  fillRect(tiles, 72, 4, 8, 1, TileType.Brick);
  tiles[8][78] = TileType.MultiCoinBrick;
  addCoinRow(coins, 72, 8, 3);

  // Second pit + hidden 1-Up & Star block
  carvePit(tiles, 83, 3);
  addCoinArc(coins, 82, 86, 9, 2);
  tiles[8][90] = TileType.QuestionStar;
  tiles[8][93] = TileType.Brick;
  tiles[8][94] = TileType.Question1Up;
  tiles[8][95] = TileType.Brick;

  // Classic double stairs before flagpole
  addStairs(tiles, 98, 12, 4, 'up');
  addStairs(tiles, 105, 12, 4, 'down');

  // Final flagpole staircase
  addStairs(tiles, 111, 12, 6, 'up');
  fillRect(tiles, 117, 6, 1, 6, TileType.HardBlock);
  addFlagpole(tiles, 121, 12);

  // Enemies
  enemies.push(
    { kind: 'goomba', tx: 16, ty: 11 },
    { kind: 'goomba', tx: 22, ty: 11 },
    { kind: 'goomba', tx: 32, ty: 11 },
    { kind: 'koopa', tx: 40, ty: 10.8 },
    { kind: 'goomba', tx: 50, ty: 11 },
    { kind: 'goomba', tx: 52, ty: 11 },
    { kind: 'goomba', tx: 73, ty: 11 },
    { kind: 'koopa', tx: 76, ty: 10.8 },
    { kind: 'goomba', tx: 90, ty: 11 },
    { kind: 'goomba', tx: 92, ty: 11 },
    { kind: 'koopa', tx: 103, ty: 10.8 }
  );

  return {
    index: 0,
    worldLabel: '1-1',
    name: 'Sunlit Plains',
    theme: 'overworld',
    timeLimit: 400,
    mainZone: {
      id: 'main',
      theme: 'overworld',
      cols,
      rows,
      tiles,
      coins,
      enemies,
      platforms,
      warps,
      spawnTx: 3,
      spawnTy: 10,
      flagTx: 121,
      castleDoorTx: 125
    },
    bonusZone: buildBonusRoom('underground', 50, 11)
  };
}

// ---------------- WORLD 1-2: Crystal Cavern (Underground) ----------------
function buildLevel1_2(): LevelDefinition {
  const rows = 14;
  const cols = 122;
  const tiles = createGrid(rows, cols);
  const coins: Array<{ tx: number; ty: number }> = [];
  const enemies: EnemySpawn[] = [];
  const platforms: PlatformSpawn[] = [];

  addGround(tiles, cols, 12);
  // Cavern ceiling with safe shortcut gap
  fillRect(tiles, 0, 0, cols - 18, 1, TileType.Brick);
  fillRect(tiles, 0, 0, 2, rows, TileType.Brick);

  // Opening ? row
  tiles[8][9] = TileType.QuestionPower;
  tiles[8][10] = TileType.QuestionCoin;
  tiles[8][11] = TileType.QuestionCoin;
  tiles[8][12] = TileType.QuestionCoin;
  tiles[8][13] = TileType.MultiCoinBrick;

  // Stepped underground chambers
  fillRect(tiles, 18, 10, 2, 2, TileType.HardBlock);
  fillRect(tiles, 22, 9, 2, 3, TileType.HardBlock);
  fillRect(tiles, 26, 8, 2, 4, TileType.HardBlock);
  addCoinRow(coins, 18, 10, 6);

  // Brick island + coin room above
  fillRect(tiles, 34, 8, 8, 1, TileType.Brick);
  tiles[8][38] = TileType.QuestionPower;
  fillRect(tiles, 34, 4, 14, 1, TileType.Brick);
  addCoinRow(coins, 35, 12, 3);

  // Underground gap with moving lift
  carvePit(tiles, 48, 5);
  platforms.push({ tx: 49, ty: 10, widthTiles: 3, kind: 'vertical', rangeTiles: 2.5, speed: 1.8 });
  addCoinArc(coins, 48, 53, 8, 2);

  // Lower tunnel + pipes
  addPipe(tiles, 59, 9);
  addPipe(tiles, 67, 8);
  enemies.push({ kind: 'piranha', tx: 59.5, ty: 8.1 });
  enemies.push({ kind: 'piranha', tx: 67.5, ty: 7.1 });
  addCoinRow(coins, 62, 4, 10);

  // Star block and brick gauntlet
  tiles[8][74] = TileType.QuestionStar;
  fillRect(tiles, 77, 8, 9, 1, TileType.Brick);
  tiles[4][81] = TileType.Question1Up;
  addCoinRow(coins, 77, 9, 7);

  // Vertical pit + horizontal shuttle (centered safely inside pit)
  carvePit(tiles, 90, 6);
  platforms.push({ tx: 91.5, ty: 10, widthTiles: 3, kind: 'horizontal', rangeTiles: 1.3, speed: 1.9 });
  addCoinArc(coins, 90, 96, 8, 2);

  // Exit staircase & flagpole
  addStairs(tiles, 102, 12, 5, 'up');
  addFlagpole(tiles, 113, 12);

  enemies.push(
    { kind: 'goomba', tx: 14, ty: 11 },
    { kind: 'goomba', tx: 16, ty: 11 },
    { kind: 'koopa', tx: 31, ty: 10.8 },
    { kind: 'goomba', tx: 39, ty: 11 },
    { kind: 'spiny', tx: 43, ty: 11 },
    { kind: 'goomba', tx: 56, ty: 11 },
    { kind: 'koopa', tx: 64, ty: 10.8 },
    { kind: 'goomba', tx: 78, ty: 11 },
    { kind: 'spiny', tx: 83, ty: 11 },
    { kind: 'goomba', tx: 99, ty: 11 }
  );

  return {
    index: 1,
    worldLabel: '1-2',
    name: 'Crystal Cavern',
    theme: 'underground',
    timeLimit: 400,
    mainZone: {
      id: 'main',
      theme: 'underground',
      cols,
      rows,
      tiles,
      coins,
      enemies,
      platforms,
      warps: [],
      spawnTx: 4,
      spawnTy: 10,
      flagTx: 113,
      castleDoorTx: 117
    }
  };
}

// ---------------- WORLD 2-1: Cloudtop Heights (Athletic Sky) ----------------
function buildLevel2_1(): LevelDefinition {
  const rows = 14;
  const cols = 124;
  const tiles = createGrid(rows, cols);
  const coins: Array<{ tx: number; ty: number }> = [];
  const enemies: EnemySpawn[] = [];
  const platforms: PlatformSpawn[] = [];

  // Starting safe ledge
  fillRect(tiles, 0, 12, 14, 2, TileType.Ground);
  tiles[8][7] = TileType.QuestionPower;
  tiles[8][10] = TileType.QuestionCoin;

  // Cloud hopping series (gaps ≤ 3 tiles)
  fillRect(tiles, 16, 10, 6, 1, TileType.CloudPlatform);
  fillRect(tiles, 24, 9, 5, 1, TileType.CloudPlatform);
  fillRect(tiles, 31, 8, 6, 1, TileType.CloudPlatform);
  addCoinArc(coins, 16, 22, 8, 1);
  addCoinArc(coins, 24, 30, 7, 1);
  tiles[5][33] = TileType.QuestionCoin;
  tiles[5][34] = TileType.QuestionStar;

  // Mid solid island
  fillRect(tiles, 39, 10, 14, 4, TileType.Ground);
  addPipe(tiles, 44, 8, 9);
  enemies.push({ kind: 'piranha', tx: 44.5, ty: 7.1 });
  enemies.push({ kind: 'koopa', tx: 49, ty: 8.8 });

  // Moving sky lifts section (comfortable gaps)
  platforms.push(
    { tx: 55.5, ty: 9, widthTiles: 3, kind: 'horizontal', rangeTiles: 1.8, speed: 1.9 },
    { tx: 63, ty: 8, widthTiles: 3, kind: 'vertical', rangeTiles: 2.0, speed: 1.8, phase: 1.2 },
    { tx: 69.5, ty: 9, widthTiles: 3, kind: 'fall', rangeTiles: 0, speed: 0 }
  );
  addCoinRow(coins, 56, 5, 6);
  addCoinRow(coins, 63, 4, 5);
  addCoinRow(coins, 69, 3, 6);

  // Upper/lower split cloud deck
  fillRect(tiles, 76, 11, 14, 3, TileType.Ground);
  fillRect(tiles, 78, 7, 10, 1, TileType.CloudPlatform);
  tiles[4][82] = TileType.Question1Up;
  addCoinRow(coins, 79, 8, 5);
  enemies.push({ kind: 'goomba', tx: 80, ty: 10 }, { kind: 'koopa', tx: 86, ty: 10 - 1.2 });

  // Final bounce across clouds to flagpole island
  fillRect(tiles, 92, 9, 5, 1, TileType.CloudPlatform);
  fillRect(tiles, 99, 8, 5, 1, TileType.CloudPlatform);
  addCoinArc(coins, 92, 104, 6, 1);

  fillRect(tiles, 106, 12, 18, 2, TileType.Ground);
  addStairs(tiles, 108, 12, 4, 'up');
  addFlagpole(tiles, 116, 12);

  return {
    index: 2,
    worldLabel: '2-1',
    name: 'Cloudtop Heights',
    theme: 'sky',
    timeLimit: 380,
    mainZone: {
      id: 'main',
      theme: 'sky',
      cols,
      rows,
      tiles,
      coins,
      enemies,
      platforms,
      warps: [],
      spawnTx: 3,
      spawnTy: 10,
      flagTx: 116,
      castleDoorTx: 120
    }
  };
}

// ---------------- WORLD 2-2: Ember Fortress (Castle Boss 1) ----------------
function buildLevel2_2(): LevelDefinition {
  const rows = 14;
  const cols = 108;
  const tiles = createGrid(rows, cols);
  const coins: Array<{ tx: number; ty: number }> = [];
  const enemies: EnemySpawn[] = [];
  const platforms: PlatformSpawn[] = [];

  // Lava floor baseline
  fillRect(tiles, 0, 13, cols, 1, TileType.Lava);
  fillRect(tiles, 0, 12, cols, 1, TileType.LavaTop);
  // Castle ceiling
  fillRect(tiles, 0, 0, cols, 2, TileType.CastleStone);

  // Starting deck
  fillRect(tiles, 0, 9, 14, 5, TileType.CastleStone);
  tiles[5][9] = TileType.QuestionPower;

  // Stone piers over lava
  fillRect(tiles, 16, 10, 6, 4, TileType.CastleStone);
  fillRect(tiles, 24, 9, 8, 5, TileType.CastleStone);
  addCoinArc(coins, 14, 24, 7, 1);

  // Safe moving bridge over lava pit
  platforms.push({ tx: 34, ty: 10, widthTiles: 3, kind: 'horizontal', rangeTiles: 2.2, speed: 1.9 });
  addCoinRow(coins, 35, 5, 7);

  // Mid hallway with Spiny & Koopa
  fillRect(tiles, 42, 10, 22, 4, TileType.CastleStone);
  tiles[6][48] = TileType.QuestionPower;
  tiles[6][52] = TileType.Brick;
  tiles[6][53] = TileType.QuestionCoin;
  tiles[6][54] = TileType.Brick;
  enemies.push(
    { kind: 'spiny', tx: 46, ty: 9 },
    { kind: 'koopa', tx: 55, ty: 8.8 },
    { kind: 'goomba', tx: 60, ty: 9 }
  );

  // Dual stone hops + lava chasm
  fillRect(tiles, 66, 9, 5, 5, TileType.CastleStone);
  fillRect(tiles, 73, 10, 5, 4, TileType.CastleStone);
  addCoinArc(coins, 66, 78, 7, 1);

  // Boss arena with bridge & axe!
  fillRect(tiles, 80, 9, 4, 5, TileType.CastleStone);
  // Collapsible bridge: cols 84..96
  fillRect(tiles, 84, 9, 13, 1, TileType.CastleBridge);
  // Axe ledge at col 97
  fillRect(tiles, 97, 9, 11, 5, TileType.CastleStone);
  tiles[8][97] = TileType.Axe;

  // Boss waiting on the bridge
  enemies.push({
    kind: 'boss',
    tx: 91,
    ty: 6,
    patrolMin: 84,
    patrolMax: 95
  });

  return {
    index: 3,
    worldLabel: '2-2',
    name: 'Ember Fortress',
    theme: 'castle',
    timeLimit: 350,
    mainZone: {
      id: 'main',
      theme: 'castle',
      cols,
      rows,
      tiles,
      coins,
      enemies,
      platforms,
      warps: [],
      spawnTx: 3,
      spawnTy: 7,
      hasBoss: true,
      bossBridgeStartTx: 84,
      bossBridgeEndTx: 96,
      axeTx: 97,
      axeTy: 8
    }
  };
}

// ---------------- WORLD 3-1: Amber Sunset Valley (Overworld Sunset) ----------------
function buildLevel3_1(): LevelDefinition {
  const rows = 14;
  const cols = 132;
  const tiles = createGrid(rows, cols);
  const coins: Array<{ tx: number; ty: number }> = [];
  const enemies: EnemySpawn[] = [];
  const platforms: PlatformSpawn[] = [];
  const warps: PipeWarp[] = [];

  addGround(tiles, cols, 12);

  tiles[8][10] = TileType.QuestionPower;
  tiles[8][15] = TileType.MultiCoinBrick;
  tiles[8][16] = TileType.Brick;
  tiles[8][17] = TileType.QuestionCoin;

  // Pipe cluster with bonus warp
  addPipe(tiles, 22, 10);
  addPipe(tiles, 30, 8);
  warps.push({
    tx: 30,
    ty: 8,
    widthTiles: 2,
    direction: 'down',
    targetZone: 'bonus',
    targetX: 2,
    targetY: 3
  });
  addPipe(tiles, 38, 9);
  enemies.push({ kind: 'piranha', tx: 22.5, ty: 9.1 });
  enemies.push({ kind: 'piranha', tx: 38.5, ty: 8.1 });

  // Dual pit jump with floating bricks
  carvePit(tiles, 45, 3);
  fillRect(tiles, 49, 10, 4, 2, TileType.HardBlock);
  carvePit(tiles, 53, 3);
  addCoinArc(coins, 45, 56, 7, 2);

  // Sunset brick pyramid
  fillRect(tiles, 62, 9, 12, 1, TileType.Brick);
  fillRect(tiles, 65, 6, 6, 1, TileType.Brick);
  tiles[6][68] = TileType.QuestionStar;
  tiles[9][64] = TileType.QuestionPower;
  addCoinRow(coins, 65, 6, 5);

  // Elevated shuttle platform across canyon (no wall clipping)
  carvePit(tiles, 80, 9);
  platforms.push(
    { tx: 83, ty: 10, widthTiles: 3, kind: 'horizontal', rangeTiles: 2.2, speed: 2.2 }
  );
  addCoinRow(coins, 81, 7, 7);

  // Fast enemy ridge
  tiles[8][96] = TileType.Question1Up;
  addStairs(tiles, 102, 12, 5, 'up');
  addStairs(tiles, 108, 12, 5, 'down');
  addStairs(tiles, 115, 12, 6, 'up');
  addFlagpole(tiles, 124, 12);

  enemies.push(
    { kind: 'goomba', tx: 14, ty: 11 },
    { kind: 'koopa', tx: 26, ty: 10.8 },
    { kind: 'spiny', tx: 42, ty: 11 },
    { kind: 'goomba', tx: 58, ty: 11 },
    { kind: 'goomba', tx: 60, ty: 11 },
    { kind: 'koopa', tx: 69, ty: 10.8 },
    { kind: 'spiny', tx: 75, ty: 11 },
    { kind: 'goomba', tx: 93, ty: 11 },
    { kind: 'koopa', tx: 98, ty: 10.8 }
  );

  return {
    index: 4,
    worldLabel: '3-1',
    name: 'Sunset Valley',
    theme: 'sunset',
    timeLimit: 380,
    mainZone: {
      id: 'main',
      theme: 'sunset',
      cols,
      rows,
      tiles,
      coins,
      enemies,
      platforms,
      warps,
      spawnTx: 3,
      spawnTy: 10,
      flagTx: 124,
      castleDoorTx: 128
    },
    bonusZone: buildBonusRoom('underground', 34, 11)
  };
}

// ---------------- WORLD 3-2: Echoing Deep (Underground 2) ----------------
function buildLevel3_2(): LevelDefinition {
  const rows = 14;
  const cols = 126;
  const tiles = createGrid(rows, cols);
  const coins: Array<{ tx: number; ty: number }> = [];
  const enemies: EnemySpawn[] = [];
  const platforms: PlatformSpawn[] = [];

  addGround(tiles, cols, 12);
  fillRect(tiles, 0, 0, cols - 16, 1, TileType.Brick);
  fillRect(tiles, 0, 0, 2, rows, TileType.Brick);

  tiles[8][8] = TileType.QuestionPower;
  tiles[8][14] = TileType.MultiCoinBrick;
  tiles[8][15] = TileType.QuestionCoin;

  // Alternating stalactite pillars
  fillRect(tiles, 20, 1, 2, 5, TileType.Brick);
  fillRect(tiles, 26, 9, 2, 3, TileType.HardBlock);
  fillRect(tiles, 32, 1, 2, 5, TileType.Brick);
  fillRect(tiles, 38, 8, 2, 4, TileType.HardBlock);
  addCoinRow(coins, 21, 16, 7);

  // Double cavern pit + falling platforms
  carvePit(tiles, 44, 10);
  platforms.push(
    { tx: 45, ty: 10, widthTiles: 3, kind: 'fall', rangeTiles: 0, speed: 0 },
    { tx: 50, ty: 9, widthTiles: 3, kind: 'fall', rangeTiles: 0, speed: 0 }
  );
  addCoinArc(coins, 44, 54, 7, 1);

  // Bonus upper tunnel
  fillRect(tiles, 59, 6, 16, 1, TileType.Brick);
  addCoinRow(coins, 60, 14, 5);
  tiles[9][66] = TileType.QuestionStar;
  tiles[9][70] = TileType.QuestionPower;

  // Triple pipe maze
  addPipe(tiles, 79, 9);
  addPipe(tiles, 86, 8);
  addPipe(tiles, 93, 9);
  enemies.push(
    { kind: 'piranha', tx: 79.5, ty: 8.1 },
    { kind: 'piranha', tx: 86.5, ty: 7.1 },
    { kind: 'piranha', tx: 93.5, ty: 8.1 }
  );

  carvePit(tiles, 100, 4);
  platforms.push({ tx: 101, ty: 10, widthTiles: 2, kind: 'vertical', rangeTiles: 2.2, speed: 2.2 });

  addStairs(tiles, 108, 12, 5, 'up');
  addFlagpole(tiles, 118, 12);

  enemies.push(
    { kind: 'goomba', tx: 18, ty: 11 },
    { kind: 'spiny', tx: 30, ty: 11 },
    { kind: 'koopa', tx: 58, ty: 10.8 },
    { kind: 'goomba', tx: 64, ty: 11 },
    { kind: 'spiny', tx: 72, ty: 11 },
    { kind: 'koopa', tx: 83, ty: 10.8 },
    { kind: 'goomba', tx: 90, ty: 11 }
  );

  return {
    index: 5,
    worldLabel: '3-2',
    name: 'Echoing Deep',
    theme: 'underground',
    timeLimit: 360,
    mainZone: {
      id: 'main',
      theme: 'underground',
      cols,
      rows,
      tiles,
      coins,
      enemies,
      platforms,
      warps: [],
      spawnTx: 4,
      spawnTy: 10,
      flagTx: 118,
      castleDoorTx: 122
    }
  };
}

// ---------------- WORLD 4-1: Starlight Skyway (Athletic Sky 2) ----------------
function buildLevel4_1(): LevelDefinition {
  const rows = 14;
  const cols = 128;
  const tiles = createGrid(rows, cols);
  const coins: Array<{ tx: number; ty: number }> = [];
  const enemies: EnemySpawn[] = [];
  const platforms: PlatformSpawn[] = [];

  fillRect(tiles, 0, 12, 12, 2, TileType.Ground);
  tiles[8][7] = TileType.QuestionPower;

  // High-speed cloud chain
  fillRect(tiles, 14, 10, 5, 1, TileType.CloudPlatform);
  fillRect(tiles, 21, 9, 4, 1, TileType.CloudPlatform);
  fillRect(tiles, 27, 8, 5, 1, TileType.CloudPlatform);
  fillRect(tiles, 34, 9, 5, 1, TileType.CloudPlatform);
  addCoinArc(coins, 14, 38, 6, 2);

  // Mid solid outpost
  fillRect(tiles, 41, 10, 12, 4, TileType.Ground);
  tiles[6][45] = TileType.QuestionStar;
  tiles[6][48] = TileType.Question1Up;
  enemies.push({ kind: 'koopa', tx: 44, ty: 8.8 }, { kind: 'spiny', tx: 50, ty: 9 });

  // Vertical + horizontal elevator gauntlet
  platforms.push(
    { tx: 55, ty: 9, widthTiles: 3, kind: 'vertical', rangeTiles: 2.5, speed: 2.3 },
    { tx: 61, ty: 8, widthTiles: 3, kind: 'horizontal', rangeTiles: 2.5, speed: 2.4, phase: 1.0 },
    { tx: 69, ty: 9, widthTiles: 3, kind: 'fall', rangeTiles: 0, speed: 0 }
  );
  addCoinRow(coins, 56, 3, 5);
  addCoinRow(coins, 62, 5, 5);
  addCoinRow(coins, 70, 3, 6);

  // Sky fortress stepping stones
  fillRect(tiles, 75, 10, 8, 4, TileType.Ground);
  enemies.push({ kind: 'goomba', tx: 78, ty: 9 }, { kind: 'koopa', tx: 81, ty: 8.8 });

  fillRect(tiles, 85, 9, 5, 1, TileType.CloudPlatform);
  fillRect(tiles, 92, 8, 5, 1, TileType.CloudPlatform);
  fillRect(tiles, 99, 7, 5, 1, TileType.CloudPlatform);
  addCoinRow(coins, 86, 4, 7);
  addCoinRow(coins, 93, 4, 6);
  addCoinRow(coins, 100, 4, 5);

  fillRect(tiles, 106, 12, 22, 2, TileType.Ground);
  addStairs(tiles, 109, 12, 5, 'up');
  addFlagpole(tiles, 119, 12);

  return {
    index: 6,
    worldLabel: '4-1',
    name: 'Starlight Skyway',
    theme: 'sky',
    timeLimit: 360,
    mainZone: {
      id: 'main',
      theme: 'sky',
      cols,
      rows,
      tiles,
      coins,
      enemies,
      platforms,
      warps: [],
      spawnTx: 3,
      spawnTy: 10,
      flagTx: 119,
      castleDoorTx: 123
    }
  };
}

// ---------------- WORLD 4-2: Obsidian Citadel (Final Castle Boss) ----------------
function buildLevel4_2(): LevelDefinition {
  const rows = 14;
  const cols = 120;
  const tiles = createGrid(rows, cols);
  const coins: Array<{ tx: number; ty: number }> = [];
  const enemies: EnemySpawn[] = [];
  const platforms: PlatformSpawn[] = [];

  fillRect(tiles, 0, 13, cols, 1, TileType.Lava);
  fillRect(tiles, 0, 12, cols, 1, TileType.LavaTop);
  fillRect(tiles, 0, 0, cols, 2, TileType.CastleStone);

  fillRect(tiles, 0, 9, 14, 5, TileType.CastleStone);
  tiles[5][7] = TileType.QuestionPower;
  tiles[5][10] = TileType.Question1Up;

  // Triple moving bridge over lava
  platforms.push(
    { tx: 16, ty: 9, widthTiles: 3, kind: 'vertical', rangeTiles: 2.0, speed: 2.2 },
    { tx: 22, ty: 10, widthTiles: 3, kind: 'horizontal', rangeTiles: 2.3, speed: 2.3, phase: 1.5 }
  );
  addCoinArc(coins, 15, 27, 6, 1);

  // Citadel hall
  fillRect(tiles, 30, 9, 26, 5, TileType.CastleStone);
  fillRect(tiles, 36, 6, 10, 1, TileType.Brick);
  tiles[6][41] = TileType.QuestionPower;
  addCoinRow(coins, 36, 10, 5);
  enemies.push(
    { kind: 'spiny', tx: 34, ty: 8 },
    { kind: 'koopa', tx: 42, ty: 7.8 },
    { kind: 'spiny', tx: 49, ty: 8 }
  );

  // Falling stones across magma lake
  platforms.push(
    { tx: 58, ty: 9, widthTiles: 3, kind: 'fall', rangeTiles: 0, speed: 0 },
    { tx: 64, ty: 8, widthTiles: 3, kind: 'fall', rangeTiles: 0, speed: 0 },
    { tx: 70, ty: 9, widthTiles: 3, kind: 'fall', rangeTiles: 0, speed: 0 }
  );
  addCoinRow(coins, 58, 15, 6);

  // Pre-boss sanctuary with power-up + star
  fillRect(tiles, 76, 9, 14, 5, TileType.CastleStone);
  tiles[5][81] = TileType.QuestionPower;
  tiles[5][84] = TileType.QuestionStar;
  enemies.push({ kind: 'goomba', tx: 86, ty: 8 });

  // Grand Boss Bridge (cols 90..104)
  fillRect(tiles, 90, 9, 15, 1, TileType.CastleBridge);
  // Final throne / axe ledge
  fillRect(tiles, 105, 9, 15, 5, TileType.CastleStone);
  tiles[8][105] = TileType.Axe;
  addCoinArc(coins, 92, 102, 5, 1);

  enemies.push({
    kind: 'boss',
    tx: 98,
    ty: 6,
    patrolMin: 91,
    patrolMax: 103
  });

  return {
    index: 7,
    worldLabel: '4-2',
    name: 'Obsidian Citadel',
    theme: 'castle',
    timeLimit: 360,
    mainZone: {
      id: 'main',
      theme: 'castle',
      cols,
      rows,
      tiles,
      coins,
      enemies,
      platforms,
      warps: [],
      spawnTx: 3,
      spawnTy: 7,
      hasBoss: true,
      bossBridgeStartTx: 90,
      bossBridgeEndTx: 104,
      axeTx: 105,
      axeTy: 8
    }
  };
}

export const ALL_LEVELS: LevelDefinition[] = [
  buildLevel1_1(),
  buildLevel1_2(),
  buildLevel2_1(),
  buildLevel2_2(),
  buildLevel3_1(),
  buildLevel3_2(),
  buildLevel4_1(),
  buildLevel4_2()
];

export function cloneZoneTiles(zone: LevelZone): number[][] {
  return zone.tiles.map((row) => [...row]);
}
