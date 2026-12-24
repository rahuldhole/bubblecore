export default {
  title: "Pressables/Button",
  argTypes: {
    label: { control: "text" },
    variant: {
      control: "select",
      options: ["default", "primary", "subtle", "ghost", "destructive"],
    },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
  },
  args: {
    label: "Bubble Action",
    variant: "primary",
    disabled: false,
    loading: false,
  },
};

export const Playground = {
  render: ({ label, variant, disabled, loading }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.disabled = Boolean(disabled);
    const mod = variant && variant !== "default" ? ` bc-btn--${variant}` : "";
    btn.className = `bc-btn${mod}`;

    if (loading) {
      const spinner = document.createElement("span");
      spinner.className = "bc-spinner";
      spinner.setAttribute("aria-hidden", "true");
      btn.appendChild(spinner);
    }

    const text = document.createElement("span");
    text.textContent = label || "Bubble Action";
    btn.appendChild(text);
    return btn;
  },
};

export const AllVariants = {
  render: () => {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.flexWrap = "wrap";
    row.style.alignItems = "center";
    row.style.gap = "0.75rem";
    row.innerHTML = `
      <button class="bc-btn bc-btn--primary" type="button">Primary</button>
      <button class="bc-btn" type="button">Default Glass</button>
      <button class="bc-btn bc-btn--subtle" type="button">Subtle</button>
      <button class="bc-btn bc-btn--ghost" type="button">Ghost</button>
      <button class="bc-btn bc-btn--destructive" type="button">Destructive</button>
      <button class="bc-btn bc-btn--icon" type="button" aria-label="Favorite">&#9733;</button>
      <button class="bc-btn" type="button" disabled>Disabled</button>
    `;
    return row;
  },
};
