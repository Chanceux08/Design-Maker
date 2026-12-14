// Design Maker core: body-part kit, word matcher, Wikipedia lookup, hand-back formats.
// No DOM here, so it runs in the page and in Node tests. Output = story-video-studio "designs" format:
// unit shapes (box/cyl/sphere/cone/card) centred on pos, z up, -y = front, a character is ~2.2 tall.
var DM = (function () {
  'use strict';

  var DEFAULT_RECIPE = {
    head: 'human', body: 'human', build: 'normal', legs: 'human', arms: 'human', wings: 'none',
    extras: ['hair', 'clothes'], height: 2.2, half: false, float: false,
    colors: { skin: '#f1d3b6', fur: '#4a3424', cloth: '#4a80e0', pants: '#3a4058', eyes: '#1a1a22' }
  };
  var CHOICES = {
    head: ['human', 'horse', 'dog', 'bird', 'carabao', 'pig', 'cat', 'snake', 'skull'],
    body: ['human', 'quad', 'bird', 'fish', 'snake'],
    build: ['thin', 'normal', 'muscular'],
    legs: ['human', 'horse', 'bird', 'none', 'fishtail', 'snaketail'],
    arms: ['human', 'long', 'claws', 'none'],
    wings: ['none', 'bat', 'bird'],
    extras: ['hair', 'longhair', 'horns', 'mane', 'fangs', 'glow_eyes', 'tail_horse', 'tail_devil', 'tail_lizard', 'cape', 'cigar', 'halo', 'clothes']
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function shade(hex, f) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h.slice(0, 6), 16);
    if (isNaN(n)) return hex;
    var c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); });
    return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  function fullRecipe(r) {
    var o = clone(DEFAULT_RECIPE);
    r = r || {};
    for (var k in r) if (k !== 'colors') o[k] = clone(r[k]);
    for (var c in (r.colors || {})) o.colors[c] = r.colors[c];
    return o;
  }

  // ------------------------------------------------------------------ the kit
  function Builder() { this.parts = []; this.groups = {}; }
  Builder.prototype.add = function (id, shape, pos, size, color, o) {
    var p = { id: id, shape: shape, pos: pos, size: size, color: color };
    for (var k in (o || {})) p[k] = o[k];
    this.parts.push(p);
    return p;
  };
  Builder.prototype.group = function (name, pivot, anim) { this.groups[name] = { pivot: pivot, anim: anim }; };

  // head builders: (b, hz = head centre z, s = head size, R = recipe, front y offset)
  function eyes(b, x, y, z, s, R, id) {
    var glow = R.extras.indexOf('glow_eyes') >= 0;
    b.add(id || 'head.eye', 'sphere', [x, y, z], [0.1 * s, 0.05 * s, 0.11 * s], glow ? (R.colors.eyes === '#1a1a22' ? '#ff3a2a' : R.colors.eyes) : R.colors.eyes,
      glow ? { glow: true, mirror: true } : { mirror: true });
  }
  var HEADS = {
    human: function (b, hz, s, R) {
      b.add('head.skull', 'box', [0, 0, hz], [0.56 * s, 0.52 * s, 0.56 * s], R.colors.skin);
      eyes(b, 0.12 * s, -0.27 * s, hz + 0.04 * s, s, R);
      b.add('head.nose', 'box', [0, -0.28 * s, hz - 0.04 * s], [0.07 * s, 0.06 * s, 0.09 * s], shade(R.colors.skin, 0.85));
      b.add('head.mouth', 'box', [0, -0.265 * s, hz - 0.15 * s], [0.18 * s, 0.02 * s, 0.035 * s], '#5a2a2a');
      b.add('head.ear', 'box', [0.29 * s, 0, hz], [0.05 * s, 0.12 * s, 0.16 * s], shade(R.colors.skin, 0.9), { mirror: true });
      return { top: hz + 0.28 * s, mouth: [0, -0.27 * s, hz - 0.15 * s], back: 0.26 * s };
    },
    horse: function (b, hz, s, R) {
      var c = R.colors.fur;
      b.add('head.skull', 'box', [0, 0.04 * s, hz + 0.05 * s], [0.44 * s, 0.5 * s, 0.46 * s], c);
      b.add('head.snout', 'box', [0, -0.42 * s, hz - 0.12 * s], [0.34 * s, 0.56 * s, 0.3 * s], c, { rot: [0, -18, 0] });
      b.add('head.muzzle', 'box', [0, -0.68 * s, hz - 0.22 * s], [0.32 * s, 0.12 * s, 0.24 * s], shade(c, 0.8));
      b.add('head.nostril', 'sphere', [0.08 * s, -0.74 * s, hz - 0.18 * s], [0.06 * s, 0.03 * s, 0.05 * s], '#111', { mirror: true });
      eyes(b, 0.21 * s, -0.08 * s, hz + 0.12 * s, s, R);
      b.add('head.ear', 'cone', [0.14 * s, 0.12 * s, hz + 0.38 * s], [0.12 * s, 0.08 * s, 0.24 * s], c, { mirror: true, rot: [0, 0, -12] });
      return { top: hz + 0.3 * s, mouth: [0, -0.74 * s, hz - 0.3 * s], back: 0.3 * s, mane: true };
    },
    dog: function (b, hz, s, R) {
      var c = R.colors.fur;
      b.add('head.skull', 'box', [0, 0.02 * s, hz], [0.5 * s, 0.46 * s, 0.46 * s], c);
      b.add('head.snout', 'box', [0, -0.34 * s, hz - 0.1 * s], [0.28 * s, 0.32 * s, 0.22 * s], shade(c, 0.92));
      b.add('head.nose', 'sphere', [0, -0.5 * s, hz - 0.03 * s], [0.12 * s, 0.06 * s, 0.09 * s], '#111');
      eyes(b, 0.13 * s, -0.24 * s, hz + 0.08 * s, s, R);
      b.add('head.ear', 'cone', [0.18 * s, 0.04 * s, hz + 0.33 * s], [0.16 * s, 0.1 * s, 0.26 * s], shade(c, 0.85), { mirror: true });
      return { top: hz + 0.25 * s, mouth: [0, -0.48 * s, hz - 0.2 * s], back: 0.25 * s };
    },
    bird: function (b, hz, s, R) {
      var c = R.colors.fur;
      b.add('head.skull', 'sphere', [0, 0, hz], [0.5 * s, 0.5 * s, 0.5 * s], c);
      b.add('head.beak', 'cone', [0, -0.34 * s, hz - 0.04 * s], [0.16 * s, 0.14 * s, 0.32 * s], '#f0a020', { rot: [0, 90, 0] });
      eyes(b, 0.13 * s, -0.2 * s, hz + 0.07 * s, s, R);
      return { top: hz + 0.25 * s, mouth: [0, -0.4 * s, hz - 0.08 * s], back: 0.25 * s };
    },
    carabao: function (b, hz, s, R) {
      var c = R.colors.fur;
      b.add('head.skull', 'box', [0, 0, hz], [0.52 * s, 0.5 * s, 0.48 * s], c);
      b.add('head.snout', 'box', [0, -0.32 * s, hz - 0.1 * s], [0.38 * s, 0.18 * s, 0.26 * s], shade(c, 0.82));
      b.add('head.nostril', 'sphere', [0.08 * s, -0.42 * s, hz - 0.06 * s], [0.05 * s, 0.02 * s, 0.05 * s], '#111', { mirror: true });
      eyes(b, 0.16 * s, -0.26 * s, hz + 0.08 * s, s, R);
      b.add('head.horn', 'cone', [0.36 * s, 0, hz + 0.24 * s], [0.13 * s, 0.13 * s, 0.52 * s], '#d8d0c0', { mirror: true, rot: [0, 0, -70] });
      b.add('head.ear', 'box', [0.31 * s, 0.02 * s, hz + 0.06 * s], [0.18 * s, 0.06 * s, 0.1 * s], shade(c, 0.85), { mirror: true });
      return { top: hz + 0.25 * s, mouth: [0, -0.4 * s, hz - 0.2 * s], back: 0.25 * s };
    },
    pig: function (b, hz, s, R) {
      var c = R.colors.fur;
      b.add('head.skull', 'box', [0, 0, hz], [0.52 * s, 0.48 * s, 0.48 * s], c);
      b.add('head.snout', 'cyl', [0, -0.29 * s, hz - 0.06 * s], [0.24 * s, 0.24 * s, 0.12 * s], shade(c, 0.86), { rot: [0, 90, 0] });
      b.add('head.nostril', 'sphere', [0.05 * s, -0.355 * s, hz - 0.06 * s], [0.04 * s, 0.02 * s, 0.06 * s], '#5a2a30', { mirror: true });
      eyes(b, 0.14 * s, -0.25 * s, hz + 0.1 * s, s, R);
      b.add('head.ear', 'cone', [0.2 * s, 0, hz + 0.3 * s], [0.18 * s, 0.08 * s, 0.2 * s], shade(c, 0.9), { mirror: true, rot: [0, -30, -20] });
      return { top: hz + 0.25 * s, mouth: [0, -0.3 * s, hz - 0.2 * s], back: 0.25 * s };
    },
    cat: function (b, hz, s, R) {
      var c = R.colors.fur;
      b.add('head.skull', 'box', [0, 0, hz], [0.52 * s, 0.44 * s, 0.44 * s], c);
      b.add('head.snout', 'box', [0, -0.25 * s, hz - 0.1 * s], [0.22 * s, 0.1 * s, 0.14 * s], shade(c, 1.15));
      b.add('head.nose', 'sphere', [0, -0.3 * s, hz - 0.05 * s], [0.07 * s, 0.03 * s, 0.05 * s], '#e07a8a');
      eyes(b, 0.12 * s, -0.23 * s, hz + 0.06 * s, s, R);
      b.add('head.ear', 'cone', [0.17 * s, 0, hz + 0.3 * s], [0.18 * s, 0.08 * s, 0.22 * s], c, { mirror: true });
      return { top: hz + 0.22 * s, mouth: [0, -0.3 * s, hz - 0.16 * s], back: 0.22 * s };
    },
    snake: function (b, hz, s, R) {
      var c = R.colors.fur;
      b.add('head.skull', 'sphere', [0, -0.1 * s, hz], [0.46 * s, 0.7 * s, 0.34 * s], c);
      eyes(b, 0.15 * s, -0.3 * s, hz + 0.08 * s, s, R);
      b.add('head.tongue', 'box', [0, -0.5 * s, hz - 0.1 * s], [0.05 * s, 0.2 * s, 0.02 * s], '#d02a3a');
      return { top: hz + 0.17 * s, mouth: [0, -0.42 * s, hz - 0.1 * s], back: 0.2 * s };
    },
    skull: function (b, hz, s, R) {
      b.add('head.skull', 'box', [0, 0, hz + 0.03 * s], [0.54 * s, 0.5 * s, 0.5 * s], '#ece6d6');
      b.add('head.jaw', 'box', [0, -0.04 * s, hz - 0.25 * s], [0.4 * s, 0.4 * s, 0.14 * s], '#ddd6c4');
      var glow = R.extras.indexOf('glow_eyes') >= 0;
      b.add('head.eye', 'sphere', [0.12 * s, -0.25 * s, hz + 0.05 * s], [0.15 * s, 0.04 * s, 0.15 * s], glow ? '#ff3a2a' : '#141018', glow ? { glow: true, mirror: true } : { mirror: true });
      b.add('head.teeth', 'box', [0, -0.25 * s, hz - 0.17 * s], [0.3 * s, 0.02 * s, 0.06 * s], '#ffffff');
      return { top: hz + 0.28 * s, mouth: [0, -0.26 * s, hz - 0.18 * s], back: 0.25 * s };
    }
  };

  function headExtras(b, R, hz, s, info) {
    var ex = R.extras, top = info.top;
    if (ex.indexOf('longhair') >= 0) {
      b.add('hair.top', 'box', [0, 0.04 * s, top + 0.02], [0.6 * s, 0.56 * s, 0.14 * s], R.colors.fur);
      b.add('hair.back', 'box', [0, 0.26 * s, hz - 0.25 * s], [0.6 * s, 0.12 * s, 1.0 * s], R.colors.fur);
      b.add('hair.side', 'box', [0.3 * s, 0.05 * s, hz - 0.12 * s], [0.08 * s, 0.4 * s, 0.6 * s], R.colors.fur, { mirror: true });
    } else if (ex.indexOf('hair') >= 0 && R.head === 'human') {
      b.add('hair.top', 'box', [0, 0.03 * s, top + 0.03], [0.6 * s, 0.56 * s, 0.14 * s], R.colors.fur);
      b.add('hair.back', 'box', [0, 0.25 * s, hz + 0.02], [0.58 * s, 0.1 * s, 0.4 * s], R.colors.fur);
    }
    if (ex.indexOf('mane') >= 0 || (info.mane && R.head === 'horse')) {
      b.add('mane.head', 'box', [0, 0.22 * s, top - 0.05], [0.12 * s, 0.4 * s, 0.22 * s], shade(R.colors.fur, 0.45));
      b.add('mane.neck', 'box', [0, 0.28 * s, hz - 0.45 * s], [0.12 * s, 0.14 * s, 0.7 * s], shade(R.colors.fur, 0.45));
    }
    if (ex.indexOf('horns') >= 0 && R.head !== 'carabao')
      b.add('horns', 'cone', [0.16 * s, 0, top + 0.12 * s], [0.1 * s, 0.1 * s, 0.3 * s], '#e8e0cc', { mirror: true, rot: [0, 0, -20] });
    if (ex.indexOf('fangs') >= 0) {
      var m = info.mouth;
      b.add('fangs', 'cone', [0.06 * s, m[1] - 0.01, m[2] - 0.04 * s], [0.05 * s, 0.05 * s, 0.14 * s], '#ffffff', { mirror: true, rot: [0, 180, 0] });
    }
    if (ex.indexOf('cigar') >= 0) {
      var q = info.mouth;
      b.add('cigar', 'cyl', [0.08 * s, q[1] - 0.15 * s, q[2]], [0.07 * s, 0.07 * s, 0.34 * s], '#7a4a26', { rot: [-15, 90, 0] });
      b.add('cigar.tip', 'sphere', [0.12 * s, q[1] - 0.31 * s, q[2]], [0.08 * s, 0.08 * s, 0.08 * s], '#ff6a1a', { glow: true });
    }
    if (ex.indexOf('halo') >= 0)
      b.add('halo', 'cyl', [0, 0, top + 0.3], [0.5 * s, 0.5 * s, 0.03], '#ffe36a', { glow: true });
  }

  function wingsOn(b, R, z, back, span) {
    if (R.wings === 'none') return;
    var bat = R.wings === 'bat', c = bat ? '#4a3640' : (R.body === 'bird' ? R.colors.fur : '#f4f0e8');
    var g = 'wing';
    b.group(g, [0.12, back, z], { swing: bat ? 32 : 38, speed: bat ? 2.2 : 3, axis: 'r' });
    if (bat) {
      b.add('wing.bone', 'cyl', [0.12 + span * 0.5, back + 0.02, z + 0.1], [0.06, 0.06, span], '#2a2024', { group: g, mirror: true, rot: [0, 0, -78] });
      b.add('wing.skin', 'box', [0.12 + span * 0.5, back + 0.04, z - 0.2], [span, 0.03, 0.62], c, { group: g, mirror: true, rot: [0, 0, -8] });
      b.add('wing.tip', 'cone', [0.12 + span * 0.98, back + 0.04, z - 0.25], [0.12, 0.03, 0.5], c, { group: g, mirror: true, rot: [0, 180, 0] });
    } else {
      for (var i = 0; i < 3; i++)
        b.add('wing.feather' + i, 'box', [0.12 + span * (0.38 + 0.16 * i), back + 0.03, z - 0.05 * i], [span * (0.8 - 0.18 * i), 0.04, 0.3 - 0.05 * i],
          shade(c, 1 - 0.1 * i), { group: g, mirror: true });
    }
  }

  function tailOn(b, R, x0, y0, z0, s) {
    var ex = R.extras;
    var kind = ex.indexOf('tail_horse') >= 0 ? 'horse' : ex.indexOf('tail_devil') >= 0 ? 'devil' : ex.indexOf('tail_lizard') >= 0 ? 'lizard' : null;
    if (!kind) return;
    b.group('tail', [0, y0, z0], { swing: 14, speed: 1.1, axis: 'h' });
    if (kind === 'horse') b.add('tail', 'box', [0, y0 + 0.12 * s, z0 - 0.35 * s], [0.12 * s, 0.14 * s, 0.75 * s], shade(R.colors.fur, 0.45), { group: 'tail', rot: [0, -15, 0] });
    if (kind === 'devil') {
      b.add('tail', 'cyl', [0, y0 + 0.32 * s, z0 - 0.2 * s], [0.05 * s, 0.05 * s, 0.75 * s], shade(R.colors.skin, 0.8), { group: 'tail', rot: [0, -60, 0] });
      b.add('tail.tip', 'cone', [0, y0 + 0.66 * s, z0 + 0.0 * s], [0.16 * s, 0.05 * s, 0.2 * s], '#c0202a', { group: 'tail' });
    }
    if (kind === 'lizard') b.add('tail', 'cone', [0, y0 + 0.45 * s, z0 - 0.22 * s], [0.22 * s, 0.22 * s, 0.95 * s], R.colors.fur, { group: 'tail', rot: [0, -75, 0] });
  }

  function buildHuman(b, R) {
    var thin = R.build === 'thin', musc = R.build === 'muscular';
    var w = thin ? 0.78 : musc ? 1.28 : 1;
    var L = thin ? 1.3 : 1;
    var clothes = R.extras.indexOf('clothes') >= 0;
    var top = clothes ? R.colors.cloth : R.colors.skin, legc = clothes ? R.colors.pants : R.colors.skin;
    var animalLegs = R.legs === 'horse';
    if (animalLegs) legc = R.colors.fur;
    var hipZ = 0.95 * L;
    if (R.half) hipZ = 0.35;
    var torsoH = 0.68 * (thin ? 1.06 : 1);
    var shZ = hipZ + torsoH - 0.06;
    // legs
    if (!R.half) {
      if (R.legs === 'human') {
        b.group('leg', [0.17 * w, 0, hipZ], { swing: 24, speed: 1.6, axis: 'p', opposite: true, phase: 3.14, when: 'moving' });
        b.add('leg', 'box', [0.17 * w, 0, hipZ / 2 + 0.05], [0.24 * w, 0.26 * w, hipZ - 0.1], legc, { group: 'leg', mirror: true });
        b.add('leg.foot', 'box', [0.17 * w, -0.06, 0.06], [0.27 * w, 0.4, 0.12], '#1e1c22', { group: 'leg', mirror: true });
      } else if (R.legs === 'horse') {
        b.group('leg', [0.18 * w, 0, hipZ], { swing: 22, speed: 1.6, axis: 'p', opposite: true, phase: 3.14, when: 'moving' });
        b.add('leg.thigh', 'box', [0.18 * w, -0.07, hipZ * 0.74], [0.28 * w, 0.32 * w, hipZ * 0.55], legc, { group: 'leg', mirror: true, rot: [0, -22, 0] });
        b.add('leg.shin', 'box', [0.18 * w, 0.06, hipZ * 0.33], [0.17 * w, 0.18 * w, hipZ * 0.52], legc, { group: 'leg', mirror: true, rot: [0, 20, 0] });
        b.add('leg.hoof', 'cyl', [0.18 * w, -0.02, 0.08], [0.24 * w, 0.26 * w, 0.16], '#1e1814', { group: 'leg', mirror: true });
      } else if (R.legs === 'bird') {
        b.group('leg', [0.15 * w, 0, hipZ], { swing: 22, speed: 1.8, axis: 'p', opposite: true, phase: 3.14, when: 'moving' });
        b.add('leg', 'cyl', [0.15 * w, 0, hipZ / 2], [0.08, 0.08, hipZ], '#e0a020', { group: 'leg', mirror: true });
        b.add('leg.toe', 'box', [0.15 * w, -0.12, 0.03], [0.08, 0.3, 0.05], '#e0a020', { group: 'leg', mirror: true });
      } else if (R.legs === 'fishtail') {
        var fc = R.colors.fur;
        b.group('tail', [0, 0, hipZ], { swing: 10, speed: 0.9, axis: 'h' });
        b.add('fishtail.1', 'sphere', [0, 0, hipZ - 0.2], [0.5 * w, 0.4 * w, 0.55], fc, { group: 'tail' });
        b.add('fishtail.2', 'sphere', [0, 0.05, hipZ - 0.55], [0.38 * w, 0.32 * w, 0.5], shade(fc, 0.92), { group: 'tail' });
        b.add('fishtail.3', 'sphere', [0, 0.14, 0.18], [0.26, 0.24, 0.38], shade(fc, 0.85), { group: 'tail' });
        b.add('fishtail.fin', 'box', [0.16, 0.34, 0.06], [0.42, 0.3, 0.04], shade(fc, 0.75), { group: 'tail', mirror: true, rot: [-30, 0, 0] });
      } else if (R.legs === 'snaketail') {
        var sc = R.colors.fur;
        b.add('snaketail.1', 'cyl', [0, 0, hipZ / 2 + 0.1], [0.42 * w, 0.42 * w, hipZ - 0.1], sc);
        for (var i = 0; i < 7; i++) {
          var a = i / 7 * Math.PI * 1.6;
          b.add('snaketail.coil' + i, 'sphere', [r3(Math.sin(a) * 0.45), r3(0.1 + Math.cos(a) * 0.45), 0.16], [0.42 - i * 0.03, 0.42 - i * 0.03, 0.32 - i * 0.02], shade(sc, 1 - i * 0.04));
        }
      }
    }
    if (R.half) {
      for (var k = 0; k < 4; k++)
        b.add('half.edge' + k, 'cone', [-0.18 * w + k * 0.12 * w, -0.04 + (k % 2) * 0.1, hipZ - 0.1], [0.14, 0.14, 0.3], '#5a1020', { rot: [0, 180, 0] });
    }
    // torso
    b.add('torso', 'box', [0, 0, hipZ + torsoH / 2], [0.62 * w, 0.36 * Math.sqrt(w), torsoH], top);
    if (musc) b.add('torso.chest', 'box', [0, -0.12, hipZ + torsoH * 0.72], [0.66 * w, 0.2, 0.3], shade(top, 0.95));
    if (!R.half && R.legs !== 'fishtail' && R.legs !== 'snaketail')
      b.add('hips', 'box', [0, 0, hipZ + 0.02], [0.6 * w, 0.36 * Math.sqrt(w), 0.2], clothes || R.legs !== 'human' ? legc : R.colors.pants);
    // arms
    if (R.arms !== 'none') {
      var al = R.arms === 'long' ? 1.75 : thin ? 1.1 : 1;
      var ax = 0.31 * w + 0.11 * Math.sqrt(w);
      var armc = clothes ? R.colors.cloth : R.colors.skin;
      b.group('arm', [ax, 0, shZ], { swing: 18, speed: 1.4, axis: 'p', opposite: true });
      b.add('arm', 'box', [ax, 0, shZ - 0.29 * al + 0.02], [0.18 * Math.sqrt(w), 0.2 * Math.sqrt(w), 0.6 * al], armc, { group: 'arm', mirror: true });
      b.add('arm.hand', 'sphere', [ax, 0, shZ - 0.62 * al], [0.19, 0.19, 0.19], R.colors.skin, { group: 'arm', mirror: true });
      if (R.arms === 'claws')
        b.add('arm.claw', 'cone', [ax, -0.06, shZ - 0.76 * al], [0.05, 0.05, 0.16], '#ece6d6', { group: 'arm', mirror: true, rot: [0, 180, 0] });
    }
    if (R.extras.indexOf('cape') >= 0) {
      b.group('cape', [0, 0.2, shZ + 0.04], { swing: 5, speed: 0.8, axis: 'p' });
      b.add('cape', 'box', [0, 0.24, (shZ + (R.half ? hipZ - 0.2 : 0.25)) / 2], [0.8 * w, 0.04, shZ - (R.half ? hipZ - 0.2 : 0.25)], '#5a1a2a', { group: 'cape', rot: [0, 4, 0] });
    }
    // neck and head
    var horseish = R.head === 'horse';
    var s = R.head === 'human' ? 1 : 1.05;
    var neckZ = shZ + 0.06;
    b.add('neck', 'cyl', [0, horseish ? 0.03 : 0, neckZ + 0.06], [0.2 * Math.sqrt(w), 0.2 * Math.sqrt(w), horseish ? 0.3 : 0.14], R.head === 'human' ? R.colors.skin : R.colors.fur);
    var hz = neckZ + (horseish ? 0.38 : 0.3);
    var info = HEADS[R.head] ? HEADS[R.head](b, hz, s, R) : HEADS.human(b, hz, s, R);
    headExtras(b, R, hz, s, info);
    wingsOn(b, R, shZ - 0.05, 0.2, R.build === 'muscular' ? 1.1 : 0.95);
    tailOn(b, R, 0, 0.18, hipZ + 0.05, 1);
  }

  function buildQuad(b, R) {
    var c = R.colors.fur, s = 1;
    b.add('body', 'box', [0, 0.05, 0.85], [0.72, 1.4, 0.66], c);
    var legs = [['legF', -0.48], ['legB', 0.55]];
    legs.forEach(function (L, i) {
      b.group(L[0], [0.24, L[1], 0.6], { swing: 22, speed: 1.6, axis: 'p', opposite: true, phase: i ? 3.14 : 0, when: 'moving' });
      b.add(L[0], 'box', [0.24, L[1], 0.32], [0.18, 0.18, 0.62], shade(c, 0.9), { group: L[0], mirror: true });
      if (R.legs === 'horse' || R.head === 'horse' || R.head === 'carabao')
        b.add(L[0] + '.hoof', 'box', [0.24, L[1], 0.05], [0.2, 0.2, 0.1], '#1e1814', { group: L[0], mirror: true });
    });
    b.add('neck', 'box', [0, -0.68, 1.12], [0.32, 0.3, 0.45], c, { rot: [0, -30, 0] });
    var info = (HEADS[R.head] || HEADS.dog)(b, 1.35, 1.0, R);
    // head builders face -y from their own centre: shift them forward
    b.parts.forEach(function (p) { if (/^head\.|^horns$|^fangs$|^mane\.head$/.test(p.id)) p.pos[1] -= 0.82; });
    info.mouth[1] -= 0.82;
    headExtras(b, R, 1.35, 1.0, { top: info.top, mouth: info.mouth, back: info.back, mane: false });
    b.parts.forEach(function (p) { if (/^hair\.|^horns$|^cigar|^halo$/.test(p.id)) p.pos[1] -= 0.82; });
    if (!R.extras.some(function (e) { return /^tail_/.test(e); })) R.extras.push(R.head === 'horse' ? 'tail_horse' : 'tail_lizard');
    tailOn(b, R, 0, 0.75, 1.05, 0.8);
    wingsOn(b, R, 1.1, 0.0, 1.0);
  }

  function buildBird(b, R) {
    var c = R.colors.fur;
    b.add('body', 'sphere', [0, 0.05, 0.62], [0.6, 0.85, 0.62], c);
    b.add('tail.feathers', 'box', [0, 0.5, 0.7], [0.3, 0.4, 0.05], shade(c, 0.8), { rot: [0, -20, 0] });
    if (R.wings === 'none') R.wings = 'bird';
    wingsOn(b, R, 0.72, 0.05, 0.75);
    b.group('leg', [0.12, 0, 0.35], { swing: 20, speed: 1.8, axis: 'p', opposite: true, phase: 3.14, when: 'moving' });
    b.add('leg', 'cyl', [0.12, 0, 0.18], [0.06, 0.06, 0.36], '#e0a020', { group: 'leg', mirror: true });
    b.add('leg.toe', 'box', [0.12, -0.1, 0.02], [0.08, 0.26, 0.04], '#e0a020', { group: 'leg', mirror: true });
    var info = (HEADS[R.head === 'human' ? 'bird' : R.head] || HEADS.bird)(b, 1.08, 0.85, R);
    b.parts.forEach(function (p) { if (/^head\./.test(p.id)) p.pos[1] -= 0.3; });
    info.mouth[1] -= 0.3;
    headExtras(b, R, 1.08, 0.85, info);
  }

  function buildFish(b, R) {
    var c = R.colors.fur;
    b.add('body', 'sphere', [0, 0, 0.5], [0.4, 1.2, 0.7], c);
    eyes(b, 0.15, -0.42, 0.58, 1, R);
    b.add('fin.top', 'box', [0, 0.05, 0.9], [0.04, 0.45, 0.25], shade(c, 0.8));
    b.add('fin.side', 'box', [0.22, -0.05, 0.42], [0.2, 0.25, 0.04], shade(c, 0.8), { mirror: true, rot: [0, 0, -20] });
    b.group('tail', [0, 0.55, 0.5], { swing: 25, speed: 2.4, axis: 'h' });
    b.add('tail.fin', 'box', [0, 0.78, 0.5], [0.04, 0.42, 0.5], shade(c, 0.8), { group: 'tail' });
    if (R.extras.indexOf('fangs') >= 0) b.add('fangs', 'cone', [0.06, -0.58, 0.4], [0.05, 0.05, 0.12], '#fff', { mirror: true, rot: [0, 180, 0] });
  }

  function buildSnake(b, R) {
    var c = R.colors.fur;
    for (var i = 0; i < 9; i++) {
      var y = 0.9 - i * 0.22, x = Math.sin(i * 0.9) * 0.28;
      b.add('body.' + i, 'sphere', [r3(x), r3(-y + 0.2), 0.16], [0.34 - i * 0.012, 0.34, 0.3], shade(c, i % 2 ? 0.9 : 1));
    }
    b.add('body.neck', 'cyl', [0, -0.95, 0.45], [0.26, 0.26, 0.6], c);
    var info = HEADS.snake(b, 0.82, 1.0, R);
    b.parts.forEach(function (p) { if (/^head\./.test(p.id)) p.pos[1] -= 1.0; });
    info.mouth[1] -= 1.0;
    headExtras(b, R, 0.82, 1.0, info);
  }

  function scaleParts(parts, groups, k, kx) {
    parts.forEach(function (p) {
      p.pos = [r3(p.pos[0] * k * kx), r3(p.pos[1] * k * kx), r3(p.pos[2] * k)];
      p.size = [r3(p.size[0] * k * kx), r3(p.size[1] * k * kx), r3(p.size[2] * k)];
    });
    for (var g in groups) {
      var v = groups[g].pivot;
      groups[g].pivot = [r3(v[0] * k * kx), r3(v[1] * k * kx), r3(v[2] * k)];
    }
  }

  function naturalHeight(parts) {
    var h = 0;
    parts.forEach(function (p) { h = Math.max(h, p.pos[2] + p.size[2] / 2); });
    return h || 1;
  }

  function buildDesign(recipe) {
    var R = fullRecipe(recipe);
    var b = new Builder();
    if (R.body === 'quad') buildQuad(b, R);
    else if (R.body === 'bird') buildBird(b, R);
    else if (R.body === 'fish') buildFish(b, R);
    else if (R.body === 'snake') buildSnake(b, R);
    else buildHuman(b, R);
    var nat = naturalHeight(b.parts);
    var target = R.body === 'human' ? Number(R.height) || 2.2 : (Number(R.height) || 2.2) / 2.2 * nat;
    var k = target / nat;
    var kx = R.body === 'human' && R.build === 'thin' ? 0.92 : 1;
    scaleParts(b.parts, b.groups, k, kx);
    var d = { parts: b.parts, groups: b.groups, recipe: fullRecipe(recipe) };
    if (R.float || R.half || (R.body === 'fish')) { d.y = R.half ? 1.0 : 0.8; d.bob = 0.25; }
    return d;
  }

  // ------------------------------------------------------------------ edits on top of a recipe (or raw parts)
  function applyEdits(design, edits) {
    var d = clone(design);
    edits = edits || {};
    var ep = edits.parts || {};
    d.parts.forEach(function (p, i) { if (!p.id) p.id = 'p' + i; });
    d.parts = d.parts.filter(function (p) { return !(ep[p.id] && ep[p.id].deleted); });
    d.parts.forEach(function (p) {
      var e = ep[p.id];
      if (!e) return;
      if (e.color) p.color = e.color;
      if (e.size) p.size = p.size.map(function (v, i) { return r3(v * e.size[i]); });
      if (e.move) p.pos = p.pos.map(function (v, i) { return r3(v + e.move[i]); });
      if (e.turn) p.rot = [r3((p.rot ? p.rot[0] : 0) + e.turn), p.rot ? p.rot[1] : 0, p.rot ? p.rot[2] : 0];
      if (e.mirror !== undefined) { if (e.mirror) p.mirror = true; else delete p.mirror; }
      if (e.glow !== undefined) { if (e.glow) p.glow = true; else delete p.glow; }
    });
    (edits.added || []).forEach(function (p) { d.parts.push(clone(p)); });
    return d;
  }

  // ------------------------------------------------------------------ words -> recipe
  var ANIMAL = {
    horse: 'horse', horses: 'horse', kabayo: 'horse', stallion: 'horse', mare: 'horse', equine: 'horse',
    dog: 'dog', dogs: 'dog', wolf: 'dog', wolves: 'dog', hound: 'dog', aso: 'dog', lobo: 'dog', jackal: 'dog',
    bird: 'bird', birds: 'bird', eagle: 'bird', crow: 'bird', raven: 'bird', owl: 'bird', ibon: 'bird', agila: 'bird', uwak: 'bird', kuwago: 'bird', chicken: 'bird', manok: 'bird',
    carabao: 'carabao', buffalo: 'carabao', kalabaw: 'carabao', bull: 'carabao', ox: 'carabao', cow: 'carabao', baka: 'carabao', toro: 'carabao', goat: 'carabao', kambing: 'carabao',
    pig: 'pig', boar: 'pig', swine: 'pig', baboy: 'pig',
    cat: 'cat', cats: 'cat', feline: 'cat', pusa: 'cat', tiger: 'cat', leopard: 'cat', lion: 'cat',
    snake: 'snake', serpent: 'snake', ahas: 'snake', cobra: 'snake', python: 'snake', sawa: 'snake', naga: 'snake',
    fish: 'fish', isda: 'fish',
    bat: 'bat', bats: 'bat', paniki: 'bat', kabag: 'bat',
    lizard: 'lizard', dragon: 'lizard', butiki: 'lizard', crocodile: 'lizard', buwaya: 'lizard'
  };
  var HUMAN = { human: 1, humanoid: 1, man: 1, men: 1, woman: 1, women: 1, person: 1, people: 1, lalaki: 1, babae: 1, tao: 1, girl: 1, boy: 1, maiden: 1, lady: 1, dalaga: 1, binata: 1, matanda: 1 };
  var FEMALE = { woman: 1, women: 1, babae: 1, girl: 1, maiden: 1, lady: 1, dalaga: 1, female: 1, mermaid: 1, diwata: 1, fairy: 1 };
  var PART = {
    head: 'head', heads: 'head', headed: 'head', ulo: 'head', face: 'head', mukha: 'head', skull: 'head',
    hoof: 'legs', hooves: 'legs', hooved: 'legs', leg: 'legs', legs: 'legs', legged: 'legs', paa: 'legs', binti: 'legs', feet: 'legs', foot: 'legs',
    body: 'body', torso: 'body', katawan: 'body', bodied: 'body',
    tail: 'tail', tails: 'tail', tailed: 'tail', buntot: 'tail',
    wing: 'wings', wings: 'wings', winged: 'wings', pakpak: 'wings',
    horn: 'horns', horns: 'horns', horned: 'horns', sungay: 'horns'
  };
  var CONNECT = { of: 1, ng: 1, nang: 1, sa: 0 };
  var SKIP = { a: 1, an: 1, the: 1, isang: 1, mga: 1, and: 1, at: 1, ',': 1, 'na': 1 };
  var COLORS = {
    black: '#4a4440', itim: '#4a4440', dark: '#6a4c38', maitim: '#6a4c38', 'dark-coloured': '#6a4c38', 'dark-colored': '#6a4c38',
    white: '#ece8e0', puti: '#ece8e0', pale: '#d8d4c8', red: '#b02a2a', pula: '#b02a2a', green: '#3a7a3a', berde: '#3a7a3a', luntian: '#3a7a3a',
    blue: '#2a5ab0', asul: '#2a5ab0', brown: '#6a4426', kayumanggi: '#6a4426', gray: '#7a7a80', grey: '#7a7a80', abo: '#7a7a80',
    gold: '#d8a830', golden: '#d8a830', ginto: '#d8a830', yellow: '#e0c030', dilaw: '#e0c030', purple: '#6a3a8a', lila: '#6a3a8a'
  };
  function tokenize(text) {
    return String(text || '').toLowerCase()
      .replace(/[‐-―]/g, '-')
      .replace(/([a-z])-(like|headed|legged|bodied|winged|tailed|coloured|colored)\b/g, '$1 $2')
      .replace(/\bmala-/g, 'mala ')
      .replace(/[^a-z0-9\-, ]+/g, ' ')
      .replace(/,/g, ' , ')
      .split(/\s+/).filter(Boolean);
  }
  // Tagalog words take suffixes (higanteng, babaeng): look the word up as-is, then without -ng / -g.
  function look(dict, w) {
    if (dict[w] !== undefined) return dict[w];
    if (/ng$/.test(w) && dict[w.slice(0, -2)] !== undefined) return dict[w.slice(0, -2)];
    if (/g$/.test(w) && dict[w.slice(0, -1)] !== undefined) return dict[w.slice(0, -1)];
    return undefined;
  }
  function owner(tokens, i) {
    var seenConn = false;
    for (var j = i + 1; j < Math.min(tokens.length, i + 8); j++) {
      var w = tokens[j];
      if (CONNECT[w]) { seenConn = true; continue; }
      if (SKIP[w] || look(PART, w)) continue;
      if (seenConn) {
        if (look(ANIMAL, w)) return { who: look(ANIMAL, w), at: j };
        if (look(HUMAN, w) || look(FEMALE, w)) return { who: 'human', at: j, female: !!look(FEMALE, w) };
        if (/^(pantaas|upper|itaas|bahagi|part|lower|ibaba|ibabang|half)$/.test(w)) continue;
        break;
      }
      break;
    }
    var k = i - 1;  // "horse head", "horse headed"
    if (k >= 0 && look(ANIMAL, tokens[k])) return { who: look(ANIMAL, tokens[k]), at: k };
    if (k >= 0 && (look(HUMAN, tokens[k]))) return { who: 'human', at: k };
    return null;
  }
  var LEGS_OF = { horse: 'horse', carabao: 'horse', dog: 'horse', cat: 'horse', pig: 'horse', bird: 'bird', fish: 'fishtail', snake: 'snaketail', lizard: 'horse', human: 'human', bat: 'bird' };
  var BODY_OF = { bird: 'bird', fish: 'fish', snake: 'snake', human: 'human' };
  var HEAD_OK = { human: 1, horse: 1, dog: 1, bird: 1, carabao: 1, pig: 1, cat: 1, snake: 1 };

  function matchText(text) {
    var t = tokenize(text);
    var joined = ' ' + t.join(' ') + ' ';
    var R = clone(DEFAULT_RECIPE);
    R.extras = [];
    var hits = [];
    var set = {};
    function hit(phrase, what) { hits.push({ phrase: phrase, set: what }); }
    function ex(e) { if (R.extras.indexOf(e) < 0) R.extras.push(e); }
    var humanSeen = false, female = false, animals = [], owned = {};
    t.forEach(function (w, i) {
      var a = look(ANIMAL, w);
      if (a) animals.push({ a: a, i: i, w: w });
      if (look(HUMAN, w)) humanSeen = true;
      if (look(FEMALE, w)) female = true;
    });
    // body parts owned by an animal or a human ("head and hooves of a horse", "paa ng isang kabayo")
    t.forEach(function (w, i) {
      var part = look(PART, w);
      if (!part) return;
      var o = owner(t, i);
      if (part === 'legs' && /^hoo/.test(w) && !o) o = { who: 'horse', at: i };
      if (!o) {
        if (part === 'wings') { set.wings = 1; R.wings = /\b(vampire|demon|devil|bat|bampira|manananggal|night|gabi)\b/.test(joined) ? 'bat' : 'bird'; hit(w, 'wings: ' + R.wings); }
        if (part === 'horns') { ex('horns'); hit(w, 'horns'); }
        if (part === 'tail' && !set.tail) { ex('tail_devil'); hit(w, 'tail'); }
        return;
      }
      var phrase = t.slice(Math.min(i, o.at), Math.max(i, o.at) + 1).join(' ');
      owned[o.at] = 1;
      if (o.female) female = true;
      if (part === 'head' && !set.head) {
        if (o.who === 'human' || HEAD_OK[o.who]) { R.head = o.who === 'human' ? 'human' : o.who; set.head = 1; hit(phrase, 'head: ' + R.head); }
        else if (o.who === 'bat') { R.head = 'dog'; set.head = 1; hit(phrase, 'head: bat-like (dog head)'); }
        else if (o.who === 'lizard') { R.head = 'snake'; set.head = 1; hit(phrase, 'head: lizard (snake head)'); }
      } else if (part === 'legs' && !set.legs) {
        R.legs = LEGS_OF[o.who] || 'human'; set.legs = 1; hit(phrase, 'legs: ' + R.legs);
      } else if (part === 'body' && !set.body) {
        R.body = BODY_OF[o.who] || (o.who === 'human' ? 'human' : 'quad'); set.body = 1; hit(phrase, 'body: ' + R.body);
        if (o.who !== 'human' && !set.head && HEAD_OK[o.who]) { R.head = o.who; set.head = 1; }
      } else if (part === 'tail') {
        if (o.who === 'fish') { R.legs = 'fishtail'; set.legs = 1; hit(phrase, 'fish tail'); }
        else if (o.who === 'snake') { R.legs = 'snaketail'; set.legs = 1; hit(phrase, 'snake tail'); }
        else { var tk = o.who === 'horse' ? 'tail_horse' : o.who === 'lizard' ? 'tail_lizard' : 'tail_devil'; ex(tk); set.tail = 1; hit(phrase, tk.replace('_', ': ')); }
      } else if (part === 'wings') {
        R.wings = o.who === 'bat' ? 'bat' : 'bird'; set.wings = 1; hit(phrase, 'wings: ' + R.wings);
      } else if (part === 'horns') { ex('horns'); hit(phrase, 'horns'); }
    });
    // "horse-like appearance", "mala-kabayong hitsura" → head, when no head was given
    t.forEach(function (w, i) {
      var nxt = t[i + 1];
      if (!set.head && w === 'mala' && nxt && look(ANIMAL, nxt) && HEAD_OK[look(ANIMAL, nxt)]) { R.head = look(ANIMAL, nxt); set.head = 1; hit('mala ' + nxt, 'head: ' + R.head); }
      if (!set.head && nxt === 'like' && look(ANIMAL, w) && HEAD_OK[look(ANIMAL, w)]) { R.head = look(ANIMAL, w); set.head = 1; hit(w + ' like', 'head: ' + R.head); }
    });
    function has(re) { var m = joined.match(re); return m ? m[0].trim() : null; }
    var m;
    if ((m = has(/ (giant|giants|higante\w*|huge|towering|enormous|colossal|dambuhala\w*) /))) { R.height = 3.4; hit(m, 'giant'); }
    else if ((m = has(/ (tall|matangkad|mataas|kataasan) /))) { R.height = 2.9; hit(m, 'tall'); }
    else if ((m = has(/ (small|tiny|dwarf|dwarfs|maliit\w*|duwende|gnome|little) /))) { R.height = 1.3; hit(m, 'small'); }
    if ((m = has(/ (thin|bony|skinny|lanky|gaunt|skeletal|payat\w*|buto't balat) /))) { R.build = 'thin'; hit(m, 'thin'); }
    if ((m = has(/ (muscular|strong|burly|brawny|maskulado|matipuno) /))) { R.build = 'muscular'; hit(m, 'muscular'); }
    if ((m = has(/ (long limbs|long arms|disproportionately long|mahahabang (braso|kamay)|mahabang braso) /))) { R.arms = 'long'; hit(m, 'long arms'); }
    if ((m = has(/ (claws|clawed|talons|kuko ng (aso|pusa|agila)) /))) { R.arms = 'claws'; hit(m, 'claws'); }
    if ((m = has(/ (hairy|furry|shaggy|mabalahibo|balbon\w*) /))) { ex('hair'); ex('longhair'); hit(m, 'hairy'); }
    if ((m = has(/ (long hair|mahabang buhok|flowing hair) /))) { ex('longhair'); hit(m, 'long hair'); }
    if ((m = has(/ (fangs|fanged|pangil|vampire|vampires|vampire like|bampira) /))) { ex('fangs'); hit(m, 'fangs'); }
    if ((m = has(/ (glowing eyes|red eyes|burning eyes|nagliliyab|nagniningning na mata|mapupulang mata) /))) { ex('glow_eyes'); hit(m, 'glowing eyes'); }
    if ((m = has(/ (cigar|cigars|tabako|manabako|smoke|smokes|smoking|naninigarilyo) /))) { ex('cigar'); hit(m, 'cigar'); }
    if ((m = has(/ (cape|cloak|kapa|balabal) /))) { ex('cape'); hit(m, 'cape'); }
    if ((m = has(/ (halo|angel|anghel) /))) { ex('halo'); hit(m, 'halo'); }
    if ((m = has(/ (mane|kiling) /))) { ex('mane'); hit(m, 'mane'); }
    if ((m = has(/ (demon|devil|diyablo|demonyo) /))) { ex('horns'); ex('tail_devil'); hit(m, 'horns + devil tail'); }
    if ((m = has(/ (upper torso|upper body|upper half|half body|kalahating katawan|detach\w*|separate its) /))) { R.half = true; R.legs = 'none'; R.float = true; hit(m, 'upper body only, flying'); }
    if ((m = has(/ (flies|flying|fly|floats|floating|lumilipad|lumulutang) /))) { R.float = true; hit(m, 'flies'); }
    // colour words: apply to the creature's skin / fur
    var colorWord = null;
    t.some(function (w) { var c = look(COLORS, w); if (c) { colorWord = { w: w, c: c }; return true; } return false; });
    if (colorWord) {
      R.colors.skin = colorWord.c; R.colors.fur = colorWord.w.match(/dark|maitim|itim|black/) ? '#3a2c24' : colorWord.c;
      hit(colorWord.w, 'colour');
    }
    // a lone animal with no parts named ("a giant red dog") becomes that animal
    animals = animals.filter(function (x) { return !owned[x.i]; });
    if (!humanSeen && !set.body && !set.head && !set.legs && !R.half && animals.length) {
      var a0 = animals[0].a;
      if (a0 === 'bird' || a0 === 'bat') { R.body = 'bird'; R.head = a0 === 'bat' ? 'dog' : 'bird'; R.wings = a0 === 'bat' ? 'bat' : 'bird'; }
      else if (a0 === 'fish') R.body = 'fish';
      else if (a0 === 'snake') R.body = 'snake';
      else { R.body = 'quad'; R.head = a0 === 'lizard' ? 'snake' : a0; if (a0 === 'lizard') ex('tail_lizard'); }
      hit(animals[0].w, 'animal: ' + a0);
    }
    if (female && R.body === 'human') { ex('longhair'); hit('female', 'long hair'); }
    if (R.body === 'human' && R.head !== 'human' && R.colors.fur === DEFAULT_RECIPE.colors.fur) {
      var furs = { horse: '#8a5a32', dog: '#9a8a7a', bird: '#5a5a66', carabao: '#7a7a84', pig: '#f2a8b0', cat: '#d8944a', snake: '#5a9a5a' };
      R.colors.fur = furs[R.head] || R.colors.fur;
      if (!colorWord) R.colors.skin = shade(R.colors.fur, 1.22);
    }
    if (R.body === 'human' && R.extras.indexOf('hair') < 0 && R.extras.indexOf('longhair') < 0 && R.head === 'human') ex('hair');
    if (R.legs === 'none' && !R.half) R.legs = 'human';
    var creature = /\b(creature|monster|giant|giants|beast|nilalang|halimaw|demon|devil|spirit|engkanto|vampire|ghoul)\b/.test(joined) || R.head !== 'human' || R.legs !== 'human' || R.wings !== 'none';
    var dressed = /\b(wears|wearing|shirt|dress|clothes|clothing|damit|suot|robe|barong|uniform|gown|saya|kamiseta)\b/.test(joined);
    if (R.body === 'human' && (dressed || !creature || female)) ex('clothes');
    else if (R.body === 'human') R.colors.pants = '#5a3a22';
    return { recipe: R, hits: hits };
  }

  // ------------------------------------------------------------------ Wikipedia lookup
  var WIKI = ['en', 'tl'];
  function summaryUrl(lang, title) { return 'https://' + lang + '.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')); }
  function searchUrl(lang, q) { return 'https://' + lang + '.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=3&srsearch=' + encodeURIComponent(q); }
  async function lookup(query, fetchFn) {
    fetchFn = fetchFn || fetch;
    var q = String(query || '').trim();
    if (!q) return null;
    if (q.split(/\s+/).length > 4) return { title: q, text: q, url: null, lang: 'typed' };
    var errors = 0, tries = 0;
    async function get(url) {
      tries++;
      try { var r = await fetchFn(url); if (!r.ok) return null; return await r.json(); } catch (e) { errors++; return null; }
    }
    function good(d) { return d && d.extract && d.type !== 'disambiguation' && d.extract.length > 40; }
    function pack(d, lang) { return { title: d.title, text: d.extract, url: (d.content_urls && d.content_urls.mobile && d.content_urls.mobile.page) || ('https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(d.title)), lang: lang }; }
    for (var i = 0; i < WIKI.length; i++) {
      var d = await get(summaryUrl(WIKI[i], q.charAt(0).toUpperCase() + q.slice(1)));
      if (good(d)) return pack(d, WIKI[i]);
    }
    for (var j = 0; j < WIKI.length; j++) {
      var s = await get(searchUrl(WIKI[j], q));
      var hitsS = (s && s.query && s.query.search) || [];
      for (var k = 0; k < hitsS.length; k++) {
        var d2 = await get(summaryUrl(WIKI[j], hitsS[k].title));
        if (good(d2)) return pack(d2, WIKI[j]);
      }
    }
    if (errors && errors === tries) return { error: 'offline' };
    return null;
  }

  // ------------------------------------------------------------------ hand-back formats
  function slug(name) { return String(name || 'my_design').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'my_design'; }
  function forSkill(design) {
    var d = { parts: design.parts.map(function (p) { var q = clone(p); return q; }) };
    if (design.groups && Object.keys(design.groups).length) d.groups = clone(design.groups);
    ['y', 'bob', 'size'].forEach(function (k) { if (design[k] !== undefined) d[k] = design[k]; });
    if (design.recipe) d.recipe = design.recipe;
    if (design.edits && (Object.keys(design.edits.parts || {}).length || (design.edits.added || []).length)) d.edits = design.edits;
    return d;
  }
  function skillBlock(name, design) {
    var o = { designs: {} };
    o.designs[slug(name)] = forSkill(design);
    return 'DESIGN for story-video-studio (add it to the storyboard "designs" and use it as a prop type "' + slug(name) + '"):\n```json\n' + JSON.stringify(o) + '\n```';
  }
  function claudePrompt(name, found, design) {
    var src = found && found.text ? ('Description I found' + (found.url ? ' (' + found.url + ')' : '') + ':\n"' + found.text + '"\n\n') : '';
    return 'Using the story-video-studio skill, improve my 3D design of "' + name + '". ' +
      'Search the web for what it looks like if needed, fix anything missing or wrong, keep the skill\'s "designs" format, ' +
      'check it with --props DESIGNS, then give me the Design Maker link so I can see it.\n\n' + src +
      skillBlock(name, design);
  }
  function shareHash(name, design) {
    return '#d=' + encodeURIComponent(JSON.stringify({ name: slug(name), design: forSkill(design) }));
  }
  function readHash(hash) {
    var h = String(hash || '').replace(/^#/, '');
    if (!h) return {};
    try {
      if (h.indexOf('q=') === 0) return { query: decodeURIComponent(h.slice(2)) };
      if (h.indexOf('d=') === 0) {
        var o = JSON.parse(decodeURIComponent(h.slice(2)));
        if (o.designs) { var n = Object.keys(o.designs)[0]; o = { name: n, design: o.designs[n] }; }
        else if (o.parts) o = { name: 'my_design', design: o };
        if (!o.design || !Array.isArray(o.design.parts)) return { error: 'This link has no design in it.' };
        return { name: o.name || 'my_design', design: o.design };
      }
      return {};
    } catch (e) { return { error: 'This link is damaged (it may have been cut off when copying).' }; }
  }
  function readPasted(text) {
    var s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b < a) return { error: 'No design found in the pasted text.' };
    try {
      var o = JSON.parse(s.slice(a, b + 1));
      if (o.designs) { var n = Object.keys(o.designs)[0]; return { name: n, design: o.designs[n] }; }
      if (o.design) return { name: o.name || 'my_design', design: o.design };
      if (o.parts) return { name: 'my_design', design: o };
    } catch (e) { /* fall through */ }
    return { error: 'No design found in the pasted text.' };
  }

  var TEMPLATES = {
    tikbalang: 'The Tikbalang is a tall, bony humanoid creature with the head and hooves of a horse and disproportionately long limbs.',
    kapre: 'A kapre is a mythical creature with a human-like appearance, a tree giant, tall, dark-coloured, hairy, and muscular creature that smokes large cigars.',
    manananggal: 'The manananggal can detach and separate its upper torso from the lower part of its body. Its fangs and bat wings give it a vampire-like appearance.',
    sirena: 'Ang sirena ay isang nilalang na may ulo at pantaas na bahagi ng katawan ng isang babaeng tao at buntot ng isang isda.',
    aswang: 'A tall, thin black dog with glowing red eyes and fangs.',
    diwata: 'A small woman fairy with long hair and bird wings who flies.'
  };

  return {
    DEFAULT_RECIPE: DEFAULT_RECIPE, CHOICES: CHOICES, TEMPLATES: TEMPLATES,
    buildDesign: buildDesign, applyEdits: applyEdits, matchText: matchText, lookup: lookup,
    skillBlock: skillBlock, claudePrompt: claudePrompt, shareHash: shareHash, readHash: readHash, readPasted: readPasted,
    slug: slug, forSkill: forSkill, shade: shade, tokenize: tokenize
  };
})();
if (typeof module !== 'undefined') module.exports = DM;
