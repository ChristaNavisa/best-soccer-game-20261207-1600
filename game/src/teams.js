// Senja Cup: the two teams, their kits and their starting shapes.
// One job: who plays, in which colors, standing where at kickoff.

import {
  HOME_NAME,
  AWAY_NAME,
  HOME_COLOR,
  HOME_DARK,
  AWAY_COLOR,
  AWAY_DARK,
  HOME_KIT_TEXT,
  AWAY_KIT_TEXT,
  TEAM_SIZE,
} from './config.js';
import { PITCH } from './pitch.js';

// Spots are fractions across the pitch from the team's own goal line.
const HOME_SPOTS = [
  { fx: 0.06, fy: 0.5, role: 'keeper', number: 1 },
  { fx: 0.22, fy: 0.22, role: 'defender', number: 2 },
  { fx: 0.22, fy: 0.78, role: 'defender', number: 3 },
  { fx: 0.45, fy: 0.5, role: 'midfield', number: 8 },
  { fx: 0.62, fy: 0.5, role: 'forward', number: 9 },
];

const AWAY_SPOTS = [
  { fx: 0.94, fy: 0.5, role: 'keeper', number: 1 },
  { fx: 0.78, fy: 0.22, role: 'defender', number: 4 },
  { fx: 0.78, fy: 0.78, role: 'defender', number: 5 },
  { fx: 0.55, fy: 0.5, role: 'midfield', number: 7 },
  { fx: 0.38, fy: 0.5, role: 'forward', number: 10 },
];

export function makePlayer(team, spot, index) {
  const x = PITCH.left + spot.fx * PITCH.w;
  const y = PITCH.top + spot.fy * PITCH.h;
  return {
    id: `${team.side}-${index}`,
    team: team.side,
    role: spot.role,
    number: spot.number,
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    face: team.side === 'home' ? 0 : Math.PI,
    stamina: 100,
    sprinting: false,
    tackleCooldown: 0,
    hasBall: false,
    moveTarget: null,
    celebrate: 0,
  };
}

export function makeTeam(side) {
  const isHome = side === 'home';
  const team = {
    side,
    name: isHome ? HOME_NAME : AWAY_NAME,
    color: isHome ? HOME_COLOR : AWAY_COLOR,
    dark: isHome ? HOME_DARK : AWAY_DARK,
    kitText: isHome ? HOME_KIT_TEXT : AWAY_KIT_TEXT,
    attacks: isHome ? 'right' : 'left',
    defends: isHome ? 'left' : 'right',
    spots: isHome ? HOME_SPOTS : AWAY_SPOTS,
    players: [],
  };
  team.players = team.spots.slice(0, TEAM_SIZE).map((spot, i) => makePlayer(team, spot, i));
  return team;
}

export function keeperOf(team) {
  return team.players.find((p) => p.role === 'keeper');
}

export function outfieldOf(team) {
  return team.players.filter((p) => p.role !== 'keeper');
}
