/**
 * Jan, the DeskBreak Coder page companion.
 * Original artwork by SwainWongStudio, distributed through codex-pets.net.
 * Props and effects are drawn on a canvas on top of the original sprite cells.
 */
(function pageJanCompanion(global) {
  "use strict";

  const script = document.currentScript;
  const atlasUrl = (script && script.dataset.atlas) ||
    new URL("assets/pets/jan-atlas.webp", script ? script.src : location.href).href;

  const desktop = global.matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");

  const W = 192, H = 208;            // one sprite cell
  const PADX = 34, PADY = 62;        // head room for effects around the cell
  const CW = W + PADX * 2, CH = H + PADY + 6;
  const FPS = 15;
  const ROW = { 0: 0, 3: 1, 5: 2, 6: 3, 8: 4 };   // original row -> trimmed atlas row

  const ink = "#171619", charcoal = "#39383b", gray = "#929195";
  const metal = "#c5c4c7", paper = "#faf9fa", skin = "#fff";
  const cache = new Map();
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const smooth = (n) => { const v = clamp(n); return v * v * (3 - 2 * v); };

    function paint(ctx, outline, fill, stroke = ink, width = 1.45) {
        let path = cache.get(outline);
        if (!path) { path = new Path2D(outline); cache.set(outline, path); }
        if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(path); }
    }
    function line(ctx, coords, color = ink, width = 1.45) {
        ctx.beginPath();
        for (let i=0; i<coords.length; i+=2) {
            if (i) ctx.lineTo(coords[i],coords[i+1]); else ctx.moveTo(coords[i],coords[i+1]);
        }
        ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
    }
    function dot(ctx,x,y,rx,ry,fill,stroke=null,width=1,angle=0) {
        ctx.beginPath(); ctx.ellipse(x,y,rx,ry,angle,0,2*Math.PI);
        if (fill) { ctx.fillStyle=fill; ctx.fill(); }
        if (stroke) { ctx.lineWidth=width; ctx.strokeStyle=stroke; ctx.stroke(); }
    }
    function placed(ctx,x,y,angle,draw) {
        ctx.save(); ctx.translate(x,y); ctx.rotate(angle); draw(); ctx.restore();
    }
    function headphones(ctx,t) {
        paint(ctx,"M 68 62 C 62 44 66 25 82 16 C 95 7 113 10 125 19 Q 135 27 137 42 L 134 44 Q 130 28 121 23 C 110 14 95 13 84 21 Q 67 31 72 55 Z",charcoal,ink,1.6);
        paint(ctx,"M 67 47 Q 65 29 82 18 Q 99 7 116 17",null,gray,1);
        placed(ctx,76,58,-.27,() => {
            dot(ctx,0,0,6.2,10.8,charcoal,ink,1.7);
            dot(ctx,-1,0,3.5,8,gray,ink,1.1); line(ctx,[-2,-4,-2,3],metal,.75);
        });
        const beat=t%3.3;
        if (beat<2.0) {
            const rise=beat/2;
            ctx.save(); ctx.globalAlpha=Math.min(1,beat*7,(2-beat)*4);
            placed(ctx,148+rise*4,48-rise*9,-.08,() => {
                paint(ctx,"M 0 9 L 0 -1 L 6 -3 L 6 5",null,charcoal,1.45);
                dot(ctx,-1.6,9,2.3,1.4,charcoal); dot(ctx,4.5,5.2,2.2,1.4,charcoal);
            }); ctx.restore();
        }
    }
  /* ---------- timelines: [phase, seconds] ---------- */
  const idles = {
    code:   [["code", 7]],
    music:  [["music", 8]],
    nod:    [["nod", 6]],
  };
  const events = {
    wave:   [["wave", 2.4]],
    sleep:  [["doze", 5.5], ["startle", .7], ["shake", 1.2]],
    energy: [["drink", 2], ["powerup", 1.1], ["turbo", 4], ["cooldown", 2.2], ["doze", 2.4], ["startle", .7], ["shake", 1.2]],
  };

  /* ---------- sprite helpers ---------- */
  let atlas;
  function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  const base = canvas(W, H), headLayer = canvas(W, H), actor = canvas(CW, CH), tint = canvas(CW, CH), sil = canvas(CW, CH);

  function cell(ctx, row, col, sx = 0, sy = 0, w = W, h = H, dx = sx, dy = sy) {
    ctx.drawImage(atlas, col * W + sx, ROW[row] * H + sy, w, h, dx, dy, w, h);
  }
  function closedEyes(ctx) {
    cell(ctx, 0, 2, 97, 60, 13, 11, 97, 57);
    cell(ctx, 0, 2, 112, 61, 11, 12, 112, 58);
  }
  const typing = [0, 1, 3, 1, 0, 5];
  function fingers(ctx, step) {
    const col = typing[Math.floor(step) % typing.length];
    if (!col) return;
    ctx.clearRect(77, 135, 15, 14);
    cell(ctx, 0, col, 77, 135, 15, 14);
  }

  // The seated pose. The head nods, shakes and droops by bending the rows of the
  // original drawing, fading to zero at the shoulders, so the linework never splits.
  function seated(ctx, o) {
    const b = base.getContext("2d");
    b.clearRect(0, 0, W, H);
    cell(b, 0, 0);
    if (o.step !== undefined) fingers(b, o.step);
    if (o.closed) closedEyes(b);
    if (o.angry) {
      line(b, [99, 50.5, 110, 54], ink, 2.2);
      line(b, [117, 57.5, 125, 55], ink, 2.2);
    }
    const dx = o.dx || 0, dy = o.dy || 0, a = o.angle || 0;
    const h = headLayer.getContext("2d");
    h.clearRect(0, 0, W, H);
    h.drawImage(base, 0, 0);
    if (o.headphones !== undefined) headphones(h, o.headphones);
    const NECK = 98;
    ctx.drawImage(headLayer, 0, NECK, W, H - NECK, 0, NECK, W, H - NECK);
    for (let y = NECK - 1; y >= 0; y--) {
      const w = 1 - smooth((y - 60) / (NECK - 60));
      const x = (dx + a * (84 - Math.min(y, 84))) * w;
      ctx.drawImage(headLayer, 0, y, W, 1, x, y + dy * w, W, 1.6);
    }
  }

  /* ---------- extra drawings ---------- */
  // generic energy drink: no brand marks
  function can(ctx, held) {
    paint(ctx, "M -7 -12 Q -6 -15 -4 -15 L 4 -15 Q 7 -15 7 -12 L 7 10 Q 7 13 4 14 H -4 Q -7 13 -7 10 Z", metal, ink, 1.5);
    paint(ctx, "M -6 -9 L 6 -11 L 6 8 L -6 10 Z", "#4b67a8", null);
    paint(ctx, "M 2 -8 L -3 1 L 0 1 L -2 8 L 4 -2 L 1 -2 Z", "#f2d263", ink, .8);
    dot(ctx, 0, -13.6, 6, 1.8, paper, ink, .9);
    if (held) paint(ctx, "M -8 0 Q -8 -3 -5 -4 L -2 -5 Q 0 -5 0 -3 L -3 -1 L -4 1 Q -3 2 -3 3 L -7 5 Z", skin, ink, 1.1);
  }
  function floorCan(ctx) { placed(ctx, 170, 181, -.03, () => can(ctx, false)); }

  function zees(ctx, t) {
    for (let i = 0; i < 3; i++) {
      const k = ((t * .55) + i / 3) % 1, s = 4 + k * 7, x = 146 + k * 22, y = 40 - k * 40;
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 5, (1 - k) * 3);
      line(ctx, [x, y, x + s, y, x, y + s, x + s, y + s], charcoal, 1.5 + k);
      ctx.restore();
    }
  }
  function bang(ctx, x, y, s) {
    placed(ctx, x, y, .18, () => {
      ctx.scale(s, s);
      paint(ctx, "M -4 -18 L 5 -18 L 2 2 L -2 2 Z", paper, ink, 2);
      dot(ctx, 0, 9, 3.6, 3.6, paper, ink, 2);
    });
  }
  function notes(ctx, t) {
    for (let i = 0; i < 2; i++) {
      const k = (t * .45 + i * .5) % 1, x = 150 + k * 10 + Math.sin(k * 7) * 3, y = 46 - k * 34;
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 6, (1 - k) * 4);
      line(ctx, [x, y + 11, x, y, x + 7, y - 2, x + 7, y + 8], charcoal, 1.6);
      dot(ctx, x - 2, y + 11, 2.7, 1.8, charcoal); dot(ctx, x + 5, y + 8, 2.7, 1.8, charcoal);
      ctx.restore();
    }
  }
  /* ---------- power-up ---------- */
  const hues = ["#ff4f6d", "#ff9a2e", "#ffe03a", "#4fdc68", "#31d6e8", "#4a86ff", "#a66bff", "#ff62c0"];
  function rainbow(src, t) {
    const g = tint.getContext("2d");
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    g.clearRect(0, 0, CW, CH);
    g.drawImage(src, 0, 0);
    const shift = Math.floor(t * 14);
    for (const [mode, alpha] of [["multiply", .72], ["screen", .42]]) {
      g.globalCompositeOperation = mode; g.globalAlpha = alpha;
      for (let i = 0; i * 24 < CH; i++) {
        g.fillStyle = hues[(i + shift) % hues.length];
        g.fillRect(0, i * 24, CW, 24);
      }
    }
    g.globalCompositeOperation = "destination-in"; g.globalAlpha = 1;
    g.drawImage(src, 0, 0);
    return tint;
  }
  function glow(ctx, src, t) {
    const s = sil.getContext("2d");
    s.globalCompositeOperation = "source-over"; s.clearRect(0, 0, CW, CH); s.drawImage(src, 0, 0);
    s.globalCompositeOperation = "source-in"; s.fillStyle = hues[Math.floor(t * 14 + 3) % hues.length]; s.fillRect(0, 0, CW, CH);
    for (let i = 0; i < 8; i++) ctx.drawImage(sil, Math.cos(i * Math.PI / 4) * 4, Math.sin(i * Math.PI / 4) * 4);
  }
  function turboExtras(ctx, t) {
    const f = Math.floor(t * FPS);
    for (let i = 0; i < 5; i++) {                       // speed lines
      const y = 52 + i * 31 + (f * 13 % 11), x = -26 + ((f * 17 + i * 23) % 20);
      line(ctx, [x, y, x + 24, y], ink, 2.2);
    }
    for (let i = 0; i < 4; i++) {                       // code flying out of the laptop
      const k = (t * 1.9 + i * .25) % 1, x = 160 + k * 34, y = 100 - k * (50 + i * 22);
      const c = hues[(i * 2 + f) % hues.length];
      ctx.save(); ctx.globalAlpha = clamp((1 - k) * 3);
      if (i % 2) { line(ctx, [x, y - 5, x - 6, y, x, y + 5], ink, 4); line(ctx, [x, y - 5, x - 6, y, x, y + 5], c, 2); }
      else { line(ctx, [x, y - 5, x + 6, y, x, y + 5], ink, 4); line(ctx, [x, y - 5, x + 6, y, x, y + 5], c, 2); }
      ctx.restore();
    }
    for (let i = 0; i < 3; i++) {                       // key impact ticks
      if ((f + i) % 3) continue;
      line(ctx, [72 + i * 9, 130, 68 + i * 12, 119], ink, 2);
    }
  }

  /* ---------- one frame of one phase ---------- */
  function drawPhase(ctx, phase, t, dur) {
    const blink = t % 3.7 > 3.5;

    switch (phase) {
      case "code":
        seated(ctx, { step: t * 7, closed: blink });
        break;
      case "music": {
        const beat = Math.abs(Math.sin(t * Math.PI * 1.7));
        seated(ctx, { step: t * 4, closed: t % 4 > 1.4, headphones: t, angle: beat * .085 - .025, dy: beat * 2.4 });
        notes(ctx, t);
        break;
      }
      case "nod": {                      // drifting off, catching himself
        const k = (t % 3) / 3, drop = k < .8 ? smooth(k / .8) : 1 - smooth((k - .8) / .08);
        seated(ctx, { closed: drop > .3, angle: drop * .16, dy: drop * 5, dx: drop * 2 });
        break;
      }
      case "wave":
        cell(ctx, 3, t < .16 || t > dur - .25 ? 0 : [1, 2][Math.floor(t * 5) % 2]);
        break;
      case "shake": {
        const decay = 1 - smooth((t - .65) / .45), s = Math.sin(t * 26) * decay;
        seated(ctx, { closed: t < .95, dx: s * 4.5, angle: s * .075 });
        if (t < .8) for (const side of [-1, 1]) {
          const x = 103 + side * (54 + Math.abs(s) * 3);
          line(ctx, [x, 24, x + side * 5, 34, x + side * 6, 46], charcoal, 2);
        }
        break;
      }
      case "drink": {
        const lift = smooth((t - .25) / .35) * (1 - smooth((t - 1.65) / .3));
        const tip = smooth((t - .6) / .25) * (1 - smooth((t - 1.55) / .15));
        cell(ctx, 8, 1);
        if (tip > .5) closedEyes(ctx);
        placed(ctx, 117 - lift * 6, 112 - lift * 22, -.05 - .75 * tip, () => { ctx.scale(1.15, 1.15); can(ctx, true); });
        break;
      }
      case "powerup":
        seated(ctx, { angry: t > .45, step: t * 12 });
        break;
      case "turbo": {
        const f = Math.floor(t * FPS);
        seated(ctx, { angry: true, step: f * 2 + (f % 2), dy: f % 2 ? 3 : 0, dx: f % 4 < 2 ? 1.5 : 3.5, angle: .07 + (f % 2) * .035 });
        break;
      }
      case "cooldown": {                 // typing slows from fast to almost nothing
        const k = clamp(t / dur);
        seated(ctx, { step: 18 * t - 3.8 * t * t, closed: k > .72, angle: k * .12, dy: k * 4 });
        break;
      }
      case "doze": {
        if (t < .5) cell(ctx, 5, 2);
        else if (t < 1) cell(ctx, 5, 3);
        else {
          ctx.save(); ctx.translate(0, Math.sin(t * 2.2) > 0 ? 1 : 0); cell(ctx, 5, 4); ctx.restore();
          zees(ctx, t - 1);
        }
        break;
      }
      case "startle": {
        const hop = Math.sin(Math.PI * clamp(t / .35)) * 11;
        ctx.save(); ctx.translate(0, -hop); cell(ctx, 3, 2); ctx.restore();
        bang(ctx, 162, 24, .8 + .4 * Math.sin(Math.PI * clamp(t / .3)));
        break;
      }
    }
  }

  function render(out, phase, t, story, dur) {
    const a = actor.getContext("2d");
    a.clearRect(0, 0, CW, CH);
    a.save(); a.translate(PADX, PADY); a.lineCap = a.lineJoin = "round";
    drawPhase(a, phase, t, dur);
    a.restore();

    out.clearRect(0, 0, CW, CH);
    const overlay = (fn) => {
      out.save(); out.translate(PADX, PADY); out.lineCap = out.lineJoin = "round"; fn(); out.restore();
    };
    if (story === "energy" && phase !== "drink") overlay(() => floorCan(out));
    const powered = story === "energy" && (phase === "powerup" || phase === "turbo" || (phase === "cooldown" && t < .9));
    if (!powered) { out.drawImage(actor, 0, 0); return; }

    // power-up: pulse bigger, then stay big while turbo runs
    let scale = 1.12;
    if (phase === "powerup") scale = [1, 1.1, 1, 1.16, 1.05, 1.2, 1.08, 1.12][Math.min(7, Math.floor(t / dur * 8))];
    if (phase === "cooldown") scale = 1.12 - .12 * smooth(t / .9);
    const colored = rainbow(actor, t);
    out.save();
    out.translate(PADX + 96, PADY + 200); out.scale(scale, scale); out.translate(-PADX - 96, -PADY - 200);
    if (phase !== "cooldown") glow(out, actor, t);
    out.globalAlpha = 1; out.drawImage(actor, 0, 0);
    out.globalAlpha = phase === "cooldown" ? 1 - smooth(t / .9) : 1;
    out.drawImage(colored, 0, 0);
    out.restore();
    if (phase === "turbo") overlay(() => turboExtras(out, t));
  }

  /* ---------- scheduler ---------- */
  const between = (a, b) => a + Math.random() * (b - a);
  function bagPicker(names) {
    let bag = [], last = "";
    return () => {
      if (!bag.length) bag = names.slice();
      const pool = bag.filter((n) => n !== last);
      const from = pool.length ? pool : bag;
      last = from[Math.floor(Math.random() * from.length)];
      bag.splice(bag.indexOf(last), 1);
      return last;
    };
  }

  function mount(host, options = {}) {
    const gap = options.eventGap || [15, 30];
    const root = document.createElement("div");
    root.className = "page-jan";
    root.setAttribute("aria-hidden", "true");
    const view = canvas(CW, CH);
    view.className = "page-jan-sprite";
    root.appendChild(view);
    host.appendChild(root);
    const ctx = view.getContext("2d");

    const nextIdle = bagPicker(Object.keys(idles));
    const nextEvent = bagPicker(Object.keys(events));
    const reduced = global.matchMedia("(prefers-reduced-motion: reduce)");
    let name = "code", isEvent = false, step = 0, t = 0, untilEvent = between(...gap);
    let visible = false, raf = 0, last = null, painted = "";

    function start(next, event) {
      name = next; isEvent = event; step = 0; t = 0; painted = "";
      root.dataset.state = next;
      if (options.onState) options.onState(next);
    }
    function timeline() { return (isEvent ? events : idles)[name]; }
    function advance(dt) {
      t += dt;
      if (!isEvent) {
        untilEvent -= dt;
        if (untilEvent <= 0) return start(nextEvent(), true);
      }
      if (t < timeline()[step][1]) return;
      t -= timeline()[step][1];
      if (++step < timeline().length) return;
      if (isEvent) untilEvent = between(...gap);
      start(nextIdle(), false);
    }
    function draw() {
      const [phase, dur] = timeline()[step];
      const frame = Math.floor(t * FPS), key = step + ":" + frame;
      if (key === painted) return;
      painted = key;
      render(ctx, phase, frame / FPS, name, dur);
    }
    function tick(now) {
      if (last !== null) advance(Math.min(.1, (now - last) / 1000));
      last = now;
      draw();
      raf = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(raf); raf = 0; last = null;
      if (reduced.matches) { start("code", false); draw(); }
      else if (desktop.matches && visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    desktop.addEventListener("change", sync);
    start("code", false);
    draw();
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(root);

    return {
      play(next) {
        if (reduced.matches) return;
        if (events[next]) start(next, true);
        else if (idles[next]) start(next, false);
        else return;
        untilEvent = between(...gap);
        draw();
      },
    };
  }

  const ready = new Promise((resolve, reject) => {
    atlas = new Image();
    atlas.onload = () => resolve();
    atlas.onerror = () => reject(new Error("Jan atlas could not be loaded: " + atlasUrl.slice(0, 80)));
  });
  global.JanPet = { ready, mount, render, idles, events, size: [CW, CH] };

  const host = document.querySelector("[data-jan-pet], .contact-section, .interior-contact, .directory-grid");
  if (!host || document.body.classList.contains("error-page")) return;
  function loadOnDesktop() {
    if (!desktop.matches) return;
    desktop.removeEventListener("change", loadOnDesktop);
    atlas.src = atlasUrl;
    ready.then(() => {
      host.classList.add("page-jan-host", "page-jan-host-contact");
      global.JanPet.instance = mount(host);
    }).catch((error) => console.warn(error.message));
  }
  desktop.addEventListener("change", loadOnDesktop);
  loadOnDesktop();
})(window);
