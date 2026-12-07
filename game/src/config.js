// Senja Cup r3 — tuning, pitch geometry, teams and difficulty tiers.
// One job: every number the rest of the game reads, in one place.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Pitch rectangle on the canvas. Goals sit on the left and right edges.
export const PITCH = {
  x: 60,
  y: 100,
  w: 1160,
  h: 540,
  goalDepth: 26,
  goalHalf: 78,
  boxW: 150,
  boxH: 300,
  arcR: 90,
  centerR: 72,
};

export const GOAL_LEFT = { x: PITCH.x, cy: PITCH.y + PITCH.h / 2 };
export const GOAL_RIGHT = { x: PITCH.x + PITCH.w, cy: PITCH.y + PITCH.h / 2 };

// A full match lasts 150 real seconds and reads as 90 game minutes.
export const MATCH_SECONDS = 150;
export const HALF_SECONDS = MATCH_SECONDS / 2;
export const GAME_MINUTES = 90;

export const TEAMS = {
  home: {
    name: 'Senja FC',
    short: 'SEN',
    shirt: '#f59e0b',
    shirtDark: '#b45309',
    shorts: '#1e293b',
    socks: '#f59e0b',
    keeperShirt: '#22c55e',
  },
  away: {
    name: 'Samudra FC',
    short: 'SAM',
    shirt: '#0ea5e9',
    shirtDark: '#0369a1',
    shorts: '#f8fafc',
    socks: '#0ea5e9',
    keeperShirt: '#eab308',
  },
};

// Difficulty tiers. The keeper's reaction delay and the away press are the
// levers: a slower keeper and a gentler press on Santai, a sharp keeper and
// a hunting press on Legenda. Everything else stays the same game.
export const DIFFICULTY = {
  santai: {
    label: 'Santai',
    keeperReaction: 0.42,
    keeperReach: 0.86,
    keeperSpill: 0.34,
    pressSpeed: 0.82,
    awayShotRange: 210,
    awayPassError: 26,
  },
  derby: {
    label: 'Derby',
    keeperReaction: 0.26,
    keeperReach: 1.0,
    keeperSpill: 0.22,
    pressSpeed: 1.0,
    awayShotRange: 250,
    awayPassError: 16,
  },
  legenda: {
    label: 'Legenda',
    keeperReaction: 0.14,
    keeperReach: 1.12,
    keeperSpill: 0.12,
    pressSpeed: 1.16,
    awayShotRange: 290,
    awayPassError: 9,
  },
};
export const DIFFICULTY_ORDER = ['santai', 'derby', 'legenda'];

export const TUNING = {
  playerRadius: 13,
  ballRadius: 7,
  walkSpeed: 205,
  sprintSpeed: 300,
  sprintDrain: 26,
  staminaRegen: 13,
  tiredPassError: 34,
  freshPassError: 7,
  passSpeed: 620,
  throughSpeed: 700,
  shotSpeed: 760,
  shotLoft: 150,
  maxPower: 1.35,
  powerCharge: 1.6,
  ballFriction: 0.985,
  ballStop: 12,
  tackleRadius: 30,
  tackleCooldown: 0.9,
  interceptRadius: 20,
  controlSwitchDelay: 0.35,
  keeperBoxMargin: 26,
  goalCelebrate: 3.2,
  kickoffCountdown: 3.0,
  halftimePause: 4.0,
};

// Starting spots, 5-a-side: keeper, two defenders, one midfielder, one
// forward. Home attacks the right-hand goal, away attacks the left.
export function formationSpots(team) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  const dir = team === 'home' ? 1 : -1;
  const gx = team === 'home' ? PITCH.x + 42 : PITCH.x + PITCH.w - 42;
  return [
    { role: 'GK', x: gx, y: cy },
    { role: 'DF', x: cx - 300 * dir, y: cy - 150 },
    { role: 'DF', x: cx - 300 * dir, y: cy + 150 },
    { role: 'MF', x: cx - 130 * dir, y: cy },
    { role: 'FW', x: cx + 60 * dir, y: cy - 40 },
  ];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}
