// Senja di Dermaga — right-hand panel: title, clock, coins, big catch counter,
// daily target, catch log / shop tabs, controls. Always visible so every
// screenshot shows the haul and progress.
(function () {
  'use strict';
  var SD = window.SD;
  var PX = 940, PW = 340;

  function rr(ctx, x, y, w, h, r) { SD.roundRect(ctx, x, y, w, h, r); }

  SD.drawPanel = function (ctx, G) {
    // warm wooden board
    var g = ctx.createLinearGradient(PX, 0, PX + PW, 0);
    g.addColorStop(0, '#3a2a3f');
    g.addColorStop(1, '#2a1f33');
    ctx.fillStyle = g;
    ctx.fillRect(PX, 0, PW, 800);
    ctx.fillStyle = 'rgba(255,190,110,0.16)';
    ctx.fillRect(PX, 0, 3, 800);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (var i = 1; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(PX + i * 57, 0); ctx.lineTo(PX + i * 57, 800); ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb35c';
    ctx.font = '800 31px system-ui, sans-serif';
    ctx.fillText('SENJA DI', PX + PW / 2, 42);
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText('DERMAGA', PX + PW / 2, 82);
    ctx.fillStyle = 'rgba(255,233,184,0.75)';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('mancing santai sampai malam', PX + PW / 2, 106);

    // day + clock + coins row
    var hour = Math.floor(G.clock), min = Math.floor((G.clock - hour) * 60);
    var clock = (hour < 10 ? '0' : '') + hour + ':' + (min < 10 ? '0' : '') + min;
    pill(ctx, PX + 18, 120, 146, 'Hari ' + G.day + '  ·  ' + clock, '#ffe9b8');
    pill(ctx, PX + 176, 120, 146, '🪙 ' + G.coins + ' koin', '#ffd54f');

    // big catch counter
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, PX + 18, 166, PW - 36, 74, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,179,92,0.55)'; ctx.lineWidth = 2;
    rr(ctx, PX + 18, 166, PW - 36, 74, 14); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '800 37px system-ui, sans-serif';
    ctx.fillText('🎣 Tangkapan: ' + G.catches.length, PX + PW / 2, 216);

    // daily target
    var target = G.targetFish;
    var done = Math.min(G.catches.length, target);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('Target hari ini: ' + done + '/' + target + ' ikan', PX + 20, 272);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, PX + 18, 282, PW - 36, 20, 10); ctx.fill();
    var frac = target ? done / target : 0;
    if (frac > 0) {
      var bg = ctx.createLinearGradient(PX + 18, 0, PX + PW - 18, 0);
      bg.addColorStop(0, '#f2a65a'); bg.addColorStop(1, '#ffd54f');
      ctx.fillStyle = bg;
      rr(ctx, PX + 18, 282, Math.max(20, (PW - 36) * frac), 20, 10); ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('Hasil hari ini: 🪙 ' + G.dayEarnings + ' koin', PX + PW / 2, 326);

    // tabs
    tab(ctx, PX + 18, 342, 148, '📋 Log', G.tab === 'log');
    tab(ctx, PX + 174, 342, 148, '🛒 Toko', G.tab === 'shop');

    if (G.tab === 'log') drawLog(ctx, G);
    else drawShop(ctx, G);

    // controls hint
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, PX + 14, 716, PW - 28, 72, 12); ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 15.5px system-ui, sans-serif';
    ctx.fillText('TAHAN SPACE = lempar / gulung', PX + PW / 2, 742);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillText('←→ bidik · Tab toko · H bantuan · M suara', PX + PW / 2, 766);
  };

  function pill(ctx, x, y, w, text, color) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    rr(ctx, x, y, w, 36, 18); ctx.fill();
    ctx.fillStyle = color;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, x + w / 2, y + 24);
  }

  function tab(ctx, x, y, w, text, active) {
    ctx.fillStyle = active ? '#f2a65a' : 'rgba(255,255,255,0.12)';
    rr(ctx, x, y, w, 40, 11); ctx.fill();
    ctx.fillStyle = active ? '#3a2410' : '#ffe9b8';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, x + w / 2, y + 27);
  }

  function drawLog(ctx, G) {
    var y = 404;
    if (G.catches.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Belum ada tangkapan.', PX + PW / 2, y + 40);
      ctx.fillText('Lempar kailmu ke air!', PX + PW / 2, y + 70);
      return;
    }
    var rows = G.catches.slice(-7).reverse();
    rows.forEach(function (c, i) {
      var ry = y + i * 40;
      ctx.fillStyle = i === 0 ? 'rgba(255,213,79,0.18)' : 'rgba(255,255,255,0.06)';
      rr(ctx, PX + 16, ry, PW - 32, 37, 9); ctx.fill();
      // species color dot + mini fish
      SD.drawFish(ctx, c.sp, PX + 44, ry + 19, 34, 1, G.time * 6 + i);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff';
      ctx.font = '700 16.5px system-ui, sans-serif';
      ctx.fillText(c.sp.name, PX + 70, ry + 24);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe9b8';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(c.kg.toFixed(1) + ' kg · 🪙' + c.value, PX + PW - 26, ry + 24);
    });
    var totalKg = G.catches.reduce(function (a, c) { return a + c.kg; }, 0);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd54f';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('Total: ' + totalKg.toFixed(1) + ' kg · 🪙 ' + G.dayEarnings, PX + PW / 2, 404 + 7 * 40 + 14);
  }

  function drawShop(ctx, G) {
    var y = 398;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb35c';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('UMPAN (tombol 1-3)', PX + 20, y);
    y += 10;
    SD.BAITS.forEach(function (b, i) {
      y = shopRow(ctx, G, y, b.name, b.desc, b.price, G.baitTier === i, G.baitTier > i, String(i + 1));
    });
    y += 8;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb35c';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('JORAN (tombol 4-6)', PX + 20, y);
    y += 10;
    SD.RODS.forEach(function (r, i) {
      y = shopRow(ctx, G, y, r.name, r.desc, r.price, G.rodTier === i, G.rodTier > i, String(i + 4), r.color);
    });
  }

  function shopRow(ctx, G, y, name, desc, price, owned, passed, key, swatch) {
    ctx.fillStyle = owned ? 'rgba(129,199,132,0.22)' : 'rgba(255,255,255,0.07)';
    rr(ctx, PX + 16, y, PW - 32, 40, 9); ctx.fill();
    if (owned) { ctx.strokeStyle = '#81c784'; ctx.lineWidth = 2; rr(ctx, PX + 16, y, PW - 32, 40, 9); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(ctx, PX + 24, y + 8, 24, 24, 6); ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(key, PX + 36, y + 26);
    if (swatch) {
      ctx.strokeStyle = swatch; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(PX + 56, y + 30); ctx.lineTo(PX + 84, y + 12); ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = '700 16.5px system-ui, sans-serif';
    ctx.fillText(name, PX + (swatch ? 92 : 58), y + 19);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 13.5px system-ui, sans-serif';
    ctx.fillText(desc, PX + (swatch ? 92 : 58), y + 35);
    ctx.textAlign = 'right';
    if (owned) {
      ctx.fillStyle = '#a5d6a7'; ctx.font = '800 16px system-ui, sans-serif';
      ctx.fillText('DIPAKAI ✓', PX + PW - 26, y + 26);
    } else if (passed) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText('punya', PX + PW - 26, y + 26);
    } else {
      ctx.fillStyle = G.coins >= price ? '#ffd54f' : '#ef9a9a';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillText('🪙 ' + price, PX + PW - 26, y + 26);
    }
    return y + 45;
  }
})();
