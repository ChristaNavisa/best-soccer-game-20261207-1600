// Senja Cup — tuning, pitch geometry and the two teams.
// One job: every number the rest of the game agrees on lives here.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside the stands with room for both goal nets to show
// fully: the nets hang OUTSIDE the goal lines, inside the side stands.
export const PITCH = {
  x: 112,
  y: 118,
  width: 1056,
  height: 484,
  goalMouth: 150,
  goalDepth: 26,
  boxWidth: 168,
  boxHeight: 272,
  sixYardWidth: 76,
  sixYardHeight: 168,
  spotDistance: 118,
};

export const TEAMS = {
  sen: {
    id: 'sen',
    code: 'SEN',
    name: 'Senja FC',
    short: 'Senja',
    kit: '#ff8c1a',
    kitDark: '#c85e00',
    trim: '#ffd9a0',
    attacks: 1, // kicks toward the right-hand goal
  },
  sam: {
    id: 'sam',
    code: 'SAM',
    name: 'Samudra FC',
    short: 'Samudra',
    kit: '#2f7fe0',
    kitDark: '#17509e',
    trim: '#bcd8ff',
    attacks: -1, // kicks toward the left-hand goal
  },
};

// Formation spots as fractions of the pitch (0..1 across, 0..1 down).
// 5-a-side: keeper, two defenders, one midfielder, one striker.
export const FORMATION = {
  sen: [
    { num: 1, name: 'Gilang', role: 'keeper', fx: 0.045, fy: 0.5 },
    { num: 2, name: 'Bima', role: 'defender', fx: 0.24, fy: 0.22 },
    { num: 3, name: 'Dedi', role: 'defender', fx: 0.24, fy: 0.78 },
    { num: 8, name: 'Raka', role: 'midfield', fx: 0.46, fy: 0.5 },
    { num: 9, name: 'Arun', role: 'striker', fx: 0.62, fy: 0.5 },
  ],
  sam: [
    { num: 1, name: 'Eko', role: 'keeper', fx: 0.955, fy: 0.5 },
    { num: 2, name: 'Rizky', role: 'defender', fx: 0.76, fy: 0.22 },
    { num: 4, name: 'Andi', role: 'defender', fx: 0.76, fy: 0.78 },
    { num: 7, name: 'Yoga', role: 'midfield', fx: 0.54, fy: 0.5 },
    { num: 10, name: 'Fajar', role: 'striker', fx: 0.38, fy: 0.5 },
  ],
};

export const TUNE = {
  playerRadius: 13,
  ballRadius: 9,
  walkSpeed: 205,
  sprintSpeed: 295,
  accel: 1500,
  friction: 0.86,
  ballFriction: 0.985,
  ballStop: 12,
  passSpeed: 520,
  throughSpeed: 560,
  shotSpeed: 780,
  shotLoft: 190,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 13,
  tackleRange: 19,
  tackleHold: 0.35,
  trapRange: 22,
  halfMinutes: 45,
  // One real second of play is one minute on the match clock.
  clockRate: 1,
  goalBannerSeconds: 2.6,
  halftimeSeconds: 3,
};

export const CROWD_COLORS = [
  '#f4f6f8', '#ffd23f', '#ff6b6b', '#4ecdc4', '#ffa94d',
  '#74c0fc', '#ff8fa3', '#b2f2bb', '#e599f7', '#ffe066',
];

// Tiny deterministic RNG so the stands look the same in every screenshot.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
