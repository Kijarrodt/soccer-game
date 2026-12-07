// Every tuning number and colour in one place. The pitch is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Golden Boot Cup: 5v5, you are the Ember Falcons (red) against the Azure Sharks (blue).

export const FIELD = { width: 1280, height: 720 };

// The pitch itself, inside the stands. Goals sit on the left (Falcons attack right)
// and right (Sharks attack left) lines, centred on mid-height.
export const PITCH = { x: 96, y: 96, width: 1088, height: 528 };
export const GOAL = { halfHeight: 62, depth: 30 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A full match lasts this long in real seconds; the clock shows it as 90 minutes. */
export const MATCH_SECONDS = 120;
/** Seconds the GOAL! banner and crowd eruption last after a goal. */
export const CELEBRATION_SECONDS = 3.2;
/** Seconds of kickoff countdown after a goal before play resumes. */
export const KICKOFF_SECONDS = 1.2;

export const PLAYER = {
  radius: 14,
  speed: 235,
  sprintSpeed: 325,
  accel: 2600,
  dribbleSlow: 0.82,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 15,
  tiredAt: 25,
};

export const BALL = {
  radius: 8,
  friction: 1.55,
  maxSpeed: 900,
  controlRadius: 26,
  stealRadius: 20,
  shootSpeed: 640,
  passSpeed: 470,
};

export const TEAM = {
  home: { name: 'Falcons', short: 'FAL', colour: '#e8442e', dark: '#a8231a', trim: '#ffd166' },
  away: { name: 'Sharks', short: 'SHK', colour: '#2e7fe8', dark: '#174a94', trim: '#7fd4ff' },
};

/** Formation spots, as fractions of the pitch, from each team's own goal. Index 0 is the keeper. */
export const FORMATION = [
  { x: 0.05, y: 0.5 },
  { x: 0.28, y: 0.22 },
  { x: 0.28, y: 0.78 },
  { x: 0.55, y: 0.38 },
  { x: 0.55, y: 0.62 },
];

/** Kit numbers, one per outfield shirt. */
export const NUMBERS = [1, 4, 5, 9, 10];

export const PALETTE = {
  backdrop: '#0b1526',
  stand: '#16233c',
  standRow: '#1d2f52',
  pitch: '#2f9e4f',
  pitchAlt: '#2a8f47',
  line: 'rgba(255,255,255,0.85)',
  goalNet: 'rgba(255,255,255,0.9)',
  panel: 'rgba(8, 18, 36, 0.88)',
  text: '#f4f7fb',
  muted: '#aeb9cc',
  gold: '#ffd166',
  ball: '#ffffff',
  ballPatch: '#1c2733',
  shadow: 'rgba(0,0,0,0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'golden-boot-cup.best';
