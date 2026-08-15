export function makeInteractiveHtml(svg: string, title = "img2points lens"): string {
  const markup = svg
    .replace(/^<\?xml[^>]*>\s*/u, "")
    .replaceAll(' filter="url(#img2points-shadow)"', "")
    .trim();
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      min-height: 100%;
      background: #070708;
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    body {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      overflow: hidden;
    }
    .stage {
      position: relative;
      width: min(100vw, calc(100dvh * var(--ratio, 1)));
      height: min(100dvh, calc(100vw / var(--ratio, 1)));
    }
    .stage svg {
      width: 100%;
      height: 100%;
      display: block;
      overflow: visible;
      cursor: default;
    }
    .hint {
      position: fixed;
      left: 20px;
      bottom: 18px;
      margin: 0;
      color: rgba(255,255,255,0.42);
      font-size: 12px;
      letter-spacing: 0.08em;
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div class="stage" id="stage">${markup}</div>
  <p class="hint">移动指针 · 局部透镜放大</p>
  <script>
    (function () {
      const svg = document.querySelector("svg");
      if (!svg) return;
      const beads = [...svg.querySelectorAll("[data-point]")];
      if (!beads.length) beads.push(...svg.querySelectorAll("g.bead"));
      if (!beads.length) return;

      const vb = (svg.getAttribute("viewBox") || "0 0 800 800").split(/\\s+/).map(Number);
      const vw = vb[2] || 800;
      const vh = vb[3] || 800;
      document.querySelector(".stage").style.setProperty("--ratio", String(vw / vh));

      const RADIUS = Math.min(vw, vh) * 0.18;
      const MAX_SCALE = 1.55;
      const PUSH = Math.min(vw, vh) * 0.014;
      const EASE = 0.22;
      const CELL = RADIUS;

      const cold = document.createElementNS("http://www.w3.org/2000/svg", "g");
      const hot = document.createElementNS("http://www.w3.org/2000/svg", "g");
      cold.setAttribute("id", "bead-cold");
      hot.setAttribute("id", "bead-hot");
      beads[0].parentNode.insertBefore(cold, beads[0]);
      cold.after(hot);
      for (const bead of beads) cold.appendChild(bead);

      const items = beads.map((el) => ({
        el,
        x: Number(el.getAttribute("data-cx")),
        y: Number(el.getAttribute("data-cy")),
        s: 1,
        tx: 0,
        ty: 0,
        hot: false,
      }));

      const cols = Math.ceil(vw / CELL) + 1;
      const grid = new Map();
      function cellKey(x, y) {
        return ((x / CELL) | 0) + (((y / CELL) | 0) * cols);
      }
      for (const bead of items) {
        const key = cellKey(bead.x, bead.y);
        const bucket = grid.get(key);
        if (bucket) bucket.push(bead);
        else grid.set(key, [bead]);
      }

      function nearby(x, y) {
        const found = [];
        const minC = ((x - RADIUS) / CELL) | 0;
        const maxC = ((x + RADIUS) / CELL) | 0;
        const minR = ((y - RADIUS) / CELL) | 0;
        const maxR = ((y + RADIUS) / CELL) | 0;
        for (let row = minR; row <= maxR; row += 1) {
          for (let col = minC; col <= maxC; col += 1) {
            const bucket = grid.get(col + row * cols);
            if (bucket) found.push.apply(found, bucket);
          }
        }
        return found;
      }

      const cursor = { x: -9999, y: -9999, lx: -9999, ly: -9999, on: false };
      const active = new Set();
      const pt = svg.createSVGPoint();
      let raf = 0;

      function local(event) {
        const ctm = svg.getScreenCTM();
        if (!ctm) return { x: cursor.x, y: cursor.y };
        pt.x = event.clientX;
        pt.y = event.clientY;
        return pt.matrixTransform(ctm.inverse());
      }

      function kick() {
        if (!raf) raf = requestAnimationFrame(tick);
      }

      svg.addEventListener("pointermove", (event) => {
        const p = local(event);
        cursor.x = p.x;
        cursor.y = p.y;
        cursor.on = true;
        if (cursor.lx < -9000) {
          cursor.lx = p.x;
          cursor.ly = p.y;
        }
        kick();
      }, { passive: true });
      svg.addEventListener("pointerleave", () => {
        cursor.on = false;
        kick();
      });

      function rest(bead) {
        bead.s = 1;
        bead.tx = 0;
        bead.ty = 0;
        if (bead.el.hasAttribute("transform")) bead.el.removeAttribute("transform");
        if (bead.hot) {
          cold.appendChild(bead.el);
          bead.hot = false;
        }
      }

      function tick() {
        raf = 0;
        cursor.lx += ((cursor.on ? cursor.x : cursor.lx) - cursor.lx) * 0.28;
        cursor.ly += ((cursor.on ? cursor.y : cursor.ly) - cursor.ly) * 0.28;

        if (cursor.on) {
          for (const bead of nearby(cursor.lx, cursor.ly)) active.add(bead);
        }

        for (const bead of active) {
          let targetS = 1;
          let targetX = 0;
          let targetY = 0;
          if (cursor.on) {
            const dx = bead.x - cursor.lx;
            const dy = bead.y - cursor.ly;
            const dist = Math.hypot(dx, dy);
            if (dist < RADIUS) {
              const falloff = 1 - dist / RADIUS;
              targetS = 1 + (MAX_SCALE - 1) * falloff;
              if (dist > 0.001) {
                const push = PUSH * falloff;
                targetX = (dx / dist) * push;
                targetY = (dy / dist) * push;
              }
            }
          }
          bead.s += (targetS - bead.s) * EASE;
          bead.tx += (targetX - bead.tx) * EASE;
          bead.ty += (targetY - bead.ty) * EASE;

          const moving = bead.s > 1.01 || Math.abs(bead.tx) > 0.04 || Math.abs(bead.ty) > 0.04;
          if (!moving) {
            rest(bead);
            active.delete(bead);
            continue;
          }

          bead.el.setAttribute(
            "transform",
            "translate(" + (bead.x + bead.tx) + " " + (bead.y + bead.ty) + ") scale(" + bead.s.toFixed(3) + ") translate(" + (-bead.x) + " " + (-bead.y) + ")"
          );
          if (bead.s > 1.12 && !bead.hot) {
            hot.appendChild(bead.el);
            bead.hot = true;
          } else if (bead.s <= 1.06 && bead.hot) {
            cold.appendChild(bead.el);
            bead.hot = false;
          }
        }

        if (cursor.on || active.size) raf = requestAnimationFrame(tick);
      }
    })();
  </script>
</body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
