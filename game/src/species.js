// Senja di Dermaga — species, gear and seeded random.
// Original coastal species for an Indonesian pier at dusk. Each species has a
// distinct silhouette (body profile, tail, fin, snout) and palette so it reads
// instantly underwater and on the catch card, even shrunk to thumbnail size.
(function () {
  'use strict';
  var SD = window.SD = window.SD || {};

  // Seeded RNG (mulberry32) so ?seed=n reproduces a whole evening.
  SD.makeRng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // zone: 0 dangkal (shallow, near pier), 1 tengah, 2 dalam (deep, far right)
  // shape: body profile key used by the fish painter in ocean.js
  SD.SPECIES = [
    { id: 'kembung',  name: 'Kembung Senja',   zone: 0, rarity: 1, minKg: 0.2, maxKg: 0.9,  base: 8,   shape: 'sleek',  body: '#7fb7c9', belly: '#e8f3e9', fin: '#3e7d99', stripe: '#f2a65a', strength: 0.55, blurb: 'Gerombolan kecil di bawah dermaga.' },
    { id: 'baronang', name: 'Baronang',        zone: 0, rarity: 2, minKg: 0.4, maxKg: 1.6,  base: 16,  shape: 'disc',   body: '#c9b458', belly: '#f3ead0', fin: '#8a7a2e', stripe: '#5b4a1f', strength: 0.7,  blurb: 'Pipih, berbintik, suka rumput laut.' },
    { id: 'kakap',    name: 'Kakap Merah',     zone: 1, rarity: 3, minKg: 1.2, maxKg: 5.5,  base: 42,  shape: 'stout',  body: '#d95f4b', belly: '#f6c9a8', fin: '#a83a2c', stripe: '#f6c9a8', strength: 1.15, blurb: 'Penghuni karang, tarikannya berat.' },
    { id: 'layur',    name: 'Layur Perak',     zone: 1, rarity: 2, minKg: 0.6, maxKg: 2.8,  base: 26,  shape: 'ribbon', body: '#cfd8dc', belly: '#ffffff', fin: '#90a4ae', stripe: '#7fb7c9', strength: 0.85, blurb: 'Panjang seperti pita perak.' },
    { id: 'kerapu',   name: 'Kerapu Karang',   zone: 1, rarity: 4, minKg: 2.0, maxKg: 9.0,  base: 78,  shape: 'stout',  body: '#6d8f5a', belly: '#d8e2b8', fin: '#47603a', stripe: '#3c5231', strength: 1.45, blurb: 'Mulut besar, diam di celah karang.' },
    { id: 'tenggiri', name: 'Tenggiri',        zone: 2, rarity: 3, minKg: 1.8, maxKg: 8.0,  base: 64,  shape: 'sleek',  body: '#4a7fa5', belly: '#dcebf2', fin: '#2c5878', stripe: '#17384f', strength: 1.3,  blurb: 'Pemburu cepat di air dalam.' },
    { id: 'pari',     name: 'Pari Kecil',      zone: 2, rarity: 4, minKg: 2.5, maxKg: 11.0, base: 95,  shape: 'ray',    body: '#8d7bb8', belly: '#e6def5', fin: '#65548f', stripe: '#c9bdf0', strength: 1.55, blurb: 'Meluncur pelan di dasar pasir.' },
    { id: 'hiu',      name: 'Hiu Karang Mini', zone: 2, rarity: 5, minKg: 3.0, maxKg: 14.0, base: 160, shape: 'shark',  body: '#5b6b7a', belly: '#eef2f4', fin: '#3d4a56', stripe: '#2c3842', strength: 1.9,  blurb: 'Tamu langka saat langit menggelap.' },
    { id: 'emas',     name: 'Ikan Emas Dermaga', zone: 1, rarity: 5, minKg: 0.8, maxKg: 2.2, base: 300, shape: 'disc',  body: '#f6c945', belly: '#fff3c4', fin: '#e08a1e', stripe: '#fff3c4', strength: 1.25, blurb: 'Legenda dermaga. Sekali seumur senja.' }
  ];

  SD.BAITS = [
    { id: 'cacing', name: 'Cacing Laut',   price: 0,   rareBoost: 0,    desc: 'Umpan dasar, ikan umum.' },
    { id: 'udang',  name: 'Udang Segar',   price: 60,  rareBoost: 0.9,  desc: 'Ikan langka lebih sering.' },
    { id: 'cumi',   name: 'Cumi Berkilau', price: 180, rareBoost: 2.0,  desc: 'Penghuni dalam datang.' }
  ];

  SD.RODS = [
    { id: 'bambu',  name: 'Joran Bambu',   price: 0,   tolerance: 1.0,  reel: 1.0,  color: '#b0894f', desc: 'Lentur, mudah putus.' },
    { id: 'karbon', name: 'Joran Karbon',  price: 120, tolerance: 1.35, reel: 1.25, color: '#37474f', desc: 'Tegangan lebih aman.' },
    { id: 'senja',  name: 'Joran Senja',   price: 320, tolerance: 1.8,  reel: 1.55, color: '#c1443c', desc: 'Untuk hiu dan pari.' }
  ];

  SD.ZONES = [
    { name: 'DANGKAL', x0: 330, x1: 520, hint: 'Kembung & Baronang' },
    { name: 'TENGAH',  x0: 520, x1: 730, hint: 'Kakap, Layur, Kerapu' },
    { name: 'DALAM',   x0: 730, x1: 930, hint: 'Tenggiri, Pari, Hiu' }
  ];

  // Weighted pick for a zone; bait and late-evening hours lift rare species.
  SD.pickSpecies = function (rng, zone, baitTier, hour) {
    var pool = SD.SPECIES.filter(function (s) { return s.zone === zone; });
    if (zone === 1 && rng() < 0.05 + baitTier * 0.03) {
      return SD.SPECIES[8]; // Ikan Emas Dermaga only haunts the middle water
    }
    var weights = pool.map(function (s) {
      var w = Math.pow(0.42, s.rarity - 1);
      w *= 1 + baitTier * 0.55 * (s.rarity - 1);
      if (hour >= 19 && s.rarity >= 4) w *= 1.8; // predators wake after dark
      return w;
    });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var roll = rng() * total;
    for (var i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return pool[i];
    }
    return pool[0];
  };

  SD.rollWeight = function (rng, sp) {
    var t = Math.pow(rng(), 1.6); // most fish modest, a few are trophies
    return Math.round((sp.minKg + (sp.maxKg - sp.minKg) * t) * 10) / 10;
  };

  SD.valueOf = function (sp, kg) {
    return Math.max(3, Math.round(sp.base * (0.55 + kg / sp.maxKg)));
  };

  SD.stars = function (rarity) {
    var s = '';
    for (var i = 0; i < 5; i++) s += i < rarity ? '★' : '☆';
    return s;
  };
})();
