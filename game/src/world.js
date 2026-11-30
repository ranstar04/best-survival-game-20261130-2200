// Emberfall world: a seeded vale of grass, pond, pines, rocks and berry
// bushes, plus the whole survival simulation — hunger, day and night,
// gathering, building, and the wolves that hunt after dark.
import {
  ATTACK_COOLDOWN,
  ATTACK_DAMAGE,
  ATTACK_RANGE,
  BERRIES_PER_BUSH,
  BERRY_HEAL,
  BERRY_HUNGER,
  BUILD,
  BUSH_REGROW,
  DAY_LENGTH,
  DAY_PART,
  HUNGER_DRAIN,
  HUNGER_DRAIN_NIGHT,
  INTERACT_RANGE,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  ROCK_HITS,
  SCORE,
  STARVE_DAMAGE,
  STONE_PER_ROCK,
  TILE,
  TREE_HITS,
  WIN_DAYS,
  WOOD_PER_TREE,
  WOLF_ATTACK_COOLDOWN,
  WOLF_DAMAGE,
  WOLF_HP,
  WOLF_RADIUS,
  WOLF_SPEED,
  WORLD_H,
  WORLD_W,
} from './config.js';
import { int, makeRng, range } from './random.js';

export const TILE_GRASS = 0;
export const TILE_GRASS2 = 1;
export const TILE_DIRT = 2;
export const TILE_WATER = 3;
export const TILE_FLOWER = 4;

export const RES_TREE = 'tree';
export const RES_ROCK = 'rock';
export const RES_BUSH = 'bush';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WON = 'won';

export const EVENT_OVER = 1;
export const EVENT_WON = 2;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function tileAt(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return TILE_WATER;
  return world.tiles[ty * WORLD_W + tx];
}

function walkable(world, x, y) {
  return tileAt(world, Math.floor(x / TILE), Math.floor(y / TILE)) !== TILE_WATER;
}

function makeTiles(rng) {
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  for (let i = 0; i < tiles.length; i += 1) tiles[i] = rng() < 0.5 ? TILE_GRASS : TILE_GRASS2;
  // A winding dirt path across the vale.
  let py = int(rng, 8, 20);
  for (let x = 0; x < WORLD_W; x += 1) {
    tiles[py * WORLD_W + x] = TILE_DIRT;
    if (rng() < 0.3) py = Math.max(2, Math.min(WORLD_H - 3, py + (rng() < 0.5 ? -1 : 1)));
    if (rng() < 0.4) tiles[Math.max(0, py - 1) * WORLD_W + x] = TILE_DIRT;
  }
  // Flower meadows.
  for (let m = 0; m < 5; m += 1) {
    const cx = int(rng, 3, WORLD_W - 4);
    const cy = int(rng, 3, WORLD_H - 4);
    for (let i = 0; i < 26; i += 1) {
      const x = Math.max(0, Math.min(WORLD_W - 1, cx + int(rng, -3, 3)));
      const y = Math.max(0, Math.min(WORLD_H - 1, cy + int(rng, -2, 2)));
      if (tiles[y * WORLD_W + x] === TILE_GRASS || tiles[y * WORLD_W + x] === TILE_GRASS2) tiles[y * WORLD_W + x] = TILE_FLOWER;
    }
  }
  // One pond, top-right, grown as a blob so its shore looks natural.
  const pond = [];
  let px = int(rng, 29, 34);
  let py2 = int(rng, 3, 7);
  for (let i = 0; i < 46; i += 1) {
    pond.push([px, py2]);
    px += int(rng, -1, 1);
    py2 += int(rng, -1, 1);
    px = Math.max(26, Math.min(WORLD_W - 2, px));
    py2 = Math.max(1, Math.min(10, py2));
  }
  for (const [x, y] of pond) {
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < WORLD_W && ny < WORLD_H && rng() < 0.75) tiles[ny * WORLD_W + nx] = TILE_WATER;
      }
    }
    tiles[y * WORLD_W + x] = TILE_WATER;
  }
  return tiles;
}

function scatter(rng, tiles, count, kinds) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard += 1;
    const x = range(rng, 2 * TILE, (WORLD_W - 2) * TILE);
    const y = range(rng, 2 * TILE, (WORLD_H - 2) * TILE);
    if (!walkable({ tiles }, x, y)) continue;
    if (dist(x, y, WORLD_W * TILE / 2, WORLD_H * TILE / 2) < 3 * TILE) continue;
    let clash = false;
    for (const r of out) if (dist(x, y, r.x, r.y) < TILE * 1.6) { clash = true; break; }
    if (clash) continue;
    const kind = kinds[Math.floor(rng() * kinds.length)];
    const res = { kind, x, y, hp: kind === RES_TREE ? TREE_HITS : kind === RES_ROCK ? ROCK_HITS : 1, maxHp: kind === RES_TREE ? TREE_HITS : kind === RES_ROCK ? ROCK_HITS : 1, regrow: 0, sway: rng() * Math.PI * 2, size: range(rng, 0.9, 1.15) };
    out.push(res);
  }
  return out;
}

