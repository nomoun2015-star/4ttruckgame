// Stage definitions and road segment generator for URGENT 4t DELIVERY
window.TruckGame = window.TruckGame || {};

(function (TG) {
  'use strict';

  TG.CONFIG = {
    SEGMENT_LENGTH: 200,
    RUMBLE_LENGTH: 8,
    ROAD_WIDTH: 2200,
    CAMERA_HEIGHT: 1250,
    CAMERA_DEPTH: 0.84, // 1 / tan(fov/2)
    DRAW_DISTANCE: 190,
    LANES: 3,
    MAX_SPEED_KMH: 115,
    SPEED_SCALE: 150, // km/h to world Z units/sec
    CARGO_MAX: 100
  };

  TG.DIFFICULTIES = {
    easy: {
      id: 'easy',
      label: 'EASY',
      minGap: 52,
      rateScale: 0.45,
      pedSpeedScale: 0.65,
      damageScale: 0.55,
      timeBonus: 15,
      hitboxScale: 0.40,
      rivalBonus: -2,
      scoreMult: 0.85
    },
    normal: {
      id: 'normal',
      label: 'NORMAL',
      minGap: 36,
      rateScale: 0.70,
      pedSpeedScale: 0.80,
      damageScale: 0.75,
      timeBonus: 8,
      hitboxScale: 0.45,
      rivalBonus: -1,
      scoreMult: 1.0
    },
    hard: {
      id: 'hard',
      label: 'HARD',
      minGap: 22,
      rateScale: 1.05,
      pedSpeedScale: 1.0,
      damageScale: 1.0,
      timeBonus: 0,
      hitboxScale: 0.50,
      rivalBonus: 1,
      scoreMult: 1.4
    }
  };

  TG.STAGES = [
    {
      id: 0,
      code: 'STAGE 1',
      name: '町中ルート',
      subtitle: '商店街・住宅街の狭路＆飛び出し注意！',
      client: '株式会社ヤマダ製作所',
      taskLabel: '精密部品を納品せよ',
      speedLimit: 40,
      timeLimit: 72,
      totalSegments: 900,
      lanes: 2,
      roadWidth: 1950,
      isEmptyCargo: false,
      cargoSensitivity: 1.0,
      skyTop: '#2474d6',
      skyBottom: '#a7dcff',
      fogColor: '#cdeaff',
      sunColor: '#fff6b0',
      sunY: 0.24,
      hillFarColor: '#5c8ab5',
      hillNearColor: '#4c7c68',
      roadLight: '#585e69',
      roadDark: '#545a65',
      grassLight: '#649c56',
      grassDark: '#5d9350',
      rumbleLight: '#c95656',
      rumbleDark: '#e2e6ec',
      laneColor: '#f7f7f0',
      centerDoubleYellow: true,
      hasPolice: true,
      policeInterval: 230,
      hazardProfile: {
        pedestrianRate: 0.036,
        bicycleRate: 0.030,
        parkedRate: 0.022,
        trafficRate: 0.028,
        oncomingRate: 0.015,
        constructionRate: 0.012,
        bumpRate: 0.014
      },
      sceneryType: 'town',
      introQuote: '「うわっ、4tって視点たっか！しかも町中は40km/h制限…歩行者に気をつけないと！」',
      clearQuote: '「ふぅ〜っ！ヤマダ製作所に納品完了！次は高速でベイサイド物流だ！」',
      roadLayout: [
        { type: 'straight', len: 70 },
        { type: 'curve', len: 90, curve: 1.4, hill: 0 },
        { type: 'straight', len: 80 },
        { type: 'curve', len: 100, curve: -1.8, hill: 10 },
        { type: 'straight', len: 90 },
        { type: 'curve', len: 110, curve: 2.1, hill: -10 },
        { type: 'straight', len: 90 },
        { type: 'curve', len: 100, curve: -1.6, hill: 8 },
        { type: 'straight', len: 170 }
      ]
    },
    {
      id: 1,
      code: 'STAGE 2',
      name: 'ベイサイド高速道路',
      subtitle: '制限80km/h！爽快3車線＆合流・工事規制',
      client: 'ベイサイド物流センター',
      taskLabel: '急ぎのパレット貨物を搬入せよ',
      speedLimit: 80,
      timeLimit: 66,
      totalSegments: 1250,
      lanes: 3,
      roadWidth: 2550,
      isEmptyCargo: false,
      cargoSensitivity: 0.95,
      skyTop: '#0b5fd6',
      skyBottom: '#78d5ff',
      fogColor: '#9ee0ff',
      sunColor: '#fffbd1',
      sunY: 0.18,
      hillFarColor: '#2d7cc4',
      hillNearColor: '#2167a8',
      roadLight: '#49505d',
      roadDark: '#464d59',
      grassLight: '#2885b5', // sea/concrete feel
      grassDark: '#257eab',
      rumbleLight: '#cfd7e0',
      rumbleDark: '#a3aebd',
      laneColor: '#ffffff',
      centerDoubleYellow: false,
      hasPolice: true,
      policeInterval: 340,
      hazardProfile: {
        pedestrianRate: 0.0,
        bicycleRate: 0.0,
        parkedRate: 0.008,
        trafficRate: 0.048,
        oncomingRate: 0.0,
        constructionRate: 0.020,
        bumpRate: 0.008
      },
      sceneryType: 'highway',
      introQuote: '「おおっ高速道路だ！飛ばしたいけど80km/h制限と横風・車線規制に気をつけろ！」',
      clearQuote: '「よしっ、ベイサイド物流に納品OK！次は…げっ、奥多摩の峠道かよ！」',
      roadLayout: [
        { type: 'straight', len: 90 },
        { type: 'curve', len: 140, curve: 1.8, hill: 22 },
        { type: 'curve', len: 140, curve: -1.5, hill: -18 },
        { type: 'straight', len: 120 },
        { type: 'curve', len: 160, curve: 2.5, hill: 14 },
        { type: 'curve', len: 150, curve: -2.4, hill: -16 },
        { type: 'straight', len: 130 },
        { type: 'curve', len: 160, curve: 1.9, hill: 12 },
        { type: 'straight', len: 160 }
      ]
    },
    {
      id: 2,
      code: 'STAGE 3',
      name: '奥多摩 峠道ルート',
      subtitle: '急カーブの遠心力＆アップダウン＆対向車！',
      client: '奥多摩精密工場',
      taskLabel: 'ラスト納品！荷崩れ厳禁の山道',
      speedLimit: 40,
      timeLimit: 78,
      totalSegments: 1020,
      lanes: 2,
      roadWidth: 1850,
      isEmptyCargo: false,
      cargoSensitivity: 1.25,
      skyTop: '#1f6a8c',
      skyBottom: '#b4e4c9',
      fogColor: '#bfe3cf',
      sunColor: '#ffe799',
      sunY: 0.28,
      hillFarColor: '#2d5a4b',
      hillNearColor: '#1e4234',
      roadLight: '#50545b',
      roadDark: '#4c5057',
      grassLight: '#3a6b3e',
      grassDark: '#356339',
      rumbleLight: '#cfa52b',
      rumbleDark: '#383d45',
      laneColor: '#f5d245',
      centerDoubleYellow: true,
      hasPolice: false,
      policeInterval: 9999,
      hazardProfile: {
        pedestrianRate: 0.010,
        bicycleRate: 0.022,
        parkedRate: 0.008,
        trafficRate: 0.020,
        oncomingRate: 0.036,
        constructionRate: 0.015,
        bumpRate: 0.022
      },
      sceneryType: 'mountain',
      introQuote: '「うわぁ急カーブと坂道ばっかり！スピード出しすぎると遠心力で荷崩れするぞ！」',
      clearQuote: '「やったあ！！全客先への納品完了！！荷台は空っぽだ、あとは会社へ帰るだけ！」',
      roadLayout: [
        { type: 'straight', len: 60 },
        { type: 'curve', len: 110, curve: 3.4, hill: 36 },
        { type: 'curve', len: 110, curve: -3.8, hill: -32 },
        { type: 'curve', len: 90, curve: 2.8, hill: 28 },
        { type: 'straight', len: 60 },
        { type: 'curve', len: 120, curve: -4.2, hill: 34 },
        { type: 'curve', len: 110, curve: 3.9, hill: -38 },
        { type: 'curve', len: 110, curve: -3.2, hill: 24 },
        { type: 'curve', len: 100, curve: 2.6, hill: -24 },
        { type: 'straight', len: 150 }
      ]
    },
    {
      id: 3,
      code: 'FINAL STAGE',
      name: '夕暮れの帰社ラッシュ',
      subtitle: '空荷で軽快！制限50km/h・夕方渋滞を突破して帰社せよ',
      client: '本社営業所（帰社ゴール）',
      taskLabel: '定時までに会社へ4tトラックを戻せ！',
      speedLimit: 50,
      timeLimit: 70,
      totalSegments: 1080,
      lanes: 3,
      roadWidth: 2250,
      isEmptyCargo: true,
      cargoSensitivity: 0.65,
      skyTop: '#26184e',
      skyBottom: '#ff6e48',
      fogColor: '#ff9666',
      sunColor: '#ffdf6b',
      sunY: 0.44,
      hillFarColor: '#5c2a59',
      hillNearColor: '#361a42',
      roadLight: '#4b4454',
      roadDark: '#484151',
      grassLight: '#704556',
      grassDark: '#694050',
      rumbleLight: '#d66060',
      rumbleDark: '#e6d3ad',
      laneColor: '#ffe9b8',
      centerDoubleYellow: false,
      hasPolice: true,
      policeInterval: 240,
      hazardProfile: {
        pedestrianRate: 0.030,
        bicycleRate: 0.032,
        parkedRate: 0.018,
        trafficRate: 0.040,
        oncomingRate: 0.016,
        constructionRate: 0.018,
        bumpRate: 0.012
      },
      sceneryType: 'sunset',
      introQuote: '「夕方の帰宅ラッシュだ！空荷だから運転は少しラクだけど、飛び出しと制限50に注意！」',
      clearQuote: '「ただいま戻りましたーっ！！無事故で4tトラック帰還！もう今日はビールだ！！」',
      roadLayout: [
        { type: 'straight', len: 70 },
        { type: 'curve', len: 110, curve: -2.2, hill: 14 },
        { type: 'straight', len: 90 },
        { type: 'curve', len: 120, curve: 2.8, hill: -16 },
        { type: 'curve', len: 120, curve: -2.6, hill: 18 },
        { type: 'straight', len: 100 },
        { type: 'curve', len: 130, curve: 2.3, hill: -12 },
        { type: 'curve', len: 120, curve: -2.1, hill: 10 },
        { type: 'straight', len: 220 }
      ]
    }
  ];

  // Build road geometry, scenery, and hazards for a stage
  TG.buildStageRoad = function (stage, mode, difficultyId) {
    const isBattle = mode === 'battle';
    const diff = TG.DIFFICULTIES[difficultyId] || TG.DIFFICULTIES.normal;
    const segLen = TG.CONFIG.SEGMENT_LENGTH;
    const rumbleLen = TG.CONFIG.RUMBLE_LENGTH;
    const segments = [];

    function easeIn(a, b, p) {
      return a + (b - a) * Math.pow(p, 2);
    }
    function easeInOut(a, b, p) {
      return a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);
    }
    function lastY() {
      return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
    }

    function addSegment(curve, y) {
      const n = segments.length;
      const isDark = Math.floor(n / rumbleLen) % 2 === 1;
      segments.push({
        index: n,
        p1: { world: { x: 0, y: lastY(), z: n * segLen }, camera: {}, screen: {} },
        p2: { world: { x: 0, y: y, z: (n + 1) * segLen }, camera: {}, screen: {} },
        curve: curve,
        sprites: [],
        hazards: [],
        color: {
          road: isDark ? stage.roadDark : stage.roadLight,
          grass: isDark ? stage.grassDark : stage.grassLight,
          rumble: isDark ? stage.rumbleDark : stage.rumbleLight,
          lane: isDark ? null : stage.laneColor
        },
        isCrosswalk: false,
        isSpeedZoneCheck: false,
        isGoalGate: false
      });
    }

    function addRoad(enter, hold, leave, curve, yDelta) {
      const startY = lastY();
      const endY = startY + yDelta * segLen;
      const total = enter + hold + leave;
      for (let n = 0; n < enter; n++) {
        addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
      }
      for (let n = 0; n < hold; n++) {
        addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
      }
      for (let n = 0; n < leave; n++) {
        addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
      }
    }

    // Build layout
    for (const part of stage.roadLayout) {
      const len = part.len;
      const enter = Math.max(10, Math.floor(len * 0.25));
      const leave = Math.max(10, Math.floor(len * 0.25));
      const hold = Math.max(10, len - enter - leave);
      addRoad(enter, hold, leave, part.curve || 0, part.hill || 0);
    }

    // Extra runoff after finish line so horizon renders cleanly
    const finishIndex = segments.length - 12;
    for (let i = 0; i < 160; i++) {
      addSegment(0, lastY());
    }

    // Place roadside scenery
    const sType = stage.sceneryType;
    for (let i = 8; i < finishIndex + 80; i++) {
      const seg = segments[i];

      // Speed limit sign at start & periodically
      if (i === 18 || (i > 18 && i < finishIndex - 30 && i % 160 === 0)) {
        seg.sprites.push({
          type: 'speedSign',
          offset: 1.28,
          limit: stage.speedLimit
        });
      }

      // Distance countdown boards
      const distRemain = finishIndex - i;
      if (distRemain === 400 || distRemain === 200 || distRemain === 80) {
        seg.sprites.push({
          type: 'distanceSign',
          offset: -1.35,
          label: distRemain === 400 ? 'あと800m' : distRemain === 200 ? 'あと400m' : 'まもなく納品先!'
        });
      }

      // Goal gate
      if (i === finishIndex) {
        seg.isGoalGate = true;
        seg.sprites.push({
          type: 'goalGate',
          offset: 0,
          label: stage.client
        });
      }

      // Roadside scenery by biome
      if (sType === 'town' || sType === 'sunset') {
        if (i % 9 === 0) {
          seg.sprites.push({ type: 'pole', offset: -1.25 });
          seg.sprites.push({ type: 'pole', offset: 1.25 });
        }
        if (i % 14 === 3) {
          seg.sprites.push({
            type: (i % 28 === 3) ? 'shop' : 'house',
            offset: -1.95 - (i % 3) * 0.2,
            variant: i % 4
          });
        }
        if (i % 16 === 7) {
          seg.sprites.push({
            type: (i % 32 === 7) ? 'conbini' : 'building',
            offset: 2.0 + (i % 2) * 0.25,
            variant: (i + 1) % 4
          });
        }
        if (i % 22 === 0) {
          seg.sprites.push({ type: 'tree', offset: -1.42 });
          seg.sprites.push({ type: 'tree', offset: 1.42 });
        }
      } else if (sType === 'highway') {
        if (i % 8 === 0) {
          seg.sprites.push({ type: 'highwayLight', offset: -1.22 });
          seg.sprites.push({ type: 'highwayLight', offset: 1.22 });
        }
        if (i % 45 === 15) {
          seg.sprites.push({
            type: 'highwayGantry',
            offset: 0,
            text: i < finishIndex * 0.5 ? 'ベイサイド出口 方面 →' : '物流センター 出口まもなく'
          });
        }
        if (i % 24 === 6) {
          seg.sprites.push({ type: 'ship', offset: 2.8 + (i % 3) * 0.5 });
        }
        if (i % 18 === 4) {
          seg.sprites.push({ type: 'building', offset: -2.4, variant: i % 4 });
        }
      } else if (sType === 'mountain') {
        if (i % 5 === 0) {
          seg.sprites.push({ type: 'pine', offset: -1.35 - (i % 4) * 0.25 });
          seg.sprites.push({ type: 'pine', offset: 1.35 + ((i + 2) % 4) * 0.25 });
        }
        if (i % 11 === 0) {
          seg.sprites.push({ type: 'pine', offset: -2.5 });
          seg.sprites.push({ type: 'pine', offset: 2.5 });
        }
        if (Math.abs(seg.curve) > 2.2 && i % 10 === 0) {
          seg.sprites.push({
            type: 'chevron',
            offset: seg.curve > 0 ? -1.16 : 1.16,
            dir: seg.curve > 0 ? 1 : -1
          });
        }
        if (i % 38 === 12) {
          seg.sprites.push({ type: 'mirror', offset: 1.18 });
        }
      }

      // Police / Speed trap spot
      if (stage.hasPolice && i > 100 && i < finishIndex - 50 && i % stage.policeInterval === 0) {
        seg.isSpeedZoneCheck = true;
        seg.sprites.push({
          type: 'policeCar',
          offset: 1.15
        });
      }
    }

    // Deterministic pseudo-random helper for balanced hazard placement
    let seed = (stage.id + 1) * 9301 + 49297;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    const hp = stage.hazardProfile;
    const rs = diff.rateScale;
    const hazards = [];
    let lastHazardSeg = 42;

    for (let i = 48; i < finishIndex - 36; i++) {
      // Spacing scales cleanly with selected difficulty (EASY / NORMAL / HARD)
      const minGap = diff.minGap + (stage.id === 1 ? -3 : 0);
      if (i - lastHazardSeg < minGap) continue;

      const r = rand();
      let acc = 0;

      // 1. Sudden dart-out pedestrian
      acc += hp.pedestrianRate * rs;
      if (r < acc) {
        const fromLeft = rand() < 0.5;
        // Mark crosswalk near some pedestrians in town/sunset
        if (sType === 'town' || sType === 'sunset') {
          for (let k = -1; k <= 1; k++) {
            if (segments[i + k]) segments[i + k].isCrosswalk = true;
          }
        }
        hazards.push({
          id: hazards.length + 1,
          kind: 'pedestrian',
          z: i * segLen,
          offset: fromLeft ? -1.18 : 1.18,
          dir: fromLeft ? 1 : -1,
          speed: 0,
          lateralSpeed: (0.68 + rand() * 0.24) * diff.pedSpeedScale,
          triggered: false,
          warned: false,
          honked: false,
          hit: false,
          width: 0.24,
          variant: Math.floor(rand() * 3)
        });
        lastHazardSeg = i;
        continue;
      }

      // 2. Wobbly bicycle
      acc += hp.bicycleRate * rs;
      if (r < acc) {
        const side = rand() < 0.5 ? -0.78 : 0.78;
        hazards.push({
          id: hazards.length + 1,
          kind: 'bicycle',
          z: i * segLen,
          offset: side,
          baseOffset: side,
          dir: side < 0 ? 1 : -1,
          speed: 18 * TG.CONFIG.SPEED_SCALE,
          phase: rand() * Math.PI * 2,
          triggered: false,
          warned: false,
          honked: false,
          hit: false,
          width: 0.26
        });
        lastHazardSeg = i;
        continue;
      }

      // 3. Parked van / delivery car
      acc += hp.parkedRate * rs;
      if (r < acc) {
        const side = rand() < 0.5 ? -0.72 : 0.72;
        hazards.push({
          id: hazards.length + 1,
          kind: 'parked',
          z: i * segLen,
          offset: side,
          speed: 0,
          hit: false,
          width: 0.44,
          variant: Math.floor(rand() * 2)
        });
        lastHazardSeg = i;
        continue;
      }

      // 4. Construction cones / roadwork
      acc += hp.constructionRate * rs;
      if (r < acc) {
        const lanes = stage.lanes === 3 ? [-0.72, 0, 0.72] : [-0.62, 0.62];
        const laneOff = lanes[Math.floor(rand() * lanes.length)];
        hazards.push({
          id: hazards.length + 1,
          kind: 'construction',
          z: i * segLen,
          offset: laneOff,
          speed: 0,
          hit: false,
          width: 0.52
        });
        lastHazardSeg = i;
        continue;
      }

      // 5. Road bump / pothole (jolts cargo if too fast!)
      acc += hp.bumpRate * rs;
      if (r < acc) {
        hazards.push({
          id: hazards.length + 1,
          kind: 'bump',
          z: i * segLen,
          offset: (rand() - 0.5) * 0.9,
          speed: 0,
          hit: false,
          width: 0.58
        });
        lastHazardSeg = i;
        continue;
      }

      // 6. Moving traffic (same direction)
      acc += hp.trafficRate * rs;
      if (r < acc) {
        const lanes = stage.lanes === 3 ? [-0.68, 0, 0.68] : [-0.48, 0.48];
        const laneOff = lanes[Math.floor(rand() * lanes.length)];
        const carType = rand() < 0.4 ? 'keitruck' : (rand() < 0.75 ? 'sedan' : 'sport');
        const baseKmh = stage.id === 1 ? (48 + rand() * 26) : (22 + rand() * 18);
        hazards.push({
          id: hazards.length + 1,
          kind: 'car',
          carType: carType,
          z: i * segLen,
          offset: laneOff,
          targetOffset: laneOff,
          speed: baseKmh * TG.CONFIG.SPEED_SCALE,
          honked: false,
          hit: false,
          width: 0.44,
          colorIndex: Math.floor(rand() * 5)
        });
        lastHazardSeg = i;
        continue;
      }

      // 7. Oncoming car (opposite lane!)
      acc += hp.oncomingRate * rs;
      if (r < acc) {
        const laneOff = stage.lanes === 3 ? -0.68 : -0.48;
        const speedKmh = 30 + rand() * 20;
        hazards.push({
          id: hazards.length + 1,
          kind: 'oncoming',
          carType: rand() < 0.5 ? 'sedan' : 'van',
          z: i * segLen,
          offset: laneOff,
          speed: -speedKmh * TG.CONFIG.SPEED_SCALE,
          hit: false,
          width: 0.44,
          colorIndex: Math.floor(rand() * 5)
        });
        lastHazardSeg = i;
        continue;
      }
    }

    // In Battle Mode, spawn rival 4t trucks to ram & K.O.!
    if (isBattle) {
      const rivalCount = Math.max(3, 5 + stage.id + diff.rivalBonus);
      const span = finishIndex - 140;
      for (let k = 0; k < rivalCount; k++) {
        const segIdx = Math.floor(70 + (span / rivalCount) * k);
        const startLane = (k % 2 === 0) ? -0.48 : 0.48;
        hazards.push({
          id: hazards.length + 1,
          kind: 'rival',
          z: segIdx * segLen,
          offset: startLane,
          targetOffset: startLane,
          latVel: 0,
          speed: (58 + stage.id * 6 + (k % 3) * 5) * TG.CONFIG.SPEED_SCALE,
          hp: 100,
          maxHp: 100,
          ko: false,
          koSpin: 0,
          koDir: 0,
          hitFlash: 0,
          ramCooldown: 0,
          aiTimer: 1.0 + (k % 3) * 0.5,
          variant: k % 3,
          width: 0.50
        });
      }
    }

    return {
      segments: segments,
      hazards: hazards,
      finishIndex: finishIndex,
      trackLength: finishIndex * segLen
    };
  };
})(window.TruckGame);
