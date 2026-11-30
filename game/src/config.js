// Emberfall — tuning constants for the survival game.
// A full day lasts DAY_LENGTH seconds: a long bright day, then a short
// dangerous night. Survive WIN_DAYS days and the run is won.
export const TILE = 32;
export const WORLD_W = 40;
export const WORLD_H = 30;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const DAY_LENGTH = 150;
export const DAY_PART = 95; // seconds of daylight inside each day
export const WIN_DAYS = 3;

export const PLAYER_SPEED = 165; // px per second
export const PLAYER_RADIUS = 13;
export const INTERACT_RANGE = 70;
export const ATTACK_RANGE = 78;
export const ATTACK_DAMAGE = 26;
export const ATTACK_COOLDOWN = 0.45;

export const WOLF_SPEED = 112;
export const WOLF_RADIUS = 14;
export const WOLF_DAMAGE = 7;
export const WOLF_ATTACK_COOLDOWN = 1.1;
export const WOLF_HP = 52;

export const HUNGER_DRAIN = 0.5; // per second while awake
export const HUNGER_DRAIN_NIGHT = 0.62;
export const STARVE_DAMAGE = 2.2; // hp per second while hunger is empty
export const BERRY_HUNGER = 30;
export const BERRY_HEAL = 4;

export const TREE_HITS = 3;
export const ROCK_HITS = 3;
export const WOOD_PER_TREE = 2;
export const STONE_PER_ROCK = 2;
export const BERRIES_PER_BUSH = 2;
export const BUSH_REGROW = 45; // seconds until a picked bush fruits again

// What each structure costs, and what it does.
export const BUILD = {
  campfire: { wood: 3, stone: 2, light: 190, repel: 150, label: 'Campfire', hint: 'light + wolves keep away' },
  shelter: { wood: 5, stone: 0, heal: 2.5, radius: 110, label: 'Lean-to', hint: 'rest here to heal' },
  trap: { wood: 2, stone: 1, damage: 34, radius: 26, label: 'Spike trap', hint: 'hurts wolves that step on it' },
};
export const BUILD_KEYS = ['campfire', 'shelter', 'trap'];

export const SCORE = { day: 1000, gather: 10, build: 60, wolf: 120, berry: 5 };
