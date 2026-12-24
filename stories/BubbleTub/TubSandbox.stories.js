import { popBubble } from "../../src/physics.js";

export default {
  title: "BubbleTub/TubSandbox",
};

export const CollidingFoam = {
  render: () => {
    const wrap = document.createElement("div");
    wrap.style.display = "grid";
    wrap.style.gap = "1rem";
    wrap.style.maxWidth = "720px";

    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;flex-wrap:wrap;gap:0.6rem;align-items:center;";
    controls.innerHTML = `
      <button class="bc-btn bc-btn--primary" type="button" data-wave>Drop Shockwave</button>
      <button class="bc-btn" type="button" data-spawn>+ Spawn Bubble</button>
      <span data-readout style="margin-left:auto;font-size:0.75rem;font-weight:600;padding:0.25rem 0.65rem;border-radius:9999px;background:var(--bc-surface-subtle);color:var(--bc-fg-muted);">Event: Ready</span>
    `;

    const hint = document.createElement("p");
    hint.style.cssText = "margin:0;font-size:0.8rem;color:var(--bc-fg-muted);";
    hint.innerHTML = "Sweep fast for wake &bull; <strong>Grab &amp; fling</strong> any bubble &bull; <strong>Press &amp; hold</strong> to charge &bull; Double-click to pop.";

    const stage = document.createElement("div");
    stage.setAttribute("data-bubble-tub", "");
    stage.style.cssText = `
      position: relative;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.9rem 1.05rem;
      min-height: 280px;
      padding: 2rem;
      border-radius: var(--bc-radius-mid);
      border: 1px dashed var(--bc-border-strong);
      background:
        radial-gradient(60% 70% at 22% 28%, rgba(56, 189, 248, 0.1), transparent 65%),
        radial-gradient(50% 65% at 78% 72%, rgba(192, 132, 252, 0.08), transparent 65%),
        var(--bc-surface-subtle);
      overflow: hidden;
      touch-action: none;
    `;

    const makeBubble = (text, size, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bc-bubble bc-bubble-float";
      b.setAttribute("data-bubble", "");
      b.style.setProperty("--bc-i", String(i));
      b.style.width = `${size}px`;
      b.style.height = `${size}px`;
      b.style.fontSize = size >= 80 ? "0.82rem" : "0.72rem";
      b.style.fontWeight = "600";
      b.textContent = text;
      return b;
    };

    const items = [
      ["Buoyancy", 96],
      ["Pop", 52],
      ["Elastic", 74],
      ["Surface", 84],
      ["Foam", 56],
      ["Ripple", 72],
      ["Film", 54],
      ["Wake", 66],
    ];
    items.forEach(([text, size], i) => stage.appendChild(makeBubble(text, size, i)));

    const readout = controls.querySelector("[data-readout]");
    wrap.addEventListener("bc:bubble", (e) => {
      const { type, charge } = e.detail || {};
      const pct = charge ? ` (${Math.round(charge * 100)}%)` : "";
      readout.textContent = `Event: ${type}${pct}`;
    });

    controls.querySelector("[data-wave]").addEventListener("click", () => {
      const r = stage.getBoundingClientRect();
      window.__sbTub?.ripple?.(r.left + r.width * 0.5, r.top + r.height * 0.5, 1.8);
    });

    let spawnCount = 1;
    controls.querySelector("[data-spawn]").addEventListener("click", () => {
      const sizes = [50, 62, 74, 86];
      const size = sizes[spawnCount % sizes.length];
      stage.appendChild(makeBubble(`New ${spawnCount}`, size, spawnCount + items.length));
      spawnCount += 1;
      window.__sbTub?.refresh?.();
    });

    stage.addEventListener("dblclick", (e) => {
      const b = e.target.closest("[data-bubble]");
      if (!b) return;
      const clone = b.cloneNode(true);
      popBubble(b, window.__sbTub);
      setTimeout(() => {
        if (!stage.contains(clone)) {
          clone.classList.remove("bc-popping");
          clone.removeAttribute("data-bc-live");
          clone.removeAttribute("data-bc-dragging");
          stage.appendChild(clone);
          window.__sbTub?.refresh?.();
        }
      }, 720);
    });

    wrap.append(controls, hint, stage);
    return wrap;
  },
};
