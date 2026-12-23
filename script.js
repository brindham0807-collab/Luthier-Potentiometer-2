/* ==========================================================================
   G0554: Luthier Potentiometer — Core Game Setup & Canvas Engine (Phase 1)
   Vanilla JavaScript | Zero frameworks | Pure HTML5 Canvas 2D + Web Audio API
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     CONSTANTS & CONFIGURATION
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = 'g0554_luthier_settings_v1';
  const TOTAL_LAPS = 3;
  const LOADER_ARC_LENGTH = 339.29; // 270° arc at r=72
  const SPEEDO_ARC_LENGTH = 198.0;  // 270° arc at r=42

  const DEFAULT_SETTINGS = Object.freeze({
    audioEnabled: true,
    volume: 70,
    fxEnabled: true,
    showFps: false,
    trackId: 'rosewood'
  });

  /**
   * Parametric closed-loop track blueprints sampled via Catmull-Rom splines.
   * Coordinates live in normalized world units centered around (0, 0).
   */
  const TRACKS = [
    {
      id: 'rosewood',
      level: 1,
      name: 'Rosewood Oval',
      difficulty: 'EASY',
      lengthLabel: '1.8 KM',
      trackWidth: 164,
      description: 'Sweeping varnished bends ideal for dialing in smooth throttle curves.',
      accent: '#d89b3c',
      voltageColor: '#f4c872',
      surface: '#2a221c',
      controlPoints: [
        [-420, -250], [0, -290], [430, -240],
        [560, 0], [420, 250], [40, 260],
        [-380, 270], [-560, 40]
      ]
    },
    {
      id: 'spruce',
      level: 2,
      name: 'Spruce Switchback',
      difficulty: 'MEDIUM',
      lengthLabel: '2.4 KM',
      trackWidth: 148,
      description: 'Rhythmic S-curves inspired by acoustic bracing and crisp fret spacing.',
      accent: '#4fb08d',
      voltageColor: '#72e6bc',
      surface: '#25211d',
      controlPoints: [
        [-520, -260], [-140, -320], [180, -140],
        [490, -280], [640, 30], [400, 260],
        [120, 120], [-160, 320], [-520, 220],
        [-640, -40]
      ]
    },
    {
      id: 'brass',
      level: 3,
      name: 'Brass Meridian',
      difficulty: 'HARD',
      lengthLabel: '2.9 KM',
      trackWidth: 138,
      description: 'Tight hairpin chicanes linked by long flat-out copper straights.',
      accent: '#c86d3b',
      voltageColor: '#ff9d66',
      surface: '#221c18',
      controlPoints: [
        [-580, -260], [-180, -360], [280, -340],
        [660, -180], [580, 80], [220, 40],
        [420, 310], [40, 370], [-220, 160],
        [-560, 280], [-720, 0]
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     MATH UTILITIES
     ------------------------------------------------------------------------ */
  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function normalizeAngle(angle) {
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    return angle;
  }

  function formatRaceTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '--:--.--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const hundredths = Math.floor((seconds % 1) * 100);
    return (
      String(mins).padStart(2, '0') + ':' +
      String(secs).padStart(2, '0') + '.' +
      String(hundredths).padStart(2, '0')
    );
  }

  /* ------------------------------------------------------------------------
     SAFE LOCAL STORAGE SERVICE
     ------------------------------------------------------------------------ */
  const StorageService = {
    load() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        const parsed = JSON.parse(raw);
        return {
          audioEnabled: typeof parsed.audioEnabled === 'boolean' ? parsed.audioEnabled : DEFAULT_SETTINGS.audioEnabled,
          volume: typeof parsed.volume === 'number' ? clamp(parsed.volume, 0, 100) : DEFAULT_SETTINGS.volume,
          fxEnabled: typeof parsed.fxEnabled === 'boolean' ? parsed.fxEnabled : DEFAULT_SETTINGS.fxEnabled,
          showFps: typeof parsed.showFps === 'boolean' ? parsed.showFps : DEFAULT_SETTINGS.showFps,
          trackId: TRACKS.some((t) => t.id === parsed.trackId) ? parsed.trackId : DEFAULT_SETTINGS.trackId
        };
      } catch (_err) {
        return { ...DEFAULT_SETTINGS };
      }
    },
    save(settings) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch (_err) {
        // Ignore storage quota or privacy-mode restrictions gracefully.
      }
    }
  };

  /* ------------------------------------------------------------------------
     LIGHTWEIGHT WEB AUDIO ENGINE (NO EXTERNAL AUDIO FILES REQUIRED)
     ------------------------------------------------------------------------ */
  class AudioEngine {
    constructor(getSettings) {
      this.getSettings = getSettings;
      this.ctx = null;
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch (_err) {
        return null;
      }
      return this.ctx;
    }

    playTone(freq, duration, type, gainScale) {
      const settings = this.getSettings();
      if (!settings.audioEnabled || settings.volume <= 0) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const peak = (settings.volume / 100) * (gainScale || 0.08);

      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.68), now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    click() {
      this.playTone(520, 0.055, 'triangle', 0.07);
    }

    confirm() {
      this.playTone(440, 0.09, 'sine', 0.09);
      window.setTimeout(() => this.playTone(660, 0.14, 'triangle', 0.07), 55);
    }

    lapChime() {
      this.playTone(523.25, 0.12, 'triangle', 0.09);
      window.setTimeout(() => this.playTone(659.25, 0.14, 'triangle', 0.08), 80);
      window.setTimeout(() => this.playTone(783.99, 0.22, 'sine', 0.08), 160);
    }
  }

  /* ------------------------------------------------------------------------
     TRACK GEOMETRY (CATMULL-ROM CLOSED SPLINE) & RENDERER
     ------------------------------------------------------------------------ */
  class Track {
    constructor(blueprint) {
      this.id = blueprint.id;
      this.level = blueprint.level || 1;
      this.name = blueprint.name;
      this.difficulty = blueprint.difficulty;
      this.lengthLabel = blueprint.lengthLabel;
      this.trackWidth = blueprint.trackWidth;
      this.description = blueprint.description;
      this.accent = blueprint.accent;
      this.voltageColor = blueprint.voltageColor || blueprint.accent;
      this.surface = blueprint.surface;
      this.samples = this.buildSpline(blueprint.controlPoints, 28);
      this.totalLength = 0;
      this.bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
      this.computeMetrics();
    }

    buildSpline(points, subdivisions) {
      const n = points.length;
      const out = [];
      for (let i = 0; i < n; i++) {
        const p0 = points[(i - 1 + n) % n];
        const p1 = points[i];
        const p2 = points[(i + 1) % n];
        const p3 = points[(i + 2) % n];

        for (let s = 0; s < subdivisions; s++) {
          const t = s / subdivisions;
          const t2 = t * t;
          const t3 = t2 * t;
          const x = 0.5 * (
            (2 * p1[0]) +
            (-p0[0] + p2[0]) * t +
            (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
            (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
          );
          const y = 0.5 * (
            (2 * p1[1]) +
            (-p0[1] + p2[1]) * t +
            (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
            (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
          );
          out.push({ x, y, tx: 1, ty: 0, nx: 0, ny: 1, s: 0 });
        }
      }
      return out;
    }

    computeMetrics() {
      const pts = this.samples;
      const n = pts.length;
      let acc = 0;

      for (let i = 0; i < n; i++) {
        const prev = pts[(i - 1 + n) % n];
        const curr = pts[i];
        const next = pts[(i + 1) % n];

        if (i > 0) {
          acc += Math.hypot(curr.x - prev.x, curr.y - prev.y);
        }
        curr.s = acc;

        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        curr.tx = dx / len;
        curr.ty = dy / len;
        curr.nx = -curr.ty;
        curr.ny = curr.tx;

        if (curr.x < this.bounds.minX) this.bounds.minX = curr.x;
        if (curr.x > this.bounds.maxX) this.bounds.maxX = curr.x;
        if (curr.y < this.bounds.minY) this.bounds.minY = curr.y;
        if (curr.y > this.bounds.maxY) this.bounds.maxY = curr.y;
      }

      const closing = Math.hypot(pts[0].x - pts[n - 1].x, pts[0].y - pts[n - 1].y);
      this.totalLength = acc + closing;
    }

    sampleAtDistance(distance) {
      const d = ((distance % this.totalLength) + this.totalLength) % this.totalLength;
      const pts = this.samples;
      let lo = 0;
      let hi = pts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (pts[mid].s <= d) lo = mid;
        else hi = mid - 1;
      }
      const a = pts[lo];
      const b = pts[(lo + 1) % pts.length];
      const segLen = lo === pts.length - 1 ? this.totalLength - a.s : b.s - a.s;
      const t = segLen > 0 ? clamp((d - a.s) / segLen, 0, 1) : 0;
      const tx = lerp(a.tx, b.tx, t);
      const ty = lerp(a.ty, b.ty, t);
      const tLen = Math.hypot(tx, ty) || 1;
      return {
        x: lerp(a.x, b.x, t),
        y: lerp(a.y, b.y, t),
        tx: tx / tLen,
        ty: ty / tLen,
        nx: -ty / tLen,
        ny: tx / tLen,
        angle: Math.atan2(ty, tx),
        index: lo
      };
    }

    findClosestSample(x, y) {
      const pts = this.samples;
      let bestIdx = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const dx = x - pts[i].x;
        const dy = y - pts[i].y;
        const distSq = dx * dx + dy * dy;
        if (distSq < bestDistSq) {
          bestDistSq = distSq;
          bestIdx = i;
        }
      }
      return {
        index: bestIdx,
        sample: pts[bestIdx],
        dist: Math.sqrt(bestDistSq),
        progress: pts[bestIdx].s / this.totalLength
      };
    }

    tracePath(ctx) {
      const pts = this.samples;
      if (!pts.length) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
    }

    renderWorld(ctx, timeSec) {
      const w = this.trackWidth;
      const centerX = (this.bounds.minX + this.bounds.maxX) * 0.5;
      const centerY = (this.bounds.minY + this.bounds.maxY) * 0.5;

      // Subtle luthier acoustic rosette compass inlay centered on the blueprint
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(timeSec * 0.015);
      ctx.strokeStyle = 'rgba(216, 155, 60, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 140, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([6, 10]);
      ctx.strokeStyle = 'rgba(216, 155, 60, 0.11)';
      ctx.beginPath();
      ctx.arc(0, 0, 118, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 124, Math.sin(a) * 124);
        ctx.lineTo(Math.cos(a) * 150, Math.sin(a) * 150);
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(244, 200, 114, 0.2)' : 'rgba(216, 155, 60, 0.09)';
        ctx.stroke();
      }
      ctx.restore();

      // Drop shadow under track bed
      ctx.save();
      ctx.translate(0, 12);
      this.tracePath(ctx);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = w + 40;
      ctx.stroke();
      ctx.restore();

      // Outer mahogany workbench shoulder
      this.tracePath(ctx);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#362317';
      ctx.lineWidth = w + 32;
      ctx.stroke();

      // Brushed brass barrier trim
      this.tracePath(ctx);
      ctx.strokeStyle = '#9c6e29';
      ctx.lineWidth = w + 14;
      ctx.stroke();

      // Animated curb ticks (fretboard marker feel)
      this.tracePath(ctx);
      ctx.strokeStyle = '#1b140f';
      ctx.lineWidth = w + 6;
      ctx.stroke();

      ctx.save();
      this.tracePath(ctx);
      ctx.setLineDash([22, 22]);
      ctx.strokeStyle = this.accent;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = w + 6;
      ctx.stroke();
      ctx.restore();

      // Main dark ebony asphalt surface
      this.tracePath(ctx);
      ctx.strokeStyle = this.surface;
      ctx.lineWidth = w - 6;
      ctx.stroke();

      // Subtle inner racing groove
      this.tracePath(ctx);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.lineWidth = w * 0.48;
      ctx.stroke();

      // Centerline dashed copper trace
      ctx.save();
      this.tracePath(ctx);
      ctx.setLineDash([20, 26]);
      ctx.strokeStyle = 'rgba(241, 228, 204, 0.2)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Start / Finish Fret-Line Gantry
      const start = this.samples[0];
      const angle = Math.atan2(start.ty, start.tx);
      ctx.save();
      ctx.translate(start.x, start.y);
      ctx.rotate(angle);

      const half = (w - 8) * 0.5;
      const rows = 2;
      const cols = 10;
      const cellW = 11;
      const cellH = (half * 2) / cols;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isLight = (r + c) % 2 === 0;
          ctx.fillStyle = isLight ? 'rgba(241, 228, 204, 0.92)' : 'rgba(20, 14, 10, 0.92)';
          ctx.fillRect(-cellW + r * cellW, -half + c * cellH, cellW, cellH);
        }
      }

      // Twin brass gantry posts
      ctx.fillStyle = '#d89b3c';
      ctx.fillRect(-6, -half - 18, 12, 14);
      ctx.fillRect(-6, half + 4, 12, 14);
      ctx.restore();
    }

    renderMiniMap(canvas) {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 220;
      const ch = canvas.clientHeight || 110;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.clearRect(0, 0, cw, ch);

      // Subtle blueprint grid
      ctx.strokeStyle = 'rgba(216, 155, 60, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 20; x < cw; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, ch);
        ctx.stroke();
      }
      for (let y = 20; y < ch; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cw, y);
        ctx.stroke();
      }

      const bw = this.bounds.maxX - this.bounds.minX;
      const bh = this.bounds.maxY - this.bounds.minY;
      const pad = 20;
      const scale = Math.min((cw - pad * 2) / bw, (ch - pad * 2) / bh);
      const ox = cw * 0.5 - ((this.bounds.minX + this.bounds.maxX) * 0.5) * scale;
      const oy = ch * 0.5 - ((this.bounds.minY + this.bounds.maxY) * 0.5) * scale;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      this.tracePath(ctx);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(241, 228, 204, 0.16)';
      ctx.lineWidth = 14 / scale;
      ctx.stroke();

      this.tracePath(ctx);
      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 3.5 / scale;
      ctx.stroke();

      // Start line marker dot
      ctx.fillStyle = '#f4c872';
      ctx.beginPath();
      ctx.arc(this.samples[0].x, this.samples[0].y, 4.5 / scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     VEHICLE ENTITY (SHARED BY PLAYER PROTOTYPE & MENU PREVIEW AI)
     ------------------------------------------------------------------------ */
  class Vehicle {
    constructor(options) {
      this.x = options.x || 0;
      this.y = options.y || 0;
      this.angle = options.angle || 0;
      this.speed = 0;
      this.steer = 0;
      this.bodyColor = options.bodyColor || '#c86d3b';
      this.stripeColor = options.stripeColor || '#f4c872';
      this.length = 48;
      this.width = 25;
      this.isPlayer = Boolean(options.isPlayer);
      this.maxSpeed = options.maxSpeed || 460;
      this.accel = options.accel || 390;
      this.braking = options.braking || 520;
      this.drifting = false;
      this.distanceOnSpline = options.distanceOnSpline || 0;
      this.laneOffset = options.laneOffset || 0;
      this.cruiseSpeed = options.cruiseSpeed || 240;
      this.lastProgress = 0;
      this.trail = [];
    }

    pushTrailPoint() {
      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      this.trail.push({
        x: this.x - cos * (this.length * 0.48),
        y: this.y - sin * (this.length * 0.48)
      });
      if (this.trail.length > 18) this.trail.shift();
    }

    resetToTrack(track, laneOffset) {
      const start = track.sampleAtDistance(0);
      this.x = start.x - start.tx * 28 + start.nx * (laneOffset || 0);
      this.y = start.y - start.ty * 28 + start.ny * (laneOffset || 0);
      this.angle = start.angle;
      this.speed = 0;
      this.steer = 0;
      this.drifting = false;
      this.lastProgress = 0.96;
      this.trail.length = 0;
    }

    updatePlayer(dt, input, track) {
      const throttle = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const handbrake = input.drift;

      // Off-track damping so the car feels grounded on the circuit
      const nearest = track.findClosestSample(this.x, this.y);
      const onTrack = nearest.dist <= track.trackWidth * 0.56;
      const surfaceGrip = onTrack ? 1.0 : 0.62;
      const surfaceDrag = onTrack ? 1.15 : 2.9;

      if (throttle > 0) {
        this.speed += this.accel * surfaceGrip * dt;
      } else if (throttle < 0) {
        if (this.speed > 20) {
          this.speed -= this.braking * dt;
        } else {
          this.speed -= this.accel * 0.55 * dt;
        }
      } else {
        this.speed -= this.speed * Math.min(1, surfaceDrag * dt);
      }

      if (handbrake && Math.abs(this.speed) > 40) {
        this.speed -= Math.sign(this.speed) * 185 * dt;
        this.drifting = Math.abs(steerInput) > 0 && Math.abs(this.speed) > 105;
      } else {
        this.drifting = false;
      }

      const maxForward = onTrack ? this.maxSpeed : this.maxSpeed * 0.58;
      this.speed = clamp(this.speed, -150, maxForward);

      if (Math.abs(this.speed) < 3 && throttle === 0) {
        this.speed = 0;
      }

      // Smooth steering response scaled by velocity
      const targetSteer = steerInput * (this.drifting ? 1.38 : 1.0);
      this.steer = lerp(this.steer, targetSteer, Math.min(1, dt * 11));

      const speedFactor = clamp(Math.abs(this.speed) / 140, 0, 1);
      const reverseDir = this.speed >= 0 ? 1 : -1;
      const turnRate = (this.drifting ? 3.15 : 2.45) * speedFactor;
      this.angle = normalizeAngle(this.angle + this.steer * turnRate * reverseDir * dt);

      this.x += Math.cos(this.angle) * this.speed * dt;
      this.y += Math.sin(this.angle) * this.speed * dt;

      // Soft outer boundary containment so player can't drive off into infinity
      const maxOffset = track.trackWidth * 0.5 + 110;
      if (nearest.dist > maxOffset) {
        const pushX = (this.x - nearest.sample.x) / nearest.dist;
        const pushY = (this.y - nearest.sample.y) / nearest.dist;
        this.x = nearest.sample.x + pushX * maxOffset;
        this.y = nearest.sample.y + pushY * maxOffset;
        this.speed *= 0.85;
      }

      return nearest;
    }

    updateAutopilot(dt, track) {
      this.distanceOnSpline = (this.distanceOnSpline + this.cruiseSpeed * dt) % track.totalLength;
      const sample = track.sampleAtDistance(this.distanceOnSpline);
      const targetX = sample.x + sample.nx * this.laneOffset;
      const targetY = sample.y + sample.ny * this.laneOffset;
      const prevAngle = this.angle;
      const targetAngle = Math.atan2(targetY - this.y, targetX - this.x);
      this.angle = prevAngle + normalizeAngle(targetAngle - prevAngle) * Math.min(1, dt * 10);
      this.x = targetX;
      this.y = targetY;
      this.speed = this.cruiseSpeed;
      this.drifting = false;
    }

    render(ctx, fxEnabled) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      const hl = this.length * 0.5;
      const hw = this.width * 0.5;

      // Ambient warm headlight cone
      if (fxEnabled) {
        const cone = ctx.createRadialGradient(hl, 0, 2, hl + 48, 0, 74);
        cone.addColorStop(0, 'rgba(255, 229, 166, 0.24)');
        cone.addColorStop(1, 'rgba(255, 229, 166, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(hl - 2, -hw + 2);
        ctx.lineTo(hl + 92, -hw - 26);
        ctx.lineTo(hl + 92, hw + 26);
        ctx.lineTo(hl - 2, hw - 2);
        ctx.closePath();
        ctx.fill();
      }

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.roundRect(-hl + 3, -hw + 4, this.length, this.width, 7);
      ctx.fill();

      // Tires
      ctx.fillStyle = '#0e0a08';
      ctx.fillRect(-hl + 6, -hw - 2, 12, 4);
      ctx.fillRect(-hl + 6, hw - 2, 12, 4);
      ctx.fillRect(hl - 16, -hw - 2, 12, 4);
      ctx.fillRect(hl - 16, hw - 2, 12, 4);

      // Chassis body (varnished luthier finish)
      ctx.fillStyle = this.bodyColor;
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-hl, -hw, this.length, this.width, 7);
      ctx.fill();
      ctx.stroke();

      // Center brass racing stripe
      ctx.fillStyle = this.stripeColor;
      ctx.fillRect(-hl + 2, -2.5, this.length - 4, 5);

      // Cockpit canopy
      ctx.fillStyle = '#14100d';
      ctx.beginPath();
      ctx.roundRect(-8, -hw + 4.5, 20, this.width - 9, 4);
      ctx.fill();

      // Brass windshield glint
      ctx.strokeStyle = 'rgba(244, 200, 114, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(8, -hw + 6);
      ctx.lineTo(11, 0);
      ctx.lineTo(8, hw - 6);
      ctx.stroke();

      // Headlights & Taillights
      ctx.fillStyle = '#fff0c9';
      ctx.fillRect(hl - 2.5, -hw + 3, 2.5, 5);
      ctx.fillRect(hl - 2.5, hw - 8, 2.5, 5);

      ctx.fillStyle = '#e0523c';
      ctx.fillRect(-hl, -hw + 3, 2.2, 5);
      ctx.fillRect(-hl, hw - 8, 2.2, 5);

      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     MAIN GAME ENGINE & STATE CONTROLLER
     ------------------------------------------------------------------------ */
  class LuthierGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.shell = document.getElementById('game-shell');

      this.settings = StorageService.load();
      this.audio = new AudioEngine(() => this.settings);

      this.tracks = TRACKS.map((bp) => new Track(bp));
      this.activeTrack = this.getTrackById(this.settings.trackId);

      // Game states: 'loading' | 'menu' | 'racing' | 'paused' | 'standby'
      this.state = 'loading';
      this.activeModalId = null;

      // Timing & FPS
      this.rafId = 0;
      this.lastFrameTime = 0;
      this.elapsed = 0;
      this.fpsFrames = 0;
      this.fpsAccum = 0;
      this.currentFps = 60;

      // Camera & viewport
      this.viewW = 1280;
      this.viewH = 720;
      this.camX = 0;
      this.camY = 0;
      this.camZoom = 1;

      // Input state
      this.input = { up: false, down: false, left: false, right: false, drift: false };

      // Race telemetry
      this.lap = 1;
      this.raceTimer = 0;
      this.lapStartTime = 0;
      this.bestLap = Infinity;
      this.toastTimer = 0;

      // FX Pools (workshop embers, acoustic string vibration, skid marks, sparks)
      this.skidMarks = [];
      this.particles = [];
      this.stringEnergy = 0;
      this.ambientMotes = this.createAmbientMotes(26);

      // Entities
      this.demoCars = [
        new Vehicle({ bodyColor: '#c86d3b', stripeColor: '#f4c872', cruiseSpeed: 235, laneOffset: -26, distanceOnSpline: 0 }),
        new Vehicle({ bodyColor: '#2f6f5b', stripeColor: '#e8d7b6', cruiseSpeed: 215, laneOffset: 24, distanceOnSpline: 340 }),
        new Vehicle({ bodyColor: '#7a2f26', stripeColor: '#f1c76e', cruiseSpeed: 255, laneOffset: -4, distanceOnSpline: 690 })
      ];
      this.playerCar = new Vehicle({ bodyColor: '#d47c37', stripeColor: '#fff0cc', isPlayer: true });
      this.placeDemoCarsOnTrack(this.activeTrack);
      this.playerCar.resetToTrack(this.activeTrack, 0);

      // Loading sequence state
      this.loadProgress = 0;
      this.loadCancelled = false;
      this.loadingTimerIds = [];

      this.cacheDOM();
      this.bindEvents();
      this.buildTrackCards();
      this.applySettingsToUI();
      this.handleResize();

      // Kick off render loop & Phase 1 loading sequence
      this.lastFrameTime = performance.now();
      this.rafId = window.requestAnimationFrame((now) => this.loop(now));
      this.startLoadingSequence();
    }

    cacheDOM() {
      this.dom = {
        loadingScreen: document.getElementById('loading-screen'),
        loadingArc: document.getElementById('loading-dial-arc'),
        loadingNeedle: document.getElementById('loading-needle'),
        loadingPercent: document.getElementById('loading-percent'),
        loadingBarFill: document.getElementById('loading-bar-fill'),
        loadingProgressbar: document.getElementById('loading-progressbar'),
        loadingStatus: document.getElementById('loading-status'),
        loadingSkipBtn: document.getElementById('loading-skip-btn'),

        mainMenu: document.getElementById('main-menu'),
        menuTrackName: document.getElementById('menu-track-name'),
        menuFpsPill: document.getElementById('menu-fps-pill'),
        btnPlay: document.getElementById('btn-play'),
        btnTracks: document.getElementById('btn-tracks'),
        btnSettings: document.getElementById('btn-settings'),
        btnControls: document.getElementById('btn-controls'),
        btnMenuSound: document.getElementById('btn-menu-sound'),
        menuSoundLabel: document.getElementById('menu-sound-label'),
        btnExit: document.getElementById('btn-exit'),
        btnExitConfirm: document.getElementById('btn-exit-confirm'),
        btnPlaySelected: document.getElementById('btn-play-selected'),
        standbyScreen: document.getElementById('standby-screen'),
        btnPowerOn: document.getElementById('btn-power-on'),
        btnFooterAudio: document.getElementById('btn-footer-audio'),
        audioIconGlyph: document.getElementById('audio-icon-glyph'),
        btnFooterFullscreen: document.getElementById('btn-footer-fullscreen'),

        gameHud: document.getElementById('game-hud'),
        hudTrackLabel: document.getElementById('hud-track-label'),
        hudLap: document.getElementById('hud-lap'),
        hudTimer: document.getElementById('hud-timer'),
        hudBestLap: document.getElementById('hud-best-lap'),
        hudSpeedValue: document.getElementById('hud-speed-value'),
        hudRpmArc: document.getElementById('hud-rpm-arc'),
        hudRpmNeedle: document.getElementById('hud-rpm-needle'),
        hudFps: document.getElementById('hud-fps'),
        hudBtnReset: document.getElementById('hud-btn-reset'),
        hudBtnPause: document.getElementById('hud-btn-pause'),
        hudBtnMenu: document.getElementById('hud-btn-menu'),

        pauseMenu: document.getElementById('pause-menu'),
        btnResume: document.getElementById('btn-resume'),
        btnRestartRace: document.getElementById('btn-restart-race'),
        btnPauseSettings: document.getElementById('btn-pause-settings'),
        btnReturnMenu: document.getElementById('btn-return-menu'),

        trackCardsContainer: document.getElementById('track-cards-container'),
        settingAudioEnabled: document.getElementById('setting-audio-enabled'),
        settingVolume: document.getElementById('setting-volume'),
        settingVolumeValue: document.getElementById('setting-volume-value'),
        settingFx: document.getElementById('setting-fx'),
        settingFps: document.getElementById('setting-fps'),
        settingReset: document.getElementById('setting-reset'),

        toast: document.getElementById('toast'),

        touchLeft: document.getElementById('touch-left'),
        touchRight: document.getElementById('touch-right'),
        touchAccel: document.getElementById('touch-accel'),
        touchBrake: document.getElementById('touch-brake'),
        touchDrift: document.getElementById('touch-drift')
      };
    }

    getTrackById(id) {
      return this.tracks.find((t) => t.id === id) || this.tracks[0];
    }

    placeDemoCarsOnTrack(track) {
      const ratios = [0, 0.33, 0.66];
      this.demoCars.forEach((car, idx) => {
        car.distanceOnSpline = track.totalLength * ratios[idx % ratios.length];
        const s = track.sampleAtDistance(car.distanceOnSpline);
        car.x = s.x + s.nx * car.laneOffset;
        car.y = s.y + s.ny * car.laneOffset;
        car.angle = s.angle;
        car.trail.length = 0;
      });
    }

    createAmbientMotes(count) {
      const motes = [];
      for (let i = 0; i < count; i++) {
        motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.3) * 0.014,
          vy: -0.008 - Math.random() * 0.018,
          size: 1.2 + Math.random() * 2.2,
          alpha: 0.18 + Math.random() * 0.42,
          phase: Math.random() * Math.PI * 2,
          tint: i % 4 === 0 ? '#72e6bc' : '#f4c872'
        });
      }
      return motes;
    }

    pluckStrings(amount) {
      this.stringEnergy = clamp(this.stringEnergy + (amount || 0.7), 0, 1.35);
    }

    formatTrackLabel(track) {
      return 'LVL ' + track.level + ' \u00B7 ' + track.name;
    }

    toggleSound() {
      this.settings.audioEnabled = !this.settings.audioEnabled;
      StorageService.save(this.settings);
      this.applySettingsToUI();
      this.pluckStrings(0.55);
      if (this.settings.audioEnabled) this.audio.click();
      this.showToast(this.settings.audioEnabled ? 'Sound ON' : 'Sound OFF');
    }

    /* ----------------------------------------------------------------------
       PHASE 1 ASSET & SYSTEM INITIALIZATION (LOADING SCREEN)
       ---------------------------------------------------------------------- */
    startLoadingSequence() {
      const stages = [
        { pct: 18, delay: 160, msg: 'Calibrating HTML5 Canvas 2D renderer...' },
        { pct: 42, delay: 340, msg: 'Loading emblem & workshop assets...' },
        { pct: 68, delay: 560, msg: 'Generating Catmull-Rom circuit splines...' },
        { pct: 88, delay: 780, msg: 'Tuning Web Audio potentiometer bus...' },
        { pct: 100, delay: 1020, msg: 'Ready — Chassis G0554 online' }
      ];

      // Preload emblem SVG safely (non-blocking, zero errors if slow)
      try {
        const img = new Image();
        img.src = 'assets/images/emblem.svg';
      } catch (_err) {
        // Ignore if unavailable.
      }

      stages.forEach((stage) => {
        const id = window.setTimeout(() => {
          if (this.loadCancelled) return;
          this.setLoadingProgress(stage.pct, stage.msg);
          if (stage.pct >= 100) {
            const doneId = window.setTimeout(() => {
              if (!this.loadCancelled) this.finishLoading();
            }, 260);
            this.loadingTimerIds.push(doneId);
          }
        }, stage.delay);
        this.loadingTimerIds.push(id);
      });
    }

    setLoadingProgress(pct, message) {
      const clamped = clamp(pct, 0, 100);
      this.loadProgress = clamped;
      const offset = LOADER_ARC_LENGTH * (1 - clamped / 100);
      const needleDeg = -135 + (clamped / 100) * 270;

      if (this.dom.loadingArc) {
        this.dom.loadingArc.style.strokeDashoffset = String(offset.toFixed(2));
      }
      if (this.dom.loadingNeedle) {
        this.dom.loadingNeedle.setAttribute('transform', 'rotate(' + needleDeg.toFixed(1) + ' 90 90)');
      }
      if (this.dom.loadingPercent) {
        this.dom.loadingPercent.textContent = Math.round(clamped) + '%';
      }
      if (this.dom.loadingBarFill) {
        this.dom.loadingBarFill.style.width = clamped + '%';
      }
      if (this.dom.loadingProgressbar) {
        this.dom.loadingProgressbar.setAttribute('aria-valuenow', String(Math.round(clamped)));
      }
      if (this.dom.loadingStatus && message) {
        this.dom.loadingStatus.textContent = message;
      }
    }

    finishLoading() {
      if (this.state !== 'loading') return;
      this.loadCancelled = true;
      this.loadingTimerIds.forEach((id) => window.clearTimeout(id));
      this.loadingTimerIds = [];
      this.setLoadingProgress(100, 'Ready — Chassis G0554 online');
      this.setState('menu');
    }

    /* ----------------------------------------------------------------------
       STATE & MODAL MANAGEMENT
       ---------------------------------------------------------------------- */
    setState(newState) {
      this.state = newState;
      this.shell.setAttribute('data-state', newState);

      this.dom.loadingScreen.classList.toggle('is-active', newState === 'loading');
      this.dom.mainMenu.classList.toggle('is-active', newState === 'menu');
      this.dom.gameHud.classList.toggle('is-active', newState === 'racing' || newState === 'paused');
      this.dom.pauseMenu.classList.toggle('is-active', newState === 'paused');
      if (this.dom.standbyScreen) {
        this.dom.standbyScreen.classList.toggle('is-active', newState === 'standby');
      }

      if (newState !== 'racing') {
        this.clearInputs();
      }
    }

    openModal(id) {
      this.closeModal();
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.add('is-active');
      this.activeModalId = id;
      if (id === 'modal-tracks') {
        this.refreshTrackMiniMaps();
      }
    }

    closeModal() {
      if (!this.activeModalId) return;
      const el = document.getElementById(this.activeModalId);
      if (el) el.classList.remove('is-active');
      this.activeModalId = null;
    }

    startRace(explicitTrackId) {
      if (explicitTrackId) {
        this.selectTrack(explicitTrackId, true);
      }
      this.closeModal();
      this.audio.confirm();
      this.pluckStrings(1.1);
      this.skidMarks.length = 0;
      this.particles.length = 0;
      this.playerCar.resetToTrack(this.activeTrack, 0);
      this.lap = 1;
      this.raceTimer = 0;
      this.lapStartTime = 0;
      this.bestLap = Infinity;
      this.camX = this.playerCar.x;
      this.camY = this.playerCar.y;
      this.updateHud();
      this.setState('racing');
      this.showToast('Level ' + this.activeTrack.level + ' — ' + this.activeTrack.name);
    }

    resetPlayerPosition() {
      this.playerCar.resetToTrack(this.activeTrack, 0);
      this.skidMarks.length = 0;
      this.particles.length = 0;
      this.audio.click();
      this.showToast('Car reset to start line');
    }

    selectTrack(trackId, silent) {
      const track = this.getTrackById(trackId);
      this.activeTrack = track;
      this.settings.trackId = track.id;
      StorageService.save(this.settings);
      const label = this.formatTrackLabel(track);
      this.dom.menuTrackName.textContent = label;
      this.dom.hudTrackLabel.textContent = label;

      // Reset preview vehicles on new track
      this.placeDemoCarsOnTrack(track);
      this.playerCar.resetToTrack(track, 0);
      this.skidMarks.length = 0;
      this.particles.length = 0;

      // Update selected card UI
      const cards = this.dom.trackCardsContainer.querySelectorAll('.track-card');
      cards.forEach((card) => {
        const active = card.getAttribute('data-track-id') === track.id;
        card.classList.toggle('is-selected', active);
        card.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (!silent) {
        this.audio.click();
        this.pluckStrings(0.75);
        this.showToast('Selected ' + label);
      }
    }

    /* ----------------------------------------------------------------------
       UI BUILDERS & SETTINGS SYNC
       ---------------------------------------------------------------------- */
    buildTrackCards() {
      const container = this.dom.trackCardsContainer;
      container.innerHTML = '';

      this.tracks.forEach((track) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'track-card' + (track.id === this.activeTrack.id ? ' is-selected' : '');
        card.setAttribute('data-track-id', track.id);
        card.setAttribute('aria-pressed', track.id === this.activeTrack.id ? 'true' : 'false');

        const badge = document.createElement('span');
        badge.className = 'level-badge';
        badge.textContent = 'LEVEL ' + String(track.level).padStart(2, '0');

        const mini = document.createElement('canvas');
        mini.className = 'track-minimap';
        mini.setAttribute('aria-hidden', 'true');

        const title = document.createElement('h3');
        title.className = 'track-card-title';
        title.textContent = track.name;

        const meta = document.createElement('div');
        meta.className = 'track-card-meta';
        meta.innerHTML = '<span>' + track.difficulty + '</span><span>' + track.lengthLabel + '</span>';

        const desc = document.createElement('p');
        desc.className = 'track-card-desc';
        desc.textContent = track.description;

        card.appendChild(badge);
        card.appendChild(mini);
        card.appendChild(title);
        card.appendChild(meta);
        card.appendChild(desc);

        card.addEventListener('click', () => this.selectTrack(track.id));
        card.addEventListener('dblclick', () => this.startRace(track.id));
        container.appendChild(card);
      });
    }

    refreshTrackMiniMaps() {
      const cards = this.dom.trackCardsContainer.querySelectorAll('.track-card');
      cards.forEach((card) => {
        const id = card.getAttribute('data-track-id');
        const track = this.getTrackById(id);
        const canvas = card.querySelector('canvas');
        if (canvas) track.renderMiniMap(canvas);
      });
    }

    applySettingsToUI() {
      this.dom.settingAudioEnabled.checked = this.settings.audioEnabled;
      this.dom.settingVolume.value = String(this.settings.volume);
      this.dom.settingVolumeValue.textContent = this.settings.volume + '%';
      this.dom.settingFx.checked = this.settings.fxEnabled;
      this.dom.settingFps.checked = this.settings.showFps;

      const label = this.formatTrackLabel(this.activeTrack);
      this.dom.menuTrackName.textContent = label;
      this.dom.hudTrackLabel.textContent = label;

      this.dom.btnFooterAudio.setAttribute('aria-pressed', this.settings.audioEnabled ? 'true' : 'false');
      this.dom.audioIconGlyph.textContent = this.settings.audioEnabled ? '\uD83D\uDD0A' : '\uD83D\uDD07';

      if (this.dom.btnMenuSound) {
        this.dom.btnMenuSound.setAttribute('aria-pressed', this.settings.audioEnabled ? 'true' : 'false');
      }
      if (this.dom.menuSoundLabel) {
        this.dom.menuSoundLabel.textContent = this.settings.audioEnabled ? 'SOUND: ON' : 'SOUND: OFF';
      }

      this.dom.menuFpsPill.classList.toggle('is-hidden', !this.settings.showFps);
      this.dom.hudFps.classList.toggle('is-hidden', !this.settings.showFps);
    }

    showToast(text) {
      if (!this.dom.toast) return;
      this.dom.toast.textContent = text;
      this.dom.toast.classList.add('is-visible');
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.dom.toast.classList.remove('is-visible');
      }, 2200);
    }

    toggleFullscreen() {
      if (!document.fullscreenElement) {
        if (this.shell.requestFullscreen) {
          this.shell.requestFullscreen().catch(() => {
            this.showToast('Fullscreen not supported in this browser mode');
          });
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }

    /* ----------------------------------------------------------------------
       EVENT BINDINGS
       ---------------------------------------------------------------------- */
    bindEvents() {
      window.addEventListener('resize', () => this.handleResize());

      // Loading skip
      this.dom.loadingSkipBtn.addEventListener('click', () => this.finishLoading());

      // Main menu buttons (Start Game opens Level 1 directly)
      this.dom.btnPlay.addEventListener('click', () => this.startRace('rosewood'));
      this.dom.btnTracks.addEventListener('click', () => {
        this.audio.click();
        this.pluckStrings(0.5);
        this.openModal('modal-tracks');
      });
      this.dom.btnSettings.addEventListener('click', () => {
        this.audio.click();
        this.pluckStrings(0.5);
        this.openModal('modal-settings');
      });
      this.dom.btnControls.addEventListener('click', () => {
        this.audio.click();
        this.pluckStrings(0.5);
        this.openModal('modal-controls');
      });

      if (this.dom.btnPlaySelected) {
        this.dom.btnPlaySelected.addEventListener('click', () => this.startRace(this.activeTrack.id));
      }

      if (this.dom.btnMenuSound) {
        this.dom.btnMenuSound.addEventListener('click', () => this.toggleSound());
      }

      if (this.dom.btnExit) {
        this.dom.btnExit.addEventListener('click', () => {
          this.audio.click();
          this.openModal('modal-exit');
        });
      }

      if (this.dom.btnExitConfirm) {
        this.dom.btnExitConfirm.addEventListener('click', () => {
          this.closeModal();
          this.audio.click();
          this.setState('standby');
        });
      }

      if (this.dom.btnPowerOn) {
        this.dom.btnPowerOn.addEventListener('click', () => {
          this.audio.confirm();
          this.pluckStrings(1.0);
          this.setState('menu');
          this.showToast('Console G0554 online');
        });
      }

      this.dom.btnFooterAudio.addEventListener('click', () => this.toggleSound());

      this.dom.btnFooterFullscreen.addEventListener('click', () => {
        this.audio.click();
        this.toggleFullscreen();
      });

      // Subtle acoustic string shimmer on menu button hover
      document.querySelectorAll('#main-menu .btn').forEach((btn) => {
        btn.addEventListener('pointerenter', () => this.pluckStrings(0.28));
      });

      // Modal close buttons & backdrop clicks
      document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.click();
          this.closeModal();
        });
      });

      document.querySelectorAll('.modal-overlay').forEach((overlay) => {
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay && overlay.id !== 'pause-menu') {
            this.audio.click();
            this.closeModal();
          }
        });
      });

      // Settings listeners
      this.dom.settingAudioEnabled.addEventListener('change', (e) => {
        this.settings.audioEnabled = e.target.checked;
        StorageService.save(this.settings);
        this.applySettingsToUI();
        if (this.settings.audioEnabled) this.audio.click();
      });

      this.dom.settingVolume.addEventListener('input', (e) => {
        this.settings.volume = Number(e.target.value);
        this.dom.settingVolumeValue.textContent = this.settings.volume + '%';
        StorageService.save(this.settings);
      });

      this.dom.settingFx.addEventListener('change', (e) => {
        this.settings.fxEnabled = e.target.checked;
        if (!this.settings.fxEnabled) {
          this.skidMarks.length = 0;
          this.particles.length = 0;
        }
        StorageService.save(this.settings);
        this.audio.click();
      });

      this.dom.settingFps.addEventListener('change', (e) => {
        this.settings.showFps = e.target.checked;
        StorageService.save(this.settings);
        this.applySettingsToUI();
        this.audio.click();
      });

      this.dom.settingReset.addEventListener('click', () => {
        this.settings = { ...DEFAULT_SETTINGS };
        StorageService.save(this.settings);
        this.selectTrack(this.settings.trackId);
        this.applySettingsToUI();
        this.showToast('Defaults restored');
      });

      // HUD & Pause buttons
      this.dom.hudBtnReset.addEventListener('click', () => this.resetPlayerPosition());
      this.dom.hudBtnPause.addEventListener('click', () => {
        if (this.state === 'racing') {
          this.audio.click();
          this.setState('paused');
        }
      });
      this.dom.hudBtnMenu.addEventListener('click', () => {
        this.audio.click();
        this.closeModal();
        this.setState('menu');
      });

      this.dom.btnResume.addEventListener('click', () => {
        this.audio.confirm();
        this.closeModal();
        this.setState('racing');
      });
      this.dom.btnRestartRace.addEventListener('click', () => this.startRace());
      this.dom.btnPauseSettings.addEventListener('click', () => {
        this.audio.click();
        this.openModal('modal-settings');
      });
      this.dom.btnReturnMenu.addEventListener('click', () => {
        this.audio.click();
        this.closeModal();
        this.setState('menu');
      });

      // Keyboard controls
      window.addEventListener('keydown', (e) => this.handleKeyDown(e));
      window.addEventListener('keyup', (e) => this.handleKeyUp(e));

      // Mobile touch controls
      this.bindTouchButton(this.dom.touchLeft, 'left');
      this.bindTouchButton(this.dom.touchRight, 'right');
      this.bindTouchButton(this.dom.touchAccel, 'up');
      this.bindTouchButton(this.dom.touchBrake, 'down');
      this.bindTouchButton(this.dom.touchDrift, 'drift');
    }

    bindTouchButton(el, key) {
      if (!el) return;
      const set = (pressed) => {
        this.input[key] = pressed;
        el.classList.toggle('is-pressed', pressed);
      };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        set(true);
      });
      el.addEventListener('pointerup', () => set(false));
      el.addEventListener('pointercancel', () => set(false));
      el.addEventListener('pointerleave', () => set(false));
    }

    clearInputs() {
      this.input.up = false;
      this.input.down = false;
      this.input.left = false;
      this.input.right = false;
      this.input.drift = false;
    }

    handleKeyDown(e) {
      const code = e.code;

      if (this.state === 'loading' && (code === 'Enter' || code === 'Space' || code === 'Escape')) {
        e.preventDefault();
        this.finishLoading();
        return;
      }

      if (code === 'Escape') {
        if (this.activeModalId) {
          e.preventDefault();
          this.closeModal();
          return;
        }
        if (this.state === 'racing') {
          e.preventDefault();
          this.setState('paused');
          return;
        }
        if (this.state === 'paused') {
          e.preventDefault();
          this.setState('racing');
          return;
        }
      }

      if (code === 'KeyP' && !this.activeModalId) {
        if (this.state === 'racing') {
          e.preventDefault();
          this.setState('paused');
        } else if (this.state === 'paused') {
          e.preventDefault();
          this.setState('racing');
        }
        return;
      }

      if (this.state === 'menu' && !this.activeModalId && code === 'Enter') {
        e.preventDefault();
        this.startRace('rosewood');
        return;
      }

      if (this.state === 'racing') {
        if (code === 'KeyR') {
          e.preventDefault();
          this.resetPlayerPosition();
          return;
        }
        if (code === 'ArrowUp' || code === 'KeyW') { e.preventDefault(); this.input.up = true; }
        if (code === 'ArrowDown' || code === 'KeyS') { e.preventDefault(); this.input.down = true; }
        if (code === 'ArrowLeft' || code === 'KeyA') { e.preventDefault(); this.input.left = true; }
        if (code === 'ArrowRight' || code === 'KeyD') { e.preventDefault(); this.input.right = true; }
        if (code === 'Space') { e.preventDefault(); this.input.drift = true; }
      }
    }

    handleKeyUp(e) {
      const code = e.code;
      if (code === 'ArrowUp' || code === 'KeyW') this.input.up = false;
      if (code === 'ArrowDown' || code === 'KeyS') this.input.down = false;
      if (code === 'ArrowLeft' || code === 'KeyA') this.input.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') this.input.right = false;
      if (code === 'Space') this.input.drift = false;
    }

    handleResize() {
      const rect = this.shell.getBoundingClientRect();
      this.viewW = Math.max(320, rect.width || window.innerWidth);
      this.viewH = Math.max(240, rect.height || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(this.viewW * dpr);
      this.canvas.height = Math.round(this.viewH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (this.activeModalId === 'modal-tracks') {
        this.refreshTrackMiniMaps();
      }
    }

    /* ----------------------------------------------------------------------
       SIMULATION LOOP
       ---------------------------------------------------------------------- */
    loop(now) {
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(rawDt, 0.05); // Clamp dt for tab-switch safety

      this.fpsFrames += 1;
      this.fpsAccum += rawDt;
      if (this.fpsAccum >= 0.45) {
        this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsFrames = 0;
        this.fpsAccum = 0;
        if (this.settings.showFps) {
          const fpsText = this.currentFps + ' FPS';
          this.dom.menuFpsPill.textContent = fpsText;
          this.dom.hudFps.textContent = fpsText;
        }
      }

      if (this.state !== 'paused') {
        this.elapsed += dt;
        this.update(dt);
      }

      this.render();
      this.rafId = window.requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      if (this.state === 'racing') {
        this.raceTimer += dt;
        const nearest = this.playerCar.updatePlayer(dt, this.input, this.activeTrack);

        // Lap crossing detection (forward wrap from >0.82 to <0.18)
        if (this.playerCar.lastProgress > 0.82 && nearest.progress < 0.18 && this.raceTimer - this.lapStartTime > 4) {
          const lapTime = this.raceTimer - this.lapStartTime;
          this.lapStartTime = this.raceTimer;
          if (lapTime < this.bestLap) this.bestLap = lapTime;
          this.audio.lapChime();

          if (this.lap < TOTAL_LAPS) {
            this.lap += 1;
            this.showToast('Lap ' + this.lap + ' / ' + TOTAL_LAPS + ' — ' + formatRaceTime(lapTime));
          } else {
            this.showToast('Finish! Best Lap ' + formatRaceTime(this.bestLap));
            this.lap = 1;
          }
        }
        this.playerCar.lastProgress = nearest.progress;

        // Skid marks, electrical racing trail & sparks when FX enabled
        if (this.settings.fxEnabled && Math.abs(this.playerCar.speed) > 40) {
          this.playerCar.pushTrailPoint();
        }
        if (this.settings.fxEnabled && (this.playerCar.drifting || Math.abs(this.playerCar.steer) > 0.82 && this.playerCar.speed > 260)) {
          this.spawnSkid(this.playerCar);
        }
        if (this.settings.fxEnabled && this.input.up && this.playerCar.speed > 60 && Math.random() < 0.5) {
          this.spawnExhaustParticle(this.playerCar);
        }

        // Smooth predictive camera follow
        const lookAheadX = Math.cos(this.playerCar.angle) * (this.playerCar.speed * 0.22);
        const lookAheadY = Math.sin(this.playerCar.angle) * (this.playerCar.speed * 0.22);
        this.camX = lerp(this.camX, this.playerCar.x + lookAheadX, Math.min(1, dt * 6));
        this.camY = lerp(this.camY, this.playerCar.y + lookAheadY, Math.min(1, dt * 6));
        const speedZoom = 0.96 - clamp(Math.abs(this.playerCar.speed) / 480, 0, 1) * 0.14;
        const baseScale = clamp(Math.min(this.viewW / 1280, this.viewH / 720), 0.65, 1.12);
        this.camZoom = lerp(this.camZoom, speedZoom * baseScale, Math.min(1, dt * 4));

        this.updateHud();
      } else {
        // Live autonomous preview racers on menu & loading backdrop
        for (let i = 0; i < this.demoCars.length; i++) {
          this.demoCars[i].updateAutopilot(dt, this.activeTrack);
          if (this.settings.fxEnabled) {
            this.demoCars[i].pushTrailPoint();
            if (Math.random() < 0.22) {
              this.spawnExhaustParticle(this.demoCars[i]);
            }
          }
        }

        // Frame full circuit nicely with slight offset so left menu panel sits cleanly
        const b = this.activeTrack.bounds;
        const bw = (b.maxX - b.minX) + this.activeTrack.trackWidth + 190;
        const bh = (b.maxY - b.minY) + this.activeTrack.trackWidth + 190;
        const targetZoom = clamp(Math.min(this.viewW / bw, this.viewH / bh), 0.32, 0.95);
        const menuShiftX = this.viewW > 900 && this.state === 'menu' ? -155 / targetZoom : 0;
        const targetX = (b.minX + b.maxX) * 0.5 + menuShiftX;
        const targetY = (b.minY + b.maxY) * 0.5;

        this.camX = lerp(this.camX, targetX, Math.min(1, dt * 4));
        this.camY = lerp(this.camY, targetY, Math.min(1, dt * 4));
        this.camZoom = lerp(this.camZoom, targetZoom, Math.min(1, dt * 4));
      }

      // Fade skid marks & update particles
      for (let i = this.skidMarks.length - 1; i >= 0; i--) {
        this.skidMarks[i].alpha -= dt * 0.06;
        if (this.skidMarks[i].alpha <= 0) this.skidMarks.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      // Decay acoustic string vibration & drift warm workshop motes
      this.stringEnergy = Math.max(0, this.stringEnergy - dt * 1.4);
      if (this.settings.fxEnabled) {
        for (let i = 0; i < this.ambientMotes.length; i++) {
          const m = this.ambientMotes[i];
          m.x += (m.vx + Math.sin(this.elapsed * 0.6 + m.phase) * 0.004) * dt;
          m.y += m.vy * dt;
          if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
          if (m.x < -0.05) m.x = 1.05;
          if (m.x > 1.05) m.x = -0.05;
        }
      }
    }

    spawnSkid(car) {
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      const rear = -car.length * 0.36;
      const side = car.width * 0.42;

      this.skidMarks.push({
        x: car.x + cos * rear - sin * side,
        y: car.y + sin * rear + cos * side,
        alpha: 0.48
      });
      this.skidMarks.push({
        x: car.x + cos * rear + sin * side,
        y: car.y + sin * rear - cos * side,
        alpha: 0.48
      });

      if (this.skidMarks.length > 260) {
        this.skidMarks.splice(0, 2);
      }
    }

    spawnExhaustParticle(car) {
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      const jitter = (Math.random() - 0.5) * 28;
      this.particles.push({
        x: car.x - cos * (car.length * 0.54),
        y: car.y - sin * (car.length * 0.54),
        vx: -cos * 36 + jitter,
        vy: -sin * 36 + jitter,
        r: 2.2 + Math.random() * 2.5,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color: Math.random() < 0.35 ? '#f4c872' : '#c86d3b'
      });
      if (this.particles.length > 140) {
        this.particles.shift();
      }
    }

    updateHud() {
      const speedKmh = Math.round(Math.abs(this.playerCar.speed) * 0.42);
      const ratio = clamp(speedKmh / 195, 0, 1);

      this.dom.hudLap.textContent = this.lap + ' / ' + TOTAL_LAPS;
      this.dom.hudTimer.textContent = formatRaceTime(this.raceTimer);
      this.dom.hudBestLap.textContent = formatRaceTime(this.bestLap);
      this.dom.hudSpeedValue.textContent = String(speedKmh);

      const offset = SPEEDO_ARC_LENGTH * (1 - ratio);
      const needleDeg = -135 + ratio * 270;
      this.dom.hudRpmArc.style.strokeDashoffset = String(offset.toFixed(1));
      this.dom.hudRpmNeedle.setAttribute('transform', 'rotate(' + needleDeg.toFixed(1) + ' 60 60)');
    }

    /* ----------------------------------------------------------------------
       CANVAS 2D RENDERER
       ---------------------------------------------------------------------- */
    render() {
      const ctx = this.ctx;
      const w = this.viewW;
      const h = this.viewH;

      // Workshop ebony/walnut radial backdrop
      const bgGrad = ctx.createRadialGradient(w * 0.55, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      bgGrad.addColorStop(0, '#231810');
      bgGrad.addColorStop(0.55, '#16100b');
      bgGrad.addColorStop(1, '#0e0a07');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-this.camX, -this.camY);

      this.renderBackgroundGrid(ctx);
      this.activeTrack.renderWorld(ctx, this.elapsed);

      // Skid marks layer
      if (this.settings.fxEnabled && this.skidMarks.length) {
        for (let i = 0; i < this.skidMarks.length; i++) {
          const mark = this.skidMarks[i];
          ctx.fillStyle = 'rgba(10, 7, 5, ' + mark.alpha.toFixed(3) + ')';
          ctx.fillRect(mark.x - 2.5, mark.y - 2.5, 5, 5);
        }
      }

      // Exhaust & brass spark particles
      if (this.settings.fxEnabled && this.particles.length) {
        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          const alpha = clamp(p.life / p.maxLife, 0, 1) * 0.65;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Render electric racing trails & vehicles
      if (this.state === 'racing' || this.state === 'paused') {
        if (this.settings.fxEnabled) this.renderCarTrail(ctx, this.playerCar, this.activeTrack.voltageColor);
        this.playerCar.render(ctx, this.settings.fxEnabled);
      } else {
        for (let i = 0; i < this.demoCars.length; i++) {
          if (this.settings.fxEnabled) {
            this.renderCarTrail(ctx, this.demoCars[i], i === 1 ? '#72e6bc' : this.activeTrack.voltageColor);
          }
          this.demoCars[i].render(ctx, this.settings.fxEnabled);
        }
      }

      ctx.restore();

      // Screen-space acoustic workshop strings, oscilloscope & drifting motes
      if (this.settings.fxEnabled) {
        this.renderAmbientMotes(ctx, w, h);
        if (this.state === 'menu' || this.state === 'loading') {
          this.renderAcousticStrings(ctx, w, h);
          this.renderOscilloscope(ctx, w, h);
        }
      }
    }

    renderCarTrail(ctx, car, color) {
      const pts = car.trail;
      if (pts.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < pts.length; i++) {
        const t = i / pts.length;
        ctx.strokeStyle = color;
        ctx.globalAlpha = t * 0.42;
        ctx.lineWidth = 2 + t * 5;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    renderAmbientMotes(ctx, w, h) {
      ctx.save();
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 2.1 + m.phase);
        ctx.globalAlpha = m.alpha * pulse;
        ctx.fillStyle = m.tint;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderAcousticStrings(ctx, w, h) {
      const topYs = [18, 28, 38];
      const botYs = [h - 38, h - 28, h - 18];
      const amp = 1.2 + this.stringEnergy * 8.5;

      ctx.save();
      const drawSet = (ys, baseAlpha) => {
        for (let i = 0; i < ys.length; i++) {
          const y = ys[i];
          const vib = Math.sin(this.elapsed * (16 + i * 5.2)) * amp * (1 - i * 0.18);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.quadraticCurveTo(w * 0.5, y + vib, w, y);
          ctx.strokeStyle = i === 1 ? 'rgba(244, 200, 114, ' + baseAlpha + ')' : 'rgba(216, 155, 60, ' + (baseAlpha * 0.65) + ')';
          ctx.lineWidth = i === 0 ? 1.2 : 0.85;
          ctx.stroke();
        }
      };

      const alpha = 0.12 + this.stringEnergy * 0.22;
      drawSet(topYs, alpha);
      drawSet(botYs, alpha * 0.85);
      ctx.restore();
    }

    renderOscilloscope(ctx, w, h) {
      const baseY = h - 54;
      const amp = 8 + this.stringEnergy * 14;
      ctx.save();
      ctx.beginPath();
      const step = 12;
      for (let x = 0; x <= w; x += step) {
        const nx = x / w;
        const env = Math.sin(nx * Math.PI);
        const y = baseY + (
          Math.sin(nx * 18 - this.elapsed * 3.4) * 0.65 +
          Math.sin(nx * 37 + this.elapsed * 5.1) * 0.35
        ) * amp * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = this.activeTrack.voltageColor;
      ctx.globalAlpha = 0.26 + this.stringEnergy * 0.24;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    renderBackgroundGrid(ctx) {
      const b = this.activeTrack.bounds;
      const step = 120;
      const minX = Math.floor((b.minX - 900) / step) * step;
      const maxX = Math.ceil((b.maxX + 900) / step) * step;
      const minY = Math.floor((b.minY - 700) / step) * step;
      const maxY = Math.ceil((b.maxY + 700) / step) * step;

      ctx.save();
      ctx.strokeStyle = 'rgba(216, 155, 60, 0.055)';
      ctx.lineWidth = 1;

      ctx.beginPath();
      for (let x = minX; x <= maxX; x += step) {
        ctx.moveTo(x, minY);
        ctx.lineTo(x, maxY);
      }
      for (let y = minY; y <= maxY; y += step) {
        ctx.moveTo(minX, y);
        ctx.lineTo(maxX, y);
      }
      ctx.stroke();

      // Subtle crosshair ticks at intersections
      ctx.strokeStyle = 'rgba(244, 200, 114, 0.09)';
      ctx.beginPath();
      for (let x = minX; x <= maxX; x += step * 2) {
        for (let y = minY; y <= maxY; y += step * 2) {
          ctx.moveTo(x - 6, y);
          ctx.lineTo(x + 6, y);
          ctx.moveTo(x, y - 6);
          ctx.lineTo(x, y + 6);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     BOOTSTRAP ON DOM READY
     ------------------------------------------------------------------------ */
  function init() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas || !canvas.getContext) return;
    window.LuthierGameInstance = new LuthierGame();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
