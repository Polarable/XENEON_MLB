// Slate look: the red strip on the left (or across the top on the phone) with a dithered baseball and the
// date in dot-matrix. Values come from the Slate daily-graphic renderer: a 4x4 ordered (Bayer) dither drawn
// as 6px white squares at 90% opacity, fading out over its bottom part so it never reaches the date.
const Slate = (() => {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // A baseball, lit from the upper left, with its two seams: brightness 0..1 at (x, y) in a unit box.
  function ball(x, y) {
    const dx = x - .5, dy = y - .5, r = Math.hypot(dx, dy);
    const R = .4;
    if (r > R) return 0;
    const z = Math.sqrt(Math.max(0, R * R - r * r)) / R;
    let v = .25 + .75 * Math.max(0, (-dx * .55 - dy * .6 + z * .8));
    // Seams: two arcs that curl in from the left and right edges.
    for (const s of [-1, 1]) {
      const d = Math.abs(Math.hypot(dx - s * .46, dy) - .26);
      if (d < .022) v *= .2;
      else if (d < .05 && Math.round((Math.atan2(dy, dx - s * .46) * 30)) % 2 === 0) v *= .55;   // stitches
    }
    return Math.min(1, v);
  }

  function paint(canvas, { cell = 6, fade = 0.36 } = {}) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,.9)";
    const cols = Math.floor(w / cell), rows = Math.floor(h / cell);
    const size = Math.min(w, h);
    const ox = (w - size) / 2, oy = (h - size) / 2;
    for (let j = 0; j < rows; j++) {
      // Fade out over the bottom part of the image.
      const f = fade ? Math.min(1, (rows - j) / (rows * fade)) : 1;
      for (let i = 0; i < cols; i++) {
        const v = ball((i * cell + cell / 2 - ox) / size, (j * cell + cell / 2 - oy) / size) * f;
        if (v * 16 > BAYER[(j % 4) * 4 + (i % 4)] + .5) ctx.fillRect(i * cell, j * cell, cell - .6, cell - .6);
      }
    }
  }

  // MM.DD in Eastern time, like the scoreboard's calendar.
  function date() { const d = etYmd(); return `${d.slice(5, 7)}.${d.slice(8, 10)}`; }

  function init() {
    const strip = document.getElementById("strip"); if (!strip) return;
    const cv = strip.querySelector("canvas");
    const dt = strip.querySelector(".s-date");
    const draw = () => { dt.textContent = date(); paint(cv, { cell: +cv.dataset.cell || 6, fade: cv.dataset.fade != null ? +cv.dataset.fade : .36 }); };
    draw();
    addEventListener("resize", draw);
    if (document.fonts?.ready) document.fonts.ready.then(draw);
    setInterval(() => { if (dt.textContent !== date()) draw(); }, 60_000);
  }
  return { init, paint };
})();
