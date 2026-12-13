// Senja di Dermaga — scene painter: dusk sky, pier, cross-section water,
// visible fish. Everything is drawn in code; no image assets.
(function () {
  'use strict';
  var SD = window.SD;
  SD.SURFACE = 360;          // waterline y
  SD.SCENE_W = 940;          // scene width; panel takes the rest

  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) {
    return 'rgb(' + Math.round(lerp(c1[0], c2[0], t)) + ',' +
      Math.round(lerp(c1[1], c2[1], t)) + ',' + Math.round(lerp(c1[2], c2[2], t)) + ')';
  }
  SD.mix = mix;

  // t: 0 = golden dusk (17:00), 1 = night (21:00)
  SD.drawSky = function (ctx, t, time) {
    var g = ctx.createLinearGradient(0, 0, 0, SD.SURFACE);
    g.addColorStop(0, mix([64, 74, 138], [10, 14, 42], t));
    g.addColorStop(0.45, mix([196, 106, 120], [38, 36, 84], t));
    g.addColorStop(0.8, mix([247, 166, 90], [92, 58, 92], t));
    g.addColorStop(1, mix([255, 205, 130], [130, 84, 96], t));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SD.SCENE_W, SD.SURFACE);

    // stars fade in
    if (t > 0.25) {
      ctx.fillStyle = 'rgba(255,255,240,' + ((t - 0.25) * 1.1) + ')';
      for (var i = 0; i < 70; i++) {
        var sx = (i * 137.5) % SD.SCENE_W, sy = (i * 61.3) % 210;
        ctx.fillRect(sx, sy, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
      }
    }

    // sun sinking into the sea, with a halo
    var sunX = 690, sunY = lerp(268, 372, t);
    var halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    halo.addColorStop(0, 'rgba(255,190,90,' + (0.75 - t * 0.45) + ')');
    halo.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = mix([255, 214, 120], [244, 140, 90], t);
    ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 36, 0, Math.PI * 2); ctx.fill();

    // moon rises opposite
    if (t > 0.35) {
      ctx.fillStyle = 'rgba(240,244,255,' + Math.min(1, (t - 0.35) * 2) + ')';
      ctx.beginPath(); ctx.arc(150, lerp(150, 84, t), 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mix([64, 74, 138], [10, 14, 42], t);
      ctx.beginPath(); ctx.arc(162, lerp(142, 76, t), 21, 0, Math.PI * 2); ctx.fill();
    }

    // drifting clouds, lit from below
    for (var c = 0; c < 6; c++) {
      var cx = ((c * 230 + time * (4 + c)) % 1150) - 110;
      var cy = 52 + c * 38;
      ctx.fillStyle = 'rgba(' + (t > 0.5 ? '40,40,80' : '150,90,120') + ',0.55)';
      cloud(ctx, cx, cy, 1 + (c % 3) * 0.35);
      ctx.fillStyle = 'rgba(255,180,120,' + (0.35 - t * 0.25) + ')';
      cloud(ctx, cx, cy + 9, 1 + (c % 3) * 0.35);
    }

    // distant hills + lighthouse silhouette on the right headland
    ctx.fillStyle = mix([74, 62, 96], [16, 18, 44], t);
    ctx.beginPath();
    ctx.moveTo(430, SD.SURFACE);
    ctx.quadraticCurveTo(600, 268, 760, 318);
    ctx.quadraticCurveTo(860, 344, SD.SCENE_W, 330);
    ctx.lineTo(SD.SCENE_W, SD.SURFACE);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = mix([58, 50, 84], [12, 14, 38], t);
    ctx.beginPath();
    ctx.moveTo(0, SD.SURFACE);
    ctx.quadraticCurveTo(140, 300, 330, 344);
    ctx.lineTo(430, SD.SURFACE);
    ctx.closePath(); ctx.fill();

    // lighthouse with sweeping beam after dark
    var lx = 872, ly = 332;
    ctx.fillStyle = mix([240, 230, 220], [90, 92, 120], t);
    ctx.beginPath();
    ctx.moveTo(lx - 11, ly); ctx.lineTo(lx - 7, ly - 62); ctx.lineTo(lx + 7, ly - 62); ctx.lineTo(lx + 11, ly);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c1443c';
    ctx.fillRect(lx - 9, ly - 44, 18, 12);
    ctx.fillRect(lx - 8, ly - 22, 16, 11);
    ctx.fillStyle = '#2c2c3c';
    ctx.fillRect(lx - 9, ly - 72, 18, 11);
    ctx.beginPath(); ctx.moveTo(lx - 12, ly - 72); ctx.lineTo(lx, ly - 86); ctx.lineTo(lx + 12, ly - 72); ctx.closePath(); ctx.fill();
    var lampOn = 0.35 + t * 0.65;
    ctx.fillStyle = 'rgba(255,230,150,' + lampOn + ')';
    ctx.beginPath(); ctx.arc(lx, ly - 66, 5, 0, Math.PI * 2); ctx.fill();
    if (t > 0.3) {
      var ang = Math.sin(time * 0.35) * 0.5 + 2.75;
      var beam = ctx.createLinearGradient(lx, ly - 66, lx + Math.cos(ang) * 420, ly - 66 + Math.sin(ang) * 420);
      beam.addColorStop(0, 'rgba(255,235,170,' + (0.34 * t) + ')');
      beam.addColorStop(1, 'rgba(255,235,170,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 66);
      ctx.lineTo(lx + Math.cos(ang - 0.09) * 430, ly - 66 + Math.sin(ang - 0.09) * 430);
      ctx.lineTo(lx + Math.cos(ang + 0.09) * 430, ly - 66 + Math.sin(ang + 0.09) * 430);
      ctx.closePath(); ctx.fill();
    }

    // birds heading home
    ctx.strokeStyle = 'rgba(30,26,50,0.8)';
    ctx.lineWidth = 2.4;
    for (var b = 0; b < 5; b++) {
      var bx = 240 + b * 66 + Math.sin(time * 0.4 + b) * 14;
      var by = 96 + (b % 3) * 26 + Math.cos(time * 0.9 + b * 2) * 5;
      var flap = Math.sin(time * 7 + b * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by - flap); ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 13, by - flap);
      ctx.stroke();
    }
  };

  function cloud(ctx, x, y, s) {
    ctx.beginPath();
    ctx.ellipse(x, y, 62 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 38 * s, y + 5 * s, 40 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 42 * s, y + 4 * s, 44 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  SD.drawWater = function (ctx, t, time, showZones) {
    var g = ctx.createLinearGradient(0, SD.SURFACE, 0, 800);
    g.addColorStop(0, mix([46, 130, 150], [16, 52, 84], t));
    g.addColorStop(0.35, mix([24, 96, 128], [10, 36, 70], t));
    g.addColorStop(1, mix([8, 48, 84], [4, 18, 44], t));
    ctx.fillStyle = g;
    ctx.fillRect(0, SD.SURFACE, SD.SCENE_W, 800 - SD.SURFACE);

    // sun glitter path on the surface
    ctx.fillStyle = 'rgba(255,190,110,' + (0.5 - t * 0.32) + ')';
    for (var i = 0; i < 46; i++) {
      var gx = 690 + Math.sin(i * 12.9898) * (26 + i * 2.4);
      var gy = SD.SURFACE + 6 + i * 3.1;
      var w = 12 + ((i * 37) % 30);
      if (Math.sin(time * 3 + i * 1.7) > -0.2) ctx.fillRect(gx - w / 2, gy, w, 3);
    }

    // light rays slanting down
    ctx.fillStyle = 'rgba(255,220,160,' + (0.07 - t * 0.045) + ')';
    for (var r = 0; r < 5; r++) {
      var rx = 380 + r * 130 + Math.sin(time * 0.3 + r) * 12;
      ctx.beginPath();
      ctx.moveTo(rx, SD.SURFACE); ctx.lineTo(rx + 44, SD.SURFACE);
      ctx.lineTo(rx - 60, 800); ctx.lineTo(rx - 130, 800);
      ctx.closePath(); ctx.fill();
    }

    // sandy floor with rocks, coral and seaweed
    ctx.fillStyle = mix([96, 88, 70], [34, 40, 58], t);
    ctx.beginPath();
    ctx.moveTo(0, 800); ctx.lineTo(0, 764);
    ctx.quadraticCurveTo(240, 738, 470, 758);
    ctx.quadraticCurveTo(720, 778, SD.SCENE_W, 750);
    ctx.lineTo(SD.SCENE_W, 800);
    ctx.closePath(); ctx.fill();
    for (var k = 0; k < 14; k++) {
      var kx = 60 + k * 66 + ((k * 53) % 30);
      var ky = 762 + ((k * 29) % 22);
      ctx.fillStyle = mix([70, 74, 84], [26, 30, 48], t);
      ctx.beginPath(); ctx.ellipse(kx, ky, 22 + (k % 3) * 9, 11, 0, 0, Math.PI * 2); ctx.fill();
    }
    // coral fans
    var coralCols = ['#e07856', '#d95f8e', '#f2a65a'];
    for (var ci = 0; ci < 7; ci++) {
      var ccx = 120 + ci * 128, ccy = 758 + (ci % 2) * 14;
      ctx.strokeStyle = coralCols[ci % 3];
      ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (var br = -2; br <= 2; br++) {
        ctx.beginPath();
        ctx.moveTo(ccx, ccy);
        ctx.quadraticCurveTo(ccx + br * 9, ccy - 20, ccx + br * 15 + Math.sin(time + ci + br) * 2, ccy - 36 - Math.abs(2 - Math.abs(br)) * 7);
        ctx.stroke();
      }
    }
    // seaweed swaying
    ctx.strokeStyle = mix([46, 120, 84], [20, 64, 60], t);
    ctx.lineWidth = 5;
    for (var sw = 0; sw < 11; sw++) {
      var swx = 44 + sw * 88;
      ctx.beginPath(); ctx.moveTo(swx, 776);
      ctx.quadraticCurveTo(swx + Math.sin(time * 1.4 + sw) * 12, 730, swx + Math.sin(time * 1.4 + sw + 1) * 18, 692 - (sw % 3) * 16);
      ctx.stroke();
    }

    // zone markers while aiming
    if (showZones) {
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      SD.ZONES.forEach(function (z, i) {
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        if (i % 2 === 0) ctx.fillRect(z.x0, SD.SURFACE, z.x1 - z.x0, 800 - SD.SURFACE);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.setLineDash([6, 7]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(z.x0, SD.SURFACE); ctx.lineTo(z.x0, 790); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(6,30,48,0.72)';
        var label = z.name;
        var tw = ctx.measureText(label).width + 22;
        roundRect(ctx, (z.x0 + z.x1) / 2 - tw / 2, SD.SURFACE + 12, tw, 30, 8); ctx.fill();
        ctx.fillStyle = '#ffe9b8';
        ctx.fillText(label, (z.x0 + z.x1) / 2, SD.SURFACE + 33);
        ctx.font = '600 14px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillText(z.hint, (z.x0 + z.x1) / 2, SD.SURFACE + 62);
        ctx.font = '700 17px system-ui, sans-serif';
      });
    }

    // surface line + sparkles
    ctx.strokeStyle = 'rgba(255,240,210,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (var x = 0; x <= SD.SCENE_W; x += 14) {
      var y = SD.SURFACE + Math.sin(x * 0.045 + time * 2.6) * 2.4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  SD.roundRect = roundRect;

  // ---- fish painter -------------------------------------------------------
  // dir: 1 faces right, -1 faces left. len in px. wag: tail phase.
  SD.drawFish = function (ctx, sp, x, y, len, dir, wag, opts) {
    opts = opts || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    if (opts.tilt) ctx.rotate(opts.tilt);
    var h = len * (sp.shape === 'disc' ? 0.5 : sp.shape === 'ribbon' ? 0.18 : sp.shape === 'ray' ? 0.28 : sp.shape === 'stout' ? 0.42 : 0.33);
    var tailWag = Math.sin(wag) * len * 0.1;

    if (sp.shape === 'ray') {
      // wide wings flapping
      var flap = Math.sin(wag * 0.8) * len * 0.16;
      ctx.fillStyle = sp.body;
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.quadraticCurveTo(-len * 0.1, -h - flap, len * 0.34, -h * 0.25);
      ctx.quadraticCurveTo(len * 0.52, 0, len * 0.34, h * 0.3);
      ctx.quadraticCurveTo(-len * 0.1, h + flap * 0.6, -len * 0.5, 0);
      ctx.fill();
      ctx.fillStyle = sp.belly;
      ctx.beginPath(); ctx.ellipse(len * 0.05, h * 0.28, len * 0.3, h * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sp.fin; ctx.lineWidth = Math.max(2, len * 0.03); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-len * 0.48, 0);
      ctx.quadraticCurveTo(-len * 0.85, tailWag, -len * 1.05, tailWag * 1.6); ctx.stroke();
      ctx.fillStyle = sp.stripe;
      for (var d = 0; d < 6; d++) {
        ctx.beginPath();
        ctx.arc(-len * 0.25 + d * len * 0.11, -h * 0.3 + (d % 2) * h * 0.35, len * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // tail fin
      ctx.fillStyle = sp.fin;
      ctx.beginPath();
      ctx.moveTo(-len * 0.36, 0);
      ctx.lineTo(-len * 0.62, -h * 0.85 + tailWag);
      ctx.quadraticCurveTo(-len * 0.5, tailWag * 0.5, -len * 0.62, h * 0.85 + tailWag);
      ctx.closePath(); ctx.fill();
      // body
      var bg = ctx.createLinearGradient(0, -h, 0, h);
      bg.addColorStop(0, sp.body); bg.addColorStop(0.62, sp.body); bg.addColorStop(1, sp.belly);
      ctx.fillStyle = bg;
      ctx.beginPath();
      if (sp.shape === 'ribbon') {
        ctx.moveTo(-len * 0.5, tailWag * 0.6);
        ctx.quadraticCurveTo(0, -h, len * 0.42, -h * 0.4);
        ctx.quadraticCurveTo(len * 0.56, 0, len * 0.42, h * 0.5);
        ctx.quadraticCurveTo(0, h * 1.1, -len * 0.5, tailWag * 0.6 + h * 0.5);
      } else if (sp.shape === 'shark') {
        ctx.moveTo(-len * 0.42, 0);
        ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.3, -h * 0.55);
        ctx.quadraticCurveTo(len * 0.55, -h * 0.1, len * 0.52, h * 0.18);
        ctx.quadraticCurveTo(len * 0.2, h * 0.8, -len * 0.2, h * 0.55);
        ctx.quadraticCurveTo(-len * 0.4, h * 0.3, -len * 0.42, 0);
      } else {
        ctx.moveTo(-len * 0.42, 0);
        ctx.quadraticCurveTo(-len * 0.15, -h, len * 0.28, -h * 0.72);
        ctx.quadraticCurveTo(len * 0.52, -h * 0.25, len * 0.5, h * 0.15);
        ctx.quadraticCurveTo(len * 0.3, h * 0.85, -len * 0.1, h * 0.8);
        ctx.quadraticCurveTo(-len * 0.38, h * 0.5, -len * 0.42, 0);
      }
      ctx.closePath(); ctx.fill();
      // stripes / spots
      ctx.save(); ctx.clip();
      ctx.fillStyle = sp.stripe;
      if (sp.id === 'baronang' || sp.id === 'kerapu' || sp.id === 'emas') {
        for (var s = 0; s < 9; s++) {
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          ctx.arc(-len * 0.3 + (s % 3) * len * 0.24, -h * 0.45 + Math.floor(s / 3) * h * 0.5, len * 0.045, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else {
        for (var v = 0; v < 4; v++) {
          ctx.globalAlpha = 0.45;
          ctx.fillRect(-len * 0.28 + v * len * 0.19, -h, len * 0.07, h * 2);
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // dorsal fin
      ctx.fillStyle = sp.fin;
      ctx.beginPath();
      if (sp.shape === 'shark') {
        ctx.moveTo(-len * 0.05, -h * 0.72);
        ctx.quadraticCurveTo(len * 0.02, -h * 1.55, len * 0.14, -h * 0.6);
      } else {
        ctx.moveTo(-len * 0.28, -h * 0.62);
        ctx.quadraticCurveTo(0, -h * 1.25, len * 0.26, -h * 0.66);
        ctx.quadraticCurveTo(0, -h * 0.85, -len * 0.28, -h * 0.62);
      }
      ctx.closePath(); ctx.fill();
      // pectoral fin, paddling
      ctx.save();
      ctx.translate(len * 0.12, h * 0.3);
      ctx.rotate(Math.sin(wag * 1.4) * 0.5 + 0.4);
      ctx.fillStyle = sp.fin;
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(len * 0.07, 0, len * 0.09, h * 0.17, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
      // gill curve + mouth
      ctx.strokeStyle = 'rgba(20,30,40,0.4)'; ctx.lineWidth = Math.max(1.6, len * 0.02);
      ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.62, -1.1, 1.1); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(len * 0.5, h * 0.16);
      ctx.quadraticCurveTo(len * 0.42, h * 0.3, len * 0.36, h * 0.26);
      ctx.stroke();
      if (sp.shape === 'shark') { // teeth
        ctx.fillStyle = '#fff';
        for (var th = 0; th < 4; th++) {
          ctx.beginPath();
          var tx = len * (0.38 + th * 0.035);
          ctx.moveTo(tx, h * 0.3); ctx.lineTo(tx + len * 0.016, h * 0.3); ctx.lineTo(tx + len * 0.008, h * 0.44);
          ctx.closePath(); ctx.fill();
        }
      }
    }
    // eye (big, readable)
    var ex = sp.shape === 'ray' ? len * 0.3 : len * 0.36;
    var ey = sp.shape === 'ray' ? -h * 0.15 : -h * 0.28;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(3.5, len * 0.055), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202c';
    ctx.beginPath(); ctx.arc(ex + len * 0.018, ey, Math.max(2, len * 0.032), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex + len * 0.03, ey - len * 0.014, Math.max(1, len * 0.012), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  // ---- pier + angler ------------------------------------------------------
  SD.PIER_Y = 332;
  SD.drawPier = function (ctx, t, time) {
    // posts going into the water
    ctx.fillStyle = mix([74, 54, 40], [30, 26, 40], t);
    [36, 128, 220, 306].forEach(function (px) {
      ctx.fillRect(px, SD.PIER_Y, 20, 800 - SD.PIER_Y - 40);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(px + 3, SD.PIER_Y + 30, 4, 300);
      ctx.fillStyle = mix([74, 54, 40], [30, 26, 40], t);
    });
    // cross braces
    ctx.strokeStyle = mix([64, 46, 34], [26, 22, 36], t);
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(46, 470); ctx.lineTo(230, 640); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(230, 470); ctx.lineTo(46, 640); ctx.stroke();
    // deck planks
    for (var i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? mix([146, 104, 66], [70, 56, 62], t) : mix([164, 118, 74], [82, 64, 68], t);
      ctx.fillRect(i * 38, SD.PIER_Y - 14, 36, 16);
    }
    ctx.fillStyle = mix([110, 78, 50], [52, 44, 54], t);
    ctx.fillRect(0, SD.PIER_Y + 2, 344, 10);
    // rope railing
    ctx.strokeStyle = mix([120, 96, 64], [60, 52, 66], t);
    ctx.lineWidth = 4;
    [24, 116, 208].forEach(function (px) { ctx.fillStyle = mix([96, 70, 48], [44, 38, 54], t); ctx.fillRect(px, SD.PIER_Y - 66, 9, 54); });
    ctx.beginPath();
    ctx.moveTo(28, SD.PIER_Y - 62);
    ctx.quadraticCurveTo(74, SD.PIER_Y - 44, 120, SD.PIER_Y - 62);
    ctx.quadraticCurveTo(166, SD.PIER_Y - 44, 212, SD.PIER_Y - 62);
    ctx.stroke();
    // crates, bucket, coiled rope
    ctx.fillStyle = mix([150, 110, 70], [74, 60, 64], t);
    ctx.fillRect(52, SD.PIER_Y - 52, 52, 38);
    ctx.strokeStyle = mix([104, 74, 46], [50, 42, 52], t); ctx.lineWidth = 3;
    ctx.strokeRect(52, SD.PIER_Y - 52, 52, 38);
    ctx.beginPath(); ctx.moveTo(52, SD.PIER_Y - 52); ctx.lineTo(104, SD.PIER_Y - 14); ctx.stroke();
    ctx.fillStyle = '#3e7d99';
    ctx.beginPath();
    ctx.moveTo(128, SD.PIER_Y - 34); ctx.lineTo(162, SD.PIER_Y - 34); ctx.lineTo(157, SD.PIER_Y - 12); ctx.lineTo(133, SD.PIER_Y - 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(160,220,235,0.9)';
    ctx.beginPath(); ctx.ellipse(145, SD.PIER_Y - 34, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = mix([190, 160, 110], [96, 84, 84], t); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(292, SD.PIER_Y - 16, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(292, SD.PIER_Y - 20, 19, 5.5, 0, 0, Math.PI * 2); ctx.stroke();

    // lanterns on posts — glow grows as night falls
    [120, 212, 318].forEach(function (px, i) {
      var py = SD.PIER_Y - 96;
      ctx.fillStyle = mix([70, 52, 40], [32, 28, 44], t);
      ctx.fillRect(px - 4, py + 16, 8, 82);
      var flicker = 0.9 + Math.sin(time * 9 + i * 2.4) * 0.1;
      var glow = ctx.createRadialGradient(px, py, 4, px, py, 92);
      glow.addColorStop(0, 'rgba(255,196,96,' + (0.25 + t * 0.55) * flicker + ')');
      glow.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - 96, py - 96, 192, 192);
      ctx.fillStyle = '#2c2c3c';
      ctx.beginPath(); ctx.moveTo(px - 15, py - 12); ctx.lineTo(px, py - 26); ctx.lineTo(px + 15, py - 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,120,' + (0.75 + t * 0.25) + ')';
      roundRect(ctx, px - 11, py - 12, 22, 27, 5); ctx.fill();
      ctx.strokeStyle = '#2c2c3c'; ctx.lineWidth = 2.5;
      roundRect(ctx, px - 11, py - 12, 22, 27, 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py - 12); ctx.lineTo(px, py + 15); ctx.stroke();
    });
  };

  // Angler with rod. bend: 0 straight .. 1 fully loaded. Returns rod tip.
  SD.drawAngler = function (ctx, t, time, rodColor, bend, reelSpin) {
    var ax = 248, ay = SD.PIER_Y - 14; // feet on deck
    var bob = Math.sin(time * 1.8) * 1.6;
    var hipY = ay - 52 + bob, shY = ay - 96 + bob;
    // legs (shorts + sandals)
    ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax - 4, hipY); ctx.lineTo(ax - 14, ay - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 6, hipY); ctx.lineTo(ax + 20, ay - 4); ctx.stroke();
    ctx.fillStyle = '#33566b';
    ctx.beginPath(); ctx.ellipse(ax - 13, ay - 2, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ax + 22, ay - 2, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c96f3b'; // shorts
    roundRect(ctx, ax - 17, hipY - 16, 38, 30, 7); ctx.fill();
    // torso: striped shirt leaning into the fight
    var lean = bend * 14;
    ctx.save();
    ctx.translate(ax, hipY);
    ctx.rotate(lean * Math.PI / 180 * 0.55);
    ctx.fillStyle = '#2e7d8c';
    roundRect(ctx, -17, -52, 36, 54, 10); ctx.fill();
    ctx.fillStyle = '#f2e3c6';
    ctx.fillRect(-17, -40, 36, 8);
    ctx.fillRect(-17, -22, 36, 8);
    ctx.restore();
    var shX = ax + lean * 0.7, shY2 = shY + bend * 6;
    // head + cap
    ctx.fillStyle = '#a06a42';
    ctx.beginPath(); ctx.arc(shX + 3, shY2 - 20, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#20303c';
    ctx.beginPath(); ctx.arc(shX + 3, shY2 - 26, 16.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(shX + 12, shY2 - 29, 20, 5); // brim
    ctx.fillStyle = '#14202c';
    ctx.beginPath(); ctx.arc(shX + 12, shY2 - 19, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6d4426'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(shX + 11, shY2 - 11, 5, 0.2, 1.9); ctx.stroke();

    // rod: quadratic curve, tip pulled down by bend
    var handX = shX + 30, handY = shY2 + 26;
    var tipX = handX + 168 - bend * 34;
    var tipY = handY - 118 + bend * 74;
    var midX = handX + 92, midY = handY - 78 + bend * 30;
    ctx.strokeStyle = rodColor; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(handX - 22, handY + 13);
    ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(midX - 8, midY + 4);
    ctx.quadraticCurveTo((midX + tipX) / 2, (midY + tipY) / 2, tipX, tipY); ctx.stroke();
    // guides
    ctx.fillStyle = '#dfe6ea';
    [0.35, 0.58, 0.8, 1].forEach(function (u) {
      var gx = (1 - u) * (1 - u) * (handX - 22) + 2 * (1 - u) * u * midX + u * u * tipX;
      var gy = (1 - u) * (1 - u) * (handY + 13) + 2 * (1 - u) * u * midY + u * u * tipY;
      ctx.beginPath(); ctx.arc(gx, gy + 4, 3.2, 0, Math.PI * 2); ctx.fill();
    });
    // reel
    ctx.fillStyle = '#455a64';
    ctx.beginPath(); ctx.arc(handX - 2, handY + 18, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath(); ctx.arc(handX - 2, handY + 18, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#263238'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(handX - 2, handY + 18);
    ctx.lineTo(handX - 2 + Math.cos(reelSpin) * 13, handY + 18 + Math.sin(reelSpin) * 13);
    ctx.stroke();
    // arms to the rod
    ctx.strokeStyle = '#a06a42'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(shX + 8, shY2 + 8); ctx.quadraticCurveTo(shX + 26, shY2 + 30, handX + 6, handY - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(shX + 2, shY2 + 12); ctx.quadraticCurveTo(shX + 18, shY2 + 38, handX - 14, handY + 10); ctx.stroke();
    ctx.fillStyle = '#a06a42';
    ctx.beginPath(); ctx.arc(handX + 6, handY - 2, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(handX - 14, handY + 10, 6.5, 0, Math.PI * 2); ctx.fill();
    return { x: tipX, y: tipY };
  };
})();
