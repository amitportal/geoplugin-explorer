// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Programmable Interactive 2D & 3D Satellite, Radar, Tile-Boundary & Embedding Canvas Engine
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 *
 * Exposes five interactive visualizers:
 *   - createCloudCanopySim(canvas, getState)
 *   - drawVillageGridCanvas(canvas, show10m, soilBoost)
 *   - drawTwelvePassTimeline(canvas, eventDay)
 *   - create3DTileBoundaryStackSim(canvas, getState)
 *   - create3DEmbeddingMorphSim(canvas, getState)
 */

export function createCloudCanopySim(canvas, getState) {
  const ctx = canvas.getContext('2d');
  let rafId = 0;
  let t = 0;

  function drawCloud(cx, cy, s, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    const puffs = [[-26, 2, 18], [-10, -8, 22], [12, -6, 20], [28, 3, 16], [2, 6, 19]];
    ctx.beginPath();
    for (const [dx, dy, r] of puffs) {
      ctx.moveTo(cx + dx * s + r * s, cy + dy * s);
      ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWave(x, y0, y1, wl, amp, color, phase) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const y = y0 + (y1 - y0) * f;
      const dist = Math.abs(y - y0);
      const wx = x + Math.sin((dist / wl) * Math.PI * 2 - phase) * amp;
      if (i === 0) ctx.moveTo(wx, y);
      else ctx.lineTo(wx, y);
    }
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function frame() {
    const st = getState();
    const cloud = Math.max(0, Math.min(1, st.cloudCover ?? 0.85));
    const canopy = Math.max(0, Math.min(1, st.canopyDensity ?? 0.75));
    const moisture = Math.max(0.05, Math.min(0.45, st.soilMoisture ?? 0.30));

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const pad = 14;
    const cols = 3;
    const pw = (W - pad * (cols + 1)) / cols;
    const ph = H - pad * 2;
    const groundY = pad + ph * 0.78;
    const soil5Y = pad + ph * 0.87;
    const cloudY = pad + ph * 0.32;
    const canopyTopY = groundY - (30 + canopy * 55);

    const panels = [
      {
        title: 'Sentinel-2 Optical',
        sub: 'Sunlight (0.5-2.2 um)',
        color: '#d97706',
        wl: 12,
        amp: 5,
        stopY: cloud > 0.25 ? cloudY : canopyTopY,
        note: cloud > 0.25 ? 'Blocked by clouds' : 'Sees leaf color only',
      },
      {
        title: 'Sentinel-1 C-Band',
        sub: '5.55 cm short radar',
        color: '#1d4ed8',
        wl: 18,
        amp: 7,
        stopY: canopy > 0.2 ? canopyTopY + 14 : groundY + 4,
        note: canopy > 0.2 ? 'Bounces off upper leaves' : 'Reaches dry/wet surface',
      },
      {
        title: 'NASA-ISRO NISAR L-Band',
        sub: '24.2 cm long radar',
        color: '#0f766e',
        wl: 38,
        amp: 11,
        stopY: groundY + 14,
        note: 'Pierces clouds + canopy to 5 cm soil',
      },
    ];

    panels.forEach((p, idx) => {
      const x0 = pad + idx * (pw + pad);
      const cx = x0 + pw * 0.48;

      ctx.fillStyle = '#f0f7ff';
      ctx.fillRect(x0, pad, pw, groundY - pad);

      const wetMix = (moisture - 0.05) / 0.40;
      const r = Math.round(176 * (1 - wetMix) + 30 * wetMix);
      const g = Math.round(137 * (1 - wetMix) + 64 * wetMix);
      const b = Math.round(104 * (1 - wetMix) + 107 * wetMix);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x0, groundY, pw, soil5Y - groundY);
      ctx.fillStyle = '#9c7858';
      ctx.fillRect(x0, soil5Y, pw, pad + ph - soil5Y);

      const nTrees = Math.max(1, Math.round(1 + canopy * 4));
      for (let i = 0; i < nTrees; i++) {
        const tx = x0 + 24 + ((pw - 48) * (i + 0.5)) / nTrees;
        const th = 26 + canopy * 48;
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(tx - 3, groundY - th * 0.55, 6, th * 0.55);
        ctx.fillStyle = '#2f6f4e';
        ctx.beginPath();
        ctx.arc(tx, groundY - th * 0.72, 13 + canopy * 11, 0, Math.PI * 2);
        ctx.fill();
      }

      if (cloud > 0.05) {
        drawCloud(x0 + pw * 0.36, cloudY, 0.7 + cloud * 0.45, Math.min(0.95, 0.2 + cloud * 0.8));
        drawCloud(x0 + pw * 0.68, cloudY + 4, 0.65 + cloud * 0.4, Math.min(0.95, 0.2 + cloud * 0.8));
      }

      ctx.fillStyle = '#14181f';
      ctx.fillRect(cx - 18, pad + 34, 36, 10);
      ctx.fillStyle = p.color;
      ctx.fillRect(cx - 42, pad + 36, 20, 6);
      ctx.fillRect(cx + 22, pad + 36, 20, 6);

      drawWave(cx, pad + 46, p.stopY, p.wl, p.amp, p.color, t * 0.12);

      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + 4, p.stopY);
      ctx.lineTo(cx + 38, pad + 56);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#14181f';
      ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.title, x0 + pw / 2, pad + 16);
      ctx.fillStyle = '#4b5563';
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      ctx.fillText(p.sub, x0 + pw / 2, pad + 30);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
      ctx.fillText(p.note, x0 + pw / 2, pad + ph - 10);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x0, pad, pw, ph);
    });

    t += 1;
    rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(rafId);
}

