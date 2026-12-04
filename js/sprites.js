// Procedural 2.5D arcade sprite renderers for URGENT 4t DELIVERY
window.TruckGame = window.TruckGame || {};

(function (TG) {
  'use strict';

  const CAR_COLORS = ['#d93838', '#2c77d0', '#e6b800', '#2a9d68', '#e8e8e8'];

  // Clip helper so sprites hidden behind hills are cleanly cut at hill crest (classic OutRun/Space Harrier trick)
  function withClip(ctx, clipY, drawFn) {
    if (clipY !== undefined && clipY !== null) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, ctx.canvas.width, Math.max(0, clipY));
      ctx.clip();
      drawFn();
      ctx.restore();
    } else {
      drawFn();
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  TG.Sprites = {
    // Draw the player's 4-ton aluminum box truck from rear 3rd-person view
    drawPlayerTruck(ctx, cx, baseY, width, state, time) {
      const h = width * 0.98;
      const roll = state.roll || 0; // -1..1
      const bounce = Math.sin(time * 22) * (state.speedKmh > 5 ? (1.2 + state.speedKmh * 0.03) : 0.3);
      const rattleX = state.cargoShake > 0 ? Math.sin(time * 65) * state.cargoShake * 6 : 0;
      const rattleY = state.cargoShake > 0 ? Math.cos(time * 55) * state.cargoShake * 3 : 0;

      ctx.save();
      ctx.translate(cx + rattleX, baseY + bounce + rattleY);

      // Ground shadow (stays flat)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 2, width * 0.56, width * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Horn sonic waves when honking
      if (state.hornEffect > 0) {
        const p = 1 - state.hornEffect;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 240, 80, ${state.hornEffect * 0.9})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -h * 0.52, width * (0.45 + p * 0.9), Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -h * 0.52, width * (0.32 + p * 0.65), Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.restore();
      }

      // Turbo exhaust flames + battle tackle aura!
      if (state.turboActive) {
        const flicker = 0.8 + Math.sin(time * 70) * 0.25;
        ctx.save();
        [-0.36, 0.36].forEach(ex => {
          const fx = ex * width;
          const fy = -h * 0.11;
          const flameH = h * 0.22 * flicker;
          ctx.fillStyle = 'rgba(0, 229, 255, 0.85)';
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.06, fy);
          ctx.lineTo(fx + width * 0.06, fy);
          ctx.lineTo(fx, fy + flameH);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fff59d';
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.03, fy);
          ctx.lineTo(fx + width * 0.03, fy);
          ctx.lineTo(fx, fy + flameH * 0.6);
          ctx.closePath();
          ctx.fill();
        });
        ctx.restore();
      }

      if (state.tackleFlash > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 110, 0, ${state.tackleFlash})`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.5, width * 0.62, h * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Apply heavy 4t truck body roll
      ctx.rotate(roll * 0.095);

      const halfW = width * 0.47;

      // Dual Rear Tires (classic 4t wide tires)
      ctx.fillStyle = '#1b1d22';
      const tireW = width * 0.19;
      const tireH = h * 0.21;
      roundRect(ctx, -halfW * 0.94, -tireH + 2, tireW, tireH, 4);
      ctx.fill();
      roundRect(ctx, halfW * 0.94 - tireW, -tireH + 2, tireW, tireH, 4);
      ctx.fill();

      // Tire tread lines
      ctx.strokeStyle = '#313640';
      ctx.lineWidth = 2;
      const treadShift = (time * state.speedKmh * 0.6) % 8;
      for (let ty = -tireH + 5 + treadShift; ty < -2; ty += 8) {
        ctx.beginPath();
        ctx.moveTo(-halfW * 0.92, ty);
        ctx.lineTo(-halfW * 0.92 + tireW - 2, ty);
        ctx.moveTo(halfW * 0.94 - tireW + 1, ty);
        ctx.lineTo(halfW * 0.92, ty);
        ctx.stroke();
      }

      // Mudflaps
      ctx.fillStyle = '#252830';
      ctx.fillRect(-halfW * 0.92, -h * 0.16, tireW * 0.95, h * 0.11);
      ctx.fillRect(halfW * 0.92 - tireW * 0.95, -h * 0.16, tireW * 0.95, h * 0.11);
      ctx.fillStyle = '#d62828';
      ctx.fillRect(-halfW * 0.92, -h * 0.07, tireW * 0.95, h * 0.02);
      ctx.fillRect(halfW * 0.92 - tireW * 0.95, -h * 0.07, tireW * 0.95, h * 0.02);

      // Lower chassis / axle / rear bumper
      ctx.fillStyle = '#2f3540';
      ctx.fillRect(-halfW * 0.85, -h * 0.24, halfW * 1.7, h * 0.11);

      // Metallic rear under-bumper bar
      ctx.fillStyle = '#c8d1dc';
      ctx.fillRect(-halfW * 0.88, -h * 0.16, halfW * 1.76, h * 0.045);

      // License plate (green commercial truck plate!)
      const plateW = width * 0.16;
      const plateH = h * 0.075;
      ctx.fillStyle = '#1b6e3c';
      ctx.fillRect(-plateW / 2, -h * 0.22, plateW, plateH);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-plateW / 2, -h * 0.22, plateW, plateH);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(8, Math.floor(width * 0.045))}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('40-40', 0, -h * 0.165);

      // Side mirrors sticking out slightly (4t wide truck feel!)
      ctx.strokeStyle = '#2b303a';
      ctx.lineWidth = Math.max(2, width * 0.015);
      ctx.beginPath();
      ctx.moveTo(-halfW, -h * 0.42);
      ctx.lineTo(-halfW * 1.15, -h * 0.45);
      ctx.lineTo(-halfW * 1.15, -h * 0.34);
      ctx.moveTo(halfW, -h * 0.42);
      ctx.lineTo(halfW * 1.15, -h * 0.45);
      ctx.lineTo(halfW * 1.15, -h * 0.34);
      ctx.stroke();
      ctx.fillStyle = '#3c4352';
      ctx.fillRect(-halfW * 1.20, -h * 0.49, width * 0.045, h * 0.12);
      ctx.fillRect(halfW * 1.155, -h * 0.49, width * 0.045, h * 0.12);

      // Main 4-ton Aluminum Cargo Box (with slight extra cargo tilt when swaying)
      ctx.save();
      ctx.translate(0, -h * 0.24);
      ctx.rotate(roll * 0.05 + (state.cargoShake > 0 ? Math.sin(time * 50) * 0.03 : 0));

      const boxH = h * 0.72;
      const boxTop = -boxH;

      // Side perspective edge when turning (gives strong 3D feeling!)
      if (Math.abs(roll) > 0.08) {
        const sideW = Math.abs(roll) * width * 0.16;
        ctx.fillStyle = '#bac7d6';
        if (roll > 0) {
          ctx.fillRect(-halfW - sideW, boxTop + 3, sideW, boxH - 4);
        } else {
          ctx.fillRect(halfW, boxTop + 3, sideW, boxH - 4);
        }
      }

      // Main rear panel gradient
      const grad = ctx.createLinearGradient(0, boxTop, 0, 0);
      grad.addColorStop(0, '#f5f8fc');
      grad.addColorStop(0.5, '#e2eaf3');
      grad.addColorStop(1, '#c9d5e3');
      ctx.fillStyle = grad;
      roundRect(ctx, -halfW, boxTop, halfW * 2, boxH, 6);
      ctx.fill();

      // Aluminum frame border
      ctx.strokeStyle = '#7e8fa3';
      ctx.lineWidth = Math.max(2, width * 0.018);
      roundRect(ctx, -halfW, boxTop, halfW * 2, boxH, 6);
      ctx.stroke();

      // Company racing stripe (blue + orange)
      ctx.fillStyle = '#1565c0';
      ctx.fillRect(-halfW + 3, boxTop + boxH * 0.28, halfW * 2 - 6, boxH * 0.12);
      ctx.fillStyle = '#ff7b00';
      ctx.fillRect(-halfW + 3, boxTop + boxH * 0.40, halfW * 2 - 6, boxH * 0.04);

      // Center vertical door split + locking rods
      ctx.strokeStyle = '#8b99ab';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, boxTop + 4);
      ctx.lineTo(0, -3);
      ctx.stroke();

      // Metal lock bars
      ctx.strokeStyle = '#5a6675';
      ctx.lineWidth = 2.5;
      [-0.14, 0.14].forEach(rx => {
        ctx.beginPath();
        ctx.moveTo(halfW * rx, boxTop + 10);
        ctx.lineTo(halfW * rx, -8);
        ctx.stroke();
      });

      // Top clearance lamps (green/amber)
      ctx.fillStyle = '#7cff6b';
      ctx.fillRect(-halfW + 6, boxTop + 4, width * 0.055, h * 0.025);
      ctx.fillRect(halfW - 6 - width * 0.055, boxTop + 4, width * 0.055, h * 0.025);

      // Company / cargo signage on back door
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(10, Math.floor(width * 0.075))}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(state.isEmptyCargo ? '空荷・帰社中' : '急配 4t EXPRESS', 0, boxTop + boxH * 0.37);

      // Max load sticker + Beginner/Substitute driver badge!
      ctx.fillStyle = '#203040';
      ctx.font = `bold ${Math.max(8, Math.floor(width * 0.05))}px sans-serif`;
      ctx.fillText('最大積載量 4000kg', 0, boxTop + boxH * 0.19);

      // Wakaba / Substitute driver magnet (funny touch!)
      const bx = halfW * 0.56;
      const by = boxTop + boxH * 0.56;
      const bs = width * 0.075;
      ctx.fillStyle = '#ffd500';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + bs * 0.5, by + bs * 0.3);
      ctx.lineTo(bx + bs * 0.5, by + bs * 1.15);
      ctx.lineTo(bx, by + bs * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1db954';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - bs * 0.5, by + bs * 0.3);
      ctx.lineTo(bx - bs * 0.5, by + bs * 1.15);
      ctx.lineTo(bx, by + bs * 0.85);
      ctx.closePath();
      ctx.fill();

      // Rear reflector chevron stripes (red/yellow)
      ctx.fillStyle = '#ffcb05';
      ctx.fillRect(-halfW + 8, -boxH * 0.12, width * 0.24, boxH * 0.055);
      ctx.fillRect(halfW - 8 - width * 0.24, -boxH * 0.12, width * 0.24, boxH * 0.055);
      ctx.fillStyle = '#e53935';
      ctx.fillRect(-halfW + 8, -boxH * 0.12, width * 0.10, boxH * 0.055);
      ctx.fillRect(halfW - 8 - width * 0.10, -boxH * 0.12, width * 0.10, boxH * 0.055);

      // If cargo HP is low, show steady clear warning badge on box (no rapid blink)
      if (state.cargoHp < 45 && !state.isEmptyCargo) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
        ctx.fillRect(-halfW * 0.78, boxTop + boxH * 0.62, halfW * 1.56, boxH * 0.14);
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.max(10, Math.floor(width * 0.075))}px sans-serif`;
        ctx.fillText('⚠ 荷崩れ注意', 0, boxTop + boxH * 0.72);
      }

      ctx.restore(); // end cargo box

      // Tail lights & Brake lights (3-round truck tail lights!)
      const braking = !!state.braking;
      const blinkOn = Math.floor(time * 7) % 2 === 0;
      const turnLeft = roll < -0.35 && blinkOn;
      const turnRight = roll > 0.35 && blinkOn;

      const lightY = -h * 0.205;
      const lightR = Math.max(3, width * 0.025);

      // Left cluster
      ctx.fillStyle = turnLeft ? '#ffbe0b' : '#7a5200';
      ctx.beginPath(); ctx.arc(-halfW * 0.82, lightY, lightR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = braking ? '#ff2a2a' : '#8a1414';
      ctx.beginPath(); ctx.arc(-halfW * 0.67, lightY, lightR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-halfW * 0.53, lightY, lightR, 0, Math.PI * 2); ctx.fill();

      // Right cluster
      ctx.fillStyle = braking ? '#ff2a2a' : '#8a1414';
      ctx.beginPath(); ctx.arc(halfW * 0.53, lightY, lightR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(halfW * 0.67, lightY, lightR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = turnRight ? '#ffbe0b' : '#7a5200';
      ctx.beginPath(); ctx.arc(halfW * 0.82, lightY, lightR, 0, Math.PI * 2); ctx.fill();

      // Brake glow halo
      if (braking) {
        ctx.fillStyle = 'rgba(255, 45, 45, 0.38)';
        ctx.beginPath(); ctx.arc(-halfW * 0.60, lightY, lightR * 3.1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(halfW * 0.60, lightY, lightR * 3.1, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
    },

    // Draw roadside scenery sprites
    drawScenery(ctx, sprite, x, y, scale, roadW, clipY, time) {
      const s = scale * roadW;
      if (s < 3) return;

      withClip(ctx, clipY, () => {
        switch (sprite.type) {
          case 'pole': {
            const w = Math.max(2, s * 0.045);
            const h = s * 0.95;
            ctx.fillStyle = '#6f747a';
            ctx.fillRect(x - w / 2, y - h, w, h);
            ctx.fillStyle = '#484d54';
            ctx.fillRect(x - w * 3.4, y - h * 0.88, w * 6.8, Math.max(2, w * 0.65));
            ctx.fillRect(x - w * 2.2, y - h * 0.74, w * 4.4, Math.max(2, w * 0.55));
            // Transformer box
            ctx.fillStyle = '#8b939e';
            ctx.fillRect(x + w * 0.5, y - h * 0.68, w * 1.8, h * 0.11);
            break;
          }
          case 'tree': {
            const trunkW = s * 0.07;
            const trunkH = s * 0.28;
            ctx.fillStyle = '#6b4423';
            ctx.fillRect(x - trunkW / 2, y - trunkH, trunkW, trunkH);
            ctx.fillStyle = '#2d8a4e';
            ctx.beginPath();
            ctx.arc(x, y - trunkH - s * 0.16, s * 0.24, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#43aa62';
            ctx.beginPath();
            ctx.arc(x - s * 0.08, y - trunkH - s * 0.22, s * 0.15, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case 'pine': {
            const h = s * 0.95;
            const w = s * 0.42;
            ctx.fillStyle = '#4d321c';
            ctx.fillRect(x - w * 0.1, y - h * 0.2, w * 0.2, h * 0.2);
            const tiers = [
              { y0: 0.16, y1: 0.52, tw: 1.0, col: '#1b5e36' },
              { y0: 0.38, y1: 0.76, tw: 0.8, col: '#227042' },
              { y0: 0.62, y1: 1.0, tw: 0.55, col: '#2a854f' }
            ];
            for (const t of tiers) {
              ctx.fillStyle = t.col;
              ctx.beginPath();
              ctx.moveTo(x, y - h * t.y1);
              ctx.lineTo(x - w * 0.5 * t.tw, y - h * t.y0);
              ctx.lineTo(x + w * 0.5 * t.tw, y - h * t.y0);
              ctx.closePath();
              ctx.fill();
            }
            break;
          }
          case 'house': {
            const w = s * 0.68;
            const h = s * 0.52;
            const walls = ['#f2e5d5', '#e4ecf2', '#f0dec6', '#dfe6dd'];
            const roofs = ['#8c3b2b', '#2b547e', '#4c5c4a', '#5b4238'];
            const v = sprite.variant || 0;
            ctx.fillStyle = walls[v % walls.length];
            ctx.fillRect(x - w / 2, y - h, w, h);
            // Pitched roof
            ctx.fillStyle = roofs[v % roofs.length];
            ctx.beginPath();
            ctx.moveTo(x - w * 0.58, y - h);
            ctx.lineTo(x, y - h * 1.38);
            ctx.lineTo(x + w * 0.58, y - h);
            ctx.closePath();
            ctx.fill();
            // Windows
            ctx.fillStyle = '#5382a1';
            ctx.fillRect(x - w * 0.32, y - h * 0.72, w * 0.22, h * 0.26);
            ctx.fillRect(x + w * 0.10, y - h * 0.72, w * 0.22, h * 0.26);
            break;
          }
          case 'shop': {
            const w = s * 0.75;
            const h = s * 0.62;
            ctx.fillStyle = '#ede8df';
            ctx.fillRect(x - w / 2, y - h, w, h);
            // Awning
            ctx.fillStyle = '#d9483b';
            ctx.fillRect(x - w * 0.53, y - h * 0.52, w * 1.06, h * 0.14);
            // Signboard
            ctx.fillStyle = '#ffca28';
            ctx.fillRect(x - w * 0.44, y - h * 0.94, w * 0.88, h * 0.22);
            // Storefront glass
            ctx.fillStyle = '#335a78';
            ctx.fillRect(x - w * 0.4, y - h * 0.36, w * 0.8, h * 0.36);
            break;
          }
          case 'conbini': {
            const w = s * 0.88;
            const h = s * 0.52;
            ctx.fillStyle = '#f8f9fa';
            ctx.fillRect(x - w / 2, y - h, w, h);
            // Iconic tri-color stripe
            ctx.fillStyle = '#ff6d00';
            ctx.fillRect(x - w / 2, y - h, w, h * 0.10);
            ctx.fillStyle = '#00a152';
            ctx.fillRect(x - w / 2, y - h * 0.90, w, h * 0.08);
            ctx.fillStyle = '#d50000';
            ctx.fillRect(x - w / 2, y - h * 0.82, w, h * 0.06);
            // Bright interior glass
            ctx.fillStyle = '#b3ecff';
            ctx.fillRect(x - w * 0.44, y - h * 0.58, w * 0.88, h * 0.54);
            break;
          }
          case 'building': {
            const w = s * 0.76;
            const h = s * (1.15 + ((sprite.variant || 0) % 3) * 0.35);
            const cols = ['#607082', '#737d8c', '#52657a', '#827770'];
            ctx.fillStyle = cols[(sprite.variant || 0) % cols.length];
            ctx.fillRect(x - w / 2, y - h, w, h);
            // Window grid
            ctx.fillStyle = '#ffe999';
            const rows = 5;
            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < 3; c++) {
                ctx.fillRect(
                  x - w * 0.38 + c * w * 0.28,
                  y - h * 0.88 + r * h * 0.16,
                  w * 0.18,
                  h * 0.09
                );
              }
            }
            break;
          }
          case 'highwayLight': {
            const h = s * 0.95;
            const w = Math.max(2, s * 0.035);
            const inward = sprite.offset > 0 ? -1 : 1;
            ctx.fillStyle = '#9aa6b5';
            ctx.fillRect(x - w / 2, y - h, w, h);
            ctx.fillRect(x, y - h, inward * s * 0.22, w * 1.1);
            ctx.fillStyle = '#ffdf73';
            ctx.fillRect(x + inward * s * 0.18 - w, y - h + w, w * 3, w * 1.4);
            break;
          }
          case 'highwayGantry': {
            // Overhead green highway sign arch spanning road!
            const halfSpan = roadW * scale * 1.16;
            const h = s * 0.85;
            const postW = Math.max(3, s * 0.06);
            ctx.fillStyle = '#8b99ab';
            ctx.fillRect(x - halfSpan, y - h, postW, h);
            ctx.fillRect(x + halfSpan - postW, y - h, postW, h);
            ctx.fillRect(x - halfSpan, y - h, halfSpan * 2, postW * 0.8);
            // Green highway board
            const boardW = halfSpan * 1.25;
            const boardH = s * 0.25;
            ctx.fillStyle = '#0f6b3a';
            ctx.fillRect(x - boardW / 2, y - h - boardH * 0.3, boardW, boardH);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.5, s * 0.015);
            ctx.strokeRect(x - boardW / 2 + 2, y - h - boardH * 0.3 + 2, boardW - 4, boardH - 4);
            if (boardH > 12) {
              ctx.fillStyle = '#ffffff';
              ctx.font = `bold ${Math.floor(boardH * 0.48)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillText(sprite.text || 'BAYSIDE EXPWY', x, y - h + boardH * 0.38);
            }
            break;
          }
          case 'ship': {
            const w = s * 1.3;
            const h = s * 0.45;
            ctx.fillStyle = '#b3342c';
            ctx.fillRect(x - w / 2, y - h * 0.35, w, h * 0.35);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x - w * 0.15, y - h * 0.85, w * 0.35, h * 0.5);
            ctx.fillStyle = '#2563eb';
            ctx.fillRect(x - w * 0.45, y - h * 0.6, w * 0.26, h * 0.25);
            break;
          }
          case 'chevron': {
            const w = s * 0.26;
            const h = s * 0.36;
            ctx.fillStyle = '#555';
            ctx.fillRect(x - w * 0.08, y - h * 0.55, w * 0.16, h * 0.55);
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(x - w / 2, y - h, w, h * 0.52);
            ctx.fillStyle = '#111';
            ctx.font = `900 ${Math.max(8, Math.floor(h * 0.42))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(sprite.dir > 0 ? '>>>' : '<<<', x, y - h * 0.62);
            break;
          }
          case 'mirror': {
            const h = s * 0.65;
            ctx.fillStyle = '#e69500';
            ctx.fillRect(x - s * 0.025, y - h, s * 0.05, h);
            ctx.fillStyle = '#ff6f00';
            ctx.beginPath();
            ctx.arc(x, y - h, s * 0.13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#d4f0ff';
            ctx.beginPath();
            ctx.arc(x, y - h, s * 0.095, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case 'speedSign': {
            const h = s * 0.65;
            const r = s * 0.17;
            ctx.fillStyle = '#9aa3ad';
            ctx.fillRect(x - s * 0.02, y - h, s * 0.04, h);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(x, y - h, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#e52525';
            ctx.lineWidth = Math.max(2, r * 0.25);
            ctx.stroke();
            if (r > 7) {
              ctx.fillStyle = '#123a8c';
              ctx.font = `900 ${Math.floor(r * 1.15)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(sprite.limit || 40), x, y - h + 1);
              ctx.textBaseline = 'alphabetic';
            }
            break;
          }
          case 'distanceSign': {
            const h = s * 0.62;
            const bw = s * 0.56;
            const bh = s * 0.22;
            ctx.fillStyle = '#8b939e';
            ctx.fillRect(x - s * 0.025, y - h, s * 0.05, h);
            ctx.fillStyle = '#1565c0';
            ctx.fillRect(x - bw / 2, y - h - bh * 0.4, bw, bh);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1, s * 0.014);
            ctx.strokeRect(x - bw / 2 + 1, y - h - bh * 0.4 + 1, bw - 2, bh - 2);
            if (bh > 11) {
              ctx.fillStyle = '#ffffff';
              ctx.font = `bold ${Math.floor(bh * 0.48)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillText(sprite.label, x, y - h + bh * 0.26);
            }
            break;
          }
          case 'policeCar': {
            const w = s * 0.46;
            const h = s * 0.34;
            // Japanese black-and-white panda patrol car!
            ctx.fillStyle = '#111318';
            ctx.fillRect(x - w / 2, y - h * 0.48, w, h * 0.44);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x - w * 0.44, y - h * 0.82, w * 0.88, h * 0.36);
            ctx.fillStyle = '#334e68';
            ctx.fillRect(x - w * 0.36, y - h * 0.78, w * 0.72, h * 0.22);
            // Steady glowing red siren bar (no rapid strobe)
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(x - w * 0.22, y - h * 0.96, w * 0.44, h * 0.14);
            if (w > 18) {
              ctx.fillStyle = 'rgba(239, 68, 68, 0.26)';
              ctx.beginPath();
              ctx.arc(x, y - h * 0.9, w * 0.30, 0, Math.PI * 2);
              ctx.fill();
            }
            break;
          }
          case 'goalGate': {
            const halfSpan = roadW * scale * 1.12;
            const h = s * 0.96;
            const postW = Math.max(4, s * 0.08);
            // Pillars
            ctx.fillStyle = '#d32f2f';
            ctx.fillRect(x - halfSpan, y - h, postW, h);
            ctx.fillRect(x + halfSpan - postW, y - h, postW, h);
            // Top banner
            const bannerH = s * 0.32;
            ctx.fillStyle = '#1a237e';
            ctx.fillRect(x - halfSpan, y - h - bannerH * 0.2, halfSpan * 2, bannerH);
            // Checkered trim
            const sq = Math.max(4, bannerH * 0.24);
            for (let cx = x - halfSpan; cx < x + halfSpan - sq; cx += sq * 2) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(cx, y - h - bannerH * 0.2, sq, sq);
              ctx.fillStyle = '#ffeb3b';
              ctx.fillRect(cx + sq, y - h - bannerH * 0.2, sq, sq);
            }
            if (bannerH > 14) {
              ctx.fillStyle = '#ffffff';
              ctx.font = `900 ${Math.floor(bannerH * 0.42)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillText(`★ GOAL: ${sprite.label} ★`, x, y - h + bannerH * 0.56);
            }
            break;
          }
        }
      });
    },

    // Draw dynamic hazards on the road
    drawHazard(ctx, hz, x, y, scale, roadW, clipY, time) {
      const s = scale * roadW;
      if (s < 4) return;

      withClip(ctx, clipY, () => {
        if (hz.kind === 'pedestrian') {
          const h = s * 0.36;
          const w = s * 0.16;
          const legSwing = hz.honked ? 0 : Math.sin(time * 18 + hz.id) * w * 0.25;
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(x, y, w * 0.65, w * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
          // Legs
          ctx.strokeStyle = '#1f2937';
          ctx.lineWidth = Math.max(2, w * 0.22);
          ctx.beginPath();
          ctx.moveTo(x - w * 0.14, y - h * 0.38);
          ctx.lineTo(x - w * 0.16 - legSwing, y);
          ctx.moveTo(x + w * 0.14, y - h * 0.38);
          ctx.lineTo(x + w * 0.16 + legSwing, y);
          ctx.stroke();
          // Body jacket
          const outfits = ['#ef4444', '#2563eb', '#f59e0b'];
          ctx.fillStyle = outfits[hz.variant % outfits.length];
          roundRect(ctx, x - w * 0.42, y - h * 0.76, w * 0.84, h * 0.42, 3);
          ctx.fill();
          // Head
          ctx.fillStyle = '#ffd6b0';
          ctx.beginPath();
          ctx.arc(x, y - h * 0.88, w * 0.32, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#222';
          ctx.beginPath();
          ctx.arc(x, y - h * 0.93, w * 0.30, Math.PI, Math.PI * 2);
          ctx.fill();

          // Overhead Alert "!" when darting out (steady clear icon)
          if (hz.triggered && !hz.honked && h > 16) {
            ctx.fillStyle = '#ff1744';
            ctx.beginPath();
            ctx.arc(x, y - h * 1.32, w * 0.60, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${Math.max(10, Math.floor(w * 0.95))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', x, y - h * 1.32);
            ctx.textBaseline = 'alphabetic';
          } else if (hz.honked && h > 16) {
            // Surprised stop icon
            ctx.fillStyle = '#ffeb3b';
            ctx.font = `900 ${Math.max(10, Math.floor(w * 0.85))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('ビクッ!', x, y - h * 1.15);
          }
          return;
        }

        if (hz.kind === 'bicycle') {
          const h = s * 0.38;
          const w = s * 0.19;
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(x, y, w * 0.7, w * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();
          // Rear wheel
          ctx.fillStyle = '#222';
          ctx.fillRect(x - w * 0.14, y - h * 0.42, w * 0.28, h * 0.42);
          // Frame & basket
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(x - w * 0.32, y - h * 0.55, w * 0.64, h * 0.12);
          // Rider
          ctx.fillStyle = '#16a34a';
          roundRect(ctx, x - w * 0.35, y - h * 0.85, w * 0.7, h * 0.38, 3);
          ctx.fill();
          // Helmet/head
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(x, y - h * 0.96, w * 0.28, 0, Math.PI * 2);
          ctx.fill();
          if (hz.warned && !hz.honked && h > 18) {
            ctx.fillStyle = '#ff9800';
            ctx.font = `900 ${Math.max(9, Math.floor(w * 0.75))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('ふらふら!', x, y - h * 1.18);
          }
          return;
        }

        if (hz.kind === 'construction') {
          const w = s * 0.54;
          const h = s * 0.24;
          // Yellow/black barricade
          ctx.fillStyle = '#ffca28';
          ctx.fillRect(x - w * 0.48, y - h * 0.72, w * 0.96, h * 0.36);
          ctx.fillStyle = '#1f2937';
          for (let i = -2; i <= 2; i++) {
            ctx.fillRect(x + i * w * 0.18 - w * 0.04, y - h * 0.72, w * 0.08, h * 0.36);
          }
          // Cones on both sides
          [-0.45, 0, 0.45].forEach(ox => {
            const cx = x + ox * w;
            ctx.fillStyle = '#ff3d00';
            ctx.beginPath();
            ctx.moveTo(cx, y - h);
            ctx.lineTo(cx - w * 0.11, y);
            ctx.lineTo(cx + w * 0.11, y);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx - w * 0.055, y - h * 0.55, w * 0.11, h * 0.16);
          });
          // Steady warning lamp
          ctx.fillStyle = '#ff5252';
          ctx.beginPath();
          ctx.arc(x, y - h * 1.08, Math.max(2, w * 0.08), 0, Math.PI * 2);
          ctx.fill();
          return;
        }

        if (hz.kind === 'bump') {
          // Road steel plate / speed bump / pothole
          const w = s * 0.58;
          const h = s * 0.09;
          ctx.fillStyle = '#2b2d30';
          ctx.fillRect(x - w / 2, y - h, w, h);
          ctx.fillStyle = '#facc15';
          for (let i = -2; i <= 2; i++) {
            ctx.fillRect(x + i * w * 0.19 - w * 0.05, y - h, w * 0.10, h * 0.6);
          }
          return;
        }

        if (hz.kind === 'parked') {
          const w = s * 0.44;
          const h = s * 0.38;
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.36)';
          ctx.fillRect(x - w * 0.52, y - h * 0.08, w * 1.04, h * 0.12);
          // Boxy white delivery van
          ctx.fillStyle = hz.variant === 0 ? '#e5e7eb' : '#94a3b8';
          roundRect(ctx, x - w / 2, y - h, w, h * 0.88, 4);
          ctx.fill();
          // Rear window
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x - w * 0.38, y - h * 0.88, w * 0.76, h * 0.32);
          // Tires
          ctx.fillStyle = '#111';
          ctx.fillRect(x - w * 0.46, y - h * 0.16, w * 0.2, h * 0.16);
          ctx.fillRect(x + w * 0.26, y - h * 0.16, w * 0.2, h * 0.16);
          // Gentle hazard lights
          const blink = Math.floor(time * 2) % 2 === 0;
          ctx.fillStyle = blink ? '#f59e0b' : '#b45309';
          ctx.fillRect(x - w * 0.44, y - h * 0.36, w * 0.16, h * 0.11);
          ctx.fillRect(x + w * 0.28, y - h * 0.36, w * 0.16, h * 0.11);
          return;
        }

        if (hz.kind === 'rival') {
          // Rival 4-ton battle truck!
          const w = s * 0.52;
          const h = s * 0.54;
          ctx.save();
          ctx.translate(x, y);
          if (hz.koSpin) {
            ctx.rotate(hz.koSpin);
          } else if (hz.hitFlash > 0) {
            ctx.rotate(Math.sin(time * 60) * 0.14);
          }

          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.fillRect(-w * 0.52, -h * 0.08, w * 1.04, h * 0.12);

          // Tires
          ctx.fillStyle = '#111';
          ctx.fillRect(-w * 0.48, -h * 0.2, w * 0.2, h * 0.2);
          ctx.fillRect(w * 0.28, -h * 0.2, w * 0.2, h * 0.2);

          // Aggressive dark-red / black / purple rival box body
          const rivalThemes = [
            { body: '#1f2430', stripe: '#ff1744', label: '黒龍急便' },
            { body: '#2b1b3d', stripe: '#ffd600', label: '雷神運送' },
            { body: '#2d1414', stripe: '#ff6d00', label: '爆走物流' }
          ];
          const theme = rivalThemes[(hz.variant || 0) % rivalThemes.length];
          ctx.fillStyle = hz.hitFlash > 0 ? '#ffffff' : theme.body;
          roundRect(ctx, -w / 2, -h, w, h * 0.84, 5);
          ctx.fill();
          ctx.strokeStyle = theme.stripe;
          ctx.lineWidth = Math.max(2, w * 0.04);
          roundRect(ctx, -w / 2, -h, w, h * 0.84, 5);
          ctx.stroke();

          // Racing stripe
          ctx.fillStyle = theme.stripe;
          ctx.fillRect(-w * 0.48, -h * 0.68, w * 0.96, h * 0.16);

          // Dekotora chrome roof lights (steady warm amber)
          ctx.fillStyle = '#ffca28';
          for (let li = -2; li <= 2; li++) {
            ctx.fillRect(li * w * 0.16 - w * 0.04, -h - h * 0.06, w * 0.08, h * 0.06);
          }

          // Rival company name
          if (w > 34) {
            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${Math.floor(w * 0.17)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(theme.label, 0, -h * 0.56);
          }

          // Tail lights
          ctx.fillStyle = '#ff1744';
          ctx.fillRect(-w * 0.44, -h * 0.30, w * 0.22, h * 0.09);
          ctx.fillRect(w * 0.22, -h * 0.30, w * 0.22, h * 0.09);

          // Rival HP Bar above truck (if alive)
          if (!hz.ko && w > 24) {
            const barW = w * 0.9;
            const barH = Math.max(4, h * 0.08);
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(-barW / 2, -h * 1.24, barW, barH);
            const hpPct = Math.max(0, hz.hp / hz.maxHp);
            ctx.fillStyle = hpPct > 0.5 ? '#ff9100' : '#ff1744';
            ctx.fillRect(-barW / 2 + 1, -h * 1.24 + 1, (barW - 2) * hpPct, barH - 2);
            ctx.fillStyle = '#fff';
            ctx.font = `900 ${Math.max(9, Math.floor(w * 0.16))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('RIVAL', 0, -h * 1.30);
          } else if (hz.ko && w > 20) {
            ctx.fillStyle = '#ffea00';
            ctx.font = `900 ${Math.max(12, Math.floor(w * 0.28))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('K.O.!!', 0, -h * 1.15);
          }

          ctx.restore();
          return;
        }

        if (hz.kind === 'car' || hz.kind === 'oncoming') {
          const isOncoming = hz.kind === 'oncoming';
          const isKei = hz.carType === 'keitruck';
          const isSport = hz.carType === 'sport';
          const w = s * (isKei ? 0.38 : isSport ? 0.46 : 0.42);
          const h = s * (isKei ? 0.36 : isSport ? 0.25 : 0.31);
          const col = isKei ? '#f1f5f9' : CAR_COLORS[(hz.colorIndex || 0) % CAR_COLORS.length];

          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.38)';
          ctx.fillRect(x - w * 0.52, y - h * 0.08, w * 1.04, h * 0.12);

          // Tires
          ctx.fillStyle = '#141414';
          ctx.fillRect(x - w * 0.46, y - h * 0.22, w * 0.19, h * 0.22);
          ctx.fillRect(x + w * 0.27, y - h * 0.22, w * 0.19, h * 0.22);

          // Lower body
          ctx.fillStyle = col;
          roundRect(ctx, x - w / 2, y - h * 0.58, w, h * 0.44, 4);
          ctx.fill();

          if (isKei && !isOncoming) {
            // Kei-truck cargo bed with cardboard boxes!
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(x - w * 0.44, y - h * 0.72, w * 0.88, h * 0.25);
            ctx.fillStyle = '#c08457';
            ctx.fillRect(x - w * 0.34, y - h * 0.94, w * 0.32, h * 0.26);
            ctx.fillStyle = '#a86b3e';
            ctx.fillRect(x + w * 0.02, y - h * 0.88, w * 0.30, h * 0.20);
          } else {
            // Upper cabin
            ctx.fillStyle = col;
            roundRect(ctx, x - w * 0.39, y - h, w * 0.78, h * 0.48, 4);
            ctx.fill();
            // Window
            ctx.fillStyle = isOncoming ? '#93c5fd' : '#1e293b';
            ctx.fillRect(x - w * 0.32, y - h * 0.90, w * 0.64, h * 0.30);
          }

          // Lights (Headlights for oncoming, Tail lights for same-dir)
          if (isOncoming) {
            ctx.fillStyle = '#fff9c4';
            ctx.fillRect(x - w * 0.44, y - h * 0.44, w * 0.18, h * 0.14);
            ctx.fillRect(x + w * 0.26, y - h * 0.44, w * 0.18, h * 0.14);
            if (w > 22) {
              ctx.fillStyle = 'rgba(255, 250, 190, 0.35)';
              ctx.beginPath();
              ctx.arc(x - w * 0.35, y - h * 0.37, w * 0.24, 0, Math.PI * 2);
              ctx.arc(x + w * 0.35, y - h * 0.37, w * 0.24, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(x - w * 0.44, y - h * 0.44, w * 0.18, h * 0.13);
            ctx.fillRect(x + w * 0.26, y - h * 0.44, w * 0.18, h * 0.13);
          }
        }
      });
    }
  };
})(window.TruckGame);
