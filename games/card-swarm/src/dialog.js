/* dialog.js - Burbujas de diálogo de la aldea: texto con efecto máquina de escribir (35 car/s), máx. 2 líneas x 38 caracteres por página,
   E / Enter / toque avanza (primero completa la página), y al final hasta 3 opciones (botones de >= 44 px de alto).
   Uso: G.Dialog.say({ name, x, y (ancla en la pantalla, sobre la cabeza del NPC), color }, ['frase 1', 'frase 2'], [{ label, fn }], onEnd) */
(function () {
  'use strict';
  var G = window.G, D = G.Dialog = {}, U = G.UI, inp = G.input;
  var CPS = 35, W = 440, LINE_W = 412, LH = 22, FS = 17;   // T-F1-08 fase 3: letra 17 (antes 12) en una caja más ancha
  var st = null;

  function paginate(texts) {
    var c = G.ctx, pages = [];
    texts.forEach(function (t) {
      var ls = U.wrap(c, t, LINE_W, FS);
      for (var i = 0; i < ls.length; i += 2) pages.push(ls.slice(i, i + 2));
    });
    return pages;
  }

  D.say = function (who, texts, choices, onEnd) {
    st = { who: who, pages: paginate(texts), p: 0, n: 0, choices: choices || [], sel: 0, onEnd: onEnd || null, lastBlip: 0 };
    return st;
  };
  D.active = function () { return !!st; };
  // PLAN-ALDEA Fase 3 (solo la aldea nueva, la de por defecto desde la Fase 4): D.tray = function (i) -> rect de la opción i en la bandeja fija abajo a la derecha (la pone aldea.js).
  // Con bandeja: las opciones se ven y se pueden elegir desde el primer carácter, la caja ya no deja hueco para ellas y se aparta de la bandeja, y un toque fuera
  // de la caja y de las opciones cierra el diálogo (como "Adiós"). Sin bandeja (aldea clásica) todo sigue igual.
  D.tray = null;
  function pickable(s) { return D.tray ? true : done(s) && lastPage(s); }
  D.close = function () { st = null; };
  function pageLen(s) { return s.pages[s.p].join('\n').length; }
  function done(s) { return s.n >= pageLen(s); }
  function lastPage(s) { return s.p >= s.pages.length - 1; }
  function choiceRect(s, i) {
    if (D.tray) return D.tray(i, s.choices.length);
    var b = box(s), n = s.choices.length, bw = Math.min(180, (W - 4 * (n - 1)) / n);
    return { x: b.x + i * (bw + 4), y: b.y + b.h + 6, w: bw, h: 66 };
  }
  function box(s) {
    var h = 80, x = G.clamp(s.who.x - W / 2, 8, G.W - W - 8), y = s.who.y - h - 4 - (s.choices.length && !D.tray ? 74 : 0);
    y = Math.max(8, y);
    if (D.tray && s.choices.length) {   // la caja no pisa la bandeja: se aparta en horizontal hacia el otro lado
      var n = s.choices.length, t0 = D.tray(0, n), t1 = D.tray(n - 1, n), ty0 = Math.min(t0.y, t1.y) - 8, ty1 = Math.max(t0.y + t0.h, t1.y + t1.h) + 8;
      if (y < ty1 && y + h > ty0 && x < t0.x + t0.w + 8 && x + W > t0.x - 8) x = t0.x + t0.w / 2 > G.colAnchor().CX ? t0.x - 8 - W : t0.x + t0.w + 8;
    }
    return { x: x, y: y, w: W, h: h };
  }

  function advance() {
    var s = st; if (!s) return;
    if (!done(s)) { s.n = pageLen(s); return; }
    if (!lastPage(s)) { s.p++; s.n = 0; G.sfx('flip', { vol: 0.25 }); return; }
    if (s.choices.length) return;
    var cb = s.onEnd; st = null; if (cb) cb();
  }
  function pick(i) {
    var s = st; if (!s || !s.choices[i] || !pickable(s)) return;
    var ch = s.choices[i]; st = null; G.sfx('card_select', { vol: 0.5 }); if (ch.fn) ch.fn();
  }

  D.update = function (dt) {
    var s = st; if (!s) return;
    var prev = s.n;
    s.n = Math.min(pageLen(s), s.n + CPS * dt / 1000);
    if (Math.floor(s.n / 3) !== Math.floor(prev / 3) && !done(s)) { if (s.who.voice && G.Armor) G.Armor.snd('voice'); else G.sfx('hit', { pitch: 2.4 + (s.who.pitch || 0), vol: 0.05, vary: 0.2 }); }
    var m = inp.mouse, click = inp.hit('Mouse0'), i;
    if (inp.hit('Escape')) { if (!s.choices.length || true) { st = null; } return; }
    if (D.tray) return trayUpdate(s, click, m);
    if (done(s) && lastPage(s) && s.choices.length) {
      if (inp.hit('ArrowRight', 'KeyD')) s.sel = (s.sel + 1) % s.choices.length;
      if (inp.hit('ArrowLeft', 'KeyA')) s.sel = (s.sel + s.choices.length - 1) % s.choices.length;
      for (i = 0; i < s.choices.length; i++) if (inp.hit('Digit' + (i + 1))) { pick(i); return; }
      if (inp.hit('KeyE', 'Enter', 'Space')) { pick(s.sel); return; }
      if (click) for (i = 0; i < s.choices.length; i++) if (U.inR(choiceRect(s, i), m)) { pick(i); return; }
      if (click && U.inR(box(s), m)) return;
      return;
    }
    if (inp.hit('KeyE', 'Enter', 'Space') || (click && U.inR(box(s), m))) advance();
  };

  function trayUpdate(s, click, m) {   // Fase 3: bandeja de opciones (ver D.tray)
    var i, n = s.choices.length;
    if (n) {
      if (inp.hit('ArrowUp', 'KeyW', 'ArrowRight', 'KeyD')) s.sel = (s.sel + 1) % n;
      if (inp.hit('ArrowDown', 'KeyS', 'ArrowLeft', 'KeyA')) s.sel = (s.sel + n - 1) % n;
      for (i = 0; i < n; i++) if (inp.hit('Digit' + (i + 1))) { pick(i); return; }
      if (click) for (i = 0; i < n; i++) if (U.inR(choiceRect(s, i), m)) { pick(i); return; }
    }
    if (inp.hit('KeyE', 'Enter', 'Space')) { if (n && done(s) && lastPage(s)) pick(s.sel); else advance(); return; }
    if (click) {
      if (U.inR(box(s), m)) { if (!(n && done(s) && lastPage(s))) advance(); return; }
      var cb = n ? null : s.onEnd; st = null; if (cb) cb();   // toque fuera: cierra como "Adiós"
    }
  }
  D.draw = function (c) {
    var s = st; if (!s) return;
    var b = box(s), i, shown = Math.floor(s.n), txt = s.pages[s.p].join('\n').slice(0, shown).split('\n');
    c.save();
    // sombra, caja redondeada y cola
    c.fillStyle = 'rgba(0,0,0,0.4)'; rr(c, b.x + 3, b.y + 4, b.w, b.h, 12); c.fill();
    c.fillStyle = '#fff6df'; c.strokeStyle = '#2a1d3a'; c.lineWidth = 3; rr(c, b.x, b.y, b.w, b.h, 12); c.fill(); c.stroke();
    var tx = G.clamp(s.who.x, b.x + 22, b.x + b.w - 22), ty = b.y + b.h;
    var hasCh = s.choices.length && pickable(s);
    if (!s.choices.length || D.tray) { c.beginPath(); c.moveTo(tx - 9, ty - 1); c.lineTo(tx, ty + 11); c.lineTo(tx + 9, ty - 1); c.closePath(); c.fillStyle = '#fff6df'; c.fill(); c.stroke(); c.fillRect(0, 0, 0, 0); c.strokeStyle = '#fff6df'; c.lineWidth = 4; c.beginPath(); c.moveTo(tx - 7, ty); c.lineTo(tx + 7, ty); c.stroke(); }
    G.txt(c, s.who.name, b.x + 14, b.y + 15, 11, s.who.color || '#a0481c', 'left', '#fff6df');
    for (i = 0; i < txt.length; i++) {
      c.font = 'bold ' + FS + 'px "Courier New", monospace'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#2a1d3a';
      c.fillText(txt[i], b.x + 14, b.y + 40 + i * LH);
    }
    if (done(s) && (D.tray ? !lastPage(s) || !s.choices.length : !hasCh && !(s.choices.length && lastPage(s)))) {   // indicador de continuar
      var bob = Math.sin(Date.now() / 150) * 2;
      c.fillStyle = '#a0481c'; c.beginPath(); c.moveTo(b.x + b.w - 24, b.y + b.h - 15 + bob); c.lineTo(b.x + b.w - 14, b.y + b.h - 15 + bob); c.lineTo(b.x + b.w - 19, b.y + b.h - 8 + bob); c.closePath(); c.fill();
    }
    c.restore();
    if (hasCh) {
      for (i = 0; i < s.choices.length; i++) {
        var r = choiceRect(s, i), on = i === s.sel;
        U.button(c, r, s.choices[i].label, { size: 17, color: on ? '#c4601c' : '#4a3a66', hot: '#ff9a3c', border: on ? '#ffe9a0' : '#8a7aa6' });
      }
    }
  };

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }
  D.rr = rr;
})();
