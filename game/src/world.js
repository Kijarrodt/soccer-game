// The match itself: players, ball, clock, goals and the AI that plays the other nine
// shirts. Everything here is deterministic for one seed: the same inputs give the same
// match, which is what makes the staged screenshots reproducible.
import { BALL, CELEBRATION_SECONDS, FORMATION, GOAL, MATCH_SECONDS, NUMBERS, PITCH, PLAYER, STEP, TEAM } from './config.js';
import { makeRandom, pick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_FULL_TIME = 4;
export const EVENT_SAVE = 8;

const CONFETTI_COLOURS = ['#ffd166', '#e8442e', '#2e7fe8', '#ffffff', '#7CFC9A'];
const GOAL_LINES = [
  'TOP BINS! What a finish!',
  'Thunderbolt into the net!',
  'The crowd is on its feet!',
  'A screamer from distance!',
  'Clinical finish, bottom corner!',
];

/** The centre of the pitch, where every kickoff starts. */
export function pitchCentre() {
  return { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2 };
}

function goalCentre(side) {
  const cy = PITCH.y + PITCH.height / 2;
  return side === 'home' ? { x: PITCH.x, y: cy } : { x: PITCH.x + PITCH.width, y: cy };
}

function formationSpot(team, index) {
  const spot = FORMATION[index];
  const fromOwnGoal = team === 'home' ? spot.x : 1 - spot.x;
  return {
    x: PITCH.x + fromOwnGoal * PITCH.width,
    y: PITCH.y + spot.y * PITCH.height,
  };
}

/** A fresh match: teams in formation, ball on the spot, Falcons to kick off. */
export function createWorld(seed) {
  const random = makeRandom(seed);
  const state = {
    random,
    phase: 'title',
    stepCount: 0,
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, owner: null, lastTouch: 'home', kickGuard: null, shot: false },
    score: { home: 0, away: 0 },
    clock: 0,
    goalTimer: 0,
    goalScorer: null,
    log: [],
    stats: { shotsHome: 0, shotsAway: 0, passes: 0, saves: 0, steals: 0 },
    crowd: 0.25,
    confetti: [],
    trail: [],
    controlled: 4,
    kickoffTeam: 'home',
  };
  for (const team of ['home', 'away']) {
    for (let index = 0; index < 5; index += 1) {
      const spot = formationSpot(team, index);
      state.players.push({
        team,
        index,
        number: NUMBERS[index],
        x: spot.x,
        y: spot.y,
        homeX: spot.x,
        homeY: spot.y,
        vx: 0,
        vy: 0,
        faceX: team === 'home' ? 1 : -1,
        faceY: 0,
        stamina: PLAYER.staminaMax,
        sprinting: false,
        stealClock: 0,
        stealCooldown: 0,
        holdTime: 0,
      });
    }
  }
  resetKickoff(state);
  addLog(state, 'Kickoff! Falcons vs Sharks — Golden Boot Cup final.');
  return state;
}

/** Put everyone back in formation for a kickoff; the named team has the ball. */
export function resetKickoff(state) {
  for (const player of state.players) {
    const spot = formationSpot(player.team, player.index);
    player.x = spot.x;
    player.y = spot.y;
    player.homeX = spot.x;
    player.homeY = spot.y;
    player.vx = 0;
    player.vy = 0;
    player.faceX = player.team === 'home' ? 1 : -1;
    player.faceY = 0;
    player.stealClock = 0;
    player.stealCooldown = 0;
    player.holdTime = 0;
  }
  const centre = pitchCentre();
  state.ball.x = centre.x;
  state.ball.y = centre.y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  const kicker = state.players.find((p) => p.team === state.kickoffTeam && p.index === 4);
  state.ball.owner = kicker;
  state.ball.lastTouch = state.kickoffTeam;
  state.controlled = 4;
}

export function matchMinute(state) {
  if (state.clock <= 0) return 0;
  return Math.min(90, Math.floor((state.clock / MATCH_SECONDS) * 90) + 1);
}

export function addLog(state, text) {
  // The same event twice in a row reads as a stuck feed: keep only the first.
  const last = state.log[state.log.length - 1];
  if (last && last.text === text) return;
  state.log.push({ minute: matchMinute(state), text });
  if (state.log.length > 4) state.log.shift();
}

function burstConfetti(state, x, y) {
  for (let i = 0; i < 90; i += 1) {
    const angle = state.random() * Math.PI * 2;
    const speed = 120 + state.random() * 320;
    state.confetti.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 160,
      colour: pick(state.random, CONFETTI_COLOURS),
      life: 1.4 + state.random() * 0.9,
      size: 3 + state.random() * 4,
    });
  }
}

