// Senja di Dermaga — game state, casting, the fight, day cycle, sound.
// Aiming and reeling share one verb: hold. Hold to charge the cast, release
// to throw; hold to reel against a running fish, release before the line
// sings too tight. That single rhythm is the whole game.
(function () {
  'use strict';
  var SD = window.SD;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var params = new URLSearchParams(location.search);
  var seed = parseInt(params.get('seed') || '7', 10) || 7;
  var shot = params.get('shot') || '';
  var rng = SD.makeRng(seed);

  var G = {
    time: 0, day: 1, clock: 17.1, coins: 40, dayEarnings: 0,
    catches: [], targetFish: 10, tab: 'log',
    baitTier: 0, rodTier: 0,
    phase: 'aim',           // aim | charge | cast | wait | bite | fight | catch | dayend
    aim: 0.55,              // 0..1 across the zones
    power: 0, powerDir: 1,
    bobber: null, hook: null, hooked: null,
    tension: 0, stamina: 1, fishDist: 0, burst: 0, burstTimer: 2,
    waitTimer: 0, biteTimer: 0, approaching: null,
    message: '', messageTimer: 0, catchCard: null, cardTimer: 0,
    paused: false, help: false, muted: false, reelSpin: 0,
    particles: [], ripples: [], ambient: [], shake: 0, snapFlash: 0
  };
  SD.G = G;

  // ambient fish cruising the cross-section so the water always lives
  for (var i = 0; i < 11; i++) {
    var zone = i % 3;
    var pool = SD.SPECIES.filter(function (s) { return s.zone === zone; });
    G.ambient.push({
      sp: pool[Math.floor(rng() * pool.length)],
      x: 360 + rng() * 540, y: 440 + rng() * 270,
      dir: rng() < 0.5 ? 1 : -1, speed: 14 + rng() * 26,
      len: 44 + rng() * 46, phase: rng() * 9
    });
  }

  // ---- sound: tiny WebAudio blips ----------------------------------------
  var audio = null;
  function beep(freq, dur, type, vol, slide) {
    if (G.muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), gn = audio.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, audio.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, audio.currentTime + dur);
      gn.gain.setValueAtTime(vol || 0.12, audio.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(gn); gn.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* audio is decoration */ }
  }
  function splashSound(big) { beep(big ? 320 : 480, 0.22, 'sine', 0.14, 90); }
  function biteSound() { beep(880, 0.12, 'square', 0.08); setTimeout(function () { beep(1174, 0.16, 'square', 0.08); }, 110); }
  function catchSound() { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.22, 'triangle', 0.14); }, i * 110); }); }
  function snapSound() { beep(1400, 0.3, 'sawtooth', 0.1, 180); }

  function say(msg, secs) { G.message = msg; G.messageTimer = secs || 2.6; }
  function duskT() { return Math.max(0, Math.min(1, (G.clock - 17) / 4)); }
  function rod() { return SD.RODS[G.rodTier]; }

  function splash(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      G.particles.push({
        x: x + (rng() - 0.5) * 16, y: y,
        vx: (rng() - 0.5) * 130, vy: -60 - rng() * 150,
        life: 0.55 + rng() * 0.4, r: 2 + rng() * 3.4,
        color: color || 'rgba(200,240,250,0.95)'
      });
    }
    G.ripples.push({ x: x, y: SD.SURFACE + 3, r: 6, life: 1 });
  }

  // ---- flow ---------------------------------------------------------------
  function startCharge() {
    if (G.phase !== 'aim') return;
    G.phase = 'charge'; G.power = 0; G.powerDir = 1;
  }
  function releaseCast() {
    if (G.phase !== 'charge') return;
    // aim chooses the neighbourhood, power fine-tunes inside it
    var targetX = 350 + G.aim * 560 + (G.power - 0.55) * 130;
    targetX = Math.max(345, Math.min(918, targetX));
    G.bobber = { x: 470, y: 215, tx: targetX, ty: SD.SURFACE + 2, t: 0, fromX: 470, fromY: 215 };
    G.phase = 'cast';
    beep(600, 0.18, 'sine', 0.06, 1100);
    advanceClock(0.14);
  }
  function zoneOf(x) {
    for (var i = 0; i < SD.ZONES.length; i++) if (x < SD.ZONES[i].x1) return i;
    return 2;
  }
  function landBobber() {
    var z = zoneOf(G.bobber.tx);
    G.phase = 'wait';
    G.waitTimer = 1.6 + rng() * 3.2 - G.baitTier * 0.35;
    G.hookZone = z;
    splash(G.bobber.tx, SD.SURFACE, 16);
    splashSound(false);
    say('Kail di zona ' + SD.ZONES[z].name + ' — tunggu gigitan…', 2.2);
    // a curious fish swims over
    var sp = SD.pickSpecies(rng, z, G.baitTier, G.clock);
    G.approaching = { sp: sp, x: G.bobber.tx + (rng() < 0.5 ? -190 : 190), y: SD.SURFACE + 74 + rng() * 90, len: 62 + sp.rarity * 13 };
  }
  function startBite() {
    G.phase = 'bite';
    G.biteTimer = 0.95;
    splash(G.bobber.tx, SD.SURFACE, 22);
    biteSound();
  }
  function hookFish() {
    var sp = G.approaching.sp;
    var kg = SD.rollWeight(rng, sp);
    G.hooked = { sp: sp, kg: kg, x: G.bobber.tx, y: G.approaching.y, len: 74 + sp.rarity * 16 + kg * 3.2, wag: 0 };
    G.fishDist = 1;               // 1 = far, 0 = at the pier
    G.stamina = 0.55 + sp.strength * 0.45 + kg * 0.05;
    G.maxStamina = G.stamina;
    G.tension = 0.3;
    G.burst = 0; G.burstTimer = 1.1;
    G.phase = 'fight';
    splash(G.bobber.tx, SD.SURFACE, 26);
    say('Kena! ' + sp.name + ' melawan — TAHAN untuk gulung, LEPAS saat senar tegang!', 3);
  }
  function landFish() {
    var h = G.hooked;
    var value = SD.valueOf(h.sp, h.kg);
    var entry = { sp: h.sp, kg: h.kg, value: value };
    G.catches.push(entry);
    G.coins += value;
    G.dayEarnings += value;
    G.catchCard = entry;
    G.cardTimer = 3.4;
    G.phase = 'catch';
    G.hooked = null; G.bobber = null; G.approaching = null;
    splash(360, SD.SURFACE, 34, 'rgba(255,230,160,0.95)');
    catchSound();
    if (G.catches.length === G.targetFish) say('🎉 Target hari ini tercapai!', 3.4);
  }
  function loseFish(why) {
    if (why === 'snap') { snapSound(); G.snapFlash = 0.5; G.shake = 7; say('💥 Senar PUTUS! Ikan kabur… Lepas lebih awal saat merah.', 3.2); }
    else say('Ikan lepas… coba lagi.', 2.4);
    G.hooked = null; G.bobber = null; G.approaching = null;
    G.phase = 'aim'; G.tension = 0;
  }
  function advanceClock(hours) {
    G.clock += hours;
    if (G.clock >= 21 && G.phase !== 'dayend') endDay();
  }
  function endDay() {
    G.phase = 'dayend';
    G.hooked = null; G.bobber = null;
  }
  function nextDay() {
    G.day++; G.clock = 17.05; G.catches = []; G.dayEarnings = 0;
    G.targetFish = 9 + G.day;
    G.phase = 'aim'; G.tab = 'log';
    say('Hari ' + G.day + ' — target ' + G.targetFish + ' ikan. Selamat mancing!', 3.4);
  }

  function buy(kind, idx) {
    if (kind === 'bait') {
      if (idx <= G.baitTier) { G.baitTier = idx; say('Umpan: ' + SD.BAITS[idx].name, 1.8); return; }
      if (G.coins < SD.BAITS[idx].price) { say('Koin kurang untuk ' + SD.BAITS[idx].name + ' (🪙' + SD.BAITS[idx].price + ')', 2.2); beep(200, 0.15, 'square', 0.07); return; }
      G.coins -= SD.BAITS[idx].price; G.baitTier = idx;
      say('Umpan baru: ' + SD.BAITS[idx].name + '!', 2.4); catchSound();
    } else {
      if (idx <= G.rodTier) { G.rodTier = idx; say('Joran: ' + SD.RODS[idx].name, 1.8); return; }
      if (G.coins < SD.RODS[idx].price) { say('Koin kurang untuk ' + SD.RODS[idx].name + ' (🪙' + SD.RODS[idx].price + ')', 2.2); beep(200, 0.15, 'square', 0.07); return; }
      G.coins -= SD.RODS[idx].price; G.rodTier = idx;
      say('Joran baru: ' + SD.RODS[idx].name + '!', 2.4); catchSound();
    }
  }

  // ---- input --------------------------------------------------------------
  var holding = false;
  function press() {
    if (G.paused || G.help) return;
    if (G.phase === 'aim') startCharge();
    else if (G.phase === 'bite') hookFish();
    else if (G.phase === 'wait') { say('Terlalu cepat! Tunggu tanda !', 1.6); G.waitTimer += 0.8; }
    else if (G.phase === 'catch') { G.cardTimer = Math.min(G.cardTimer, 0.05); }
    else if (G.phase === 'dayend') nextDay();
    holding = true;
  }
  function release() {
    holding = false;
    if (G.phase === 'charge') releaseCast();
  }
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    var k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') { e.preventDefault(); press(); }
    else if (k === 'arrowleft' || k === 'a') G.aim = Math.max(0, G.aim - 0.09);
    else if (k === 'arrowright' || k === 'd') G.aim = Math.min(1, G.aim + 0.09);
    else if (k === 'tab') { e.preventDefault(); G.tab = G.tab === 'log' ? 'shop' : 'log'; }
    else if (k === 'l') G.tab = 'log';
    else if (k === 't') G.tab = 'shop';
    else if (k >= '1' && k <= '3') buy('bait', Number(k) - 1);
    else if (k >= '4' && k <= '6') buy('rod', Number(k) - 4);
    else if (k === 'm') { G.muted = !G.muted; say(G.muted ? 'Suara mati' : 'Suara hidup', 1.4); }
    else if (k === 'p') G.paused = !G.paused;
    else if (k === 'h') G.help = !G.help;
    else if (k === 'r') { G.clock = 17.05; G.catches = []; G.dayEarnings = 0; G.phase = 'aim'; G.hooked = null; G.bobber = null; say('Hari dimulai ulang.', 2); }
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === ' ' || e.key === 'Enter') release();
  });
  canvas.addEventListener('pointerdown', function (e) {
    var r = canvas.getBoundingClientRect();
    var x = (e.clientX - r.left) * (1280 / r.width);
    var y = (e.clientY - r.top) * (800 / r.height);
    if (x > 940) { // panel clicks: tabs + shop rows
      if (y > 342 && y < 382) { G.tab = x < 1106 ? 'log' : 'shop'; return; }
      if (G.tab === 'shop') {
        var rows = [408, 453, 498, 556, 601, 646];
        for (var i = 0; i < rows.length; i++) {
          if (y >= rows[i] && y <= rows[i] + 40) {
            if (i < 3) buy('bait', i); else buy('rod', i - 3);
            return;
          }
        }
      }
      return;
    }
    if (G.phase === 'aim') G.aim = Math.max(0, Math.min(1, (x - 350) / 560));
    press();
  });
  window.addEventListener('pointerup', release);

  // ---- update -------------------------------------------------------------
  function update(dt) {
    G.time += dt;
    if (G.messageTimer > 0) G.messageTimer -= dt;
    if (G.snapFlash > 0) G.snapFlash -= dt;
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 16);

    G.ambient.forEach(function (f) {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(G.time * 1.3 + f.phase) * 7 * dt;
      if (f.x > 920) f.dir = -1;
      if (f.x < 350) f.dir = 1;
    });
    G.particles = G.particles.filter(function (p) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
      return p.life > 0;
    });
    G.ripples = G.ripples.filter(function (r) { r.r += 46 * dt; r.life -= dt * 0.9; return r.life > 0; });

    if (G.phase === 'charge') {
      G.power += G.powerDir * dt * 1.15;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
    } else if (G.phase === 'cast' && G.bobber) {
      G.bobber.t += dt * 1.5;
      var t = Math.min(1, G.bobber.t);
      G.bobber.x = G.bobber.fromX + (G.bobber.tx - G.bobber.fromX) * t;
      G.bobber.y = G.bobber.fromY + (G.bobber.ty - G.bobber.fromY) * t - Math.sin(t * Math.PI) * 150;
      if (t >= 1) landBobber();
    } else if (G.phase === 'wait') {
      G.waitTimer -= dt;
      if (G.approaching) {
        var a = G.approaching;
        a.x += Math.sign(G.bobber.tx - a.x) * 62 * dt;
        a.y += Math.sign(SD.SURFACE + 66 - a.y) * 26 * dt;
      }
      if (G.waitTimer <= 0) startBite();
    } else if (G.phase === 'bite') {
      G.biteTimer -= dt;
      if (G.biteTimer <= 0) { say('Ketinggalan! Ikan pergi…', 2); G.bobber = null; G.approaching = null; G.phase = 'aim'; }
    } else if (G.phase === 'fight' && G.hooked) {
      updateFight(dt);
    } else if (G.phase === 'catch') {
      G.cardTimer -= dt;
      if (G.cardTimer <= 0) { G.catchCard = null; G.phase = G.clock >= 21 ? 'dayend' : 'aim'; if (G.phase === 'dayend') endDay(); }
    }
  }

  function updateFight(dt) {
    var h = G.hooked;
    // fish bursts: telegraphed runs that spike tension if you keep reeling
    G.burstTimer -= dt;
    if (G.burstTimer <= 0) {
      G.burst = G.burst > 0 ? 0 : (0.7 + rng() * 0.8);
      G.burstTimer = G.burst > 0 ? 0.9 + rng() * 0.9 : 1.2 + rng() * 1.4;
      if (G.burst > 0) splash(h.x, SD.SURFACE, 10);
    }
    var strength = h.sp.strength;
    if (holding) {
      G.reelSpin += dt * 14;
      G.tension += dt * (0.34 + G.burst * 0.55 * strength) / rod().tolerance;
      var gain = dt * 0.16 * rod().reel * (G.tension < 0.72 ? 1 : 0.45);
      G.fishDist = Math.max(0, G.fishDist - gain);
      if (G.tension > 0.25 && G.tension < 0.72) G.stamina -= dt * 0.16 * rod().reel;
      if (rng() < dt * 6) beep(1500 + rng() * 500, 0.03, 'square', 0.025);
    } else {
      G.tension -= dt * 0.85;
      G.fishDist = Math.min(1, G.fishDist + dt * 0.045 * strength * (0.5 + G.burst));
      G.stamina = Math.min(G.maxStamina, G.stamina + dt * 0.012);
    }
    G.tension = Math.max(0, Math.min(1.15, G.tension));
    if (G.tension >= 1) { loseFish('snap'); return; }
    // fish position: distance maps to x, depth shallows as it tires
    var targetX = 368 + G.fishDist * (G.bobber ? G.bobber.tx - 368 : 380);
    h.x += (targetX - h.x) * Math.min(1, dt * 3.2);
    var tired = 1 - G.stamina / G.maxStamina;
    h.y = SD.SURFACE + 58 + (1 - tired) * 120 + Math.sin(G.time * 3.1) * 12 - G.burst * 16;
    h.wag += dt * (7 + G.burst * 9);
    if (rng() < dt * (2 + G.burst * 7)) splash(h.x, SD.SURFACE, 5);
    if (G.fishDist <= 0.02 || G.stamina <= 0) landFish();
  }

  // ---- draw ---------------------------------------------------------------
  function draw() {
    var t = duskT();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 940, 800); ctx.clip(); // scene never spills into the panel
    if (G.shake > 0) ctx.translate((rng() - 0.5) * G.shake, (rng() - 0.5) * G.shake);
    SD.drawSky(ctx, t, G.time);
    SD.drawWater(ctx, t, G.time, G.phase === 'aim' || G.phase === 'charge' || G.phase === 'cast');

    // ambient fish (dimmer with depth, behind the action)
    G.ambient.forEach(function (f) {
      ctx.globalAlpha = 0.82;
      SD.drawFish(ctx, f.sp, f.x, f.y + Math.sin(G.time * 2 + f.phase) * 5, f.len, f.dir, G.time * 6 + f.phase);
      ctx.globalAlpha = 1;
    });

    // approaching / hooked fish, big and unmistakable
    if (G.approaching && (G.phase === 'wait' || G.phase === 'bite')) {
      var a = G.approaching;
      var dir = a.x < G.bobber.tx ? 1 : -1;
      SD.drawFish(ctx, a.sp, a.x, a.y, a.len, dir, G.time * 8);
    }
    if (G.hooked) {
      var h = G.hooked;
      // glow ring so the hooked fish pops at thumbnail size
      ctx.strokeStyle = 'rgba(255,213,79,' + (0.65 + Math.sin(G.time * 6) * 0.3) + ')';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(h.x, h.y, h.len * 0.72, h.len * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      SD.drawFish(ctx, h.sp, h.x, h.y, h.len, -1, h.wag, { tilt: Math.sin(G.time * 2.4) * 0.14 });
    }

    SD.drawPier(ctx, t, G.time);
    var bend = G.phase === 'fight' ? 0.25 + G.tension * 0.75 : G.phase === 'charge' ? G.power * 0.35 : 0.06;
    var tip = SD.drawAngler(ctx, t, G.time, rod().color, bend, G.reelSpin);

    drawLineAndBobber(tip);
    drawParticles();
    ctx.restore();

    if (G.snapFlash > 0) {
      ctx.fillStyle = 'rgba(255,80,60,' + G.snapFlash * 0.35 + ')';
      ctx.fillRect(0, 0, 940, 800);
    }

    drawHud();
    SD.drawPanel(ctx, G);
    if (G.phase === 'catch' && G.catchCard) drawCatchCard();
    if (G.phase === 'dayend') drawDayEnd();
    if (G.help) drawHelp();
    if (G.paused) overlayText('JEDA', 'Tekan P untuk lanjut');
  }

  function drawLineAndBobber(tip) {
    var target = null;
    if (G.hooked) target = { x: G.hooked.x - G.hooked.len * 0.42, y: G.hooked.y - 6 };
    else if (G.bobber) target = { x: G.bobber.x, y: G.bobber.y };
    if (!target) {
      // idle: short line dangling from the tip
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x + 14, tip.y + 52, tip.x + 8, tip.y + 92); ctx.stroke();
      bobberAt(tip.x + 8, tip.y + 98, 0);
      return;
    }
    var taut = G.phase === 'fight';
    ctx.strokeStyle = taut && G.tension > 0.78 ? '#ff5252' : 'rgba(255,255,255,0.92)';
    ctx.lineWidth = taut ? 3 : 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    if (taut) {
      var mx = (tip.x + target.x) / 2, my = (tip.y + target.y) / 2 + Math.sin(G.time * 40) * G.tension * 3;
      ctx.quadraticCurveTo(mx, my, target.x, target.y);
    } else {
      ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + 46, target.x, target.y);
    }
    ctx.stroke();
    if (G.bobber && !G.hooked) {
      var dip = G.phase === 'bite' ? 13 + Math.sin(G.time * 26) * 5 : Math.sin(G.time * 3.4) * 3;
      bobberAt(G.bobber.x, G.bobber.y + dip, dip);
      if (G.phase === 'bite') {
        ctx.fillStyle = '#ff5252';
        ctx.font = '900 64px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 7;
        var by = SD.SURFACE - 58 + Math.sin(G.time * 10) * 6;
        ctx.strokeText('!', G.bobber.x, by);
        ctx.fillText('!', G.bobber.x, by);
        banner('SEKARANG! Tekan SPACE / KLIK!', '#ff5252');
      }
    }
  }
  function bobberAt(x, y, dip) {
    ctx.fillStyle = '#e53935';
    ctx.beginPath(); ctx.arc(x, y, 11, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(x - 2, y - 22, 4, 12);
  }
  function drawParticles() {
    G.ripples.forEach(function (r) {
      ctx.strokeStyle = 'rgba(220,245,255,' + Math.max(0, r.life) * 0.8 + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    });
    G.particles.forEach(function (p) {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
  }

  function banner(text, color) {
    ctx.font = '800 30px system-ui, sans-serif';
    var w = ctx.measureText(text).width + 44;
    ctx.fillStyle = 'rgba(16,20,38,0.82)';
    SD.roundRect(ctx, 470 - w / 2, 26, w, 52, 14); ctx.fill();
    ctx.strokeStyle = color || '#ffb35c'; ctx.lineWidth = 2.5;
    SD.roundRect(ctx, 470 - w / 2, 26, w, 52, 14); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(text, 470, 62);
  }

  function drawHud() {
    if (G.phase === 'aim') {
      // aim marker on the water
      var ax = 350 + G.aim * 560;
      ctx.strokeStyle = 'rgba(255,213,79,0.95)'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(ax, SD.SURFACE + 4, 34 + Math.sin(G.time * 5) * 5, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(ax - 12, SD.SURFACE - 44); ctx.lineTo(ax + 12, SD.SURFACE - 44); ctx.lineTo(ax, SD.SURFACE - 24);
      ctx.closePath(); ctx.fill();
      banner('←→ pilih zona · TAHAN SPACE untuk lempar', '#ffb35c');
      hintLine();
    } else if (G.phase === 'charge') {
      banner('LEPAS untuk melempar!', '#ffd54f');
      // power bar
      var bx = 250, bw = 440, by = 134;
      ctx.fillStyle = 'rgba(10,14,30,0.85)';
      SD.roundRect(ctx, bx - 14, by - 34, bw + 28, 84, 14); ctx.fill();
      ctx.fillStyle = '#ffe9b8'; ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('KEKUATAN LEMPARAN', 470, by - 10);
      var grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      grad.addColorStop(0, '#81c784'); grad.addColorStop(0.55, '#ffd54f'); grad.addColorStop(1, '#ff7043');
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      SD.roundRect(ctx, bx, by, bw, 26, 13); ctx.fill();
      ctx.fillStyle = grad;
      if (G.power > 0.01) { SD.roundRect(ctx, bx, by, Math.max(26, bw * G.power), 26, 13); ctx.fill(); }
      // zone ticks
      ctx.fillStyle = '#fff'; ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText('DANGKAL', bx + bw * 0.16, by + 46);
      ctx.fillText('TENGAH', bx + bw * 0.5, by + 46);
      ctx.fillText('DALAM', bx + bw * 0.85, by + 46);
    } else if (G.phase === 'fight' && G.hooked) {
      drawFightHud();
    } else if (G.phase === 'wait') {
      banner('Menunggu gigitan… siap-siap!', '#7fb7c9');
    }
    if (G.messageTimer > 0 && G.message) {
      ctx.font = '700 21px system-ui, sans-serif';
      var w = Math.min(880, ctx.measureText(G.message).width + 40);
      ctx.fillStyle = 'rgba(16,20,38,0.85)';
      SD.roundRect(ctx, 470 - w / 2, 742, w, 44, 12); ctx.fill();
      ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'center';
      ctx.fillText(G.message, 470, 771);
    }
  }

  function hintLine() {
    var hour = G.clock;
    var hint = hour >= 19 ? '🌙 Malam: pari & hiu berkeliaran di DALAM.'
      : hour >= 18 ? '🌇 Senja memuncak: kakap & kerapu aktif di TENGAH.'
      : '☀️ Sore: kembung ramai di DANGKAL.';
    ctx.font = '700 18px system-ui, sans-serif';
    var w = ctx.measureText(hint).width + 36;
    ctx.fillStyle = 'rgba(16,20,38,0.78)';
    SD.roundRect(ctx, 470 - w / 2, 90, w, 38, 11); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(hint, 470, 115);
  }

  function drawFightHud() {
    var h = G.hooked;
    // tension meter — the heart of the fight, huge and zoned
    var bx = 170, bw = 600, by = 30;
    ctx.fillStyle = 'rgba(10,14,30,0.88)';
    SD.roundRect(ctx, bx - 18, by - 8, bw + 36, 118, 16); ctx.fill();
    ctx.strokeStyle = G.tension > 0.78 ? '#ff5252' : 'rgba(255,179,92,0.6)';
    ctx.lineWidth = 3;
    SD.roundRect(ctx, bx - 18, by - 8, bw + 36, 118, 16); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 21px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('⚔️ ' + h.sp.name + ' ' + h.kg.toFixed(1) + ' kg', bx, by + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = G.tension > 0.78 ? '#ff8a80' : '#ffe9b8';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(G.tension > 0.78 ? 'LEPAS!!' : holding ? 'TAHAN…' : 'TAHAN = GULUNG', bx + bw, by + 20);
    // zoned track
    var ty = by + 32, th = 26;
    ctx.fillStyle = '#43a047'; ctx.fillRect(bx, ty, bw * 0.55, th);
    ctx.fillStyle = '#fdd835'; ctx.fillRect(bx + bw * 0.55, ty, bw * 0.23, th);
    ctx.fillStyle = '#e53935'; ctx.fillRect(bx + bw * 0.78, ty, bw * 0.22, th);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
    ctx.strokeRect(bx, ty, bw, th);
    // needle
    var nx = bx + Math.min(1, G.tension) * bw;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(nx - 11, ty - 8); ctx.lineTo(nx + 11, ty - 8); ctx.lineTo(nx, ty + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 3.5, ty - 4, 7, th + 8);
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#10240f'; ctx.fillText('AMAN', bx + bw * 0.27, ty + 19);
    ctx.fillStyle = '#4a3a00'; ctx.fillText('HATI-HATI', bx + bw * 0.665, ty + 19);
    ctx.fillStyle = '#fff'; ctx.fillText('PUTUS!', bx + bw * 0.89, ty + 19);
    // fish stamina
    var sy = ty + th + 12;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    SD.roundRect(ctx, bx, sy, bw, 17, 8); ctx.fill();
    var sf = Math.max(0, G.stamina / G.maxStamina);
    ctx.fillStyle = sf > 0.4 ? '#4fc3f7' : '#ffb74d';
    if (sf > 0.01) { SD.roundRect(ctx, bx, sy, Math.max(17, bw * sf), 17, 8); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText('STAMINA IKAN', 470, sy + 14);
    if (G.burst > 0) {
      ctx.fillStyle = '#ff8a80'; ctx.font = '900 23px system-ui, sans-serif';
      ctx.fillText('💨 IKAN MENARIK KERAS!', 470, 178);
    }
  }

  function drawCatchCard() {
    var c = G.catchCard;
    ctx.fillStyle = 'rgba(8,10,26,0.45)';
    ctx.fillRect(0, 0, 940, 800);
    var cw = 520, ch = 400, cx = 470 - cw / 2, cy = 180;
    var pop = 1 + Math.sin(Math.min(1, (3.4 - G.cardTimer) * 3) * Math.PI) * 0.04;
    ctx.save();
    ctx.translate(470, cy + ch / 2); ctx.scale(pop, pop); ctx.translate(-470, -(cy + ch / 2));
    var g = ctx.createLinearGradient(cx, cy, cx, cy + ch);
    g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#ffe3b3');
    ctx.fillStyle = g;
    SD.roundRect(ctx, cx, cy, cw, ch, 24); ctx.fill();
    ctx.strokeStyle = c.sp.rarity >= 5 ? '#f6c945' : '#e08a1e';
    ctx.lineWidth = c.sp.rarity >= 5 ? 7 : 4;
    SD.roundRect(ctx, cx, cy, cw, ch, 24); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8a5a1e'; ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('🎉 DAPAT IKAN! 🎉', 470, cy + 46);
    // water window with the fish
    var wg = ctx.createLinearGradient(0, cy + 66, 0, cy + 216);
    wg.addColorStop(0, '#2e8296'); wg.addColorStop(1, '#0a3a5c');
    ctx.fillStyle = wg;
    SD.roundRect(ctx, cx + 36, cy + 66, cw - 72, 150, 16); ctx.fill();
    ctx.save();
    SD.roundRect(ctx, cx + 36, cy + 66, cw - 72, 150, 16); ctx.clip();
    SD.drawFish(ctx, c.sp, 470, cy + 141, 205, 1, G.time * 7);
    ctx.restore();
    ctx.fillStyle = '#3a2410'; ctx.font = '900 42px system-ui, sans-serif';
    ctx.fillText(c.sp.name, 470, cy + 268);
    ctx.fillStyle = '#e08a1e'; ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(SD.stars(c.sp.rarity), 470, cy + 306);
    ctx.fillStyle = '#3a2410'; ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('⚖️ ' + c.kg.toFixed(1) + ' kg    🪙 +' + c.value + ' koin', 470, cy + 350);
    ctx.fillStyle = 'rgba(58,36,16,0.75)'; ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(c.sp.blurb, 470, cy + 380);
    ctx.restore();
  }

  function drawDayEnd() {
    ctx.fillStyle = 'rgba(8,10,30,0.62)';
    ctx.fillRect(0, 0, 940, 800);
    var won = G.catches.length >= G.targetFish;
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#ffd54f' : '#ffe9b8';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillText(won ? '🌙 TARGET TERCAPAI!' : '🌙 Hari Berakhir', 470, 250);
    ctx.fillStyle = '#fff'; ctx.font = '700 28px system-ui, sans-serif';
    var totalKg = G.catches.reduce(function (a, c) { return a + c.kg; }, 0);
    ctx.fillText('Hari ' + G.day + ': ' + G.catches.length + '/' + G.targetFish + ' ikan · ' +
      totalKg.toFixed(1) + ' kg · 🪙 ' + G.dayEarnings + ' koin', 470, 308);
    var best = G.catches.slice().sort(function (a, b) { return b.value - a.value; })[0];
    if (best) {
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillText('Tangkapan terbaik: ' + best.sp.name + ' ' + best.kg.toFixed(1) + ' kg (🪙' + best.value + ')', 470, 352);
      SD.drawFish(ctx, best.sp, 470, 430, 210, 1, G.time * 6);
    }
    ctx.fillStyle = '#ffb35c'; ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('Tekan SPACE / KLIK untuk Hari ' + (G.day + 1), 470, 540);
  }

  function overlayText(title, sub) {
    ctx.fillStyle = 'rgba(8,10,26,0.55)';
    ctx.fillRect(0, 0, 940, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText(title, 470, 390);
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(sub, 470, 440);
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(8,10,26,0.72)';
    ctx.fillRect(0, 0, 940, 800);
    ctx.fillStyle = '#fff8e6';
    SD.roundRect(ctx, 150, 110, 640, 560, 22); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3a2410'; ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('Cara Main — Senja di Dermaga', 190, 168);
    ctx.font = '600 20px system-ui, sans-serif';
    var lines = [
      '1. ←→ / A D  — pilih zona: DANGKAL, TENGAH, DALAM.',
      '   Tiap zona punya spesiesnya sendiri.',
      '2. TAHAN SPACE / mouse — isi kekuatan, LEPAS untuk lempar.',
      '3. Tunggu tanda ! lalu tekan SPACE secepatnya.',
      '4. Saat melawan: TAHAN untuk menggulung, tapi awasi',
      '   meter tegangan. Di zona merah senar bisa PUTUS!',
      '   Lepas sebentar biar tegangan turun, lalu gulung lagi.',
      '5. Kumpulkan target ikan sebelum jam 21:00.',
      '6. Tab = Log/Toko. Tombol 1-6 beli umpan & joran.',
      '   Umpan mahal = ikan langka. Joran bagus = senar kuat.',
      '7. Makin malam, makin besar ikan di air dalam…',
      '',
      'P jeda · M suara · R ulangi hari · H tutup bantuan'
    ];
    lines.forEach(function (l, i) { ctx.fillText(l, 190, 216 + i * 33); });
  }

  // ---- screenshot staging -------------------------------------------------
  // Real mid-game states for the dossier shots: a believable evening already
  // in progress (7 catches logged, coins earned, target 7/10).
  function stageBase() {
    var pre = [
      ['kembung', 0.6], ['baronang', 1.1], ['kembung', 0.8], ['layur', 1.7],
      ['kakap', 3.2], ['baronang', 0.9], ['kakap', 2.4]
    ];
    G.catches = pre.map(function (p) {
      var sp = SD.SPECIES.filter(function (s) { return s.id === p[0]; })[0];
      return { sp: sp, kg: p[1], value: SD.valueOf(sp, p[1]) };
    });
    G.dayEarnings = G.catches.reduce(function (a, c) { return a + c.value; }, 0);
    G.coins = 40 + G.dayEarnings;
    G.targetFish = 10;
    G.baitTier = 1;
    G.rodTier = 1;
  }
  if (shot === 'fight') {
    stageBase();
    G.clock = 18.65; G.tab = 'log';
    var sp = SD.SPECIES.filter(function (s) { return s.id === 'kakap'; })[0];
    G.bobber = { x: 780, y: SD.SURFACE + 2, tx: 780, ty: SD.SURFACE + 2, t: 1 };
    G.hooked = { sp: sp, kg: 4.6, x: 752, y: SD.SURFACE + 128, len: 158, wag: 2.2 };
    G.fishDist = 0.82; G.tension = 0.68; G.burst = 1;
    G.maxStamina = 1.4; G.stamina = 0.86;
    G.phase = 'fight'; holding = true;
    say('Kena! Kakap Merah melawan — TAHAN untuk gulung, LEPAS saat senar tegang!', 9);
  } else if (shot === 'catch') {
    stageBase();
    var sp2 = SD.SPECIES.filter(function (s) { return s.id === 'kerapu'; })[0];
    var entry = { sp: sp2, kg: 6.8, value: SD.valueOf(sp2, 6.8) };
    G.catches.push(entry);
    G.coins += entry.value; G.dayEarnings += entry.value;
    G.catchCard = entry; G.cardTimer = 3.2;
    G.clock = 18.9; G.tab = 'log'; G.phase = 'catch';
  } else if (shot === 'log') {
    stageBase();
    G.clock = 19.6; G.tab = 'shop'; G.phase = 'aim'; G.aim = 0.78;
    say('Hasil hari ini 🪙 ' + G.dayEarnings + ' — upgrade joran sebelum gelap!', 9);
  } else if (shot === 'cast') {
    stageBase();
    G.clock = 17.55; G.tab = 'log'; G.phase = 'charge';
    G.aim = 0.72; G.power = 0.78; G.powerDir = 1;
  }

  // ---- loop ---------------------------------------------------------------
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!G.paused) {
      // staged shots hold their pose (only ambient motion continues)
      if (shot) { G.time += dt; G.ambient.forEach(function (f) { f.x += f.dir * f.speed * dt; if (f.x > 920) f.dir = -1; if (f.x < 350) f.dir = 1; }); }
      else update(dt);
    }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
