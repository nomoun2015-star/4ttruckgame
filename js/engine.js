// Pseudo-3D OutRun / Space Harrier style driving & battle engine for URGENT 4t DELIVERY
window.TruckGame = window.TruckGame || {};

(function (TG) {
  'use strict';

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.width = canvas.width;
      this.height = canvas.height;

      this.mode = 'delivery'; // 'delivery' | 'battle'
      this.difficulty = 'normal'; // 'easy' | 'normal' | 'hard'
      this.stageIndex = 0;
      this.stage = TG.STAGES[0];
      this.road = null;

      this.running = false;
      this.paused = false;
      this.state = 'title'; // 'title' | 'intro' | 'playing' | 'stageClear' | 'gameOver' | 'allClear'

      this.keys = {
        up: false,
        down: false,
        left: false,
        right: false,
        horn: false,
        turbo: false
      };
      this.analogSteer = 0; // -1..1 from touch slide steering
      this.slideGuide = null; // { ratio: -1..1 } visual indicator while sliding

      // Session cumulative stats
      this.totalScore = 0;
      this.totalKOs = 0;
      this.totalEscapes = 0;
      this.totalNearMisses = 0;
      this.totalCollisions = 0;

      this.resetPlayerState();
      this.time = 0;
      this.lastTimestamp = 0;
      this.rafId = null;

      // Floating texts & sparks
      this.popups = [];
      this.sparks = [];
      this.driverMsg = '';
      this.driverMsgTimer = 0;

      // Title screen demo road
      this.loadStage(0, 'delivery', true);
    }

    resize(w, h) {
      const nextW = Math.max(320, Math.round(w));
      const nextH = Math.max(240, Math.round(h));
      if (this.canvas.width !== nextW || this.canvas.height !== nextH) {
        this.canvas.width = nextW;
        this.canvas.height = nextH;
        this.width = nextW;
        this.height = nextH;
      }
    }

    resetPlayerState() {
      this.position = 0; // world Z
      this.playerX = 0;  // normalized -1..1 (road edges at -1 and 1)
      this.steerVel = 0;
      this.analogSteer = 0;
      this.slideGuide = null;
      this.roll = 0;
      this.speedKmh = 0;
      this.cargoHp = TG.CONFIG.CARGO_MAX;
      this.timeLeft = 70;
      this.turboGauge = 100;
      this.turboActive = false;
      this.hornCooldown = 0;
      this.hornEffect = 0;
      this.tackleFlash = 0;
      this.cargoShake = 0;
      this.screenShake = 0;
      this.invulnTimer = 0;
      this.rattleCooldown = 0;
      this.stageScore = 0;
      this.stageKOs = 0;
      this.stageEscapes = 0;
      this.stageNearMisses = 0;
      this.skyOffset = 0;
      this.hillOffset = 0;

      // Police chase state
      this.chaseActive = false;
      this.chaseLead = 45; // 0 = busted, 100 = escaped!
      this.chaseSirenTimer = 0;
      this.chaseGrace = 0; // cooldown after bust/escape
      this.speedWarnTimer = 0;
    }

    loadStage(stageIdx, mode, isDemo, difficultyId) {
      this.stageIndex = stageIdx;
      this.mode = mode || this.mode;
      this.difficulty = difficultyId || this.difficulty || 'normal';
      const diff = TG.DIFFICULTIES[this.difficulty] || TG.DIFFICULTIES.normal;
      this.stage = TG.STAGES[stageIdx];
      this.road = TG.buildStageRoad(this.stage, this.mode, this.difficulty);
      this.resetPlayerState();
      this.timeLeft = this.stage.timeLimit + diff.timeBonus + (this.mode === 'battle' ? 6 : 0);
      this.popups = [];
      this.sparks = [];

      if (!isDemo) {
        this.say(this.mode === 'battle'
          ? `「ライバル運送が邪魔してくるぞ！横から体当たりで吹っ飛ばせ!!」`
          : this.stage.introQuote, 4.5);
      }
    }

    startNewGame(mode, startStageIdx, difficultyId) {
      this.mode = mode || 'delivery';
      this.difficulty = difficultyId || this.difficulty || 'normal';
      this.totalScore = 0;
      this.totalKOs = 0;
      this.totalEscapes = 0;
      this.totalNearMisses = 0;
      this.totalCollisions = 0;
      this.loadStage(startStageIdx || 0, this.mode, false, this.difficulty);
      this.state = 'playing';
      this.paused = false;
      TG.audio.init();
      TG.audio.startBGM(this.stageIndex);
      if (this.callbacks.onStateChange) this.callbacks.onStateChange('playing', this.getSnapshot());
    }

    nextStage() {
      if (this.stageIndex + 1 >= TG.STAGES.length) {
        this.state = 'allClear';
        TG.audio.stopBGM();
        TG.audio.updateEngine(0, false);
        TG.audio.playClearFanfare();
        if (this.callbacks.onStateChange) this.callbacks.onStateChange('allClear', this.getSnapshot());
        return;
      }
      this.loadStage(this.stageIndex + 1, this.mode, false);
      this.state = 'playing';
      this.paused = false;
      TG.audio.startBGM(this.stageIndex);
      if (this.callbacks.onStateChange) this.callbacks.onStateChange('playing', this.getSnapshot());
    }

    retryStage() {
      this.loadStage(this.stageIndex, this.mode, false);
      this.state = 'playing';
      this.paused = false;
      TG.audio.startBGM(this.stageIndex);
      if (this.callbacks.onStateChange) this.callbacks.onStateChange('playing', this.getSnapshot());
    }

    returnToTitle() {
      this.state = 'title';
      TG.audio.stopBGM();
      TG.audio.updateEngine(0, false);
      this.loadStage(0, this.mode, true);
      if (this.callbacks.onStateChange) this.callbacks.onStateChange('title', this.getSnapshot());
    }

    startLoop() {
      if (this.running) return;
      this.running = true;
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
        this.lastTimestamp = now;
        this.time += dt;
        if (!this.paused) {
          this.update(dt);
        }
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      this.running = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
    }

    say(text, duration) {
      this.driverMsg = text;
      this.driverMsgTimer = duration || 3.0;
    }

    addPopup(text, color, screenX, screenY, scale) {
      // Keep all popup notifications cleanly in the upper sky zone so forward road view stays 100% clear
      const safeY = Math.min(this.height * 0.28, screenY !== undefined ? screenY : this.height * 0.24);
      this.popups.push({
        text: text,
        color: color || '#ffeb3b',
        x: screenX !== undefined ? screenX : this.width * 0.5,
        y: safeY,
        vy: -32,
        life: 1.15,
        maxLife: 1.15,
        scale: (scale || 1) * 0.85
      });
    }

    addSparks(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 240;
        this.sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 70,
          life: 0.35 + Math.random() * 0.25,
          color: color || (Math.random() < 0.5 ? '#ffea00' : '#ff6d00')
        });
      }
    }

    triggerHorn() {
      if (this.state !== 'playing' || this.hornCooldown > 0) return;
      this.hornCooldown = 0.85;
      this.hornEffect = 1.0;
      TG.audio.playHorn();

      // Alert nearby pedestrians, bicycles, and cars in front!
      const lookAhead = 3400;
      let scaredCount = 0;
      for (const hz of this.road.hazards) {
        const dz = hz.z - this.position;
        if (dz > 120 && dz < lookAhead) {
          if (hz.kind === 'pedestrian' && !hz.honked) {
            hz.honked = true;
            hz.lateralSpeed = 0;
            scaredCount++;
          } else if (hz.kind === 'bicycle' && !hz.honked) {
            hz.honked = true;
            // Bicycle pulls over to edge!
            hz.targetOffset = hz.offset >= 0 ? 0.96 : -0.96;
            scaredCount++;
          } else if (hz.kind === 'car' && !hz.honked && Math.abs(hz.offset - this.playerX) < 0.55) {
            hz.honked = true;
            hz.targetOffset = hz.offset >= 0 ? Math.min(0.82, hz.offset + 0.45) : Math.max(-0.82, hz.offset - 0.45);
          }
        }
      }
      if (scaredCount > 0) {
        this.stageScore += 80 * scaredCount;
        this.addPopup('クラクション回避! +80', '#ffea00', this.width * 0.5, this.height * 0.38, 0.95);
        this.say('「あぶねっ!! クラクション鳴らしてよかった〜！」', 2.2);
      }
    }

    findSegment(z) {
      const segs = this.road.segments;
      const idx = Math.floor(z / TG.CONFIG.SEGMENT_LENGTH);
      if (idx < 0) return segs[0];
      if (idx >= segs.length) return segs[segs.length - 1];
      return segs[idx];
    }

    damageCargo(amount, reason, isCrash) {
      if (this.invulnTimer > 0 && !isCrash) return;
      const diff = TG.DIFFICULTIES[this.difficulty] || TG.DIFFICULTIES.normal;
      const mult = (this.mode === 'battle' ? 0.65 : this.stage.cargoSensitivity) * diff.damageScale;
      const actual = amount * mult;
      this.cargoHp = Math.max(0, this.cargoHp - actual);
      this.cargoShake = Math.min(1.5, this.cargoShake + (isCrash ? 1.2 : 0.55));
      if (isCrash) {
        this.screenShake = Math.min(18, this.screenShake + 11);
        this.invulnTimer = 0.65;
        this.totalCollisions++;
        TG.audio.playCrash();
      } else if (this.rattleCooldown <= 0) {
        TG.audio.playRattle();
        this.rattleCooldown = 0.45;
      }
      if (reason) {
        this.addPopup(reason, '#ff5252', this.width * 0.5, this.height * 0.45, 1.0);
      }
      if (this.cargoHp <= 0) {
        this.triggerGameOver('cargo');
      }
    }

    triggerGameOver(reason) {
      this.state = 'gameOver';
      this.gameOverReason = reason;
      TG.audio.stopBGM();
      TG.audio.updateEngine(0, false);
      TG.audio.playGameOver();
      if (this.callbacks.onStateChange) {
        this.callbacks.onStateChange('gameOver', this.getSnapshot());
      }
    }

    triggerStageClear() {
      this.state = 'stageClear';
      TG.audio.stopBGM();
      TG.audio.updateEngine(0, false);
      TG.audio.playClearFanfare();

      const diff = TG.DIFFICULTIES[this.difficulty] || TG.DIFFICULTIES.normal;
      const timeBonus = Math.floor(this.timeLeft * 50 * diff.scoreMult);
      const cargoBonus = Math.floor(this.cargoHp * 15 * diff.scoreMult);
      this.lastTimeBonus = timeBonus;
      this.lastCargoBonus = cargoBonus;
      this.stageScore = Math.floor(this.stageScore * diff.scoreMult) + timeBonus + cargoBonus;
      this.totalScore += this.stageScore;
      this.totalKOs += this.stageKOs;
      this.totalEscapes += this.stageEscapes;
      this.totalNearMisses += this.stageNearMisses;

      if (this.callbacks.onStateChange) {
        this.callbacks.onStateChange('stageClear', this.getSnapshot());
      }
    }

    update(dt) {
      // Update popups & sparks
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const p = this.popups[i];
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.popups.splice(i, 1);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 420 * dt;
        sp.life -= dt;
        if (sp.life <= 0) this.sparks.splice(i, 1);
      }

      // Title screen auto-cruise attract mode (Space Harrier / OutRun feel!)
      if (this.state === 'title') {
        this.speedKmh = 68;
        this.position += this.speedKmh * TG.CONFIG.SPEED_SCALE * dt;
        if (this.position >= this.road.trackLength - 2000) {
          this.position = 0;
        }
        const seg = this.findSegment(this.position);
        this.skyOffset += seg.curve * 0.002;
        this.hillOffset += seg.curve * 0.006;
        this.playerX = Math.sin(this.time * 0.6) * 0.25;
        this.roll = Math.cos(this.time * 0.6) * 0.2;
        return;
      }

      if (this.state !== 'playing') return;

      // Timers
      if (this.driverMsgTimer > 0) this.driverMsgTimer -= dt;
      if (this.hornCooldown > 0) this.hornCooldown -= dt;
      if (this.hornEffect > 0) this.hornEffect = Math.max(0, this.hornEffect - dt * 2.8);
      if (this.tackleFlash > 0) this.tackleFlash = Math.max(0, this.tackleFlash - dt * 3.5);
      if (this.cargoShake > 0) this.cargoShake = Math.max(0, this.cargoShake - dt * 2.2);
      if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 32);
      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.rattleCooldown > 0) this.rattleCooldown -= dt;
      if (this.chaseGrace > 0) this.chaseGrace -= dt;
      if (this.speedWarnTimer > 0) this.speedWarnTimer -= dt;

      // Countdown timer
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.triggerGameOver('time');
        return;
      }

      // Turbo handling (Shift key)
      const wantTurbo = this.keys.turbo && this.turboGauge > 8 && this.speedKmh > 20;
      if (wantTurbo && !this.turboActive) {
        TG.audio.playTurbo();
        this.say(this.chaseActive
          ? '「ターボ全開!! パトカーをぶっちぎるぞ!!」'
          : '「うおおお4tターボ発動!!」', 1.8);
      }
      this.turboActive = wantTurbo;
      if (this.turboActive) {
        this.turboGauge = Math.max(0, this.turboGauge - (this.mode === 'battle' ? 24 : 32) * dt);
      } else {
        this.turboGauge = Math.min(100, this.turboGauge + (this.mode === 'battle' ? 14 : 9) * dt);
      }

      // Speed physics (4t truck feels torquey and exhilarating!)
      const baseMax = this.mode === 'battle' ? 105 : 96;
      const maxKmh = this.turboActive ? (this.mode === 'battle' ? 142 : 134) : baseMax;
      const accelRate = this.turboActive ? 78 : (this.stage.isEmptyCargo ? 46 : 38);
      const brakeRate = 78;
      const coastDecel = 18;

      const prevSpeed = this.speedKmh;
      if (this.keys.up || this.turboActive) {
        this.speedKmh = Math.min(maxKmh, this.speedKmh + accelRate * dt);
      } else if (this.keys.down) {
        this.speedKmh = Math.max(0, this.speedKmh - brakeRate * dt);
      } else {
        this.speedKmh = Math.max(0, this.speedKmh - coastDecel * dt);
      }

      // Soft cap decay after turbo ends
      if (!this.turboActive && this.speedKmh > baseMax) {
        this.speedKmh = Math.max(baseMax, this.speedKmh - 42 * dt);
      }

      // Hard sudden braking shakes cargo slightly in delivery mode
      if (this.keys.down && prevSpeed > 68 && !this.stage.isEmptyCargo && this.mode === 'delivery') {
        this.cargoShake = Math.max(this.cargoShake, 0.45);
        this.damageCargo(4.5 * dt, null, false);
      }

      // Steering with slight heavy 4-ton inertia & roll (supports keyboard + smooth analog touch slide!)
      const speedRatio = Math.min(1, this.speedKmh / 65);
      const keySteer = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      const steerInput = keySteer !== 0 ? keySteer : this.analogSteer;
      const steerAccel = this.mode === 'battle' ? 7.8 : (this.stage.isEmptyCargo ? 6.8 : 5.8);
      const steerDrag = 4.9;

      if (Math.abs(steerInput) > 0.04) {
        this.steerVel += steerInput * steerAccel * dt;
      } else {
        this.steerVel -= this.steerVel * Math.min(1, steerDrag * dt);
      }
      const maxSteerVel = this.mode === 'battle' ? 2.15 : 1.85;
      this.steerVel = Math.max(-maxSteerVel, Math.min(maxSteerVel, this.steerVel));

      const playerSeg = this.findSegment(this.position);

      // Centrifugal force on curves (strong on mountain pass!)
      const centrifugal = playerSeg.curve * Math.pow(this.speedKmh / 85, 2) * (this.mode === 'battle' ? 0.34 : 0.46);
      this.playerX += (this.steerVel * (0.28 + 0.72 * speedRatio) - centrifugal) * dt;

      // Body roll follows steering + curve centrifugal force
      const targetRoll = Math.max(-1.2, Math.min(1.2, this.steerVel * 0.65 - centrifugal * 0.35));
      this.roll += (targetRoll - this.roll) * Math.min(1, 8 * dt);

      // Extreme body roll at high speed rattles cargo (especially Stage 3 mountain pass!)
      if (Math.abs(this.roll) > 0.92 && this.speedKmh > 62 && !this.stage.isEmptyCargo && this.mode === 'delivery') {
        this.cargoShake = Math.max(this.cargoShake, 0.7);
        this.damageCargo(7.5 * dt, null, false);
        if (this.driverMsgTimer <= 0) {
          this.say('「うわっ横Gやばい！荷台が傾いてるぅ!!」', 2.0);
        }
      }

      // Off-road shoulder / guardrail friction
      if (Math.abs(this.playerX) > 0.96) {
        if (this.speedKmh > 25) {
          this.speedKmh = Math.max(25, this.speedKmh - 42 * dt);
          this.cargoShake = Math.max(this.cargoShake, 0.55);
          this.damageCargo(9 * dt, null, false);
          this.screenShake = Math.max(this.screenShake, 3);
        }
      }
      // Hard guardrail clamp
      if (this.playerX < -1.24) {
        this.playerX = -1.24;
        this.steerVel = Math.max(0, this.steerVel);
      } else if (this.playerX > 1.24) {
        this.playerX = 1.24;
        this.steerVel = Math.min(0, this.steerVel);
      }

      // Advance truck forward
      const dz = this.speedKmh * TG.CONFIG.SPEED_SCALE * dt;
      this.position += dz;
      this.stageScore += Math.floor(dz * 0.012);

      // Parallax background scroll
      const curveShift = playerSeg.curve * (this.speedKmh / 100) * dt;
      this.skyOffset += curveShift * 0.14;
      this.hillOffset += curveShift * 0.42;

      // Update engine audio
      TG.audio.updateEngine(this.speedKmh, true);

      // Speed limit & Police Chase system!
      this.updatePoliceChase(dt, playerSeg);

      // Update all hazards & collision / battle logic
      this.updateHazards(dt);

      // Check finish line!
      if (this.position >= this.road.trackLength) {
        this.triggerStageClear();
        return;
      }

      // Periodic HUD callback
      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getSnapshot());
      }
    }

    updatePoliceChase(dt, playerSeg) {
      const limit = this.stage.speedLimit;
      const overBy = this.speedKmh - limit;

      // Trigger chase when speeding past a police patrol car (in delivery mode, or high speed in battle mode)
      if (!this.chaseActive && this.chaseGrace <= 0) {
        const triggerThreshold = this.mode === 'battle' ? 35 : 18;
        if (playerSeg.isSpeedZoneCheck && overBy > triggerThreshold) {
          this.chaseActive = true;
          this.chaseLead = 44;
          TG.audio.playSiren();
          this.addPopup('🚔 パトカー追跡開始!! 撒け!!', '#ff5252', this.width * 0.5, this.height * 0.30, 1.15);
          this.say('「うわっパトカーに追われた!! ターボ(Shift)でぶっちぎれ!!」', 3.4);
        }
      }

      if (this.chaseActive) {
        this.chaseSirenTimer -= dt;
        if (this.chaseSirenTimer <= 0) {
          TG.audio.playSiren();
          this.chaseSirenTimer = 1.6;
        }
        // Patrol car chases at ~80 km/h (slightly faster on highway)
        const policeSpeed = this.stage.id === 1 ? 94 : 78;
        const rel = this.speedKmh - policeSpeed;
        // Faster than police => gain distance & escape! Slower => caught!
        this.chaseLead += rel * 0.58 * dt;

        if (this.chaseLead >= 100) {
          // Escaped!! Huge thrill & bonus!
          this.chaseActive = false;
          this.chaseGrace = 8.0;
          this.stageEscapes++;
          this.stageScore += 600;
          this.timeLeft += 4;
          this.turboGauge = Math.min(100, this.turboGauge + 45);
          TG.audio.playEscapeSuccess();
          this.addPopup('💨 パトカー振り切り!! +600pt / +4秒', '#00e676', this.width * 0.5, this.height * 0.34, 1.15);
          this.say('「よっしゃーっ!! パトカー撒いたぞ!! 爽快すぎ!!」', 2.8);
        } else if (this.chaseLead <= 0) {
          // Caught -> brief fine / time penalty (never frustrating instant-death)
          this.chaseActive = false;
          this.chaseGrace = 9.0;
          this.timeLeft = Math.max(1, this.timeLeft - 6);
          this.speedKmh = Math.min(this.speedKmh, limit);
          this.screenShake = 10;
          TG.audio.playAlert();
          this.addPopup('🚨 検挙! タイム -6秒', '#ff1744', this.width * 0.5, this.height * 0.34, 1.2);
          this.say('「げっ捕まった!! すみません急ぎの納品なんですー!! (-6秒)」', 3.2);
        }
      }
    }

    updateHazards(dt) {
      const playerWidth = 0.44;
      const lookWindowFront = 7500;
      const lookWindowBack = 1200;

      // Collect nearby hazards for NPC-to-obstacle avoidance
      const activeHazards = [];
      for (const hz of this.road.hazards) {
        const dz = hz.z - this.position;
        if (dz <= lookWindowFront && dz >= -lookWindowBack) {
          activeHazards.push(hz);
        }
      }

      // Helper: compute avoidance steering & speed limit so NPC vehicles never drive over obstacles
      const computeNpcAvoidance = (hz, isReverse) => {
        const dirSign = isReverse ? -1 : 1;
        const lookAhead = 2500;
        let closestDist = Infinity;
        let blocker = null;

        for (const other of activeHazards) {
          if (other === hz || other.kind === 'bump' || other.ko) continue;
          // Ignore pedestrians still standing off-road
          if (other.kind === 'pedestrian' && Math.abs(other.offset) > 1.0) continue;

          const relZ = (other.z - hz.z) * dirSign;
          if (relZ <= 40 || relZ > lookAhead) continue;

          const minClearX = ((hz.width || 0.4) + (other.width || 0.4)) * 0.68;
          if (Math.abs(hz.offset - other.offset) < minClearX) {
            if (relZ < closestDist) {
              closestDist = relZ;
              blocker = other;
            }
          }
        }

        if (!blocker) return null;

        const minClearX = ((hz.width || 0.4) + (blocker.width || 0.4)) * 0.78;
        // Pick the side with more room on the road
        let targetX;
        if (blocker.offset > 0.15) {
          targetX = Math.max(-0.84, blocker.offset - minClearX);
        } else if (blocker.offset < -0.15) {
          targetX = Math.min(0.84, blocker.offset + minClearX);
        } else {
          // Center obstacle: steer toward whichever side hz is already leaning
          targetX = hz.offset >= blocker.offset
            ? Math.min(0.84, blocker.offset + minClearX)
            : Math.max(-0.84, blocker.offset - minClearX);
        }

        // If still directly overlapping very close, slow down until clear
        const stillBlocked = closestDist < 620 && Math.abs(hz.offset - blocker.offset) < minClearX * 0.72;
        return { targetX, stillBlocked, blocker };
      };

      for (const hz of activeHazards) {
        const dz = hz.z - this.position;

        // 1. Pedestrian sudden dart-out AI
        if (hz.kind === 'pedestrian') {
          if (!hz.triggered && dz < 3300 && dz > 200) {
            hz.triggered = true;
            TG.audio.playAlert();
            if (this.driverMsgTimer <= 0.4) {
              this.say('「うわっ歩行者が飛び出してきた!! Spaceでクラクション!!」', 2.2);
            }
          }
          if (hz.triggered && !hz.honked && !hz.hit) {
            hz.offset += hz.dir * hz.lateralSpeed * dt;
            if (hz.offset > 1.25 || hz.offset < -1.25) hz.dir *= -1;
          }
        }

        // 2. Wobbly bicycle AI (avoids parked cars & construction)
        if (hz.kind === 'bicycle') {
          const avoid = computeNpcAvoidance(hz, false);
          if (avoid) {
            hz.offset += (avoid.targetX - hz.offset) * Math.min(1, 5.5 * dt);
            hz.z += (avoid.stillBlocked ? hz.speed * 0.25 : hz.speed) * dt;
          } else {
            hz.z += hz.speed * dt;
            if (!hz.honked) {
              const wobble = Math.sin(this.time * 3.4 + hz.phase) * 0.32;
              hz.offset = Math.max(-0.95, Math.min(0.95, hz.baseOffset + wobble));
              if (dz < 2800 && !hz.warned) {
                hz.warned = true;
              }
            } else if (hz.targetOffset !== undefined) {
              hz.offset += (hz.targetOffset - hz.offset) * Math.min(1, 5 * dt);
            }
          }
        }

        // 3. Same-direction traffic (changes lane cleanly around obstacles & slower vehicles)
        if (hz.kind === 'car') {
          const avoid = computeNpcAvoidance(hz, false);
          if (avoid) {
            hz.offset += (avoid.targetX - hz.offset) * Math.min(1, 5.2 * dt);
            const moveSpeed = avoid.stillBlocked
              ? Math.min(hz.speed, Math.max(0, (avoid.blocker.speed || 0) * 0.9))
              : hz.speed;
            hz.z += moveSpeed * dt;
          } else {
            hz.z += hz.speed * dt;
            if (hz.targetOffset !== undefined) {
              hz.offset += (hz.targetOffset - hz.offset) * Math.min(1, 3.0 * dt);
            }
          }
        }

        // 4. Oncoming car (steers cleanly around roadwork, parked vans, and other cars)
        if (hz.kind === 'oncoming') {
          const avoid = computeNpcAvoidance(hz, true);
          if (avoid) {
            hz.offset += (avoid.targetX - hz.offset) * Math.min(1, 5.8 * dt);
            hz.z += (avoid.stillBlocked ? hz.speed * 0.35 : hz.speed) * dt;
          } else {
            hz.z += hz.speed * dt;
          }
        }

        // 5. Rival 4t Battle Truck AI (also dodges road obstacles while battling player!)
        if (hz.kind === 'rival') {
          if (hz.hitFlash > 0) hz.hitFlash = Math.max(0, hz.hitFlash - dt * 4);
          if (hz.ramCooldown > 0) hz.ramCooldown -= dt;

          if (hz.ko) {
            // Spinning off the road dramatically!
            hz.z += hz.speed * 0.3 * dt;
            hz.offset += hz.koDir * 2.8 * dt;
            hz.koSpin += hz.koDir * 9.5 * dt;
            continue;
          }

          const avoid = computeNpcAvoidance(hz, false);

          // Rubber-banding so rivals stay excitingly close for side-to-side battles!
          let desiredSpeed = (dz < 900 && dz > -150)
            ? Math.max(52, Math.min(96, this.speedKmh * 0.94)) * TG.CONFIG.SPEED_SCALE
            : hz.speed;
          if (avoid && avoid.stillBlocked) {
            desiredSpeed = Math.min(desiredSpeed, Math.max(0, (avoid.blocker.speed || 0)));
          }
          hz.z += desiredSpeed * dt;

          if (avoid) {
            hz.targetOffset = avoid.targetX;
          } else {
            // Rival weaves / tries to block or nudge player
            hz.aiTimer -= dt;
            if (hz.aiTimer <= 0) {
              hz.aiTimer = 0.8 + Math.random() * 1.0;
              const nudge = (Math.random() < 0.55)
                ? Math.max(-0.78, Math.min(0.78, this.playerX + (Math.random() < 0.5 ? -0.35 : 0.35)))
                : (Math.random() * 1.4 - 0.7);
              hz.targetOffset = nudge;
            }
          }

          // Apply knockback velocity + steering
          hz.offset += hz.latVel * dt;
          hz.latVel *= Math.pow(0.06, dt);
          hz.offset += (hz.targetOffset - hz.offset) * Math.min(1, (avoid ? 5.2 : 2.2) * dt);

          // Check if rival got knocked into the guardrail -> INSTANT RING-OUT K.O.!!
          if (Math.abs(hz.offset) > 1.08 && Math.abs(hz.latVel) > 0.6) {
            this.koRival(hz, hz.offset > 0 ? 1 : -1, 'ガードレール撃破 K.O.!!');
            continue;
          }
          hz.offset = Math.max(-0.96, Math.min(0.96, hz.offset));
        }

        // Collision / Interaction check when passing player Z zone
        const newDz = hz.z - this.position;
        const zHitRange = hz.kind === 'rival' ? 280 : 190;

        if (!hz.hit && Math.abs(newDz) < zHitRange) {
          const overlapX = Math.abs(this.playerX - hz.offset);
          const diff = TG.DIFFICULTIES[this.difficulty] || TG.DIFFICULTIES.normal;
          const hitFactor = hz.kind === 'rival' ? 0.54 : diff.hitboxScale;
          const combinedW = (playerWidth + (hz.width || 0.35)) * hitFactor;

          if (overlapX < combinedW) {
            // Special: RIVAL BATTLE TACKLE!
            if (hz.kind === 'rival') {
              if (hz.ramCooldown <= 0) {
                const sideDir = (hz.offset >= this.playerX) ? 1 : -1;
                const playerRamming = (Math.abs(this.steerVel) > 0.35 && Math.sign(this.steerVel) === sideDir)
                  || this.turboActive
                  || overlapX > combinedW * 0.42;

                if (playerRamming) {
                  // Awesome Side Tackle! Knock rival sideways and deal big damage!
                  const power = this.turboActive ? 65 : 42;
                  hz.hp -= power;
                  hz.hitFlash = 1.0;
                  hz.ramCooldown = 0.32;
                  hz.latVel = sideDir * (this.turboActive ? 4.4 : 3.2);
                  this.tackleFlash = 1.0;
                  this.screenShake = Math.max(this.screenShake, 9);
                  this.addSparks(this.width * 0.5 + sideDir * 70, this.height * 0.72, 18);
                  this.stageScore += 200;

                  if (hz.hp <= 0) {
                    this.koRival(hz, sideDir, '💥 RIVAL K.O.!!');
                  } else {
                    TG.audio.playRivalHit();
                    this.addPopup('💥 体当たり! +200', '#ffab00', this.width * 0.5 + sideDir * 50, this.height * 0.46, 1.05);
                    this.say('「オラァッ!! もう一発ぶつけて路肩に吹っ飛ばせ!!」', 2.0);
                  }
                } else {
                  // Rear-ended rival squarely
                  hz.ramCooldown = 0.5;
                  this.speedKmh = Math.max(25, this.speedKmh * 0.68);
                  this.damageCargo(10, '追突! 横から体当たりしろ!', true);
                  this.addSparks(this.width * 0.5, this.height * 0.74, 12);
                }
              }
              continue;
            }

            // Road bump: only damages if going fast!
            if (hz.kind === 'bump') {
              hz.hit = true;
              if (this.speedKmh > 52) {
                this.cargoShake = 1.0;
                this.damageCargo(8, 'ガタンッ!! 段差で荷揺れ!', false);
                this.screenShake = Math.max(this.screenShake, 6);
              }
              continue;
            }

            // Standard obstacle hit
            hz.hit = true;
            this.addSparks(this.width * 0.5, this.height * 0.75, 16, '#ff5252');

            if (hz.kind === 'pedestrian') {
              this.speedKmh = Math.max(10, this.speedKmh * 0.35);
              this.damageCargo(22, '急ブレーキ接触!! 歩行者危険!', true);
              this.say('「うわぁぁゴメンなさい!! 急ハンドル＆急ブレーキで荷物が!!」', 3.0);
            } else if (hz.kind === 'bicycle') {
              this.speedKmh = Math.max(15, this.speedKmh * 0.5);
              this.damageCargo(18, '自転車と接触!!', true);
              this.say('「ひぃっ自転車スレスレ当たった!!」', 2.5);
            } else if (hz.kind === 'oncoming') {
              this.speedKmh = Math.max(15, this.speedKmh * 0.4);
              this.damageCargo(24, '対向車と正面衝突!!', true);
              this.say('「対向車ぁぁ!! 車幅デカすぎて避けきれなかった!!」', 2.8);
            } else if (hz.kind === 'construction') {
              this.speedKmh = Math.max(18, this.speedKmh * 0.52);
              this.damageCargo(16, '工事現場に突っ込んだ!!', true);
              this.say('「パイロン吹っ飛ばした!! 監督さんごめんなさい!!」', 2.5);
            } else {
              // Parked or moving car
              this.speedKmh = Math.max(20, this.speedKmh * 0.55);
              this.damageCargo(15, '接触!! 荷崩れダメージ!', true);
              this.say('「ドンッ!! 4tの車幅感覚むずかしすぎる!!」', 2.4);
            }
          } else if (!hz.nearMissed && hz.kind !== 'bump' && overlapX < combinedW + 0.24 && this.speedKmh > 40) {
            // Thrilling Near Miss Bonus!
            hz.nearMissed = true;
            this.stageNearMisses++;
            this.stageScore += 150;
            this.turboGauge = Math.min(100, this.turboGauge + 18);
            this.addPopup('⚡ ギリギリ回避! +150', '#40c4ff', this.width * 0.5, this.height * 0.42, 0.95);
          }
        }
      }
    }

    koRival(hz, dir, title) {
      hz.ko = true;
      hz.koDir = dir || 1;
      hz.hp = 0;
      this.stageKOs++;
      this.stageScore += 800;
      this.timeLeft += 5;
      this.turboGauge = 100;
      this.screenShake = 15;
      TG.audio.playRivalKO();
      this.addSparks(this.width * 0.5 + dir * 90, this.height * 0.65, 34);
      this.addPopup(`${title} +800pt / +5秒`, '#ffea00', this.width * 0.5, this.height * 0.32, 1.3);
      this.say('「よっしゃーっ!! ライバル4tトラック脱落させたぞ!! ターボ全回復!!」', 3.0);
    }

    // ---- RENDERING (Space Harrier / OutRun Pseudo-3D) ----

    project(p, cameraX, cameraY, cameraZ, cameraDepth, width, height, roadWidth) {
      p.camera.x = (p.world.x || 0) - cameraX;
      p.camera.y = (p.world.y || 0) - cameraY;
      p.camera.z = (p.world.z || 0) - cameraZ;
      if (p.camera.z <= 1) p.camera.z = 1;
      p.screen.scale = cameraDepth / p.camera.z;
      p.screen.x = Math.round((width / 2) + (p.screen.scale * p.camera.x * width / 2));
      p.screen.y = Math.round((height / 2) - (p.screen.scale * p.camera.y * height / 2));
      p.screen.w = Math.round((p.screen.scale * roadWidth * width / 2));
    }

    drawPolygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.lineTo(x4, y4);
      ctx.closePath();
      ctx.fill();
    }

    drawBackground(ctx, w, h, horizonY) {
      const st = this.stage;

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
      skyGrad.addColorStop(0, st.skyTop);
      skyGrad.addColorStop(1, st.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 30);

      // Sun
      const sunX = ((w * 0.72 - this.skyOffset * 180) % (w + 200) + (w + 200)) % (w + 200) - 100;
      const sunY = horizonY * (st.sunY * 2.0);
      const sunR = st.sceneryType === 'sunset' ? 54 : 34;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.8);
      sunGlow.addColorStop(0, st.sunColor);
      sunGlow.addColorStop(0.45, st.sceneryType === 'sunset' ? 'rgba(255,140,60,0.45)' : 'rgba(255,255,210,0.35)');
      sunGlow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = st.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Retro synthwave sun scanline bands on sunset stage!
      if (st.sceneryType === 'sunset') {
        ctx.fillStyle = st.skyBottom;
        for (let sy = sunY + 6; sy < sunY + sunR; sy += 9) {
          ctx.fillRect(sunX - sunR, sy, sunR * 2, 3);
        }
      }

      // Clouds
      ctx.fillStyle = st.sceneryType === 'sunset' ? 'rgba(255, 190, 140, 0.35)' : 'rgba(255, 255, 255, 0.65)';
      for (let i = 0; i < 6; i++) {
        const cx = (((i * 220 + 60) - this.skyOffset * 110 + this.time * 4) % (w + 260) + (w + 260)) % (w + 260) - 130;
        const cy = 35 + (i % 3) * 34;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 62, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 32, cy - 8, 42, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Far mountains parallax
      ctx.fillStyle = st.hillFarColor;
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 10);
      const farShift = this.hillOffset * 140;
      for (let x = 0; x <= w + 40; x += 40) {
        const mx = (x + farShift) * 0.008;
        const mh = Math.sin(mx) * 32 + Math.cos(mx * 2.3) * 18 + (st.sceneryType === 'mountain' ? 62 : 34);
        ctx.lineTo(x, horizonY - mh);
      }
      ctx.lineTo(w, horizonY + 10);
      ctx.closePath();
      ctx.fill();

      // Near hills / skyline parallax
      ctx.fillStyle = st.hillNearColor;
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 10);
      const nearShift = this.hillOffset * 260;
      if (st.sceneryType === 'town' || st.sceneryType === 'sunset') {
        // City silhouette
        const step = 36;
        const offsetMod = ((nearShift % step) + step) % step;
        for (let x = -step; x <= w + step; x += step) {
          const idx = Math.floor((x + nearShift) / step);
          const bh = 18 + Math.abs(Math.sin(idx * 12.9898) * 44);
          ctx.rect(x - offsetMod, horizonY - bh, step - 3, bh + 12);
        }
        ctx.fill();
      } else {
        for (let x = 0; x <= w + 30; x += 30) {
          const mx = (x + nearShift) * 0.013;
          const mh = Math.sin(mx) * 20 + Math.cos(mx * 1.9) * 12 + (st.sceneryType === 'mountain' ? 38 : 16);
          ctx.lineTo(x, horizonY - mh);
        }
        ctx.lineTo(w, horizonY + 10);
        ctx.closePath();
        ctx.fill();
      }

      // Ground base fill below horizon
      ctx.fillStyle = st.grassDark;
      ctx.fillRect(0, horizonY, w, h - horizonY);
    }

    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const st = this.stage;
      const segs = this.road.segments;
      const segLen = TG.CONFIG.SEGMENT_LENGTH;
      const roadW = st.roadWidth;
      const camH = TG.CONFIG.CAMERA_HEIGHT;
      const camD = TG.CONFIG.CAMERA_DEPTH;
      const drawDist = TG.CONFIG.DRAW_DISTANCE;

      ctx.save();
      // Camera screen shake
      if (this.screenShake > 0.3) {
        const sx = (Math.random() - 0.5) * this.screenShake;
        const sy = (Math.random() - 0.5) * this.screenShake * 0.7;
        ctx.translate(sx, sy);
      }

      const baseSegment = this.findSegment(this.position);
      const baseIndex = baseSegment.index;
      const basePercent = (this.position % segLen) / segLen;
      const playerY = baseSegment.p1.world.y + (baseSegment.p2.world.y - baseSegment.p1.world.y) * basePercent;

      // Dynamic horizon height moves with hill slope
      const slope = (baseSegment.p2.world.y - baseSegment.p1.world.y) / segLen;
      const horizonY = Math.round(h * 0.5 - slope * 65);
      this.drawBackground(ctx, w, h, horizonY);

      let maxy = h;
      let x = 0;
      let dx = -(baseSegment.curve * basePercent);

      // Keep track of projected segments for reverse sprite pass
      const visibleSegs = [];

      for (let n = 0; n < drawDist; n++) {
        const idx = baseIndex + n;
        if (idx >= segs.length) break;
        const seg = segs[idx];

        this.project(seg.p1, (this.playerX * roadW) - x, playerY + camH, this.position, camD, w, h, roadW);
        this.project(seg.p2, (this.playerX * roadW) - x - dx, playerY + camH, this.position, camD, w, h, roadW);

        x += dx;
        dx += seg.curve;

        seg.clip = maxy;

        if (seg.p1.camera.z <= camD || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) {
          continue;
        }

        const x1 = seg.p1.screen.x, y1 = seg.p1.screen.y, w1 = seg.p1.screen.w;
        const x2 = seg.p2.screen.x, y2 = seg.p2.screen.y, w2 = seg.p2.screen.w;

        // Grass / Sea band across full screen
        ctx.fillStyle = seg.color.grass;
        ctx.fillRect(0, y2, w, y1 - y2 + 1);

        // Rumble strips (guardrail shoulders)
        const r1 = w1 * 0.14;
        const r2 = w2 * 0.14;
        this.drawPolygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, seg.color.rumble);
        this.drawPolygon(ctx, x1 + w1, y1, x1 + w1 + r1, y1, x2 + w2 + r2, y2, x2 + w2, y2, seg.color.rumble);

        // Main asphalt road
        this.drawPolygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, seg.color.road);

        // White shoulder border lines
        const e1 = Math.max(1, w1 * 0.025);
        const e2 = Math.max(1, w2 * 0.025);
        this.drawPolygon(ctx, x1 - w1, y1, x1 - w1 + e1, y1, x2 - w2 + e2, y2, x2 - w2, y2, '#ffffff');
        this.drawPolygon(ctx, x1 + w1 - e1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 - e2, y2, '#ffffff');

        // Lane markings
        const lanes = st.lanes;
        if (st.centerDoubleYellow && lanes === 2) {
          const l1 = Math.max(1, w1 * 0.026);
          const l2 = Math.max(1, w2 * 0.026);
          this.drawPolygon(ctx, x1 - l1, y1, x1 + l1, y1, x2 + l2, y2, x2 - l2, y2, '#f5c518');
        } else if (seg.color.lane) {
          const l1 = Math.max(1, w1 * 0.022);
          const l2 = Math.max(1, w2 * 0.022);
          for (let lane = 1; lane < lanes; lane++) {
            const lx1 = x1 - w1 + (w1 * 2 / lanes) * lane;
            const lx2 = x2 - w2 + (w2 * 2 / lanes) * lane;
            this.drawPolygon(ctx, lx1 - l1, y1, lx1 + l1, y1, lx2 + l2, y2, lx2 - l2, y2, seg.color.lane);
          }
        }

        // Crosswalk stripes near pedestrian dart-out zones!
        if (seg.isCrosswalk) {
          const stripes = 6;
          for (let cs = 0; cs < stripes; cs++) {
            const fA = -0.88 + (cs * 2) * (1.76 / (stripes * 2));
            const fB = fA + (1.76 / (stripes * 2)) * 0.65;
            this.drawPolygon(
              ctx,
              x1 + w1 * fA, y1, x1 + w1 * fB, y1,
              x2 + w2 * fB, y2, x2 + w2 * fA, y2,
              'rgba(255, 255, 255, 0.85)'
            );
          }
        }

        // Goal finish checkerboard stripe on road
        if (seg.isGoalGate) {
          const boxes = 8;
          for (let b = 0; b < boxes; b++) {
            const fA = -1 + (b * 2) / boxes;
            const fB = -1 + ((b + 1) * 2) / boxes;
            this.drawPolygon(
              ctx,
              x1 + w1 * fA, y1, x1 + w1 * fB, y1,
              x2 + w2 * fB, y2, x2 + w2 * fA, y2,
              b % 2 === 0 ? '#ffffff' : '#111111'
            );
          }
        }

        // Distance atmospheric fog blend
        if (n > drawDist * 0.58) {
          const fogAlpha = Math.min(0.75, ((n - drawDist * 0.58) / (drawDist * 0.42)) * 0.75);
          ctx.fillStyle = st.fogColor;
          ctx.globalAlpha = fogAlpha;
          ctx.fillRect(0, y2, w, y1 - y2 + 1);
          ctx.globalAlpha = 1;
        }

        maxy = y2;
        visibleSegs.push(seg);
      }

      // Attach active hazards to their current visible segment for proper back-to-front depth sorting
      const segHazardMap = new Map();
      for (const hz of this.road.hazards) {
        const sIdx = Math.floor(hz.z / segLen);
        if (sIdx >= baseIndex && sIdx < baseIndex + drawDist) {
          if (!segHazardMap.has(sIdx)) segHazardMap.set(sIdx, []);
          segHazardMap.get(sIdx).push(hz);
        }
      }

      // Back-to-front Painter's Algorithm sprite rendering
      for (let i = visibleSegs.length - 1; i >= 0; i--) {
        const seg = visibleSegs[i];
        const scale = seg.p1.screen.scale;
        const segX = seg.p1.screen.x;
        const segY = seg.p1.screen.y;
        const segW = seg.p1.screen.w;

        // Roadside scenery sprites
        for (const sp of seg.sprites) {
          const sx = segX + sp.offset * segW;
          TG.Sprites.drawScenery(ctx, sp, sx, segY, scale * (w / 2), roadW, seg.clip, this.time);
        }

        // Dynamic road hazards (sorted back-to-front within segment)
        const hzs = segHazardMap.get(seg.index);
        if (hzs) {
          if (hzs.length > 1) hzs.sort((a, b) => b.z - a.z);
          for (const hz of hzs) {
            const frac = (hz.z % segLen) / segLen;
            const hx = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * frac + hz.offset * (seg.p1.screen.w + (seg.p2.screen.w - seg.p1.screen.w) * frac);
            const hy = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * frac;
            const hs = (seg.p1.screen.scale + (seg.p2.screen.scale - seg.p1.screen.scale) * frac) * (w / 2);
            TG.Sprites.drawHazard(ctx, hz, hx, hy, hs, roadW, seg.clip, this.time);
          }
        }
      }

      // Subtle outer-edge speed lines ONLY during Turbo (no center flicker!)
      if (this.turboActive) {
        ctx.save();
        ctx.strokeStyle = 'rgba(140, 235, 255, 0.22)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 10; k++) {
          const ang = (k / 10) * Math.PI * 2;
          const r1 = w * 0.48;
          const r2 = w * 0.68;
          ctx.beginPath();
          ctx.moveTo(w * 0.5 + Math.cos(ang) * r1, h * 0.48 + Math.sin(ang) * r1 * 0.65);
          ctx.lineTo(w * 0.5 + Math.cos(ang) * r2, h * 0.48 + Math.sin(ang) * r2 * 0.65);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw Player's 4-ton Truck! (scales nicely on both landscape PC & portrait mobile)
      const truckWidth = Math.round(Math.min(w * 0.28, h * 0.42));
      TG.Sprites.drawPlayerTruck(ctx, w * 0.5, h - 14, truckWidth, {
        roll: this.roll,
        speedKmh: this.speedKmh,
        braking: this.keys.down,
        cargoHp: this.cargoHp,
        cargoShake: this.cargoShake,
        hornEffect: this.hornEffect,
        turboActive: this.turboActive,
        tackleFlash: this.tackleFlash,
        isEmptyCargo: st.isEmptyCargo
      }, this.time);

      // Gentle steady top-edge indicator glow when police chasing (no harsh strobing!)
      if (this.chaseActive && this.state === 'playing') {
        const grad = ctx.createLinearGradient(0, 0, 0, 56);
        grad.addColorStop(0, 'rgba(220, 38, 38, 0.22)');
        grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, 56);
      }

      // Subtle on-canvas steering bar when user is sliding finger on screen
      if (this.slideGuide && this.state === 'playing') {
        const barW = Math.min(200, w * 0.42);
        const barX = w * 0.5 - barW * 0.5;
        const barY = h - 10;
        const knobX = w * 0.5 + this.slideGuide.ratio * (barW * 0.5);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(barX, barY);
        ctx.lineTo(barX + barW, barY);
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(knobX, barY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Render Sparks
      for (const sp of this.sparks) {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life * 2.2);
        ctx.fillRect(sp.x - 3, sp.y - 3, 6, 6);
      }
      ctx.globalAlpha = 1;

      // Render Arcade Floating Popups
      for (const p of this.popups) {
        const alpha = Math.min(1, p.life / 0.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${Math.floor(24 * p.scale)}px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      ctx.restore();
    }

    getSnapshot() {
      const progress = Math.min(1, Math.max(0, this.position / (this.road ? this.road.trackLength : 1)));
      return {
        state: this.state,
        mode: this.mode,
        difficulty: this.difficulty,
        stageIndex: this.stageIndex,
        stage: this.stage,
        speedKmh: Math.round(this.speedKmh),
        speedLimit: this.stage.speedLimit,
        cargoHp: Math.round(this.cargoHp),
        timeLeft: Math.max(0, this.timeLeft),
        turboGauge: Math.round(this.turboGauge),
        turboActive: this.turboActive,
        hornReady: this.hornCooldown <= 0,
        progress: progress,
        distanceRemainM: Math.max(0, Math.round((1 - progress) * 2000)),
        chaseActive: this.chaseActive,
        chaseLead: Math.round(this.chaseLead),
        driverMsg: this.driverMsgTimer > 0 ? this.driverMsg : '',
        stageScore: this.stageScore,
        totalScore: this.totalScore,
        stageKOs: this.stageKOs,
        totalKOs: this.totalKOs,
        stageEscapes: this.stageEscapes,
        totalEscapes: this.totalEscapes,
        stageNearMisses: this.stageNearMisses,
        totalNearMisses: this.totalNearMisses,
        totalCollisions: this.totalCollisions,
        lastTimeBonus: this.lastTimeBonus || 0,
        lastCargoBonus: this.lastCargoBonus || 0,
        gameOverReason: this.gameOverReason || ''
      };
    }
  }

  TG.GameEngine = GameEngine;
})(window.TruckGame);
