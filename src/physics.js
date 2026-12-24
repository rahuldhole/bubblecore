const CONTROL_SEL = ".bc-btn,.bc-chip,.bc-switch-btn,.bc-avatar,.bc-swarm__btn,.bc-swarm__item";
const SPECULAR_SEL = `${CONTROL_SEL},.bc-card,[data-bubble]`;
const TUB_BUBBLE_SEL = "[data-bubble-tub] [data-bubble]";

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

function isReducedMotion(docEl, mq) {
  return docEl.getAttribute("data-reduced-motion") === "true" || Boolean(mq?.matches);
}

function emit(el, type, charge = 0) {
  el?.dispatchEvent?.(new CustomEvent("bc:bubble", { detail: { type, charge }, bubbles: true }));
}

function clearLive(el, s) {
  if (!s.live) return;
  s.live = false;
  el.removeAttribute("data-bc-live");
  el.removeAttribute("data-bc-dragging");
  el.style.removeProperty("--bc-px");
  el.style.removeProperty("--bc-py");
  el.style.removeProperty("--bc-sx");
  el.style.removeProperty("--bc-sy");
}

/**
 * Unified bubble physics runtime supporting cursor wake, grab/drag/fling,
 * press-and-hold tension charge, soft-body tub collisions, ripples, pops, and bc:bubble events.
 * @param {Document|Element} [root=document]
 */