/** The player the human controls: the home outfielder nearest the ball. A switch only
 * happens when the challenger is clearly nearer, so control never flickers. */
function pickControlled(state) {
  const current = state.players.find((p) => p.team === 'home' && p.index === state.controlled);
  const currentDist = current ? (current.x - state.ball.x) ** 2 + (current.y - state.ball.y) ** 2 : Infinity;
  let best = null;
  let bestDist = Infinity;
  for (const player of state.players) {
    if (player.team !== 'home' || player.index === 0) continue;
    const dx = player.x - state.ball.x;
    const dy = player.y - state.ball.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  if (best && bestDist < currentDist - 1600) state.controlled = best.index;
}

function movePlayer(player, tx, ty, dt, maxSpeed) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  let wantVx = 0;
  let wantVy = 0;
  if (dist >= 2) {
    const want = Math.min(maxSpeed, dist * 6);
    wantVx = (dx / dist) * want;
    wantVy = (dy / dist) * want;
    player.faceX = dx / dist;
    player.faceY = dy / dist;
  }
  // Ease toward the wanted velocity: quick to start, quick to stop, never instant.
  const k = Math.min(1, 12 * dt);
  player.vx += (wantVx - player.vx) * k;
  player.vy += (wantVy - player.vy) * k;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(PITCH.x - GOAL.depth, Math.min(PITCH.x + PITCH.width + GOAL.depth, player.x));
  player.y = Math.max(PITCH.y, Math.min(PITCH.y + PITCH.height, player.y));
}

function keeperTarget(state, keeper) {
  const goal = goalCentre(keeper.team);
  const ball = state.ball;
  const cy = PITCH.y + PITCH.height / 2;
  let x = goal.x + (keeper.team === 'home' ? 24 : -24);
  let y = Math.max(cy - 110, Math.min(cy + 110, ball.y));
  const closing = keeper.team === 'home' ? ball.vx < -160 : ball.vx > 160;
  const nearGoal = keeper.team === 'home' ? ball.x < PITCH.x + 300 : ball.x > PITCH.x + PITCH.width - 300;
  if (closing && nearGoal) {
    x = ball.x + (keeper.team === 'home' ? 10 : -10);
    y = ball.y;
    return { x, y, rush: true };
  }
  return { x, y, rush: false };
}

function aiTarget(state, player) {
  const ball = state.ball;
  const ownGoal = goalCentre(player.team);
  const theirGoal = goalCentre(player.team === 'home' ? 'away' : 'home');
  const weHaveIt = ball.owner !== null && ball.owner.team === player.team;
  const loose = ball.owner === null;
  if (player.index === 0) return keeperTarget(state, player);
  if (loose || !weHaveIt) {
    // Nearest two outfielders press the ball; the rest drop into shape.
    const pressers = state.players
      .filter((p) => p.team === player.team && p.index !== 0)
      .map((p) => ({ p, d: (p.x - ball.x) ** 2 + (p.y - ball.y) ** 2 }))
      .sort((a, b) => a.d - b.d);
    const pressing = pressers.slice(0, 2).some((entry) => entry.p === player);
    if (pressing) {
      const lead = 0.12;
      return { x: ball.x + ball.vx * lead, y: ball.y + ball.vy * lead, rush: true };
    }
    const shift = 0.12;
    return {
      x: player.homeX + (ball.x - player.homeX) * shift,
      y: player.homeY + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.25,
      rush: false,
    };
  }
  // We have the ball: the owner dribbles at the goal; the rest spread out and push up.
  if (ball.owner === player) {
    if (player.index === 0) return { x: player.x, y: player.y, rush: false };
    const lane = player.homeY + (ball.y - player.homeY) * 0.2;
    return {
      x: theirGoal.x + (player.team === 'home' ? -140 : 140),
      y: Math.max(PITCH.y + 40, Math.min(PITCH.y + PITCH.height - 40, lane)),
      rush: true,
    };
  }
  const forward = player.team === 'home' ? 1 : -1;
  const laneY = player.homeY + (ball.y - player.homeY) * 0.3;
  return {
    x: Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.width - 40, player.homeX + forward * 130)),
    y: Math.max(PITCH.y + 30, Math.min(PITCH.y + PITCH.height - 30, laneY)),
    rush: false,
  };
}

