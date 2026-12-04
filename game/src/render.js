// EMBER DRIFT — everything the player sees: the starfield, the planets,
// the ship, the HUD with its resource figures and discovery log, the
// minimap, and the title / tally screens. No rules live here; world.js owns
// those. All art is canvas vector drawing — no image files, no network.
import { COLORS, WORLD, SHIP, SCAN, SURVEY } from './config.js';
import { SITE_KINDS, rankTitle } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2, 3);
  ctx.fill();
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 11px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 6, y + h / 2 + 0.5);
}

function drawStarfield(ctx, world, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
  grad.addColorStop(0, COLORS.spaceTop);
  grad.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // Nebulae drift with the deepest parallax layer.
  for (const neb of world.nebulae) {
    const sx = (neb.x - cam.x * 0.15) * cam.zoom + ctx.canvas.width / 2 - cam.x * 0;
    const sy = (neb.y - cam.y * 0.15) * cam.zoom + ctx.canvas.height / 2;
    const r = neb.r * cam.zoom * 0.6;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, `rgba(${neb.color}, 0.20)`);
    g.addColorStop(1, `rgba(${neb.color}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const star of world.stars) {
    const par = star.layer === 0 ? 0.25 : star.layer === 1 ? 0.5 : 1;
    const sx = (star.x - cam.x) * par * cam.zoom + ctx.canvas.width / 2;
    const sy = (star.y - cam.y) * par * cam.zoom + ctx.canvas.height / 2;
    if (sx < -4 || sx > ctx.canvas.width + 4 || sy < -4 || sy > ctx.canvas.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.r > 1.6 ? COLORS.star : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, world, cam) {
  const sx = (world.centre - cam.x) * cam.zoom + ctx.canvas.width / 2;
  const sy = (world.centre - cam.y) * cam.zoom + ctx.canvas.height / 2;
  const r = 150 * cam.zoom;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.6);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 140, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.55, '#ffb347');
  body.addColorStop(1, '#e86a1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  ctx.font = `bold ${Math.max(11, 13 * cam.zoom)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL PRIME', sx, sy + r + 20);
}

function drawPlanet(ctx, planet, cam, time) {
  const sx = (planet.x - cam.x) * cam.zoom + ctx.canvas.width / 2;
  const sy = (planet.y - cam.y) * cam.zoom + ctx.canvas.height / 2;
  const r = planet.radius * cam.zoom;
  // Orbit ring, centred on the star.
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.14)';
  ctx.lineWidth = 1;
  const cx = (WORLD.size / 2 - cam.x) * cam.zoom + ctx.canvas.width / 2;
  const cy = (WORLD.size / 2 - cam.y) * cam.zoom + ctx.canvas.height / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, planet.orbit * cam.zoom, 0, Math.PI * 2);
  ctx.stroke();
  // Atmosphere glow, then the body with bands and craters.
  const glow = ctx.createRadialGradient(sx, sy, r * 0.8, sx, sy, r * 1.35);
  glow.addColorStop(0, planet.color + '44');
  glow.addColorStop(1, planet.color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 1.35, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
  body.addColorStop(0, planet.color);
  body.addColorStop(1, planet.accent);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = -2; i <= 2; i += 1) {
    ctx.fillRect(sx - r, sy + i * r * 0.42 - r * 0.07, r * 2, r * 0.14);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const crater of planet.craters) {
    const cdx = Math.cos(crater.a) * crater.d * r;
    const cdy = Math.sin(crater.a) * crater.d * r;
    ctx.beginPath();
    ctx.arc(sx + cdx, sy + cdy, crater.r * r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Night side shading.
  const shade = ctx.createLinearGradient(sx - r, sy - r, sx + r, sy + r);
  shade.addColorStop(0, 'rgba(255,255,255,0.10)');
  shade.addColorStop(0.6, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.restore();
  // Name label on a dark chip so it reads over the starfield.
  ctx.font = `bold ${Math.max(11, 13 * cam.zoom)}px ui-monospace, monospace`;
  const nameW = ctx.measureText(planet.name.toUpperCase()).width + 12;
  ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
  roundRect(ctx, sx - nameW / 2, sy + r + 6, nameW, 17, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.uiText;
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), sx, sy + r + 19);
}

function drawStation(ctx, world, cam, time, showLabel) {
  const st = world.station;
  const sx = (st.x - cam.x) * cam.zoom + ctx.canvas.width / 2;
  const sy = (st.y - cam.y) * cam.zoom + ctx.canvas.height / 2;
  const r = st.radius * cam.zoom;
  ctx.strokeStyle = COLORS.uiGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 210, 122, 0.25)';
  ctx.beginPath();
  ctx.arc(sx, sy, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  // Rotating docking arms.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.4);
  ctx.strokeStyle = COLORS.uiGold;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(r * 0.7, 0);
    ctx.lineTo(r * 1.25, 0);
    ctx.stroke();
  }
  ctx.restore();
  // The station's label is play-only: on the title screen it collides with
  // the subtitle, and on the tally screen with the final score.
  if (showLabel) {
    ctx.fillStyle = COLORS.uiGold;
    ctx.font = `bold ${Math.max(11, 12 * cam.zoom)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('KESTREL GATE · REFUEL', sx, sy + r + 20);
  }
}

function drawSite(ctx, site, cam, time, showLabel) {
  if (!site.found) return;
  const sx = (site.x - cam.x) * cam.zoom + ctx.canvas.width / 2;
  const sy = (site.y - cam.y) * cam.zoom + ctx.canvas.height / 2;
  const kind = SITE_KINDS[site.kind];
  // A dark chip behind the label keeps it readable over planets and stars.
  function labelChip(text, y, font, color) {
    ctx.font = font;
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
    roundRect(ctx, sx - w / 2, y - 11, w, 16, 4);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, sx, y + 1);
  }
  if (site.surveyed) {
    if (showLabel) labelChip('✓ ' + site.name, sy - 18, 'bold 13px ui-monospace, monospace', 'rgba(127, 224, 168, 0.95)');
    return;
  }
  const pulse = 1 + 0.25 * Math.sin(time * 3 + site.x);
  const r = 9 * pulse * cam.zoom;
  ctx.strokeStyle = kind.color;
  ctx.lineWidth = 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-r, -r, r * 2, r * 2);
  ctx.restore();
  ctx.fillStyle = kind.color;
  ctx.beginPath();
  ctx.arc(sx, sy, 3.5 * cam.zoom, 0, Math.PI * 2);
  ctx.fill();
  if (showLabel) {
    labelChip(site.name.toUpperCase(), sy - 16, `bold ${Math.max(11, 12 * cam.zoom)}px ui-monospace, monospace`, kind.color);
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = COLORS.uiDim;
    ctx.textAlign = 'center';
    ctx.fillText(kind.label, sx, sy + 26);
  }
  if (site.surveyProgress > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 20 * cam.zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = kind.color;
    ctx.beginPath();
    ctx.arc(sx, sy, 20 * cam.zoom, -Math.PI / 2, -Math.PI / 2 + site.surveyProgress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawAsteroid(ctx, rock, cam) {
  const sx = (rock.x - cam.x) * cam.zoom + ctx.canvas.width / 2;
  const sy = (rock.y - cam.y) * cam.zoom + ctx.canvas.height / 2;
  const r = rock.radius * cam.zoom;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rock.angle);
  ctx.fillStyle = '#6b5a4e';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const rr = r * (0.78 + 0.22 * Math.sin(rock.seed + i * 2.3));
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.2, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, world, cam, time) {
  const ship = world.ship;
  const sx = (ship.x - cam.x) * cam.zoom + ctx.canvas.width / 2;
  const sy = (ship.y - cam.y) * cam.zoom + ctx.canvas.height / 2;
  const scale = cam.zoom;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Engine flame while thrusting: the drift you can see.
  if (ship.thrusting) {
    const flick = 26 + Math.sin(time * 31) * 7 + Math.random() * 5;
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flick);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 140, 50, 0.8)');
    flame.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6 * scale, 10 * scale);
    ctx.lineTo(0, (10 + flick) * scale);
    ctx.lineTo(6 * scale, 10 * scale);
    ctx.closePath();
    ctx.fill();
  }
  // Survey skiff silhouette: dart hull, swept wings, solar panels, cockpit.
  ctx.fillStyle = '#3d5a80';
  ctx.beginPath();
  ctx.moveTo(0, -20 * scale);
  ctx.lineTo(7 * scale, 8 * scale);
  ctx.lineTo(20 * scale, 14 * scale);
  ctx.lineTo(8 * scale, 12 * scale);
  ctx.lineTo(0, 10 * scale);
  ctx.lineTo(-8 * scale, 12 * scale);
  ctx.lineTo(-20 * scale, 14 * scale);
  ctx.lineTo(-7 * scale, 8 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#22344f';
  ctx.fillRect(-20 * scale, 12 * scale, 40 * scale, 3 * scale);
  ctx.fillStyle = '#9fe8ff';
  ctx.beginPath();
  ctx.arc(0, -8 * scale, 4.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -20 * scale);
  ctx.lineTo(0, -24 * scale);
  ctx.stroke();
  ctx.restore();
  // Blinking nav light.
  if (Math.sin(time * 4) > 0) {
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath();
    ctx.arc(sx, sy - 24 * scale, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Scan ring.
  if (world.scanRing) {
    const age = world.scanRing.age / SCAN.ringSeconds;
    const rx = (world.scanRing.x - cam.x) * cam.zoom + ctx.canvas.width / 2;
    const ry = (world.scanRing.y - cam.y) * cam.zoom + ctx.canvas.height / 2;
    ctx.strokeStyle = `rgba(111, 211, 255, ${1 - age})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rx, ry, age * SCAN.radius * cam.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Target / waypoint markers.
  if (world.target) {
    const tx = (world.target.x - cam.x) * cam.zoom + ctx.canvas.width / 2;
    const ty = (world.target.y - cam.y) * cam.zoom + ctx.canvas.height / 2;
    ctx.strokeStyle = 'rgba(255, 210, 122, 0.8)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (world.waypoint) {
    const wx = (world.waypoint.x - cam.x) * cam.zoom + ctx.canvas.width / 2;
    const wy = (world.waypoint.y - cam.y) * cam.zoom + ctx.canvas.height / 2;
    ctx.strokeStyle = 'rgba(159, 232, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(wx, wy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 14, wy);
    ctx.lineTo(wx + 14, wy);
    ctx.moveTo(wx, wy - 14);
    ctx.lineTo(wx, wy + 14);
    ctx.stroke();
  }
}

function drawHud(ctx, world, screenW, screenH) {
  const pad = 14;
  // Top-left panel: resources, fuel, hull, clock.
  const panelW = 268;
  const panelH = 148;
  ctx.fillStyle = COLORS.uiPanel;
  roundRect(ctx, pad, pad, panelW, panelH, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.uiLine;
  ctx.lineWidth = 1;
  roundRect(ctx, pad, pad, panelW, panelH, 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.uiGold;
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('SS LUMEN KESTREL', pad + 12, pad + 22);
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '11px ui-monospace, monospace';
  ctx.fillText('SURVEY OF THE KESTREL REACH', pad + 12, pad + 38);
  drawBar(ctx, pad + 12, pad + 48, panelW - 24, 16, world.fuel / 100, COLORS.fuel, 'FUEL', `${Math.ceil(world.fuel)}%`);
  drawBar(ctx, pad + 12, pad + 70, panelW - 24, 16, world.hull / 100, COLORS.hull, 'HULL', `${Math.ceil(world.hull)}%`);
  const mm = Math.floor(world.timeLeft / 60);
  const ss = Math.floor(world.timeLeft % 60).toString().padStart(2, '0');
  // drawBar leaves textAlign right and textBaseline middle; restore both.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = world.timeLeft < 60 ? COLORS.danger : COLORS.uiText;
  ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.fillText(`TIME ${mm}:${ss} LEFT`, pad + 12, pad + 106);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = '12px ui-monospace, monospace';
  ctx.fillText(`ORE ${world.ore}    DATA ${world.data}    RELICS ${world.relics}`, pad + 12, pad + 128);
  // Score + objective, top centre.
  ctx.fillStyle = COLORS.uiPanel;
  const objW = 340;
  roundRect(ctx, (screenW - objW) / 2, pad, objW, 52, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.uiLine;
  roundRect(ctx, (screenW - objW) / 2, pad, objW, 52, 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.uiGold;
  ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${world.score}`, screenW / 2, pad + 22);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = '12px ui-monospace, monospace';
  ctx.fillText(`Signature sites ${world.signatureCount}/6  ·  Surveyed ${world.surveyedCount}/${world.sites.length}`, screenW / 2, pad + 42);
  // Discovery log, right side. Lines are truncated to the panel so no
  // entry ever runs off the edge of the screen.
  const logW = 330;
  const logH = 26 + world.log.length * 18 + 10;
  const logX = screenW - logW - pad;
  ctx.fillStyle = COLORS.uiPanel;
  roundRect(ctx, logX, pad, logW, Math.max(60, logH), 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.uiLine;
  roundRect(ctx, logX, pad, logW, Math.max(60, logH), 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.uiGold;
  ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('DISCOVERY LOG', logX + 12, pad + 20);
  ctx.font = '11px ui-monospace, monospace';
  world.log.forEach((entry, i) => {
    let line = `${entry.time}  ${entry.text}`;
    while (line.length > 2 && ctx.measureText(line).width > logW - 24) {
      line = line.slice(0, -2);
    }
    if (line.length < `${entry.time}  ${entry.text}`.length) line += '…';
    ctx.fillStyle = COLORS.log;
    ctx.fillText(line, logX + 12, pad + 40 + i * 18);
  });
  if (world.log.length === 0) {
    ctx.fillStyle = COLORS.uiDim;
    ctx.fillText('No discoveries yet — scan (E) to find sites.', logX + 12, pad + 40);
  }
  // Controls hint, bottom-left.
  ctx.fillStyle = 'rgba(8, 14, 34, 0.7)';
  roundRect(ctx, pad, screenH - 40, 430, 26, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows thrust · E scan · click target · wheel zoom · P pause · M mute', pad + 10, screenH - 22);
  // Survey prompt, bottom centre.
  if (world.surveyTarget) {
    const label = `SURVEYING ${world.surveyTarget.name.toUpperCase()} — hold position… ${Math.round(world.surveyTarget.surveyProgress * 100)}%`;
    ctx.font = 'bold 13px ui-monospace, monospace';
    const tw = ctx.measureText(label).width + 24;
    ctx.fillStyle = 'rgba(8, 14, 34, 0.85)';
    roundRect(ctx, (screenW - tw) / 2, screenH - 78, tw, 30, 8);
    ctx.fill();
    ctx.strokeStyle = SITE_KINDS[world.surveyTarget.kind].color;
    roundRect(ctx, (screenW - tw) / 2, screenH - 78, tw, 30, 8);
    ctx.stroke();
    ctx.fillStyle = SITE_KINDS[world.surveyTarget.kind].color;
    ctx.textAlign = 'center';
    ctx.fillText(label, screenW / 2, screenH - 58);
  }
  drawMinimap(ctx, world, screenW, screenH);
}

function drawMinimap(ctx, world, screenW, screenH) {
  const size = 150;
  const x = screenW - size - 14;
  const y = screenH - size - 14;
  const scale = size / WORLD.size;
  ctx.fillStyle = COLORS.uiPanel;
  roundRect(ctx, x, y, size, size, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.uiLine;
  roundRect(ctx, x, y, size, size, 8);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(x + world.centre * scale, y + world.centre * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of world.planets) {
    ctx.fillStyle = planet.color;
    ctx.beginPath();
    ctx.arc(x + planet.x * scale, y + planet.y * scale, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const site of world.sites) {
    if (!site.found || site.surveyed) continue;
    ctx.fillStyle = SITE_KINDS[site.kind].color;
    ctx.fillRect(x + site.x * scale - 2, y + site.y * scale - 2, 4, 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + world.ship.x * scale, y + world.ship.y * scale, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('REACH MAP', x + 6, y + 12);
}

function drawTitle(ctx, world, screenW, screenH) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.55)';
  ctx.fillRect(0, 0, screenW, screenH);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.uiGold;
  ctx.font = 'bold 52px ui-monospace, monospace';
  ctx.fillText('EMBER DRIFT', screenW / 2, screenH / 2 - 96);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = '16px ui-monospace, monospace';
  ctx.fillText('Survey of the Kestrel Reach', screenW / 2, screenH / 2 - 64);
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillText('Six planets. Twelve hidden sites. One tank of fuel and six minutes.', screenW / 2, screenH / 2 - 30);
  ctx.fillText('Thrust with WASD or arrows. Scan with E. Hold still over a site to survey it.', screenW / 2, screenH / 2 - 8);
  ctx.fillText('Refuel at Kestrel Gate. Chart all six signature sites to win the Reach.', screenW / 2, screenH / 2 + 14);
  ctx.fillStyle = COLORS.uiGold;
  ctx.font = 'bold 18px ui-monospace, monospace';
  const blink = Math.sin(Date.now() / 350) > -0.2;
  if (blink) ctx.fillText('— PRESS ENTER TO LAUNCH —', screenW / 2, screenH / 2 + 62);
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '12px ui-monospace, monospace';
  ctx.fillText('An original game: every name, planet and sound made for this bounty.', screenW / 2, screenH / 2 + 96);
}

function drawOver(ctx, world, screenW, screenH) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
  ctx.fillRect(0, 0, screenW, screenH);
  ctx.textAlign = 'center';
  ctx.fillStyle = world.victory ? COLORS.uiGold : COLORS.uiText;
  ctx.font = 'bold 44px ui-monospace, monospace';
  ctx.fillText(world.victory ? 'REACH CHARTED' : world.overReason, screenW / 2, screenH / 2 - 110);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 18px ui-monospace, monospace';
  ctx.fillText(world.victory ? 'Every signature site surveyed. The Kestrel Reach is mapped.' : 'Expedition tally', screenW / 2, screenH / 2 - 76);
  ctx.font = '16px ui-monospace, monospace';
  const lines = [
    `FINAL SCORE  ${world.score}  ·  ${world.surveyedCount} sites surveyed (${world.signatureCount}/6 signature)`,
    `ORE ${world.ore}   DATA ${world.data}   RELICS ${world.relics}`,
    `RANK  ${rankTitle(world.score)}`,
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, screenW / 2, screenH / 2 - 36 + i * 28);
  });
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '13px ui-monospace, monospace';
  ctx.fillText('Press R to fly again — a new Reach is charted every expedition.', screenW / 2, screenH / 2 + 64);
}

/** Draw one frame. `screen` is title / play / over; `time` is seconds. */
export function drawGame(ctx, world, cam, screen, time) {
  const screenW = ctx.canvas.width;
  const screenH = ctx.canvas.height;
  drawStarfield(ctx, world, cam, time);
  drawStar(ctx, world, cam);
  for (const planet of world.planets) drawPlanet(ctx, planet, cam, time);
  // Text labels are play-only: they would collide with the title and tally.
  const labels = screen === SCREEN_PLAY;
  drawStation(ctx, world, cam, time, labels);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock, cam);
  for (const site of world.sites) drawSite(ctx, site, cam, time, labels);
  drawShip(ctx, world, cam, time);
  if (screen === SCREEN_PLAY || screen === SCREEN_OVER) drawHud(ctx, world, screenW, screenH);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, screenW, screenH);
  if (screen === SCREEN_OVER) drawOver(ctx, world, screenW, screenH);
}
