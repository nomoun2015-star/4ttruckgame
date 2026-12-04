// Web Audio API synthesizer for 80s arcade BGM and truck sound effects
window.TruckGame = window.TruckGame || {};

(function (TG) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.engineOsc = null;
      this.engineSub = null;
      this.engineGain = null;
      this.engineFilter = null;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmStage = 0;
      this.sirenPlaying = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Continuous 4t diesel engine hum
      this.engineOsc = this.ctx.createOscillator();
      this.engineSub = this.ctx.createOscillator();
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineGain = this.ctx.createGain();

      this.engineOsc.type = 'sawtooth';
      this.engineSub.type = 'triangle';
      this.engineOsc.frequency.value = 52;
      this.engineSub.frequency.value = 26;

      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 180;
      this.engineGain.gain.value = 0.0;

      this.engineOsc.connect(this.engineFilter);
      this.engineSub.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);

      this.engineOsc.start();
      this.engineSub.start();
    }

    setMuted(flag) {
      this.muted = flag;
      if (this.engineGain && this.ctx) {
        if (flag) {
          this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
        }
      }
    }

    updateEngine(speedKmh, active) {
      if (!this.ctx || !this.engineGain) return;
      const now = this.ctx.currentTime;
      if (this.muted || !active) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
        return;
      }
      const ratio = Math.min(1, Math.max(0, speedKmh / 100));
      const baseFreq = 46 + ratio * 74;
      this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(140 + ratio * 260, now, 0.05);
      this.engineGain.gain.setTargetAtTime(0.035 + ratio * 0.03, now, 0.06);
    }

    playTone(freq, duration, type, volume, endFreq) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(volume || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNoise(duration, volume, filterFreq) {
      if (!this.ctx || this.muted) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq || 600;

      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(volume || 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    }

    playHorn() {
      // Classic Japanese 4t truck dual-tone air horn!
      if (!this.ctx || this.muted) return;
      this.playTone(349, 0.28, 'sawtooth', 0.075);
      this.playTone(440, 0.28, 'sawtooth', 0.075);
    }

    playCrash() {
      this.playNoise(0.32, 0.24, 320);
      this.playTone(130, 0.28, 'sawtooth', 0.14, 38);
    }

    playRattle() {
      // Cargo rattling in the truck bed
      this.playNoise(0.11, 0.09, 950);
      this.playTone(190, 0.09, 'triangle', 0.06, 110);
    }

    playAlert() {
      this.playTone(980, 0.08, 'square', 0.065);
      setTimeout(() => this.playTone(1320, 0.1, 'square', 0.065), 85);
    }

    playSpeedWarn() {
      this.playTone(820, 0.09, 'square', 0.055);
    }

    playSiren() {
      if (!this.ctx || this.muted || this.sirenPlaying) return;
      this.sirenPlaying = true;
      this.playTone(660, 0.26, 'sawtooth', 0.07, 940);
      setTimeout(() => {
        this.playTone(940, 0.28, 'sawtooth', 0.07, 620);
      }, 260);
      setTimeout(() => {
        this.sirenPlaying = false;
      }, 650);
    }

    playTurbo() {
      if (!this.ctx || this.muted) return;
      this.playNoise(0.24, 0.14, 1400);
      this.playTone(180, 0.28, 'sawtooth', 0.08, 640);
    }

    playRivalHit() {
      if (!this.ctx || this.muted) return;
      this.playNoise(0.18, 0.2, 520);
      this.playTone(220, 0.16, 'square', 0.11, 90);
    }

    playRivalKO() {
      if (!this.ctx || this.muted) return;
      this.playNoise(0.4, 0.26, 260);
      this.playTone(300, 0.14, 'square', 0.11, 680);
      setTimeout(() => this.playTone(680, 0.22, 'square', 0.11, 960), 110);
    }

    playEscapeSuccess() {
      if (!this.ctx || this.muted) return;
      this.playTone(587, 0.11, 'square', 0.08);
      setTimeout(() => this.playTone(880, 0.2, 'square', 0.09), 100);
    }

    playClearFanfare() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.22, 'square', 0.08), idx * 110);
      });
    }

    playGameOver() {
      const notes = [392, 349, 311, 261];
      notes.forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.26, 'sawtooth', 0.08, f * 0.9), idx * 150);
      });
    }

    startBGM(stageId) {
      this.stopBGM();
      this.bgmStage = stageId || 0;
      this.bgmStep = 0;

      // Retro Sega OutRun / Space Harrier inspired synth bass & lead patterns
      const patterns = [
        // Stage 1: Town upbeat
        {
          tempo: 145,
          bass: [130, 130, 164, 196, 146, 146, 174, 196],
          lead: [523, 0, 659, 587, 523, 659, 784, 0, 698, 659, 587, 523, 587, 0, 493, 0]
        },
        // Stage 2: Highway fast synthwave
        {
          tempo: 120,
          bass: [110, 110, 220, 110, 130, 130, 146, 164],
          lead: [440, 523, 659, 0, 784, 659, 587, 523, 440, 0, 587, 659, 784, 880, 784, 659]
        },
        // Stage 3: Mountain pass intense
        {
          tempo: 132,
          bass: [98, 98, 116, 130, 146, 130, 116, 110],
          lead: [392, 466, 587, 0, 523, 466, 440, 392, 587, 698, 659, 587, 523, 466, 440, 0]
        },
        // Stage 4: Sunset return dash
        {
          tempo: 125,
          bass: [146, 146, 174, 220, 130, 130, 164, 196],
          lead: [587, 698, 880, 0, 784, 698, 659, 587, 523, 659, 784, 880, 987, 880, 784, 0]
        }
      ];

      const pat = patterns[this.bgmStage % patterns.length];
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.muted) return;
        const step = this.bgmStep++;
        const bNote = pat.bass[step % pat.bass.length];
        const lNote = pat.lead[step % pat.lead.length];
        if (bNote) this.playTone(bNote, 0.11, 'triangle', 0.042);
        if (lNote) this.playTone(lNote, 0.095, 'square', 0.028);
      }, pat.tempo);
    }

    startOpTheme() {
      this.stopBGM();
      this.bgmStep = 0;
      // Upbeat 90s Japanese anime / arcade opening synth theme
      const bass = [130, 130, 146, 164, 174, 174, 196, 146, 130, 130, 164, 196, 220, 196, 174, 196];
      const lead = [
        523, 0, 587, 659, 784, 0, 659, 587,
        698, 0, 659, 587, 523, 0, 392, 0,
        523, 659, 784, 880, 1046, 0, 880, 784,
        698, 784, 880, 784, 784, 0, 0, 0
      ];
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.muted) return;
        const step = this.bgmStep++;
        const b = bass[step % bass.length];
        const l = lead[step % lead.length];
        if (b) this.playTone(b, 0.14, 'triangle', 0.045);
        if (l) this.playTone(l, 0.13, 'square', 0.032);
      }, 155);
    }

    stopBGM() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  TG.audio = new SoundEngine();
})(window.TruckGame);
