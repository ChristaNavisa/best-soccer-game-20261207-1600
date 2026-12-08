// Senja Cup configuration: pitch, teams, timing, physics. One clear job:
// every number the game tunes lives here, nowhere else.

export const CANVAS_W = 960;
export const CANVAS_H = 600;

// Stands band (dusk sky + crowd) across the top; the pitch below it.
export const STANDS_H = 64;
export const PITCH = { x: 36, y: 84, w: 888, h: 496 };
export const GOAL_MOUTH = 150; // goal mouth height, centred on the pitch
export const GOAL_DEPTH = 26; // how far the net sticks out past the line

export const MATCH_SECONDS = 120; // a match lasts two minutes
export const PLAYER_R = 13;
export const BALL_R = 7;

export const WALK_SPEED = 235;
export const SPRINT_SPEED = 330;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 34; // per second while sprinting
export const STAMINA_REGEN = 20; // per second while not sprinting

export const BALL_FRICTION = 0.4; // ball speed lost per second (exponential)
export const KICK_SPEED = 520; // shot speed
export const PASS_SPEED = 380; // through-ball speed
export const DRIBBLE_SPEED = 265; // ball glued to its carrier

export const TEAMS = {
  home: { name: 'SENJA', short: 'SEN', color: '#f5b301', dark: '#8a6400', attack: 1 },
  away: { name: 'REMBULAN', short: 'REM', color: '#22b8a6', dark: '#0b5f56', attack: -1 },
};

// Kickoff formation, in pitch fractions (x along the pitch, y across it).
// Each side: goalkeeper, two defenders, one midfielder, one forward.
export const FORMATION = [
  { role: 'GK', x: 0.05, y: 0.5 },
  { role: 'DF', x: 0.22, y: 0.28 },
  { role: 'DF', x: 0.22, y: 0.72 },
  { role: 'MF', x: 0.42, y: 0.5 },
  { role: 'FW', x: 0.62, y: 0.5 },
];

export const CROWD_COUNT = 220; // dots in the stands