export function createWorld(seed = 7) {
  const rng = makeRng(seed);
  const tiles = makeTiles(rng);
  const resources = [
    ...scatter(rng, tiles, 46, [RES_TREE]),
    ...scatter(rng, tiles, 22, [RES_ROCK]),
    ...scatter(rng, tiles, 18, [RES_BUSH]),
  ];
  return {
    seed,
    rng,
    tiles,
    resources,
    structures: [],
    wolves: [],
    toasts: [],
    player: {
      x: (WORLD_W * TILE) / 2,
      y: (WORLD_H * TILE) / 2 + 40,
      hp: 100,
      hunger: 100,
      facing: 1,
      moving: false,
      swing: 0,
      swingX: 0,
      swingY: 0,
      attackCd: 0,
      hurtFlash: 0,
    },
    inv: { wood: 0, stone: 0, berry: 2 },
    time: 6, // start just after dawn
    day: 1,
    score: 0,
    gathered: 0,
    built: 0,
    slain: 0,
    eaten: 0,
    screen: SCREEN_TITLE,
    over: false,
    won: false,
    wolfTimer: 9,
    paused: false,
  };
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

export function isNight(world) {
  return (world.time % DAY_LENGTH) >= DAY_PART;
}

export function dayProgress(world) {
  return (world.time % DAY_LENGTH) / DAY_LENGTH;
}

// 0 at noon, 1 at the dead of night.
export function darkness(world) {
  const p = dayProgress(world);
  const dayEnd = DAY_PART / DAY_LENGTH;
  if (p < dayEnd * 0.55) return 0;
  if (p < dayEnd) return ((p - dayEnd * 0.55) / (dayEnd * 0.45)) * 0.35;
  const nightP = (p - dayEnd) / (1 - dayEnd);
  if (nightP < 0.25) return 0.35 + nightP * 1.4;
  if (nightP < 0.8) return 0.7;
  return 0.7 - ((nightP - 0.8) / 0.2) * 0.7;
}

export function toast(world, text) {
  world.toasts.push({ text, at: world.time });
  if (world.toasts.length > 4) world.toasts.shift();
}

function nearestResource(world, x, y, maxD) {
  let best = null;
  let bestD = maxD;
  for (const r of world.resources) {
    if (r.kind === RES_BUSH && r.regrow > 0) continue;
    const d = dist(x, y, r.x, r.y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

function nearestWolf(world, x, y, maxD) {
  let best = null;
  let bestD = maxD;
  for (const w of world.wolves) {
    const d = dist(x, y, w.x, w.y);
    if (d < bestD) { bestD = d; best = w; }
  }
  return best;
}

function campfireNear(world, x, y, radius) {
  for (const s of world.structures) {
    if (s.kind === 'campfire' && dist(x, y, s.x, s.y) < radius) return s;
  }
  return null;
}

function tryGather(world, tx, ty) {
  const p = world.player;
  const wolf = nearestWolf(world, tx, ty, ATTACK_RANGE);
  if (wolf) {
    wolf.hp -= ATTACK_DAMAGE;
    wolf.kx = (wolf.x - p.x) / (dist(p.x, p.y, wolf.x, wolf.y) || 1) * 160;
    wolf.ky = (wolf.y - p.y) / (dist(p.x, p.y, wolf.x, wolf.y) || 1) * 160;
    p.swing = 0.22;
    p.swingX = wolf.x;
    p.swingY = wolf.y;
    if (wolf.hp <= 0) {
      world.wolves = world.wolves.filter((w) => w !== wolf);
      world.slain += 1;
      world.score += SCORE.wolf;
      toast(world, 'Wolf driven off! +' + SCORE.wolf);
    }
    return;
  }
  const res = nearestResource(world, tx, ty, INTERACT_RANGE);
  if (!res) return;
  res.hp -= 1;
  p.swing = 0.22;
  p.swingX = res.x;
  p.swingY = res.y;
  if (res.hp > 0) return;
  if (res.kind === RES_TREE) {
    world.inv.wood += WOOD_PER_TREE;
    world.gathered += 1;
    world.score += SCORE.gather;
    toast(world, `+${WOOD_PER_TREE} wood`);
  } else if (res.kind === RES_ROCK) {
    world.inv.stone += STONE_PER_ROCK;
    world.gathered += 1;
    world.score += SCORE.gather;
    toast(world, `+${STONE_PER_ROCK} stone`);
  } else {
    world.inv.berry += BERRIES_PER_BUSH;
    world.gathered += 1;
    world.score += SCORE.berry;
    res.regrow = BUSH_REGROW;
    res.hp = 1;
    toast(world, `+${BERRIES_PER_BUSH} emberberries`);
  }
  world.resources = world.resources.filter((r) => r !== res || r.kind === RES_BUSH);
}

export function tryBuild(world, kind) {
  const cost = BUILD[kind];
  const p = world.player;
  if (world.inv.wood < cost.wood || world.inv.stone < cost.stone) {
    toast(world, `Need ${cost.wood} wood, ${cost.stone} stone for ${cost.label}`);
    return false;
  }
  const bx = p.x + p.facing * 44 + (kind === 'trap' ? p.facing * 26 : 0);
  const by = p.y + (kind === 'campfire' ? 30 : kind === 'shelter' ? -42 : 12);
  if (!walkable(world, bx, by)) {
    toast(world, 'No room to build here');
    return false;
  }
  for (const s of world.structures) if (dist(bx, by, s.x, s.y) < 48) { toast(world, 'Too close to another build'); return false; }
  world.inv.wood -= cost.wood;
  world.inv.stone -= cost.stone;
  world.structures.push({ kind, x: bx, y: by, born: world.time });
  world.built += 1;
  world.score += SCORE.build;
  toast(world, `${cost.label} built! +${SCORE.build}`);
  return true;
}

export function tryEat(world) {
  const p = world.player;
  if (world.inv.berry <= 0) { toast(world, 'No emberberries — pick a bush'); return false; }
  if (p.hunger >= 100 && p.hp >= 100) { toast(world, 'Already full and healthy'); return false; }
  world.inv.berry -= 1;
  p.hunger = Math.min(100, p.hunger + BERRY_HUNGER);
  p.hp = Math.min(100, p.hp + BERRY_HEAL);
  world.eaten += 1;
  toast(world, 'Ate an emberberry (+hunger, +health)');
  return true;
}

function spawnWolf(world) {
  const edge = int(world.rng, 0, 3);
  const m = 30;
  let x;
  let y;
  if (edge === 0) { x = range(world.rng, m, WORLD_W * TILE - m); y = m; }
  else if (edge === 1) { x = range(world.rng, m, WORLD_W * TILE - m); y = WORLD_H * TILE - m; }
  else if (edge === 2) { x = m; y = range(world.rng, m, WORLD_H * TILE - m); }
  else { x = WORLD_W * TILE - m; y = range(world.rng, m, WORLD_H * TILE - m); }
  world.wolves.push({ x, y, hp: WOLF_HP, kx: 0, ky: 0, cd: 0, phase: world.rng() * Math.PI * 2 });
}

function stepWolf(world, w, dt) {
  const p = world.player;
  const d = dist(w.x, w.y, p.x, p.y);
  const fire = campfireNear(world, w.x, w.y, BUILD.campfire.repel);
  let tx = p.x;
  let ty = p.y;
  let speed = WOLF_SPEED;
  if (fire) {
    // A wolf will not step into firelight: back away from the campfire.
    const fd = dist(w.x, w.y, fire.x, fire.y) || 1;
    tx = w.x + ((w.x - fire.x) / fd) * 120;
    ty = w.y + ((w.y - fire.y) / fd) * 120;
    speed = WOLF_SPEED * 0.8;
  }
  const dx = tx - w.x;
  const dy = ty - w.y;
  const len = Math.hypot(dx, dy) || 1;
  w.x += (dx / len) * speed * dt + (w.kx || 0) * dt;
  w.y += (dy / len) * speed * dt + (w.ky || 0) * dt;
  w.kx = (w.kx || 0) * 0.86;
  w.ky = (w.ky || 0) * 0.86;
  w.x = Math.max(16, Math.min(WORLD_W * TILE - 16, w.x));
  w.y = Math.max(16, Math.min(WORLD_H * TILE - 16, w.y));
  w.cd = Math.max(0, w.cd - dt);
  if (d < WOLF_RADIUS + PLAYER_RADIUS + 4 && w.cd <= 0 && !fire) {
    p.hp -= WOLF_DAMAGE;
    p.hurtFlash = 0.35;
    w.cd = WOLF_ATTACK_COOLDOWN;
    toast(world, 'A wolf bites you!');
  }
  // Spike traps: a wolf that blunders onto one is hurt and the trap breaks.
  for (const s of world.structures) {
    if (s.kind === 'trap' && dist(w.x, w.y, s.x, s.y) < BUILD.trap.radius) {
      w.hp -= BUILD.trap.damage;
      world.structures = world.structures.filter((t) => t !== s);
      toast(world, 'A spike trap snaps shut!');
      if (w.hp <= 0) {
        world.wolves = world.wolves.filter((v) => v !== w);
        world.slain += 1;
        world.score += SCORE.wolf;
      }
      break;
    }
  }
}

// Advance the simulation by dt seconds. `input` is {mx, my, click, clickX,
// clickY, build, eat} — all optional. Returns an event bitmask.
export function step(world, dt, input = {}) {
  if (world.screen !== SCREEN_PLAY || world.paused) return 0;
  const p = world.player;
  const prevDay = world.day;
  world.time += dt;
  world.day = 1 + Math.floor(world.time / DAY_LENGTH);
  if (world.day > prevDay) {
    world.score += SCORE.day;
    toast(world, `Day ${world.day} — you survived the night! +${SCORE.day}`);
  }

  // Movement, blocked by water and by solid trees and rocks.
  let mx = input.mx || 0;
  let my = input.my || 0;
  const mLen = Math.hypot(mx, my);
  if (mLen > 1) { mx /= mLen; my /= mLen; }
  p.moving = mLen > 0.1;
  if (p.moving) p.facing = mx < -0.1 ? -1 : mx > 0.1 ? 1 : p.facing;
  const nx = p.x + mx * PLAYER_SPEED * dt;
  const ny = p.y + my * PLAYER_SPEED * dt;
  if (walkable(world, nx, p.y) && !solidAt(world, nx, p.y)) p.x = nx;
  if (walkable(world, p.x, ny) && !solidAt(world, p.x, ny)) p.y = ny;
  p.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_W * TILE - PLAYER_RADIUS, p.x));
  p.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_H * TILE - PLAYER_RADIUS, p.y));

  p.attackCd = Math.max(0, p.attackCd - dt);
  p.swing = Math.max(0, p.swing - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  if (input.click && p.attackCd <= 0) {
    p.attackCd = ATTACK_COOLDOWN;
    tryGather(world, input.clickX, input.clickY);
  }
  if (input.build) tryBuild(world, input.build);
  if (input.eat) tryEat(world);

  // Hunger, starvation, and the comfort of a warm shelter.
  const night = isNight(world);
  const nearFire = campfireNear(world, p.x, p.y, BUILD.campfire.light);
  p.hunger = Math.max(0, p.hunger - (night ? HUNGER_DRAIN_NIGHT : HUNGER_DRAIN) * (nearFire ? 0.55 : 1) * dt);
  if (p.hunger <= 0) p.hp -= STARVE_DAMAGE * dt;
  let shelterHeal = 0;
  for (const s of world.structures) {
    if (s.kind === 'shelter' && dist(p.x, p.y, s.x, s.y) < BUILD.shelter.radius) shelterHeal = BUILD.shelter.heal;
  }
  if (shelterHeal > 0) p.hp = Math.min(100, p.hp + shelterHeal * dt);
  if (nearFire && p.hp < 100) p.hp = Math.min(100, p.hp + 0.4 * dt);

  // Berry bushes fruit again after a while.
  for (const r of world.resources) if (r.kind === RES_BUSH && r.regrow > 0) r.regrow = Math.max(0, r.regrow - dt);

  // Wolves: at night they come, by day the vale is quiet again.
  if (night) {
    world.wolfTimer -= dt;
    const want = Math.min(1 + world.day, 5);
    if (world.wolfTimer <= 0 && world.wolves.length < want) {
      spawnWolf(world);
      world.wolfTimer = 11;
    }
  } else if (world.wolves.length > 0 && world.time % DAY_LENGTH > 6) {
    world.wolves = [];
  }
  for (const w of [...world.wolves]) stepWolf(world, w, dt);

  if (p.hp <= 0) {
    p.hp = 0;
    world.screen = SCREEN_OVER;
    world.over = true;
    return EVENT_OVER;
  }
  if (world.time >= WIN_DAYS * DAY_LENGTH) {
    world.screen = SCREEN_WON;
    world.won = true;
    world.score += 500;
    return EVENT_WON;
  }
  return 0;
}

function solidAt(world, x, y) {
  for (const r of world.resources) {
    if (r.kind === RES_BUSH) continue;
    if (dist(x, y, r.x, r.y) < TILE * 0.55) return true;
  }
  for (const s of world.structures) {
    if (s.kind === 'trap') continue;
    if (dist(x, y, s.x, s.y) < 24) return true;
  }
  return false;
}
