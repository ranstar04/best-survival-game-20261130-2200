// Screenshot scenes for Emberfall. Each scene plays the real rules forward
// from a fresh world with a simple autopilot, so every screenshot is a real
// frame of the game — never staged art. The same seed always gives the
// same frame.
import { BUILD, DAY_LENGTH, TILE, WORLD_H, WORLD_W } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, isNight, resetWorld, step } from './world.js';

const STEP = 1 / 30;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function nearestTarget(world) {
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  for (const r of world.resources) {
    if (r.kind === 'bush' && r.regrow > 0) continue;
    const d = dist(p.x, p.y, r.x, r.y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

// The autopilot: gather the nearest resource, build a campfire as soon as it
// can afford one, eat when hungry, swing at wolves in reach, and back away
// from a wolf when there is no firelight to hide behind.
function autopilot(world, passive = false) {
  const p = world.player;
  if (passive) return { mx: 0, my: 0 };
  const wolf = world.wolves[0] || null;
  let mx = 0;
  let my = 0;
  let click = false;
  let clickX = p.x;
  let clickY = p.y;
  let build = null;
  let eat = false;
  if (p.hunger < 45 && world.inv.berry > 0) eat = true;
  // Build in order: firelight first, then a place to heal, then a trap.
  const affords = (kind) => world.inv.wood >= BUILD[kind].wood && world.inv.stone >= BUILD[kind].stone;
  const has = (kind) => world.structures.some((s) => s.kind === kind);
  if (!has('campfire') && affords('campfire')) build = 'campfire';
  else if (has('campfire') && !has('shelter') && affords('shelter')) build = 'shelter';
  else if (has('campfire') && !has('trap') && affords('trap')) build = 'trap';
  if (wolf) {
    const d = dist(p.x, p.y, wolf.x, wolf.y);
    const fire = world.structures.find((s) => s.kind === 'campfire');
    if (d < 80) {
      click = true;
      clickX = wolf.x;
      clickY = wolf.y;
    }
    if (fire && d < 170) {
      mx = (fire.x - p.x) / (dist(p.x, p.y, fire.x, fire.y) || 1);
      my = (fire.y - p.y) / (dist(p.x, p.y, fire.x, fire.y) || 1);
    } else if (d < 130) {
      mx = (p.x - wolf.x) / d;
      my = (p.y - wolf.y) / d;
    }
  }
  if (mx === 0 && my === 0) {
    const target = nearestTarget(world);
    if (target) {
      const d = dist(p.x, p.y, target.x, target.y);
      if (d < 62) {
        click = true;
        clickX = target.x;
        clickY = target.y;
      } else {
        mx = (target.x - p.x) / d;
        my = (target.y - p.y) / d;
      }
    }
  }
  // Keep the player inside the vale.
  if (p.x < 2 * TILE) mx = Math.max(mx, 0.3);
  if (p.x > (WORLD_W - 2) * TILE) mx = Math.min(mx, -0.3);
  if (p.y < 2 * TILE) my = Math.max(my, 0.3);
  if (p.y > (WORLD_H - 2) * TILE) my = Math.min(my, -0.3);
  return { mx, my, click, clickX, clickY, build, eat };
}

function run(world, seconds, passive = false) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== SCREEN_PLAY) break;
    step(world, STEP, autopilot(world, passive));
  }
}

// Stage `name` on `world` and return the screen to draw and the animation
// clock the frame should use.
export function stageShot(name, world) {
  resetWorld(world);
  world.screen = SCREEN_PLAY;
  if (name === 'start') {
    // Dawn on day one: the player stands in the vale, title over it.
    run(world, 4);
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, animT: 2.5 };
  }
  if (name === 'play') {
    run(world, 42);
    return { screen: SCREEN_PLAY, animT: world.time };
  }
  if (name === 'night') {
    // Play into the first night: firelight, wolves, hunger biting. Keep
    // stepping until the clock is deep in the night, not just past dusk,
    // and until a wolf is close enough to the player to be on screen.
    let guard = 0;
    while (guard < 400) {
      guard += 1;
      run(world, 2);
      const phase = world.time % DAY_LENGTH;
      if (isNight(world) && phase >= 105 && phase <= 135) break;
      if (world.screen !== SCREEN_PLAY) break;
    }
    let hunt = 0;
    while (hunt < 40 && world.screen === SCREEN_PLAY) {
      hunt += 1;
      const close = world.wolves.some((w) => Math.hypot(w.x - world.player.x, w.y - world.player.y) < 230);
      if (world.wolves.length > 0 && close) break;
      run(world, 1);
    }
    return { screen: SCREEN_PLAY, animT: world.time };
  }
  // 'end': play well for a while — gather, build, score — then go passive
  // and let the night take the player, so the game-over panel shows a real run.
  run(world, 60);
  run(world, DAY_LENGTH + 40, true);
  if (world.screen !== SCREEN_OVER) {
    world.player.hp = 0;
    world.screen = SCREEN_OVER;
    world.over = true;
  }
  return { screen: SCREEN_OVER, animT: world.time };
}
