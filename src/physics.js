const CONTROL_SEL = ".bc-btn,.bc-chip,.bc-switch-btn,.bc-avatar,.bc-swarm__btn,.bc-swarm__item";
const SPECULAR_SEL = `${CONTROL_SEL},.bc-card,[data-bubble]`;
const TUB_BUBBLE_SEL = "[data-bubble-tub] [data-bubble]";

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

function isReducedMotion(docEl, mq) {
  return docEl.getAttribute("data-reduced-motion") === "true" || Boolean(mq?.matches);
}

function clearLive(el, s) {
  if (!s.live) return;
  s.live = false;
  el.removeAttribute("data-bc-live");
  el.style.removeProperty("--bc-px");
  el.style.removeProperty("--bc-py");
  el.style.removeProperty("--bc-sx");
  el.style.removeProperty("--bc-sy");
}

/**
 * Unified bubble physics runtime:
 * - UI controls stay anchored (cursor specular tracking + subtle volume-preserving press + gentle click ripple).
 * - Cards stay completely anchored (specular tracking only).
 * - [data-bubble-tub] [data-bubble] orbs run real 2D sphere-to-sphere soft-body collisions and pointer parting.
 * @param {Document|Element} [root=document]
 */
export function createBubbleTub(root = document) {
  const docEl = document.documentElement;
  const mq = typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  const states = new Map();
  const tubBubbles = [];
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerActive = false;
  let hoveredEl = null;
  let pressedEl = null;
  let rectsDirty = true;
  let rafId = 0;
  let lastTs = 0;
  let destroyed = false;

  function ensureState(el) {
    let s = states.get(el);
    if (s) return s;
    const isTub = el.matches(TUB_BUBBLE_SEL);
    s = {
      el, isTub, tub: isTub ? el.closest("[data-bubble-tub]") : null,
      x: 0, y: 0, vx: 0, vy: 0,
      sx: 1, sy: 1, vsx: 0, vsy: 0,
      cx: 0, cy: 0, w: 60, h: 36, r: 28, m: 1,
      visible: true, live: false,
    };
    states.set(el, s);
    return s;
  }

  function refresh() {
    const scope = root && root.querySelectorAll ? root : document;
    const found = new Set(scope.querySelectorAll(`${CONTROL_SEL},${TUB_BUBBLE_SEL}`));

    for (const [el, s] of states) {
      if (!found.has(el) || !el.isConnected) {
        clearLive(el, s);
        states.delete(el);
      }
    }
    tubBubbles.length = 0;
    for (const el of found) {
      const s = ensureState(el);
      s.isTub = el.matches(TUB_BUBBLE_SEL);
      s.tub = s.isTub ? el.closest("[data-bubble-tub]") : null;
      if (s.isTub) tubBubbles.push(s);
    }
    rectsDirty = true;
  }

  function updateRects() {
    const vh = window.innerHeight || 800;
    for (const [el, s] of states) {
      if (!el.isConnected) continue;
      const r = el.getBoundingClientRect();
      s.w = r.width;
      s.h = r.height;
      s.r = Math.max(r.width, r.height) * 0.5;
      s.cx = r.left + r.width * 0.5 - s.x;
      s.cy = r.top + r.height * 0.5 - s.y;
      s.visible = r.bottom > -200 && r.top < vh + 200 && r.width > 0 && r.height > 0;
      s.m = clamp(Math.sqrt(r.width * r.height) / 56, 0.7, 2.6);
    }
    rectsDirty = false;
  }

  function resetAll() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    for (const [el, s] of states) {
      s.x = s.y = s.vx = s.vy = 0;
      s.sx = s.sy = 1;
      s.vsx = s.vsy = 0;
      clearLive(el, s);
    }
  }

  function wake() {
    if (destroyed || rafId || isReducedMotion(docEl, mq)) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(step);
  }

  function ripple(x, y, strength = 1) {
    if (destroyed || isReducedMotion(docEl, mq)) return;
    if (rectsDirty) updateRects();

    for (const [el, s] of states) {
      if (!s.visible || el.disabled || el === pressedEl || el.classList.contains("bc-popping")) continue;
      const radius = s.isTub ? 340 : 190;
      const force = (s.isTub ? 190 : 42) * strength;
      const px = s.cx + s.x;
      const py = s.cy + s.y;
      const dx = px - x;
      const dy = py - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1 || dist > radius) continue;
      const falloff = 1 - dist / radius;
      const imp = (force * falloff * falloff) / s.m;
      s.vx += (dx / dist) * imp;
      s.vy += (dy / dist) * imp;
      const sq = (s.isTub ? 0.12 : 0.04) * falloff * strength / s.m;
      s.vsx += sq * 9;
      s.vsy -= sq * 9;
    }
    wake();
  }

  function pop(el) {
    if (!el || destroyed) return;
    const r = el.getBoundingClientRect();
    el.classList.add("bc-popping");
    ripple(r.left + r.width * 0.5, r.top + r.height * 0.5, 1.4);
    setTimeout(() => {
      const s = states.get(el);
      if (s) {
        clearLive(el, s);
        states.delete(el);
      }
      el.remove();
      refresh();
    }, 240);
  }

  function step(ts) {
    rafId = 0;
    if (destroyed || isReducedMotion(docEl, mq)) {
      resetAll();
      return;
    }
    const dt = Math.min(0.032, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    if (rectsDirty) updateRects();

    // Pointer parting ONLY inside [data-bubble-tub] clusters (never on UI buttons)
    if (pointerActive && tubBubbles.length) {
      for (const s of tubBubbles) {
        if (!s.visible || s.el.classList.contains("bc-popping")) continue;
        const bx = s.cx + s.x;
        const by = s.cy + s.y;
        const dx = bx - pointerX;
        const dy = by - pointerY;
        const dist = Math.hypot(dx, dy);
        const reach = s.r + 74;
        if (dist > 0.5 && dist < reach) {
          const f = 1 - dist / reach;
          const push = (520 * f * dt) / s.m;
          s.vx += (dx / dist) * push;
          s.vy += (dy / dist) * push;
        }
      }
    }

    // Real 2D sphere-to-sphere collision & momentum transfer inside tub clusters
    for (let i = 0; i < tubBubbles.length; i++) {
      const a = tubBubbles[i];
      if (!a.visible || a.el.classList.contains("bc-popping")) continue;
      for (let j = i + 1; j < tubBubbles.length; j++) {
        const b = tubBubbles[j];
        if (a.tub !== b.tub || !b.visible || b.el.classList.contains("bc-popping")) continue;
        const dx = (b.cx + b.x) - (a.cx + a.x);
        const dy = (b.cy + b.y) - (a.cy + a.y);
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = a.r + b.r + 6;
        if (dist >= minDist) continue;

        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        const totalM = a.m + b.m;
        const ra = b.m / totalM;
        const rb = a.m / totalM;

        // Soft-body separation
        a.x -= nx * overlap * ra * 0.55;
        a.y -= ny * overlap * ra * 0.55;
        b.x += nx * overlap * rb * 0.55;
        b.y += ny * overlap * rb * 0.55;

        // Elastic bounce + subtle squash on collision
        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const rel = rvx * nx + rvy * ny;
        if (rel < 0) {
          const imp = (-1.45 * rel) / (1 / a.m + 1 / b.m);
          a.vx -= (imp * nx) / a.m;
          a.vy -= (imp * ny) / a.m;
          b.vx += (imp * nx) / b.m;
          b.vy += (imp * ny) / b.m;

          const sq = clamp(-rel * 0.0022, 0, 0.08);
          a.vsx += (Math.abs(ny) - Math.abs(nx)) * sq * 12;
          a.vsy += (Math.abs(nx) - Math.abs(ny)) * sq * 12;
          b.vsx += (Math.abs(ny) - Math.abs(nx)) * sq * 12;
          b.vsy += (Math.abs(nx) - Math.abs(ny)) * sq * 12;
        }
      }
    }

    let energy = 0;
    for (const [el, s] of states) {
      if (!el.isConnected) {
        states.delete(el);
        continue;
      }
      if (el.disabled || el.classList.contains("bc-popping")) {
        clearLive(el, s);
        continue;
      }

      const k = s.isTub ? 120 : 280;
      const d = s.isTub ? 8.5 : 22;
      const sk = 260;
      const sd = s.isTub ? 11 : 18;
      const invM = 1 / s.m;

      const isPressed = el === pressedEl;
      const pressAmp = s.isTub ? 0.08 : 0.04;
      const tsx = isPressed ? 1 + pressAmp : 1;
      const tsy = isPressed ? 1 / (1 + pressAmp) : 1;

      s.vx += (-s.x * k - s.vx * d) * invM * dt;
      s.vy += (-s.y * k - s.vy * d) * invM * dt;
      s.x = clamp(s.x + s.vx * dt, -68, 68);
      s.y = clamp(s.y + s.vy * dt, -52, 52);

      s.vsx += ((tsx - s.sx) * sk - s.vsx * sd) * dt;
      s.vsy += ((tsy - s.sy) * sk - s.vsy * sd) * dt;
      s.sx = clamp(s.sx + s.vsx * dt, 0.88, 1.12);
      s.sy = clamp(s.sy + s.vsy * dt, 0.88, 1.12);

      const e =
        Math.abs(s.x) + Math.abs(s.y) +
        (Math.abs(s.vx) + Math.abs(s.vy)) * 0.04 +
        (Math.abs(s.sx - 1) + Math.abs(s.sy - 1)) * 22 +
        (Math.abs(s.vsx) + Math.abs(s.vsy)) * 1.4;

      if (e > 0.04 || isPressed) {
        energy += e;
        if (!s.live) {
          s.live = true;
          el.setAttribute("data-bc-live", "true");
        }
        el.style.setProperty("--bc-px", `${s.x.toFixed(2)}px`);
        el.style.setProperty("--bc-py", `${s.y.toFixed(2)}px`);
        el.style.setProperty("--bc-sx", s.sx.toFixed(4));
        el.style.setProperty("--bc-sy", s.sy.toFixed(4));
      } else {
        s.x = s.y = s.vx = s.vy = 0;
        s.sx = s.sy = 1;
        s.vsx = s.vsy = 0;
        clearLive(el, s);
      }
    }

    if (energy > 0.002 || pressedEl) {
      rafId = requestAnimationFrame(step);
    }
  }

  function onPointerMove(e) {
    pointerX = e.clientX;
    pointerY = e.clientY;
    pointerActive = true;

    const hit = e.target instanceof Element ? e.target.closest(SPECULAR_SEL) : null;
    if (hit !== hoveredEl) hoveredEl = hit;
    if (hit) {
      const r = hit.getBoundingClientRect();
      hit.style.setProperty("--bc-mx", `${(e.clientX - r.left).toFixed(1)}px`);
      hit.style.setProperty("--bc-my", `${(e.clientY - r.top).toFixed(1)}px`);
    }

    // Only wake the loop when moving near a [data-bubble-tub] cluster
    if (tubBubbles.length) {
      const overTub = e.target instanceof Element && e.target.closest("[data-bubble-tub]");
      if (overTub) wake();
    }
  }

  function onPointerLeave() {
    pointerActive = false;
    hoveredEl = null;
  }

  function onPointerDown(e) {
    if (!(e.target instanceof Element)) return;
    const hit = e.target.closest(`${CONTROL_SEL},${TUB_BUBBLE_SEL}`);
    if (!hit || hit.disabled) return;
    pressedEl = hit;
    const s = ensureState(hit);
    const amp = s.isTub ? 0.08 : 0.04;
    s.vsx += amp * 12;
    s.vsy -= amp * 12;
    ripple(e.clientX, e.clientY, s.isTub ? 1.1 : 0.8);
    wake();
  }

  function onPointerUp() {
    if (!pressedEl) return;
    const s = states.get(pressedEl);
    if (s) {
      const amp = s.isTub ? 0.07 : 0.035;
      s.vsx -= amp * 10;
      s.vsy += amp * 10;
    }
    pressedEl = null;
    wake();
  }

  function markDirty() {
    rectsDirty = true;
  }

  const target = root === document ? window : root;
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave, { passive: true });
  target.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointerup", onPointerUp, { passive: true });
  window.addEventListener("pointercancel", onPointerUp, { passive: true });
  window.addEventListener("scroll", markDirty, { passive: true });
  window.addEventListener("resize", markDirty, { passive: true });

  const mo = new MutationObserver(refresh);
  mo.observe(root === document ? document.body : root, { childList: true, subtree: true });

  const attrMo = new MutationObserver(() => {
    if (isReducedMotion(docEl, mq)) resetAll();
  });
  attrMo.observe(docEl, { attributes: true, attributeFilter: ["data-reduced-motion"] });

  const onMqChange = () => {
    if (isReducedMotion(docEl, mq)) resetAll();
  };
  mq?.addEventListener?.("change", onMqChange);

  refresh();

  return {
    refresh,
    ripple,
    pop,
    destroy() {
      destroyed = true;
      resetAll();
      mo.disconnect();
      attrMo.disconnect();
      mq?.removeEventListener?.("change", onMqChange);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      target.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("scroll", markDirty);
      window.removeEventListener("resize", markDirty);
      states.clear();
      tubBubbles.length = 0;
    },
  };
}

/**
 * Pop a single bubble element with an expanding thin-film ring and optional shockwave.
 * @param {Element} el
 * @param {{ pop?: (el: Element) => void } | null} [tub]
 */
export function popBubble(el, tub) {
  if (!el) return;
  if (tub && typeof tub.pop === "function") {
    tub.pop(el);
    return;
  }
  el.classList.add("bc-popping");
  setTimeout(() => el.remove(), 240);
}
