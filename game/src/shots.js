// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (chase the ball, dribble up the pitch, shoot inside range, pass when pressed), so the
// frame is what a short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createWorld, matchMinute, startMatch, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const GOAL_LIMIT_SECONDS = 420;
const SAMPLE = STEP;

/** The autopilot's input for one step: chase, dribble, shoot in range, pass when pressed. */
function autopilot(state) {
  const me = state.players.find((p) => p.team === 'home' && p.index === state.controlled);
  const ball = state.ball;
  if (!me) return { mx: 0, my: 0, sprint: false, shoot: false, pass: false };
  const goalX = 1184;
  const goalY = 360;
  const hasBall = ball.owner === me;
  const distBall = Math.hypot(ball.x - me.x, ball.y - me.y);
  const distGoal = Math.hypot(goalX - ball.x, goalY - ball.y);
  let tx;
  let ty;
  let sprint = false;
  let shoot = false;
  let pass = false;
  if (hasBall) {
    if (distGoal < 330) {
      shoot = true;
      tx = goalX;
      ty = goalY;
    } else {
      tx = goalX;
      ty = goalY + (me.index % 2 === 0 ? -40 : 40);
      sprint = distGoal > 420;
    }
    const pressed = state.players.some((p) => p.team === 'away' && Math.hypot(p.x - ball.x, p.y - ball.y) < 52);
    if (pressed && !shoot && state.random() < 0.3) pass = true;
  } else if (ball.owner && ball.owner.team === 'home') {
    tx = me.homeX + 120;
    ty = me.homeY;
  } else {
    tx = ball.x + ball.vx * 0.15;
    ty = ball.y + ball.vy * 0.15;
    sprint = distBall > 160;
  }
  const dx = tx - me.x;
  const dy = ty - me.y;
  const d = Math.hypot(dx, dy) || 1;
  return { mx: dx / d, my: dy / d, sprint, shoot, pass };
}

/** Step the world with the autopilot until `stop` says enough, or the limit runs out. */
function runUntil(state, seconds, stop) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(state, autopilot(state), SAMPLE);
    if (stop && stop(state, events)) return true;
  }
  return false;
}

/**
 * Set the world to the named scene (start, play, goal or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, seed = 7) {
  const world = createWorld(seed);
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    runUntil(world, START_SECONDS, null);
    return { world, screen: SCREEN_TITLE };
  }
  startMatch(world);
  if (name === 'play') {
    runUntil(world, PLAY_SECONDS, null);
    return { world, screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    const scored = runUntil(world, GOAL_LIMIT_SECONDS, (state) => state.phase === 'goal');
    if (!scored) {
      // The autopilot never scored: walk the ball to the spot and finish it by hand.
      world.ball.owner = null;
      world.ball.x = 950;
      world.ball.y = 360;
      world.ball.vx = 640;
      world.ball.vy = 0;
      runUntil(world, 3, (state) => state.phase === 'goal');
    }
    // Let the celebration bloom for a beat before the frame.
    runUntil(world, 0, null);
    for (let i = 0; i < 40; i += 1) stepWorld(world, autopilot(world), SAMPLE);
    return { world, screen: SCREEN_PLAY };
  }
  // End: play the whole match through to the whistle.
  runUntil(world, END_LIMIT_SECONDS, (state) => state.phase === 'over');
  return { world, screen: SCREEN_OVER };
}
