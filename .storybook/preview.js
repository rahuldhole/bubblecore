import "../src/index.css";
import { createBubbleTub } from "../src/physics.js";

const BASE_DURATIONS = {
  "--bc-duration-fast": 170,
  "--bc-duration-base": 300,
  "--bc-duration-slow": 420,
};

/** @type { import('@storybook/html').Preview } */
const preview = {
  globalTypes: {
    theme: {
      description: "BubbleCore color theme",
      toolbar: {
        title: "Theme",
        icon: "circlehollow",
        items: [
          { value: "light", title: "Light (Pearl)", icon: "sun" },
          { value: "dark", title: "Dark (Obsidian)", icon: "moon" },
          { value: "auto", title: "Auto (System)", icon: "mirror" },
        ],
        dynamicTitle: true,
      },
    },
    motion: {
      description: "Reduced-motion toggle",
      toolbar: {
        title: "Motion",
        icon: "lightning",
        items: [
          { value: "normal", title: "Motion On" },
          { value: "reduced", title: "Reduced Motion" },
        ],
        dynamicTitle: true,
      },
    },
    speed: {
      description: "Transition slow-motion multiplier",
      toolbar: {
        title: "Speed",
        icon: "timer",
        items: [
          { value: "1", title: "1x" },
          { value: "0.35", title: "0.35x Slow" },
          { value: "0.15", title: "0.15x Ultra-Slow" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
    motion: "normal",
    speed: "1",
  },
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    layout: "padded",
  },
  decorators: [
    (story, context) => {
      const docEl = document.documentElement;
      const theme = context.globals.theme || "light";
      const motion = context.globals.motion || "normal";
      const speed = Number(context.globals.speed || "1");

      docEl.setAttribute("data-theme", theme);
      docEl.setAttribute("data-reduced-motion", String(motion === "reduced"));

      if (speed < 1 && speed > 0) {
        for (const [token, ms] of Object.entries(BASE_DURATIONS)) {
          docEl.style.setProperty(token, `${Math.round(ms / speed)}ms`);
        }
      } else {
        for (const token of Object.keys(BASE_DURATIONS)) {
          docEl.style.removeProperty(token);
        }
      }

      if (window.__sbTub && typeof window.__sbTub.destroy === "function") {
        window.__sbTub.destroy();
        window.__sbTub = null;
      }

      const stage = document.createElement("div");
      stage.style.padding = "2rem";
      stage.style.minHeight = "200px";

      const rendered = story();
      if (typeof rendered === "string") {
        stage.innerHTML = rendered;
      } else if (rendered instanceof Node) {
        stage.appendChild(rendered);
      }

      requestAnimationFrame(() => {
        if (stage.isConnected) {
          window.__sbTub = createBubbleTub(stage);
        }
      });

      return stage;
    },
  ],
};

export default preview;
