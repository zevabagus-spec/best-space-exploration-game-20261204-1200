// EMBER DRIFT — keyboard and mouse input, kept apart from the game rules.
// Keys are tracked as a held set so the ship can thrust diagonally; clicks
// are reported as world-space points (main.js converts them with the camera).
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, inside: false };
  let click = null;
  let wheelDelta = 0;

  // Keys the game uses: prevent the browser from scrolling or tabbing away.
  const handled = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
    'w', 'a', 's', 'd', 'W', 'A', 'S', 'D',
  ]);

  function onKeyDown(event) {
    if (handled.has(event.key)) event.preventDefault();
    if (!event.repeat) pressed.add(event.key.toLowerCase());
    keys.add(event.key.toLowerCase());
  }
  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, inside: true };
  }
  function onMouseLeave() {
    mouse.inside = false;
  }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top, button: event.button };
  }
  function onWheel(event) {
    event.preventDefault();
    wheelDelta += event.deltaY;
  }
  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseleave', onMouseLeave);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  function thrustVector() {
    let x = 0;
    let y = 0;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y, active: x !== 0 || y !== 0 };
  }

  return {
    thrustVector,
    mouse() {
      return mouse;
    },
    /** True once for each key press since the last frame; main.js clears it. */
    wasPressed(key) {
      return pressed.has(key.toLowerCase());
    },
    /** The latest click (screen space) since the last frame, or null. */
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    /** Accumulated wheel scroll since the last frame (positive = zoom out). */
    takeWheel() {
      const d = wheelDelta;
      wheelDelta = 0;
      return d;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
