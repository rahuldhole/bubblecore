export default {
  title: "BubbleTub/Swarm",
  argTypes: {
    dir: {
      control: "select",
      options: ["radial", "up", "down", "left", "right"],
    },
    count: {
      control: { type: "range", min: 3, max: 7, step: 1 },
    },
  },
  args: {
    dir: "radial",
    count: 5,
  },
};

const LABELS = [
  "New Bubble",
  "Ripple",
  "Spotlight",
  "Theme",
  "Toast",
  "Spark",
  "Pop All",
];

function populateWand(panel, dir, count, onPick) {
  panel.innerHTML = "";
  const isRadial = dir === "radial";
  const isHoriz = dir === "left" || dir === "right";

  for (let i = 0; i < count; i += 1) {
    const label = LABELS[i % LABELS.length];
    const item = document.createElement("button");
    item.className = "bc-swarm__item";
    item.type = "button";
    item.style.setProperty("--bc-i", String(i));

    if (isRadial) {
      const baseAngle = -Math.PI * 0.9 + (i / Math.max(1, count - 1)) * (Math.PI * 1.8);
      const jitter = (Math.random() - 0.5) * 0.28;
      const dist = 94 + Math.random() * 42;
      const x = Math.round(Math.cos(baseAngle + jitter) * dist);
      const y = Math.round(Math.sin(baseAngle + jitter) * dist);
      item.style.setProperty("--bc-sw-x", `${x}px`);
      item.style.setProperty("--bc-sw-y", `${y}px`);
    } else {
      const drift = Math.round((Math.random() - 0.5) * 26);
      item.style.setProperty("--bc-sw-drift", `${drift}px`);
      item.style.setProperty(isHoriz ? "--bc-sw-y" : "--bc-sw-x", `${drift}px`);
    }

    item.textContent = label;
    item.addEventListener("click", (e) => {
      const r = item.getBoundingClientRect();
      window.__sbTub?.ripple?.(r.left + r.width * 0.5, r.top + r.height * 0.5, 1.0);
      onPick(label, e);
    });
    panel.appendChild(item);
  }
}

function makeWand(dir, count, onPick, initialOpen = true) {
  const swarm = document.createElement("div");
  swarm.className = "bc-swarm bc-swarm--inline";
  swarm.setAttribute("data-dir", dir);

  const panel = document.createElement("div");
  panel.className = "bc-swarm__panel";
  panel.setAttribute("data-state", initialOpen ? "open" : "closed");

  const btn = document.createElement("button");
  btn.className = "bc-btn bc-lens-float bc-swarm__btn";
  btn.type = "button";
  btn.setAttribute("aria-expanded", String(initialOpen));
  btn.innerHTML = `
    <svg class="bc-swarm__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
    <span>${dir}</span>
  `;

  populateWand(panel, dir, count, onPick);

  const setOpen = (open) => {
    if (open) {
      populateWand(panel, dir, count, onPick);
      requestAnimationFrame(() => {
        panel.setAttribute("data-state", "open");
        btn.setAttribute("aria-expanded", "true");
        window.__sbTub?.refresh?.();
      });
    } else {
      panel.setAttribute("data-state", "closed");
      btn.setAttribute("aria-expanded", "false");
    }
  };

  btn.addEventListener("click", () => {
    setOpen(panel.getAttribute("data-state") !== "open");
  });

  swarm.append(panel, btn);
  return { swarm, setOpen };
}

export const BubbleWandDial = {
  render: ({ dir, count }) => {
    const wrap = document.createElement("div");
    wrap.style.cssText =
      "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.25rem;min-height:380px;padding:2rem;border-radius:var(--bc-radius-mid);background:radial-gradient(60% 70% at 50% 50%, rgba(56,189,248,0.1), transparent 70%),var(--bc-surface-subtle);position:relative;";

    const bar = document.createElement("div");
    bar.style.cssText = "position:absolute;top:1rem;left:1rem;right:1rem;display:flex;align-items:center;justify-content:space-between;gap:0.75rem;";

    const status = document.createElement("span");
    status.style.cssText =
      "font-size:0.75rem;font-weight:600;padding:0.25rem 0.65rem;border-radius:9999px;background:var(--bc-surface);border:1px solid var(--bc-border);color:var(--bc-fg-muted);";
    status.textContent = `Wand direction: ${dir} — click trigger or Blow Again`;

    const blowBtn = document.createElement("button");
    blowBtn.className = "bc-btn";
    blowBtn.type = "button";
    blowBtn.textContent = "Blow Again";

    bar.append(status, blowBtn);

    const { swarm, setOpen } = makeWand(dir, count, (label) => {
      status.textContent = `Popped option: ${label}`;
    }, true);

    blowBtn.addEventListener("click", () => {
      setOpen(false);
      setTimeout(() => {
        setOpen(true);
        status.textContent = `Blew ${count} random bubbles (${dir})`;
      }, 220);
    });

    wrap.append(bar, swarm);
    return wrap;
  },
};

export const AllDirections = {
  render: () => {
    const grid = document.createElement("div");
    grid.style.cssText =
      "display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem;";

    ["up", "down", "left", "right", "radial"].forEach((dir) => {
      const card = document.createElement("div");
      card.className = "bc-surface-inline";
      card.style.cssText =
        "position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:240px;padding:1.25rem;border-radius:var(--bc-radius-mid);overflow:hidden;";
      const { swarm } = makeWand(dir, dir === "left" || dir === "right" ? 3 : 4, () => {}, true);
      card.appendChild(swarm);
      grid.appendChild(card);
    });

    return grid;
  },
};
