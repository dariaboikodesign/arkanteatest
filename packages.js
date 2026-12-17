// Project the three lunar prints from the brand photograph onto round tea tins.
const packages = (() => {
  const print = new Image();
  print.src = 'assets/moons.webp';
  const logo = document.querySelector('.brand img');
  const labels = [
    { top: 72, bottom: 177, lid: ['#fff7ea', '#fed29b', '#ce7d59'] },
    { top: 183, bottom: 294, lid: ['#fff1dc', '#ffc19f', '#a85471'] },
    { top: 302, bottom: 424, lid: ['#eee2ff', '#ceb3e8', '#6d4b90'] },
  ];
  const styles = { dian: 0, milan: 1, tie: 2, bai: 0, long: 1, jasmine: 1, puer: 2, dahong: 1 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame,
    items = [],
    last = 0;

  function draw({ ctx, index, layer }, t) {
    const { top, bottom, lid } = labels[index];
    const tilt = 0.29 + Math.sin(t * 0.96 + layer * 3) * 0.045;
    const turn = 0.07 + 0.11 * Math.sin(t * 0.75 + layer);
    const radius = 180;
    const ry = radius * Math.sin(tilt);
    const body = radius * 0.82 * Math.cos(tilt);
    const cap = radius * 0.21;
    const y = (ctx.canvas.height - body - cap) / 2;
    const seam = y + cap;

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.save();
    ctx.translate(ctx.canvas.width / 2, 0);
    function band(start, end) {
      ctx.beginPath();
      ctx.ellipse(0, start, radius, ry, 0, Math.PI, 0, true);
      ctx.ellipse(0, end, radius, ry, 0, 0, Math.PI);
      ctx.closePath();
    }
    function gradient(x1, x2, stops) {
      const fill = ctx.createLinearGradient(x1, 0, x2, 0);
      for (const [at, color] of stops) fill.addColorStop(at, color);
      return fill;
    }
    // Correct the perspective already present in the photographed labels.
    ctx.save();
    band(seam, seam + body);
    ctx.clip();
    for (let x = -radius; x < radius; x += 2) {
      const angle = Math.asin((x + 1) / radius);
      const u = Math.min(1.51, Math.max(-1.51, angle - turn));
      const sx = 350 + 127 * Math.sin(u);
      const bend = 7 * (1 - Math.cos(u));
      const sy = top - bend;
      const dy = seam + ry * Math.cos(angle);
      ctx.drawImage(print, sx - 1, sy, 2, bottom - top, x, dy - 2, 2.5, body + 4);
    }
    ctx.fillStyle = gradient(-radius, radius, [
      [0, '#47224060'],
      [0.09, '#fff5ea22'],
      [0.29, '#fff6dc35'],
      [0.53, '#ffecdc00'],
      [0.92, '#37183753'],
      [1, '#f6dbff73'],
    ]);
    ctx.fillRect(-radius, y, 2 * radius, ctx.canvas.height);
    ctx.restore();

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#46234366';
    ctx.beginPath();
    ctx.ellipse(0, seam + body - 1, radius - 1, ry, 0, 0, Math.PI);
    ctx.stroke();
    band(y, seam);
    ctx.fillStyle = gradient(-radius, radius, [
      [0, lid[1]],
      [0.15, lid[0]],
      [0.44, lid[1]],
      [0.91, lid[2]],
      [1, lid[1]],
    ]);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, seam, radius, ry, 0, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = gradient(-radius, radius, [
      [0, lid[0]],
      [0.57, '#fff3de'],
      [1, lid[1]],
    ]);
    ctx.beginPath();
    ctx.ellipse(0, y, radius, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fffcddce';
    ctx.stroke();
    ctx.scale(1, Math.sin(tilt));
    ctx.translate(0, y / Math.sin(tilt));
    ctx.rotate(turn);
    ctx.globalAlpha = 0.65;
    if (logo.naturalWidth) ctx.drawImage(logo, -42, -48, 84, 96);
    ctx.restore();
  }
  function paint(now) {
    frame = null;
    if (!items.length || !print.naturalWidth) return;
    // Idle until the next hover or focus when both previews are transparent.
    if (last && getComputedStyle(items[0].ctx.canvas).opacity === '0') return;
    if (now - last > 32 || !last) {
      for (const item of items) draw(item, reduce.matches ? 0 : now / 1000);
      last = now;
    }
    if (!reduce.matches) frame = requestAnimationFrame(paint);
  }
  function resume() {
    if (!frame && items.length) frame = requestAnimationFrame(paint);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    items = [];
  }
  function show(root) {
    stop();
    items = [...root.querySelectorAll('.tin')].map((canvas, layer) => ({
      layer,
      index: styles[canvas.dataset.print],
      ctx: canvas.getContext('2d'),
    }));
    if (items[0].index === items[1].index) items[1].index = 2;
    items[0].ctx.canvas.ontransitionrun = () => {
      last = 0;
      resume();
    };
    items[0].ctx.canvas.ontransitionend = resume;
    last = 0;
    if (print.naturalWidth) paint(performance.now());
  }
  print.onload = resume;
  addEventListener('resize', resume);
  reduce.addEventListener('change', () => {
    if (!frame) paint(performance.now());
  });
  return { show, stop };
})();
