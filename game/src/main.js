// EMBER DRIFT — the game loop and screen flow. Wires input, world and
// render together; owns the camera, pause, and the ?shot= staging mode the
// screenshots are taken from. The game itself is the loop; the rules live
// in world.js, the drawing in render.js.
import { WORLD, CAMERA, SHIP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, stepWorld, fireScan, addLog } from './world.js';
import { drawGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : WORLD.seed;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const audio = createAudio();
const input = createInput(canvas);
let world = createWorld(seed);
let screen = SCREEN_TITLE;
let paused = false;
let time = 0;
let camera = { x: world.ship.x, y: world.ship.y, zoom: CAMERA.zoomStart };
let trail = [];

function resizeCanvas() {
  // One canvas pixel per CSS pixel: screenshots come out at exactly the
  // window size (1280x800), inside the gate's 1280 / 480 limits.
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function screenToWorld(sx, sy) {
  return {
    x: (sx - canvas.width / 2) / camera.zoom + camera.x,
    y: (sy - canvas.height / 2) / camera.zoom + camera.y,
  };
}

function nearestSite(point, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const site of world.sites) {
    if (!site.found) continue;
    const d = Math.hypot(site.x - point.x, site.y - point.y);
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

function handleClick(click) {
  if (!click) return;
  const point = screenToWorld(click.x, click.y);
  const site = nearestSite(point, 60 / camera.zoom + 30);
  if (site) {
    world.target = site;
    addLog(world, `Target locked: ${site.name} (${site.planet ?? 'deep space'}).`);
    return;
  }
  const stationDist = Math.hypot(point.x - world.station.x, point.y - world.station.y);
  if (stationDist < world.station.radius + 60) {
    world.target = { x: world.station.x, y: world.station.y, name: 'Kestrel Gate' };
    addLog(world, 'Target locked: Kestrel Gate — refuel station.');
    return;
  }
  world.target = null;
  world.waypoint = point;
}

function updateCamera(dt) {
  const targetX = world.ship.x;
  const targetY = world.ship.y;
  const k = 1 - Math.exp(-4 * dt);
  camera.x += (targetX - camera.x) * k;
  camera.y += (targetY - camera.y) * k;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, STEP);
  time += dt;
  // Keys that act once per press, whatever the screen.
  if (input.wasPressed('m')) {
    const muted = audio.toggleMuted();
    addLog(world, muted ? 'Sound muted.' : 'Sound on.');
  }
  if (input.wasPressed('p') && screen === SCREEN_PLAY) {
    paused = !paused;
    addLog(world, paused ? 'Paused.' : 'Resumed.');
  }
  if (input.wasPressed('enter') && screen === SCREEN_TITLE) {
    audio.unlock();
    screen = SCREEN_PLAY;
    addLog(world, 'Expedition launched. Scan (E) to find sites.');
  }
  if (input.wasPressed('r') && screen === SCREEN_OVER) {
    world = createWorld((Date.now() % 2147483647) | 0);
    camera = { x: world.ship.x, y: world.ship.y, zoom: CAMERA.zoomStart };
    trail = [];
    screen = SCREEN_TITLE;
  }
  if (screen === SCREEN_PLAY && !paused) {
    if (input.wasPressed('e') || input.wasPressed(' ')) {
      if (fireScan(world)) audio.scanPing();
    }
    const click = input.takeClick();
    handleClick(click);
    const wheel = input.takeWheel();
    if (wheel !== 0) {
      camera.zoom = Math.min(CAMERA.zoomMax, Math.max(CAMERA.zoomMin, camera.zoom * (wheel > 0 ? 0.92 : 1.09)));
    }
    const events = stepWorld(world, input, dt);
    if (events.hit) audio.hit();
    if (events.surveyed) audio.discovery();
    if (events.lowFuel) audio.alarm();
    if (world.ship.thrusting) audio.startThrust();
    else audio.stopThrust();
    if (world.over) {
      audio.stopThrust();
      if (world.victory) audio.victory();
      screen = SCREEN_OVER;
    }
    updateCamera(dt);
    // Engine trail: a fading ribbon behind the ship while thrusting.
    if (world.ship.thrusting) {
      trail.push({ x: world.ship.x, y: world.ship.y, age: 0 });
      if (trail.length > 40) trail.shift();
    }
    for (const p of trail) p.age += dt;
    trail = trail.filter((p) => p.age < 0.6);
  } else {
    audio.stopThrust();
  }
  input.endFrame();
  drawGame(ctx, world, camera, screen, time);
  // Engine trail is drawn under the ship; render it here in world space.
  if (trail.length > 1) {
    ctx.strokeStyle = 'rgba(255, 180, 80, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    trail.forEach((p, i) => {
      const sx = (p.x - camera.x) * camera.zoom + canvas.width / 2;
      const sy = (p.y - camera.y) * camera.zoom + canvas.height / 2;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
  }
  statusEl.textContent =
    screen === SCREEN_TITLE
      ? 'Ember Drift. Press Enter to launch the expedition.'
      : `Score ${world.score}. Fuel ${Math.ceil(world.fuel)} percent. Hull ${Math.ceil(world.hull)} percent. ${Math.ceil(world.timeLeft)} seconds left.`;
}

// Screenshot staging mode: render one staged frame synchronously at load,
// so a headless screenshot catches the finished scene, then stop.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  camera = staged.camera;
  // A fixed clock keeps the title blink and star twinkle deterministic.
  drawGame(ctx, world, camera, screen, 4.2);
  statusEl.textContent = `Ember Drift screenshot scene: ${shotName}.`;
} else {
  requestAnimationFrame(frame);
}
