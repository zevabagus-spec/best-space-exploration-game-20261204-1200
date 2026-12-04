// EMBER DRIFT — the star system and the rules that run it: generation,
// ship physics, scanning, surveying, collisions, the mission clock and the
// discovery log. Rendering lives in render.js; this file never draws.
import { WORLD, SHIP, SCAN, SURVEY, SITES, VALUE } from './config.js';
import { makeRandom, range, rangeInt, pick, shuffle } from './random.js';

// Original names for this system: no borrowed franchise, no real-world
// mission names. Planets and sites are invented for the Kestrel Reach.
const PLANET_DEFS = [
  { name: 'Vireo', color: '#7fc98f', accent: '#3f7d4e', radius: 74, orbit: 620, kind: 'verdant' },
  { name: 'Thessaly', color: '#e0a458', accent: '#8a5a28', radius: 58, orbit: 980, kind: 'desert' },
  { name: 'Nereid', color: '#6fb7e8', accent: '#2c5f8a', radius: 66, orbit: 1340, kind: 'ocean' },
  { name: 'Kargath', color: '#c96a5e', accent: '#7d3226', radius: 82, orbit: 1720, kind: 'volcanic' },
  { name: 'Pell', color: '#b9c4d6', accent: '#5d6b84', radius: 48, orbit: 2080, kind: 'ice' },
  { name: 'Halcyon', color: '#c9a7e8', accent: '#6d4a9e', radius: 60, orbit: 2420, kind: 'gas' },
];

const SITE_KINDS = {
  signature: { label: 'Signature Site', color: '#ffd27a', value: VALUE.signature },
  mineral: { label: 'Mineral Vein', color: '#e8b34b', value: VALUE.mineral },
  relic: { label: 'Old Relic', color: '#d98cff', value: VALUE.relic },
  anomaly: { label: 'Anomaly', color: '#6fd3ff', value: VALUE.anomaly },
  dataCache: { label: 'Data Cache', color: '#9fe8ff', value: VALUE.dataCache },
};

const SITE_NAMES = {
  signature: ['First Landing Beacons', 'The Hollow Spire', 'Choir Stones', 'The Long Antenna', 'Glass Dunes Archive', 'The Wreck of the Meridian'],
  mineral: ['Ferrite Seam', 'Helium Pocket', 'Cinnabar Vein', 'Titanium Bed', 'Quartz Field'],
  relic: ['Precursor Monolith', 'Silent Obelisk', 'The Brass Engine', 'Star Chart Vault'],
  anomaly: ['Signal That Answers', 'The Cold Light', 'Gravity Knot'],
  dataCache: ['Survey Buoy', 'Black Box', 'Probe Log'],
};

