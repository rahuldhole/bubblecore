import { popBubble } from "../../src/physics.js";

export default {
  title: "Pressables/Chip",
};

export const PoppableChips = {
  render: () => {
    const wrap = document.createElement("div");
    wrap.style.display = "grid";
    wrap.style.gap = "0.85rem";
    wrap.style.maxWidth = "440px";

    const box = document.createElement("div");
    box.className = "bc-chip-box";

    const initial = ["Optical", "Buoyant", "Zero-Dep", "Accessible"];
    const makeChip = (label) => {
      const chip = document.createElement("span");
      chip.className = "bc-chip bc-chip--accent";
      chip.textContent = label;
      const rm = document.createElement("button");
      rm.className = "bc-chip__rm";
      rm.type = "button";
      rm.setAttribute("aria-label", `Remove ${label}`);
      rm.innerHTML = "&times;";
      rm.addEventListener("click", () => popBubble(chip, window.__sbTub));
      chip.appendChild(rm);
      return chip;
    };

    initial.forEach((t) => box.appendChild(makeChip(t)));

    let count = 1;
    const addBtn = document.createElement("button");
    addBtn.className = "bc-btn";
    addBtn.type = "button";
    addBtn.style.width = "fit-content";
    addBtn.textContent = "+ Add Chip";
    addBtn.addEventListener("click", () => {
      box.appendChild(makeChip(`Bubble ${count++}`));
      window.__sbTub?.refresh?.();
    });

    wrap.append(box, addBtn);
    return wrap;
  },
};
