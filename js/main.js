// UI binding, keyboard/touch input, and game lifecycle controller
(function (TG) {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const hud = document.getElementById('hud');

  const overlayTitle = document.getElementById('overlayTitle');
  const overlayClear = document.getElementById('overlayClear');
  const overlayGameOver = document.getElementById('overlayGameOver');
  const overlayAllClear = document.getElementById('overlayAllClear');
  const overlayPause = document.getElementById('overlayPause');

  // HUD Elements
  const hudStageCode = document.getElementById('hudStageCode');
  const hudModeBadge = document.getElementById('hudModeBadge');
  const hudDiffBadge = document.getElementById('hudDiffBadge');
  const hudStageName = document.getElementById('hudStageName');
  const hudClientName = document.getElementById('hudClientName');
  const hudProgressFill = document.getElementById('hudProgressFill');
  const hudTruckPin = document.getElementById('hudTruckPin');
  const hudRemainDist = document.getElementById('hudRemainDist');
  const hudTime = document.getElementById('hudTime');
  const hudScore = document.getElementById('hudScore');
  const hudKoWrap = document.getElementById('hudKoWrap');
  const hudKo = document.getElementById('hudKo');
  const hudCargoLabel = document.getElementById('hudCargoLabel');
  const hudCargoVal = document.getElementById('hudCargoVal');
  const hudCargoFill = document.getElementById('hudCargoFill');
  const chaseBanner = document.getElementById('chaseBanner');
  const chaseFill = document.getElementById('chaseFill');
  const driverBubble = document.getElementById('driverBubble');
  const driverMsgText = document.getElementById('driverMsgText');
  const speedLimitSign = document.getElementById('speedLimitSign');
  const hudSpeed = document.getElementById('hudSpeed');
  const hudTurboFill = document.getElementById('hudTurboFill');
  const hudHornBadge = document.getElementById('hudHornBadge');

  let selectedMode = 'delivery';
  let selectedDifficulty = 'normal';
  let selectedStage = 0;

  function hideAllOverlays() {
    overlayTitle.classList.add('hidden');
    overlayClear.classList.add('hidden');
    overlayGameOver.classList.add('hidden');
    overlayAllClear.classList.add('hidden');
    overlayPause.classList.add('hidden');
  }

  function updateHud(snap) {
    hudStageCode.textContent = snap.stage.code;
    hudModeBadge.textContent = snap.mode === 'battle' ? 'BATTLE' : 'DELIVERY';
    hudModeBadge.className = 'badge mode-badge' + (snap.mode === 'battle' ? ' battle' : '');
    const dId = snap.difficulty || 'normal';
    hudDiffBadge.textContent = dId.toUpperCase();
    hudDiffBadge.className = 'badge diff-badge ' + dId;
    hudStageName.textContent = snap.stage.name;
    hudClientName.textContent = `目的地: ${snap.stage.client}`;

    const pct = Math.round(snap.progress * 100);
    hudProgressFill.style.width = `${pct}%`;
    hudTruckPin.style.left = `${pct}%`;
    hudRemainDist.textContent = `残り ${snap.distanceRemainM}m`;

    hudTime.textContent = snap.timeLeft.toFixed(1);
    hudTime.classList.toggle('urgent', snap.timeLeft <= 15);
    hudScore.textContent = (snap.totalScore + snap.stageScore).toLocaleString();

    if (snap.mode === 'battle') {
      hudKoWrap.classList.remove('hidden');
      hudKo.textContent = String(snap.totalKOs + snap.stageKOs);
      hudCargoLabel.textContent = '🛡️ 車体＆積荷タフネス';
    } else {
      hudKoWrap.classList.add('hidden');
      hudCargoLabel.textContent = snap.stage.isEmptyCargo ? '🚛 車体耐久(空荷)' : '📦 荷崩れ耐性';
    }

    hudCargoVal.textContent = `${snap.cargoHp}%`;
    hudCargoFill.style.width = `${snap.cargoHp}%`;
    hudCargoFill.className = 'bar-fill cargo-fill' + (snap.cargoHp < 30 ? ' danger' : snap.cargoHp < 60 ? ' warn' : '');

    // Police chase banner
    if (snap.chaseActive) {
      chaseBanner.classList.remove('hidden');
      chaseFill.style.width = `${Math.max(0, Math.min(100, snap.chaseLead))}%`;
    } else {
      chaseBanner.classList.add('hidden');
    }

    // Driver quote bubble
    if (snap.driverMsg) {
      driverBubble.classList.remove('hidden');
      driverMsgText.textContent = snap.driverMsg;
    } else {
      driverBubble.classList.add('hidden');
    }

    // Speedometer & limit sign
    hudSpeed.textContent = String(snap.speedKmh);
    hudSpeed.classList.toggle('turbo', snap.turboActive);

    if (snap.mode === 'battle') {
      speedLimitSign.textContent = 'NO\nLIMIT';
      speedLimitSign.className = 'limit-sign nolimit';
    } else {
      speedLimitSign.textContent = String(snap.speedLimit);
      const isOver = snap.speedKmh > snap.speedLimit + 15;
      speedLimitSign.className = 'limit-sign' + (isOver ? ' over' : '');
    }

    hudTurboFill.style.width = `${snap.turboGauge}%`;
    hudHornBadge.className = 'horn-pill' + (snap.hornReady ? ' ready' : ' cooling');
  }

  function handleStateChange(state, snap) {
    hideAllOverlays();
    if (state === 'title') {
      hud.classList.add('hidden');
      overlayTitle.classList.remove('hidden');
      return;
    }
    if (state === 'playing') {
      hud.classList.remove('hidden');
      updateHud(snap);
      return;
    }
    if (state === 'stageClear') {
      hud.classList.remove('hidden');
      const isFinal = snap.stageIndex >= TG.STAGES.length - 1;
      document.getElementById('clearEyebrow').textContent = isFinal ? 'RETURN COMPLETE!' : 'DELIVERY COMPLETE!';
      document.getElementById('clearTitle').textContent = isFinal
        ? '🏢 本社営業所へ帰社完了!!'
        : `📦 ${snap.stage.client} へ納品完了!!`;
      document.getElementById('clearQuote').textContent = snap.stage.clearQuote;
      document.getElementById('clearScore').textContent = snap.stageScore.toLocaleString();
      document.getElementById('clearTimeBonus').textContent = `+${snap.lastTimeBonus.toLocaleString()}`;
      document.getElementById('clearCargoBonus').textContent = `+${snap.lastCargoBonus.toLocaleString()}`;
      document.getElementById('clearExtra').textContent = `${snap.stageEscapes}回 / ${snap.stageKOs}台`;
      document.getElementById('btnNextStage').textContent = isFinal ? '🏆 総合リザルトを見る！' : '次の目的地へ出発！ ➔';
      overlayClear.classList.remove('hidden');
      return;
    }
    if (state === 'gameOver') {
      hud.classList.remove('hidden');
      const isTime = snap.gameOverReason === 'time';
      document.getElementById('gameOverTitle').textContent = isTime ? '⏰ タイムアップ!! 遅刻!!' : '📦 荷崩れ発生!!';
      document.getElementById('gameOverDesc').textContent = isTime
        ? `「ああっ！${snap.stage.client}の納品時間に間に合わなかった…！もっとターボ(Shift)を使って飛ばそう！」`
        : '「ガシャンッ!! 荷台の荷物が崩れてしまった…！カーブの遠心力と飛び出し(Spaceクラクション)に注意してリベンジだ！」';
      overlayGameOver.classList.remove('hidden');
      return;
    }
    if (state === 'allClear') {
      hud.classList.add('hidden');
      const sc = snap.totalScore;
      let rank = 'C';
      let comment = '「お疲れさま！ボロボロだったけどよく4tトラックで戻ってきた！」';
      if (sc >= 14000) {
        rank = 'S';
        comment = '「伝説の臨時ドライバー誕生!! 社長から特別ボーナス＆専属エース就任決定!!」';
      } else if (sc >= 10000) {
        rank = 'A';
        comment = '「お見事!! 初4tとは思えない神ドライビングで客先からも大絶賛だ!!」';
      } else if (sc >= 6500) {
        rank = 'B';
        comment = '「ナイス納品！ヒヤッとする場面もあったが時間内にきっちり帰社できたぞ！」';
      }
      document.getElementById('finalRank').textContent = rank;
      document.getElementById('finalComment').textContent = comment;
      document.getElementById('finalScore').textContent = sc.toLocaleString();
      document.getElementById('finalKOs').textContent = `${snap.totalKOs} 台`;
      document.getElementById('finalEscapes').textContent = `${snap.totalEscapes} 回`;
      document.getElementById('finalNearMiss').textContent = `${snap.totalNearMisses} 回`;
      overlayAllClear.classList.remove('hidden');
    }
  }

  const engine = new TG.GameEngine(canvas, {
    onHudUpdate: updateHud,
    onStateChange: handleStateChange
  });

  // Match canvas internal resolution to actual viewport aspect ratio (crisp on PC & portrait mobile!)
  const viewportEl = document.querySelector('.viewport');
  function syncCanvasSize() {
    if (!viewportEl) return;
    const rect = viewportEl.getBoundingClientRect();
    if (rect.width < 50 || rect.height < 50) return;
    const isNarrow = rect.width < 640;
    const targetW = isNarrow ? Math.round(Math.min(640, rect.width * 1.5)) : 960;
    const targetH = Math.round(targetW * (rect.height / rect.width));
    engine.resize(targetW, targetH);
  }
  syncCanvasSize();
  window.addEventListener('resize', syncCanvasSize);
  window.addEventListener('orientationchange', () => setTimeout(syncCanvasSize, 150));

  engine.startLoop();

  // Cinematic Opening Movie Player (plays on first visit & anytime via "OPを見る")
  const opPlayer = new TG.OpeningPlayer(() => {
    overlayTitle.classList.remove('hidden');
  });

  document.getElementById('btnOpNext').addEventListener('click', (e) => {
    e.stopPropagation();
    opPlayer.next();
  });
  document.getElementById('btnOpSkip').addEventListener('click', (e) => {
    e.stopPropagation();
    opPlayer.finish();
  });
  const opSoundHint = document.getElementById('opSoundHint');
  if (opSoundHint) {
    opSoundHint.addEventListener('click', (e) => {
      e.stopPropagation();
      opPlayer.enableSoundIfNeeded();
    });
  }
  document.getElementById('opStageClick').addEventListener('click', () => {
    opPlayer.next();
  });
  document.getElementById('btnWatchOp').addEventListener('click', () => {
    hideAllOverlays();
    opPlayer.play(true);
  });

  // Launch straight into the Opening Movie on load!
  opPlayer.play(false);

  // Mode selection cards
  document.querySelectorAll('.mode-card').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-card').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedMode = btn.dataset.mode;
    });
  });

  // Difficulty selection chips
  document.querySelectorAll('#diffChips .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#diffChips .chip').forEach(c => c.classList.remove('selected'));
      chip.classList.add('selected');
      selectedDifficulty = chip.dataset.diff || 'normal';
    });
  });

  // Stage selection chips
  document.querySelectorAll('#stageChips .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#stageChips .chip').forEach(c => c.classList.remove('selected'));
      chip.classList.add('selected');
      selectedStage = Number(chip.dataset.stage) || 0;
      // Preview chosen stage in background attract mode!
      if (engine.state === 'title') {
        engine.loadStage(selectedStage, selectedMode, true, selectedDifficulty);
      }
    });
  });

  // Buttons
  document.getElementById('btnStart').addEventListener('click', () => {
    engine.startNewGame(selectedMode, selectedStage, selectedDifficulty);
  });
  document.getElementById('btnNextStage').addEventListener('click', () => {
    engine.nextStage();
  });
  document.getElementById('btnRetry').addEventListener('click', () => {
    engine.retryStage();
  });
  document.getElementById('btnBackTitle').addEventListener('click', () => {
    engine.returnToTitle();
  });
  document.getElementById('btnPlayAgain').addEventListener('click', () => {
    engine.startNewGame(selectedMode, 0, selectedDifficulty);
  });
  document.getElementById('btnAllClearTitle').addEventListener('click', () => {
    engine.returnToTitle();
  });
  document.getElementById('btnTitleFromHud').addEventListener('click', () => {
    engine.returnToTitle();
  });

  const btnMute = document.getElementById('btnMute');
  btnMute.addEventListener('click', () => {
    TG.audio.init();
    const nextMuted = !TG.audio.muted;
    TG.audio.setMuted(nextMuted);
    btnMute.textContent = nextMuted ? '🔇 消音' : '🔊 音ON';
  });

  function togglePause() {
    if (engine.state !== 'playing') return;
    engine.paused = !engine.paused;
    overlayPause.classList.toggle('hidden', !engine.paused);
    TG.audio.updateEngine(0, !engine.paused);
  }
  document.getElementById('btnPause').addEventListener('click', togglePause);
  document.getElementById('btnResume').addEventListener('click', togglePause);
  document.getElementById('btnPauseTitle').addEventListener('click', () => {
    engine.paused = false;
    engine.returnToTitle();
  });

  // Keyboard controls
  function setKey(code, pressed) {
    if (opPlayer.active) {
      if (pressed) {
        if (code === 'Escape') {
          opPlayer.finish();
          return true;
        }
        if (code === 'Space' || code === 'Enter' || code === 'ArrowRight') {
          opPlayer.next();
          return true;
        }
      }
      return false;
    }
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        engine.keys.up = pressed;
        return true;
      case 'ArrowDown':
      case 'KeyS':
        engine.keys.down = pressed;
        return true;
      case 'ArrowLeft':
      case 'KeyA':
        engine.keys.left = pressed;
        return true;
      case 'ArrowRight':
      case 'KeyD':
        engine.keys.right = pressed;
        return true;
      case 'ShiftLeft':
      case 'ShiftRight':
        engine.keys.turbo = pressed;
        return true;
      case 'Space':
      case 'KeyH':
        if (pressed) engine.triggerHorn();
        return true;
      case 'KeyP':
      case 'Escape':
        if (pressed) togglePause();
        return true;
      case 'Enter':
        if (pressed) {
          if (engine.state === 'title') engine.startNewGame(selectedMode, selectedStage, selectedDifficulty);
          else if (engine.state === 'stageClear') engine.nextStage();
          else if (engine.state === 'gameOver') engine.retryStage();
        }
        return true;
    }
    return false;
  }

  window.addEventListener('keydown', (e) => {
    if (setKey(e.code, true)) {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    setKey(e.code, false);
  });

  // Multi-touch screen slide steering on game canvas (slide finger left/right anywhere on screen!)
  let steerTouchId = null;
  let steerAnchorX = 0;

  function updateSlideSteer(clientX) {
    const maxSlide = Math.max(52, Math.min(96, window.innerWidth * 0.18));
    let dx = clientX - steerAnchorX;
    // Dynamic anchor follow-up so reversing direction feels instant and responsive
    if (dx > maxSlide) {
      steerAnchorX = clientX - maxSlide;
      dx = maxSlide;
    } else if (dx < -maxSlide) {
      steerAnchorX = clientX + maxSlide;
      dx = -maxSlide;
    }
    const ratio = Math.max(-1, Math.min(1, dx / maxSlide));
    // Small deadzone so holding finger steady keeps the truck straight
    engine.analogSteer = Math.abs(ratio) < 0.08 ? 0 : ratio;
    engine.slideGuide = { ratio: ratio };
  }

  function clearSlideSteer() {
    steerTouchId = null;
    engine.analogSteer = 0;
    engine.slideGuide = null;
  }

  if (viewportEl) {
    viewportEl.addEventListener('touchstart', (e) => {
      if (engine.state !== 'playing' || engine.paused) return;
      if (e.target && e.target.closest('button')) return;
      if (steerTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      e.preventDefault();
      steerTouchId = t.identifier;
      steerAnchorX = t.clientX;
      engine.analogSteer = 0;
      engine.slideGuide = { ratio: 0 };
    }, { passive: false });

    viewportEl.addEventListener('touchmove', (e) => {
      if (steerTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === steerTouchId) {
          e.preventDefault();
          updateSlideSteer(t.clientX);
          break;
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      if (steerTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === steerTouchId) {
          clearSlideSteer();
          break;
        }
      }
    };
    viewportEl.addEventListener('touchend', endTouch);
    viewportEl.addEventListener('touchcancel', endTouch);
  }

  // On-screen touch/mouse buttons (multi-touch safe)
  document.querySelectorAll('.ctrl-btn').forEach(btn => {
    const key = btn.dataset.key;
    const action = btn.dataset.action;

    const press = (e) => {
      e.preventDefault();
      btn.classList.add('active');
      if (action === 'horn') {
        engine.triggerHorn();
      } else if (key) {
        engine.keys[key] = true;
      }
    };
    const release = (e) => {
      e.preventDefault();
      btn.classList.remove('active');
      if (key) engine.keys[key] = false;
    };

    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('touchcancel', release, { passive: false });
  });
})(window.TruckGame);