function aiShootOrPass(state, player) {
  const ball = state.ball;
  if (ball.owner !== player) return;
  // A keeper with the ball plays it out, never dribbles up the pitch.
  if (player.index === 0) {
    if (player.holdTime > 0.3) passBall(state, player);
    return;
  }
  // At most a few decisions a second: the AI commits to a dribble between them.
  if (state.random() >= STEP * 4) return;
  const theirGoal = goalCentre(player.team === 'home' ? 'away' : 'home');
  const dist = Math.hypot(theirGoal.x - ball.x, theirGoal.y - ball.y);
  const pressured = state.players.some(
    (p) => p.team !== player.team && Math.hypot(p.x - ball.x, p.y - ball.y) < 46,
  );
  if (dist < 340 && (state.random() < 0.55 || pressured)) {
    shootBall(state, player);
  } else if ((pressured && state.random() < 0.5) || player.holdTime > 3) {
    passBall(state, player);
  }
}

/** Drive the ball at the opposing goal, off-centre so keepers have to move. */
export function shootBall(state, player) {
  const theirGoal = goalCentre(player.team === 'home' ? 'away' : 'home');
  const aimY = theirGoal.y + (state.random() * 2 - 1) * (GOAL.halfHeight - 14);
  const dx = theirGoal.x - state.ball.x;
  const dy = aimY - state.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  state.ball.vx = (dx / dist) * BALL.shootSpeed;
  state.ball.vy = (dy / dist) * BALL.shootSpeed;
  state.ball.owner = null;
  state.ball.lastTouch = player.team;
  state.ball.kickGuard = { player, until: state.stepCount + 25 };
  state.ball.shot = true;
  if (player.team === 'home') state.stats.shotsHome += 1;
  else state.stats.shotsAway += 1;
  state.trail.push({ x: state.ball.x, y: state.ball.y, life: 0.35 });
}

/** Pass to the teammate in the most space, leading them up the pitch. */
export function passBall(state, player) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.team !== player.team || mate === player) continue;
    const forward = player.team === 'home'
      ? mate.x - player.x
      : player.x - mate.x;
    let nearestFoe = Infinity;
    for (const foe of state.players) {
      if (foe.team === player.team) continue;
      nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    }
    const score = forward * 0.9 + nearestFoe * 1.4 - Math.hypot(mate.x - player.x, mate.y - player.y) * 0.35;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return;
  const tx = best.x + best.vx * 0.3;
  const ty = best.y + best.vy * 0.3;
  const dx = tx - state.ball.x;
  const dy = ty - state.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  state.ball.vx = (dx / dist) * BALL.passSpeed;
  state.ball.vy = (dy / dist) * BALL.passSpeed;
  state.ball.owner = null;
  state.ball.lastTouch = player.team;
  state.ball.kickGuard = { player, until: state.stepCount + 25 };
  state.ball.shot = false;
  state.stats.passes += 1;
}

function scoreGoal(state, team) {
  state.score[team] += 1;
  state.phase = 'goal';
  state.goalTimer = CELEBRATION_SECONDS;
  state.goalScorer = team;
  state.crowd = 1;
  const goal = goalCentre(team === 'home' ? 'away' : 'home');
  burstConfetti(state, goal.x, goal.y);
  const line = pick(state.random, GOAL_LINES);
  const name = team === 'home' ? 'Falcons' : 'Sharks';
  addLog(state, `GOAL! ${name} score — ${line}`);
  state.kickoffTeam = team === 'home' ? 'away' : 'home';
}

