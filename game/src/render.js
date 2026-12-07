// Everything the eye sees: the stands and their crowd, the marked pitch, the kits, the
// ball, the scoreboard and clock, and the title, goal and full-time screens. One canvas,
// one logical 1280x720 field, scaled to the window.
import { BALL, FIELD, FONT, GOAL, PALETTE, PITCH, PLAYER, TEAM } from './config.js';
import { matchMinute } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const KEEPER_KIT = { home: '#facc15', away: '#fb923c' };

/** The crowd, placed once: dots in the stands with a phase each, so they bounce in waves. */
function makeCrowd() {
  const dots = [];
  let seed = 1234567;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const colours = ['#f4f7fb', '#ffd166', '#e8442e', '#2e7fe8', '#7CFC9A', '#f472b6', '#a78bfa'];
  for (let y = 14; y < PITCH.y - 14; y += 16) {
    for (let x = 16; x < FIELD.width - 16; x += 16) dots.push({ x: x + next() * 8, y: y + next() * 6, phase: next() * 6.28, colour: colours[Math.floor(next() * colours.length)] });
  }
  for (let y = PITCH.y + PITCH.height + 16; y < FIELD.height - 10; y += 16) {
    for (let x = 16; x < FIELD.width - 16; x += 16) dots.push({ x: x + next() * 8, y: y + next() * 6, phase: next() * 6.28, colour: colours[Math.floor(next() * colours.length)] });
  }
  for (let x = 14; x < PITCH.x - 14; x += 16) {
    for (let y = PITCH.y; y < PITCH.y + PITCH.height; y += 16) dots.push({ x: x + next() * 6, y: y + next() * 8, phase: next() * 6.28, colour: colours[Math.floor(next() * colours.length)] });
  }
  for (let x = PITCH.x + PITCH.width + 16; x < FIELD.width - 10; x += 16) {
    for (let y = PITCH.y; y < PITCH.y + PITCH.height; y += 16) dots.push({ x: x + next() * 6, y: y + next() * 8, phase: next() * 6.28, colour: colours[Math.floor(next() * colours.length)] });
  }
  return dots;
}

const CROWD = makeCrowd();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, time, excitement) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, FIELD.width, PITCH.y - 8);
  ctx.fillRect(0, PITCH.y + PITCH.height + 8, FIELD.width, FIELD.height - PITCH.y - PITCH.height - 8);
  ctx.fillRect(0, PITCH.y, PITCH.x - 8, PITCH.height);
  ctx.fillRect(PITCH.x + PITCH.width + 8, PITCH.y, FIELD.width - PITCH.x - PITCH.width - 8, PITCH.height);
  for (const dot of CROWD) {
    const bounce = Math.abs(Math.sin(time * 5 + dot.phase)) * (1.5 + excitement * 9);
    ctx.fillStyle = dot.colour;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - bounce, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Advertising boards around the pitch.
  ctx.fillStyle = '#0e1a30';
  ctx.fillRect(PITCH.x - 8, PITCH.y - 8, PITCH.width + 16, 8);
  ctx.fillRect(PITCH.x - 8, PITCH.y + PITCH.height, PITCH.width + 16, 8);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('★ GOLDEN BOOT CUP ★   MAKE.FUN   ★   GOLDEN BOOT CUP   ★   MAKE.FUN   ★', FIELD.width / 2, PITCH.y - 11);
}

