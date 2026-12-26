(() => {
  const journal = document.querySelector(".field-journal");
  const stage = journal.querySelector(".journal-stage");
  const canvas = journal.querySelector("canvas");
  const binding = stage.querySelector(".journal-binding");
  binding.addEventListener("load", () => stage.classList.add("has-binding"), {
    once: true,
  });
  if (binding.naturalWidth) stage.classList.add("has-binding");
  const entries = Array.from(journal.querySelectorAll("article"));
  const counter = journal.querySelector("[data-spread]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0,
    view = null,
    visible = false,
    pending = false;

  const transcript = stage.querySelector(".journal-transcript");
  const reader = journal.querySelector(".journal-mobile-text");
  function updateReader() {
    reader.replaceChildren(
      ...[".journal-story", ".journal-signature"].map((sel) =>
        entries[index].querySelector(sel).cloneNode(true),
      ),
    );
  }
  updateReader();

  function turn(direction) {
    const previous = index;
    index = (index + direction + entries.length) % entries.length;
    entries.forEach((entry, i) => {
      entry.hidden = i !== index;
    });
    counter.textContent = [index + 1, entries.length]
      .map((n) => String(n).padStart(2, "0"))
      .join(" / ");
    updateReader();
    view?.turn(previous, index, direction);
  }
  journal
    .querySelectorAll("[data-turn]")
    .forEach((button) =>
      button.addEventListener("click", () => turn(Number(button.dataset.turn))),
    );
  journal.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    turn(event.key === "ArrowRight" ? 1 : -1);
  });
  let press;
  transcript.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    press = [event.clientX, event.clientY];
    transcript.setPointerCapture(event.pointerId);
  });
  transcript.addEventListener("pointercancel", () => {
    press = null;
  });
  transcript.addEventListener("pointerup", (event) => {
    if (!press) return;
    const dx = event.clientX - press[0],
      dy = event.clientY - press[1];
    press = null;
    if (Math.abs(dy) > Math.max(12, Math.abs(dx))) return;
    const bounds = transcript.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    if (x < 0.035 || x > 0.965) return;
    turn(Math.abs(dx) > 24 ? (dx < 0 ? 1 : -1) : x > 0.5 ? 1 : -1);
  });

  // The resting spread is native type and original image layers. Only a turning
  // sheet needs a raster impression. Lay it out from those same DOM elements.
  function printText(ctx, element, origin) {
    const type = getComputedStyle(element);
    ctx.font = [
      type.fontStyle,
      type.fontWeight,
      type.fontSize,
      type.fontFamily,
    ].join(" ");
    ctx.letterSpacing =
      type.letterSpacing === "normal" ? "0px" : type.letterSpacing;
    ctx.fillStyle = type.color;
    const node = element.firstChild;
    const range = document.createRange();
    const lines = [];
    for (const match of node.textContent.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getBoundingClientRect();
      const last = lines.at(-1);
      if (last && Math.abs(rect.top - last.top) < 1)
        last.text += " " + match[0];
      else
        lines.push({
          left: rect.left,
          top: rect.top,
          height: rect.height,
          text: match[0],
        });
    }
    const metrics = ctx.measureText("Ag");
    const ascent = metrics.fontBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent;
    for (const line of lines) {
      const baseline = Number.isFinite(ascent)
        ? (line.height + ascent - descent) / 2
        : line.height * 0.8;
      ctx.fillText(
        type.textTransform === "uppercase"
          ? line.text.toUpperCase()
          : line.text,
        line.left - origin.left,
        line.top - origin.top + baseline,
      );
    }
  }

  function drawPlate(ctx, art, surface, stock) {
    const r = art.getBoundingClientRect();
    const crop = document.createElement("canvas");
    const scale = ctx.getTransform().a;
    crop.width = Math.max(1, Math.ceil(r.width * scale));
    crop.height = Math.max(1, Math.ceil(r.height * scale));
    const brush = crop.getContext("2d");
    brush.imageSmoothingQuality = "high";
    const layers = [...art.querySelectorAll("img")];
    for (const [i, img] of layers.entries()) {
      const zoom = Math.max(
        crop.width / img.naturalWidth,
        crop.height / img.naturalHeight,
      );
      const w = img.naturalWidth * zoom,
        h = img.naturalHeight * zoom;
      brush.save();
      if (layers.length > 1 && i === 0) {
        brush.beginPath();
        brush.rect(0, crop.height * 0.04, crop.width, crop.height);
        brush.clip();
      }
      brush.drawImage(
        img,
        (crop.width - w) / 2,
        (crop.height - h) * 0.42,
        w,
        h,
      );
      brush.restore();
    }
    brush.globalCompositeOperation = "destination-in";
    brush.drawImage(stock.deckle, 0, 0, crop.width, crop.height);
    ctx.drawImage(
      crop,
      r.left - surface.left,
      r.top - surface.top,
      r.width,
      r.height,
    );
  }

  function pageTexture(T, leaf, stock, renderer) {
    const box = leaf.getBoundingClientRect();
    if (!box.width || !box.height)
      throw new Error("Journal leaf has no layout");
    const paper = document.createElement("canvas");
    const density = Math.min(
      devicePixelRatio || 1,
      3,
      1700 / box.width,
      renderer.capabilities.maxTextureSize / box.height,
    );
    paper.width = Math.max(1, Math.ceil(box.width * density));
    paper.height = Math.max(1, Math.ceil(box.height * density));
    const c = paper.getContext("2d");
    c.scale(paper.width / box.width, paper.height / box.height);
    c.imageSmoothingQuality = "high";
    c.fillStyle = "#f1e8d6";
    c.fillRect(0, 0, box.width, box.height);
    // Use the same part of the photographed paper on the moving and resting faces.
    const bounds = binding.getBoundingClientRect();
    const sx = stock.binding.naturalWidth / bounds.width;
    const sy = stock.binding.naturalHeight / bounds.height;
    c.drawImage(
      stock.binding,
      (box.left - bounds.left) * sx,
      (box.top - bounds.top) * sy,
      box.width * sx,
      box.height * sy,
      0,
      0,
      box.width,
      box.height,
    );
    const watermark = leaf.querySelector(".journal-watermark");
    if (watermark) {
      const r = watermark.getBoundingClientRect();
      c.save();
      c.globalAlpha = Number(getComputedStyle(watermark).opacity);
      c.drawImage(
        watermark,
        r.left - box.left,
        r.top - box.top,
        r.width,
        r.height,
      );
      c.restore();
    }
    const artwork = leaf.querySelector(".journal-art");
    if (artwork) drawPlate(c, artwork, box, stock);
    for (const rule of leaf.querySelectorAll(".journal-rule")) {
      const r = rule.getBoundingClientRect();
      c.drawImage(
        stock.rule,
        r.left - box.left,
        r.top - box.top,
        r.width,
        r.height,
      );
    }
    leaf.querySelectorAll("[data-ink]").forEach((el) => printText(c, el, box));
    const texture = new T.CanvasTexture(paper);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  function bind(T, stock) {
    const renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
    renderer.setClearColor(0x000000, 0);
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-1, 1, 0.625, -0.625, 0.1, 10);
    camera.position.z = 4;

    const leaves = entries.map((entry) => [
      ...entry.querySelectorAll(".journal-leaf"),
    ]);
    const segments = 64,
      rows = 16,
      height = 1.25;
    const geometry = new T.PlaneGeometry(1, height, segments, rows);
    // One sheet, two independently printed faces. Its warm fill light cannot
    // disappear when the reverse side points away from the virtual light.
    const material = new T.ShaderMaterial({
      side: 2, // DoubleSide
      uniforms: { recto: { value: null }, verso: { value: null } },
      vertexShader: `
        varying vec2 sheetUV;
        varying vec3 surfaceNormal;
        void main() {
          sheetUV = uv;
          surfaceNormal = normalMatrix * normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D recto;
        uniform sampler2D verso;
        varying vec2 sheetUV;
        varying vec3 surfaceNormal;
        void main() {
          vec3 n = normalize(gl_FrontFacing ? surfaceNormal : -surfaceNormal);
          vec3 paper = gl_FrontFacing ? texture2D(recto, sheetUV).rgb
            : texture2D(verso, vec2(1. - sheetUV.x, sheetUV.y)).rgb;
          float curl = 1. - clamp(n.z, 0., 1.);
          float light = 1. - .21 * curl - .08 * max(0., n.x);
          gl_FragColor = vec4(paper * vec3(light, light, light - .025 * curl), 1.);
          #include <colorspace_fragment>
        }`,
    });
    const sheet = new T.Mesh(geometry, material);
    sheet.frustumCulled = false;
    scene.add(sheet);

    function bend(angle) {
      const pos = geometry.attributes.position;
      const lift = Math.sin(angle);
      let tip;
      for (let row = 0; row <= rows; row++) {
        const v = row / rows;
        let x = 0,
          z = 0;
        for (let col = 0; col <= segments; col++) {
          const u = col / segments;
          if (col) {
            const tangent =
              angle + lift * (1.27 * (u - 0.53) + 0.23 * (v - 0.5) * u);
            x += Math.cos(tangent) / segments;
            z += Math.sin(tangent) / segments;
          }
          const edge =
            u ** 9 * (0.0018 * Math.sin(v * 33) + 0.0011 * Math.sin(v * 89));
          pos.setXYZ(
            row * (segments + 1) + col,
            x + Math.cos(angle) * edge,
            (0.5 - v) * height + lift * u * (0.017 - 0.07 * v),
            z,
          );
        }
        if (row === rows / 2) tip = x;
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      transcript.style.setProperty(
        "--curl-edge",
        ((tip + 1) * 50).toFixed(2) + "%",
      );
      transcript.style.setProperty("--curl-shadow", (lift * 0.16).toFixed(3));
    }
    let frame = 0,
      animation = null;
    function settle() {
      cancelAnimationFrame(frame);
      frame = 0;
      animation = null;
      stage.classList.remove("turning");
      for (const [i, entry] of entries.entries()) {
        entry.hidden = i !== index;
        entry.removeAttribute("aria-hidden");
      }
      for (const leaf of transcript.querySelectorAll(".exposed"))
        leaf.classList.remove("exposed");
      for (const face of Object.values(material.uniforms)) {
        face.value?.dispose();
        face.value = null;
      }
    }
    function tick(now) {
      if (!animation || !visible || document.hidden || reduced.matches) {
        settle();
        return;
      }
      animation.start ??= now;
      const t = Math.min(1, Math.max(0, (now - animation.start) / 720));
      if (t >= 1) {
        settle();
        return;
      }
      const curved = t * t * (3 - 2 * t);
      const angle = (animation.direction > 0 ? curved : 1 - curved) * Math.PI;
      bend(angle);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    }
    function resize() {
      const w = transcript.clientWidth;
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2, 2800 / Math.max(1, w)),
      );
      renderer.setSize(w, transcript.clientHeight, false);
      settle();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();
    return {
      settle,
      turn(from, to, direction) {
        settle();
        if (reduced.matches || !visible || document.hidden) return;
        // The global [hidden] rule removes inactive spreads from layout.
        // Both must have measurable ink and art until the sheet lands.
        entries[from].hidden = false;
        entries[from].setAttribute("aria-hidden", "true");
        const leftSpread = direction > 0 ? from : to;
        const rightSpread = direction > 0 ? to : from;
        try {
          material.uniforms.recto.value = pageTexture(
            T,
            leaves[leftSpread][1],
            stock,
            renderer,
          );
          material.uniforms.verso.value = pageTexture(
            T,
            leaves[rightSpread][0],
            stock,
            renderer,
          );
          leaves[leftSpread][0].classList.add("exposed");
          leaves[rightSpread][1].classList.add("exposed");
          stage.classList.add("turning");
          bend(direction > 0 ? 0 : Math.PI);
          renderer.render(scene, camera);
          animation = { direction, start: null };
          frame = requestAnimationFrame(tick);
        } catch (error) {
          settle();
          console.warn("Journal page turn skipped:", error);
        }
      },
      dispose() {
        settle();
        observer.disconnect();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      },
    };
  }
  async function mount() {
    if (view || pending || !window.FolvraThree) return;
    pending = true;
    try {
      await window.FolvraLocalTexturesReady;
      const stock = { binding };
      // A raw file:// image can be displayed, but cannot be uploaded to WebGL.
      const localStock =
        window.FolvraLocalTextures?.["journal-binding-stock.webp"];
      if (localStock) {
        stock.binding = new Image();
        stock.binding.src = localStock;
      }
      binding.loading = "eager";
      await Promise.all([
        stock.binding.decode(),
        ...[
          ["deckle", "journal-deckle.png"],
          ["rule", "broken-rule.png"],
        ].map(async ([key, file]) => {
          const image = new Image();
          image.src = window.FolvraLocalTextures?.[file] || "./art/" + file;
          await image.decode();
          stock[key] = image;
        }),
        ...Array.from(transcript.querySelectorAll("img"), (img) => {
          img.loading = "eager";
          return img.decode();
        }),
        document.fonts.ready,
      ]);
      view = bind(window.FolvraThree, stock);
    } catch (error) {
      console.warn("Journal animation unavailable:", error);
      stage.classList.remove("turning");
    } finally {
      pending = false;
    }
  }
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (view) view.settle();
      else if (visible) mount();
    },
    { root: journal.closest(".page"), rootMargin: "160px" },
  ).observe(stage);
  reduced.addEventListener("change", () => view?.settle());
  document.addEventListener("visibilitychange", () => {
    view?.settle();
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    view?.dispose();
    view = null;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    if (visible) mount();
  });
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) view?.dispose();
  });
})();
