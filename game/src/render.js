// Emberfall rendering: the whole vale and HUD are drawn on one canvas, so a
// screenshot is exactly what a player sees — no DOM chrome in the frame.
import {
  BUILD,
  DAY_LENGTH,
  DAY_PART,
  TILE,
  VIEW_H,
  VIEW_W,
  WORLD_H,
  WORLD_W,
} from './config.js';
import { RES_BUSH, RES_ROCK, RES_TREE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON, darkness, isNight } from './world.js';

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function camera(world) {
  const p = world.player;
  const maxX = WORLD_W * TILE - VIEW_W;
  const maxY = WORLD_H * TILE - VIEW_H;
  return {
    x: Math.max(0, Math.min(maxX, p.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(maxY, p.y - VIEW_H / 2)),
  };
}

function drawTiles(ctx, world, cam, animT) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(WORLD_W - 1, Math.ceil((cam.x + VIEW_W) / TILE));
  const y1 = Math.min(WORLD_H - 1, Math.ceil((cam.y + VIEW_H) / TILE));
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      const t = world.tiles[ty * WORLD_W + tx];
      const px = tx * TILE - cam.x;
      const py = ty * TILE - cam.y;
      const h = hash2(tx, ty);
      if (t === 3) {
        ctx.fillStyle = h < 0.5 ? '#2f6f8f' : '#357a9e';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const wob = Math.sin(animT * 1.4 + tx * 1.7 + ty) * 4;
        ctx.moveTo(px + 5, py + 12 + wob);
        ctx.lineTo(px + TILE - 6, py + 12 + wob);
        ctx.moveTo(px + 6, py + 24 - wob);
        ctx.lineTo(px + TILE - 7, py + 24 - wob);
        ctx.stroke();
      } else {
        ctx.fillStyle = t === 0 ? '#5d8a4a' : t === 1 ? '#557f45' : t === 2 ? '#8a6f4d' : '#6b9a52';
        ctx.fillRect(px, py, TILE, TILE);
        if (t === 4) {
          ctx.fillStyle = '#e86a7a';
          ctx.beginPath();
          ctx.arc(px + 8 + h * 14, py + 9 + h * 12, 2.5, 0, Math.PI * 2);
          ctx.arc(px + 20 - h * 8, py + 20, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f2d16b';
          ctx.fillRect(px + 7 + h * 14, py + 8 + h * 12, 2, 2);
        } else if (t === 2) {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(px + (h * 20), py + 18, 8, 3);
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.07)';
          ctx.beginPath();
          ctx.arc(px + 6 + h * 18, py + 8 + h * 14, 2, 0, Math.PI * 2);
          ctx.arc(px + 22 - h * 12, py + 24, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function drawTree(ctx, r, cam, animT) {
  const x = r.x - cam.x;
  const y = r.y - cam.y;
  const s = r.size;
  const sway = Math.sin(animT * 0.9 + r.sway) * 2;
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 3 * s, y - 2, 6 * s, 12);
  ctx.fillStyle = '#2f6b34';
  ctx.beginPath();
  ctx.moveTo(x + sway - 16 * s, y);
  ctx.lineTo(x + sway, y - 26 * s);
  ctx.lineTo(x + sway + 16 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a7d3f';
  ctx.beginPath();
  ctx.moveTo(x + sway - 12 * s, y - 14 * s);
  ctx.lineTo(x + sway, y - 36 * s);
  ctx.lineTo(x + sway + 12 * s, y - 14 * s);
  ctx.closePath();
  ctx.fill();
  if (r.hp < r.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 12, y - 44 * s, 24, 4);
    ctx.fillStyle = '#f2b13c';
    ctx.fillRect(x - 12, y - 44 * s, 24 * (r.hp / r.maxHp), 4);
  }
}

function drawRock(ctx, r, cam) {
  const x = r.x - cam.x;
  const y = r.y - cam.y;
  const s = r.size;
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, y + 6);
  ctx.lineTo(x - 8 * s, y - 12 * s);
  ctx.lineTo(x + 6 * s, y - 14 * s);
  ctx.lineTo(x + 14 * s, y + 4);
  ctx.lineTo(x + 8 * s, y + 9);
  ctx.lineTo(x - 8 * s, y + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 12 * s);
  ctx.lineTo(x + 6 * s, y - 14 * s);
  ctx.lineTo(x + 2 * s, y - 4);
  ctx.lineTo(x - 6 * s, y - 3);
  ctx.closePath();
  ctx.fill();
  if (r.hp < r.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 12, y - 20 * s, 24, 4);
    ctx.fillStyle = '#f2b13c';
    ctx.fillRect(x - 12, y - 20 * s, 24 * (r.hp / r.maxHp), 4);
  }
}

function drawBush(ctx, r, cam, animT) {
  const x = r.x - cam.x;
  const y = r.y - cam.y;
  const s = r.size;
  ctx.fillStyle = '#3f7a37';
  ctx.beginPath();
  ctx.arc(x - 7 * s, y, 9 * s, 0, Math.PI * 2);
  ctx.arc(x + 7 * s, y, 9 * s, 0, Math.PI * 2);
  ctx.arc(x, y - 6 * s, 10 * s, 0, Math.PI * 2);
  ctx.fill();
  if (r.regrow <= 0) {
    const bob = Math.sin(animT * 2 + r.sway) * 1;
    ctx.fillStyle = '#e84a4a';
    for (const [dx, dy] of [[-8, -4], [6, -8], [0, 2], [9, 1], [-2, -9]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s + bob, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStructure(ctx, s, cam, animT) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  if (s.kind === 'campfire') {
    ctx.fillStyle = '#7d7d84';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 4);
    ctx.lineTo(x + 9, y - 3);
    ctx.moveTo(x - 9, y - 3);
    ctx.lineTo(x + 9, y + 4);
    ctx.stroke();
    const fl = 1 + Math.sin(animT * 9 + s.born) * 0.18 + Math.sin(animT * 23) * 0.08;
    ctx.fillStyle = '#e86a1f';
    ctx.beginPath();
    ctx.moveTo(x - 8 * fl, y + 2);
    ctx.quadraticCurveTo(x - 4 * fl, y - 18 * fl, x, y - 24 * fl);
    ctx.quadraticCurveTo(x + 4 * fl, y - 18 * fl, x + 8 * fl, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2d16b';
    ctx.beginPath();
    ctx.moveTo(x - 4 * fl, y + 2);
    ctx.quadraticCurveTo(x - 2 * fl, y - 10 * fl, x, y - 14 * fl);
    ctx.quadraticCurveTo(x + 2 * fl, y - 10 * fl, x + 4 * fl, y + 2);
    ctx.closePath();
    ctx.fill();
  } else if (s.kind === 'shelter') {
    ctx.fillStyle = '#8a6f4d';
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 12);
    ctx.lineTo(x, y - 26);
    ctx.lineTo(x + 26, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8875f';
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 12);
    ctx.lineTo(x, y - 16);
    ctx.lineTo(x + 18, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 12);
    ctx.lineTo(x, y - 6);
    ctx.lineTo(x + 8, y + 12);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#c9c9cf';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 10 - 4, y + 8);
      ctx.lineTo(x + i * 10, y - 12);
      ctx.lineTo(x + i * 10 + 4, y + 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#8a6f4d';
    ctx.fillRect(x - 16, y + 6, 32, 4);
  }
}

function drawWolf(ctx, w, cam, animT) {
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  const bob = Math.sin(animT * 10 + w.phase) * 1.5;
  ctx.fillStyle = '#3a3a42';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 14, y - 4 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 9, y - 10 + bob);
  ctx.lineTo(x + 12, y - 18 + bob);
  ctx.lineTo(x + 15, y - 10 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 16, y - 16 + bob);
  ctx.lineTo(x + 20, y - 20 + bob);
  ctx.lineTo(x + 21, y - 11 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e84a4a';
  ctx.beginPath();
  ctx.arc(x + 16, y - 5 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a3a42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 4 + bob);
  ctx.lineTo(x - 18, y + 10);
  ctx.moveTo(x - 4, y + 8 + bob);
  ctx.lineTo(x - 8, y + 14);
  ctx.stroke();
  if (w.hp < 52) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 14, y - 26, 28, 4);
    ctx.fillStyle = '#e84a4a';
    ctx.fillRect(x - 14, y - 26, 28 * Math.max(0, w.hp / 52), 4);
  }
}

function drawPlayer(ctx, world, cam, animT) {
  const p = world.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(animT * 11) * 2 : Math.sin(animT * 2) * 0.8;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = p.hurtFlash > 0 ? '#c94a4a' : '#7a4a2f';
  ctx.beginPath();
  ctx.moveTo(x - 11, y + 11);
  ctx.lineTo(x - 7, y - 8 + bob * 0.4);
  ctx.lineTo(x + 7, y - 8 + bob * 0.4);
  ctx.lineTo(x + 11, y + 11);
  ctx.closePath();
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#5d3a24';
  ctx.beginPath();
  ctx.arc(x, y - 10 + bob * 0.4, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x + p.facing * 2, y - 10 + bob * 0.4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(x + p.facing * 4, y - 11 + bob * 0.4, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // Axe swing arc.
  if (p.swing > 0) {
    const t = 1 - p.swing / 0.22;
    const sx = p.swingX - cam.x;
    const sy = p.swingY - cam.y;
    ctx.strokeStyle = 'rgba(240,220,160,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, -Math.PI * 0.9 + t * 1.8, -Math.PI * 0.9 + t * 1.8 + 0.9);
    ctx.stroke();
  }
}

function drawNight(ctx, world, cam, animT) {
  const dark = darkness(world);
  if (dark <= 0.01) return;
  ctx.fillStyle = `rgba(8, 12, 38, ${dark.toFixed(3)})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars prick through the dark.
  if (dark > 0.3) {
    ctx.fillStyle = `rgba(255,255,255,${((dark - 0.3) * 0.9).toFixed(3)})`;
    for (let i = 0; i < 70; i += 1) {
      const sx = hash2(i, 3) * VIEW_W;
      const sy = hash2(i, 7) * VIEW_H * 0.7;
      const tw = 0.5 + 0.5 * Math.sin(animT * 2 + i);
      ctx.fillRect(sx, sy, tw > 0.6 ? 2 : 1, tw > 0.6 ? 2 : 1);
    }
  }
  // Warm light pools: campfires, the player, and the moon's cold wash.
  ctx.globalCompositeOperation = 'lighter';
  for (const s of world.structures) {
    if (s.kind !== 'campfire') continue;
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    const g = ctx.createRadialGradient(x, y, 8, x, y, BUILD.campfire.light);
    g.addColorStop(0, 'rgba(255,170,60,0.34)');
    g.addColorStop(0.6, 'rgba(255,140,40,0.12)');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - BUILD.campfire.light, y - BUILD.campfire.light, BUILD.campfire.light * 2, BUILD.campfire.light * 2);
  }
  const p = world.player;
  const px = p.x - cam.x;
  const py = p.y - cam.y;
  const pg = ctx.createRadialGradient(px, py, 6, px, py, 110);
  pg.addColorStop(0, 'rgba(255,220,150,0.20)');
  pg.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = pg;
  ctx.fillRect(px - 110, py - 110, 220, 220);
  ctx.globalCompositeOperation = 'source-over';
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
  }
}

function drawHud(ctx, world) {
  const p = world.player;
  const night = isNight(world);
  // Top strip.
  ctx.fillStyle = 'rgba(10,14,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = '#f2d16b';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERFALL', 16, 28);
  ctx.fillStyle = '#fff';
  ctx.font = '15px system-ui, sans-serif';
  const dayLabel = `Day ${world.day} of 3 — ${night ? 'Night' : 'Day'}`;
  ctx.fillText(dayLabel, 170, 28);
  // Day dial: a sun/moon arc across the top.
  const prog = (world.time % DAY_LENGTH) / DAY_LENGTH;
  const dialX = 400 + prog * 260;
  const dialY = 40 - Math.sin(prog * Math.PI) * 16;
  ctx.fillStyle = night ? '#e8e8f2' : '#f2c14e';
  ctx.beginPath();
  ctx.arc(dialX, dialY, night ? 8 : 11, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(10,14,10,0.72)';
    ctx.beginPath();
    ctx.arc(dialX + 4, dialY - 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Click gather / fight · E eat · 1/2/3 build · P pause', VIEW_W - 16, 28);
  ctx.textAlign = 'left';

  // Health + hunger.
  bar(ctx, 16, 66, 220, 18, p.hp / 100, '#c94a4a', '♥ Health', `${Math.ceil(p.hp)}`);
  bar(ctx, 16, 90, 220, 18, p.hunger / 100, '#d98a2b', 'Hunger', `${Math.ceil(p.hunger)}`);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${world.score}`, 16, 128);

  // Inventory chips, bottom-left.
  const inv = [
    ['Wood', world.inv.wood],
    ['Stone', world.inv.stone],
    ['Berry', world.inv.berry],
  ];
  let ix = 16;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const [label, n] of inv) {
    const w = 34 + ctx.measureText(label).width + 30;
    ctx.fillStyle = 'rgba(10,14,10,0.72)';
    ctx.fillRect(ix, VIEW_H - 44, w, 30);
    ctx.fillStyle = '#fff';
    ctx.fillText(`${label}  ${n}`, ix + 10, VIEW_H - 28);
    ix += w + 8;
  }

  // Build menu, bottom-right.
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const builds = [
    ['1', 'campfire'],
    ['2', 'shelter'],
    ['3', 'trap'],
  ];
  let bx = VIEW_W - 16;
  for (let i = builds.length - 1; i >= 0; i -= 1) {
    const [key, kind] = builds[i];
    const c = BUILD[kind];
    const afford = world.inv.wood >= c.wood && world.inv.stone >= c.stone;
    const label = `[${key}] ${c.label} · ${c.wood} wood ${c.stone} stone`;
    const w = ctx.measureText(label).width + 20;
    bx -= w;
    ctx.fillStyle = afford ? 'rgba(20,40,22,0.85)' : 'rgba(10,14,10,0.6)';
    ctx.fillRect(bx, VIEW_H - 44, w, 30);
    ctx.strokeStyle = afford ? '#7ab86b' : 'rgba(255,255,255,0.25)';
    ctx.strokeRect(bx + 0.5, VIEW_H - 43.5, w - 1, 29);
    ctx.fillStyle = afford ? '#dff2d8' : 'rgba(255,255,255,0.55)';
    ctx.fillText(label, bx + 10, VIEW_H - 28);
    bx -= 8;
  }

  // Toasts, above the inventory.
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const fresh = world.toasts.filter((t) => world.time - t.at < 4);
  fresh.forEach((t, i) => {
    ctx.fillStyle = 'rgba(10,14,10,0.72)';
    const w = ctx.measureText(t.text).width + 20;
    ctx.fillRect(16, VIEW_H - 88 - i * 30, w, 24);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(t.text, 26, VIEW_H - 75 - i * 30);
  });

  // Wolf warning.
  if (world.wolves.length > 0) {
    ctx.fillStyle = '#ff5a4a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚠ ${world.wolves.length} ${world.wolves.length === 1 ? 'wolf' : 'wolves'} hunting — stay near firelight!`, VIEW_W / 2, 78);
    ctx.textAlign = 'left';
  }
  // Vignette.
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(8,10,8,0.82)';
  const w = 560;
  const h = 130 + lines.length * 30;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = accent;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, y + 58);
  ctx.fillStyle = '#fff';
  ctx.font = '16px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 104 + i * 30));
  ctx.textAlign = 'left';
}

export function render(ctx, world, animT) {
  const cam = camera(world);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (world.screen === SCREEN_TITLE) {
    // The vale at dawn behind the title.
    drawTiles(ctx, world, cam, animT);
    for (const r of world.resources) {
      if (r.kind === RES_TREE) drawTree(ctx, r, cam, animT);
      else if (r.kind === RES_ROCK) drawRock(ctx, r, cam);
      else drawBush(ctx, r, cam, animT);
    }
    drawPlayer(ctx, world, cam, animT);
    ctx.fillStyle = 'rgba(8,12,8,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#f2d16b';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBERFALL', VIEW_W / 2, 210);
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Survive the Long Night', VIEW_W / 2, 252);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Gather wood, stone and emberberries by day. Build a campfire,', VIEW_W / 2, 320);
    ctx.fillText('raise a lean-to, set spike traps — and do not let the wolves find you after dark.', VIEW_W / 2, 344);
    ctx.fillStyle = '#fff';
    ctx.fillText('WASD / arrows to move · Click to gather and fight · E to eat · 1 / 2 / 3 to build', VIEW_W / 2, 400);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#f2d16b';
    const blink = 0.6 + 0.4 * Math.sin(animT * 3);
    ctx.globalAlpha = blink;
    ctx.fillText('Click anywhere to begin — survive 3 days', VIEW_W / 2, 470);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    return;
  }
  drawTiles(ctx, world, cam, animT);
  const drawables = [];
  for (const r of world.resources) drawables.push({ y: r.y, fn: () => (r.kind === RES_TREE ? drawTree(ctx, r, cam, animT) : r.kind === RES_ROCK ? drawRock(ctx, r, cam) : drawBush(ctx, r, cam, animT)) });
  for (const s of world.structures) drawables.push({ y: s.y, fn: () => drawStructure(ctx, s, cam, animT) });
  for (const w of world.wolves) drawables.push({ y: w.y, fn: () => drawWolf(ctx, w, cam, animT) });
  drawables.push({ y: world.player.y, fn: () => drawPlayer(ctx, world, cam, animT) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawNight(ctx, world, cam, animT);
  drawHud(ctx, world);
  if (world.screen === SCREEN_OVER) {
    panel(ctx, 'THE NIGHT TOOK YOU', [
      `You survived ${world.day - 1} ${world.day - 1 === 1 ? 'day' : 'days'} · gathered ${world.gathered} times · built ${world.built} structures · drove off ${world.slain} wolves`,
      `Final score: ${world.score}`,
      'Press R or click to try again',
    ], '#c94a4a');
  } else if (world.screen === SCREEN_WON) {
    panel(ctx, 'YOU SURVIVED THE EMBERFALL', [
      `Three dawns, three nights — the vale is yours.`,
      `Gathered ${world.gathered} times · built ${world.built} structures · drove off ${world.slain} wolves`,
      `Final score: ${world.score} — press R or click to play again`,
    ], '#f2d16b');
  } else if (world.paused) {
    panel(ctx, 'PAUSED', ['Press P to keep surviving'], '#7ab86b');
  }
}
