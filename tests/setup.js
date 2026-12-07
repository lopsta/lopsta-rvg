import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// jsdom has no layout engine; actual preview sizing is covered by the Electron smoke test.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  },
);
