const SELECTOR =
  ".bc-btn,.bc-card,.bc-chip,.bc-switch-btn,.bc-avatar,.bc-swarm__btn,.bc-swarm__item,[data-bubble]";

const PROFILES = {
  damped: { k: 340, d: 28, sk: 320, sd: 24, press: 0.04, partR: 0, partF: 0, waveR: 0, waveF: 0, scroll: 0 },
  buoyant: { k: 260, d: 14, sk: 250, sd: 12, press: 0.085, partR: 130, partF: 7, waveR: 220, waveF: 90, scroll: 0.08 },
  tub: { k: 210, d: 11, sk: 220, sd: 9.5, press: 0.125, partR: 210, partF: 18, waveR: 340, waveF: 180, scroll: 0.22 },
};

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

function getProfile(docEl) {
  const name = docEl.getAttribute("data-physics") || "damped";
  return PROFILES[name] || PROFILES.damped;
}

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
  el.style.removeProperty("--bc-rot");
  el.style.removeProperty("--bc-stress");
}

/**
 * Attach a lightweight, auto-sleeping 2D bubble physics field to a root container.
 * @param {Document|Element} [root=document]
 * @param {{ selector?: string }} [options]
 */
export function createBubbleTub(root = document, options = {}) {
  const selector = options.selector || SELECTOR;
  const docEl = document.documentElement;
  const mq = typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  const states = new Map();
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerActive = false;
  let hoveredEl = null;
  let pressedEl = null;
  let rectsDirty = true;
  let rafId = 0;
  let lastTs = 0;
  let lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;
  let scrollVel = 0;
  let destroyed = false;

  function ensureState(el) {
    let s = states.get(el);
    if (s) return s;
    s = {
      x: 0, y: 0, vx: 0, vy: 0,
      sx: 1, sy: 1, vsx: 0, vsy: 0,
      rot: 0, vrot: 0,
      tx: 0, ty: 0, tsx: 1, tsy: 1, trot: 0,
      cx: 0, cy: 0, w: 60, h: 36, m: 1,
      live: false,
    };
    states.set(el, s);
    return s;
  }

  function refresh() {
    const scope = root && root.querySelectorAll ? root : document;
    const found = new Set(scope.querySelectorAll(selector));
    if (root instanceof Element && root.matches(selector)) found.add(root);

    for (const [el, s] of states) {
      if (!found.has(el) || !el.isConnected) {
        clearLive(el, s);
        states.delete(el);
      }
    }
    for (const el of found) {
      ensureState(el);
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
      s.cx = r.left + r.width * 0.5 - s.x;
      s.cy = r.top + r.height * 0.5 - s.y;
      s.visible = r.bottom > -240 && r.top < vh + 240 && r.width > 0 && r.height > 0;
      s.m = clamp(Math.sqrt(r.width * r.height) / 60, 0.65, 3.2);
    }
    rectsDirty = false;
  }

  function resetAll() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    for (const [el, s] of states) {
      s.x = s.y = s.vx = s.vy = s.rot = s.vrot = 0;
      s.sx = s.sy = s.tsx = s.tsy = 1;
      s.vsx = s.vsy = s.tx = s.ty = s.trot = 0;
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
    const p = getProfile(docEl);
    if (p.waveR <= 0) return;
    if (rectsDirty) updateRects();

    const radius = p.waveR;
    const force = p.waveF * strength;
    for (const [el, s] of states) {
      if (!s.visible || el.disabled || el === pressedEl) continue;
      const dx = s.cx - x;
      const dy = s.cy - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1 || dist > radius) continue;
      const falloff = (1 - dist / radius);
      const invM = 1 / s.m;
      const impulse = force * falloff * falloff * invM;
      s.vx += (dx / dist) * impulse;
      s.vy += (dy / dist) * impulse;
      const squash = 0.09 * falloff * invM * strength;
      s.vsx += squash * 8;
      s.vsy -= squash * 8;
      s.vrot += clamp((dx / radius) * 28 * falloff * invM, -18, 18);
    }
    wake();
  }

  function pop(el) {
    if (!el || destroyed) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    el.classList.add("bc-popping");
    ripple(cx, cy, 1.35);
    setTimeout(() => {
      const s = states.get(el);
      if (s) {
        clearLive(el, s);
        states.delete(el);
      }
      el.remove();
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
    const p = getProfile(docEl);
    if (rectsDirty) updateRects();

    let energy = 0;
    const scrollKick = scrollVel * p.scroll;
    scrollVel *= Math.exp(-dt * 12);

    for (const [el, s] of states) {
      if (!el.isConnected) {
        states.delete(el);
        continue;
      }
      if (el.disabled || el.classList.contains("bc-popping")) {
        clearLive(el, s);
        continue;
      }

      s.tx = 0;
      s.ty = 0;
      s.tsx = 1;
      s.tsy = 1;
      s.trot = 0;

      const isHovered = el === hoveredEl;
      const isPressed = el === pressedEl;

      // Scroll-velocity buoyancy weighted by bubble mass
      if (s.visible && Math.abs(scrollKick) > 0.2) {
        s.vy += clamp(scrollKick / s.m, -140, 140) * dt * 10;
      }

      // Pointer parting field for non-hovered neighbor bubbles
      if (pointerActive && p.partR > 0 && s.visible && !isHovered) {
        const dx = s.cx - pointerX;
        const dy = s.cy - pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < p.partR) {
          const f = (1 - dist / p.partR);
          const push = (p.partF * f * f) / s.m;
          s.tx = (dx / dist) * push;
          s.ty = (dy / dist) * push;
          s.trot = clamp((dx / p.partR) * -3.5 * f, -3.5, 3.5);
        }
      }

      // Hovered bubble lifts subtly toward cursor; pressed squashes with volume preservation
      if (isHovered && pointerActive && s.visible) {
        const dx = clamp((pointerX - s.cx) / Math.max(24, s.w * 0.5), -1, 1);
        const dy = clamp((pointerY - s.cy) / Math.max(24, s.h * 0.5), -1, 1);
        if (p.partR > 0) {
          s.tx = dx * 3.5;
          s.ty = dy * 2.5 - 2;
          s.trot = dx * 1.6;
        } else {
          s.ty = -1.5;
        }
        const inf = p.press * 0.35;
        s.tsx = 1 + inf;
        s.tsy = 1 + inf;
      }

      if (isPressed) {
        const sx = 1 + p.press;
        s.tsx = sx;
        s.tsy = 1 / sx;
      }

      const invM = 1 / s.m;
      const ax = (s.tx - s.x) * p.k * invM - s.vx * p.d * invM;
      const ay = (s.ty - s.y) * p.k * invM - s.vy * p.d * invM;
      s.vx += ax * dt;
      s.vy += ay * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const asx = (s.tsx - s.sx) * p.sk - s.vsx * p.sd;
      const asy = (s.tsy - s.sy) * p.sk - s.vsy * p.sd;
      s.vsx += asx * dt;
      s.vsy += asy * dt;
      s.sx += s.vsx * dt;
      s.sy += s.vsy * dt;

      const arot = (s.trot - s.rot) * p.k * 0.7 - s.vrot * p.d * 0.85;
      s.vrot += arot * dt;
      s.rot += s.vrot * dt;

      const e =
        Math.abs(s.x) + Math.abs(s.y) +
        Math.abs(s.vx) * 0.04 + Math.abs(s.vy) * 0.04 +
        (Math.abs(s.sx - 1) + Math.abs(s.sy - 1)) * 22 +
        (Math.abs(s.vsx) + Math.abs(s.vsy)) * 1.4 +
        Math.abs(s.rot) * 1.5 + Math.abs(s.vrot) * 0.05;

      if (e > 0.04 || isHovered || isPressed) {
        energy += e;
        if (!s.live) {
          s.live = true;
          el.setAttribute("data-bc-live", "true");
        }
        el.style.setProperty("--bc-px", `${s.x.toFixed(2)}px`);
        el.style.setProperty("--bc-py", `${s.y.toFixed(2)}px`);
        el.style.setProperty("--bc-sx", s.sx.toFixed(4));
        el.style.setProperty("--bc-sy", s.sy.toFixed(4));
        el.style.setProperty("--bc-rot", `${s.rot.toFixed(2)}deg`);
        const stress = clamp((Math.abs(s.sx - 1) + Math.abs(s.sy - 1)) * 6 + (isHovered ? 0.5 : 0), 0, 1);
        el.style.setProperty("--bc-stress", stress.toFixed(2));
      } else {
        s.x = s.y = s.vx = s.vy = s.rot = s.vrot = 0;
        s.sx = s.sy = 1;
        s.vsx = s.vsy = 0;
        clearLive(el, s);
      }
    }

    if (energy > 0.002 || Math.abs(scrollVel) > 0.5 || pressedEl) {
      rafId = requestAnimationFrame(step);
    }
  }

  function findBubble(target) {
    if (!(target instanceof Element)) return null;
    const el = target.closest(selector);
    if (!el || (root instanceof Element && !root.contains(el))) return null;
    if (!states.has(el)) ensureState(el);
    return el;
  }

  function onPointerMove(e) {
    pointerX = e.clientX;
    pointerY = e.clientY;
    pointerActive = true;
    const hit = findBubble(e.target);
    if (hit !== hoveredEl) {
      hoveredEl = hit;
      rectsDirty = true;
    }
    if (hit) {
      const r = hit.getBoundingClientRect();
      hit.style.setProperty("--bc-mx", `${(e.clientX - r.left).toFixed(1)}px`);
      hit.style.setProperty("--bc-my", `${(e.clientY - r.top).toFixed(1)}px`);
    }
    if (hit || getProfile(docEl).partR > 0) wake();
  }

  function onPointerLeave() {
    pointerActive = false;
    hoveredEl = null;
    wake();
  }

  function onPointerDown(e) {
    const hit = findBubble(e.target);
    if (!hit || hit.disabled) return;
    pressedEl = hit;
    const s = ensureState(hit);
    const p = getProfile(docEl);
    s.vsx += p.press * 18;
    s.vsy -= p.press * 18;
    ripple(e.clientX, e.clientY, 1);
    wake();
  }

  function onPointerUp() {
    if (!pressedEl) return;
    const s = states.get(pressedEl);
    if (s) {
      const p = getProfile(docEl);
      s.vsx -= p.press * 14;
      s.vsy += p.press * 14;
    }
    pressedEl = null;
    wake();
  }

  function onScroll() {
    const y = window.scrollY;
    scrollVel = clamp((y - lastScrollY) * 1.4, -90, 90);
    lastScrollY = y;
    rectsDirty = true;
    if (getProfile(docEl).scroll > 0) wake();
  }

  function onResize() {
    rectsDirty = true;
  }

  const target = root === document ? window : root;
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave, { passive: true });
  target.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointerup", onPointerUp, { passive: true });
  window.addEventListener("pointercancel", onPointerUp, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });

  const mo = new MutationObserver(() => {
    refresh();
  });
  mo.observe(root === document ? document.body : root, { childList: true, subtree: true });

  const attrMo = new MutationObserver(() => {
    if (isReducedMotion(docEl, mq)) resetAll();
    else wake();
  });
  attrMo.observe(docEl, { attributes: true, attributeFilter: ["data-physics", "data-reduced-motion"] });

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
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      states.clear();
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
