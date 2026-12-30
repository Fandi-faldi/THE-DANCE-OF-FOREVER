/**
 * =====================================================================
 *  AUDIO CONTROLLER — MP3 Lokal + Fallback Synthesizer Kotak Musik 3/4
 * =====================================================================
 *  - Jika `config.audio.src` (MP3) tersedia, otomatis memutar MP3 dengan
 *    kontrol segmen (`startTime` / `endTime`), fade-in / fade-out halus & loop.
 *  - Jika file MP3 belum dimasukkan ke `assets/audio/`, otomatis beralih
 *    secara senyap ke sintesis celesta / kotak musik Swiss berbasis Web Audio API
 *    lengkap dengan suara putaran kunci mekanis tipis di awal.
 */

class MusicBoxAudio {
  constructor(audioConfig) {
    this.cfg = Object.assign({
      mode: "auto",
      src: "./assets/audio/music.mp3",
      title: "Kotak Musik — Waltz of Forever",
      loop: true,
      volume: 0.72,
      fadeInSeconds: 2.0,
      fadeInSec: null,     // opsional; jika diisi di config.js akan menggantikan fadeInSeconds
      fadeOutSec: 3.0,     // durasi fade-out halus sebelum endTime (detik)
      startTime: 0,        // detik mulai lagu (contoh: 14.5)
      endTime: null,       // detik berhenti/loop ulang (null = sampai habis)
      playWindingSound: true
    }, audioConfig || {});

    // Normalisasi nilai angka & kompatibilitas nama parameter
    const rawFadeIn = (this.cfg.fadeInSec !== null && this.cfg.fadeInSec !== undefined)
      ? this.cfg.fadeInSec
      : this.cfg.fadeInSeconds;
    this.cfg.fadeInSec = Math.max(0, Number(rawFadeIn) || 0);
    this.cfg.fadeInSeconds = this.cfg.fadeInSec;
    this.cfg.fadeOutSec = (this.cfg.fadeOutSec !== null && this.cfg.fadeOutSec !== undefined)
      ? Math.max(0, Number(this.cfg.fadeOutSec) || 0)
      : 0;
    this.cfg.volume = Math.max(0, Math.min(1, Number(this.cfg.volume ?? 0.72)));
    this.cfg.startTime = Math.max(0, Number(this.cfg.startTime) || 0);

    const rawEnd = this.cfg.endTime;
    const parsedEnd = (rawEnd === null || rawEnd === undefined || rawEnd === "")
      ? null
      : Number(rawEnd);
    this.cfg.endTime = (parsedEnd !== null && Number.isFinite(parsedEnd)) ? parsedEnd : null;

    this.activeSource = null; // "mp3" | "synth"
    this.isMuted = false;
    this.isPaused = false;
    this.isStarted = false;

    // Elemen MP3 & kontrol segmen
    this.mp3El = null;
    this.mp3Ready = false;
    this.mp3Failed = false;
    this.fadeTimer = null;
    this._startingMp3 = false;
    this._segmentRafId = null;
    this._isManualFading = false;
    this._needsInitialSeek = false;

    // Web Audio API untuk fallback kotak musik waltz
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.schedulerTimer = null;
    this.nextBeatTime = 0;
    this.beatIndex = 0;
    this.tempoBpm = 112; // Waltz 3/4 lembut & tenang

    if (this.cfg.mode !== "synth" && this.cfg.src) {
      this._initMp3Probe();
    } else {
      this.mp3Failed = true;
    }
  }

