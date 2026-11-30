// Emberfall boot: title screen, the live loop, pause and restart, and the
// ?shot= scenes that render one real frame for the screenshots.
import { VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON, createWorld, resetWorld, step } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const world = createWorld(seed);
const controls = createInput(canvas);

function toWorldCoords(input) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const cam = { x: 0, y: 0 };
  const maxX = 40 * 32 - VIEW_W;
  const maxY = 30 * 32 - VIEW_H;
  cam.x = Math.max(0, Math.min(maxX, world.player.x - VIEW_W / 2));
  cam.y = Math.max(0, Math.min(maxY, world.player.y - VIEW_H / 2));
  return { x: input.clickX * scaleX + cam.x, y: input.clickY * scaleY + cam.y };
}

if (shotName) {
  // Screenshot mode: stage the scene, draw one frame, stop. The frame is
  // deterministic for a seed, so the same URL always gives the same shot.
  // Hide the page hint so the shot is just the game itself.
  const hint = document.querySelector('.hint');
  if (hint) hint.style.display = 'none';
  const staged = stageShot(shotName, world);
  render(ctx, world, staged.animT);
  document.title = `Emberfall — shot ${shotName}`;
} else {
  let last = performance.now();
  let animT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    animT += dt;
    const input = controls.poll();
    if (world.screen === SCREEN_TITLE) {
      if (input.start) world.screen = SCREEN_PLAY;
    } else if (input.restart || ((world.screen === SCREEN_OVER || world.screen === SCREEN_WON) && input.start)) {
      resetWorld(world);
      world.screen = SCREEN_PLAY;
    } else if (input.pause && world.screen === SCREEN_PLAY) {
      world.paused = !world.paused;
    }
    if (world.screen === SCREEN_PLAY && !world.paused) {
      const click = input.click ? toWorldCoords(input) : null;
      step(world, dt, {
        mx: input.mx,
        my: input.my,
        click: input.click,
        clickX: click ? click.x : 0,
        clickY: click ? click.y : 0,
        build: input.build,
        eat: input.eat,
      });
    }
    controls.consume();
    render(ctx, world, animT);
    requestAnimationFrame(frame);
  }
  render(ctx, world, 0);
  requestAnimationFrame(frame);
}

// A handle for live play-tests and debugging.
window.__emberfall = { world, step, render };