/** One fixed step of the match. `input` drives the controlled Falcon; null means idle. */
export function stepWorld(state, input, dt) {
  let events = EVENT_NONE;
  state.stepCount += 1;
  // Confetti and the crowd always animate, whatever the phase.
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.vy += 420 * dt;
    piece.life -= dt;
  }
  state.confetti = state.confetti.filter((p) => p.life > 0);
  for (const drop of state.trail) drop.life -= dt;
  state.trail = state.trail.filter((d) => d.life > 0);
  state.crowd += ((state.phase === 'goal' ? 1 : 0.25) - state.crowd) * Math.min(1, dt * 1.5);

  if (state.phase === 'goal') {
    // The clock runs through a celebration, as in a real match.
    state.clock = Math.min(MATCH_SECONDS, state.clock + dt);
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      if (state.clock >= MATCH_SECONDS) {
        state.phase = 'over';
        const winner = state.score.home === state.score.away
          ? null
          : state.score.home > state.score.away ? 'home' : 'away';
        addLog(state, winner === null
          ? 'Full time — honours even!'
          : `Full time — ${winner === 'home' ? 'Falcons' : 'Sharks'} win ${state.score.home}–${state.score.away}!`);
        return EVENT_FULL_TIME;
      }
      resetKickoff(state);
      state.phase = 'play';
      addLog(state, 'Kickoff — back underway.');
    }
    return events;
  }
  if (state.phase !== 'play') return events;

  state.clock += dt;
  if (state.clock >= MATCH_SECONDS) {
    state.clock = MATCH_SECONDS;
    state.phase = 'over';
    const winner = state.score.home === state.score.away
      ? null
      : state.score.home > state.score.away ? 'home' : 'away';
    addLog(state, winner === null
      ? 'Full time — honours even!'
      : `Full time — ${winner === 'home' ? 'Falcons' : 'Sharks'} win ${state.score.home}–${state.score.away}!`);
    return EVENT_FULL_TIME;
  }

  pickControlled(state);
  const controlled = state.players.find((p) => p.team === 'home' && p.index === state.controlled);

  // The human's Falcon.
  if (controlled && input) {
    const mag = Math.hypot(input.mx, input.my);
    const tired = controlled.stamina <= PLAYER.tiredAt;
    const wantSprint = input.sprint && mag > 0.1 && !tired;
    const top = wantSprint ? PLAYER.sprintSpeed : PLAYER.speed;
    controlled.sprinting = wantSprint;
    if (wantSprint) controlled.stamina = Math.max(0, controlled.stamina - PLAYER.sprintDrain * dt);
    else controlled.stamina = Math.min(PLAYER.staminaMax, controlled.stamina + PLAYER.staminaRegen * dt);
    if (mag > 0.01) {
      const nx = input.mx / Math.max(1, mag);
      const ny = input.my / Math.max(1, mag);
      const slow = state.ball.owner === controlled ? PLAYER.dribbleSlow : 1;
      const tx = controlled.x + nx * 60;
      const ty = controlled.y + ny * 60;
      movePlayer(controlled, tx, ty, dt, top * slow);
      controlled.faceX = nx;
      controlled.faceY = ny;
    } else {
      movePlayer(controlled, controlled.x, controlled.y, dt, top);
    }
    if (input.shoot && state.ball.owner === controlled) shootBall(state, controlled);
    else if (input.pass && state.ball.owner === controlled) passBall(state, controlled);
  }

  // Everyone else thinks for themselves.
  for (const player of state.players) {
    if (player === controlled) continue;
    player.holdTime = state.ball.owner === player ? player.holdTime + dt : 0;
    const target = aiTarget(state, player);
    const tired = player.stamina <= PLAYER.tiredAt;
    const top = target.rush && !tired ? PLAYER.sprintSpeed : PLAYER.speed;
    if (target.rush) player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
    else player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * dt);
    movePlayer(player, target.x, target.y, dt, top);
    aiShootOrPass(state, player);
  }

  // The ball: dribbled, loose, or flying.
  const ball = state.ball;
  if (ball.owner) {
    const owner = ball.owner;
    ball.x = owner.x + owner.faceX * (PLAYER.radius + BALL.radius + 2);
    ball.y = owner.y + owner.faceY * (PLAYER.radius + BALL.radius + 2);
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    // A defender close enough for long enough pokes it loose, then cannot steal again at once.
    for (const foe of state.players) {
      if (foe.team === owner.team) continue;
      foe.stealCooldown = Math.max(0, foe.stealCooldown - dt);
      if (foe.stealCooldown > 0) continue;
      if (Math.hypot(foe.x - ball.x, foe.y - ball.y) < BALL.stealRadius) {
        foe.stealClock += dt;
        if (foe.stealClock > 0.45) {
          foe.stealClock = 0;
          foe.stealCooldown = 1.0;
          const angle = state.random() * Math.PI * 2;
          ball.vx = Math.cos(angle) * 300;
          ball.vy = Math.sin(angle) * 300;
          ball.owner = null;
          ball.lastTouch = foe.team;
          state.stats.steals += 1;
        }
      } else {
        foe.stealClock = Math.max(0, foe.stealClock - dt);
      }
    }
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const damp = Math.max(0, 1 - BALL.friction * dt);
    ball.vx *= damp;
    ball.vy *= damp;
    if (Math.hypot(ball.vx, ball.vy) > BALL.maxSpeed) {
      const s = BALL.maxSpeed / Math.hypot(ball.vx, ball.vy);
      ball.vx *= s;
      ball.vy *= s;
    }
    // Keepers smother a shot that reaches them — but a hard, close shot beats them.
    // A pass drifting past the keeper is no save: only a shot counts, and only in
    // front of the goal.
    const cy = PITCH.y + PITCH.height / 2;
    for (const keeper of state.players) {
      if (keeper.index !== 0) continue;
      const closing = keeper.team === 'home' ? ball.vx < -120 : ball.vx > 120;
      const onTarget = Math.abs(ball.y - cy) < GOAL.halfHeight + 40;
      if (ball.shot && closing && onTarget && Math.hypot(keeper.x - ball.x, keeper.y - ball.y) < PLAYER.radius + BALL.radius + 6) {
        const speed = Math.hypot(ball.vx, ball.vy);
        const saveChance = Math.max(0.25, Math.min(0.9, 1.15 - speed / 900));
        if (state.random() < saveChance) {
          const angle = (keeper.team === 'home' ? 0 : Math.PI) + (state.random() * 1.2 - 0.6);
          ball.vx = Math.cos(angle) * 380;
          ball.vy = Math.sin(angle) * 380;
          ball.lastTouch = keeper.team;
          state.stats.saves += 1;
          addLog(state, `${keeper.team === 'home' ? 'Falcons' : 'Sharks'} keeper saves!`);
          events |= EVENT_SAVE;
        } else {
          // Beaten: the ball flies on, barely slowed.
          ball.vx *= 0.96;
          ball.vy *= 0.96;
        }
      }
    }
    // A loose ball is claimed by the first player close enough to control it — never
    // the player who just kicked it, until the ball has travelled clear of them.
    if (Math.hypot(ball.vx, ball.vy) < 520) {
      let best = null;
      let bestDist = BALL.controlRadius + PLAYER.radius;
      for (const player of state.players) {
        if (ball.kickGuard && ball.kickGuard.player === player && state.stepCount < ball.kickGuard.until) continue;
        const d = Math.hypot(player.x - ball.x, player.y - ball.y);
        const bonus = player === controlled ? 6 : 0;
        if (d + bonus < bestDist) {
          bestDist = d + bonus;
          best = player;
        }
      }
      if (best) {
        ball.owner = best;
        ball.vx = best.vx;
        ball.vy = best.vy;
        ball.shot = false;
      }
    }
    // Bodies block a flying ball.
    for (const player of state.players) {
      if (ball.owner === player) continue;
      const dx = ball.x - player.x;
      const dy = ball.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d < PLAYER.radius + BALL.radius && d > 0.01 && Math.hypot(ball.vx, ball.vy) > 120) {
        const nx = dx / d;
        const ny = dy / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 1.7 * dot * nx;
          ball.vy -= 1.7 * dot * ny;
          ball.vx *= 0.62;
          ball.vy *= 0.62;
          ball.lastTouch = player.team;
        }
      }
    }
    // Walls, except the goal mouths.
    const inMouth = Math.abs(ball.y - cy) < GOAL.halfHeight;
    if (ball.y - BALL.radius < PITCH.y) {
      ball.y = PITCH.y + BALL.radius;
      ball.vy = Math.abs(ball.vy) * 0.6;
    }
    if (ball.y + BALL.radius > PITCH.y + PITCH.height) {
      ball.y = PITCH.y + PITCH.height - BALL.radius;
      ball.vy = -Math.abs(ball.vy) * 0.6;
    }
    if (!inMouth) {
      if (ball.x - BALL.radius < PITCH.x) {
        ball.x = PITCH.x + BALL.radius;
        ball.vx = Math.abs(ball.vx) * 0.6;
      }
      if (ball.x + BALL.radius > PITCH.x + PITCH.width) {
        ball.x = PITCH.x + PITCH.width - BALL.radius;
        ball.vx = -Math.abs(ball.vx) * 0.6;
      }
    }
    // Across the line, inside the mouth: a goal.
    if (ball.x < PITCH.x - 2 && inMouth) {
      scoreGoal(state, 'away');
      events |= EVENT_GOAL_AWAY;
    } else if (ball.x > PITCH.x + PITCH.width + 2 && inMouth) {
      scoreGoal(state, 'home');
      events |= EVENT_GOAL_HOME;
    }
  }
  return events;
}

/** Start the match from the title screen. */
export function startMatch(state) {
  state.phase = 'play';
  state.clock = 0;
  state.score.home = 0;
  state.score.away = 0;
  state.log = [];
  addLog(state, 'Kickoff! Falcons vs Sharks — Golden Boot Cup final.');
}