/** Build a fresh star system from a seed. Planets sit on orbits around the star. */
export function createWorld(seed) {
  const rng = makeRandom(seed);
  const centre = WORLD.size / 2;
  const planets = PLANET_DEFS.map((def, index) => {
    const angle = (index / PLANET_DEFS.length) * Math.PI * 2 + range(rng, -0.3, 0.3);
    return {
      ...def,
      x: centre + Math.cos(angle) * def.orbit,
      y: centre + Math.sin(angle) * def.orbit,
      angle,
      orbitSpeed: range(rng, 0.008, 0.02) * (rng() < 0.5 ? 1 : -1),
      spinSeed: range(rng, 0, 1000),
      craters: Array.from({ length: rangeInt(rng, 4, 8) }, () => ({
        a: range(rng, 0, Math.PI * 2),
        d: range(rng, 0.15, 0.8),
        r: range(rng, 0.08, 0.2),
      })),
    };
  });

  // The home station orbits close to the star: fuel lives here.
  const station = {
    name: 'Kestrel Gate',
    x: centre + 300,
    y: centre - 140,
    radius: 26,
  };

  // Two sites per planet: the gold signature site plus one more kind.
  // Deep-space anomalies float far from any planet.
  const sites = [];
  const signatureNames = shuffle(rng, SITE_NAMES.signature);
  planets.forEach((planet, index) => {
    const kinds = shuffle(rng, ['mineral', 'relic', 'dataCache']);
    const secondKind = kinds[0];
    const pair = [
      { kind: 'signature', name: signatureNames[index] },
      { kind: secondKind, name: pick(rng, SITE_NAMES[secondKind]) },
    ];
    pair.forEach((spec, slot) => {
      const a = planet.angle + (slot === 0 ? 0.55 : -0.55) + range(rng, -0.15, 0.15);
      const dist = planet.radius + range(rng, 46, 90);
      sites.push({
        id: `site-${index}-${slot}`,
        kind: spec.kind,
        name: spec.name,
        planet: planet.name,
        x: planet.x + Math.cos(a) * dist,
        y: planet.y + Math.sin(a) * dist,
        found: false,
        surveyed: false,
        surveyProgress: 0,
      });
    });
  });
  for (let i = 0; i < SITES.anomalies; i += 1) {
    const a = range(rng, 0, Math.PI * 2);
    const d = range(rng, 300, 2300);
    sites.push({
      id: `anomaly-${i}`,
      kind: 'anomaly',
      name: pick(rng, SITE_NAMES.anomaly),
      planet: null,
      x: centre + Math.cos(a) * d,
      y: centre + Math.sin(a) * d,
      found: false,
      surveyed: false,
      surveyProgress: 0,
    });
  }

  const asteroids = Array.from({ length: SITES.asteroids }, (_, i) => {
    const a = range(rng, 0, Math.PI * 2);
    const d = range(rng, 420, 2500);
    return {
      id: `rock-${i}`,
      x: centre + Math.cos(a) * d,
      y: centre + Math.sin(a) * d,
      vx: range(rng, -14, 14),
      vy: range(rng, -14, 14),
      radius: range(rng, 10, 26),
      spin: range(rng, -0.6, 0.6),
      angle: range(rng, 0, Math.PI * 2),
      seed: range(rng, 0, 100),
    };
  });

  // The background starfield is fixed to the world so it parallaxes.
  const stars = Array.from({ length: 420 }, () => ({
    x: range(rng, 0, WORLD.size),
    y: range(rng, 0, WORLD.size),
    r: range(rng, 0.6, 2.1),
    twinkle: range(rng, 0, Math.PI * 2),
    layer: pick(rng, [0, 0, 1, 2]),
  }));
  const nebulae = Array.from({ length: 9 }, () => ({
    x: range(rng, 200, WORLD.size - 200),
    y: range(rng, 200, WORLD.size - 200),
    r: range(rng, 260, 620),
    color: pick(rng, ['88, 60, 160', '30, 90, 120', '150, 70, 60', '40, 110, 90']),
  }));

  return {
    seed,
    centre,
    planets,
    station,
    sites,
    asteroids,
    stars,
    nebulae,
    ship: {
      x: station.x + 70,
      y: station.y + 40,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      thrusting: false,
    },
    fuel: WORLD.fuelStart,
    hull: WORLD.hullStart,
    timeLeft: WORLD.expeditionSeconds,
    elapsed: 0,
    score: 0,
    ore: 0,
    data: 0,
    relics: 0,
    foundCount: 0,
    surveyedCount: 0,
    signatureCount: 0,
    scanCooldown: 0,
    scanRing: null,
    surveyTarget: null,
    target: null,
    waypoint: null,
    hitGrace: 0,
    lowFuelWarned: false,
    log: [],
    over: false,
    overReason: '',
    victory: false,
  };
}

/** Add a timestamped line to the discovery log (newest last, capped). */
export function addLog(world, text) {
  const mm = Math.floor(world.elapsed / 60);
  const ss = Math.floor(world.elapsed % 60).toString().padStart(2, '0');
  world.log.push({ time: `${mm}:${ss}`, text });
  if (world.log.length > 7) world.log.shift();
}

function resourcesFor(kind) {
  if (kind === 'mineral') return { ore: 3, data: 0, relics: 0 };
  if (kind === 'dataCache') return { ore: 0, data: 2, relics: 0 };
  if (kind === 'relic' || kind === 'signature') return { ore: 0, data: 1, relics: 1 };
  return { ore: 0, data: 3, relics: 0 };
}

/** Fire a scan pulse: reveal every undiscovered site inside the radius. */
export function fireScan(world) {
  if (world.scanCooldown > 0 || world.over) return false;
  world.scanCooldown = SCAN.cooldownSeconds;
  world.scanRing = { x: world.ship.x, y: world.ship.y, age: 0 };
  let revealed = 0;
  for (const site of world.sites) {
    if (site.found) continue;
    const d = Math.hypot(site.x - world.ship.x, site.y - world.ship.y);
    if (d <= SCAN.radius) {
      site.found = true;
      world.foundCount += 1;
      revealed += 1;
    }
  }
  if (revealed > 0) {
    addLog(world, `Scan answered: ${revealed} site${revealed > 1 ? 's' : ''} on the scope.`);
  } else {
    addLog(world, 'Scan swept empty space. Nothing answered.');
  }
  return true;
}

/** Finish surveying a site: bank its value, resources and a log line. */
function completeSurvey(world, site) {
  const kind = SITE_KINDS[site.kind];
  site.surveyed = true;
  world.surveyedCount += 1;
  world.score += kind.value;
  const res = resourcesFor(site.kind);
  world.ore += res.ore;
  world.data += res.data;
  world.relics += res.relics;
  if (site.kind === 'signature') world.signatureCount += 1;
  const where = site.planet ? ` on ${site.planet}` : ' in deep space';
  addLog(world, `Surveyed ${site.name}${where} — +${kind.value} pts.`);
  if (world.signatureCount === PLANET_DEFS.length) {
    world.victory = true;
    world.over = true;
    world.overReason = 'REACH CHARTED';
    addLog(world, 'All six signature sites charted. The Reach is ours.');
  }
}

