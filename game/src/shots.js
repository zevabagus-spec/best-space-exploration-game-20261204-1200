// EMBER DRIFT — deterministic screenshot scenes, like the kit starter's
// shots.js. Each scene plays the real rules forward from a fresh world for
// a fixed number of steps, steered by a simple autopilot, so the frame is
// what a short game really looks like and the same seed always gives the
// same frame. main.js calls stageShot() when the page loads with ?shot=.
//
//   ?shot=start  — title screen over the Reach, ship parked at Kestrel Gate
//   ?shot=play   — mid-flight: thrusting past Nereid, scan ring out, log full
//   ?shot=survey — the survey ring filling over a signature site on Vireo
//   ?shot=end    — the tally screen after a charted Reach
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createWorld, stepWorld, fireScan, addLog } from './world.js';
import { SURVEY } from './config.js';

const STEP = 1 / 60;
// How long each scene's autopilot flies before the frame is taken.
const PLAY_SECONDS = 34;
const SURVEY_SECONDS = 240;

/** Steer toward `target` with simple thrust control; return a thrust vector. */
function steerToward(world, target) {
  const ship = world.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return { x: 0, y: 0, active: false };
  // Desired velocity toward the target, capped; thrust against the error.
  const wantX = (dx / dist) * Math.min(300, dist * 1.5);
  const wantY = (dy / dist) * Math.min(300, dist * 1.5);
  const ex = wantX - ship.vx;
  const ey = wantY - ship.vy;
  const len = Math.hypot(ex, ey);
  if (len < 20) return { x: 0, y: 0, active: false };
  return { x: ex / len, y: ey / len, active: true };
}

/** Fly the ship to `target`, then hover: called once per fixed step. */
function autopilotStep(world, target) {
  return steerToward(world, target);
}

/**
 * Stage `name` on a fresh world and return the screen to draw over it.
 * The play scene scans as it flies so its log reads like a real expedition.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    const site = world.sites.find((s) => s.planet === 'Nereid' && s.kind === 'mineral');
    const input = { thrustVector: () => autopilotStep(world, site) };
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (i === Math.floor(6 / STEP)) fireScan(world);
      if (i === Math.floor(20 / STEP)) fireScan(world);
      stepWorld(world, input, STEP);
      if (world.over) break;
    }
    // One last scan so the ring is visible in the frame.
    fireScan(world);
    world.scanRing = { x: world.ship.x, y: world.ship.y, age: 0.5 };
    addLog(world, 'Nereid mineral vein on the scope — closing in to survey.');
    return { screen: SCREEN_PLAY, camera: { x: world.ship.x, y: world.ship.y, zoom: 0.9 } };
  }
  if (name === 'survey') {
    const vireo = world.planets[0];
    const site = world.sites.find((s) => s.planet === 'Vireo' && s.kind === 'signature');
    site.found = true;
    world.foundCount += 1;
    addLog(world, 'Scan answered: the Hollow Spire, a signature site on Vireo.');
    addLog(world, 'Holding station over the Spire — survey running.');
    const input = { thrustVector: () => autopilotStep(world, site) };
    for (let i = 0; i < SURVEY_SECONDS / STEP; i += 1) {
      stepWorld(world, input, STEP);
      if (world.surveyTarget) break;
      if (world.over) break;
    }
    // Fill the ring most of the way so the frame shows surveying in progress.
    if (world.surveyTarget) world.surveyTarget.surveyProgress = 0.72;
    return { screen: SCREEN_PLAY, camera: { x: world.ship.x, y: world.ship.y, zoom: 1.05 } };
  }
  if (name === 'end') {
    // Play a short victorious expedition: survey every signature site. The
    // ship is placed beside each site and the autopilot tracks it as the
    // planet drifts, so the real survey rule completes each one; the tanks
    // are topped up between sites so staging never runs dry mid-scene.
    const signatures = world.sites.filter((s) => s.kind === 'signature');
    for (const site of signatures) {
      site.found = true;
      world.foundCount += 1;
      world.ship.x = site.x;
      world.ship.y = site.y;
      world.ship.vx = 0;
      world.ship.vy = 0;
      world.fuel = 100;
      world.hull = 100;
      const input = { thrustVector: () => autopilotStep(world, site) };
      for (let i = 0; i < 10 / STEP; i += 1) {
        stepWorld(world, input, STEP);
        if (site.surveyed || world.over) break;
      }
      if (world.over) break;
    }
    return { screen: SCREEN_OVER, camera: { x: world.ship.x, y: world.ship.y, zoom: 0.9 } };
  }
  // Default: the title screen, ship parked beside Kestrel Gate.
  const input = { thrustVector: () => ({ x: 0, y: 0, active: false }) };
  for (let i = 0; i < 5 / STEP; i += 1) stepWorld(world, input, STEP);
  addLog(world, 'Expedition brief: chart all six signature sites before the clock runs out.');
  return { screen: SCREEN_TITLE, camera: { x: world.ship.x, y: world.ship.y, zoom: 0.85 } };
}

export { createWorld };