function drawPitch(ctx) {
  const stripes = 11;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitch : PALETTE.pitchAlt;
    ctx.fillRect(PITCH.x + (i * PITCH.width) / stripes, PITCH.y, PITCH.width / stripes + 1, PITCH.height);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const bx = left ? PITCH.x : PITCH.x + PITCH.width - 150;
    ctx.strokeRect(bx, PITCH.y + 128, 150, PITCH.height - 256);
    const sx = left ? PITCH.x : PITCH.x + PITCH.width - 62;
    ctx.strokeRect(sx, PITCH.y + 196, 62, PITCH.height - 392);
    // Penalty spot and arc.
    const px = left ? PITCH.x + 104 : PITCH.x + PITCH.width - 104;
    ctx.beginPath();
    ctx.arc(px, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, PITCH.y + PITCH.height / 2, 62, left ? -0.9 : Math.PI - 0.9, left ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs.
    const corners = [
      [PITCH.x, PITCH.y, 0],
      [PITCH.x + PITCH.width, PITCH.y, Math.PI / 2],
      [PITCH.x + PITCH.width, PITCH.y + PITCH.height, Math.PI],
      [PITCH.x, PITCH.y + PITCH.height, -Math.PI / 2],
    ];
    for (const [cx, cy, start] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, start, start + Math.PI / 2);
      ctx.stroke();
    }
  }
  // Goals: white posts and a net behind each line.
  const cy = PITCH.y + PITCH.height / 2;
  for (const side of ['home', 'away']) {
    const gx = side === 'home' ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 'home' ? -1 : 1;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(gx + (dir < 0 ? -GOAL.depth : 0), cy - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
    ctx.strokeStyle = PALETTE.goalNet;
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      const ny = cy - GOAL.halfHeight + (i * GOAL.halfHeight * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(gx + dir * GOAL.depth, ny);
      ctx.stroke();
    }
    for (let i = 1; i < 4; i += 1) {
      const nx = gx + dir * (i * GOAL.depth) / 4;
      ctx.beginPath();
      ctx.moveTo(nx, cy - GOAL.halfHeight);
      ctx.lineTo(nx, cy + GOAL.halfHeight);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.halfHeight);
    ctx.lineTo(gx, cy + GOAL.halfHeight);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player, isControlled, time) {
  const kit = TEAM[player.team];
  const colour = player.index === 0 ? KEEPER_KIT[player.team] : kit.colour;
  // Shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(player.x + 3, player.y + 5, PLAYER.radius, PLAYER.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled player: a gold ring and a pulsing arrow above.
  if (isControlled) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(time * 6) * 3;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER.radius - 16 + bob);
    ctx.lineTo(player.x - 7, player.y - PLAYER.radius - 26 + bob);
    ctx.lineTo(player.x + 7, player.y - PLAYER.radius - 26 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Shirt.
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = player.team === 'home' ? kit.trim : kit.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + player.faceX * (PLAYER.radius - 2), player.y + player.faceY * (PLAYER.radius - 2));
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);
  // Sprinting: a little motion streak.
  if (player.sprinting) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.x - player.faceX * PLAYER.radius, player.y - player.faceY * PLAYER.radius);
    ctx.lineTo(player.x - player.faceX * (PLAYER.radius + 14), player.y - player.faceY * (PLAYER.radius + 14));
    ctx.stroke();
  }
}

function drawBall(ctx, state) {
  const ball = state.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  // Trail on a hard shot.
  for (const drop of state.trail) {
    ctx.globalAlpha = Math.max(0, drop.life * 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, BALL.radius * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 4, BALL.radius, BALL.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ballPatch;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ballPatch;
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
  if (speed > 500) {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 22, ball.y - (ball.vy / speed) * 22);
    ctx.lineTo(ball.x - (ball.vx / speed) * 40, ball.y - (ball.vy / speed) * 40);
    ctx.stroke();
  }
}

function drawConfetti(ctx, state) {
  for (const piece of state.confetti) {
    ctx.globalAlpha = Math.max(0, Math.min(1, piece.life));
    ctx.fillStyle = piece.colour;
    ctx.fillRect(piece.x, piece.y, piece.size, piece.size * 0.6);
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, state) {
  const minute = matchMinute(state);
  const half = minute <= 45 ? '1ST HALF' : '2ND HALF';
  const w = 340;
  const x = (FIELD.width - w) / 2;
  const y = 12;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 52, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAM.home.colour;
  ctx.fillText('FAL', x + 48, y + 20);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, x + w / 2, y + 20);
  ctx.fillStyle = TEAM.away.colour;
  ctx.fillText('SHK', x + w - 48, y + 20);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`${minute}'  ·  ${half}`, x + w / 2, y + 42);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('GOLDEN BOOT CUP — FINAL', 16, y + 18);
  ctx.textAlign = 'right';
  ctx.fillText(state.phase === 'over' ? 'FULL TIME' : 'LIVE', FIELD.width - 16, y + 18);
}

function drawLog(ctx, state) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let y = FIELD.height - 14;
  for (let i = state.log.length - 1; i >= 0; i -= 1) {
    const entry = state.log[i];
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = 'rgba(8, 18, 36, 0.7)';
    const text = `${entry.minute}'  ${entry.text}`;
    const width = ctx.measureText(text).width;
    roundRect(ctx, 12, y - 15, width + 16, 20, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(text, 20, y);
    y -= 24;
  }
}