function endExpedition(world, reason) {
  if (world.over) return;
  world.over = true;
  world.overReason = reason;
  addLog(world, `Expedition ended: ${reason.toLowerCase()}.`);
}

/** One fixed physics step (dt seconds). Returns event flags for sound. */
export function stepWorld(world, input, dt) {
  const events = { hit: false, surveyed: false, scanned: false, lowFuel: false };
  if (world.over) return events;

  world.elapsed += dt;
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    endExpedition(world, 'TIME UP');
    return events;
  }
  if (world.scanCooldown > 0) world.scanCooldown -= dt;
  if (world.hitGrace > 0) world.hitGrace -= dt;
  if (world.scanRing) {
    world.scanRing.age += dt;
    if (world.scanRing.age > SCAN.ringSeconds) world.scanRing = null;
  }

  // Planets drift slowly along their orbits; their sites ride with them.
  for (const planet of world.planets) {
    const oldAngle = planet.angle;
    planet.angle += planet.orbitSpeed * dt;
    const dx = Math.cos(planet.angle) * planet.orbit - Math.cos(oldAngle) * planet.orbit;
    const dy = Math.sin(planet.angle) * planet.orbit - Math.sin(oldAngle) * planet.orbit;
    planet.x += dx;
    planet.y += dy;
    for (const site of world.sites) {
      if (site.planet === planet.name) {
        site.x += dx;
        site.y += dy;
      }
    }
  }

  // Ship thrust: Newtonian — thrust adds velocity, drag bleeds it slowly.
  const thrust = input.thrustVector();
  const ship = world.ship;
  ship.thrusting = thrust.active && world.fuel > 0;
  if (ship.thrusting) {
    ship.vx += thrust.x * SHIP.thrust * dt;
    ship.vy += thrust.y * SHIP.thrust * dt;
    world.fuel = Math.max(0, world.fuel - SHIP.fuelBurnPerSecond * dt);
    if (world.fuel <= 25 && !world.lowFuelWarned) {
      world.lowFuelWarned = true;
      events.lowFuel = true;
      addLog(world, 'Fuel low. Kestrel Gate refuels — head home.');
    }
    if (world.fuel <= 0) {
      endExpedition(world, 'OUT OF FUEL');
      return events;
    }
  }
  const dragFactor = Math.exp(-SHIP.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Reach has an edge: bounce softly off it instead of flying forever.
  const margin = 60;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.size - margin) { ship.x = WORLD.size - margin; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.size - margin) { ship.y = WORLD.size - margin; ship.vy = -Math.abs(ship.vy) * 0.5; }
  if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx);

  // Refuel at the home station: drifting close tops the tanks up.
  const stationDist = Math.hypot(ship.x - world.station.x, ship.y - world.station.y);
  if (stationDist < world.station.radius + 46) {
    if (world.fuel < WORLD.fuelStart) {
      world.fuel = Math.min(WORLD.fuelStart, world.fuel + 34 * dt);
      world.lowFuelWarned = world.fuel < 25;
    }
  }

  // Asteroids drift; a hit costs hull and knocks the ship away.
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < 0) rock.x += WORLD.size;
    if (rock.x > WORLD.size) rock.x -= WORLD.size;
    if (rock.y < 0) rock.y += WORLD.size;
    if (rock.y > WORLD.size) rock.y -= WORLD.size;
    const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
    if (d < rock.radius + SHIP.radius && world.hitGrace <= 0) {
      world.hull = Math.max(0, world.hull - SHIP.asteroidDamage);
      world.hitGrace = SHIP.hitGraceSeconds;
      events.hit = true;
      const push = Math.hypot(ship.vx, ship.vy) + 120;
      const away = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx = Math.cos(away) * push;
      ship.vy = Math.sin(away) * push;
      addLog(world, `Hull strike — asteroid impact, hull ${Math.round(world.hull)}%.`);
      if (world.hull <= 0) {
        endExpedition(world, 'HULL LOST');
        return events;
      }
    }
  }

  // Survey: standing close to a found site fills its ring; leaving pauses it.
  let nearest = null;
  let nearestDist = Infinity;
  for (const site of world.sites) {
    if (!site.found || site.surveyed) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = site;
    }
  }
  world.surveyTarget = nearest && nearestDist <= SURVEY.range ? nearest : null;
  if (world.surveyTarget) {
    world.surveyTarget.surveyProgress += dt / SURVEY.seconds;
    if (world.surveyTarget.surveyProgress >= 1) {
      completeSurvey(world, world.surveyTarget);
      events.surveyed = true;
      world.surveyTarget = null;
    }
  }
  return events;
}

/** Rank title for the tally screen, from the final score. */
export function rankTitle(score) {
  if (score >= 1500) return 'MASTER CARTOGRAPHER';
  if (score >= 1100) return 'STAR CHARTIST';
  if (score >= 700) return 'SEASONED SURVEYOR';
  if (score >= 350) return 'ROOKIE SCOUT';
  return 'CADET DRIFTER';
}

export { PLANET_DEFS, SITE_KINDS };
