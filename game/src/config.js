// Senja Cup — shared tuning, pitch geometry and team identity.
// One clear job: every number the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Pitch rectangle (the grass), with stands drawn around it.
export const PITCH = { x: 120, y: 150, w: 1040, h: 470 };
export const GOAL_MOUTH = 130; // height of the goal opening, in pixels
export const GOAL_DEPTH = 30;
export const CROSSBAR_Z = 42; // a shot must stay under this to count as a goal

// A full match is 180 real seconds, shown as a 90-minute clock.
export const MATCH_SECONDS = 180;
export const HALF_SECONDS = 90;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Senja FC',
    short: 'SEN',
    kit: '#ff7a1a',
    kitDark: '#c85a00',
    shorts: '#26221f',
    attackDir: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'Samudra FC',
    short: 'SAM',
    kit: '#2f7fe0',
    kitDark: '#1559a8',
    shorts: '#101820',
    attackDir: -1, // attacks the left-hand goal
  },
};

// Squad names — original, invented for this game.
export const SQUADS = {
  home: [
    { name: 'Damar', role: 'GK', num: 1 },
    { name: 'Bara', role: 'DF', num: 2 },
    { name: 'Kala', role: 'DF', num: 3 },
    { name: 'Raka', role: 'MF', num: 8 },
    { name: 'Arun', role: 'FW', num: 9 },
  ],
  away: [
    { name: 'Ombak', role: 'GK', num: 1 },
    { name: 'Nara', role: 'DF', num: 2 },
    { name: 'Tirta', role: 'DF', num: 4 },
    { name: 'Bayu', role: 'MF', num: 7 },
    { name: 'Langit', role: 'FW', num: 10 },
  ],
};

// Formation spots, as fractions of the pitch (0..1 across, 0..1 down),
// measured from the team's own goal line.
export const FORMATION = {
  GK: [0.04, 0.5],
  DF: [0.24, 0.26],
  DF2: [0.24, 0.74],
  MF: [0.48, 0.5],
  FW: [0.72, 0.5],
};

export const TUNING = {
  playerSpeed: 175, // px per second, walking
  sprintMultiplier: 1.45,
  dribbleMultiplier: 0.86,
  staminaDrain: 34, // per second while sprinting
  staminaRegen: 13, // per second while not sprinting
  staminaMinSprint: 12, // below this, sprint is refused
  tiredMultiplier: 0.82, // speed when stamina is under 20
  passSpeed: 520,
  passLead: 0.35, // seconds of receiver motion led by a pass
  throughBallSpeed: 640, // a through ball travels faster than a pass
  throughBallLead: 95, // px ahead of the runner the ball is played into
  shootSpeed: 700,
  shootLoft: 150, // initial vertical speed of a shot
  aimOffset: 46, // px toward a post when the shooter aims up or down
  ballFriction: 0.55, // velocity lost per second on the ground
  ballAirDrag: 0.12,
  gravity: 420, // vertical speed lost per second while airborne
  controlRadius: 20, // how close a player must be to take the ball
  tackleRadius: 17,
  tackleCooldown: 0.6,
  stealChance: 0.09, // per frame while a defender is on the carrier
  goalCelebrateSeconds: 3.0,
  halfTimeSeconds: 3.0,
};

export function goalCenterX(teamKey) {
  return teamKey === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

export function goalCenterY() {
  return PITCH.y + PITCH.h / 2;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
