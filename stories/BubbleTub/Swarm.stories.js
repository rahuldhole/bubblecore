export default {
  title: "BubbleTub/Swarm",
  argTypes: {
    corner: {
      control: "select",
      options: ["bottom-right", "bottom-left", "top-right", "top-left"],
    },
    count: {
      control: { type: "range", min: 5, max: 12, step: 1 },
    },
  },
  args: {
    corner: "bottom-right",
    count: 9,
  },
};

const LABELS = [
  "New Bubble",
  "Drop Ripple",
  "Spotlight",
  "Theme",
  "Toast",
  "Spark",
  "Zoom",
  "Filter",
  "Share",
  "Pin",
  "Snap",
  "Pop All",
];

const CORNER_CONES = {
  "bottom-right": { base: -Math.PI * 0.75, style: "bottom:1.5rem;right:1.5rem;" },
  "bottom-left": { base: -Math.PI * 0.25, style: "bottom:1.5rem;left:1.5rem;" },
  "top-right": { base: Math.PI * 0.75, style: "top:1.5rem;right:1.5rem;" },
  "top-left": { base: Math.PI * 0.25, style: "top:1.5rem;left:1.5rem;" },
};

const STATUS_POS = {
  "bottom-right": "top:1rem;left:1rem;",
  "bottom-left": "top:1rem;right:1rem;",
  "top-right": "bottom:1rem;left:1rem;",
  "top-left": "bottom:1rem;right:1rem;",
};

function generateCone(count, baseAngle) {
  const spread = (36 * Math.PI) / 180;
  const nodes = Array.from({ length: count }, (_, idx) => {
    const label = LABELS[idx % LABELS.length];
    const angle = baseAngle + (Math.random() - 0.5) * spread * 2;
    const dist = 85 + Math.random() * 205;
    const rx = Math.max(42, label.length * 4.2 + 18);
    const ry = 22;
    return {
      label,
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      rx,
      ry,
    };
  });

  // Push overlapping bubbles apart while staying in the corner's open cone
  const minX = baseAngle > -Math.PI / 2 && baseAngle < Math.PI / 2 ? 56 : -320;
  const maxX = baseAngle > -Math.PI / 2 && baseAngle < Math.PI / 2 ? 320 : -56;
  const minY = baseAngle > 0 ? 52 : -290;
  const maxY = baseAngle > 0 ? 290 : -52;

  for (let pass = 0; pass < 16; pass += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const padX = a.rx + b.rx + 8;
        const padY = a.ry + b.ry + 8;
        if (Math.abs(dx) < padX && Math.abs(dy) < padY) {
          const pushX = (padX - Math.abs(dx)) * 0.5 * (dx >= 0 ? 1 : -1 || 1);
          const pushY = (padY - Math.abs(dy)) * 0.5 * (dy >= 0 ? 1 : -1 || 1);
          if (Math.abs(dx) / padX > Math.abs(dy) / padY) {
            a.x -= pushX * 0.6;
            b.x += pushX * 0.6;
          } else {
            a.y -= pushY * 0.6;
            b.y += pushY * 0.6;
          }
        }
      }
      nodes[i].x = Math.min(maxX, Math.max(minX, nodes[i].x));
      nodes[i].y = Math.min(maxY, Math.max(minY, nodes[i].y));
    }
  }

  // Sort by distance from wand so closest bubbles puff out first
  nodes.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  return nodes;
}

function populateCone(panel, count, corner, onPick) {
  panel.innerHTML = "";
  const nodes = generateCone(count, CORNER_CONES[corner].base);

  nodes.forEach((n, i) => {
    const item = document.createElement("button");
    item.className = "bc-swarm__item";
    item.type = "button";
    item.style.setProperty("--bc-i", String(i));
    item.style.setProperty("--bc-sw-x", `${Math.round(n.x)}px`);
    item.style.setProperty("--bc-sw-y", `${Math.round(n.y)}px`);
    item.textContent = n.label;
    item.addEventListener("click", () => {
      const r = item.getBoundingClientRect();
      window.__sbTub?.ripple?.(r.left + r.width * 0.5, r.top + r.height * 0.5, 1.0);
      onPick(n.label);
    });
    panel.appendChild(item);
  });
}

export const CornerBubbleWand = {
  render: ({ corner, count }) => {
    const stage = document.createElement("div");
    stage.style.cssText =
      "position:relative;min-height:420px;border-radius:var(--bc-radius-mid);border:1px dashed var(--bc-border-strong);background:radial-gradient(60% 70% at 50% 50%, rgba(56,189,248,0.09), transparent 70%),var(--bc-surface-subtle);overflow:hidden;";

    const bar = document.createElement("div");
    bar.style.cssText = `position:absolute;${STATUS_POS[corner]}display:flex;align-items:center;gap:0.6rem;z-index:4;`;

    const status = document.createElement("span");
    status.style.cssText =
      "font-size:0.75rem;font-weight:600;padding:0.25rem 0.65rem;border-radius:9999px;background:var(--bc-surface);border:1px solid var(--bc-border);color:var(--bc-fg-muted);";
    status.textContent = `Ready — ${count} bubbles from ${corner}`;

    const blowBtn = document.createElement("button");
    blowBtn.className = "bc-btn";
    blowBtn.type = "button";
    blowBtn.textContent = "Blow Again";

    bar.append(status, blowBtn);

    const swarm = document.createElement("div");
    swarm.className = "bc-swarm";
    swarm.setAttribute("data-wand", "");
    swarm.style.cssText = `position:absolute;${CORNER_CONES[corner].style}`;

    const panel = document.createElement("div");
    panel.className = "bc-swarm__panel";
    panel.setAttribute("data-state", "open");

    const trigger = document.createElement("button");
    trigger.className = "bc-btn bc-lens-float bc-swarm__btn";
    trigger.type = "button";
    trigger.setAttribute("aria-expanded", "true");
    trigger.innerHTML = `
      <svg class="bc-swarm__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
      <span>Swarm</span>
    `;

    const onPick = (label) => {
      status.textContent = `Popped: ${label}`;
    };

    populateCone(panel, count, corner, onPick);

    const setOpen = (open) => {
      if (open) {
        populateCone(panel, count, corner, onPick);
        requestAnimationFrame(() => {
          panel.setAttribute("data-state", "open");
          trigger.setAttribute("aria-expanded", "true");
          status.textContent = `Blew ${count} bubbles into ${corner} cone`;
          window.__sbTub?.refresh?.();
        });
      } else {
        panel.setAttribute("data-state", "closed");
        trigger.setAttribute("aria-expanded", "false");
        status.textContent = "Wand closed — click Swarm to blow";
      }
    };

    trigger.addEventListener("click", () => {
      setOpen(panel.getAttribute("data-state") !== "open");
    });

    blowBtn.addEventListener("click", () => {
      setOpen(false);
      setTimeout(() => setOpen(true), 220);
    });

    swarm.append(panel, trigger);
    stage.append(bar, swarm);
    return stage;
  },
};