  _initMp3Probe() {
    const audio = new Audio();
    audio.preload = "auto";
    audio.loop = false; // dimatikan agar loop mengikuti startTime & endTime
    audio.volume = 0;
    audio.src = this.cfg.src;

    audio.addEventListener("canplay", () => {
      this.mp3Ready = true;
    }, { once: true });

    audio.addEventListener("loadedmetadata", () => {
      if (this._needsInitialSeek && (this.activeSource === "mp3" || this._startingMp3)) {
        this._seekMp3ToStart();
      }
    });

    // Cadangan saat requestAnimationFrame melambat di tab background
    audio.addEventListener("timeupdate", () => {
      if (this.activeSource === "mp3" && !this.isPaused && !this.mp3El.paused) {
        this._updateMp3Segment();
      }
    });

    // Jika lagu mencapai akhir file sebelum rAF sempat menangkap remaining <= 0.08
    audio.addEventListener("ended", () => {
      if (this.activeSource !== "mp3" || this.isPaused) return;
      if (this.cfg.loop) {
        this._seekMp3ToStart();
        if (!this.isMuted && !this._isManualFading) {
          this.mp3El.volume = this.cfg.fadeInSec > 0 ? 0 : this.cfg.volume;
        }
        this.mp3El.play().catch(() => {});
        this._startSegmentController();
      } else {
        this.isPaused = true;
        this._stopSegmentController();
        this.mp3El.volume = 0;
      }
    });

    audio.addEventListener("error", () => {
      this.mp3Failed = true;
      // Jika sudah terlanjur dimulai dan MP3 gagal, jatuh ke synth
      if (this.isStarted && this.activeSource !== "synth" && !this._startingMp3 && this.cfg.mode === "auto") {
        this._stopSegmentController();
        this._startSynth(false);
      }
    });

    this.mp3El = audio;
  }

  _getSafeStart(dur = null) {
    const start = this.cfg.startTime;
    if (dur !== null && Number.isFinite(dur)) {
      return Math.min(start, Math.max(0, dur - 0.1));
    }
    return start;
  }

  _getEffectiveEnd(safeStart, dur = null) {
    let end = this.cfg.endTime;
    if (end !== null && dur !== null && Number.isFinite(dur)) {
      end = Math.min(end, dur);
    }
    if (end === null || !Number.isFinite(end) || end <= safeStart) {
      end = (dur !== null && Number.isFinite(dur)) ? dur : null;
    }
    return end;
  }

  _seekMp3ToStart() {
    if (!this.mp3El || this.mp3El.readyState < 1) {
      this._needsInitialSeek = this.cfg.startTime > 0;
      return;
    }
    const dur = Number.isFinite(this.mp3El.duration) ? this.mp3El.duration : null;
    const safeStart = this._getSafeStart(dur);
    try {
      this.mp3El.currentTime = safeStart;
      this._needsInitialSeek = false;
    } catch (_e) {
      this._needsInitialSeek = this.cfg.startTime > 0;
    }
  }

  _computeSegmentVolume() {
    if (!this.mp3El) return 0;
    const dur = Number.isFinite(this.mp3El.duration) ? this.mp3El.duration : null;
    const safeStart = this._getSafeStart(dur);
    const end = this._getEffectiveEnd(safeStart, dur);
    const fadeIn = this.cfg.fadeInSec;
    const fadeOut = this.cfg.fadeOutSec;
    const targetVol = this.cfg.volume;

    const t = this.mp3El.currentTime;
    const elapsed = Math.max(0, t - safeStart);
    const inFactor = fadeIn > 0 ? Math.min(1, elapsed / fadeIn) : 1;

    let outFactor = 1;
    if (end !== null && end > safeStart && fadeOut > 0) {
      const remaining = end - t;
      outFactor = Math.min(1, Math.max(0, remaining / fadeOut));
    }

    return Math.max(0, Math.min(1, targetVol * Math.min(inFactor, outFactor)));
  }

  _startSegmentController() {
    this._stopSegmentController();
    const tick = () => {
      if (!this.mp3El || this.activeSource !== "mp3" || this.isPaused) {
        this._segmentRafId = null;
        return;
      }
      if (!this.mp3El.paused) {
        this._updateMp3Segment();
      }
      this._segmentRafId = requestAnimationFrame(tick);
    };
    this._segmentRafId = requestAnimationFrame(tick);
  }

  _stopSegmentController() {
    if (this._segmentRafId !== null) {
      cancelAnimationFrame(this._segmentRafId);
      this._segmentRafId = null;
    }
  }