export function drawVillageGridCanvas(canvas, show10m, soilBoost = 0.0) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const N = 20;
  const cellW = W / N;
  const cellH = H / N;
  const grid = [];
  let sum = 0;

  for (let r = 0; r < N; r++) {
    const row = [];
    for (let c = 0; c < N; c++) {
      let v = 0.14;
      if (r >= 1 && r < 9 && c >= 1 && c < 8) v = 0.36;
      else if (r >= 10 && r < 18 && c >= 1 && c < 9) v = 0.31;
      else if (r >= 1 && r < 6 && c >= 13 && c < 19) v = 0.44;
      else if (r >= 7 && r < 13 && c >= 10 && c < 19) v = 0.10;
      else if (c === 9 || r === 9) v = 0.08;
      const jitter = Math.sin(r * 12.9898 + c * 78.233) * 0.012;
      v = Math.max(0.05, Math.min(0.45, v + soilBoost + jitter));
      row.push(v);
      sum += v;
    }
    grid.push(row);
  }
  const avg = sum / (N * N);

  function colorForMoisture(v) {
    const f = Math.max(0, Math.min(1, (v - 0.05) / 0.40));
    const r = Math.round(244 * (1 - f) + 12 * f);
    const g = Math.round(238 * (1 - f) + 74 * f);
    const b = Math.round(186 * (1 - f) + 110 * f);
    return `rgb(${r},${g},${b})`;
  }

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const val = show10m ? grid[r][c] : avg;
      ctx.fillStyle = colorForMoisture(val);
      ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
      if (show10m) {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(c * cellW, r * cellH, cellW, cellH);
      }
    }
  }

  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  if (!show10m) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(W * 0.16, H * 0.38, W * 0.68, H * 0.24);
    ctx.strokeStyle = '#14181f';
    ctx.strokeRect(W * 0.16, H * 0.38, W * 0.68, H * 0.24);
    ctx.fillStyle = '#14181f';
    ctx.fillText(`200 m Pixel Average: ${avg.toFixed(2)} m³/m³`, W * 0.5, H * 0.49);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('1 single value blurs 4 hectares (~10 acres)', W * 0.5, H * 0.57);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Wet Paddy', W * 0.23, H * 0.26);
    ctx.fillText('Pond', W * 0.80, H * 0.18);
    ctx.fillStyle = '#14181f';
    ctx.fillText('Dry Plot', W * 0.72, H * 0.52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Irrigated', W * 0.25, H * 0.72);
  }
  ctx.restore();
  return { avg, cells: show10m ? 400 : 1 };
}

