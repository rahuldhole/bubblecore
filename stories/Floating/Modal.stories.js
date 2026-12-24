export default {
  title: "Floating/Modal",
};

export const OpticalModal = {
  render: () => {
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <button class="bc-btn bc-btn--primary" type="button" data-open>Launch Optical Modal</button>
      <div class="bc-modal-backdrop" data-state="closed" role="dialog" aria-modal="true" aria-labelledby="sb-modal-title">
        <div class="bc-modal">
          <h2 class="bc-modal__title" id="sb-modal-title">Optical Glass Modal</h2>
          <p class="bc-modal__body">
            Floating layer with backdrop blur, concentric radius math, and buoyant inflation. Press Escape or click outside to close.
          </p>
          <div class="bc-modal__actions">
            <button class="bc-btn bc-btn--ghost" type="button" data-close>Cancel</button>
            <button class="bc-btn bc-btn--primary" type="button" data-close>Confirm</button>
          </div>
        </div>
      </div>
    `;

    const backdrop = wrap.querySelector(".bc-modal-backdrop");
    const openBtn = wrap.querySelector("[data-open]");
    const close = () => backdrop.setAttribute("data-state", "closed");

    openBtn.addEventListener("click", () => backdrop.setAttribute("data-state", "open"));
    wrap.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);

    return wrap;
  },
};