  _updateMp3Segment() {
    if (!this.mp3El || this.activeSource !== "mp3" || this.isPaused) return;

    if (this._needsInitialSeek && this.mp3El.readyState >= 1) {
      this._seekMp3ToStart();
    }

    // Selama masih menunggu metadata siap untuk melompat ke startTime > 0, tahan volume di 0
    if (this._needsInitialSeek) {
      if (!this._isManualFading) this.mp3El.volume = 0;
      return;
    }

    const dur = Number.isFinite(this.mp3El.duration) ? this.mp3El.duration : null;
    const safeStart = this._getSafeStart(dur);
    const end = this._getEffectiveEnd(safeStart, dur);

    if (end !== null && end > safeStart) {
      const remaining = end - this.mp3El.currentTime;
      if (remaining <= 0.08) {
        if (this.cfg.loop) {
          this._seekMp3ToStart();
          if (!this.isMuted && !this._isManualFading) {
            this.mp3El.volume = this.cfg.fadeInSec > 0 ? 0 : this.cfg.volume;
          }
          return;
        } else {
          this.isPaused = true;
          this._stopSegmentController();
          if (this.fadeTimer) {
            clearInterval(this.fadeTimer);
            this.fadeTimer = null;
          }
          this._isManualFading = false;
          this.mp3El.pause();
          this.mp3El.volume = 0;
          return;
        }
      }
    }

    if (!this.isMuted && !this._isManualFading) {
      this.mp3El.volume = this._computeSegmentVolume();
    }
  }

  // Helper opsional untuk sinkronisasi animasi di main.js
  getCurrentTime() {
    return (this.activeSource === "mp3" && this.mp3El) ? this.mp3El.currentTime : 0;
  }

  async start(fromBeginning = true) {
    this.isStarted = true;
    this.isPaused = false;

    const wantMp3 = this.cfg.mode !== "synth" && this.mp3El && !this.mp3Failed;
    if (wantMp3) {
      try {
        if (this.fadeTimer) {
          clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        this._isManualFading = false;
        this.mp3El.loop = false;

        if (fromBeginning || this.mp3El.currentTime < this.cfg.startTime) {
          this._seekMp3ToStart();
        }

        this.mp3El.volume = (this.isMuted || this.cfg.fadeInSec > 0 || this._needsInitialSeek)
          ? 0
          : this.cfg.volume;

        this._startingMp3 = true;
        await this.mp3El.play();
        this._startingMp3 = false;
        this.activeSource = "mp3";

        if (this._needsInitialSeek && this.mp3El.readyState >= 1) {
          this._seekMp3ToStart();
        }
        if (!this.isMuted && !this._needsInitialSeek) {
          this._updateMp3Segment();
        }
        this._startSegmentController();
        return;
      } catch (_err) {
        this._startingMp3 = false;
        this.mp3Failed = true;
        this._stopSegmentController();
        if (this.cfg.mode === "mp3") return;
      }
    }

    this._startSynth(fromBeginning && this.cfg.playWindingSound);
  }

  restart() {
    this.stop();
    this.start(true);
  }

  pause() {
    this.isPaused = true;
    this._stopSegmentController();
    if (this.activeSource === "mp3" && this.mp3El) {
      this._fadeMp3To(0, 260, () => {
        if (this.isPaused) this.mp3El.pause();
      });
    } else if (this.activeSource === "synth" && this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
    }
  }

  resume() {
    if (!this.isStarted) {
      this.start(true);
      return;
    }
    this.isPaused = false;
    if (this.activeSource === "mp3" && this.mp3El) {
      const dur = Number.isFinite(this.mp3El.duration) ? this.mp3El.duration : null;
      const safeStart = this._getSafeStart(dur);
      const end = this._getEffectiveEnd(safeStart, dur);
      let didReset = false;

      if (end !== null && this.mp3El.currentTime >= end - 0.12) {
        this._seekMp3ToStart();
        didReset = true;
      }

      this.mp3El.play().catch(() => {});
      if (didReset) {
        if (this.fadeTimer) {
          clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        this._isManualFading = false;
        this.mp3El.volume = (this.isMuted || this.cfg.fadeInSec > 0) ? 0 : this.cfg.volume;
      } else if (!this.isMuted) {
        this._fadeMp3To(this._computeSegmentVolume(), 450);
      }
      this._startSegmentController();
    } else if (this.activeSource === "synth" && this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      const target = this.isMuted ? 0.0001 : this.cfg.volume * 0.45;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
      this.nextBeatTime = this.ctx.currentTime + 0.08;
      this._ensureScheduler();
    }
  }

  stop() {
    this._stopSegmentController();
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    this._isManualFading = false;
    this._needsInitialSeek = false;
    if (this.mp3El) {
      try {
        this.mp3El.pause();
        const dur = Number.isFinite(this.mp3El.duration) ? this.mp3El.duration : null;
        this.mp3El.currentTime = this._getSafeStart(dur);
        this.mp3El.volume = 0;
      } catch (_e) {}
    }
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.beatIndex = 0;
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.activeSource === "mp3" && this.mp3El) {
      const target = (this.isMuted || this.isPaused) ? 0 : this._computeSegmentVolume();
      this._fadeMp3To(target, 260);
    } else if (this.activeSource === "synth" && this.masterGain && this.ctx) {
      const target = (this.isMuted || this.isPaused) ? 0.0001 : this.cfg.volume * 0.45;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
    return this.isMuted;
  }

  _fadeMp3To(targetVol, durationMs, onDone) {
    if (!this.mp3El) return;
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    const safeTarget = Math.max(0, Math.min(1, targetVol));
    const startVol = this.mp3El.volume;
    const steps = Math.max(1, Math.round(durationMs / 30));
    let step = 0;
    this._isManualFading = true;

    this.fadeTimer = setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      const eased = t * (2 - t);
      this.mp3El.volume = Math.max(0, Math.min(1, startVol + (safeTarget - startVol) * eased));
      if (t >= 1) {
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        this._isManualFading = false;
        if (onDone) onDone();
      }
    }, 30);
  }