export function createBubbleTub(root = document) {
  const docEl = document.documentElement;
  const mq = typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  const states = new Map();
  const tubBubbles = [];
  let px = -9999;
  let py = -9999;
  let pvx = 0;
  let pvy = 0;
  let lastPtrTs = 0;
  let pointerActive = false;
  let pressedEl = null;
  let pressStart = 0;
  let dragEl = null;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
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
    const scope = root?.querySelectorAll ? root : document;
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
    pressedEl = null;
    dragEl = null;
    dragMoved = false;
    for (const [el, s] of states) {
      s.x = s.y = s.vx = s.vy = s.vsx = s.vsy = 0;
      s.sx = s.sy = 1;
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
      const radius = s.isTub ? 360 : 200;
      const force = (s.isTub ? 210 : 48) * strength;
      const dx = s.cx + s.x - x;
      const dy = s.cy + s.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1 || dist > radius) continue;
      const falloff = 1 - dist / radius;
      const imp = (force * falloff * falloff) / s.m;
      s.vx += (dx / dist) * imp;
      s.vy += (dy / dist) * imp;
      const sq = ((s.isTub ? 0.13 : 0.04) * falloff * strength) / s.m;
      s.vsx += sq * 9;
      s.vsy -= sq * 9;
    }
    emit(root instanceof Element ? root : document.body, "ripple", clamp(strength, 0, 2));
    wake();
  }

  function pop(el) {
    if (!el || destroyed) return;
    const r = el.getBoundingClientRect();
    emit(el, "pop", 1);
    el.classList.add("bc-popping");
    ripple(r.left + r.width * 0.5, r.top + r.height * 0.5, 1.45);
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

    // Pointer velocity-coupled wake inside [data-bubble-tub]
    if (pointerActive && tubBubbles.length) {
      for (const s of tubBubbles) {
        if (!s.visible || s.el === dragEl || s.el.classList.contains("bc-popping")) continue;
        const dx = s.cx + s.x - px;
        const dy = s.cy + s.y - py;
        const dist = Math.hypot(dx, dy);
        const reach = s.r + 80;
        if (dist > 0.5 && dist < reach) {
          const f = 1 - dist / reach;
          const push = (540 * f * dt) / s.m;
          s.vx += (dx / dist) * push + (pvx * 0.16 * f * dt * 10) / s.m;
          s.vy += (dy / dist) * push + (pvy * 0.16 * f * dt * 10) / s.m;
        }
      }
    }
    pvx *= Math.exp(-dt * 14);
    pvy *= Math.exp(-dt * 14);

    // Grabbed bubble follows pointer & stretches subtly along drag velocity
    if (dragEl && dragMoved) {
      const ds = states.get(dragEl);
      if (ds) {
        const tx = clamp(px - ds.cx, -120, 120);
        const ty = clamp(py - ds.cy, -120, 120);
        ds.vx = (tx - ds.x) * 18;
        ds.vy = (ty - ds.y) * 18;
        ds.x += (tx - ds.x) * 0.45;
        ds.y += (ty - ds.y) * 0.45;
      }
    }

    // 2D sphere-to-sphere soft-body collision & momentum transfer
    for (let i = 0; i < tubBubbles.length; i++) {
      const a = tubBubbles[i];
      if (!a.visible || a.el.classList.contains("bc-popping")) continue;
      for (let j = i + 1; j < tubBubbles.length; j++) {
        const b = tubBubbles[j];
        if (a.tub !== b.tub || !b.visible || b.el.classList.contains("bc-popping")) continue;
        const dx = b.cx + b.x - (a.cx + a.x);
        const dy = b.cy + b.y - (a.cy + a.y);
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = a.r + b.r + 6;
        if (dist >= minDist) continue;

        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        const totalM = a.m + b.m;
        const ra = a.el === dragEl ? 0 : b.m / totalM;
        const rb = b.el === dragEl ? 0 : a.m / totalM;
        a.x -= nx * overlap * ra * 0.6;
        a.y -= ny * overlap * ra * 0.6;
        b.x += nx * overlap * rb * 0.6;
        b.y += ny * overlap * rb * 0.6;

        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const imp = (-1.45 * rel) / (1 / a.m + 1 / b.m);
          if (a.el !== dragEl) {
            a.vx -= (imp * nx) / a.m;
            a.vy -= (imp * ny) / a.m;
          }
          if (b.el !== dragEl) {
            b.vx += (imp * nx) / b.m;
            b.vy += (imp * ny) / b.m;
          }
          const sq = clamp(-rel * 0.0024, 0, 0.085);
          a.vsx += (Math.abs(ny) - Math.abs(nx)) * sq * 12;
          a.vsy += (Math.abs(nx) - Math.abs(ny)) * sq * 12;
          b.vsx += (Math.abs(ny) - Math.abs(nx)) * sq * 12;
          b.vsy += (Math.abs(nx) - Math.abs(ny)) * sq * 12;
        }
      }
    }

    let energy = 0;
    const holdCharge = pressedEl && !dragMoved ? clamp((ts - pressStart) / 450, 0, 1) : 0;

    for (const [el, s] of states) {
      if (!el.isConnected) {
        states.delete(el);
        continue;
      }
      if (el.disabled || el.classList.contains("bc-popping")) {
        clearLive(el, s);
        continue;
      }

      const isPressed = el === pressedEl;
      const isDragged = el === dragEl && dragMoved;
      const k = s.isTub ? 115 : 280;
      const d = s.isTub ? 8.2 : 22;
      const sk = 260;
      const sd = s.isTub ? 10.5 : 18;
      const invM = 1 / s.m;

      let tsx = 1;
      let tsy = 1;
      if (isDragged) {
        const stretch = clamp(Math.hypot(s.vx, s.vy) * 0.00018, 0, 0.11);
        const horiz = Math.abs(s.vx) >= Math.abs(s.vy);
        tsx = horiz ? 1 + stretch : 1 / (1 + stretch);
        tsy = horiz ? 1 / (1 + stretch) : 1 + stretch;
      } else if (isPressed) {
        const amp = (s.isTub ? 0.085 : 0.04) + holdCharge * (s.isTub ? 0.055 : 0.025);
        const shim = holdCharge > 0.4 ? Math.sin(ts * 0.05) * holdCharge * 0.015 : 0;
        tsx = 1 + amp + shim;
        tsy = 1 / (1 + amp) - shim;
      }

      if (!isDragged) {
        const maxOff = s.isTub ? 120 : 28;
        s.vx += (-s.x * k - s.vx * d) * invM * dt;
        s.vy += (-s.y * k - s.vy * d) * invM * dt;
        s.x = clamp(s.x + s.vx * dt, -maxOff, maxOff);
        s.y = clamp(s.y + s.vy * dt, -maxOff, maxOff);
      }

      s.vsx += ((tsx - s.sx) * sk - s.vsx * sd) * dt;
      s.vsy += ((tsy - s.sy) * sk - s.vsy * sd) * dt;
      s.sx = clamp(s.sx + s.vsx * dt, 0.88, 1.14);
      s.sy = clamp(s.sy + s.vsy * dt, 0.88, 1.14);

      const e =
        Math.abs(s.x) + Math.abs(s.y) +
        (Math.abs(s.vx) + Math.abs(s.vy)) * 0.04 +
        (Math.abs(s.sx - 1) + Math.abs(s.sy - 1)) * 22 +
        (Math.abs(s.vsx) + Math.abs(s.vsy)) * 1.4;

      if (e > 0.04 || isPressed || isDragged) {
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
        s.x = s.y = s.vx = s.vy = s.vsx = s.vsy = 0;
        s.sx = s.sy = 1;
        clearLive(el, s);
      }
    }

    if (energy > 0.002 || pressedEl || dragEl) {
      rafId = requestAnimationFrame(step);
    }
  }

  function onPointerMove(e) {
    const now = performance.now();
    const dt = Math.max(0.008, (now - lastPtrTs) / 1000);
    if (pointerActive) {
      pvx = clamp((e.clientX - px) / dt, -1400, 1400);
      pvy = clamp((e.clientY - py) / dt, -1400, 1400);
    }
    lastPtrTs = now;
    px = e.clientX;
    py = e.clientY;
    pointerActive = true;

    const hit = e.target instanceof Element ? e.target.closest(SPECULAR_SEL) : null;
    if (hit) {
      const r = hit.getBoundingClientRect();
      hit.style.setProperty("--bc-mx", `${(px - r.left).toFixed(1)}px`);
      hit.style.setProperty("--bc-my", `${(py - r.top).toFixed(1)}px`);
    }

    if (dragEl && !dragMoved && Math.hypot(px - dragStartX, py - dragStartY) > 5) {
      dragMoved = true;
      dragEl.setAttribute("data-bc-dragging", "true");
    }

    if (dragEl || (tubBubbles.length && e.target instanceof Element && e.target.closest("[data-bubble-tub]"))) {
      wake();
    }
  }

  function onPointerLeave() {
    pointerActive = false;
    pvx = pvy = 0;
  }

  function onPointerDown(e) {
    if (!(e.target instanceof Element)) return;
    const hit = e.target.closest(`${CONTROL_SEL},${TUB_BUBBLE_SEL}`);
    if (!hit || hit.disabled) return;
    px = dragStartX = e.clientX;
    py = dragStartY = e.clientY;
    pointerActive = true;
    pressedEl = hit;
    pressStart = performance.now();
    const s = ensureState(hit);
    if (s.isTub) {
      dragEl = hit;
      dragMoved = false;
    }
    const amp = s.isTub ? 0.085 : 0.04;
    s.vsx += amp * 12;
    s.vsy -= amp * 12;
    emit(hit, "press", 0);
    wake();
  }

  function onPointerUp() {
    if (!pressedEl && !dragEl) return;
    const el = pressedEl || dragEl;
    const s = states.get(el);
    const charge = clamp((performance.now() - pressStart) / 450, 0, 1);

    if (dragEl && dragMoved && s) {
      s.vx *= 0.85;
      s.vy *= 0.85;
      dragEl.removeAttribute("data-bc-dragging");
      emit(el, "fling", clamp(Math.hypot(s.vx, s.vy) / 600, 0, 1));
    } else if (s) {
      const amp = s.isTub ? 0.08 : 0.038;
      s.vsx -= amp * (10 + charge * 6);
      s.vsy += amp * (10 + charge * 6);
      const r = el.getBoundingClientRect();
      ripple(r.left + r.width * 0.5, r.top + r.height * 0.5, 0.8 + charge * 1.1);
      emit(el, "release", charge);
    }
    pressedEl = null;
    dragEl = null;
    dragMoved = false;
    wake();
  }

  const markDirty = () => { rectsDirty = true; };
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

  const onMqChange = () => { if (isReducedMotion(docEl, mq)) resetAll(); };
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

export function popBubble(el, tub) {
  if (!el) return;
  if (tub && typeof tub.pop === "function") {
    tub.pop(el);
    return;
  }
  emit(el, "pop", 1);
  el.classList.add("bc-popping");
  setTimeout(() => el.remove(), 240);
}
