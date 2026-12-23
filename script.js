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
  const BUS_VOLTAGE = 12.0;         // Total dual-motor supply voltage
  const MAX_MOTOR_RPM = 6800;       // Peak per-motor shaft speed
  const MAX_TIME_CAP = 99.9;        // Safe HUD display ceiling
  const LEVEL_START_TIME = Object.freeze({
    rosewood: 90.0,
    spruce: 52.0,
    brass: 46.0
  });
  const TUTORIAL_STEPS = [
    {
      title: 'Start the Twin Motors',
      html: 'Hold <kbd>W</kbd> or <kbd>&uarr;</kbd> to accelerate down the Beginner Workshop track.'
    },
    {
      title: 'Power the Left Motor',
      html: 'Slide the potentiometer <strong>LEFT</strong> (<kbd>A</kbd> / <kbd>&larr;</kbd> or drag) past <strong>62% L</strong>.'
    },
    {
      title: 'Power the Right Motor',
      html: 'Slide the potentiometer <strong>RIGHT</strong> (<kbd>D</kbd> / <kbd>&rarr;</kbd> or drag) past <strong>62% R</strong>.'
    },
    {
      title: 'Balance 50/50 for Max Speed',
      html: 'Center the slider (press <kbd>C</kbd> or tap <strong>50/50</strong>) to light up <strong>MOTORS BALANCED</strong>.'
    }
  ];
  const VALID_TIME_EVENTS = Object.freeze({
    balanced_streak: true,
    clean_pass: true,
    tension_resolve: true,
    lap_complete: true
  });

  const DEFAULT_SETTINGS = Object.freeze({
    audioEnabled: true,
    volume: 70,
    musicEnabled: true,
    musicVolume: 60,
    sfxEnabled: true,
    sfxVolume: 80,
    fxEnabled: true,
    showFps: false,
    trackId: 'rosewood',
    completedLevels: [],
    bestScores: {}
  });

  /**
   * Parametric closed-loop track blueprints sampled via Catmull-Rom splines.
   * Coordinates live in normalized world units centered around (0, 0).
   */
  const TRACKS = [
    {
      id: 'rosewood',
      level: 1,
      name: 'Beginner Workshop',
      difficulty: 'EASY',
      lengthLabel: '1.8 KM',
      laps: 2,
      trackWidth: 184,
      description: 'Wide beginner circuit with interactive slider tutorial, slow hazards, and generous timer.',
      accent: '#d89b3c',
      voltageColor: '#f4c872',
      surface: '#2a221c',
      theme: {
        bgCenter: '#2b1b11',
        bgMid: '#1b110b',
        bgEdge: '#0f0a06',
        plankBase: '#331f13',
        plankAlt: '#2b1a10',
        plankGrain: 'rgba(244, 200, 114, 0.045)',
        matBg: 'rgba(54, 34, 20, 0.55)',
        matGrid: 'rgba(216, 155, 60, 0.09)',
        wallColor: '#4c2c18',
        railColor: '#c9933b',
        wirePrimary: '#d89b3c',
        wireSecondary: '#c86d3b',
        lampColor: 'rgba(255, 214, 138, 0.16)',
        infieldStyle: 'rosette',
        soundboardTint: '#59361f',
        soundboardEdge: '#d89b3c',
        beaconColor: '#f4c872',
        motorGlow: '#f4c872',
        benchTint: '#472a17',
        subtitle: 'Rosewood Acoustic Bench'
      },
      controlPoints: [
        [-420, -250], [0, -290], [430, -240],
        [560, 0], [420, 250], [40, 260],
        [-380, 270], [-560, 40]
      ]
    },
    {
      id: 'spruce',
      level: 2,
      name: 'Advanced Workshop',
      difficulty: 'MEDIUM',
      lengthLabel: '2.6 KM',
      laps: 3,
      trackWidth: 146,
      playerMaxSpeed: 525,
      playerAccel: 465,
      optimalBand: 0.08,
      streakDuration: 3.8,
      scoreFactor: 1.25,
      driftPull: 0.075,
      description: 'Multi-node resonance circuit with faster twin motors, tight voltage swings, and moving hazards.',
      accent: '#4fb08d',
      voltageColor: '#72e6bc',
      surface: '#202623',
      theme: {
        bgCenter: '#1b2b25',
        bgMid: '#121d18',
        bgEdge: '#090f0c',
        plankBase: '#203028',
        plankAlt: '#1b2821',
        plankGrain: 'rgba(138, 228, 192, 0.05)',
        matBg: 'rgba(18, 46, 38, 0.6)',
        matGrid: 'rgba(79, 176, 141, 0.12)',
        wallColor: '#2d4035',
        railColor: '#56c79e',
        wirePrimary: '#56c79e',
        wireSecondary: '#e8c068',
        lampColor: 'rgba(114, 238, 196, 0.17)',
        infieldStyle: 'fholes',
        soundboardTint: '#324034',
        soundboardEdge: '#72e6bc',
        beaconColor: '#72e6bc',
        motorGlow: '#72e6bc',
        benchTint: '#2b3629',
        subtitle: 'Spruce Resonance Lab'
      },
      controlPoints: [
        [-560, -280], [-240, -340], [40, -180], [280, -330],
        [560, -240], [690, -20], [520, 220], [260, 120],
        [40, 340], [-240, 250], [-490, 300], [-690, 30]
      ]
    },
    {
      id: 'brass',
      level: 3,
      name: 'Master Luthier Challenge',
      difficulty: 'HARD',
      lengthLabel: '3.2 KM',
      laps: 3,
      trackWidth: 134,
      playerMaxSpeed: 560,
      playerAccel: 495,
      optimalBand: 0.065,
      streakDuration: 4.1,
      scoreFactor: 1.6,
      driftPull: 0.115,
      description: 'Final 14-node overdrive gauntlet with rapid hazards, frequent tension checks, and finale sprint.',
      accent: '#c86d3b',
      voltageColor: '#ff9d66',
      surface: '#1d1613',
      theme: {
        bgCenter: '#311a11',
        bgMid: '#1a0e09',
        bgEdge: '#090504',
        plankBase: '#261611',
        plankAlt: '#1e110d',
        plankGrain: 'rgba(255, 148, 86, 0.055)',
        matBg: 'rgba(58, 22, 12, 0.56)',
        matGrid: 'rgba(224, 122, 66, 0.13)',
        wallColor: '#522616',
        railColor: '#e68445',
        wirePrimary: '#ff8a4c',
        wireSecondary: '#f7d279',
        lampColor: 'rgba(255, 152, 84, 0.19)',
        infieldStyle: 'copperplate',
        soundboardTint: '#3e1e13',
        soundboardEdge: '#ff9d66',
        beaconColor: '#ff8a52',
        motorGlow: '#ffad70',
        benchTint: '#361b12',
        subtitle: 'Copper Overdrive Bay'
      },
      controlPoints: [
        [-610, -280], [-280, -390], [60, -250], [320, -380],
        [660, -260], [740, -10], [520, 120], [240, 20],
        [460, 290], [180, 400], [-120, 210], [-360, 350],
        [-670, 220], [-760, -40]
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
        const safeBestScores = {};
        if (parsed.bestScores && typeof parsed.bestScores === 'object') {
          TRACKS.forEach((t) => {
            const val = Number(parsed.bestScores[t.id]);
            if (Number.isFinite(val) && val > 0) safeBestScores[t.id] = Math.round(val);
          });
        }
        return {
          audioEnabled: typeof parsed.audioEnabled === 'boolean' ? parsed.audioEnabled : DEFAULT_SETTINGS.audioEnabled,
          volume: typeof parsed.volume === 'number' ? clamp(parsed.volume, 0, 100) : DEFAULT_SETTINGS.volume,
          musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
          musicVolume: typeof parsed.musicVolume === 'number' ? clamp(parsed.musicVolume, 0, 100) : DEFAULT_SETTINGS.musicVolume,
          sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
          sfxVolume: typeof parsed.sfxVolume === 'number' ? clamp(parsed.sfxVolume, 0, 100) : DEFAULT_SETTINGS.sfxVolume,
          fxEnabled: typeof parsed.fxEnabled === 'boolean' ? parsed.fxEnabled : DEFAULT_SETTINGS.fxEnabled,
          showFps: typeof parsed.showFps === 'boolean' ? parsed.showFps : DEFAULT_SETTINGS.showFps,
          trackId: TRACKS.some((t) => t.id === parsed.trackId) ? parsed.trackId : DEFAULT_SETTINGS.trackId,
          completedLevels: Array.isArray(parsed.completedLevels)
            ? parsed.completedLevels.filter((id) => TRACKS.some((t) => t.id === id))
            : [],
          bestScores: safeBestScores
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
     PHASE 16: FULL DUAL-BUS WEB AUDIO ENGINE (SFX, TWIN MOTORS & MUSIC)
     Strict autoplay gating: zero audio initializes before player interaction.
     ------------------------------------------------------------------------ */
  class AudioEngine {
    constructor(getSettings) {
      this.getSettings = getSettings;
      this.ctx = null;
      this.unlocked = false;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.engineGain = null;
      this.engineFilter = null;
      this.leftMotorOsc = null;
      this.rightMotorOsc = null;

      this.musicTimer = null;
      this.musicMode = 'off'; // 'off' | 'menu' | 'racing'
      this.musicStep = 0;
      this.musicLevel = 1;
      this.lastWarningTime = 0;
    }

    /**
     * Must ONLY be called from a real user gesture (pointerdown / keydown / click).
     */
    unlock() {
      this.unlocked = true;
      const ctx = this.ensureContext();
      if (ctx) {
        this.syncVolumes();
        if (this.musicMode !== 'off' && !this.musicTimer) {
          this.startMusicLoop();
        }
      }
      return Boolean(ctx);
    }

    ensureContext() {
      if (!this.unlocked) return null; // Never play or spawn AudioContext before interaction!
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        const ctx = new AudioCtx();
        this.masterGain = ctx.createGain();
        this.musicGain = ctx.createGain();
        this.sfxGain = ctx.createGain();
        this.engineGain = ctx.createGain();
        this.engineFilter = ctx.createBiquadFilter();

        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.value = 340;
        this.engineGain.gain.value = 0.0001;

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.sfxGain);
        this.masterGain.connect(ctx.destination);

        // Twin-motor continuous electric synth oscillators (Left & Right)
        this.leftMotorOsc = ctx.createOscillator();
        this.rightMotorOsc = ctx.createOscillator();
        this.leftMotorOsc.type = 'triangle';
        this.rightMotorOsc.type = 'sine';
        this.leftMotorOsc.frequency.value = 75;
        this.rightMotorOsc.frequency.value = 75;
        this.leftMotorOsc.connect(this.engineFilter);
        this.rightMotorOsc.connect(this.engineFilter);
        this.leftMotorOsc.start();
        this.rightMotorOsc.start();

        this.ctx = ctx;
        this.syncVolumes();
      } catch (_err) {
        return null;
      }
      return this.ctx;
    }

    syncVolumes() {
      if (!this.ctx || !this.masterGain) return;
      const s = this.getSettings();
      const now = this.ctx.currentTime;
      const master = s.audioEnabled ? (s.volume / 100) : 0;
      const music = s.musicEnabled ? (s.musicVolume / 100) * 0.28 : 0;
      const sfx = s.sfxEnabled ? (s.sfxVolume / 100) : 0;

      this.masterGain.gain.setTargetAtTime(master, now, 0.03);
      this.musicGain.gain.setTargetAtTime(music, now, 0.05);
      this.sfxGain.gain.setTargetAtTime(sfx, now, 0.025);
    }

    setMusicMode(mode, level) {
      this.musicMode = mode || 'off';
      if (level) this.musicLevel = level;
      if (this.musicMode === 'off') {
        this.stopMusicLoop();
      } else if (this.unlocked && !this.musicTimer) {
        this.startMusicLoop();
      } else if (this.musicTimer) {
        // Restart cleanly when tempo changes between menu and racing levels
        this.stopMusicLoop();
        if (this.unlocked) this.startMusicLoop();
      }
    }

    startMusicLoop() {
      this.stopMusicLoop();
      if (!this.unlocked || this.musicMode === 'off') return;
      const stepMs = this.musicMode === 'racing'
        ? (this.musicLevel === 3 ? 160 : (this.musicLevel === 2 ? 178 : 195))
        : 340;
      this.musicTimer = window.setInterval(() => this.playMusicStep(), stepMs);
    }

    stopMusicLoop() {
      if (this.musicTimer) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playPluck(freq, dur, gainPeak, destNode) {
      const ctx = this.ctx;
      if (!ctx || !destNode) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(freq * 4.2, now);
      filt.frequency.exponentialRampToValueAtTime(freq * 1.1, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(destNode);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    playMusicStep() {
      const s = this.getSettings();
      if (!this.unlocked || !this.ctx || !this.musicGain || !s.audioEnabled || !s.musicEnabled) return;
      if (this.ctx.state !== 'running') return;

      const step = this.musicStep % 16;
      this.musicStep += 1;

      if (this.musicMode === 'menu') {
        // Warm acoustic luthier workshop fingerpicking (Dmaj7 - Bm7 - Gmaj7 - A7)
        const arp = [
          146.83, 220.0, 277.18, 369.99,
          123.47, 185.0, 246.94, 293.66,
          196.0,  246.94, 293.66, 369.99,
          110.0,  164.81, 220.0, 329.63
        ];
        const f = arp[step];
        this.playPluck(f, 0.58, step % 4 === 0 ? 0.30 : 0.16, this.musicGain);
        if (step % 8 === 0) {
          this.playPluck(f * 0.5, 0.9, 0.22, this.musicGain);
        }
      } else if (this.musicMode === 'racing') {
        // Driving acoustic-meets-analog-racing groove
        const bassSeq = [
          146.83, 0, 146.83, 164.81,
          123.47, 0, 123.47, 146.83,
          196.0,  0, 196.0,  185.0,
          110.0,  0, 164.81, 130.81
        ];
        const melodySeq = [
          293.66, 369.99, 440.0, 369.99,
          246.94, 329.63, 392.0, 329.63,
          293.66, 369.99, 493.88, 392.0,
          329.63, 440.0, 554.37, 440.0
        ];
        if (bassSeq[step] > 0) {
          this.playPluck(bassSeq[step] * 0.5, 0.24, 0.28, this.musicGain);
        }
        if (step % 2 === 0 || this.musicLevel >= 2) {
          this.playPluck(melodySeq[step], 0.22, step % 4 === 0 ? 0.18 : 0.11, this.musicGain);
        }
        // Soft percussive metronome/brush tick on offbeats
        if (step % 2 === 1) {
          this.playNoiseTick(0.025, 0.055, this.musicGain);
        }
      }
    }

    playNoiseTick(dur, peak, dest) {
      const ctx = this.ctx;
      if (!ctx || !dest) return;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = buf;
      filt.type = 'highpass';
      filt.frequency.value = 3200;
      g.gain.value = peak;
      src.connect(filt);
      filt.connect(g);
      g.connect(dest);
      src.start();
    }

    updateEngineAudio(active, leftRpm, rightRpm, maxRpm, balanced) {
      if (!this.ctx || !this.engineGain || !this.leftMotorOsc || !this.rightMotorOsc) return;
      const s = this.getSettings();
      const now = this.ctx.currentTime;
      if (!active || !s.audioEnabled || !s.sfxEnabled || this.ctx.state !== 'running') {
        this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
        return;
      }
      const lNorm = clamp(leftRpm / (maxRpm || 6800), 0, 1);
      const rNorm = clamp(rightRpm / (maxRpm || 6800), 0, 1);
      const avg = (lNorm + rNorm) * 0.5;

      // Balanced motors sing in smooth unison; imbalance detunes them audibly!
      const baseHz = 62;
      this.leftMotorOsc.frequency.setTargetAtTime(baseHz + lNorm * 165, now, 0.06);
      this.rightMotorOsc.frequency.setTargetAtTime(baseHz + rNorm * 165 + (balanced ? 0.5 : 0), now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(240 + avg * 680, now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.018 + avg * 0.062, now, 0.06);
    }

    playTone(freq, duration, type, gainScale) {
      const s = this.getSettings();
      if (!this.unlocked || !s.audioEnabled || !s.sfxEnabled || s.volume <= 0 || s.sfxVolume <= 0) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.sfxGain) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const peak = gainScale || 0.08;

      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.68), now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    menuHover() {
      this.playTone(392, 0.032, 'sine', 0.025);
    }

    click() {
      this.playTone(520, 0.055, 'triangle', 0.08);
    }

    confirm() {
      this.playTone(440, 0.09, 'sine', 0.1);
      window.setTimeout(() => this.playTone(660, 0.14, 'triangle', 0.08), 55);
    }

    lapChime() {
      this.playTone(523.25, 0.12, 'triangle', 0.1);
      window.setTimeout(() => this.playTone(659.25, 0.14, 'triangle', 0.09), 80);
      window.setTimeout(() => this.playTone(783.99, 0.22, 'sine', 0.09), 160);
    }

    fretTick(potPos) {
      const freq = 340 + potPos * 110;
      this.playTone(freq, 0.032, 'triangle', 0.04);
    }

    balanceSnap() {
      this.playTone(587.33, 0.08, 'sine', 0.07);
    }

    imbalanceWarning() {
      const now = performance.now();
      if (now - this.lastWarningTime < 1150) return;
      this.lastWarningTime = now;
      this.playTone(280, 0.11, 'sawtooth', 0.045);
    }

    collisionBump(intensity) {
      const vol = clamp(intensity || 0.5, 0.15, 1) * 0.16;
      this.playTone(135, 0.12, 'sawtooth', vol);
      if (this.unlocked && this.ctx && this.sfxGain) {
        const s = this.getSettings();
        if (s.audioEnabled && s.sfxEnabled) {
          this.playNoiseTick(0.06, vol * 0.45, this.sfxGain);
        }
      }
    }

    finishFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        window.setTimeout(() => this.playTone(n, 0.24, 'triangle', 0.11), idx * 95);
      });
    }

    gameOverSound() {
      const notes = [329.63, 293.66, 246.94, 196.0];
      notes.forEach((n, idx) => {
        window.setTimeout(() => this.playTone(n, 0.22, 'sawtooth', 0.08), idx * 110);
      });
    }

    grandVictoryFanfare() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      notes.forEach((n, idx) => {
        window.setTimeout(() => this.playTone(n, 0.3, idx % 2 === 0 ? 'triangle' : 'sine', 0.11), idx * 90);
      });
    }

    electricZap() {
      this.playTone(920, 0.07, 'sawtooth', 0.09);
      window.setTimeout(() => this.playTone(210, 0.14, 'square', 0.08), 35);
    }

    tensionAlert() {
      this.playTone(415.3, 0.16, 'sawtooth', 0.08);
      this.playTone(440.0, 0.18, 'triangle', 0.07);
    }

    tensionResolve() {
      this.playTone(440.0, 0.16, 'triangle', 0.09);
      this.playTone(554.37, 0.18, 'triangle', 0.08);
      this.playTone(659.25, 0.24, 'sine', 0.09);
    }

    tensionFail() {
      this.playTone(196.0, 0.24, 'sawtooth', 0.1);
      this.playTone(207.65, 0.26, 'sawtooth', 0.09);
    }

    comboUp(mult) {
      const base = 440 + clamp(mult - 1, 0, 4) * 75;
      this.playTone(base, 0.09, 'triangle', 0.08);
      window.setTimeout(() => this.playTone(base * 1.25, 0.11, 'sine', 0.07), 45);
    }

    comboBreak() {
      this.playTone(240, 0.16, 'sawtooth', 0.09);
      window.setTimeout(() => this.playTone(160, 0.18, 'triangle', 0.08), 70);
    }

    countdownTick() {
      this.playTone(760, 0.045, 'sine', 0.06);
    }
  }

  /* ------------------------------------------------------------------------
     PHASE 8: COMBO & SCORE SYSTEM
     ------------------------------------------------------------------------ */
  class ComboSystem {
    constructor() {
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.multiplier = 1;
      this.balanceCharge = 0;     // 0..1 progress to next balanced combo step
      this.balancedSteps = 0;     // counts balanced streak completions
      this.overloadTimer = 0;     // continuous seconds in overload
      this.popTimer = 0;
      this.breakTimer = 0;
      this.breakdown = { balanced: 0, cleanPass: 0, tension: 0, lap: 0, tutorial: 0, timeBonus: 0, positionBonus: 0 };
    }

    reset() {
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.multiplier = 1;
      this.balanceCharge = 0;
      this.balancedSteps = 0;
      this.overloadTimer = 0;
      this.popTimer = 0;
      this.breakTimer = 0;
      this.breakdown = { balanced: 0, cleanPass: 0, tension: 0, lap: 0, tutorial: 0, timeBonus: 0, positionBonus: 0 };
    }

    addBreakdown(category, points) {
      const val = Math.max(0, Math.round(points || 0));
      if (!val) return 0;
      if (this.breakdown[category] === undefined) this.breakdown[category] = 0;
      this.breakdown[category] += val;
      this.score = Object.values(this.breakdown).reduce((sum, n) => sum + n, 0);
      return val;
    }

    computeMultiplier() {
      if (this.combo >= 12) return 5;
      if (this.combo >= 8) return 4;
      if (this.combo >= 5) return 3;
      if (this.combo >= 2) return 2;
      return 1;
    }

    addCombo(steps, basePoints, category) {
      this.combo += Math.max(1, steps || 1);
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.multiplier = this.computeMultiplier();
      const gained = Math.round((basePoints || 100) * this.multiplier);
      this.addBreakdown(category || 'balanced', gained);
      this.popTimer = 0.28;
      this.breakTimer = 0;
      return { gained, combo: this.combo, multiplier: this.multiplier };
    }

    breakCombo() {
      const hadCombo = this.combo > 0;
      this.combo = 0;
      this.multiplier = 1;
      this.balanceCharge = 0;
      this.overloadTimer = 0;
      if (hadCombo) {
        this.breakTimer = 0.55;
      }
      return hadCombo;
    }

    tickVisuals(dt) {
      if (this.popTimer > 0) this.popTimer = Math.max(0, this.popTimer - dt);
      if (this.breakTimer > 0) this.breakTimer = Math.max(0, this.breakTimer - dt);
    }
  }

  /* ------------------------------------------------------------------------
     PHASE 7: TRACK OBSTACLES & DISSONANT STRING TENSION SYSTEM
     ------------------------------------------------------------------------ */
  const OBSTACLE_BLUEPRINTS = {
    rosewood: [
      { type: 'wire',      frac: 0.22, side: -1 },
      { type: 'tension',   frac: 0.42, duration: 4.5, tolerance: 18 },
      { type: 'barrier',   frac: 0.61, speed: 0.95, widthRatio: 0.30 },
      { type: 'imbalance', frac: 0.76, pullDir: 1, strength: 0.42 },
      { type: 'narrow',    frac: 0.89, gapRatio: 0.72 }
    ],
    spruce: [
      { type: 'wire',      frac: 0.11, side: 1 },
      { type: 'imbalance', frac: 0.21, pullDir: -1, strength: 0.74 },
      { type: 'barrier',   frac: 0.32, speed: 2.0, widthRatio: 0.40 },
      { type: 'tension',   frac: 0.43, duration: 2.8, tolerance: 10 },
      { type: 'narrow',    frac: 0.54, gapRatio: 0.56 },
      { type: 'wire',      frac: 0.65, side: -1 },
      { type: 'imbalance', frac: 0.75, pullDir: 1, strength: 0.78 },
      { type: 'barrier',   frac: 0.84, speed: 2.2, widthRatio: 0.40 },
      { type: 'tension',   frac: 0.93, duration: 2.8, tolerance: 10 }
    ],
    brass: [
      { type: 'wire',      frac: 0.08, side: -1 },
      { type: 'barrier',   frac: 0.16, speed: 2.35, widthRatio: 0.42 },
      { type: 'tension',   frac: 0.25, duration: 2.4, tolerance: 9 },
      { type: 'imbalance', frac: 0.34, pullDir: 1, strength: 0.80 },
      { type: 'narrow',    frac: 0.43, gapRatio: 0.52 },
      { type: 'wire',      frac: 0.52, side: 1 },
      { type: 'barrier',   frac: 0.60, speed: 2.65, widthRatio: 0.42 },
      { type: 'tension',   frac: 0.68, duration: 2.4, tolerance: 9 },
      { type: 'imbalance', frac: 0.76, pullDir: -1, strength: 0.86 },
      { type: 'wire',      frac: 0.83, side: -1 },
      { type: 'barrier',   frac: 0.89, speed: 2.85, widthRatio: 0.40 },
      { type: 'tension',   frac: 0.94, duration: 2.4, tolerance: 9 }
    ]
  };

  const HAZARD_META = {
    wire:      { icon: '\u26A1', label: 'LIVE WIRE AHEAD' },
    barrier:   { icon: '\u26A0', label: 'MOVING BARRIER AHEAD' },
    tension:   { icon: '\u266A', label: 'TENSION ZONE AHEAD' },
    imbalance: { icon: '\u21C4', label: 'VOLTAGE SURGE AHEAD' },
    narrow:    { icon: '\u21E5', label: 'NARROW CHICANE AHEAD' }
  };

  class ObstacleSystem {
    constructor(track) {
      this.track = track;
      this.obstacles = [];
      this.buildFromTrack();
    }

    buildFromTrack() {
      const defs = OBSTACLE_BLUEPRINTS[this.track.id] || OBSTACLE_BLUEPRINTS.rosewood;
      this.obstacles = defs.map((def, idx) => {
        const dist = def.frac * this.track.totalLength;
        const sample = this.track.sampleAtDistance(dist);
        const warnDist = (dist - 155 + this.track.totalLength) % this.track.totalLength;
        const warnSample = this.track.sampleAtDistance(warnDist);
        return {
          ...def,
          id: idx,
          dist,
          x: sample.x,
          y: sample.y,
          tx: sample.tx,
          ty: sample.ty,
          nx: sample.nx,
          ny: sample.ny,
          angle: sample.angle,
          warnX: warnSample.x,
          warnY: warnSample.y,
          warnAngle: warnSample.angle,
          phase: idx * 1.7,
          barrierOffset: 0,
          cooldown: 0,
          prevLx: null,
          passAwarded: false
        };
      });
    }

    resetCooldowns() {
      for (let i = 0; i < this.obstacles.length; i++) {
        this.obstacles[i].cooldown = 0;
        this.obstacles[i].prevLx = null;
        this.obstacles[i].passAwarded = false;
      }
    }

    resetLapPasses() {
      for (let i = 0; i < this.obstacles.length; i++) {
        this.obstacles[i].passAwarded = false;
        this.obstacles[i].prevLx = null;
      }
    }

    update(dt, timeSec) {
      const hw = this.track.trackWidth * 0.5;
      for (let i = 0; i < this.obstacles.length; i++) {
        const ob = this.obstacles[i];
        if (ob.cooldown > 0) ob.cooldown = Math.max(0, ob.cooldown - dt);
        if (ob.type === 'barrier') {
          const maxShift = hw * (1 - ob.widthRatio * 0.92);
          ob.barrierOffset = Math.sin(timeSec * ob.speed + ob.phase) * maxShift;
        }
      }
    }

    findUpcomingWarning(playerCar) {
      const hw = this.track.trackWidth * 0.5;
      const fx = Math.cos(playerCar.angle);
      const fy = Math.sin(playerCar.angle);
      let best = null;
      let bestDist = 380;

      for (let i = 0; i < this.obstacles.length; i++) {
        const ob = this.obstacles[i];
        const dx = ob.x - playerCar.x;
        const dy = ob.y - playerCar.y;
        const d = Math.hypot(dx, dy);
        if (d > hw * 0.9 && d < bestDist) {
          const dot = (dx * fx + dy * fy) / (d || 1);
          if (dot > 0.45) {
            bestDist = d;
            best = ob;
          }
        }
      }
      return best;
    }

    render(ctx, timeSec, fxEnabled) {
      const tw = this.track.trackWidth;
      const hw = tw * 0.5 - 6;

      for (let i = 0; i < this.obstacles.length; i++) {
        const ob = this.obstacles[i];

        // Painted approach warning chevrons ahead of EVERY obstacle
        ctx.save();
        ctx.translate(ob.warnX, ob.warnY);
        ctx.rotate(ob.warnAngle);
        const pulse = 0.35 + 0.35 * Math.sin(timeSec * 5.2 + ob.phase);
        const warnColor = ob.type === 'tension'
          ? 'rgba(218, 138, 255, ' + pulse.toFixed(2) + ')'
          : (ob.type === 'wire' || ob.type === 'imbalance'
            ? 'rgba(114, 230, 188, ' + pulse.toFixed(2) + ')'
            : 'rgba(255, 138, 84, ' + pulse.toFixed(2) + ')');
        ctx.strokeStyle = warnColor;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        [-10, 8].forEach((cx) => {
          ctx.beginPath();
          ctx.moveTo(cx - 10, -24);
          ctx.lineTo(cx + 8, 0);
          ctx.lineTo(cx - 10, 24);
          ctx.stroke();
        });
        ctx.restore();

        // Main obstacle drawing
        ctx.save();
        ctx.translate(ob.x, ob.y);
        ctx.rotate(ob.angle);

        if (ob.type === 'wire') {
          const yStart = ob.side * hw;
          const yEnd = ob.side * 8;
          // Anchor insulator posts
          ctx.fillStyle = '#201812';
          ctx.strokeStyle = '#72e6bc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, yStart, 7, 0, Math.PI * 2);
          ctx.arc(0, yEnd, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Jagged arcing live electricity cable
          ctx.strokeStyle = '#72e6bc';
          ctx.lineWidth = 3.2;
          if (fxEnabled) {
            ctx.shadowColor = '#72e6bc';
            ctx.shadowBlur = 12;
          }
          ctx.beginPath();
          ctx.moveTo(0, yStart);
          const steps = 6;
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            const jy = lerp(yStart, yEnd, t);
            const jx = Math.sin(timeSec * 38 + s * 2.9 + ob.phase) * 9;
            ctx.lineTo(jx, jy);
          }
          ctx.lineTo(0, yEnd);
          ctx.stroke();

          ctx.strokeStyle = '#fff9d6';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (ob.type === 'barrier') {
          // Recessed brass slide groove
          ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
          ctx.fillRect(-5, -hw, 10, hw * 2);
          ctx.strokeStyle = 'rgba(216, 155, 60, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-5, -hw, 10, hw * 2);

          // Sliding mahogany & brass caliper barrier
          const barLen = tw * ob.widthRatio;
          const by = ob.barrierOffset;
          ctx.fillStyle = '#4e2716';
          ctx.strokeStyle = '#ff9a62';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(-10, by - barLen * 0.5, 20, barLen, 5);
          ctx.fill();
          ctx.stroke();

          // Caution stripes
          ctx.fillStyle = '#ffd27a';
          for (let sy = by - barLen * 0.36; sy <= by + barLen * 0.36; sy += 16) {
            ctx.fillRect(-8, sy - 3, 16, 6);
          }
        } else if (ob.type === 'tension') {
          // Glowing violet acoustic tension mat
          const zoneW = 68;
          ctx.fillStyle = 'rgba(130, 52, 180, 0.24)';
          ctx.strokeStyle = 'rgba(218, 138, 255, 0.65)';
          ctx.lineWidth = 2;
          ctx.fillRect(-zoneW * 0.5, -hw, zoneW, hw * 2);
          ctx.strokeRect(-zoneW * 0.5, -hw, zoneW, hw * 2);

          // 4 vibrating dissonant bronze strings across the track
          for (let s = 0; s < 4; s++) {
            const sx = -24 + s * 16;
            const vib = Math.sin(timeSec * (28 + s * 7) + ob.phase) * 5.5;
            ctx.strokeStyle = s % 2 === 0 ? '#f4c872' : '#e6a8ff';
            ctx.lineWidth = 1.6 + s * 0.25;
            ctx.beginPath();
            ctx.moveTo(sx, -hw);
            ctx.quadraticCurveTo(sx + vib, 0, sx, hw);
            ctx.stroke();
          }

          // String bridge pegs on both edges
          ctx.fillStyle = '#d89b3c';
          ctx.fillRect(-30, -hw - 6, 60, 8);
          ctx.fillRect(-30, hw - 2, 60, 8);
        } else if (ob.type === 'imbalance') {
          // Swirling copper voltage-induction coil pad
          const rad = Math.min(46, hw * 0.66);
          ctx.fillStyle = 'rgba(20, 40, 34, 0.62)';
          ctx.strokeStyle = '#72e6bc';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.rotate(timeSec * 3.8 * ob.pullDir);
          ctx.setLineDash([10, 8]);
          ctx.strokeStyle = '#f4c872';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, rad * 0.68, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#fff0cf';
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ob.pullDir < 0 ? '\u21C7' : '\u21C9', 0, 1);
        } else if (ob.type === 'narrow') {
          // Twin mahogany/brass luthier clamps pinching the track into a narrow path
          const gapHalf = tw * ob.gapRatio * 0.5;
          const clampLen = 84;
          const wallDepth = Math.max(14, hw - gapHalf);

          [-1, 1].forEach((side) => {
            const yTop = side === -1 ? -hw - 4 : gapHalf;
            ctx.fillStyle = '#3b2113';
            ctx.strokeStyle = '#ff9d66';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(-clampLen * 0.5, yTop, clampLen, wallDepth + 4, 5);
            ctx.fill();
            ctx.stroke();

            // Brass screw plate accent
            ctx.fillStyle = '#d89b3c';
            ctx.fillRect(-10, side === -1 ? -hw + 2 : hw - 10, 20, 8);
          });

          // Center precision corridor guide stripe
          ctx.strokeStyle = 'rgba(114, 230, 188, 0.52)';
          ctx.setLineDash([8, 8]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-clampLen * 0.5, 0);
          ctx.lineTo(clampLen * 0.5, 0);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.restore();
      }
    }
  }

  /* ------------------------------------------------------------------------
     PHASE 4: TWIN-MOTOR VOLTAGE DISTRIBUTION & POTENTIOMETER SYSTEM
     ------------------------------------------------------------------------ */
  class TwinMotorSystem {
    constructor() {
      this.potPos = 0;         // -1 (100% L / 0% R) .. 0 (50% / 50%) .. +1 (0% L / 100% R)
      this.mode = 'hold';      // 'hold' (manual tune) | 'auto' (spring return)
      this.optimalBand = 0.10; // Tightens on higher difficulty levels!
      this.isDragging = false;
      this.leftPct = 50;       // Integer 0..100, always leftPct + rightPct === 100
      this.rightPct = 50;
      this.leftVoltRatio = 0.5;
      this.rightVoltRatio = 0.5;
      this.leftVoltage = 6.0;
      this.rightVoltage = 6.0;
      this.efficiency = 1.0;
      this.balanceState = 'optimal'; // 'optimal' | 'tilted' | 'overload'
      this.limitState = 'none';      // 'none' | 'left' | 'right'
      this.leftRpm = 0;
      this.rightRpm = 0;
      this.leftRotorDeg = 0;
      this.rightRotorDeg = 0;
      this.lastTickTime = 0;
      this.pulseTimer = 0;
      this.stability = 1.0;    // 0..1 chassis stability driven by balance state
      this.balanceSum = 0;
      this.balanceCount = 0;
      this.recompute();
    }

    reset() {
      this.potPos = 0;
      this.isDragging = false;
      this.leftRpm = 0;
      this.rightRpm = 0;
      this.pulseTimer = 0;
      this.limitState = 'none';
      this.stability = 1.0;
      this.balanceSum = 0;
      this.balanceCount = 0;
      this.recompute();
    }

    getAverageBalancePct() {
      if (this.balanceCount === 0) return 100;
      return Math.round((this.balanceSum / this.balanceCount) * 100);
    }

    setPotPosition(pos, snapCenter) {
      if (!Number.isFinite(pos)) {
        return { changed: false, snappedToZero: false, clamped: false };
      }
      const clamped = pos < -1 || pos > 1;
      let next = clamp(pos, -1, 1);
      if (snapCenter && Math.abs(next) <= 0.04) next = 0;

      const changed = Math.abs(next - this.potPos) > 0.001;
      const snappedToZero = changed && next === 0 && this.potPos !== 0;
      this.potPos = next;
      if (changed) {
        this.pulseTimer = 0.16;
      }
      this.recompute();
      return { changed, snappedToZero, clamped };
    }

    setFromPercent(percentRight, snapCenter) {
      // percentRight: 0 (far left -> 100% L / 0% R) .. 100 (far right -> 0% L / 100% R)
      if (!Number.isFinite(percentRight)) {
        return { changed: false, snappedToZero: false, clamped: false };
      }
      const p = clamp(percentRight, 0, 100);
      return this.setPotPosition((p - 50) / 50, snapCenter);
    }

    getVoltageDistribution() {
      return {
        leftPct: this.leftPct,
        rightPct: this.rightPct,
        totalPct: this.leftPct + this.rightPct,
        leftVoltage: this.leftVoltage,
        rightVoltage: this.rightVoltage,
        balanced: this.balanceState === 'optimal',
        state: this.balanceState
      };
    }

    toggleMode() {
      this.mode = this.mode === 'hold' ? 'auto' : 'hold';
      return this.mode;
    }

    recompute() {
      // Strictly clamped 0..100% distribution that ALWAYS sums to 100%
      this.leftPct = clamp(Math.round(50 - this.potPos * 50), 0, 100);
      this.rightPct = 100 - this.leftPct;
      this.leftVoltRatio = this.leftPct / 100;
      this.rightVoltRatio = this.rightPct / 100;
      this.leftVoltage = this.leftVoltRatio * BUS_VOLTAGE;
      this.rightVoltage = this.rightVoltRatio * BUS_VOLTAGE;

      this.limitState = this.potPos <= -0.999
        ? 'left'
        : (this.potPos >= 0.999 ? 'right' : 'none');

      const imb = Math.abs(this.potPos);
      const band = this.optimalBand || 0.10;
      if (imb <= band) {
        this.balanceState = 'optimal';
        this.efficiency = 1.0 - (imb / band) * 0.02;
      } else if (imb <= 0.50) {
        this.balanceState = 'tilted';
        this.efficiency = 0.98 - ((imb - band) / (0.50 - band)) * 0.20;
      } else {
        this.balanceState = 'overload';
        this.efficiency = 0.78 - ((imb - 0.50) / 0.50) * 0.30;
      }
    }

    update(dt, input, speedRatio) {
      const steerDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let changedByKey = false;

      if (steerDir !== 0 && !this.isDragging) {
        const rate = this.mode === 'auto' ? 2.6 : 1.75;
        const res = this.setPotPosition(this.potPos + steerDir * rate * dt, false);
        changedByKey = res.changed;
      } else if (!this.isDragging && this.mode === 'auto' && Math.abs(this.potPos) > 0.001) {
        const returnStep = 3.2 * dt;
        const next = Math.abs(this.potPos) <= returnStep
          ? 0
          : this.potPos - Math.sign(this.potPos) * returnStep;
        this.setPotPosition(next, false);
      }

      this.pulseTimer = Math.max(0, this.pulseTimer - dt);

      // Compute realistic per-motor target RPM from 0..100% voltage share + load demand
      const throttleLoad = input.up
        ? 0.65 + speedRatio * 0.35
        : input.down
          ? 0.32
          : 0.14 + speedRatio * 0.52;

      const leftTargetRpm = clamp((this.leftVoltRatio / 0.5) * throttleLoad * MAX_MOTOR_RPM * 0.74, 0, MAX_MOTOR_RPM);
      const rightTargetRpm = clamp((this.rightVoltRatio / 0.5) * throttleLoad * MAX_MOTOR_RPM * 0.74, 0, MAX_MOTOR_RPM);

      const spool = Math.min(1, dt * 7.2);
      this.leftRpm = lerp(this.leftRpm, leftTargetRpm, spool);
      this.rightRpm = lerp(this.rightRpm, rightTargetRpm, spool);

      // Advance independent motor shaft angles (deg)
      this.leftRotorDeg = (this.leftRotorDeg + (this.leftRpm / 60) * 6.2 * dt) % 360;
      this.rightRotorDeg = (this.rightRotorDeg + (this.rightRpm / 60) * 6.2 * dt) % 360;

      // Update live stability rating based on voltage distribution & speed
      const targetStab = this.balanceState === 'optimal'
        ? 1.0
        : (this.balanceState === 'tilted'
          ? 0.88 - (Math.abs(this.potPos) - 0.1) * 0.45
          : 0.62 - (Math.abs(this.potPos) - 0.5) * 0.58 * (0.45 + speedRatio * 0.55));
      this.stability = lerp(this.stability, clamp(targetStab, 0.25, 1.0), Math.min(1, dt * 4.5));

      // Accumulate average voltage balance for finish summary
      if (speedRatio > 0.08) {
        this.balanceSum += clamp(1.0 - Math.abs(this.potPos) * 0.85, 0, 1);
        this.balanceCount += 1;
      }

      return changedByKey;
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
      this.laps = blueprint.laps || TOTAL_LAPS;
      this.playerMaxSpeed = blueprint.playerMaxSpeed || 485;
      this.playerAccel = blueprint.playerAccel || 430;
      this.optimalBand = blueprint.optimalBand || 0.10;
      this.streakDuration = blueprint.streakDuration || 3.2;
      this.scoreFactor = blueprint.scoreFactor || 1.0;
      this.driftPull = blueprint.driftPull || 0;
      this.trackWidth = blueprint.trackWidth;
      this.description = blueprint.description;
      this.accent = blueprint.accent;
      this.voltageColor = blueprint.voltageColor || blueprint.accent;
      this.surface = blueprint.surface;
      this.theme = blueprint.theme;
      this.samples = this.buildSpline(blueprint.controlPoints, 28);
      this.totalLength = 0;
      this.bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
      this.computeMetrics();
      // Phase 13: 3 Sequential Racing Checkpoints (25%, 50%, 75%)
      this.checkpoints = [0.25, 0.50, 0.75].map((frac, idx) => {
        const s = this.sampleAtDistance(frac * this.totalLength);
        return { index: idx, frac, x: s.x, y: s.y, tx: s.tx, ty: s.ty, nx: s.nx, ny: s.ny, angle: s.angle, cleared: false };
      });
      this.environment = new WorkshopEnvironment(this);
      this.obstacleSystem = new ObstacleSystem(this);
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

    renderWorld(ctx, timeSec, envState) {
      const w = this.trackWidth;
      const th = this.theme;
      const half = w * 0.5;

      // Drop shadow under track bed
      ctx.save();
      ctx.translate(0, 14);
      this.tracePath(ctx);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.lineWidth = w + 54;
      ctx.stroke();
      ctx.restore();

      // Outer beveled wooden workshop wall / shoulder
      this.tracePath(ctx);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = th.wallColor;
      ctx.lineWidth = w + 42;
      ctx.stroke();

      // Subtle outer brass barrier rail
      this.tracePath(ctx);
      ctx.strokeStyle = th.railColor;
      ctx.lineWidth = w + 20;
      ctx.stroke();

      // Dark inner trough separating rail from curbs
      this.tracePath(ctx);
      ctx.strokeStyle = '#140f0b';
      ctx.lineWidth = w + 12;
      ctx.stroke();

      // Alternating high-contrast fret-marker apex curbs
      ctx.save();
      this.tracePath(ctx);
      ctx.setLineDash([24, 24]);
      ctx.strokeStyle = th.railColor;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = w + 10;
      ctx.stroke();
      ctx.setLineDash([24, 24]);
      ctx.lineDashOffset = 24;
      ctx.strokeStyle = '#efe0c6';
      ctx.globalAlpha = 0.72;
      ctx.stroke();
      ctx.restore();

      // Main dark ebony/slate asphalt surface
      this.tracePath(ctx);
      ctx.strokeStyle = this.surface;
      ctx.lineWidth = w - 6;
      ctx.stroke();

      // Crisp inner & outer track edge boundary lines (offset visually via double stroke)
      this.tracePath(ctx);
      ctx.strokeStyle = 'rgba(241, 228, 204, 0.14)';
      ctx.lineWidth = w - 16;
      ctx.stroke();

      this.tracePath(ctx);
      ctx.strokeStyle = this.surface;
      ctx.lineWidth = w - 20;
      ctx.stroke();

      // Subtle darker rubber racing groove
      this.tracePath(ctx);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = w * 0.44;
      ctx.stroke();

      // Centerline copper fret-trace
      ctx.save();
      this.tracePath(ctx);
      ctx.setLineDash([18, 28]);
      ctx.strokeStyle = 'rgba(241, 228, 204, 0.22)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();

      // Start / Finish Fret-Line Gantry with illuminated race lamps
      // First draw Phase 13 sequential checkpoint gates (CP 1, CP 2, CP 3)
      if (this.checkpoints) {
        const cpHalf = (w - 14) * 0.5;
        for (let i = 0; i < this.checkpoints.length; i++) {
          const cp = this.checkpoints[i];
          ctx.save();
          ctx.translate(cp.x, cp.y);
          ctx.rotate(cp.angle);
          const color = cp.cleared ? '#82edc5' : 'rgba(244, 200, 114, 0.52)';
          ctx.strokeStyle = color;
          ctx.setLineDash([8, 8]);
          ctx.lineWidth = cp.cleared ? 3.5 : 2.2;
          ctx.beginPath();
          ctx.moveTo(0, -cpHalf);
          ctx.lineTo(0, cpHalf);
          ctx.stroke();
          ctx.setLineDash([]);

          // Side gate pylons
          ctx.fillStyle = cp.cleared ? '#4fb08d' : '#c8923a';
          ctx.beginPath();
          ctx.arc(0, -cpHalf - 8, 5, 0, Math.PI * 2);
          ctx.arc(0, cpHalf + 8, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      const start = this.samples[0];
      const angle = Math.atan2(start.ty, start.tx);
      ctx.save();
      ctx.translate(start.x, start.y);
      ctx.rotate(angle);

      const lineHalf = (w - 10) * 0.5;
      const rows = 2;
      const cols = 10;
      const cellW = 11;
      const cellH = (lineHalf * 2) / cols;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isLight = (r + c) % 2 === 0;
          ctx.fillStyle = isLight ? 'rgba(245, 232, 206, 0.94)' : 'rgba(18, 13, 10, 0.94)';
          ctx.fillRect(-cellW + r * cellW, -lineHalf + c * cellH, cellW, cellH);
        }
      }

      // Twin brass gantry bridge posts + overhead light bar shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(-8, -lineHalf - 24, 16, (lineHalf + 24) * 2);

      // Re-draw checkered line crisp on top of light shadow edge
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isLight = (r + c) % 2 === 0;
          ctx.fillStyle = isLight ? 'rgba(245, 232, 206, 0.95)' : 'rgba(18, 13, 10, 0.95)';
          ctx.fillRect(-cellW + r * cellW, -lineHalf + c * cellH, cellW, cellH);
        }
      }

      // Brass gantry stanchions
      ctx.fillStyle = '#d89b3c';
      ctx.strokeStyle = '#1a120b';
      ctx.lineWidth = 2;
      ctx.fillRect(-9, -half - 24, 18, 18);
      ctx.strokeRect(-9, -half - 24, 18, 18);
      ctx.fillRect(-9, half + 6, 18, 18);
      ctx.strokeRect(-9, half + 6, 18, 18);

      // Live chasing gantry bulbs + glowing finish-ready shimmer
      const finishReady = Boolean(envState && envState.finishReady);
      if (finishReady) {
        const sweepY = Math.sin(timeSec * 6.0) * lineHalf * 0.72;
        const glow = ctx.createRadialGradient(0, sweepY, 4, 0, sweepY, 56);
        glow.addColorStop(0, 'rgba(130, 237, 197, 0.58)');
        glow.addColorStop(0.6, 'rgba(244, 200, 114, 0.22)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(-38, -lineHalf - 6, 76, (lineHalf + 6) * 2);
      }

      const bulbCount = 5;
      for (let b = 0; b < bulbCount; b++) {
        const by = -lineHalf + 14 + (b / (bulbCount - 1)) * (lineHalf * 2 - 28);
        const phase = Math.sin(timeSec * (finishReady ? 12 : 4.5) - b * 0.9);
        const lit = phase > 0.25;
        ctx.fillStyle = lit
          ? (finishReady ? '#8bf0ca' : '#fff0cf')
          : 'rgba(216, 155, 60, 0.22)';
        ctx.beginPath();
        ctx.arc(0, by, lit ? 3.2 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live pulsing status LEDs on gantry towers
      const ledPulse = 0.65 + 0.35 * Math.sin(timeSec * (finishReady ? 9.5 : 5.2));
      ctx.fillStyle = (envState && envState.racing) || finishReady ? '#4fb08d' : th.beaconColor;
      ctx.globalAlpha = ledPulse;
      ctx.beginPath();
      ctx.arc(0, -half - 15, finishReady ? 6.0 : 4.5, 0, Math.PI * 2);
      ctx.arc(0, half + 15, finishReady ? 6.0 : 4.5, 0, Math.PI * 2);
      ctx.fill();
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
     ACOUSTIC WORKSHOP ENVIRONMENT (BENCHES, WIRING, MOTORS, POT DECK & LIGHTS)
     ------------------------------------------------------------------------ */
  class WorkshopEnvironment {
    constructor(track) {
      this.track = track;
      this.theme = track.theme;
      this.benches = [];
      this.equipment = [];
      this.junctions = [];
      this.wires = [];
      this.cornerMarkers = [];
      this.lamps = [];
      this.infieldSpot = { x: 0, y: 0, radius: 120 };
      this.motorBay = { x: 0, y: 0, w: 228, h: 104 };
      this.potDeck = { x: 0, y: 0, w: 214, h: 104 };
      this.motorPhase = 0;
      this.floorCache = null;
      this.floorCacheBounds = null;
      this.buildLayout();
      this.buildFloorCache();
    }

    buildFloorCache() {
      // Pre-render static wood planks, grain, nails, PCB grid & solder pads ONCE for silky 60 FPS!
      const b = this.track.bounds;
      const th = this.theme;
      const minX = Math.floor((b.minX - 960) / 110) * 110;
      const maxX = Math.ceil((b.maxX + 960) / 110) * 110;
      const minY = Math.floor((b.minY - 760) / 110) * 110;
      const maxY = Math.ceil((b.maxY + 760) / 110) * 110;
      const width = maxX - minX;
      const height = maxY - minY;
      const scale = 0.5; // Half-res crisp wood texture uses 4x less GPU memory!

      this.floorCacheBounds = { minX, minY, width, height };
      if (typeof document === 'undefined' || !document.createElement) return;
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(width * scale));
      off.height = Math.max(1, Math.round(height * scale));
      const octx = off.getContext('2d');
      if (!octx) return;

      octx.scale(scale, scale);
      octx.translate(-minX, -minY);

      const plankH = 88;
      let row = 0;
      for (let y = minY; y <= maxY; y += plankH) {
        octx.fillStyle = row % 2 === 0 ? th.plankBase : th.plankAlt;
        octx.fillRect(minX, y, width, plankH - 1);

        octx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        octx.fillRect(minX, y + plankH - 2, width, 2);

        octx.strokeStyle = th.plankGrain;
        octx.lineWidth = 1;
        octx.beginPath();
        octx.moveTo(minX, y + 22);
        octx.lineTo(maxX, y + 22);
        octx.moveTo(minX, y + 58);
        octx.lineTo(maxX, y + 58);
        octx.stroke();

        const offset = (row % 2) * 180;
        octx.fillStyle = 'rgba(216, 155, 60, 0.14)';
        for (let x = minX + offset; x < maxX; x += 360) {
          octx.fillRect(x, y, 2, plankH);
          octx.beginPath();
          octx.arc(x - 7, y + 14, 1.5, 0, Math.PI * 2);
          octx.arc(x - 7, y + plankH - 14, 1.5, 0, Math.PI * 2);
          octx.arc(x + 9, y + 14, 1.5, 0, Math.PI * 2);
          octx.arc(x + 9, y + plankH - 14, 1.5, 0, Math.PI * 2);
          octx.fill();
        }
        row += 1;
      }

      // PCB / cutting-mat measurement grid + circular solder pads
      const step = 120;
      octx.strokeStyle = th.matGrid;
      octx.lineWidth = 1;
      octx.beginPath();
      for (let x = minX; x <= maxX; x += step) {
        octx.moveTo(x, minY);
        octx.lineTo(x, maxY);
      }
      for (let y = minY; y <= maxY; y += step) {
        octx.moveTo(minX, y);
        octx.lineTo(maxX, y);
      }
      octx.stroke();

      octx.strokeStyle = th.wirePrimary;
      octx.globalAlpha = 0.16;
      octx.beginPath();
      for (let x = minX; x <= maxX; x += step * 2) {
        for (let y = minY; y <= maxY; y += step * 2) {
          octx.moveTo(x + 4, y);
          octx.arc(x, y, 4, 0, Math.PI * 2);
        }
      }
      octx.stroke();
      this.floorCache = off;
    }

    findClearSpot(targetX, targetY, minClearance) {
      const t = this.track;
      if (t.findClosestSample(targetX, targetY).dist >= minClearance) {
        return { x: targetX, y: targetY };
      }
      // Spiral search outward until clear of the racing asphalt
      for (let r = 30; r <= 420; r += 30) {
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          const px = targetX + Math.cos(ang) * r;
          const py = targetY + Math.sin(ang) * r;
          if (t.findClosestSample(px, py).dist >= minClearance) {
            return { x: px, y: py };
          }
        }
      }
      return { x: targetX, y: targetY - minClearance };
    }

    buildLayout() {
      const t = this.track;
      const b = t.bounds;
      const cx = (b.minX + b.maxX) * 0.5;
      const cy = (b.minY + b.maxY) * 0.5;
      const hw = t.trackWidth * 0.5;

      // 1. Largest open infield anchor for the guitar/soundboard centerpiece
      let bestX = cx;
      let bestY = cy;
      let bestDist = 0;
      for (let gx = -260; gx <= 260; gx += 40) {
        for (let gy = -180; gy <= 180; gy += 36) {
          const d = t.findClosestSample(cx + gx, cy + gy).dist;
          if (d > bestDist) {
            bestDist = d;
            bestX = cx + gx;
            bestY = cy + gy;
          }
        }
      }
      this.infieldSpot = {
        x: bestX,
        y: bestY,
        radius: clamp(bestDist - hw - 34, 58, 170)
      };

      // 2. Twin Motor Racing System bay (safely clear above top straight)
      const topClear = b.minY - hw - 122;
      const motorPos = this.findClearSpot(cx - 135, topClear, hw + 96);
      this.motorBay = { x: motorPos.x, y: motorPos.y, w: 226, h: 102 };

      // 3. Master Potentiometer Control Deck (right beside the Twin Motor Bay)
      const potPos = this.findClearSpot(cx + 135, topClear, hw + 96);
      this.potDeck = { x: potPos.x, y: potPos.y, w: 212, h: 102 };

      // 4. Wooden workshop benches framing the outer circuit perimeter
      const benchDefs = [
        { x: b.minX - hw - 175, y: cy - 110, w: 120, h: 280, angle: -0.04, prop: 'chisels' },
        { x: b.minX - hw - 165, y: cy + 210, w: 118, h: 190, angle: 0.05, prop: 'pegs' },
        { x: b.maxX + hw + 175, y: cy - 90, w: 126, h: 290, angle: 0.03, prop: 'solder' },
        { x: b.maxX + hw + 165, y: cy + 225, w: 118, h: 185, angle: -0.04, prop: 'ruler' },
        { x: cx - 320, y: b.maxY + hw + 138, w: 260, h: 98, angle: 0.01, prop: 'multimeter' },
        { x: cx + 220, y: b.maxY + hw + 142, w: 250, h: 96, angle: -0.02, prop: 'amp' }
      ];
      benchDefs.forEach((def) => {
        const safe = this.findClearSpot(def.x, def.y, hw + 108);
        this.benches.push({ ...def, x: safe.x, y: safe.y });
      });

      // 5. Additional workshop equipment pockets (loupe, tuning forks, vacuum tubes)
      this.equipment = [
        { type: 'coil', ...this.findClearSpot(b.minX - hw - 78, b.minY - 40, hw + 64) },
        { type: 'tubes', ...this.findClearSpot(b.maxX + hw + 88, b.minY - 30, hw + 68) },
        { type: 'forks', ...this.findClearSpot(cx - 20, b.maxY + hw + 132, hw + 78) },
        { type: 'loupe', ...this.findClearSpot(b.minX + 40, b.maxY + hw + 115, hw + 72) }
      ];

      // 6. Corner high-curvature detection for chevron brake-boards & warning beacons
      const pts = t.samples;
      const n = pts.length;
      const step = 12;
      let lastCornerIdx = -24;
      for (let i = 0; i < n; i += 4) {
        const prev = pts[(i - step + n) % n];
        const curr = pts[i];
        const next = pts[(i + step) % n];
        const a1 = Math.atan2(curr.y - prev.y, curr.x - prev.x);
        const a2 = Math.atan2(next.y - curr.y, next.x - curr.x);
        const turn = normalizeAngle(a2 - a1);
        if (Math.abs(turn) > 0.42 && i - lastCornerIdx > 18) {
          lastCornerIdx = i;
          const side = turn > 0 ? -1 : 1; // outside of corner
          const ox = curr.x + curr.nx * side * (hw + 44);
          const oy = curr.y + curr.ny * side * (hw + 44);
          this.cornerMarkers.push({
            x: ox,
            y: oy,
            angle: Math.atan2(curr.ty, curr.tx),
            side,
            phase: i * 0.25
          });
          this.lamps.push({ x: ox, y: oy, r: 175 });
        }
      }

      // Add overhead pendant lamp glow over motor bay, pot deck, and start line
      const start = pts[0];
      this.lamps.push({ x: this.motorBay.x, y: this.motorBay.y, r: 220 });
      this.lamps.push({ x: this.potDeck.x, y: this.potDeck.y, r: 220 });
      this.lamps.push({ x: start.x, y: start.y, r: 240 });
      this.lamps.push({ x: this.infieldSpot.x, y: this.infieldSpot.y, r: 260 });

      // 7. Electrical junction boxes & routed wire harnesses
      const jCoords = [
        [b.minX - hw - 64, cy - 200],
        [b.maxX + hw + 64, cy - 185],
        [b.minX - hw - 58, cy + 165],
        [b.maxX + hw + 62, cy + 160]
      ];
      jCoords.forEach(([jx, jy], idx) => {
        const s = this.findClearSpot(jx, jy, hw + 58);
        this.junctions.push({ x: s.x, y: s.y, label: 'J' + (idx + 1), phase: idx * 1.4 });
      });

      // Route copper & patina harnesses linking Twin Motor Bay, Pot Deck, Start & Junctions
      const startTop = {
        x: start.x + start.nx * (hw + 18),
        y: start.y + start.ny * (hw + 18)
      };
      this.wires = [
        {
          a: { x: this.motorBay.x + this.motorBay.w * 0.5, y: this.motorBay.y - 14 },
          b: { x: this.potDeck.x - this.potDeck.w * 0.5, y: this.potDeck.y - 14 },
          ctrl: { x: (this.motorBay.x + this.potDeck.x) * 0.5, y: this.motorBay.y - 46 },
          color: this.theme.wirePrimary,
          speed: 0.72
        },
        {
          a: { x: this.motorBay.x + this.motorBay.w * 0.5, y: this.motorBay.y + 18 },
          b: { x: this.potDeck.x - this.potDeck.w * 0.5, y: this.potDeck.y + 18 },
          ctrl: { x: (this.motorBay.x + this.potDeck.x) * 0.5, y: this.motorBay.y + 52 },
          color: this.theme.wireSecondary,
          speed: 0.58
        },
        {
          a: { x: this.motorBay.x, y: this.motorBay.y + this.motorBay.h * 0.5 },
          b: startTop,
          ctrl: { x: (this.motorBay.x + startTop.x) * 0.5 - 30, y: (this.motorBay.y + startTop.y) * 0.5 - 24 },
          color: this.theme.wirePrimary,
          speed: 0.48
        },
        {
          a: { x: this.potDeck.x, y: this.potDeck.y + this.potDeck.h * 0.5 },
          b: startTop,
          ctrl: { x: (this.potDeck.x + startTop.x) * 0.5 + 30, y: (this.potDeck.y + startTop.y) * 0.5 - 24 },
          color: this.theme.wireSecondary,
          speed: 0.52
        },
        {
          a: { x: this.motorBay.x - this.motorBay.w * 0.5, y: this.motorBay.y },
          b: this.junctions[0],
          ctrl: { x: this.junctions[0].x + 80, y: this.motorBay.y - 25 },
          color: this.theme.wirePrimary,
          speed: 0.34
        },
        {
          a: { x: this.potDeck.x + this.potDeck.w * 0.5, y: this.potDeck.y },
          b: this.junctions[1],
          ctrl: { x: this.junctions[1].x - 80, y: this.potDeck.y - 25 },
          color: this.theme.wireSecondary,
          speed: 0.38
        },
        {
          a: this.junctions[0],
          b: this.junctions[2],
          ctrl: { x: this.junctions[0].x - 54, y: cy },
          color: this.theme.wireSecondary,
          speed: 0.25
        },
        {
          a: this.junctions[1],
          b: this.junctions[3],
          ctrl: { x: this.junctions[1].x + 54, y: cy },
          color: this.theme.wirePrimary,
          speed: 0.29
        }
      ];
    }

    renderFloor(ctx, timeSec, envState) {
      // Single ultra-fast blit from cached offscreen workshop floor canvas!
      if (this.floorCache && this.floorCacheBounds) {
        const fb = this.floorCacheBounds;
        ctx.drawImage(this.floorCache, fb.minX, fb.minY, fb.width, fb.height);
      }

      // Infield guitar-inspired soundboard centerpiece
      this.renderInfieldSoundboard(ctx, timeSec, envState);

      // Electrical wire harnesses + animated glowing current pulses
      this.renderWires(ctx, timeSec, envState);

      // Wooden perimeter workshop benches & tools
      this.renderBenches(ctx);
      this.renderEquipment(ctx, timeSec);

      // Junction boxes
      this.renderJunctions(ctx, timeSec);

      // Twin Motor Racing System & Potentiometer Control Area
      this.renderTwinMotorBay(ctx, timeSec, envState);
      this.renderPotentiometerDeck(ctx, timeSec, envState);
    }

    renderInfieldSoundboard(ctx, timeSec, envState) {
      const spot = this.infieldSpot;
      const th = this.theme;
      const r = spot.radius;

      ctx.save();
      ctx.translate(spot.x, spot.y);

      // Soft shadow beneath recessed soundboard mat
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 8, r * 1.15, r * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soundboard silhouette
      ctx.fillStyle = th.soundboardTint;
      ctx.strokeStyle = th.soundboardEdge;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.56;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.12, r * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (th.infieldStyle === 'rosette') {
        // Level 1: Classic Acoustic Guitar Rosette + Soundhole + Bridge
        ctx.fillStyle = '#0e0906';
        ctx.beginPath();
        ctx.arc(-r * 0.14, 0, r * 0.42, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = th.soundboardEdge;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-r * 0.14, 0, r * 0.47, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = '#f5e4c3';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-r * 0.14, 0, r * 0.54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Rosewood bridge & 6 shimmering bronze strings
        ctx.fillStyle = '#24140c';
        ctx.fillRect(r * 0.46, -r * 0.42, 16, r * 0.84);
        ctx.strokeStyle = 'rgba(244, 200, 114, 0.36)';
        for (let i = 0; i < 6; i++) {
          const sy = -r * 0.32 + i * (r * 0.128);
          const vib = Math.sin(timeSec * (12 + i * 3)) * (envState.speedRatio * 2.5);
          ctx.lineWidth = 0.8 + i * 0.22;
          ctx.beginPath();
          ctx.moveTo(-r * 0.9, sy);
          ctx.quadraticCurveTo(-r * 0.1, sy + vib, r * 0.54, sy);
          ctx.stroke();
        }
      } else if (th.infieldStyle === 'fholes') {
        // Level 2: Spruce Resonance Lab — Expanding Soundwaves, Equalizer & Twin f-holes
        // Rotating brass vernier compass ring
        ctx.save();
        ctx.rotate(timeSec * 0.18);
        ctx.strokeStyle = 'rgba(114, 230, 188, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Animated expanding acoustic resonance ripples synced to motor RPM
        const rippleRate = 0.55 + envState.speedRatio * 0.95;
        for (let k = 0; k < 2; k++) {
          const phase = (timeSec * rippleRate + k * 0.5) % 1;
          ctx.strokeStyle = th.soundboardEdge;
          ctx.globalAlpha = (1 - phase) * 0.42;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * (0.28 + phase * 0.72), r * (0.22 + phase * 0.58), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Animated 10-bar Resonance Equalizer along centerline
        const barCount = 10;
        const eqW = r * 0.96;
        const barStep = eqW / barCount;
        ctx.fillStyle = th.soundboardEdge;
        for (let i = 0; i < barCount; i++) {
          const hNorm = 0.25 + 0.75 * Math.abs(Math.sin(timeSec * (3.2 + envState.speedRatio * 4.5) + i * 0.75));
          const bh = r * 0.44 * hNorm;
          ctx.globalAlpha = 0.28 + hNorm * 0.32;
          ctx.fillRect(-eqW * 0.5 + i * barStep + 2, -bh * 0.5, Math.max(3, barStep - 4), bh);
        }
        ctx.globalAlpha = 1;

        // Twin violin f-holes
        [-1, 1].forEach((dir) => {
          ctx.save();
          ctx.scale(dir, 1);
          ctx.fillStyle = '#09100c';
          ctx.strokeStyle = th.soundboardEdge;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(r * 0.28, -r * 0.46);
          ctx.bezierCurveTo(r * 0.60, -r * 0.22, r * 0.22, r * 0.14, r * 0.46, r * 0.44);
          ctx.bezierCurveTo(r * 0.30, r * 0.20, r * 0.66, -r * 0.16, r * 0.39, -r * 0.46);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
      } else {
        // Level 3: Copper Overdrive Bay — Counter-rotating Inductor Gears, Tesla Arcs & VU Ring
        const spinRate = 0.4 + envState.speedRatio * 1.1;

        // Outer radial power VU arc
        ctx.strokeStyle = 'rgba(255, 157, 102, 0.24)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.88, Math.PI * 0.75, Math.PI * 2.25);
        ctx.stroke();

        ctx.strokeStyle = th.voltageColor;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.88, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * (0.25 + envState.speedRatio * 0.75));
        ctx.stroke();

        // Outer clockwise copper gear ring
        ctx.save();
        ctx.rotate(timeSec * spinRate);
        ctx.setLineDash([14, 10]);
        ctx.strokeStyle = th.soundboardEdge;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Inner counter-rotating gold coil ring
        ctx.save();
        ctx.rotate(-timeSec * spinRate * 1.6);
        ctx.setLineDash([8, 12]);
        ctx.strokeStyle = '#f7d279';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // High-voltage Tesla spark arcs across the capacitor core
        ctx.save();
        ctx.strokeStyle = '#ffefbe';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.38 + 0.45 * Math.abs(Math.sin(timeSec * 14));
        for (let a = 0; a < 3; a++) {
          const ang = (a / 3) * Math.PI * 2 + timeSec * 1.8;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang + 0.16) * r * 0.24, Math.sin(ang + 0.16) * r * 0.24);
          ctx.lineTo(Math.cos(ang) * r * 0.40, Math.sin(ang) * r * 0.40);
          ctx.stroke();
        }
        ctx.restore();

        // Central overdrive capacitor core
        ctx.fillStyle = '#140a07';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = th.voltageColor;
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(timeSec * 6.5);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    renderWires(ctx, timeSec, envState) {
      const fx = envState.fxEnabled;
      const pulseSpeedBoost = 1 + envState.speedRatio * 1.4;

      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < this.wires.length; i++) {
        const w = this.wires[i];
        // Cable shadow
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(w.a.x, w.a.y + 4);
        ctx.quadraticCurveTo(w.ctrl.x, w.ctrl.y + 4, w.b.x, w.b.y + 4);
        ctx.stroke();

        // Outer braided insulation
        ctx.strokeStyle = '#18120e';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(w.a.x, w.a.y);
        ctx.quadraticCurveTo(w.ctrl.x, w.ctrl.y, w.b.x, w.b.y);
        ctx.stroke();

        // Colored conductor trace
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(w.a.x, w.a.y);
        ctx.quadraticCurveTo(w.ctrl.x, w.ctrl.y, w.b.x, w.b.y);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Dual-layer glowing voltage pulse traveling along the wire
        if (fx) {
          const t = (timeSec * w.speed * pulseSpeedBoost + i * 0.21) % 1;
          const inv = 1 - t;
          const px = inv * inv * w.a.x + 2 * inv * t * w.ctrl.x + t * t * w.b.x;
          const py = inv * inv * w.a.y + 2 * inv * t * w.ctrl.y + t * t * w.b.y;
          ctx.fillStyle = w.color;
          ctx.globalAlpha = 0.36;
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff8e2';
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    renderBenches(ctx) {
      const th = this.theme;
      for (let i = 0; i < this.benches.length; i++) {
        const b = this.benches[i];
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const hw = b.w * 0.5;
        const hh = b.h * 0.5;

        // Soft drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        ctx.beginPath();
        ctx.roundRect(-hw + 8, -hh + 10, b.w, b.h, 8);
        ctx.fill();

        // Main butcher-block benchtop
        ctx.fillStyle = th.benchTint;
        ctx.strokeStyle = '#8b6226';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, b.w, b.h, 7);
        ctx.fill();
        ctx.stroke();

        // Subtle slat lines
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.lineWidth = 1;
        const vertical = b.h > b.w;
        if (vertical) {
          for (let sx = -hw + 24; sx < hw; sx += 24) {
            ctx.beginPath();
            ctx.moveTo(sx, -hh + 4);
            ctx.lineTo(sx, hh - 4);
            ctx.stroke();
          }
        } else {
          for (let sy = -hh + 22; sy < hh; sy += 22) {
            ctx.beginPath();
            ctx.moveTo(-hw + 4, sy);
            ctx.lineTo(hw - 4, sy);
            ctx.stroke();
          }
        }

        // Brass corner reinforcement brackets
        ctx.fillStyle = '#c8923a';
        const br = 8;
        ctx.fillRect(-hw + 3, -hh + 3, br, br);
        ctx.fillRect(hw - br - 3, -hh + 3, br, br);
        ctx.fillRect(-hw + 3, hh - br - 3, br, br);
        ctx.fillRect(hw - br - 3, hh - br - 3, br, br);

        // Benchtop props (tools, rulers, solder spool, multimeter, amp)
        if (b.prop === 'chisels') {
          for (let c = 0; c < 3; c++) {
            const cy = -44 + c * 36;
            ctx.fillStyle = '#6f4022';
            ctx.fillRect(-26, cy, 30, 12);
            ctx.fillStyle = '#c8c8c0';
            ctx.fillRect(4, cy + 2, 34, 8);
          }
        } else if (b.prop === 'pegs') {
          for (let p = 0; p < 6; p++) {
            const px = -24 + (p % 2) * 34;
            const py = -50 + Math.floor(p / 2) * 42;
            ctx.fillStyle = '#1b140f';
            ctx.beginPath();
            ctx.arc(px, py, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#d89b3c';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        } else if (b.prop === 'solder') {
          ctx.fillStyle = '#332922';
          ctx.beginPath();
          ctx.arc(0, -34, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#c4c8cc';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, -34, 15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#8b6226';
          ctx.fillRect(-22, 18, 44, 62);
          ctx.fillStyle = '#181412';
          ctx.fillRect(-16, 26, 32, 34);
        } else if (b.prop === 'ruler') {
          ctx.fillStyle = '#c8a15a';
          ctx.fillRect(-12, -62, 24, 124);
          ctx.strokeStyle = '#24180e';
          ctx.lineWidth = 1.2;
          for (let ty = -54; ty < 56; ty += 10) {
            ctx.beginPath();
            ctx.moveTo(-12, ty);
            ctx.lineTo(ty % 20 === 0 ? 0 : -5, ty);
            ctx.stroke();
          }
        } else if (b.prop === 'multimeter') {
          ctx.fillStyle = '#b98229';
          ctx.beginPath();
          ctx.roundRect(-42, -30, 84, 60, 6);
          ctx.fill();
          ctx.fillStyle = '#1d2d25';
          ctx.fillRect(-32, -22, 64, 20);
          ctx.fillStyle = '#1b140f';
          ctx.beginPath();
          ctx.arc(0, 13, 12, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.prop === 'amp') {
          ctx.fillStyle = '#1b1511';
          ctx.strokeStyle = '#d89b3c';
          ctx.lineWidth = 2;
          ctx.fillRect(-74, -26, 148, 52);
          ctx.strokeRect(-74, -26, 148, 52);
          for (let k = -52; k <= 52; k += 26) {
            ctx.fillStyle = '#d89b3c';
            ctx.beginPath();
            ctx.arc(k, 0, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }
    }

    renderEquipment(ctx, timeSec) {
      const th = this.theme;
      for (let i = 0; i < this.equipment.length; i++) {
        const eq = this.equipment[i];
        ctx.save();
        ctx.translate(eq.x, eq.y);

        if (eq.type === 'coil') {
          ctx.fillStyle = '#1c140e';
          ctx.strokeStyle = th.wirePrimary;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = th.wireSecondary;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.stroke();
        } else if (eq.type === 'tubes') {
          ctx.fillStyle = '#1c1612';
          ctx.fillRect(-38, -22, 76, 44);
          ctx.strokeStyle = '#8a6024';
          ctx.strokeRect(-38, -22, 76, 44);
          const glow = 0.55 + 0.35 * Math.sin(timeSec * 4.2);
          [-20, 0, 20].forEach((tx) => {
            ctx.fillStyle = 'rgba(255, 162, 76, ' + glow.toFixed(2) + ')';
            ctx.beginPath();
            ctx.arc(tx, 0, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 232, 194, 0.45)';
            ctx.stroke();
          });
        } else if (eq.type === 'forks') {
          ctx.strokeStyle = '#d4d8dc';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(-10, -16);
          ctx.lineTo(-10, 6);
          ctx.quadraticCurveTo(0, 16, 10, 6);
          ctx.lineTo(10, -16);
          ctx.moveTo(0, 12);
          ctx.lineTo(0, 26);
          ctx.stroke();
        } else if (eq.type === 'loupe') {
          ctx.fillStyle = 'rgba(140, 224, 200, 0.14)';
          ctx.strokeStyle = '#d89b3c';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(14, 14);
          ctx.lineTo(30, 30);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    renderJunctions(ctx, timeSec) {
      const th = this.theme;
      for (let i = 0; i < this.junctions.length; i++) {
        const j = this.junctions[i];
        ctx.save();
        ctx.translate(j.x, j.y);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.fillRect(-20, -16, 44, 38);

        ctx.fillStyle = '#201914';
        ctx.strokeStyle = th.railColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-22, -19, 44, 38, 5);
        ctx.fill();
        ctx.stroke();

        const blink = 0.45 + 0.55 * Math.sin(timeSec * 3.8 + j.phase);
        ctx.fillStyle = th.beaconColor;
        ctx.globalAlpha = blink;
        ctx.beginPath();
        ctx.arc(11, -9, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = 'rgba(241, 228, 204, 0.72)';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(j.label, -4, 4);
        ctx.restore();
      }
    }

    renderTwinMotorBay(ctx, timeSec, envState) {
      const bay = this.motorBay;
      const th = this.theme;
      const leftRatio = envState.leftVoltRatio !== undefined ? envState.leftVoltRatio : 0.5;
      const rightRatio = envState.rightVoltRatio !== undefined ? envState.rightVoltRatio : 0.5;
      const leftSpeed = 1.6 + (envState.leftRpmNorm !== undefined ? envState.leftRpmNorm : envState.speedRatio) * 14.0;
      const rightSpeed = 1.6 + (envState.rightRpmNorm !== undefined ? envState.rightRpmNorm : envState.speedRatio) * 14.0;

      ctx.save();
      ctx.translate(bay.x, bay.y);

      const hw = bay.w * 0.5;
      const hh = bay.h * 0.5;

      // Platform shadow & anodized housing
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.roundRect(-hw + 6, -hh + 8, bay.w, bay.h, 10);
      ctx.fill();

      ctx.fillStyle = '#1b1511';
      ctx.strokeStyle = envState.balanceState === 'overload' ? '#e26240' : th.railColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, bay.w, bay.h, 10);
      ctx.fill();
      ctx.stroke();

      // Label plate
      ctx.fillStyle = 'rgba(244, 200, 114, 0.85)';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TWIN MOTOR DRIVE SYSTEM', 0, -hh + 15);

      // Draw Motor A (Left) and Motor B (Right) driven independently by voltage share
      [-56, 56].forEach((mx, idx) => {
        const voltShare = idx === 0 ? leftRatio : rightRatio;
        const spin = idx === 0 ? leftSpeed : -rightSpeed;
        const overloaded = voltShare > 0.75;

        ctx.save();
        ctx.translate(mx, 8);

        // Stator housing & cooling heatsink fins
        ctx.fillStyle = '#2d221a';
        ctx.strokeStyle = overloaded ? '#ff8d6b' : '#c98e35';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Spinning rotor coils + subtle luminous motion-blur ring at high RPM
        const speedBlur = clamp((idx === 0 ? envState.leftRpmNorm : envState.rightRpmNorm) || envState.speedRatio, 0, 1);
        if (speedBlur > 0.35) {
          ctx.strokeStyle = th.motorGlow;
          ctx.globalAlpha = (speedBlur - 0.35) * 0.42;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.save();
        ctx.rotate(timeSec * spin);
        for (let b = 0; b < 6; b++) {
          ctx.rotate(Math.PI / 3);
          ctx.fillStyle = b % 2 === 0 ? th.wirePrimary : th.wireSecondary;
          ctx.fillRect(6, -3.5, 17, 7);
        }
        ctx.restore();

        // Live voltage distribution arc ring
        ctx.strokeStyle = overloaded ? '#ff8d6b' : th.motorGlow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 34, -Math.PI * 0.75, -Math.PI * 0.75 + (Math.PI * 1.5) * voltShare);
        ctx.stroke();

        // Center brass spindle cap
        ctx.fillStyle = '#f4c872';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f1e4cc';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(idx === 0 ? 'M-L' : 'M-R', 0, 41);
        ctx.restore();
      });

      // Center drive link bar
      ctx.fillStyle = '#d89b3c';
      ctx.fillRect(-20, 5, 40, 6);
      ctx.restore();
    }

    renderPotentiometerDeck(ctx, timeSec, envState) {
      const deck = this.potDeck;
      const th = this.theme;

      ctx.save();
      ctx.translate(deck.x, deck.y);

      const hw = deck.w * 0.5;
      const hh = deck.h * 0.5;

      // Shadow & control deck plate
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.roundRect(-hw + 6, -hh + 8, deck.w, deck.h, 10);
      ctx.fill();

      ctx.fillStyle = '#1b1511';
      ctx.strokeStyle = th.railColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, deck.w, deck.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 200, 114, 0.85)';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('POTENTIOMETER CONTROL DECK', 0, -hh + 15);

      // 3 Interactive Rotary Knobs: GAIN, TONE, DRIVE
      const knobs = [
        { x: -64, label: 'GAIN', val: clamp(0.25 + envState.speedRatio * 0.75, 0, 1) },
        { x: 0, label: 'TONE', val: clamp(0.5 + envState.steerRatio * 0.45 + Math.sin(timeSec * 0.9) * (envState.racing ? 0 : 0.25), 0, 1) },
        { x: 64, label: 'DRIVE', val: clamp(envState.drifting ? 0.95 : 0.2 + envState.speedRatio * 0.7, 0, 1) }
      ];

      knobs.forEach((k) => {
        ctx.save();
        ctx.translate(k.x, 8);

        // Scale arc
        ctx.strokeStyle = 'rgba(241, 228, 204, 0.2)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 24, Math.PI * 0.75, Math.PI * 2.25);
        ctx.stroke();

        // Active value glow arc
        ctx.strokeStyle = th.motorGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 24, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * k.val);
        ctx.stroke();

        // Knurled dark ebony knob
        ctx.fillStyle = '#2b2018';
        ctx.strokeStyle = '#c98e35';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Indicator needle
        const ang = -Math.PI * 0.75 + Math.PI * 1.5 * k.val - Math.PI * 0.5;
        ctx.strokeStyle = '#fff0cf';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * 14, Math.sin(ang) * 14);
        ctx.stroke();

        ctx.fillStyle = '#f1e4cc';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(k.label, 0, 36);
        ctx.restore();
      });

      ctx.restore();
    }

    renderOverlays(ctx, timeSec, fxEnabled) {
      const th = this.theme;

      // Corner chevron warning boards & pulsing beacons
      for (let i = 0; i < this.cornerMarkers.length; i++) {
        const m = this.cornerMarkers[i];
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle);

        ctx.fillStyle = '#1d1510';
        ctx.strokeStyle = th.railColor;
        ctx.lineWidth = 1.5;
        ctx.fillRect(-18, -7, 36, 14);
        ctx.strokeRect(-18, -7, 36, 14);

        const blink = 0.55 + 0.45 * Math.sin(timeSec * 4.5 + m.phase);
        ctx.fillStyle = th.beaconColor;
        ctx.globalAlpha = blink;
        ctx.beginPath();
        ctx.arc(-8, 0, 3.2, 0, Math.PI * 2);
        ctx.arc(8, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Warm breathing overhead workshop pendant lamp light pools
      if (fxEnabled) {
        ctx.save();
        const breath = 0.88 + 0.12 * Math.sin(timeSec * 1.4);
        ctx.globalAlpha = breath;
        for (let i = 0; i < this.lamps.length; i++) {
          const l = this.lamps[i];
          const grad = ctx.createRadialGradient(l.x, l.y, 12, l.x, l.y, l.r);
          grad.addColorStop(0, th.lampColor);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  /* ------------------------------------------------------------------------
     VEHICLE ENTITY (SHARED BY PLAYER PROTOTYPE & MENU PREVIEW AI)
     ------------------------------------------------------------------------ */
  class Vehicle {
    constructor(options) {
      this.x = options.x || 0;
      this.y = options.y || 0;
      this.vx = 0;
      this.vy = 0;
      this.angle = options.angle || 0;
      this.speed = 0;
      this.steer = 0;
      this.bodyColor = options.bodyColor || '#c86d3b';
      this.stripeColor = options.stripeColor || '#f4c872';
      this.length = 48;
      this.width = 25;
      this.isPlayer = Boolean(options.isPlayer);
      this.maxSpeed = options.maxSpeed || 485;
      this.accel = options.accel || 430;
      this.braking = options.braking || 560;
      this.drifting = false;
      this.distanceOnSpline = options.distanceOnSpline || 0;
      this.totalDistance = 0;
      this.laneOffset = options.laneOffset || 0;
      this.cruiseSpeed = options.cruiseSpeed || 240;
      this.lastProgress = 0;
      this.checkpointHit = false;
      this.hitFlashTimer = 0;
      this.radius = 15;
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

    resetToTrack(track, laneOffset, backOffset) {
      const start = track.sampleAtDistance(0);
      const back = backOffset !== undefined ? backOffset : 36;
      this.x = start.x - start.tx * back + start.nx * (laneOffset || 0);
      this.y = start.y - start.ty * back + start.ny * (laneOffset || 0);
      this.angle = start.angle;
      this.vx = 0;
      this.vy = 0;
      this.speed = 0;
      this.steer = 0;
      this.drifting = false;
      this.lastProgress = 0.98;
      this.checkpointHit = false;
      this.hitFlashTimer = 0;
      this.totalDistance = 0;
      this.trail.length = 0;
    }

    updatePlayer(dt, input, track, motorSystem) {
      const throttle = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      const handbrake = input.drift;

      // Twin-motor efficiency, stability & voltage distribution steering
      const efficiency = motorSystem ? motorSystem.efficiency : 1.0;
      const stability = motorSystem ? motorSystem.stability : 1.0;
      const potSteer = motorSystem ? motorSystem.potPos : ((input.right ? 1 : 0) - (input.left ? 1 : 0));

      const fx = Math.cos(this.angle);
      const fy = Math.sin(this.angle);
      const rx = -fy;
      const ry = fx;

      // Project world velocity onto forward and lateral axes
      let fwdVel = this.vx * fx + this.vy * fy;
      let latVel = this.vx * rx + this.vy * ry;

      const nearest = track.findClosestSample(this.x, this.y);
      const onTrack = nearest.dist <= track.trackWidth * 0.56;
      const surfaceGrip = onTrack ? 1.0 : 0.65;
      const coastDrag = onTrack ? 0.95 : 2.6;

      // Realistic motor acceleration & deceleration curves
      if (throttle > 0) {
        const torqueCurve = 1.0 - clamp(Math.abs(fwdVel) / (this.maxSpeed * 1.15), 0, 0.58);
        fwdVel += this.accel * efficiency * surfaceGrip * torqueCurve * dt;
      } else if (throttle < 0) {
        if (fwdVel > 18) {
          fwdVel -= this.braking * dt;
        } else {
          fwdVel -= this.accel * 0.52 * dt;
        }
      } else {
        // Smooth rolling / engine deceleration
        fwdVel *= Math.max(0, 1 - coastDrag * dt);
      }

      // Voltage-imbalance speed scrub (poor distribution genuinely loses speed!)
      if (motorSystem && motorSystem.balanceState === 'overload') {
        fwdVel *= Math.max(0, 1 - 0.95 * dt);
      } else if (motorSystem && motorSystem.balanceState === 'tilted') {
        fwdVel *= Math.max(0, 1 - 0.16 * dt);
      }

      if (handbrake && Math.abs(fwdVel) > 35) {
        fwdVel -= Math.sign(fwdVel) * 195 * dt;
        this.drifting = Math.abs(potSteer) > 0.12 && Math.abs(fwdVel) > 100;
      } else {
        this.drifting = false;
      }

      const maxForward = (onTrack ? this.maxSpeed : this.maxSpeed * 0.6) * (0.50 + efficiency * 0.50);
      fwdVel = clamp(fwdVel, -155, maxForward);
      if (Math.abs(fwdVel) < 2.5 && throttle === 0) fwdVel = 0;

      // Smooth steering scaled by speed & potentiometer setting
      const targetSteer = potSteer * (this.drifting ? 1.35 : 1.0);
      this.steer = lerp(this.steer, targetSteer, Math.min(1, dt * 11));

      const speedFactor = clamp(Math.abs(fwdVel) / 130, 0, 1);
      const reverseDir = fwdVel >= 0 ? 1 : -1;
      const turnRate = (this.drifting ? 3.05 : 2.38) * speedFactor;

      // Instability chatter proportional to voltage overload & low stability
      const instability = clamp(1 - stability, 0, 0.75);
      const wobble = instability > 0.18 && Math.abs(fwdVel) > 85
        ? Math.sin(performance.now() * 0.028) * instability * 0.36
        : 0;

      this.angle = normalizeAngle(this.angle + (this.steer * turnRate + wobble) * reverseDir * dt);

      // Lateral tire grip (drift slides smoothly instead of snapping stiffly!)
      const lateralGrip = this.drifting ? 2.6 : (onTrack ? 8.2 : 5.2) * (0.65 + stability * 0.35);
      latVel *= Math.max(0, 1 - lateralGrip * dt);

      // Reconstruct world velocity vector with updated heading
      const nfx = Math.cos(this.angle);
      const nfy = Math.sin(this.angle);
      const nrx = -nfy;
      const nry = nfx;
      this.vx = nfx * fwdVel + nrx * latVel;
      this.vy = nfy * fwdVel + nry * latVel;
      this.speed = fwdVel;

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Physical guard-rail collision response with bounce, slide & spark data
      let collision = null;
      const railLimit = track.trackWidth * 0.5 - this.width * 0.52;
      if (nearest.dist > railLimit) {
        const outX = (this.x - nearest.sample.x) / (nearest.dist || 1);
        const outY = (this.y - nearest.sample.y) / (nearest.dist || 1);
        const contactX = nearest.sample.x + outX * (railLimit + this.width * 0.45);
        const contactY = nearest.sample.y + outY * (railLimit + this.width * 0.45);

        this.x = nearest.sample.x + outX * railLimit;
        this.y = nearest.sample.y + outY * railLimit;

        const vn = this.vx * outX + this.vy * outY;
        if (vn > 0) {
          const restitution = 0.24;
          this.vx -= (1 + restitution) * vn * outX;
          this.vy -= (1 + restitution) * vn * outY;
          // Tangential rail scrub (keeps forward racing slide smooth)
          this.vx *= 0.92;
          this.vy *= 0.92;
          this.speed = this.vx * nfx + this.vy * nfy;

          const intensity = clamp(vn / 260, 0, 1);
          if (intensity > 0.14) {
            collision = { x: contactX, y: contactY, intensity };
            if (motorSystem) {
              motorSystem.stability = Math.max(0.25, motorSystem.stability - intensity * 0.14);
            }
          }
        }
      }

      return { nearest, collision };
    }

    updateAutopilot(dt, track) {
      const prevD = this.distanceOnSpline;
      this.distanceOnSpline = (this.distanceOnSpline + this.cruiseSpeed * dt) % track.totalLength;
      this.totalDistance += Math.max(0, this.cruiseSpeed * dt);
      if (prevD > this.distanceOnSpline) {
        // Wrapped start/finish
      }
      const sample = track.sampleAtDistance(this.distanceOnSpline);
      const targetX = sample.x + sample.nx * this.laneOffset;
      const targetY = sample.y + sample.ny * this.laneOffset;
      const prevAngle = this.angle;
      const targetAngle = Math.atan2(targetY - this.y, targetX - this.x);
      this.angle = prevAngle + normalizeAngle(targetAngle - prevAngle) * Math.min(1, dt * 10);
      this.vx = (targetX - this.x) / (dt || 0.016);
      this.vy = (targetY - this.y) / (dt || 0.016);
      this.x = targetX;
      this.y = targetY;
      this.speed = this.cruiseSpeed;
      this.drifting = false;
    }

    render(ctx, fxEnabled, motorSystem) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      const hl = this.length * 0.5;
      const hw = this.width * 0.5;

      // Twin-motor differential rear thrust plumes (synced to Left/Right voltage)
      if (fxEnabled && motorSystem && Math.abs(this.speed) > 35) {
        const thrustScale = clamp(Math.abs(this.speed) / this.maxSpeed, 0.2, 1);
        const leftPlume = 10 + motorSystem.leftVoltRatio * 28 * thrustScale;
        const rightPlume = 10 + motorSystem.rightVoltRatio * 28 * thrustScale;
        const plumeColor = motorSystem.balanceState === 'overload'
          ? 'rgba(255, 118, 76, 0.65)'
          : motorSystem.balanceState === 'optimal'
            ? 'rgba(114, 230, 188, 0.58)'
            : 'rgba(244, 200, 114, 0.6)';

        ctx.fillStyle = plumeColor;
        ctx.beginPath();
        ctx.moveTo(-hl, -hw + 2);
        ctx.lineTo(-hl - leftPlume, -hw + 5.5);
        ctx.lineTo(-hl, -hw + 9);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-hl, hw - 9);
        ctx.lineTo(-hl - rightPlume, hw - 5.5);
        ctx.lineTo(-hl, hw - 2);
        ctx.closePath();
        ctx.fill();
      }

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

      // Chassis body (varnished luthier finish + brief collision hit flash)
      const isFlashing = this.hitFlashTimer > 0;
      ctx.fillStyle = isFlashing ? '#fff1d6' : this.bodyColor;
      ctx.strokeStyle = isFlashing ? '#ff6f4c' : 'rgba(20, 14, 10, 0.72)';
      ctx.lineWidth = isFlashing ? 2.6 : 1.6;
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

      // Headlights & responsive brake taillights
      ctx.fillStyle = '#fff0c9';
      ctx.fillRect(hl - 2.5, -hw + 3, 2.5, 5);
      ctx.fillRect(hl - 2.5, hw - 8, 2.5, 5);

      const brakeBright = this.isPlayer && this.drifting;
      if (fxEnabled && brakeBright) {
        ctx.fillStyle = 'rgba(255, 92, 62, 0.36)';
        ctx.beginPath();
        ctx.arc(-hl - 2, -hw + 5.5, 9, 0, Math.PI * 2);
        ctx.arc(-hl - 2, hw - 5.5, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = brakeBright ? '#ff7c61' : '#e0523c';
      ctx.fillRect(-hl, -hw + 3, 2.4, 5);
      ctx.fillRect(-hl, hw - 8, 2.4, 5);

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
      const initialTrack = this.getTrackById(this.settings.trackId);
      this.activeTrack = this.isTrackUnlocked(initialTrack.id) ? initialTrack : this.tracks[0];

      // Game states: 'loading' | 'menu' | 'racing' | 'paused' | 'finished' | 'standby'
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
      this.camShake = 0;

      // Input state
      this.input = { up: false, down: false, left: false, right: false, drift: false };

      // Race telemetry
      this.lap = 1;
      this.raceProgress = 0;
      this.racePosition = 1;
      this.raceTimer = 0;
      this.countdown = 60.0;
      this.lastTickSec = 10;
      this.bonusPopTimer = 0;
      this.criticalFailureTimer = 0;
      this.criticalWarned = false;
      this.finishReason = 'completed'; // 'completed' | 'timeout' | 'failure'
      this.lapStartTime = 0;
      this.bestLap = Infinity;
      this.lastBumpSound = 0;
      this.toastTimer = 0;
      this.flashTimer = 0;
      this.tensionChallenge = null; // Active rapid potentiometer repositioning challenge

      // Phase 9 & 11: Tutorial & Finale Finish-Line Sequence
      this.tutorial = { active: false, step: 0, hold: 0, doneTimer: 0, dismissed: false };
      this.finaleTriggered = false;
      this.confetti = [];

      // FX Pools (workshop embers, acoustic string vibration, skid marks, sparks, popups, impact rings)
      this.skidMarks = [];
      this.particles = [];
      this.floatingTexts = [];
      this.impactRings = [];
      this.checkpointsCleared = 0;
      this.stringEnergy = 0;
      this.ambientMotes = this.createAmbientMotes(26);

      // Entities & Phase 4–8 Systems
      this.motors = new TwinMotorSystem();
      this.comboSys = new ComboSystem();
      this.demoCars = [
        new Vehicle({ bodyColor: '#c86d3b', stripeColor: '#f4c872', cruiseSpeed: 235, laneOffset: -26, distanceOnSpline: 0 }),
        new Vehicle({ bodyColor: '#2f6f5b', stripeColor: '#e8d7b6', cruiseSpeed: 215, laneOffset: 24, distanceOnSpline: 340 }),
        new Vehicle({ bodyColor: '#7a2f26', stripeColor: '#f1c76e', cruiseSpeed: 255, laneOffset: -4, distanceOnSpline: 690 })
      ];
      this.raceRivals = [
        new Vehicle({ bodyColor: '#2f6f5b', stripeColor: '#82edc5', cruiseSpeed: 280, laneOffset: -36 }),
        new Vehicle({ bodyColor: '#7a2f26', stripeColor: '#f4c872', cruiseSpeed: 315, laneOffset: 36 })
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
        btnContinueMenu: document.getElementById('btn-continue-menu'),
        btnContinueLabel: document.getElementById('btn-continue-label'),
        btnContinueHint: document.getElementById('btn-continue-hint'),
        pauseLevel: document.getElementById('pause-level'),
        pauseTime: document.getElementById('pause-time'),
        pauseScore: document.getElementById('pause-score'),
        pauseProgress: document.getElementById('pause-progress'),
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
        hudPos: document.getElementById('hud-pos'),
        hudLap: document.getElementById('hud-lap'),
        hudTimer: document.getElementById('hud-timer'),
        hudBestLap: document.getElementById('hud-best-lap'),
        hudProgressFill: document.getElementById('hud-progress-fill'),
        hudProgressPct: document.getElementById('hud-progress-pct'),
        hudCpPill: document.getElementById('hud-cp-pill'),
        hudObjectiveBar: document.getElementById('hud-objective-bar'),
        hudObjectiveText: document.getElementById('hud-objective-text'),
        hudStabilityPill: document.getElementById('hud-stability-pill'),
        hudCountdownBox: document.getElementById('hud-countdown-box'),
        hudCountdown: document.getElementById('hud-countdown'),
        countdownBonusPop: document.getElementById('countdown-bonus-pop'),
        hudComboBox: document.getElementById('hud-combo-box'),
        hudScore: document.getElementById('hud-score'),
        hudComboMult: document.getElementById('hud-combo-mult'),
        hudComboLabel: document.getElementById('hud-combo-label'),
        hudComboFill: document.getElementById('hud-combo-fill'),
        hudHazardAlert: document.getElementById('hud-hazard-alert'),
        hudHazardIcon: document.getElementById('hud-hazard-icon'),
        hudHazardText: document.getElementById('hud-hazard-text'),
        tensionChallengeEl: document.getElementById('tension-challenge'),
        tensionTimerText: document.getElementById('tension-timer-text'),
        tensionTargetLabel: document.getElementById('tension-target-label'),
        tensionBarFill: document.getElementById('tension-bar-fill'),
        potTargetZone: document.getElementById('pot-target-zone'),
        tutorialCard: document.getElementById('tutorial-card'),
        tutorialStepBadge: document.getElementById('tutorial-step-badge'),
        tutorialTitle: document.getElementById('tutorial-title'),
        tutorialDesc: document.getElementById('tutorial-desc'),
        btnTutorialSkip: document.getElementById('btn-tutorial-skip'),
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

        // Phase 6 Race Finish Overlay
        // Phase 18 Win / Game Over Screen
        modalFinish: document.getElementById('modal-finish'),
        finishCard: document.getElementById('finish-card'),
        finishKicker: document.getElementById('finish-kicker'),
        finishTitle: document.getElementById('modal-finish-title'),
        finishGrade: document.getElementById('finish-grade'),
        finishStatus: document.getElementById('finish-status'),
        finishPos: document.getElementById('finish-pos'),
        finishScore: document.getElementById('finish-score'),
        finishTimeLeft: document.getElementById('finish-time-left'),
        finishCombo: document.getElementById('finish-combo'),
        finishPerformance: document.getElementById('finish-performance'),
        btnFinishNext: document.getElementById('btn-finish-next'),
        btnFinishReplay: document.getElementById('btn-finish-replay'),
        btnFinishMenu: document.getElementById('btn-finish-menu'),

        // Phase 11 & 18 Special Master Luthier Victory Screen
        modalVictory: document.getElementById('modal-victory'),
        victoryRank: document.getElementById('victory-rank'),
        victoryPos: document.getElementById('victory-pos'),
        victoryScore: document.getElementById('victory-score'),
        victoryTimeLeft: document.getElementById('victory-time-left'),
        victoryCombo: document.getElementById('victory-combo'),
        victoryPerformance: document.getElementById('victory-performance'),
        btnVictoryReplay: document.getElementById('btn-victory-replay'),
        btnVictoryLevels: document.getElementById('btn-victory-levels'),
        btnVictoryMenu: document.getElementById('btn-victory-menu'),

        trackCardsContainer: document.getElementById('track-cards-container'),
        campaignProgressLabel: document.getElementById('campaign-progress-label'),
        campaignTotalScore: document.getElementById('campaign-total-score'),
        campaignProgressFill: document.getElementById('campaign-progress-fill'),
        btnResetProgress: document.getElementById('btn-reset-progress'),
        settingAudioEnabled: document.getElementById('setting-audio-enabled'),
        settingVolume: document.getElementById('setting-volume'),
        settingVolumeValue: document.getElementById('setting-volume-value'),
        settingMusicEnabled: document.getElementById('setting-music-enabled'),
        settingMusicVolume: document.getElementById('setting-music-volume'),
        settingMusicVolumeValue: document.getElementById('setting-music-volume-value'),
        settingSfxEnabled: document.getElementById('setting-sfx-enabled'),
        settingSfxVolume: document.getElementById('setting-sfx-volume'),
        settingSfxVolumeValue: document.getElementById('setting-sfx-volume-value'),
        settingFx: document.getElementById('setting-fx'),
        settingFps: document.getElementById('setting-fps'),
        settingReset: document.getElementById('setting-reset'),

        toast: document.getElementById('toast'),

        touchLeft: document.getElementById('touch-left'),
        touchRight: document.getElementById('touch-right'),
        touchAccel: document.getElementById('touch-accel'),
        touchBrake: document.getElementById('touch-brake'),
        touchDrift: document.getElementById('touch-drift'),

        // Phase 4 & 5 Twin-Motor Potentiometer Console
        potConsole: document.getElementById('pot-console'),
        potFretTrack: document.getElementById('pot-fret-track'),
        potSlider: document.getElementById('pot-slider'),
        potSplitLeft: document.getElementById('pot-split-left'),
        potSplitRight: document.getElementById('pot-split-right'),
        potPosReadout: document.getElementById('pot-pos-readout'),
        potBalanceBadge: document.getElementById('pot-balance-badge'),
        potBalanceText: document.getElementById('pot-balance-text'),
        btnPotMode: document.getElementById('btn-pot-mode'),
        btnPotCenter: document.getElementById('btn-pot-center'),
        motorLeftCard: document.getElementById('motor-left-card'),
        motorRightCard: document.getElementById('motor-right-card'),
        motorLeftRotor: document.getElementById('motor-left-rotor'),
        motorRightRotor: document.getElementById('motor-right-rotor'),
        motorLeftVolt: document.getElementById('motor-left-volt'),
        motorRightVolt: document.getElementById('motor-right-volt'),
        motorLeftPct: document.getElementById('motor-left-pct'),
        motorRightPct: document.getElementById('motor-right-pct'),
        motorLeftVbar: document.getElementById('motor-left-vbar'),
        motorRightVbar: document.getElementById('motor-right-vbar'),
        motorLeftRpmbar: document.getElementById('motor-left-rpmbar'),
        motorRightRpmbar: document.getElementById('motor-right-rpmbar'),
        motorLeftRpm: document.getElementById('motor-left-rpm'),
        motorRightRpm: document.getElementById('motor-right-rpm')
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
      this.dom.gameHud.classList.toggle('is-active', newState === 'racing' || newState === 'paused' || newState === 'finished' || newState === 'victory');
      this.dom.pauseMenu.classList.toggle('is-active', newState === 'paused');
      if (this.dom.modalFinish) {
        this.dom.modalFinish.classList.toggle('is-active', newState === 'finished');
      }
      if (this.dom.modalVictory) {
        this.dom.modalVictory.classList.toggle('is-active', newState === 'victory');
      }
      if (this.dom.standbyScreen) {
        this.dom.standbyScreen.classList.toggle('is-active', newState === 'standby');
      }

      if (newState === 'menu') {
        this.audio.setMusicMode('menu', 1);
        this.updateContinueButton();
      } else if (newState === 'racing') {
        this.audio.setMusicMode('racing', this.activeTrack.level);
      } else {
        this.audio.setMusicMode('off');
      }

      if (newState === 'paused') {
        this.updatePauseSnapshot();
      }

      if (newState !== 'racing') {
        this.audio.updateEngineAudio(false, 0, 0, MAX_MOTOR_RPM, true);
        this.clearInputs();
        if (this.motors && this.motors.isDragging) {
          this.motors.isDragging = false;
          if (this.dom.potFretTrack) this.dom.potFretTrack.classList.remove('is-dragging');
        }
        if (newState === 'menu' || newState === 'finished') {
          this.tensionChallenge = null;
          this.setFlash('none');
          if (this.dom.hudHazardAlert) this.dom.hudHazardAlert.classList.add('is-hidden');
          this.updateTensionUI();
        }
      }
    }

    openModal(id) {
      this.closeModal();
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.add('is-active');
      this.activeModalId = id;
      if (id === 'modal-tracks') {
        this.buildTrackCards();
        this.refreshTrackMiniMaps();
      }
    }

    closeModal() {
      if (!this.activeModalId) return;
      const el = document.getElementById(this.activeModalId);
      if (el) el.classList.remove('is-active');
      this.activeModalId = null;
    }

    isTrackUnlocked(trackId) {
      if (trackId === 'rosewood') return true;
      const done = Array.isArray(this.settings.completedLevels) ? this.settings.completedLevels : [];
      if (trackId === 'spruce') return done.includes('rosewood');
      if (trackId === 'brass') return done.includes('spruce');
      return false;
    }

    startRace(explicitTrackId) {
      const targetId = explicitTrackId || this.activeTrack.id;
      if (!this.isTrackUnlocked(targetId)) {
        this.audio.comboBreak();
        const reqMsg = targetId === 'brass'
          ? 'Complete Level 2 (Advanced Workshop) to unlock Level 3!'
          : 'Complete Level 1 (Beginner Workshop) to unlock Level 2!';
        this.showToast(reqMsg);
        return false;
      }
      if (explicitTrackId) {
        this.selectTrack(explicitTrackId, true);
      }
      this.closeModal();
      this.audio.confirm();
      this.pluckStrings(1.1);
      this.skidMarks.length = 0;
      this.particles.length = 0;
      this.impactRings.length = 0;
      this.resetCheckpoints();
      this.floatingTexts.length = 0;
      this.impactRings.length = 0;
      this.confetti.length = 0;
      this.finaleTriggered = false;
      this.resetCheckpoints();
      this.motors.optimalBand = this.activeTrack.optimalBand || 0.10;
      this.motors.reset();
      this.playerCar.maxSpeed = this.activeTrack.playerMaxSpeed || 485;
      this.playerCar.accel = this.activeTrack.playerAccel || 430;
      this.comboSys.reset();
      this.activeTrack.obstacleSystem.resetCooldowns();
      this.tensionChallenge = null;
      this.setFlash('none');
      this.updateTensionUI();
      this.initTutorialForLevel();
      this.playerCar.resetToTrack(this.activeTrack, 0, 42);
      this.placeRivalsOnGrid(this.activeTrack);
      this.lap = 1;
      this.raceProgress = 0;
      this.racePosition = 3;
      this.raceTimer = 0;
      this.countdown = LEVEL_START_TIME[this.activeTrack.id] || 60.0;
      this.lastTickSec = 10;
      this.bonusPopTimer = 0;
      this.criticalFailureTimer = 0;
      this.criticalWarned = false;
      this.finishReason = 'completed';
      this.lapStartTime = 0;
      this.bestLap = Infinity;
      this.camShake = 0;
      this.camX = this.playerCar.x;
      this.camY = this.playerCar.y;
      this.updateHud();
      this.setState('racing');
      this.showToast('Level ' + this.activeTrack.level + ' — ' + this.activeTrack.name);
    }

    initTutorialForLevel() {
      const isLevel1 = this.activeTrack.id === 'rosewood';
      this.tutorial = {
        active: isLevel1,
        step: 0,
        hold: 0,
        doneTimer: 0,
        dismissed: !isLevel1
      };
      this.updateTutorialUI();
    }

    updateTutorial(dt) {
      const tut = this.tutorial;
      if (!tut || !tut.active || tut.dismissed) return;

      if (tut.step >= TUTORIAL_STEPS.length) {
        tut.doneTimer -= dt;
        if (tut.doneTimer <= 0) {
          tut.active = false;
          this.updateTutorialUI();
        }
        return;
      }

      let passed = false;
      if (tut.step === 0) {
        passed = this.playerCar.speed > 55;
      } else if (tut.step === 1) {
        passed = this.motors.leftPct >= 62;
      } else if (tut.step === 2) {
        passed = this.motors.rightPct >= 62;
      } else if (tut.step === 3) {
        if (this.motors.balanceState === 'optimal') {
          tut.hold += dt;
          passed = tut.hold >= 0.2;
        } else {
          tut.hold = 0;
        }
      }

      if (passed) {
        tut.step += 1;
        tut.hold = 0;
        this.audio.balanceSnap();
        this.pluckStrings(0.65);
        this.comboSys.addBreakdown('tutorial', 50);
        this.spawnFloatingText(this.playerCar.x, this.playerCar.y, 'TUTORIAL +50', '#8bf0ca');
        if (tut.step >= TUTORIAL_STEPS.length) {
          tut.doneTimer = 3.8;
          this.showToast('Tutorial complete! Reach the finish line!');
        }
        this.updateTutorialUI();
      }
    }

    updateTutorialUI() {
      const card = this.dom.tutorialCard;
      if (!card) return;
      const tut = this.tutorial;
      const hide = !tut || !tut.active || tut.dismissed || Boolean(this.tensionChallenge) || this.state !== 'racing';
      card.classList.toggle('is-hidden', hide);
      if (hide) return;

      const dots = card.querySelectorAll('.tut-dot');
      dots.forEach((d, i) => {
        d.classList.toggle('is-complete', i < tut.step);
        d.classList.toggle('is-current', i === tut.step);
      });

      if (tut.step >= TUTORIAL_STEPS.length) {
        card.classList.add('is-step-done');
        this.dom.tutorialStepBadge.textContent = 'TUTORIAL COMPLETE \u2713';
        this.dom.tutorialTitle.textContent = 'Ready to Race!';
        this.dom.tutorialDesc.innerHTML = 'Cross the finish line to complete <strong>Beginner Workshop</strong>.';
      } else {
        card.classList.remove('is-step-done');
        const info = TUTORIAL_STEPS[tut.step];
        this.dom.tutorialStepBadge.textContent = 'TUTORIAL ' + (tut.step + 1) + ' / ' + TUTORIAL_STEPS.length;
        this.dom.tutorialTitle.textContent = info.title;
        this.dom.tutorialDesc.innerHTML = info.html;
      }
    }

    placeRivalsOnGrid(track) {
      const baseA = track.id === 'rosewood' ? 235 : (track.id === 'spruce' ? 325 : 365);
      const baseB = track.id === 'rosewood' ? 265 : (track.id === 'spruce' ? 360 : 395);
      const configs = [
        { laneOffset: -42, back: 0, speed: baseA },
        { laneOffset: 42, back: -20, speed: baseB }
      ];
      this.raceRivals.forEach((rival, idx) => {
        const cfg = configs[idx];
        rival.laneOffset = cfg.laneOffset;
        rival.cruiseSpeed = cfg.speed;
        rival.distanceOnSpline = (track.totalLength - cfg.back) % track.totalLength;
        rival.totalDistance = Math.max(0, -cfg.back);
        const s = track.sampleAtDistance(rival.distanceOnSpline);
        rival.x = s.x + s.nx * cfg.laneOffset;
        rival.y = s.y + s.ny * cfg.laneOffset;
        rival.angle = s.angle;
        rival.vx = 0;
        rival.vy = 0;
        rival.trail.length = 0;
      });
    }

    spawnSparkBurst(x, y, count, color) {
      if (!this.settings.fxEnabled) return;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 190;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 1.6 + Math.random() * 2.2,
          life: 0.22 + Math.random() * 0.24,
          maxLife: 0.46,
          color: color || (Math.random() < 0.5 ? '#fff0cf' : '#ff9d66')
        });
      }
      if (this.particles.length > 180) {
        this.particles.splice(0, this.particles.length - 180);
      }
    }

    formatOrdinal(pos) {
      if (pos === 1) return '1ST';
      if (pos === 2) return '2ND';
      if (pos === 3) return '3RD';
      return pos + 'TH';
    }

    setFlash(type) {
      if (type === 'none') {
        this.shell.removeAttribute('data-flash');
        this.flashTimer = 0;
      } else {
        this.shell.setAttribute('data-flash', type);
        this.flashTimer = 0.28;
      }
    }

    triggerTensionChallenge(obstacle) {
      if (this.tensionChallenge) return;
      // Choose an exciting non-center target notch (22-34% or 66-78%)
      const goRight = Math.random() < 0.5;
      const targetPct = goRight
        ? 66 + Math.floor(Math.random() * 14)
        : 20 + Math.floor(Math.random() * 14);
      this.tensionChallenge = {
        targetPct,
        tolerance: obstacle.tolerance || 12,
        duration: obstacle.duration || 3.2,
        remaining: obstacle.duration || 3.2,
        holdTime: 0,
        locking: false
      };
      this.audio.tensionAlert();
      this.pluckStrings(1.25);
      this.updateTensionUI();
    }

    updateTensionChallenge(dt) {
      const ch = this.tensionChallenge;
      if (!ch) return;

      ch.remaining -= dt;
      const currentSliderPct = this.motors.rightPct;
      const inBand = Math.abs(currentSliderPct - ch.targetPct) <= ch.tolerance;
      ch.locking = inBand;

      if (inBand) {
        ch.holdTime += dt;
        if (ch.holdTime >= 0.22) {
          // SUCCESS: Harmonic resolved!
          this.tensionChallenge = null;
          this.audio.tensionResolve();
          this.setFlash('resolve');
          this.motors.stability = 1.0;
          const boost = 110;
          this.playerCar.vx += Math.cos(this.playerCar.angle) * boost;
          this.playerCar.vy += Math.sin(this.playerCar.angle) * boost;
          this.spawnSparkBurst(this.playerCar.x, this.playerCar.y, 12, '#82edc5');
          if (ch.isFinale) {
            this.awardComboEvent(3, 1500, 'GRAND FINALE!', 5.0, 'tension_resolve');
            this.showToast('FINAL HARMONIC LOCKED! +1,500!');
          } else {
            this.awardComboEvent(2, 300, 'HARMONIC!', 4.0, 'tension_resolve');
            this.showToast('Harmonic resolved! +4.0s & Speed surge');
          }
          this.updateTensionUI();
          return;
        }
      } else {
        ch.holdTime = Math.max(0, ch.holdTime - dt * 1.4);
      }

      if (ch.remaining <= 0) {
        // FAIL: Dissonant snap penalty!
        this.tensionChallenge = null;
        this.audio.tensionFail();
        this.setFlash('shock');
        this.camShake = Math.max(this.camShake, 8);
        this.playerCar.vx *= 0.62;
        this.playerCar.vy *= 0.62;
        this.playerCar.speed *= 0.62;
        this.motors.stability = Math.max(0.25, this.motors.stability - 0.26);
        this.motors.setPotPosition(clamp(this.motors.potPos + (Math.random() < 0.5 ? -0.5 : 0.5), -1, 1), false);
        this.spawnSparkBurst(this.playerCar.x, this.playerCar.y, 10, '#e6a8ff');
        this.triggerComboBreak('dissonant snap');
      }

      this.updateTensionUI();
    }

    updateTensionUI() {
      const ch = this.tensionChallenge;
      const el = this.dom.tensionChallengeEl;
      const zone = this.dom.potTargetZone;
      if (!el || !zone) return;

      if (!ch) {
        el.classList.add('is-hidden');
        zone.classList.add('is-hidden');
        this.updateTutorialUI();
        return;
      }

      el.classList.remove('is-hidden');
      el.classList.toggle('is-locking', ch.locking);
      zone.classList.remove('is-hidden');
      zone.classList.toggle('is-hit', ch.locking);
      this.updateTutorialUI();

      const leftEdge = clamp(ch.targetPct - ch.tolerance, 0, 100);
      const width = clamp(ch.tolerance * 2, 6, 100 - leftEdge);
      zone.style.left = leftEdge + '%';
      zone.style.width = width + '%';

      const pctRatio = clamp(ch.remaining / ch.duration, 0, 1);
      this.dom.tensionTimerText.textContent = Math.max(0, ch.remaining).toFixed(1) + 's';
      this.dom.tensionBarFill.style.width = (pctRatio * 100).toFixed(1) + '%';
      this.dom.tensionTargetLabel.textContent = ch.targetPct < 50
        ? (100 - ch.targetPct) + '% L'
        : ch.targetPct + '% R';
    }

    resetCheckpoints() {
      this.checkpointsCleared = 0;
      if (this.activeTrack && this.activeTrack.checkpoints) {
        this.activeTrack.checkpoints.forEach((cp) => { cp.cleared = false; });
      }
    }

    spawnImpactRing(x, y, color, maxRadius) {
      this.impactRings.push({
        x,
        y,
        r: 8,
        maxR: maxRadius || 48,
        life: 0.34,
        maxLife: 0.34,
        color: color || '#ffd27a'
      });
      if (this.impactRings.length > 16) this.impactRings.shift();
    }

    resolveLocalRectCollision(car, ob, cx, cy, halfW, halfH, restitution) {
      const dx = car.x - ob.x;
      const dy = car.y - ob.y;
      const lx = dx * ob.tx + dy * ob.ty;
      const ly = dx * ob.nx + dy * ob.ny;

      // Closest point on rectangle to car center in obstacle-local space
      const px = clamp(lx, cx - halfW, cx + halfW);
      const py = clamp(ly, cy - halfH, cy + halfH);
      const dlx = lx - px;
      const dly = ly - py;
      const dist = Math.hypot(dlx, dly);
      const r = car.radius || 15;

      if (dist >= r) return null;

      let nlx = 0;
      let nly = 0;
      let pen = 0;

      if (dist > 0.0001) {
        nlx = dlx / dist;
        nly = dly / dist;
        pen = r - dist;
      } else {
        // Car center inside rect — eject along shallowest axis
        const penX = halfW - Math.abs(lx - cx);
        const penY = halfH - Math.abs(ly - cy);
        if (penX < penY) {
          nlx = lx >= cx ? 1 : -1;
          pen = penX + r;
        } else {
          nly = ly >= cy ? 1 : -1;
          pen = penY + r;
        }
      }

      // World-space outward push normal
      const wnx = nlx * ob.tx + nly * ob.nx;
      const wny = nlx * ob.ty + nly * ob.ny;
      car.x += wnx * pen;
      car.y += wny * pen;

      // Velocity reflection along outward normal (prevents pass-through!)
      const vn = car.vx * wnx + car.vy * wny;
      if (vn < 0) {
        const bounce = restitution !== undefined ? restitution : 0.35;
        car.vx -= (1 + bounce) * vn * wnx;
        car.vy -= (1 + bounce) * vn * wny;
        car.vx *= 0.88;
        car.vy *= 0.88;
        car.speed = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
      }

      return {
        x: ob.x + px * ob.tx + py * ob.nx,
        y: ob.y + px * ob.ty + py * ob.ny,
        intensity: clamp(Math.abs(vn) / 260, 0.2, 1)
      };
    }

    checkCheckpoints() {
      const cps = this.activeTrack.checkpoints;
      if (!cps || !cps.length) return;
      const car = this.playerCar;
      const hw = this.activeTrack.trackWidth * 0.56;

      for (let i = 0; i < cps.length; i++) {
        const cp = cps[i];
        if (cp.cleared) continue;
        // Require sequential order (checkpoint i requires previous cleared)
        if (i !== this.checkpointsCleared) continue;

        const dx = car.x - cp.x;
        const dy = car.y - cp.y;
        const lx = dx * cp.tx + dy * cp.ty;
        const ly = dx * cp.nx + dy * cp.ny;
        if (Math.abs(lx) < 42 && Math.abs(ly) <= hw) {
          cp.cleared = true;
          this.checkpointsCleared = i + 1;
          this.audio.balanceSnap();
          this.spawnImpactRing(cp.x, cp.y, '#82edc5', 64);
          this.spawnFloatingText(
            car.x,
            car.y,
            this.checkpointsCleared === cps.length ? 'CP 3/3 — GO FINISH!' : ('CP ' + this.checkpointsCleared + '/3'),
            '#82edc5'
          );
          this.updateHud();
        }
      }
    }

    checkObstacleCollisions() {
      const obs = this.activeTrack.obstacleSystem.obstacles;
      const car = this.playerCar;
      const tw = this.activeTrack.trackWidth;
      const hw = tw * 0.5 - 6;
      const r = car.radius || 15;

      for (let i = 0; i < obs.length; i++) {
        const ob = obs[i];
        const dx = car.x - ob.x;
        const dy = car.y - ob.y;
        const lx = dx * ob.tx + dy * ob.ty;
        const ly = dx * ob.nx + dy * ob.ny;

        if (ob.type === 'wire') {
          // Exact segment-to-circle distance against the live arcing cable
          const yMin = Math.min(ob.side * hw, ob.side * 8);
          const yMax = Math.max(ob.side * hw, ob.side * 8);
          const py = clamp(ly, yMin, yMax);
          const dist = Math.hypot(lx, ly - py);
          if (ob.cooldown <= 0 && dist < r + 4) {
            ob.cooldown = 1.1;
            ob.passAwarded = true;
            car.vx *= 0.64;
            car.vy *= 0.64;
            car.speed *= 0.64;
            car.hitFlashTimer = 0.22;
            this.motors.stability = Math.max(0.25, this.motors.stability - 0.22);
            this.motors.setPotPosition(clamp(this.motors.potPos - ob.side * 0.36, -1, 1), false);
            this.camShake = Math.max(this.camShake, 7.5);
            this.setFlash('shock');
            this.spawnImpactRing(car.x, car.y, '#72e6bc', 54);
            this.spawnSparkBurst(car.x, car.y, 12, '#72e6bc');
            this.spawnFloatingText(car.x, car.y, 'SHOCK!', '#72e6bc');
            this.audio.electricZap();
            this.triggerComboBreak('live wire shock');
          }
        } else if (ob.type === 'barrier') {
          // ALWAYS resolve solid OBB collision so car can NEVER pass through barrier!
          const barHalf = tw * ob.widthRatio * 0.5;
          const hit = this.resolveLocalRectCollision(car, ob, 0, ob.barrierOffset, 10, barHalf, 0.38);
          if (hit && ob.cooldown <= 0) {
            ob.cooldown = 0.55;
            ob.passAwarded = true;
            car.hitFlashTimer = 0.22;
            this.motors.stability = Math.max(0.25, this.motors.stability - 0.18);
            this.camShake = Math.max(this.camShake, 8);
            this.spawnImpactRing(hit.x, hit.y, '#ffd27a', 52);
            this.spawnSparkBurst(hit.x, hit.y, 10, '#ffd27a');
            this.spawnFloatingText(car.x, car.y, 'BLOCKED!', '#ffb088');
            this.audio.collisionBump(Math.max(0.55, hit.intensity));
            this.triggerComboBreak('barrier hit');
          }
        } else if (ob.type === 'tension') {
          if (ob.cooldown <= 0 && Math.abs(lx) < 38 && Math.abs(ly) < hw) {
            ob.cooldown = 4.2;
            ob.passAwarded = true;
            this.triggerTensionChallenge(ob);
          }
        } else if (ob.type === 'imbalance') {
          const rad = Math.min(46, hw * 0.66) + r * 0.7;
          if (ob.cooldown <= 0 && Math.hypot(lx, ly) < rad) {
            ob.cooldown = 1.6;
            ob.passAwarded = true;
            const kick = ob.pullDir * ob.strength;
            car.hitFlashTimer = 0.18;
            this.motors.setPotPosition(clamp(this.motors.potPos + kick, -1, 1), false);
            this.motors.stability = Math.max(0.25, this.motors.stability - 0.15);
            this.camShake = Math.max(this.camShake, 5.5);
            this.setFlash('shock');
            this.spawnImpactRing(ob.x, ob.y, '#f4c872', 62);
            this.spawnSparkBurst(car.x, car.y, 9, '#f4c872');
            this.spawnFloatingText(car.x, car.y, 'SURGE!', '#f4c872');
            this.audio.electricZap();
            this.triggerComboBreak('voltage surge');
          }
        } else if (ob.type === 'narrow') {
          // ALWAYS keep car inside the open center corridor between the two mahogany clamps!
          // (Never eject outward behind a clamp into the outer guard rail.)
          const gapHalf = tw * ob.gapRatio * 0.5;
          const halfLen = 42;
          const safeHalf = Math.max(18, gapHalf - r);
          if (Math.abs(lx) < halfLen + r && Math.abs(ly) > safeHalf) {
            const sideSign = ly >= 0 ? 1 : -1;
            let hitX = car.x;
            let hitY = car.y;
            let intensity = 0.45;

            if (Math.abs(lx) >= halfLen) {
              // Hitting the front/rear edge of a clamp — push cleanly longitudinally outside
              const xSign = lx >= 0 ? 1 : -1;
              const penX = (halfLen + r) - Math.abs(lx);
              car.x += ob.tx * xSign * penX;
              car.y += ob.ty * xSign * penX;
              const vn = car.vx * ob.tx * xSign + car.vy * ob.ty * xSign;
              if (vn < 0) {
                car.vx -= 1.25 * vn * ob.tx * xSign;
                car.vy -= 1.25 * vn * ob.ty * xSign;
                car.speed *= 0.78;
                intensity = clamp(Math.abs(vn) / 240, 0.35, 1);
              }
              hitX = ob.x + xSign * halfLen * ob.tx + sideSign * Math.abs(ly) * ob.nx;
              hitY = ob.y + xSign * halfLen * ob.ty + sideSign * Math.abs(ly) * ob.ny;
            } else {
              // Scraping inside the narrow corridor — push strictly INWARD toward centerline!
              const penY = Math.abs(ly) - safeHalf;
              car.x -= ob.nx * sideSign * penY;
              car.y -= ob.ny * sideSign * penY;
              const vn = car.vx * ob.nx * (-sideSign) + car.vy * ob.ny * (-sideSign);
              if (vn < 0) {
                car.vx -= 1.25 * vn * ob.nx * (-sideSign);
                car.vy -= 1.25 * vn * ob.ny * (-sideSign);
              }
              car.vx *= 0.90;
              car.vy *= 0.90;
              car.speed = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
              hitX = ob.x + lx * ob.tx + sideSign * gapHalf * ob.nx;
              hitY = ob.y + lx * ob.ty + sideSign * gapHalf * ob.ny;
            }

            if (ob.cooldown <= 0) {
              ob.cooldown = 0.38;
              ob.passAwarded = true;
              car.hitFlashTimer = 0.16;
              this.motors.stability = Math.max(0.25, this.motors.stability - 0.1);
              this.camShake = Math.max(this.camShake, 4.5);
              this.spawnImpactRing(hitX, hitY, '#ff9d66', 40);
              this.spawnSparkBurst(hitX, hitY, 6, '#ff9d66');
              this.spawnFloatingText(car.x, car.y, 'SCRAPE!', '#ff9d66');
              this.audio.collisionBump(Math.max(0.45, intensity));
              this.triggerComboBreak('clamp scrape');
            }
          }
        }

        // Clean obstacle pass detection (strictly forward crossing without colliding!)
        if (ob.type !== 'tension' && !ob.passAwarded && ob.prevLx !== null) {
          if (ob.prevLx < 0 && lx >= 22 && Math.abs(ly) < hw && Math.abs(lx) < 95 && car.speed > 70) {
            ob.passAwarded = true;
            this.awardComboEvent(1, 150, 'CLEAN PASS', 1.5, 'clean_pass');
          }
        }
        ob.prevLx = lx;
      }
    }

    spawnFloatingText(x, y, text, color) {
      this.floatingTexts.push({
        x,
        y: y - 22,
        text,
        color: color || '#8bf0ca',
        life: 1.05,
        maxLife: 1.05
      });
      if (this.floatingTexts.length > 14) {
        this.floatingTexts.shift();
      }
    }

    /**
     * Strictly guarded countdown extender.
     * The timer NEVER increases unless triggered by an explicit valid game event.
     */
    extendCountdown(seconds, eventKey) {
      if (this.state !== 'racing') return false;
      if (!VALID_TIME_EVENTS[eventKey]) return false;
      if (!Number.isFinite(seconds) || seconds <= 0) return false;

      const prev = this.countdown;
      this.countdown = Math.min(MAX_TIME_CAP, this.countdown + seconds);
      if (this.countdown > prev) {
        this.bonusPopTimer = 1.15;
        if (this.dom.countdownBonusPop) {
          this.dom.countdownBonusPop.textContent = '+' + seconds.toFixed(1) + 's';
          this.dom.countdownBonusPop.classList.add('is-visible');
        }
        return true;
      }
      return false;
    }

    awardComboEvent(steps, basePoints, label, timeBonus, timeEventKey) {
      const scaledBase = Math.round((basePoints || 100) * (this.activeTrack.scoreFactor || 1.0));
      const cat = timeEventKey === 'clean_pass'
        ? 'cleanPass'
        : (timeEventKey === 'tension_resolve'
          ? 'tension'
          : (timeEventKey === 'lap_complete' ? 'lap' : 'balanced'));
      const res = this.comboSys.addCombo(steps, scaledBase, cat);
      this.audio.comboUp(res.multiplier);
      const timeAdded = timeBonus > 0 && timeEventKey
        ? this.extendCountdown(timeBonus, timeEventKey)
        : false;
      const msg = label + ' +' + res.gained + (timeAdded ? '  +' + timeBonus.toFixed(1) + 's' : '');
      const color = res.multiplier >= 4 ? '#ecc2ff' : (res.multiplier >= 3 ? '#f4c872' : '#8bf0ca');
      this.spawnFloatingText(this.playerCar.x, this.playerCar.y, msg, color);
      if (res.combo >= 3) {
        this.spawnSparkBurst(this.playerCar.x, this.playerCar.y, 10, color);
      }
      this.updateHud();
      return res;
    }

    triggerComboBreak(reason) {
      const broke = this.comboSys.breakCombo();
      this.motors.stability = Math.max(0.25, this.motors.stability - 0.08);
      if (broke) {
        this.audio.comboBreak();
        this.spawnFloatingText(this.playerCar.x, this.playerCar.y, 'COMBO BROKEN!', '#ff8d6b');
        this.showToast('Combo broken — ' + reason);
      }
      this.updateHud();
    }

    spawnVictoryConfetti() {
      const colors = ['#f7d279', '#8bf0ca', '#ff9d66', '#ecc2ff', '#fff2cf'];
      this.confetti = [];
      for (let i = 0; i < 64; i++) {
        this.confetti.push({
          x: Math.random(),
          y: -0.05 - Math.random() * 0.45,
          vx: (Math.random() - 0.5) * 0.08,
          vy: 0.16 + Math.random() * 0.24,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 6,
          size: 4 + Math.random() * 5,
          color: colors[i % colors.length]
        });
      }
    }

    computeMasterRating() {
      const score = this.comboSys.score;
      const bal = this.motors.getAverageBalancePct();
      if (this.racePosition === 1 && bal >= 75 && score >= 4000) return 'GRAND MASTER LUTHIER';
      if (bal >= 62 || score >= 2500) return 'VIRTUOSO LUTHIER';
      return 'MASTER CHALLENGER';
    }

    computePerformanceGrade(avgBal, isLose) {
      if (isLose) return 'F';
      if (avgBal >= 82 && this.racePosition === 1 && this.countdown >= 8) return 'S';
      if (avgBal >= 68 || this.racePosition <= 2) return 'A';
      if (avgBal >= 50) return 'B';
      return 'C';
    }

    finishRace(reason) {
      this.finishReason = reason || 'completed';
      const isTimeout = this.finishReason === 'timeout';
      const isFailure = this.finishReason === 'failure';
      const isLose = isTimeout || isFailure;
      const isGrandFinaleWin = !isLose && this.activeTrack.id === 'brass';

      // Award consistent finish bonuses on WIN (time remaining + race position)
      if (!isLose) {
        const sf = this.activeTrack.scoreFactor || 1.0;
        const timePts = Math.round(Math.max(0, this.countdown) * 10 * sf);
        const posPtsBase = this.racePosition === 1 ? 500 : (this.racePosition === 2 ? 250 : 100);
        const posPts = Math.round(posPtsBase * sf);
        this.comboSys.addBreakdown('timeBonus', timePts);
        this.comboSys.addBreakdown('positionBonus', posPts);
      }

      const avgBal = this.motors.getAverageBalancePct();
      const grade = this.computePerformanceGrade(avgBal, isLose);
      const timeLeftText = Math.max(0, this.countdown).toFixed(1) + 's';

      if (isLose) {
        this.audio.gameOverSound();
        this.setFlash('shock');
      } else if (isGrandFinaleWin) {
        this.audio.grandVictoryFanfare();
        this.pluckStrings(1.4);
        this.setFlash('resolve');
        this.spawnVictoryConfetti();
      } else {
        this.audio.finishFanfare();
        this.pluckStrings(1.3);
      }

      if (!isLose) {
        if (!Array.isArray(this.settings.completedLevels)) this.settings.completedLevels = [];
        if (!this.settings.bestScores || typeof this.settings.bestScores !== 'object') {
          this.settings.bestScores = {};
        }
        const hadL1 = this.settings.completedLevels.includes('rosewood');
        const hadL2 = this.settings.completedLevels.includes('spruce');
        if (!this.settings.completedLevels.includes(this.activeTrack.id)) {
          this.settings.completedLevels.push(this.activeTrack.id);
        }
        const prevBest = Number(this.settings.bestScores[this.activeTrack.id] || 0);
        if (this.comboSys.score > prevBest) {
          this.settings.bestScores[this.activeTrack.id] = Math.round(this.comboSys.score);
        }
        StorageService.save(this.settings);
        this.buildTrackCards();

        if (!hadL1 && this.activeTrack.id === 'rosewood') {
          this.showToast('Level 2 — Advanced Workshop UNLOCKED!');
        } else if (!hadL2 && this.activeTrack.id === 'spruce') {
          this.showToast('Level 3 — Master Luthier Challenge UNLOCKED!');
        }
      }

      if (isGrandFinaleWin && this.dom.modalVictory) {
        if (this.dom.toast) this.dom.toast.classList.remove('is-visible');
        if (this.dom.victoryRank) this.dom.victoryRank.textContent = this.computeMasterRating();
        if (this.dom.victoryPos) this.dom.victoryPos.textContent = this.formatOrdinal(this.racePosition);
        if (this.dom.victoryScore) this.dom.victoryScore.textContent = this.comboSys.score.toLocaleString();
        if (this.dom.victoryTimeLeft) this.dom.victoryTimeLeft.textContent = timeLeftText;
        if (this.dom.victoryCombo) this.dom.victoryCombo.textContent = this.comboSys.maxCombo + '\u00D7';
        if (this.dom.victoryPerformance) {
          this.dom.victoryPerformance.textContent =
            'GRADE ' + grade + ' \u00B7 ' + avgBal + '% BAL \u00B7 CLEARED \u2713';
        }
        this.setState('victory');
        return;
      }

      if (this.dom.finishCard) {
        this.dom.finishCard.setAttribute('data-outcome', isLose ? 'lose' : 'win');
      }
      if (this.dom.finishGrade) {
        this.dom.finishGrade.textContent = grade;
      }
      if (this.dom.finishStatus) {
        this.dom.finishStatus.textContent = isTimeout
          ? 'FAILED \u2014 TIME UP'
          : (isFailure ? 'FAILED \u2014 MOTOR FAILURE' : 'CLEARED \u2713');
      }
      if (this.dom.finishKicker) {
        this.dom.finishKicker.textContent = isTimeout
          ? 'COUNTDOWN EXPIRED'
          : (isFailure ? 'CRITICAL OVERLOAD' : (this.activeTrack.name.toUpperCase() + ' CLEARED'));
      }
      if (this.dom.finishTitle) {
        this.dom.finishTitle.textContent = isLose
          ? 'GAME OVER'
          : ('LEVEL ' + this.activeTrack.level + ' COMPLETED!');
      }
      if (this.dom.finishPos) this.dom.finishPos.textContent = this.formatOrdinal(this.racePosition);
      if (this.dom.finishScore) this.dom.finishScore.textContent = this.comboSys.score.toLocaleString();
      if (this.dom.finishTimeLeft) this.dom.finishTimeLeft.textContent = timeLeftText;
      if (this.dom.finishCombo) this.dom.finishCombo.textContent = this.comboSys.maxCombo + '\u00D7';
      if (this.dom.finishPerformance) {
        this.dom.finishPerformance.textContent = avgBal + '% BAL \u00B7 ' + formatRaceTime(this.raceTimer);
      }
      if (this.dom.btnFinishNext) {
        this.dom.btnFinishNext.classList.toggle('is-hidden', isLose);
        const nextIdx = this.tracks.findIndex((t) => t.id === this.activeTrack.id) + 1;
        this.dom.btnFinishNext.querySelector('.btn-label').textContent =
          nextIdx < this.tracks.length ? 'NEXT LEVEL \u2192' : 'PLAY LEVEL 1 \u2192';
      }
      this.setState('finished');
    }

    resetPlayerPosition() {
      this.motors.reset();
      this.activeTrack.obstacleSystem.resetCooldowns();
      this.tensionChallenge = null;
      this.setFlash('none');
      this.updateTensionUI();
      this.initTutorialForLevel();
      this.playerCar.resetToTrack(this.activeTrack, 0, 42);
      this.skidMarks.length = 0;
      this.particles.length = 0;
      this.impactRings.length = 0;
      this.resetCheckpoints();
      this.updateMotorConsoleUI();
      this.audio.click();
      this.showToast('Car & potentiometer reset to 50/50');
    }

    selectTrack(trackId, silent) {
      if (!this.isTrackUnlocked(trackId)) {
        if (!silent) {
          this.audio.comboBreak();
          const card = this.dom.trackCardsContainer.querySelector('[data-track-id="' + trackId + '"]');
          if (card) {
            card.classList.remove('is-locked-shake');
            void card.offsetWidth;
            card.classList.add('is-locked-shake');
          }
          const reqText = trackId === 'brass'
            ? 'Locked — Complete Level 2 (Advanced Workshop) first!'
            : 'Locked — Complete Level 1 (Beginner Workshop) first!';
          this.showToast(reqText);
        }
        return false;
      }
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
      this.impactRings.length = 0;
      this.resetCheckpoints();

      // Update selected card UI & Play button label
      const cards = this.dom.trackCardsContainer.querySelectorAll('.track-card');
      cards.forEach((card) => {
        const active = card.getAttribute('data-track-id') === track.id;
        card.classList.toggle('is-selected', active);
        card.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (this.dom.btnPlaySelected) {
        this.dom.btnPlaySelected.textContent = 'PLAY LEVEL ' + String(track.level).padStart(2, '0');
      }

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

      const doneList = Array.isArray(this.settings.completedLevels) ? this.settings.completedLevels : [];
      const bestMap = this.settings.bestScores && typeof this.settings.bestScores === 'object'
        ? this.settings.bestScores
        : {};

      let clearedCount = 0;
      let totalCampaignScore = 0;

      this.tracks.forEach((track) => {
        const unlocked = this.isTrackUnlocked(track.id);
        const completed = doneList.includes(track.id);
        const bestScore = Number(bestMap[track.id] || 0);
        if (completed) clearedCount += 1;
        totalCampaignScore += bestScore;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'track-card' +
          (track.id === this.activeTrack.id ? ' is-selected' : '') +
          (!unlocked ? ' is-locked' : '');
        card.setAttribute('data-track-id', track.id);
        card.setAttribute('aria-pressed', track.id === this.activeTrack.id ? 'true' : 'false');
        card.setAttribute('aria-disabled', unlocked ? 'false' : 'true');

        const badgeRow = document.createElement('div');
        badgeRow.className = 'track-badge-row';

        const badge = document.createElement('span');
        badge.className = 'level-badge';
        badge.textContent = 'LEVEL ' + String(track.level).padStart(2, '0');
        badgeRow.appendChild(badge);

        const statusPill = document.createElement('span');
        if (!unlocked) {
          statusPill.className = 'locked-pill';
          statusPill.textContent = '\uD83D\uDD12 LOCKED';
        } else if (completed) {
          statusPill.className = 'completed-pill';
          statusPill.textContent = 'COMPLETED \u2713';
        } else {
          statusPill.className = 'unlocked-pill';
          statusPill.textContent = 'UNLOCKED';
        }
        badgeRow.appendChild(statusPill);

        const mini = document.createElement('canvas');
        mini.className = 'track-minimap';
        mini.setAttribute('aria-hidden', 'true');

        const title = document.createElement('h3');
        title.className = 'track-card-title';
        title.textContent = track.name;

        const diffClass = track.difficulty === 'EASY'
          ? 'diff-easy'
          : (track.difficulty === 'MEDIUM' ? 'diff-medium' : 'diff-hard');
        const meta = document.createElement('div');
        meta.className = 'track-card-meta';
        meta.innerHTML =
          '<span class="' + diffClass + '">' + track.difficulty + '</span>' +
          '<span>' + track.laps + ' LAPS &middot; ' + track.lengthLabel + '</span>';

        const desc = document.createElement('p');
        desc.className = 'track-card-desc';
        desc.textContent = track.theme.subtitle + ' — ' + track.description;

        const statsBox = document.createElement('div');
        statsBox.className = 'track-stats-box';
        const statusText = !unlocked ? 'Locked' : (completed ? 'Completed' : 'Unlocked');
        const statusClass = !unlocked ? 'is-locked' : (completed ? 'is-done' : '');
        statsBox.innerHTML =
          '<div class="track-stat-line"><span class="track-stat-key">BEST SCORE</span><span class="track-stat-val is-best">' +
            (bestScore > 0 ? bestScore.toLocaleString() : '\u2014') +
          '</span></div>' +
          '<div class="track-stat-line"><span class="track-stat-key">STATUS</span><span class="track-stat-val ' + statusClass + '">' +
            statusText +
          '</span></div>';

        card.appendChild(badgeRow);
        card.appendChild(mini);
        card.appendChild(title);
        card.appendChild(meta);
        card.appendChild(desc);
        card.appendChild(statsBox);

        if (!unlocked) {
          const req = document.createElement('div');
          req.className = 'track-unlock-note';
          req.textContent = track.id === 'spruce'
            ? 'Clear Level 1 to unlock'
            : 'Clear Level 2 to unlock';
          card.appendChild(req);
        }

        card.addEventListener('click', () => this.selectTrack(track.id));
        card.addEventListener('dblclick', () => this.startRace(track.id));
        container.appendChild(card);
      });

      // Update campaign progress summary bar
      if (this.dom.campaignProgressLabel) {
        this.dom.campaignProgressLabel.textContent =
          'WORKSHOPS CLEARED: ' + clearedCount + ' / ' + this.tracks.length;
      }
      if (this.dom.campaignTotalScore) {
        this.dom.campaignTotalScore.textContent =
          'TOTAL SCORE: ' + totalCampaignScore.toLocaleString();
      }
      if (this.dom.campaignProgressFill) {
        this.dom.campaignProgressFill.style.width =
          Math.round((clearedCount / this.tracks.length) * 100) + '%';
      }
      if (this.dom.btnPlaySelected) {
        this.dom.btnPlaySelected.textContent = 'PLAY LEVEL ' + String(this.activeTrack.level).padStart(2, '0');
      }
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

    getContinueTrack() {
      const done = Array.isArray(this.settings.completedLevels) ? this.settings.completedLevels : [];
      if (done.length === 0) return null;
      // Pick the first unlocked uncompleted level, else highest unlocked level
      const nextUnfinished = this.tracks.find((t) => this.isTrackUnlocked(t.id) && !done.includes(t.id));
      return nextUnfinished || this.tracks[this.tracks.length - 1];
    }

    updateContinueButton() {
      if (!this.dom.btnContinueMenu) return;
      const target = this.getContinueTrack();
      this.dom.btnContinueMenu.classList.toggle('is-hidden', !target);
      if (target) {
        if (this.dom.btnContinueHint) this.dom.btnContinueHint.textContent = 'LVL ' + target.level;
        if (this.dom.btnContinueLabel) {
          this.dom.btnContinueLabel.textContent =
            this.settings.completedLevels.includes(target.id) ? 'CONTINUE PLAYING' : 'CONTINUE PLAYING';
        }
      }
    }

    updatePauseSnapshot() {
      if (this.dom.pauseLevel) this.dom.pauseLevel.textContent = 'LVL ' + this.activeTrack.level;
      if (this.dom.pauseTime) this.dom.pauseTime.textContent = Math.max(0, this.countdown).toFixed(1) + 's';
      if (this.dom.pauseScore) this.dom.pauseScore.textContent = this.comboSys.score.toLocaleString();
      if (this.dom.pauseProgress) this.dom.pauseProgress.textContent = Math.round(this.raceProgress * 100) + '%';
    }

    togglePause() {
      if (this.state === 'racing') {
        this.audio.click();
        this.setState('paused');
      } else if (this.state === 'paused') {
        this.closeModal();
        this.audio.confirm();
        this.setState('racing');
      }
    }

    restartLevel() {
      this.closeModal();
      this.startRace(this.activeTrack.id);
      this.showToast('Level ' + this.activeTrack.level + ' restarted — progress preserved');
    }

    applySettingsToUI() {
      this.dom.settingAudioEnabled.checked = this.settings.audioEnabled;
      this.dom.settingVolume.value = String(this.settings.volume);
      this.dom.settingVolumeValue.textContent = this.settings.volume + '%';
      if (this.dom.settingMusicEnabled) this.dom.settingMusicEnabled.checked = this.settings.musicEnabled;
      if (this.dom.settingMusicVolume) this.dom.settingMusicVolume.value = String(this.settings.musicVolume);
      if (this.dom.settingMusicVolumeValue) this.dom.settingMusicVolumeValue.textContent = this.settings.musicVolume + '%';
      if (this.dom.settingSfxEnabled) this.dom.settingSfxEnabled.checked = this.settings.sfxEnabled;
      if (this.dom.settingSfxVolume) this.dom.settingSfxVolume.value = String(this.settings.sfxVolume);
      if (this.dom.settingSfxVolumeValue) this.dom.settingSfxVolumeValue.textContent = this.settings.sfxVolume + '%';
      this.dom.settingFx.checked = this.settings.fxEnabled;
      this.dom.settingFps.checked = this.settings.showFps;
      this.audio.syncVolumes();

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

      // Phase 17: Auto-pause safely if player switches tabs during a race
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.state === 'racing') {
          this.setState('paused');
        }
      });

      // Phase 16: Strictly unlock Web Audio ONLY after the first real user gesture
      const unlockAudioOnce = () => {
        this.audio.unlock();
        window.removeEventListener('pointerdown', unlockAudioOnce);
        window.removeEventListener('keydown', unlockAudioOnce);
      };
      window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
      window.addEventListener('keydown', unlockAudioOnce, { passive: true });

      // Loading skip
      this.dom.loadingSkipBtn.addEventListener('click', () => this.finishLoading());

      // Main menu buttons (Start Game opens Level 1 directly)
      this.dom.btnPlay.addEventListener('click', () => this.startRace('rosewood'));
      if (this.dom.btnContinueMenu) {
        this.dom.btnContinueMenu.addEventListener('click', () => {
          const target = this.getContinueTrack() || this.tracks[0];
          this.startRace(target.id);
        });
      }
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

      if (this.dom.btnTutorialSkip) {
        this.dom.btnTutorialSkip.addEventListener('click', () => {
          this.tutorial.dismissed = true;
          this.tutorial.active = false;
          this.audio.click();
          this.updateTutorialUI();
          this.showToast('Tutorial skipped');
        });
      }

      if (this.dom.btnPlaySelected) {
        this.dom.btnPlaySelected.addEventListener('click', () => this.startRace(this.activeTrack.id));
      }

      if (this.dom.btnResetProgress) {
        this.dom.btnResetProgress.addEventListener('click', () => {
          this.settings.completedLevels = [];
          this.settings.bestScores = {};
          this.settings.trackId = 'rosewood';
          StorageService.save(this.settings);
          this.selectTrack('rosewood', true);
          this.buildTrackCards();
          this.refreshTrackMiniMaps();
          this.audio.click();
          this.showToast('Progress reset — Only Level 1 unlocked');
        });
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

      // Subtle acoustic string shimmer & soft harmonic hover cue on menu buttons
      document.querySelectorAll('#main-menu .btn').forEach((btn) => {
        btn.addEventListener('pointerenter', () => {
          this.pluckStrings(0.28);
          this.audio.menuHover();
        });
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
        this.audio.syncVolumes();
        StorageService.save(this.settings);
      });

      if (this.dom.settingMusicEnabled) {
        this.dom.settingMusicEnabled.addEventListener('change', (e) => {
          this.settings.musicEnabled = e.target.checked;
          this.audio.syncVolumes();
          StorageService.save(this.settings);
          this.audio.click();
        });
      }
      if (this.dom.settingMusicVolume) {
        this.dom.settingMusicVolume.addEventListener('input', (e) => {
          this.settings.musicVolume = Number(e.target.value);
          if (this.dom.settingMusicVolumeValue) this.dom.settingMusicVolumeValue.textContent = this.settings.musicVolume + '%';
          this.audio.syncVolumes();
          StorageService.save(this.settings);
        });
      }
      if (this.dom.settingSfxEnabled) {
        this.dom.settingSfxEnabled.addEventListener('change', (e) => {
          this.settings.sfxEnabled = e.target.checked;
          this.audio.syncVolumes();
          StorageService.save(this.settings);
          if (this.settings.sfxEnabled) this.audio.click();
        });
      }
      if (this.dom.settingSfxVolume) {
        this.dom.settingSfxVolume.addEventListener('input', (e) => {
          this.settings.sfxVolume = Number(e.target.value);
          if (this.dom.settingSfxVolumeValue) this.dom.settingSfxVolumeValue.textContent = this.settings.sfxVolume + '%';
          this.audio.syncVolumes();
          StorageService.save(this.settings);
        });
      }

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
        const keepCompleted = Array.isArray(this.settings.completedLevels) ? [...this.settings.completedLevels] : [];
        const keepBest = this.settings.bestScores ? { ...this.settings.bestScores } : {};
        this.settings = {
          audioEnabled: DEFAULT_SETTINGS.audioEnabled,
          volume: DEFAULT_SETTINGS.volume,
          musicEnabled: DEFAULT_SETTINGS.musicEnabled,
          musicVolume: DEFAULT_SETTINGS.musicVolume,
          sfxEnabled: DEFAULT_SETTINGS.sfxEnabled,
          sfxVolume: DEFAULT_SETTINGS.sfxVolume,
          fxEnabled: DEFAULT_SETTINGS.fxEnabled,
          showFps: DEFAULT_SETTINGS.showFps,
          trackId: this.activeTrack.id,
          completedLevels: keepCompleted,
          bestScores: keepBest
        };
        StorageService.save(this.settings);
        this.applySettingsToUI();
        this.showToast('Audio & visual defaults restored');
      });

      // HUD & Pause buttons
      this.dom.hudBtnReset.addEventListener('click', () => this.resetPlayerPosition());
      this.dom.hudBtnPause.addEventListener('click', () => this.togglePause());
      this.dom.hudBtnMenu.addEventListener('click', () => {
        this.audio.click();
        this.closeModal();
        this.setState('menu');
      });

      this.dom.btnResume.addEventListener('click', () => this.togglePause());
      this.dom.btnRestartRace.addEventListener('click', () => this.restartLevel());
      this.dom.btnPauseSettings.addEventListener('click', () => {
        this.audio.click();
        this.openModal('modal-settings');
      });
      this.dom.btnReturnMenu.addEventListener('click', () => {
        this.audio.click();
        this.closeModal();
        this.setState('menu');
      });

      if (this.dom.btnFinishNext) {
        this.dom.btnFinishNext.addEventListener('click', () => {
          if (this.finishReason === 'timeout') {
            this.startRace(this.activeTrack.id);
            return;
          }
          const idx = this.tracks.findIndex((t) => t.id === this.activeTrack.id);
          const nextTrack = this.tracks[(idx + 1) % this.tracks.length];
          this.startRace(nextTrack.id);
        });
      }
      if (this.dom.btnFinishReplay) {
        this.dom.btnFinishReplay.addEventListener('click', () => this.startRace(this.activeTrack.id));
      }
      if (this.dom.btnFinishMenu) {
        this.dom.btnFinishMenu.addEventListener('click', () => {
          this.audio.click();
          this.closeModal();
          this.setState('menu');
        });
      }

      if (this.dom.btnVictoryReplay) {
        this.dom.btnVictoryReplay.addEventListener('click', () => this.startRace('brass'));
      }
      if (this.dom.btnVictoryLevels) {
        this.dom.btnVictoryLevels.addEventListener('click', () => {
          this.audio.click();
          this.setState('menu');
          this.openModal('modal-tracks');
        });
      }
      if (this.dom.btnVictoryMenu) {
        this.dom.btnVictoryMenu.addEventListener('click', () => {
          this.audio.click();
          this.closeModal();
          this.setState('menu');
        });
      }

      // Keyboard controls + blur safety so keys never stick after Alt-Tab
      window.addEventListener('keydown', (e) => this.handleKeyDown(e));
      window.addEventListener('keyup', (e) => this.handleKeyUp(e));
      window.addEventListener('blur', () => this.clearInputs());

      // Mobile touch controls
      this.bindTouchButton(this.dom.touchLeft, 'left');
      this.bindTouchButton(this.dom.touchRight, 'right');
      this.bindTouchButton(this.dom.touchAccel, 'up');
      this.bindTouchButton(this.dom.touchBrake, 'down');
      this.bindTouchButton(this.dom.touchDrift, 'drift');

      // Phase 5: Unified Mouse & Touch Pointer Drag + Accessible Slider Input
      if (this.dom.potFretTrack) {
        const updateFromPointer = (clientX) => {
          const rect = this.dom.potFretTrack.getBoundingClientRect();
          if (!rect.width) return;
          const pctRight = clamp((clientX - rect.left) / rect.width, 0, 1) * 100;
          const res = this.motors.setFromPercent(pctRight, true);
          if (res.snappedToZero) {
            this.audio.balanceSnap();
            this.pluckStrings(0.5);
          } else if (res.changed) {
            const now = performance.now();
            if (now - this.motors.lastTickTime > 65) {
              this.motors.lastTickTime = now;
              this.audio.fretTick(this.motors.potPos);
            }
          }
          this.updateMotorConsoleUI();
        };

        const endDrag = (e) => {
          if (!this.motors.isDragging) return;
          this.motors.isDragging = false;
          this.dom.potFretTrack.classList.remove('is-dragging');
          try {
            if (e && e.pointerId !== undefined && this.dom.potFretTrack.hasPointerCapture(e.pointerId)) {
              this.dom.potFretTrack.releasePointerCapture(e.pointerId);
            }
          } catch (_err) {
            // Safe ignore if capture already released.
          }
        };

        this.dom.potFretTrack.addEventListener('pointerdown', (e) => {
          if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
          e.preventDefault();
          this.motors.isDragging = true;
          this.dom.potFretTrack.classList.add('is-dragging');
          try {
            this.dom.potFretTrack.setPointerCapture(e.pointerId);
          } catch (_err) {
            // Safe fallback if pointer capture unavailable.
          }
          updateFromPointer(e.clientX);
        });

        this.dom.potFretTrack.addEventListener('pointermove', (e) => {
          if (!this.motors.isDragging) return;
          e.preventDefault();
          updateFromPointer(e.clientX);
        });

        this.dom.potFretTrack.addEventListener('pointerup', endDrag);
        this.dom.potFretTrack.addEventListener('pointercancel', endDrag);
        this.dom.potFretTrack.addEventListener('lostpointercapture', endDrag);
        this.dom.potFretTrack.addEventListener('dblclick', () => this.centerPotentiometer());
      }

      if (this.dom.potSlider) {
        this.dom.potSlider.addEventListener('input', (e) => {
          // 0..100 slider value -> 100% L / 0% R .. 0% L / 100% R
          const res = this.motors.setFromPercent(Number(e.target.value), true);
          if (res.snappedToZero) {
            e.target.value = '50';
            this.audio.balanceSnap();
            this.pluckStrings(0.5);
          } else if (res.changed) {
            const now = performance.now();
            if (now - this.motors.lastTickTime > 65) {
              this.motors.lastTickTime = now;
              this.audio.fretTick(this.motors.potPos);
            }
          }
          this.updateMotorConsoleUI();
        });

        this.dom.potSlider.addEventListener('change', (e) => {
          // Release focus after dragging so Arrow keys never double-step during racing
          if (this.state === 'racing') e.target.blur();
        });

        this.dom.potSlider.addEventListener('dblclick', () => {
          this.centerPotentiometer();
        });
      }

      if (this.dom.btnPotCenter) {
        this.dom.btnPotCenter.addEventListener('click', () => {
          this.centerPotentiometer();
        });
      }

      if (this.dom.btnPotMode) {
        this.dom.btnPotMode.addEventListener('click', () => {
          const mode = this.motors.toggleMode();
          this.dom.btnPotMode.textContent = mode === 'hold' ? 'MODE: HOLD' : 'MODE: AUTO';
          this.audio.click();
          this.showToast(mode === 'hold' ? 'Potentiometer holds set voltage' : 'Potentiometer auto-centers');
        });
      }

      if (this.dom.potConsole) {
        this.dom.potConsole.addEventListener('wheel', (e) => {
          e.preventDefault();
          const delta = Math.sign(e.deltaY) * 0.06;
          const res = this.motors.setPotPosition(this.motors.potPos + delta, true);
          if (res.changed) {
            this.audio.fretTick(this.motors.potPos);
            this.updateMotorConsoleUI();
          }
        }, { passive: false });
      }
    }

    centerPotentiometer() {
      this.motors.setPotPosition(0, false);
      this.audio.balanceSnap();
      this.pluckStrings(0.45);
      this.updateHud();
      this.showToast('Voltage balanced 50 / 50 (6.0V / 6.0V)');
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
        if (code === 'KeyC') {
          e.preventDefault();
          this.centerPotentiometer();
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

      if (this.state !== 'paused' && this.state !== 'finished') {
        this.elapsed += dt;
        this.update(dt);
      }

      this.render();
      this.rafId = window.requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      // Decay screen shock/resolve flash
      if (this.flashTimer > 0) {
        this.flashTimer -= dt;
        if (this.flashTimer <= 0) this.setFlash('none');
      }

      // Animate moving workshop barriers & obstacle cooldowns
      this.activeTrack.obstacleSystem.update(dt, this.elapsed);

      if (this.state === 'racing') {
        this.raceTimer += dt;
        this.countdown = Math.max(0, this.countdown - dt);
        this.comboSys.tickVisuals(dt);

        if (this.bonusPopTimer > 0) {
          this.bonusPopTimer -= dt;
          if (this.bonusPopTimer <= 0 && this.dom.countdownBonusPop) {
            this.dom.countdownBonusPop.classList.remove('is-visible');
          }
        }

        // Urgent low-time heartbeat chime below 10s
        if (this.countdown > 0 && this.countdown <= 10.0) {
          const secCeil = Math.ceil(this.countdown);
          if (secCeil < this.lastTickSec) {
            this.lastTickSec = secCeil;
            this.audio.countdownTick();
          }
        }

        // Phase 18: Critical motor failure lose condition (sustained extreme overload + depleted stability)
        if (this.motors.balanceState === 'overload' && this.motors.stability <= 0.30 && Math.abs(this.playerCar.speed) > 60) {
          this.criticalFailureTimer += dt;
          if (!this.criticalWarned && this.criticalFailureTimer >= 2.0) {
            this.criticalWarned = true;
            this.showToast('CRITICAL MOTOR FAILURE IMMINENT! Balance to 50/50!');
          }
          if (this.criticalFailureTimer >= 4.5) {
            this.updateHud();
            this.finishRace('failure');
            return;
          }
        } else {
          this.criticalFailureTimer = Math.max(0, this.criticalFailureTimer - dt * 1.6);
          if (this.criticalFailureTimer < 0.8) this.criticalWarned = false;
        }

        // Countdown expired -> clean Game Over state
        if (this.countdown <= 0) {
          this.updateHud();
          this.finishRace('timeout');
          return;
        }

        this.updateTensionChallenge(dt);
        this.updateTutorial(dt);
        const speedNorm = clamp(Math.abs(this.playerCar.speed) / this.playerCar.maxSpeed, 0, 1);
        this.audio.updateEngineAudio(
          true,
          this.motors.leftRpm,
          this.motors.rightRpm,
          MAX_MOTOR_RPM,
          this.motors.balanceState === 'optimal'
        );
        if (this.motors.balanceState === 'overload' && this.playerCar.speed > 90) {
          this.audio.imbalanceWarning();
        }

        // Subtle harmonic voltage drift on Advanced Workshop+ so players continuously tune
        if (this.activeTrack.driftPull && !this.motors.isDragging && this.playerCar.speed > 130) {
          const pull = Math.sin(this.elapsed * 1.45) * this.activeTrack.driftPull * dt;
          this.motors.setPotPosition(this.motors.potPos + pull, false);
        }

        // Balanced voltage streak combo & overload combo-break monitoring
        const streakSecs = this.activeTrack.streakDuration || 3.2;
        if (this.motors.balanceState === 'optimal' && this.playerCar.speed > 110) {
          this.comboSys.overloadTimer = 0;
          this.comboSys.balanceCharge += dt / streakSecs;
          if (this.comboSys.balanceCharge >= 1.0) {
            this.comboSys.balanceCharge -= 1.0;
            this.comboSys.balancedSteps += 1;
            const bonusSec = this.comboSys.balancedSteps % 2 === 0 ? 2.0 : 0;
            this.awardComboEvent(
              1,
              100,
              'BALANCED',
              bonusSec,
              bonusSec > 0 ? 'balanced_streak' : null
            );
          }
        } else if (this.motors.balanceState === 'overload' && this.playerCar.speed > 90) {
          this.comboSys.balanceCharge = Math.max(0, this.comboSys.balanceCharge - dt * 0.4);
          this.comboSys.overloadTimer += dt;
          if (this.comboSys.overloadTimer >= 1.4 && this.comboSys.combo > 0) {
            this.triggerComboBreak('motor overload');
          }
        } else {
          this.comboSys.overloadTimer = 0;
          this.comboSys.balanceCharge = Math.max(0, this.comboSys.balanceCharge - dt * 0.14);
        }
        const keyMovedPot = this.motors.update(dt, this.input, speedNorm);
        if (keyMovedPot) {
          const now = performance.now();
          if (now - this.motors.lastTickTime > 95) {
            this.motors.lastTickTime = now;
            this.audio.fretTick(this.motors.potPos);
          }
        }

        // Phase 13: Sub-stepped physics & solid obstacle collision to prevent tunneling at high speed
        if (this.playerCar.hitFlashTimer > 0) {
          this.playerCar.hitFlashTimer = Math.max(0, this.playerCar.hitFlashTimer - dt);
        }
        const subSteps = Math.abs(this.playerCar.speed) * dt > 12 ? 2 : 1;
        const subDt = dt / subSteps;
        let result = null;
        for (let s = 0; s < subSteps; s++) {
          result = this.playerCar.updatePlayer(subDt, this.input, this.activeTrack, this.motors);
          this.checkObstacleCollisions();
          this.checkCheckpoints();
        }
        const nearest = result.nearest;

        // Guard-rail collision FX (sparks + impact ring + hit flash + camera impulse + combo break)
        if (result.collision) {
          this.playerCar.hitFlashTimer = 0.16;
          this.camShake = Math.max(this.camShake, result.collision.intensity * 9);
          this.spawnImpactRing(result.collision.x, result.collision.y, '#ffd27a', 42);
          this.spawnSparkBurst(result.collision.x, result.collision.y, 8, '#ffd27a');
          if (result.collision.intensity > 0.34) {
            this.triggerComboBreak('rail impact');
          }
          const now = performance.now();
          if (now - this.lastBumpSound > 160) {
            this.lastBumpSound = now;
            this.audio.collisionBump(result.collision.intensity);
          }
        }

        // Overload instability sparks on player car when running severely unbalanced
        if (this.settings.fxEnabled && this.motors.balanceState === 'overload' && Math.abs(this.playerCar.speed) > 120 && Math.random() < 0.25) {
          this.spawnSparkBurst(this.playerCar.x, this.playerCar.y, 1, '#ff8d6b');
        }

        // Phase 7: Upcoming hazard proximity warnings
        const upcoming = this.activeTrack.obstacleSystem.findUpcomingWarning(this.playerCar);
        if (this.dom.hudHazardAlert) {
          if (upcoming && !this.tensionChallenge) {
            const meta = HAZARD_META[upcoming.type];
            this.dom.hudHazardAlert.classList.remove('is-hidden');
            this.dom.hudHazardAlert.setAttribute('data-kind', upcoming.type);
            this.dom.hudHazardIcon.textContent = meta.icon;
            this.dom.hudHazardText.textContent = meta.label;
          } else {
            this.dom.hudHazardAlert.classList.add('is-hidden');
          }
        }

        // Update live AI rival pace racers & elastic car-to-car collisions
        for (let i = 0; i < this.raceRivals.length; i++) {
          const rival = this.raceRivals[i];
          rival.updateAutopilot(dt, this.activeTrack);
          if (this.settings.fxEnabled) rival.pushTrailPoint();

          const dx = this.playerCar.x - rival.x;
          const dy = this.playerCar.y - rival.y;
          const dist = Math.hypot(dx, dy);
          const minSep = 34;
          if (dist > 0.01 && dist < minSep) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minSep - dist;
            this.playerCar.x += nx * overlap * 0.78;
            this.playerCar.y += ny * overlap * 0.78;
            this.playerCar.vx += nx * 135;
            this.playerCar.vy += ny * 135;
            this.playerCar.speed *= 0.88;
            this.camShake = Math.max(this.camShake, 5.5);
            this.motors.stability = Math.max(0.25, this.motors.stability - 0.08);
            this.spawnSparkBurst((this.playerCar.x + rival.x) * 0.5, (this.playerCar.y + rival.y) * 0.5, 7, '#ffefbe');
            const now = performance.now();
            if (now - this.lastBumpSound > 180) {
              this.lastBumpSound = now;
              this.audio.collisionBump(0.6);
            }
          }
        }

        // Phase 11: Final Finish-Line Harmonic Sprint on Lap 3 of Master Luthier Challenge
        if (
          this.activeTrack.id === 'brass' &&
          this.lap === (this.activeTrack.laps || TOTAL_LAPS) &&
          !this.finaleTriggered &&
          nearest.progress >= 0.72
        ) {
          this.finaleTriggered = true;
          this.tensionChallenge = {
            targetPct: Math.random() < 0.5 ? 28 : 72,
            tolerance: 12,
            duration: 3.2,
            remaining: 3.2,
            holdTime: 0,
            locking: false,
            isFinale: true
          };
          this.audio.tensionAlert();
          this.pluckStrings(1.4);
          this.showToast('FINAL SPRINT — Lock the Harmonic!');
          this.updateTensionUI();
        }

        // Phase 13: Strict 3-checkpoint gating before a lap counts as valid!
        if (this.checkpointsCleared >= 3 && this.playerCar.lastProgress > 0.80 && nearest.progress < 0.20) {
          const lapTime = this.raceTimer - this.lapStartTime;
          this.lapStartTime = this.raceTimer;
          this.resetCheckpoints();
          if (lapTime < this.bestLap) this.bestLap = lapTime;

          const lapTotal = this.activeTrack.laps || TOTAL_LAPS;
          if (this.lap < lapTotal) {
            this.audio.lapChime();
            this.lap += 1;
            this.activeTrack.obstacleSystem.resetLapPasses();
            this.awardComboEvent(1, 500, 'LAP ' + (this.lap - 1) + '!', 8.0, 'lap_complete');
            this.showToast('Lap ' + this.lap + ' / ' + lapTotal + ' — +8.0s bonus!');
          } else {
            this.raceProgress = 1.0;
            this.comboSys.addCombo(2, 1000);
            this.updateHud();
            this.finishRace('completed');
            return;
          }
        }
        this.playerCar.lastProgress = nearest.progress;

        // Track continuous player progress across all level laps
        const totalLapsForLevel = this.activeTrack.laps || TOTAL_LAPS;
        const lapFrac = this.checkpointsCleared > 0 || nearest.progress < 0.80 ? nearest.progress : 0;
        const playerDist = ((this.lap - 1) + lapFrac) * this.activeTrack.totalLength;
        this.raceProgress = clamp(playerDist / (totalLapsForLevel * this.activeTrack.totalLength), 0, 1);

        // Compute live race position against the 2 AI rivals
        let aheadCount = 0;
        for (let i = 0; i < this.raceRivals.length; i++) {
          if (this.raceRivals[i].totalDistance > playerDist) aheadCount += 1;
        }
        this.racePosition = 1 + aheadCount;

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

        // Smooth predictive camera follow + micro-shake decay
        const lookAheadX = Math.cos(this.playerCar.angle) * (this.playerCar.speed * 0.22);
        const lookAheadY = Math.sin(this.playerCar.angle) * (this.playerCar.speed * 0.22);
        this.camX = lerp(this.camX, this.playerCar.x + lookAheadX, Math.min(1, dt * 6.5));
        this.camY = lerp(this.camY, this.playerCar.y + lookAheadY, Math.min(1, dt * 6.5));
        this.camShake = Math.max(0, this.camShake - dt * 24);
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

        // Frame full circuit + twin motor bay / potentiometer deck + benches cleanly
        const b = this.activeTrack.bounds;
        const bw = (b.maxX - b.minX) + this.activeTrack.trackWidth + 520;
        const bh = (b.maxY - b.minY) + this.activeTrack.trackWidth + 460;
        const targetZoom = clamp(Math.min(this.viewW / bw, this.viewH / bh), 0.28, 0.86);
        const menuShiftX = this.viewW > 900 && this.state === 'menu' ? -155 / targetZoom : 0;
        const targetX = (b.minX + b.maxX) * 0.5 + menuShiftX;
        const targetY = (b.minY + b.maxY) * 0.5 + 4;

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

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 42 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      for (let i = this.impactRings.length - 1; i >= 0; i--) {
        const ring = this.impactRings[i];
        ring.life -= dt;
        const progress = 1 - clamp(ring.life / ring.maxLife, 0, 1);
        ring.r = 8 + progress * ring.maxR;
        if (ring.life <= 0) this.impactRings.splice(i, 1);
      }

      if (this.state === 'victory' && this.confetti.length) {
        for (let i = 0; i < this.confetti.length; i++) {
          const cf = this.confetti[i];
          cf.x += cf.vx * dt;
          cf.y += cf.vy * dt;
          cf.rot += cf.vrot * dt;
          if (cf.y > 1.08) {
            cf.y = -0.06;
            cf.x = Math.random();
          }
        }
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

    computeCurrentObjective() {
      const ch = this.tensionChallenge;
      if (ch) {
        const tgtLabel = ch.targetPct < 50 ? (100 - ch.targetPct) + '% L' : ch.targetPct + '% R';
        return ch.isFinale
          ? { mode: 'finale', text: 'FINAL SPRINT: Lock ' + tgtLabel + ' & finish!' }
          : { mode: 'tension', text: 'Slide pot to ' + tgtLabel + ' before snap!' };
      }
      if (this.motors.balanceState === 'overload') {
        return { mode: 'danger', text: 'Rebalance voltage to 50/50 immediately!' };
      }
      if (this.tutorial && this.tutorial.active && !this.tutorial.dismissed && this.tutorial.step < TUTORIAL_STEPS.length) {
        return {
          mode: 'normal',
          text: 'Tutorial ' + (this.tutorial.step + 1) + '/' + TUTORIAL_STEPS.length + ': ' + TUTORIAL_STEPS[this.tutorial.step].title
        };
      }
      const totalLapsForLevel = this.activeTrack.laps || TOTAL_LAPS;
      if (this.checkpointsCleared >= 3) {
        return {
          mode: 'finish',
          text: this.lap === totalLapsForLevel
            ? 'Cross finish line to complete Level ' + this.activeTrack.level + '!'
            : 'Cross finish line (Lap ' + this.lap + '/' + totalLapsForLevel + ')'
        };
      }
      return {
        mode: 'normal',
        text: 'Pass Checkpoint ' + (this.checkpointsCleared + 1) + ' / 3 (Lap ' + this.lap + '/' + totalLapsForLevel + ')'
      };
    }

    updateHud() {
      const speedKmh = Math.round(Math.abs(this.playerCar.speed) * 0.42);
      const ratio = clamp(speedKmh / 205, 0, 1);

      if (this.dom.hudPos) this.dom.hudPos.textContent = this.racePosition + ' / 3';
      this.dom.hudLap.textContent = this.lap + ' / ' + (this.activeTrack.laps || TOTAL_LAPS);
      this.dom.hudTimer.textContent = formatRaceTime(this.raceTimer);
      this.dom.hudBestLap.textContent = formatRaceTime(this.bestLap);
      this.dom.hudSpeedValue.textContent = String(speedKmh);

      const progPct = Math.round(this.raceProgress * 100);
      if (this.dom.hudProgressFill) this.dom.hudProgressFill.style.width = progPct + '%';
      if (this.dom.hudProgressPct) this.dom.hudProgressPct.textContent = progPct + '%';
      if (this.dom.hudCpPill) {
        this.dom.hudCpPill.textContent = 'CP ' + this.checkpointsCleared + '/3';
        this.dom.hudCpPill.classList.toggle('is-complete', this.checkpointsCleared >= 3);
      }
      if (this.dom.hudObjectiveBar && this.dom.hudObjectiveText) {
        const obj = this.computeCurrentObjective();
        this.dom.hudObjectiveBar.setAttribute('data-mode', obj.mode);
        this.dom.hudObjectiveText.textContent = obj.text;
      }

      if (this.dom.hudStabilityPill) {
        const stabPct = Math.round(this.motors.stability * 100);
        this.dom.hudStabilityPill.textContent = 'STAB ' + stabPct + '%';
        this.dom.hudStabilityPill.setAttribute(
          'data-state',
          stabPct >= 82 ? 'stable' : (stabPct >= 58 ? 'warn' : 'unstable')
        );
      }

      // Phase 8: Countdown & Combo HUD sync
      if (this.dom.hudCountdown && this.dom.hudCountdownBox) {
        this.dom.hudCountdown.textContent = Math.max(0, this.countdown).toFixed(1) + 's';
        this.dom.hudCountdownBox.setAttribute(
          'data-urgency',
          this.countdown > 20 ? 'normal' : (this.countdown > 10 ? 'warn' : 'critical')
        );
      }
      if (this.dom.hudComboBox) {
        const c = this.comboSys;
        this.dom.hudScore.textContent = c.score.toLocaleString();
        this.dom.hudComboMult.textContent = c.multiplier + '\u00D7';
        this.dom.hudComboLabel.textContent = c.breakTimer > 0 ? 'COMBO BROKEN' : ('COMBO ' + c.combo);
        this.dom.hudComboBox.setAttribute('data-tier', String(c.multiplier));
        this.dom.hudComboBox.classList.toggle('is-popping', c.popTimer > 0);
        this.dom.hudComboBox.classList.toggle('is-broken', c.breakTimer > 0);
        this.dom.hudComboFill.style.width = (clamp(c.balanceCharge, 0, 1) * 100).toFixed(0) + '%';
      }

      const offset = SPEEDO_ARC_LENGTH * (1 - ratio);
      const needleDeg = -135 + ratio * 270;
      this.dom.hudRpmArc.style.strokeDashoffset = String(offset.toFixed(1));
      this.dom.hudRpmNeedle.setAttribute('transform', 'rotate(' + needleDeg.toFixed(1) + ' 60 60)');

      this.updateMotorConsoleUI();
    }

    updateMotorConsoleUI() {
      const m = this.motors;
      if (!this.dom.potConsole) return;

      const dist = m.getVoltageDistribution();
      this.dom.potConsole.setAttribute('data-balance', dist.state);
      this.dom.potConsole.classList.toggle('is-pulsing', m.pulseTimer > 0);

      if (this.dom.potFretTrack) {
        this.dom.potFretTrack.classList.toggle('is-balanced', dist.balanced);
        this.dom.potFretTrack.setAttribute('data-limit', m.limitState);
      }

      // Sync 0..100 slider value (right motor share) so slider always matches real distribution
      const sliderTarget = dist.rightPct;
      if (this.dom.potSlider && Number(this.dom.potSlider.value) !== sliderTarget) {
        this.dom.potSlider.value = String(sliderTarget);
      }

      // Split fill bars extending left/right from center fret
      const mag = Math.abs(m.potPos) * 50;
      this.dom.potSplitLeft.style.width = m.potPos < 0 ? mag.toFixed(1) + '%' : '0%';
      this.dom.potSplitRight.style.width = m.potPos > 0 ? mag.toFixed(1) + '%' : '0%';

      // Always display exact sum formula proving L% + R% = 100%
      this.dom.potPosReadout.textContent =
        dist.leftPct + '% + ' + dist.rightPct + '% = ' + dist.totalPct + '%';

      const statusTarget = this.dom.potBalanceText || this.dom.potBalanceBadge;
      if (dist.state === 'optimal') {
        statusTarget.textContent = 'MOTORS BALANCED';
      } else if (dist.state === 'tilted') {
        const lean = m.potPos < 0 ? 'LEFT' : 'RIGHT';
        statusTarget.textContent = 'UNBALANCED \u00B7 ' + lean;
      } else {
        statusTarget.textContent = 'CRITICAL \u00B7 OVERLOAD';
      }

      // Left / Right Voltage & Percentage Indicators (exact 0..100% summing to 100%)
      this.dom.motorLeftVolt.textContent = dist.leftVoltage.toFixed(1) + ' V';
      this.dom.motorRightVolt.textContent = dist.rightVoltage.toFixed(1) + ' V';
      this.dom.motorLeftPct.textContent = dist.leftPct + '%';
      this.dom.motorRightPct.textContent = dist.rightPct + '%';
      this.dom.motorLeftVbar.style.width = dist.leftPct + '%';
      this.dom.motorRightVbar.style.width = dist.rightPct + '%';

      // Left / Right Motor Speed (RPM) Indicators & Spinning Rotors
      const lRpm = Math.round(m.leftRpm);
      const rRpm = Math.round(m.rightRpm);
      this.dom.motorLeftRpm.textContent = lRpm + ' RPM';
      this.dom.motorRightRpm.textContent = rRpm + ' RPM';
      this.dom.motorLeftRpmbar.style.width = clamp((lRpm / MAX_MOTOR_RPM) * 100, 0, 100).toFixed(1) + '%';
      this.dom.motorRightRpmbar.style.width = clamp((rRpm / MAX_MOTOR_RPM) * 100, 0, 100).toFixed(1) + '%';

      this.dom.motorLeftRotor.setAttribute('transform', 'rotate(' + m.leftRotorDeg.toFixed(1) + ' 22 22)');
      this.dom.motorRightRotor.setAttribute('transform', 'rotate(' + (-m.rightRotorDeg).toFixed(1) + ' 22 22)');

      // Surging / Overloaded card highlight feedback
      this.dom.motorLeftCard.classList.toggle('is-surging', dist.leftPct > 60 && dist.leftPct <= 75);
      this.dom.motorLeftCard.classList.toggle('is-overloaded', dist.leftPct > 75);
      this.dom.motorRightCard.classList.toggle('is-surging', dist.rightPct > 60 && dist.rightPct <= 75);
      this.dom.motorRightCard.classList.toggle('is-overloaded', dist.rightPct > 75);
    }

    /* ----------------------------------------------------------------------
       CANVAS 2D RENDERER
       ---------------------------------------------------------------------- */
    render() {
      const ctx = this.ctx;
      const w = this.viewW;
      const h = this.viewH;
      const th = this.activeTrack.theme;

      const racing = this.state === 'racing' || this.state === 'paused' || this.state === 'finished' || this.state === 'victory';
      const envState = {
        racing,
        finishReady: racing && this.checkpointsCleared >= 3,
        fxEnabled: this.settings.fxEnabled,
        speedRatio: racing
          ? clamp(Math.abs(this.playerCar.speed) / this.playerCar.maxSpeed, 0, 1)
          : 0.48 + 0.14 * Math.sin(this.elapsed * 0.8),
        steerRatio: racing ? this.motors.potPos : 0,
        drifting: racing && this.playerCar.drifting,
        leftVoltRatio: racing ? this.motors.leftVoltRatio : 0.5,
        rightVoltRatio: racing ? this.motors.rightVoltRatio : 0.5,
        leftRpmNorm: racing ? clamp(this.motors.leftRpm / MAX_MOTOR_RPM, 0, 1) : 0.5,
        rightRpmNorm: racing ? clamp(this.motors.rightRpm / MAX_MOTOR_RPM, 0, 1) : 0.5,
        balanceState: racing ? this.motors.balanceState : 'optimal'
      };

      // Per-level workshop radial atmosphere backdrop
      const bgGrad = ctx.createRadialGradient(w * 0.55, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.88);
      bgGrad.addColorStop(0, th.bgCenter);
      bgGrad.addColorStop(0.55, th.bgMid);
      bgGrad.addColorStop(1, th.bgEdge);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const shakeX = this.camShake > 0.1 ? (Math.random() - 0.5) * this.camShake : 0;
      const shakeY = this.camShake > 0.1 ? (Math.random() - 0.5) * this.camShake : 0;

      ctx.save();
      ctx.translate(w * 0.5 + shakeX, h * 0.5 + shakeY);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-this.camX, -this.camY);

      // 1. Acoustic workshop floor, benches, soundboard, wiring, twin motors & pot deck
      this.activeTrack.environment.renderFloor(ctx, this.elapsed, envState);

      // 2. Track asphalt, fret curbs, guard rails & start/finish gantry
      this.activeTrack.renderWorld(ctx, this.elapsed, envState);

      // 2b. Phase 7 track obstacles, moving barriers, live wires & tension zones
      this.activeTrack.obstacleSystem.render(ctx, this.elapsed, this.settings.fxEnabled);

      // 3. Skid marks layer
      if (this.settings.fxEnabled && this.skidMarks.length) {
        for (let i = 0; i < this.skidMarks.length; i++) {
          const mark = this.skidMarks[i];
          ctx.fillStyle = 'rgba(10, 7, 5, ' + mark.alpha.toFixed(3) + ')';
          ctx.fillRect(mark.x - 2.5, mark.y - 2.5, 5, 5);
        }
      }

      // 4. Exhaust & brass spark particles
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

      // 5. Electric racing trails, combo aura & vehicles (player + rival pace racers)
      if (racing) {
        for (let i = 0; i < this.raceRivals.length; i++) {
          const r = this.raceRivals[i];
          if (this.settings.fxEnabled) this.renderCarTrail(ctx, r, i === 0 ? '#72e6bc' : '#f4c872');
          r.render(ctx, this.settings.fxEnabled);
        }
        if (this.settings.fxEnabled && this.comboSys.combo >= 3) {
          ctx.save();
          ctx.strokeStyle = this.comboSys.multiplier >= 4 ? '#ecc2ff' : '#8bf0ca';
          ctx.globalAlpha = 0.35 + 0.25 * Math.sin(this.elapsed * 8);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(this.playerCar.x, this.playerCar.y, 34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (this.settings.fxEnabled) this.renderCarTrail(ctx, this.playerCar, this.activeTrack.voltageColor);
        this.playerCar.render(ctx, this.settings.fxEnabled, this.motors);
      } else {
        for (let i = 0; i < this.demoCars.length; i++) {
          if (this.settings.fxEnabled) {
            this.renderCarTrail(ctx, this.demoCars[i], i === 1 ? '#72e6bc' : this.activeTrack.voltageColor);
          }
          this.demoCars[i].render(ctx, this.settings.fxEnabled);
        }
      }

      // 5b. Expanding shockwave impact rings
      if (this.impactRings.length) {
        ctx.save();
        for (let i = 0; i < this.impactRings.length; i++) {
          const ring = this.impactRings[i];
          const alpha = clamp(ring.life / ring.maxLife, 0, 1);
          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = 1.5 + alpha * 3;
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5c. Floating combo / bonus world popups
      if (this.floatingTexts.length) {
        ctx.save();
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        for (let i = 0; i < this.floatingTexts.length; i++) {
          const ft = this.floatingTexts[i];
          ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
          ctx.fillStyle = '#0e0a07';
          ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.restore();
      }

      // 6. Corner beacons & warm overhead workshop pendant lamps
      this.activeTrack.environment.renderOverlays(ctx, this.elapsed, this.settings.fxEnabled);

      ctx.restore();

      // Screen-space subtle peripheral speed lines when racing fast
      if (this.settings.fxEnabled && racing && Math.abs(this.playerCar.speed) > 310) {
        this.renderSpeedLines(ctx, w, h, clamp((Math.abs(this.playerCar.speed) - 310) / 220, 0, 1));
      }

      // Screen-space victory confetti celebration
      if (this.state === 'victory' && this.confetti.length) {
        ctx.save();
        for (let i = 0; i < this.confetti.length; i++) {
          const cf = this.confetti[i];
          ctx.save();
          ctx.translate(cf.x * w, cf.y * h);
          ctx.rotate(cf.rot);
          ctx.fillStyle = cf.color;
          ctx.fillRect(-cf.size * 0.5, -cf.size * 0.3, cf.size, cf.size * 0.6);
          ctx.restore();
        }
        ctx.restore();
      }

      // Screen-space acoustic workshop strings, oscilloscope & drifting motes
      if (this.settings.fxEnabled) {
        this.renderAmbientMotes(ctx, w, h);
        if (this.state === 'menu' || this.state === 'loading') {
          this.renderAcousticStrings(ctx, w, h);
          this.renderOscilloscope(ctx, w, h);
        }
      }
    }

    renderSpeedLines(ctx, w, h, intensity) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const count = 12;
      ctx.save();
      ctx.strokeStyle = this.activeTrack.voltageColor;
      ctx.globalAlpha = intensity * 0.16;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.sin(this.elapsed * 3.5 + i) * 0.14;
        const rStart = Math.max(w, h) * 0.36;
        const rEnd = rStart + 60 + ((this.elapsed * 240 + i * 73) % 90);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * rStart, cy + Math.sin(ang) * rStart * 0.65);
        ctx.lineTo(cx + Math.cos(ang) * rEnd, cy + Math.sin(ang) * rEnd * 0.65);
        ctx.stroke();
      }
      ctx.restore();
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
