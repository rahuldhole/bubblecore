export default {
  title: "Draggables/Switch",
};

export const ToggleControls = {
  render: () => {
    const wrap = document.createElement("div");
    wrap.style.display = "grid";
    wrap.style.gap = "1.25rem";
    wrap.style.maxWidth = "340px";

    const btnRow = document.createElement("div");
    btnRow.style.display = "flex";
    btnRow.style.alignItems = "center";
    btnRow.style.justifyContent = "space-between";
    btnRow.innerHTML = `
      <span style="font-size:0.875rem;font-weight:550;">Button Switch (role="switch")</span>
      <button class="bc-switch-btn" type="button" role="switch" aria-checked="true" aria-label="Toggle button switch"></button>
    `;
    const swBtn = btnRow.querySelector("button");
    swBtn.addEventListener("click", () => {
      swBtn.setAttribute("aria-checked", String(swBtn.getAttribute("aria-checked") !== "true"));
    });

    const nativeLabel = document.createElement("label");
    nativeLabel.className = "bc-switch";
    nativeLabel.style.justifyContent = "space-between";
    nativeLabel.innerHTML = `
      <span>Native Checkbox Switch</span>
      <input class="bc-switch__input" type="checkbox" checked />
    `;

    const checks = document.createElement("div");
    checks.style.display = "flex";
    checks.style.gap = "1.25rem";
    checks.innerHTML = `
      <label class="bc-choice">
        <input class="bc-sr-only" type="checkbox" checked />
        <span class="bc-check-box" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path class="bc-check-path" d="M3 8.5L6.5 12L13 4.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <span>Checkbox</span>
      </label>
      <label class="bc-choice">
        <input class="bc-sr-only" type="radio" name="sb-r" checked />
        <span class="bc-radio-dot" aria-hidden="true"><span class="bc-radio-core"></span></span>
        <span>Radio A</span>
      </label>
      <label class="bc-choice">
        <input class="bc-sr-only" type="radio" name="sb-r" />
        <span class="bc-radio-dot" aria-hidden="true"><span class="bc-radio-core"></span></span>
        <span>Radio B</span>
      </label>
    `;

    wrap.append(btnRow, nativeLabel, checks);
    return wrap;
  },
};