export function drawTwelvePassTimeline(canvas, eventDay = 48) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const days = [12, 24, 36, 48, 60, 72, 84, 96, 108, 120];
  const coh = days.map((d) => {
    const dist = Math.abs(d - eventDay);
    if (dist <= 6) return 0.17;
    if (dist <= 18) return 0.30;
    return 0.66 - 0.12 * Math.sin(d / 35);
  });
  const hhhh = days.map((d) => {
    const pulse = Math.exp(-Math.pow((d - eventDay) / 22, 2));
    return -13.0 + 4.8 * pulse;
  });

  const padL = 48, padR = 20, padT = 28, padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();
  }

  const ex = padL + ((eventDay - 12) / 108) * plotW;
  ctx.fillStyle = 'rgba(185, 28, 28, 0.10)';
  ctx.fillRect(ex - 16, padT, 32, plotH);

  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  days.forEach((d, i) => {
    const x = padL + ((d - 12) / 108) * plotW;
    const y = padT + plotH * (1 - (hhhh[i] + 16) / 10);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  days.forEach((d, i) => {
    const x = padL + ((d - 12) / 108) * plotW;
    const y = padT + plotH * (1 - coh[i]);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  days.forEach((d, i) => {
    const x = padL + ((d - 12) / 108) * plotW;
    const yh = padT + plotH * (1 - (hhhh[i] + 16) / 10);
    const yc = padT + plotH * (1 - coh[i]);
    ctx.fillStyle = '#0f766e';
    ctx.beginPath(); ctx.arc(x, yh, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.arc(x, yc, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4b5563';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`D${d}`, x, H - 12);
  });

  ctx.fillStyle = '#0f766e';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('● Radar bounce (wetting/flooding)', padL, 16);
  ctx.fillStyle = '#d97706';
  ctx.fillText('● 12-day stillness (drops on plough/flood/harvest)', padL + 205, 16);

  const sortedCoh = [...coh].sort((a, b) => a - b);
  const medCoh = (sortedCoh[4] + sortedCoh[5]) / 2;
  const minCoh = sortedCoh[0];
  const meanH = hhhh.reduce((a, b) => a + b, 0) / hhhh.length;
  return { meanHhhhDb: meanH, medianCoh: medCoh, minCoh };
}

/**
 * Interactive 3D Perspective Earth-Patch Tile-Boundary Stack & Wave Penetration Visualizer.
 * Supports mouse/touch drag-to-orbit yaw & pitch, layer toggles, and smooth snapping animation.
 */
export function create3DTileBoundaryStackSim(canvas, getState) {
  const ctx = canvas.getContext('2d');
  let rafId = 0;
  let yaw = 0.62;
  let pitch = 0.56;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let tick = 0;

  const onDown = (e) => {
    dragging = true;
    const pt = e.touches ? e.touches[0] : e;
    lastX = pt.clientX;
    lastY = pt.clientY;
  };
  const onMove = (e) => {
    if (!dragging) return;
    const pt = e.touches ? e.touches[0] : e;
    yaw += (pt.clientX - lastX) * 0.008;
    pitch = Math.max(0.22, Math.min(1.25, pitch + (pt.clientY - lastY) * 0.007));
    lastX = pt.clientX;
    lastY = pt.clientY;
  };
  const onUp = () => {
    dragging = false;
  };

  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: true });
  window.addEventListener('touchend', onUp);

  const N = 10;
  // Deterministic 3D relief grid (valley + hill + paddy basin + road ridge)
  const elev = [];
  for (let r = 0; r <= N; r++) {
    const row = [];
    for (let c = 0; c <= N; c++) {
      const nx = (c / N) * 2 - 1;
      const ny = (r / N) * 2 - 1;
      const hill = 0.42 * Math.exp(-((nx + 0.55) ** 2 + (ny + 0.45) ** 2) * 3.0);
      const valley = -0.22 * Math.exp(-((nx - 0.35) ** 2 + (ny - 0.25) ** 2) * 4.5);
      row.push(hill + valley);
    }
    elev.push(row);
  }

  function project(x, y, z, W, H, scale) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const rx = x * cy - y * sy;
    const ry = x * sy + y * cy;
    const rz = z;
    const py = ry * cp - rz * sp;
    const pz = ry * sp + rz * cp;
    const fov = 4.2;
    const k = fov / (fov + pz * 0.35);
    return {
      sx: W * 0.5 + rx * scale * k,
      sy: H * 0.57 + py * scale * k,
      depth: pz,
    };
  }

  function frame() {
    const st = getState();
    const autoSpin = st.autoSpin ?? true;
    const exploded = Math.max(0, Math.min(1, st.explode ?? 0.65));
    const showLband = st.showLband ?? true;
    const showTerrain = st.showTerrain ?? true;
    const showThermal = st.showThermal ?? true;
    const showTraffic = st.showTraffic ?? true;
    const iccProjected = st.iccProjected ?? true;
    const monsoonCloud = st.monsoonCloud ?? true;

    if (autoSpin && !dragging) {
      yaw += 0.0045;
    }
    tick += 1;

    const W = canvas.width;
    const H = canvas.height;
    const scale = Math.min(W, H) * 0.27;
    ctx.clearRect(0, 0, W, H);

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const zBase = -0.68;
    const gap = 0.14 + exploded * 0.34;

    // Helper to draw a flat or relieved 3D mesh slab
    const drawLayerMesh = (zOffset, useRelief, cellStyle, borderColor, labelText) => {
      const cells = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const x0 = (c / N) * 2 - 1;
          const x1 = ((c + 1) / N) * 2 - 1;
          const y0 = (r / N) * 2 - 1;
          const y1 = ((r + 1) / N) * 2 - 1;
          const e00 = useRelief ? elev[r][c] : 0;
          const e10 = useRelief ? elev[r][c + 1] : 0;
          const e11 = useRelief ? elev[r + 1][c + 1] : 0;
          const e01 = useRelief ? elev[r + 1][c] : 0;
          const p00 = project(x0, y0, zOffset + e00, W, H, scale);
          const p10 = project(x1, y0, zOffset + e10, W, H, scale);
          const p11 = project(x1, y1, zOffset + e11, W, H, scale);
          const p01 = project(x0, y1, zOffset + e01, W, H, scale);
          const avgDepth = (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25;
          cells.push({ r, c, pts: [p00, p10, p11, p01], depth: avgDepth, e: (e00 + e10 + e11 + e01) * 0.25 });
        }
      }
      cells.sort((a, b) => b.depth - a.depth);
      for (const cell of cells) {
        const fill = cellStyle(cell.r, cell.c, cell.e);
        if (!fill) continue;
        ctx.fillStyle = fill;
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(cell.pts[0].sx, cell.pts[0].sy);
        ctx.lineTo(cell.pts[1].sx, cell.pts[1].sy);
        ctx.lineTo(cell.pts[2].sx, cell.pts[2].sy);
        ctx.lineTo(cell.pts[3].sx, cell.pts[3].sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Side badge
      const anchor = project(1.18, 0.0, zOffset, W, H, scale);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.1;
      const tw = ctx.measureText(labelText).width + 16;
      const bx = Math.min(W - tw - 8, Math.max(8, anchor.sx - 6));
      const by = Math.min(H - 28, Math.max(20, anchor.sy - 10));
      ctx.fillRect(bx, by, tw, 20);
      ctx.strokeRect(bx, by, tw, 20);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10.5px "Noto Sans Devanagari", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(labelText, bx + 8, by + 13.5);
    };

    // Layer 0 (Bottom): Frozen TESSERA v2.0 128-D 10 m UTM Substrate
    drawLayerMesh(
      zBase,
      false,
      (r, c) => {
        const hue = 205 + ((r * 7 + c * 11) % 30);
        return `hsla(${hue}, 58%, 36%, 0.88)`;
      },
      'rgba(147, 197, 253, 0.45)',
      'Frozen TESSERA 10 m Base Map (128 numbers)',
    );

    let layerLevel = 1;
    if (showTerrain) {
      drawLayerMesh(
        zBase + gap * layerLevel,
        true,
        (r, c, e) => {
          const f = Math.max(0, Math.min(1, (e + 0.25) / 0.7));
          const rr = Math.round(20 + 180 * f);
          const gg = Math.round(130 + 60 * (1 - Math.abs(f - 0.5)));
          const bb = Math.round(115 * (1 - f) + 50);
          return `rgba(${rr},${gg},${bb},0.84)`;
        },
        'rgba(110, 231, 183, 0.5)',
        '30 m Hill Slope & Drainage (ICC 0.16)',
      );
      layerLevel += 1;
    }

    if (showLband) {
      drawLayerMesh(
        zBase + gap * layerLevel,
        false,
        (r, c) => {
          const wet = r >= 4 && r <= 8 && c >= 4 && c <= 8;
          const pulse = 0.5 + 0.5 * Math.sin(tick * 0.06 + (r + c) * 0.4);
          return wet
            ? `rgba(15, 118, 110, ${(0.72 + 0.2 * pulse).toFixed(2)})`
            : 'rgba(20, 184, 166, 0.28)';
        },
        'rgba(45, 212, 191, 0.65)',
        '24.2 cm L-Band Radar (NISAR & ALOS)',
      );
      layerLevel += 1;
    }

    if (showThermal) {
      drawLayerMesh(
        zBase + gap * layerLevel,
        false,
        (r, c) => {
          const coolPatch = r >= 5 && r <= 8 && c >= 5 && c <= 8;
          if (iccProjected) {
            return coolPatch ? 'rgba(56, 189, 248, 0.78)' : 'rgba(251, 191, 36, 0.36)';
          }
          // Unprojected regional Kelvin tint hides local patch contrast
          return 'rgba(245, 158, 11, 0.62)';
        },
        'rgba(251, 191, 36, 0.68)',
        iccProjected ? 'Landsat Thermal — Local Cooling (Centred)' : 'Landsat Thermal — Raw Regional Heat',
      );
      layerLevel += 1;
    }

    if (showTraffic) {
      drawLayerMesh(
        zBase + gap * layerLevel,
        false,
        (r, c) => {
          const isRoad = r === 3 || c === 6;
          return isRoad ? 'rgba(167, 139, 250, 0.90)' : 'rgba(139, 92, 246, 0.12)';
        },
        'rgba(196, 181, 253, 0.55)',
        'OpenStreetMap Roads & Rail Corridors',
      );
      layerLevel += 1;
    }

    // Animated L-band wave beam penetrating monsoon cloud deck down to 10 m grid
    const zTop = zBase + gap * Math.max(layerLevel, 2) + 0.42;
    if (monsoonCloud) {
      const cCenter = project(-0.1, -0.1, zTop - 0.16, W, H, scale);
      ctx.save();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.76)';
      for (const [dx, dy, rad] of [[-46, 0, 22], [-18, -10, 28], [16, -6, 26], [44, 2, 21]]) {
        ctx.beginPath();
        ctx.arc(cCenter.sx + dx, cCenter.sy + dy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Monsoon Cloud Deck (0-S2 Blackout)', cCenter.sx, cCenter.sy + 4);
      ctx.restore();
    }

    // Animated wave from top satellite down to wet patch
    const pSat = project(0.15, 0.15, zTop + 0.35, W, H, scale);
    const pGnd = project(0.15, 0.15, zBase + 0.04, W, H, scale);
    ctx.save();
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const f = i / 40;
      const sx = pSat.sx + (pGnd.sx - pSat.sx) * f + Math.sin(f * Math.PI * 7 - tick * 0.18) * 6;
      const sy = pSat.sy + (pGnd.sy - pSat.sy) * f;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    // Vertical 10 m integer UTM alignment rails at corners
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const bot = project(cx, cy, zBase, W, H, scale);
      const top = project(cx, cy, zBase + gap * Math.max(1, layerLevel - 1), W, H, scale);
      ctx.beginPath();
      ctx.moveTo(bot.sx, bot.sy);
      ctx.lineTo(top.sx, top.sy);
      ctx.stroke();
    }
    ctx.restore();

    // Footer hint
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px "Noto Sans Devanagari", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Drag or touch to rotate 3D stack · Slide left to snap onto 10 m grid', 12, H - 10, W - 24);

    rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(rafId);
    canvas.removeEventListener('mousedown', onDown);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    canvas.removeEventListener('touchstart', onDown);
    window.removeEventListener('touchmove', onMove);
    window.removeEventListener('touchend', onUp);
  };
}

/**
 * Interactive 3D High-Dimensional Embedding Morph Visualizer (TESSERA Alone <-> TESSERA + GeoPlugin).
 * Renders real verified multi-landscape pixel PCA coordinates with drag-to-rotate 3D axes.
 */
export function create3DEmbeddingMorphSim(canvas, getState) {
  const ctx = canvas.getContext('2d');
  let rafId = 0;
  let yaw = 0.55;
  let pitch = 0.35;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const onDown = (e) => {
    dragging = true;
    const pt = e.touches ? e.touches[0] : e;
    lastX = pt.clientX;
    lastY = pt.clientY;
  };
  const onMove = (e) => {
    if (!dragging) return;
    const pt = e.touches ? e.touches[0] : e;
    yaw += (pt.clientX - lastX) * 0.008;
    pitch = Math.max(-1.1, Math.min(1.1, pitch + (pt.clientY - lastY) * 0.007));
    lastX = pt.clientX;
    lastY = pt.clientY;
  };
  const onUp = () => {
    dragging = false;
  };

  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: true });
  window.addEventListener('touchend', onUp);

  const CLASS_PALETTE = {
    'Tree Cover': '#10b981',
    'Shrubland': '#84cc16',
    'Grassland': '#facc15',
    'Cropland': '#f59e0b',
    'Built-up': '#ef4444',
    'Bare / Sparse': '#a8a29e',
    'Permanent Water': '#38bdf8',
    'Seasonal Water': '#fbbf24',
    'Dry Land': '#94a3b8',
    'Herbaceous Wetland': '#a78bfa',
    'Mangroves': '#14b8a6',
  };

  function project3d(x, y, z, W, H, scale) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const rx = x * cy - z * sy;
    const rz = x * sy + z * cy;
    const ry = y * cp - rz * sp;
    const depth = y * sp + rz * cp;
    const k = 4.0 / (4.0 + depth * 0.45);
    return {
      sx: W * 0.5 + rx * scale * k,
      sy: H * 0.52 - ry * scale * k,
      depth,
      k,
    };
  }

  function frame() {
    const st = getState();
    const points = st.points || [];
    const morph = Math.max(0, Math.min(1, st.morph ?? 1.0));
    const autoSpin = st.autoSpin ?? true;
    const regimeLabel = st.regimeLabel || '0-S2 Monsoon Cloud Blackout';

    if (autoSpin && !dragging) {
      yaw += 0.004;
    }

    const W = canvas.width;
    const H = canvas.height;
    const scale = Math.min(W, H) * 0.28;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);

    // Draw subtle 3D axis tripod
    const origin = project3d(0, 0, 0, W, H, scale);
    const axes = [
      { v: [1.3, 0, 0], lbl: 'PC1' },
      { v: [0, 1.3, 0], lbl: 'PC2' },
      { v: [0, 0, 1.3], lbl: 'PC3' },
    ];
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 1.1;
    for (const ax of axes) {
      const tip = project3d(ax.v[0], ax.v[1], ax.v[2], W, H, scale);
      ctx.beginPath();
      ctx.moveTo(origin.sx, origin.sy);
      ctx.lineTo(tip.sx, tip.sy);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(ax.lbl, tip.sx + 4, tip.sy + 3);
    }

    const rendered = points.map((pt) => {
      const bx = pt.base[0];
      const by = pt.base[1];
      const bz = pt.base[2];
      const fx = pt.fused[0];
      const fy = pt.fused[1];
      const fz = pt.fused[2];
      const x = bx * (1 - morph) + fx * morph;
      const y = by * (1 - morph) + fy * morph;
      const z = bz * (1 - morph) + fz * morph;
      const proj = project3d(x, y, z, W, H, scale);
      return {
        ...proj,
        color: pt.color || CLASS_PALETTE[pt.label] || '#38bdf8',
        dimmed: Boolean(pt.dimmed),
      };
    });
    rendered.sort((a, b) => b.depth - a.depth);

    for (const p of rendered) {
      const rad = p.dimmed ? Math.max(1.5, 2.3 * p.k) : Math.max(2.5, 4.3 * p.k);
      ctx.fillStyle = p.dimmed ? '#475569' : p.color;
      ctx.globalAlpha = p.dimmed ? 0.14 : Math.max(0.38, Math.min(0.96, 0.88 - p.depth * 0.14));
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11.5px system-ui, "Noto Sans Devanagari", sans-serif';
    ctx.textAlign = 'left';
    const stateDesc =
      morph < 0.05
        ? 'TESSERA v2.0 Alone (0% Plugins)'
        : morph > 0.95
          ? 'TESSERA v2.0 + ICC-Projected GeoPlugins (100%)'
          : `Morphing Embedding Space: ${Math.round(morph * 100)}% GeoPlugin Weight`;
    ctx.fillText(regimeLabel, 12, 18, W - 24);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10.5px system-ui, "Noto Sans Devanagari", sans-serif';
    ctx.fillText(stateDesc, 12, 33, W - 24);

    const activeCount = points.filter((pt) => !pt.dimmed).length;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10.5px system-ui, "Noto Sans Devanagari", sans-serif';
    ctx.fillText(
      st.footerNote || `Real verified pixels (${activeCount}/${points.length} active) · Drag to rotate 3D cloud`,
      12,
      H - 10,
      W - 24,
    );

    rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(rafId);
    canvas.removeEventListener('mousedown', onDown);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    canvas.removeEventListener('touchstart', onDown);
    window.removeEventListener('touchmove', onMove);
    window.removeEventListener('touchend', onUp);
  };
}
