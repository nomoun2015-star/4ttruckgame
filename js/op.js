// Cinematic 90s Anime-Style Opening Sequence Player for URGENT 4t DELIVERY
window.TruckGame = window.TruckGame || {};

(function (TG) {
  'use strict';

  const OP_SCENES = [
    {
      image: 'assets/hero_portrait.jpg',
      speaker: 'ナレーション',
      speakerColor: '#38bdf8',
      text: '雲ひとつない爽やかな朝。普段はデスクワーク担当の新人社員が、今日も元気に笑顔で出社したのだが――',
      duration: 4200,
      motion: 'zoomIn',
      showTitleStamp: false
    },
    {
      image: 'assets/op1_call.jpg',
      speaker: '社長 ＆ 主人公',
      speakerColor: '#f59e0b',
      text: '社長「ベテランの佐藤が急病だ!! 悪い、お前が4tトラックで客先3社へ納品してくれ!!」\n主人公「ええっ!? 俺、4tトラックなんて運転したことないっすよ!?」',
      duration: 5400,
      motion: 'panRight',
      showTitleStamp: false
    },
    {
      image: 'assets/op2_truck.jpg',
      speaker: '主人公',
      speakerColor: '#facc15',
      text: '「デ、デカすぎだろ…!! こんな巨体で商店街も高速も峠道も走るのかよ!? 荷台もパンパンだし絶対荷崩れするって!!」',
      duration: 4800,
      motion: 'tiltUp',
      showTitleStamp: false
    },
    {
      image: 'assets/op3_cockpit.jpg',
      speaker: '主人公',
      speakerColor: '#fb923c',
      text: '「くそっ、泣き言を言ってる時間はない!! 飛び出しもパトカーも、ライバル運送も――気合いで乗り切って定時までに帰社してやるッ!!」',
      duration: 5000,
      motion: 'zoomTight',
      showTitleStamp: false
    },
    {
      image: 'assets/op4_launch.jpg',
      speaker: 'START YOUR ENGINE!',
      speakerColor: '#4ade80',
      text: '若葉マークを背負った4tアルミバンが今、青空の下へ飛び出す!!',
      duration: 4600,
      motion: 'zoomOut',
      showTitleStamp: true
    }
  ];

  class OpeningPlayer {
    constructor(onFinish) {
      this.onFinish = onFinish;
      this.active = false;
      this.sceneIndex = 0;
      this.timer = null;
      this.progressRaf = null;
      this.sceneStartAt = 0;

      this.root = document.getElementById('overlayOp');
      this.imgEl = document.getElementById('opImage');
      this.speakerEl = document.getElementById('opSpeaker');
      this.captionEl = document.getElementById('opCaption');
      this.titleStampEl = document.getElementById('opTitleStamp');
      this.barEl = document.getElementById('opProgressFill');
      this.stepCounterEl = document.getElementById('opStepCounter');
      this.soundHintEl = document.getElementById('opSoundHint');

      // Preload images smoothly
      OP_SCENES.forEach(sc => {
        const im = new Image();
        im.src = sc.image;
      });
    }

    play(withAudio) {
      this.stop(true);
      this.active = true;
      this.sceneIndex = 0;
      this.root.classList.remove('hidden');
      if (withAudio) {
        TG.audio.init();
        TG.audio.startOpTheme();
        if (this.soundHintEl) this.soundHintEl.classList.add('hidden');
      } else if (this.soundHintEl) {
        this.soundHintEl.classList.remove('hidden');
      }
      this.showScene(0);
    }

    enableSoundIfNeeded() {
      if (!this.active) return;
      if (!TG.audio.ctx || TG.audio.ctx.state === 'suspended') {
        TG.audio.init();
        TG.audio.startOpTheme();
        if (this.soundHintEl) this.soundHintEl.classList.add('hidden');
      }
    }

    showScene(idx) {
      if (!this.active) return;
      if (idx >= OP_SCENES.length) {
        this.finish();
        return;
      }

      this.sceneIndex = idx;
      const sc = OP_SCENES[idx];
      this.sceneStartAt = performance.now();

      // Swap image and restart smooth CSS Ken Burns motion
      this.imgEl.className = 'op-image';
      this.imgEl.src = sc.image;
      void this.imgEl.offsetWidth; // trigger reflow for clean motion start
      this.imgEl.classList.add('motion-' + sc.motion);

      this.speakerEl.textContent = sc.speaker;
      this.speakerEl.style.borderColor = sc.speakerColor;
      this.speakerEl.style.color = sc.speakerColor;
      this.captionEl.textContent = sc.text;
      this.stepCounterEl.textContent = `${idx + 1} / ${OP_SCENES.length}`;

      if (sc.showTitleStamp) {
        this.titleStampEl.classList.remove('hidden');
      } else {
        this.titleStampEl.classList.add('hidden');
      }

      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        this.showScene(idx + 1);
      }, sc.duration);

      cancelAnimationFrame(this.progressRaf);
      const tickBar = () => {
        if (!this.active) return;
        const elapsed = performance.now() - this.sceneStartAt;
        const pct = Math.min(100, (elapsed / sc.duration) * 100);
        const totalPct = ((idx + pct / 100) / OP_SCENES.length) * 100;
        this.barEl.style.width = `${totalPct}%`;
        this.progressRaf = requestAnimationFrame(tickBar);
      };
      this.progressRaf = requestAnimationFrame(tickBar);
    }

    next() {
      if (!this.active) return;
      this.enableSoundIfNeeded();
      this.showScene(this.sceneIndex + 1);
    }

    stop(silent) {
      this.active = false;
      clearTimeout(this.timer);
      cancelAnimationFrame(this.progressRaf);
      this.root.classList.add('hidden');
      if (!silent) {
        TG.audio.stopBGM();
      }
    }

    finish() {
      this.stop(false);
      if (this.onFinish) this.onFinish();
    }
  }

  TG.OpeningPlayer = OpeningPlayer;
})(window.TruckGame);
