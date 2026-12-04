// EMBER DRIFT — tuning constants. One place for every number that shapes
// how the game feels: thrust, fuel burn, survey timing, the mission clock.
// Nothing here is read from the network; every value is a plain literal.
export const WORLD = {
  // The star system is a square of space this wide (world units).
  size: 5200,
  // Fixed seed so every fresh expedition — and every screenshot — plays the
  // same system. A new expedition re-rolls the seed from the clock instead.
  seed: 20261204,
  // Mission clock: the whole expedition lasts this long (seconds).
  expeditionSeconds: 360,
  // Starting fuel and hull, in percent.
  fuelStart: 100,
  hullStart: 100,
};

export const SHIP = {
  // Acceleration while a thrust key is held (units per second squared).
  thrust: 340,
  // Gentle drag so the ship drifts but never slides forever.
  drag: 0.22,
  // Top speed the drag lets the ship reach, roughly.
  maxSpeed: 460,
  // Ship radius used for collisions and docking (units).
  radius: 16,
  // Fuel burned per second at full thrust.
  fuelBurnPerSecond: 2.4,
  // Hull lost when an asteroid hits the ship.
  asteroidDamage: 12,
  // Seconds of invulnerability after a hit, so one rock cannot shred you.
  hitGraceSeconds: 1.2,
};

export const SCAN = {
  // How far a scan pulse reaches (world units).
  radius: 560,
  // Seconds before the scanner can fire again.
  cooldownSeconds: 3,
  // Seconds a scan ring stays visible after firing.
  ringSeconds: 1.4,
};

export const SURVEY = {
  // How close the ship must be to a site to survey it (world units).
  range: 78,
  // Seconds of holding range to complete a survey.
  seconds: 2.2,
};

export const CAMERA = {
  zoomMin: 0.55,
  zoomMax: 1.6,
  zoomStart: 0.85,
};

export const SITES = {
  // Sites per planet (one of them is the planet's gold "signature" site).
  perPlanet: 2,
  // Deep-space anomaly sites, far from any planet.
  anomalies: 3,
  // Asteroids drifting through the Reach.
  asteroids: 26,
};

// Points each discovery is worth, by kind. The tally screen ranks the
// expedition from these totals.
export const VALUE = {
  signature: 250,
  mineral: 120,
  relic: 200,
  anomaly: 180,
  dataCache: 90,
};

export const COLORS = {
  spaceTop: '#070b1d',
  spaceBottom: '#120a24',
  star: '#ffd9a0',
  fuel: '#ffb347',
  hull: '#7fe0a8',
  ore: '#e8b34b',
  data: '#6fd3ff',
  relic: '#d98cff',
  log: '#9fe8ff',
  danger: '#ff6b5e',
  uiPanel: 'rgba(8, 14, 34, 0.82)',
  uiLine: 'rgba(140, 190, 255, 0.35)',
  uiText: '#dfe9ff',
  uiDim: '#8fa3c8',
  uiGold: '#ffd27a',
};
