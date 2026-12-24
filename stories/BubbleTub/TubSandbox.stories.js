import { popBubble } from "../../src/physics.js";

export default {
  title: "BubbleTub/TubSandbox",
};

export const CollidingFoam = {
  render: () => {
    const wrap = document.createElement("div");
    wrap.style.display = "grid";
    wrap.style.gap = "1rem";
    wrap.style.maxWidth = "680px";

    const controls = document.createElement("div");
    controls.style.display = "flex";
    controls.style.gap = "0.6rem";
    controls.style.alignItems = "center";
    controls.innerHTML = `
      <button class="bc-btn bc-btn--primary" type="button" data-wave>Drop Shockwave</button>
      <span style="font-size:0.8rem;color:var(--bc-fg-muted);">Sweep cursor to collide, double-click any bubble to pop.</span>
    `;

    const stage = document.createElement("div");
    stage.setAttribute("data-bubble-tub", "");
    stage.style.cssText = `
      position: relative;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.9rem 1.05rem;
      min-height: 220px;
      padding: 1.75rem;
      border-radius: var(--bc-radius-mid);
      border: 1px dashed var(--bc-border-strong);
      background:
        radial-gradient(60% 70% at 22% 28%, rgba(56, 189, 248, 0.1), transparent 65%),
        radial-gradient(50% 65% at 78% 72%, rgba(192, 132, 252, 0.08), transparent 65%),
        var(--bc-surface-subtle);
      overflow: hidden;
    `;

    const items = [
      { text: "Buoyancy", size: 96, i: 0 },
      { text: "Pop", size: 52, i: 1 },
      { text: "Elastic", size: 74, i: 2 },
      { text: "Surface", size: 84, i: 3 },
      { text: "Foam", size: 56, i: 4 },
      { text: "Ripple", size: 72, i: 5 },
      { text: "Film", size: 54, i: 6 },
    ];

    items.forEach(({ text, size, i }) => {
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
      stage.appendChild(b);
    });

    controls.querySelector("[data-wave]").addEventListener("click", () => {
      const r = stage.getBoundingClientRect();
      window.__sbTub?.ripple?.(r.left + r.width * 0.5, r.top + r.height * 0.5, 1.8);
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
          stage.appendChild(clone);
          window.__sbTub?.refresh?.();
        }
      }, 720);
    });

    wrap.append(controls, stage);
    return wrap;
  },
};