function drawStamina(ctx, state) {
  const controlled = state.players.find((p) => p.team === 'home' && p.index === state.controlled);
  if (!controlled) return;
  const w = 190;
  const x = (FIELD.width - w) / 2;
  const y = FIELD.height - 26;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x - 8, y - 6, w + 16, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#22314f';
  roundRect(ctx, x, y, w, 12, 6);
  ctx.fill();
  const frac = controlled.stamina / PLAYER.staminaMax;
  ctx.fillStyle = frac > 0.5 ? '#7CFC9A' : frac > 0.25 ? PALETTE.gold : '#e8442e';
  if (frac > 0.02) {
    roundRect(ctx, x, y, Math.max(8, w * frac), 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA  #${controlled.number}`, x + w / 2, y + 6);
  ctx.textAlign = 'right';
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WASD move · SPACE shoot · X pass · SHIFT sprint · P pause', FIELD.width - 14, FIELD.height - 14);
}

function drawGoalBanner(ctx, state) {
  const team = state.goalScorer;
  const kit = TEAM[team];
  const pulse = 1 + Math.sin(performance.now() / 130) * 0.04;
  ctx.save();
  ctx.translate(FIELD.width / 2, 300);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(8, 18, 36, 0.82)';
  roundRect(ctx, -260, -58, 520, 116, 18);
  ctx.fill();
  ctx.strokeStyle = kit.colour;
  ctx.lineWidth = 4;
  roundRect(ctx, -260, -58, 520, 116, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = kit.colour;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('GOAL!', 0, -12);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`Falcons ${state.score.home} – ${state.score.away} Sharks`, 0, 32);
  ctx.restore();
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(6, 12, 26, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('★  THE FINAL  ★', FIELD.width / 2, 168);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('GOLDEN BOOT CUP', FIELD.width / 2, 248);
  ctx.fillStyle = TEAM.home.colour;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('FALCONS', FIELD.width / 2 - 150, 316);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('vs', FIELD.width / 2, 316);
  ctx.fillStyle = TEAM.away.colour;
  ctx.fillText('SHARKS', FIELD.width / 2 + 150, 316);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('5-a-side arcade soccer — two minutes, one trophy. You are the Falcons.', FIELD.width / 2, 372);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `17px ${FONT}`;
  ctx.fillText('WASD / arrows — move     SPACE — shoot     X — pass     SHIFT — sprint', FIELD.width / 2, 420);
  ctx.fillText('Score more than the Sharks before the 90th minute. P pauses, R restarts.', FIELD.width / 2, 448);
  const blink = Math.sin(performance.now() / 280) > -0.2;
  if (blink) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', FIELD.width / 2, 516);
  }
  if (best) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText(`Best result: ${best}`, FIELD.width / 2, 566);
  }
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(6, 12, 26, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const winner = state.score.home === state.score.away
    ? null
    : state.score.home > state.score.away ? 'home' : 'away';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('FULL TIME', FIELD.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 76px ${FONT}`;
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, FIELD.width / 2, 228);
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = winner === null ? PALETTE.text : TEAM[winner].colour;
  ctx.fillText(
    winner === null ? 'Honours even — a draw in the final!' : `${TEAM[winner].name} lift the Golden Boot Cup!`,
    FIELD.width / 2, 300,
  );
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `18px ${FONT}`;
  ctx.fillText(
    `Shots ${state.stats.shotsHome}–${state.stats.shotsAway}   ·   Passes ${state.stats.passes}   ·   Saves ${state.stats.saves}   ·   Steals ${state.stats.steals}`,
    FIELD.width / 2, 360,
  );
  const blink = Math.sin(performance.now() / 280) > -0.2;
  if (blink) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 440);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('What should we take apart next? Tell us in the comments.', FIELD.width / 2, 500);
}

/** Draw one frame. `screen` is title, play or over; `time` is seconds since boot. */
export function drawGame(ctx, state, screen, time, options = {}) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawStands(ctx, time, state.crowd);
  drawPitch(ctx);
  for (const player of state.players) {
    const isControlled = screen === SCREEN_PLAY && player.team === 'home' && player.index === state.controlled;
    drawPlayer(ctx, player, isControlled, time);
  }
  drawBall(ctx, state);
  drawConfetti(ctx, state);
  drawScoreboard(ctx, state);
  if (screen === SCREEN_PLAY) {
    drawLog(ctx, state);
    drawStamina(ctx, state);
    if (state.phase === 'goal') drawGoalBanner(ctx, state);
    if (options.paused) {
      ctx.fillStyle = 'rgba(6, 12, 26, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 44px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `18px ${FONT}`;
      ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 32);
    }
  }
  if (screen === SCREEN_TITLE) drawTitle(ctx, state, options.best);
  if (screen === SCREEN_OVER) drawFullTime(ctx, state);
}
