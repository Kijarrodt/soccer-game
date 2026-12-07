// Keyboard and mouse, read once per frame. Movement is WASD or arrows; Space shoots,
// X passes, Shift sprints (stamina drains), P pauses, R restarts, Enter starts.
// Shoot and pass are edges: true only on the frame the key goes down.

const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  shoot: ['Space'],
  pass: ['KeyX', 'KeyJ'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pause: ['KeyP'],
  restart: ['KeyR'],
  start: ['Enter'],
};

export function createInput() {
  const down = new Set();
  const pressed = new Set();
  const state = {
    mouseX: 0,
    mouseY: 0,
    clicked: false,
  };

  function onKeyDown(event) {
    if (event.repeat) return;
    down.add(event.code);
    pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    down.delete(event.code);
  }
  function onMouseMove(event) {
    state.mouseX = event.clientX;
    state.mouseY = event.clientY;
  }
  function onMouseDown(event) {
    state.mouseX = event.clientX;
    state.mouseY = event.clientY;
    state.clicked = true;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);

  function held(names) {
    return names.some((code) => down.has(code));
  }
  function hit(names) {
    return names.some((code) => pressed.has(code));
  }

  return {
    /** The movement + action input for this frame; edges clear after the read. */
    read() {
      const out = {
        mx: (held(KEYS.right) ? 1 : 0) - (held(KEYS.left) ? 1 : 0),
        my: (held(KEYS.down) ? 1 : 0) - (held(KEYS.up) ? 1 : 0),
        sprint: held(KEYS.sprint),
        shoot: hit(KEYS.shoot),
        pass: hit(KEYS.pass),
        pause: hit(KEYS.pause),
        restart: hit(KEYS.restart),
        start: hit(KEYS.start),
        mouseX: state.mouseX,
        mouseY: state.mouseY,
        clicked: state.clicked,
      };
      pressed.clear();
      state.clicked = false;
      return out;
    },
  };
}
