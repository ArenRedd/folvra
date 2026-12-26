(() => {
  const art = document.querySelector(".foundation-art");
  const canvas = art.querySelector(".arch-assembly");
  const source = art.querySelector(".stone");
  const scrollport = art.closest(".page");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const context = canvas.getContext("2d");
  if (!context) return;

  // Coordinates follow the painted joints in the original 650 × 392 study.
  const pieces = [];
  const add = (outline, specimen, x, y, width, height) =>
    pieces.push({ outline, specimen, x, y, width, height });
  const band = (left, top, right, bottom, specimen) => add(
    [[left, top], [right, top], [right, bottom], [left, bottom]],
    specimen, (left + right) / 2, (top + bottom) / 2, right - left, bottom - top
  );
  band(190, 366, 650, 392, 5);
  band(192, 329, 352, 366, 3);
  band(215, 293, 352, 329, 3);
  band(253, 258, 352, 293, 3);
  band(288, 204, 352, 258, 4);
  const bounds = [[352,366],[352,290],[352,205],[402,205],[449,205],
    [487,205],[529,205],[570,205],[623,205],[623,290],[623,366]];
  for (let i = 1; i < bounds.length; i++) {
    const a = bounds[i - 1], b = bounds[i], center = [487,366];
    const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
    add([center, a, b], (i - 1) % 3, center[0] + (x - center[0]) * .82,
      center[1] + (y - center[1]) * .82, i === 1 || i === 10 ? 30 : 43, 40);
  }
  for (let i = 0; i < 4; i++) band(623, 206 + i * 40, 650, 246 + i * 40, i % 2 ? 3 : 4);

  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => x * x * (3 - 2 * x);
  let sprites, frame = 0, near = false, loading = false;
  // Rasterize each painted fragment once so scrolling only moves small cutouts.
  function cutPaintedStone(piece) {
    const xs = piece.outline.map(point => point[0]);
    const ys = piece.outline.map(point => point[1]);
    const left = Math.min(...xs), top = Math.min(...ys);
    const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
    const crop = document.createElement("canvas");
    const scale = Math.min(3, source.naturalWidth / 650);
    crop.width = Math.ceil(width * scale);
    crop.height = Math.ceil(height * scale);
    const brush = crop.getContext("2d");
    brush.scale(crop.width / width, crop.height / height);
    brush.translate(-left, -top);
    brush.beginPath();
    piece.outline.forEach(([x, y], i) => i ? brush.lineTo(x, y) : brush.moveTo(x, y));
    brush.closePath();
    brush.clip();
    brush.drawImage(source, 0, 0, 650, 392);
    return {crop, left, top, width, height};
  }
  async function prepare() {
    if (loading) return;
    loading = true;
    try {
      const images = Array.from({length: 6}, (_, i) => {
        const image = new Image();
        image.src = "./art/arch-block-" + (i + 1) + ".png";
        return image;
      });
      await Promise.all([source, ...images].map(image => image.decode()));
      pieces.forEach(piece => { piece.painted = cutPaintedStone(piece); });
      sprites = images;
      schedule();
    } catch { art.classList.remove("is-assembling"); }
  }
  function paint() {
    frame = 0;
    if (!sprites || reduced.matches || !near || document.hidden) {
      art.classList.remove("is-assembling");
      return;
    }
    const rect = art.getBoundingClientRect();
    const vh = scrollport.clientHeight;
    const top = rect.top - scrollport.getBoundingClientRect().top;
    const progress = clamp((vh * 1.02 - top - rect.height * .52) / Math.min(vh * .52, rect.height * .69));
    art.style.setProperty("--hand-arrival", ease(clamp((progress - .62) / .36)).toFixed(3));
    art.classList.toggle("is-assembling", progress < 1);
    if (progress >= 1) return;
    const scale = Math.min(devicePixelRatio, 2, 2048 / rect.width);
    const w = Math.max(1, Math.round(rect.width * scale));
    const h = Math.max(1, Math.round(rect.height * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    context.setTransform(w / 650, 0, 0, h / 392, 0, 0);
    context.clearRect(0, 0, 650, 392);
    pieces.forEach((piece, i) => {
      const {x, y, width, height} = piece;
      const delay = (366 - y) / 800;
      const t = ease(clamp((progress - delay) / (1 - delay)));
      const travel = 1 - t;
      const painted = ease(clamp((t - .39) / .5));
      context.save();
      context.translate(x + ((x - 480) * .29 + Math.sin(i * 2.1) * 16) * travel,
        y - (30 + (366 - y) * .32 + i % 3 * 9) * travel);
      context.rotate(Math.sin(i * 1.7) * .17 * travel);
      context.translate(-x, -y);
      if (painted < 1) {
        context.globalAlpha = 1 - painted;
        context.drawImage(sprites[piece.specimen], x-width/2, y-height/2, width, height);
      }
      if (painted > 0) {
        context.globalAlpha = painted;
        const stone = piece.painted;
        context.drawImage(stone.crop, stone.left, stone.top, stone.width, stone.height);
      }
      context.restore();
    });
  }
  function schedule() {
    if (near && !frame) frame = requestAnimationFrame(paint);
  }
  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near && !reduced.matches) prepare();
    schedule();
  }, {root:scrollport, rootMargin:"250px"}).observe(art);
  scrollport.addEventListener("scroll", schedule, {passive:true});
  new ResizeObserver(schedule).observe(art);
  reduced.addEventListener("change", () => { if (near && !reduced.matches) prepare(); schedule(); });
  document.addEventListener("visibilitychange", schedule);
})();
