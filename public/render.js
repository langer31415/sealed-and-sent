// Draws an invitation card on a canvas at print size (5x7 in @ 300 dpi).
// All artwork is generated procedurally here; no third-party images are used.
(function () {
  const W = 1500, H = 2100;
  const TEMPLATES = [
    { id: 'garden', name: 'Garden' }, { id: 'arch', name: 'Arch' }, { id: 'minimal', name: 'Minimal' },
    { id: 'confetti', name: 'Confetti' }, { id: 'deco', name: 'Deco' }, { id: 'night', name: 'Night sky' },
  ];
  const ACCENTS = ['#b5476a', '#2e6b57', '#2b4c8c', '#c0612b', '#7a5aa6', '#a08038', '#1f1f1f', '#d0435b'];

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const rng = (seed) => { let s = seed % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const seedOf = (s) => [...(s || 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7);

  function fmtDate(d, t) {
    if (!d) return '';
    const dt = new Date(d + 'T' + (t || '12:00'));
    let s = dt.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    if (t) s += ' · ' + dt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    return s;
  }

  async function loadFonts() {
    const f = ['400 60px "Cormorant Garamond"', 'italic 500 60px "Cormorant Garamond"', '600 60px "Cormorant Garamond"',
      '400 60px "Great Vibes"', '400 60px "Josefin Sans"', '700 60px "Josefin Sans"', '400 60px "Abril Fatface"'];
    try { await Promise.all(f.map((x) => document.fonts.load(x))); } catch (e) {}
  }

  function wrap(c, text, max) {
    const out = [];
    String(text || '').split('\n').forEach((para) => {
      let line = '';
      para.split(/\s+/).forEach((w) => {
        const t = line ? line + ' ' + w : w;
        if (c.measureText(t).width > max && line) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  }

  // ---------- decorations ----------
  function leaf(c, x, y, ang, len, col) {
    c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0); c.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0); c.fill();
    c.restore();
  }
  function sprig(c, x, y, ang, len, col, r) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.12, len, 0); c.stroke();
    for (let i = 1; i <= 7; i++) {
      const t = i / 8, px = len * t, py = -len * 0.12 * 4 * t * (1 - t) * 0.5;
      const l = 120 * (1 - t * 0.5) * (0.8 + r() * 0.4);
      leaf(c, px, py, -0.9 - r() * 0.3, l, col);
      leaf(c, px, py, 0.9 + r() * 0.3, l * 0.9, col);
    }
    c.restore();
  }

  const S = {
    garden: {
      paper: '#ffffff', ink: '#2c2a28', title: (d) => d.accent, titleFont: '400 190px "Great Vibes"', titleLH: 190,
      body: '"Cormorant Garamond"', area: [380, 1760], maxW: 1040,
      deco(c, d, r) {
        const g1 = mix(d.accent, '#ffffff', 0.25), g2 = mix(d.accent, '#ffffff', 0.55);
        sprig(c, -40, 260, -0.35, 640, g1, r); sprig(c, 160, -40, 0.95, 520, g2, r);
        sprig(c, W + 40, H - 260, Math.PI - 0.35, 640, g1, r); sprig(c, W - 160, H + 40, Math.PI + 0.95, 520, g2, r);
      },
    },
    arch: {
      paper: '#ffffff', ink: '#2c2a28', title: (d) => mix(d.accent, '#000000', 0.25), titleFont: 'italic 500 170px "Cormorant Garamond"', titleLH: 165,
      body: '"Cormorant Garamond"', area: [560, 1820], maxW: 900,
      deco(c, d) {
        const path = (x, y, w, h) => { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); };
        c.fillStyle = mix(d.accent, '#ffffff', 0.88); path(230, 200, 1040, 1700); c.fill();
        c.strokeStyle = d.accent; c.lineWidth = 4; path(195, 165, 1110, 1770); c.stroke();
      },
    },
    minimal: {
      paper: '#ffffff', ink: '#1f1d1b', title: () => '#1f1d1b', titleFont: '400 160px "Cormorant Garamond"', titleLH: 165,
      body: '"Cormorant Garamond"', area: [300, 1800], maxW: 1100,
      deco(c, d) {
        c.strokeStyle = d.accent; c.lineWidth = 3; c.strokeRect(90, 90, W - 180, H - 180);
        c.lineWidth = 1.5; c.strokeRect(115, 115, W - 230, H - 230);
      },
    },
    confetti: {
      paper: '#ffffff', ink: '#232323', title: (d) => d.accent, titleFont: '700 150px "Josefin Sans"', titleLH: 150, upper: true,
      body: '"Josefin Sans"', area: [520, 1600], maxW: 1100,
      deco(c, d, r) {
        const cols = [d.accent, mix(d.accent, '#ffcc33', 0.6), mix(d.accent, '#33aacc', 0.6), mix(d.accent, '#ffffff', 0.5)];
        for (let i = 0; i < 170; i++) {
          const top = i % 2 === 0, y = top ? r() * 420 : H - r() * 420, x = r() * W;
          c.fillStyle = cols[i % 4]; c.globalAlpha = 0.85;
          if (i % 3) { c.beginPath(); c.arc(x, y, 8 + r() * 22, 0, 7); c.fill(); }
          else { c.save(); c.translate(x, y); c.rotate(r() * 3); c.fillRect(-20, -6, 40 + r() * 20, 12); c.restore(); }
        }
        c.globalAlpha = 1;
      },
    },
    deco: {
      paper: (d) => mix(d.accent, '#000000', 0.78), ink: '#f4efe6', title: (d) => mix(d.accent, '#ffffff', 0.55), titleFont: '400 150px "Abril Fatface"', titleLH: 160,
      body: '"Josefin Sans"', area: [420, 1700], maxW: 1000, upperBody: true,
      deco(c, d) {
        const line = mix(d.accent, '#ffffff', 0.5);
        c.strokeStyle = line; c.lineWidth = 4; c.strokeRect(80, 80, W - 160, H - 160);
        c.lineWidth = 2; c.strokeRect(110, 110, W - 220, H - 220);
        [[110, 110, 0], [W - 110, 110, Math.PI / 2], [W - 110, H - 110, Math.PI], [110, H - 110, -Math.PI / 2]].forEach(([x, y, a]) => {
          c.save(); c.translate(x, y); c.rotate(a);
          for (let i = 1; i <= 5; i++) { c.beginPath(); c.arc(0, 0, i * 44, 0, Math.PI / 2); c.stroke(); }
          for (let i = 0; i <= 6; i++) { const t = (i / 6) * Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t) * 220, Math.sin(t) * 220); c.stroke(); }
          c.restore();
        });
      },
    },
    night: {
      paper: (d) => mix(d.accent, '#05060f', 0.8), ink: '#eef0f8', title: () => '#ffffff', titleFont: '400 190px "Great Vibes"', titleLH: 190,
      body: '"Cormorant Garamond"', area: [560, 1840], maxW: 1060,
      deco(c, d, r) {
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, mix(d.accent, '#05060f', 0.88)); g.addColorStop(1, mix(d.accent, '#05060f', 0.6));
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 240; i++) {
          c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; c.beginPath(); c.arc(r() * W, r() * H, 1.5 + r() * 3.5, 0, 7); c.fill();
        }
        c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(750, 300, 120, 0, 7); c.fill();
        c.fillStyle = mix(d.accent, '#05060f', 0.87); c.beginPath(); c.arc(800, 265, 110, 0, 7); c.fill();
      },
    },
  };

  // Draws at print size by default; pass a smaller pixel width for a sharp on-screen version.
  function draw(cv, d, width = W) {
    const z = Math.min(W, Math.max(100, Math.round(width))) / W;
    cv.width = Math.round(W * z); cv.height = Math.round(H * z);
    const c = cv.getContext('2d'); c.scale(z, z);
    const T = S[d.template] || S.garden, r = rng(seedOf(d.title + d.template));
    const accent = /^#[0-9a-f]{6}$/i.test(d.accent || '') ? d.accent : ACCENTS[0];
    d = { ...d, accent };
    c.fillStyle = typeof T.paper === 'function' ? T.paper(d) : T.paper; c.fillRect(0, 0, W, H);
    T.deco(c, d, r);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    if ('letterSpacing' in c) c.letterSpacing = '0px';

    // Build text blocks, measure, then centre vertically in the template's area.
    let B, k; const muted = mix(T.ink, typeof T.paper === 'function' ? T.paper(d) : T.paper, 0.35);
    const add = (text, font, lh, color, opts = {}) => { if (!text) return;
      const t = opts.upper ? text.toUpperCase() : text;
      // A single long word shrinks only its own block; `k` shrinks the whole card to fit its height.
      for (let s = k; ; s *= 0.95) {
        const f = font.replace(/(\d+)px/, (_, n) => n * s + 'px'), sp = (opts.sp || 0) * s;
        c.font = f; if ('letterSpacing' in c) c.letterSpacing = sp + 'px';
        const lines = wrap(c, t, T.maxW);
        if (s > 0.1 && lines.some((ln) => c.measureText(ln).width > T.maxW + 2)) continue;
        lines.forEach((ln) => B.push({ ln, font: f, lh: lh * s, color, sp }));
        return;
      }
    };
    const gap = (h) => B.push({ gap: h * k });
    const bf = T.body, [top, bot] = T.area;
    let total;
    // Shrink the text until it fits, so long wording can't run off the card.
    for (k = 1; ; k -= 0.04) {
    B = [];
    add(d.pre, `400 40px ${bf}`, 60, muted, { upper: true, sp: 8 }); gap(30);
    add(d.title, T.titleFont, T.titleLH, T.title(d), { upper: T.upper }); gap(20);
    add(d.hosts, `italic 500 56px ${bf}`, 70, T.ink); gap(40);
    B.push({ orn: true, lh: 50 * k }); gap(40);
    add(fmtDate(d.date, d.time), `600 44px ${bf}`, 64, T.ink, { upper: true, sp: 5 }); gap(14);
    add(d.venue, `600 56px ${bf}`, 70, T.ink);
    add(d.addr, `400 42px ${bf}`, 58, muted); gap(40);
    add(d.msg, `400 48px ${bf}`, 66, T.ink, { upper: T.upperBody }); gap(30);
    if (d.deadline) add('Kindly reply by ' + new Date(d.deadline + 'T12:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric' }),
      `italic 500 42px ${bf}`, 58, muted);

    total = B.reduce((a, b) => a + (b.gap || b.lh), 0);
    if (total <= bot - top || k < 0.3) break;
    }
    let y = top + Math.max(0, (bot - top - total) / 2);
    B.forEach((b) => {
      if (b.gap) { y += b.gap; return; }
      if (b.orn) {
        c.strokeStyle = c.fillStyle = typeof T.paper === 'function' ? mix(d.accent, '#ffffff', 0.45) : d.accent; c.lineWidth = 3;
        const m = y + b.lh / 2;
        c.beginPath(); c.moveTo(W / 2 - 170, m); c.lineTo(W / 2 - 30, m); c.moveTo(W / 2 + 30, m); c.lineTo(W / 2 + 170, m); c.stroke();
        c.save(); c.translate(W / 2, m); c.rotate(Math.PI / 4); c.fillRect(-11, -11, 22, 22); c.restore();
        y += b.lh; return;
      }
      c.font = b.font; c.fillStyle = b.color; if ('letterSpacing' in c) c.letterSpacing = b.sp + 'px';
      y += b.lh; c.fillText(b.ln, W / 2 + b.sp / 2, y - b.lh * 0.22);
    });
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    return cv;
  }

  // Draws to match the size the canvas has on screen, so small text stays readable.
  const preview = (cv, d) => draw(cv, d, cv.clientWidth ? cv.clientWidth * (window.devicePixelRatio || 1) : W);

  window.SS = { draw, preview, loadFonts, fmtDate, TEMPLATES, ACCENTS, W, H, mix };
})();