  // ── Web Audio API Music Box Waltz Synthesizer ─────────────────────────
  _ensureAudioContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    // Warm convolution reverb seperti ruang kayu kecil
    this.reverbNode = this._createWarmReverb(2.5, 2.2);
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.42;
    const dryGain = this.ctx.createGain();
    dryGain.gain.value = 0.72;

    this.masterGain.connect(dryGain);
    this.masterGain.connect(this.reverbNode);
    this.reverbNode.connect(wetGain);
    dryGain.connect(this.ctx.destination);
    wetGain.connect(this.ctx.destination);
  }

  _createWarmReverb(seconds, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  _startSynth(playWindup) {
    this._ensureAudioContext();
    if (!this.ctx) return;

    this.activeSource = "synth";
    this.beatIndex = 0;
    const now = this.ctx.currentTime;
    const target = this.isMuted ? 0.0001 : this.cfg.volume * 0.45;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(target, now + Math.max(0.4, this.cfg.fadeInSeconds * 0.5));

    let melodyDelay = 0.12;
    if (playWindup) {
      this._playWindingKey(now + 0.02);
      melodyDelay = 1.15;
    }

    this.nextBeatTime = now + melodyDelay;
    this._ensureScheduler();
  }

  _playWindingKey(startTime) {
    // 5 klik mekanis lembut seperti memutar kunci kotak musik kuno
    const offsets = [0, 0.22, 0.42, 0.64, 0.85];
    offsets.forEach((off, idx) => {
      const t = startTime + off;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      const baseFreq = 980 + idx * 70;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.045);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  _ensureScheduler() {
    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this.schedulerTimer = setInterval(() => {
      if (!this.ctx || this.isPaused) return;
      const lookahead = 0.18;
      while (this.nextBeatTime < this.ctx.currentTime + lookahead) {
        this._scheduleWaltzBeat(this.beatIndex, this.nextBeatTime);
        this.nextBeatTime += 60 / this.tempoBpm;
        this.beatIndex = (this.beatIndex + 1) % 48; // 16 birama × 3 ketukan
      }
    }, 45);
  }

  _midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  _playTine(midi, time, vel = 0.5, dur = 2.6) {
    const f = this._midiToFreq(midi);

    // 1. Fundamental + slightly detuned twin tine (kilau khas kotak musik)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = "sine";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(f, time);
    osc2.frequency.setValueAtTime(f * 1.0019, time);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(vel * 0.24, time + 0.005);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    // 2. Overtone metalik manis (3×) yang cepat meredup
    const bell = this.ctx.createOscillator();
    bell.type = "sine";
    bell.frequency.setValueAtTime(f * 3.0, time);
    const gBell = this.ctx.createGain();
    gBell.gain.setValueAtTime(0.0001, time);
    gBell.gain.linearRampToValueAtTime(vel * 0.055, time + 0.003);
    gBell.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.22);

    // 3. Sentuhan sparkle halus (4.01×)
    const spark = this.ctx.createOscillator();
    spark.type = "sine";
    spark.frequency.setValueAtTime(f * 4.01, time);
    const gSpark = this.ctx.createGain();
    gSpark.gain.setValueAtTime(0.0001, time);
    gSpark.gain.linearRampToValueAtTime(vel * 0.025, time + 0.002);
    gSpark.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.12);

    osc1.connect(g1);
    osc2.connect(g1);
    bell.connect(gBell);
    spark.connect(gSpark);

    g1.connect(this.masterGain);
    gBell.connect(this.masterGain);
    gSpark.connect(this.masterGain);

    osc1.start(time);
    osc2.start(time);
    bell.start(time);
    spark.start(time);

    const stopAt = time + dur + 0.05;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    bell.stop(time + dur * 0.28);
    spark.stop(time + dur * 0.16);
  }

  _scheduleWaltzBeat(beatIdx, time) {
    // Progresi Waltz 16 bar lembut dalam tangga nada F Mayor
    // Format: { bass: [ketuk 1, ketuk 2, ketuk 3], mel: { 0?: midi, 1?: midi, 2?: midi } }
    const bar = Math.floor(beatIdx / 3);
    const beat = beatIdx % 3;
    const eighth = (60 / this.tempoBpm) * 0.5;

    const chords = [
      // Bagian A — Lembut & Nostalgia (8 birama)
      { bass: [53, 60, 65], mel: { 0: 77, 2: 76 } },         // Fmaj7
      { bass: [57, 64, 69], mel: { 0: 72, 2: 74 } },         // Am7
      { bass: [50, 57, 62], mel: { 0: 77, 2: 79 } },         // Dm7
      { bass: [58, 65, 70], mel: { 0: 81, 2: 79 } },         // Bbmaj7
      { bass: [55, 62, 67], mel: { 0: 77, 2: 74 } },         // Gm7
      { bass: [48, 55, 64], mel: { 0: 76, 2: 72 } },         // C7
      { bass: [53, 60, 65], mel: { 0: 74, 2: 72 } },         // Fmaj7
      { bass: [48, 55, 60], mel: { 0: 72 } },                // C

      // Bagian B — Berkilau di Oktaf Tinggi (8 birama)
      { bass: [53, 60, 69], mel: { 0: 81, 1: 84, 2: 81 } },  // Fmaj7
      { bass: [57, 64, 72], mel: { 0: 79, 2: 77 } },         // Am7
      { bass: [50, 57, 65], mel: { 0: 79, 1: 81, 2: 84 } },  // Dm7
      { bass: [58, 65, 70], mel: { 0: 86, 2: 84 } },         // Bbmaj7
      { bass: [55, 62, 69], mel: { 0: 81, 2: 77 } },         // Gm7
      { bass: [48, 55, 64], mel: { 0: 79, 1: 77, 2: 76 } },  // C9
      { bass: [53, 60, 65], mel: { 0: 77, 2: 81 } },         // Fmaj7
      { bass: [53, 60, 69], mel: { 0: 84 } }                 // F resolved
    ];

    const c = chords[bar];
    if (!c) return;

    // Akompanimen waltz (1 sedikit lebih dalam, 2 & 3 lebih ringan)
    const bassVel = beat === 0 ? 0.34 : 0.21;
    this._playTine(c.bass[beat], time, bassVel, beat === 0 ? 2.8 : 1.7);

    // Melodi utama di oktaf atas
    const note = c.mel[beat];
    if (note !== undefined) {
      this._playTine(note, time + (Math.random() - 0.5) * 0.008, beat === 0 ? 0.62 : 0.48, 3.0);
      // Sentuhan harmoni bintang pada beberapa ketukan awal bagian B
      if (bar >= 8 && beat === 0 && (bar % 2 === 0)) {
        this._playTine(note - 12, time + eighth * 0.06, 0.22, 2.4);
      }
    }
  }
}

window.MusicBoxAudio = MusicBoxAudio;