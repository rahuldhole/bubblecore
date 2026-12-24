export default {
  title: "BubbleTub/Swarm",
};

export const FloatingSwarm = {
  render: () => {
    const wrap = document.createElement("div");
    wrap.style.cssText =
      "display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:1rem;min-height:360px;padding:1.5rem;border-radius:var(--bc-radius-mid);background:radial-gradient(60% 70% at 50% 80%, rgba(0,113,227,0.08), transparent 70%),var(--bc-surface-subtle);";

    const status = document.createElement("span");
    status.style.cssText =
      "font-size:0.75rem;font-weight:600;padding:0.25rem 0.65rem;border-radius:9999px;background:var(--bc-surface);border:1px solid var(--bc-border);color:var(--bc-fg-muted);";
    status.textContent = "Click Swarm to burst open satellites";

    const swarm = document.createElement("div");
    swarm.className = "bc-swarm bc-swarm--inline";
    swarm.innerHTML = `
      <div class="bc-swarm__panel" data-state="open">
        <button class="bc-swarm__item" type="button" style="--bc-i:4;--bc-sw-x:-14px;" data-act="New Bubble">New Bubble</button>
        <button class="bc-swarm__item" type="button" style="--bc-i:3;--bc-sw-x:10px;" data-act="Drop Ripple">Drop Ripple</button>
        <button class="bc-swarm__item" type="button" style="--bc-i:2;--bc-sw-x:-10px;" data-act="Spotlight">Spotlight</button>
        <button class="bc-swarm__item" type="button" style="--bc-i:1;--bc-sw-x:8px;" data-act="Toggle Theme">Toggle Theme</button>
        <button class="bc-swarm__item" type="button" style="--bc-i:0;--bc-sw-x:-6px;" data-act="Fire Toast">Fire Toast</button>
      </div>
      <button class="bc-btn bc-lens-float bc-swarm__btn" type="button" aria-expanded="true">
        <svg class="bc-swarm__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span>Swarm</span>
      </button>
    `;

    const panel = swarm.querySelector(".bc-swarm__panel");
    const trigger = swarm.querySelector(".bc-swarm__btn");

    const setOpen = (open) => {
      panel.setAttribute("data-state", open ? "open" : "closed");
      trigger.setAttribute("aria-expanded", String(open));
      status.textContent = open ? "Hover, hold, or click any satellite" : "Swarm collapsed";
    };

    trigger.addEventListener("click", () => {
      setOpen(panel.getAttribute("data-state") !== "open");
    });

    swarm.querySelectorAll(".bc-swarm__item").forEach((item) => {
      item.addEventListener("click", () => {
        status.textContent = `Triggered: ${item.dataset.act}`;
      });
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });

    wrap.append(status, swarm);
    return wrap;
  },
};
