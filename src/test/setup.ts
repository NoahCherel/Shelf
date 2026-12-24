import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(cleanup);

// jsdom has no layout, so nothing ever resizes.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// jsdom has no pointer capture. A drag calls it on whichever element holds the handler.
Element.prototype.setPointerCapture = () => {};

// jsdom has no WebGL. Without this it logs "not implemented" for every dock it renders.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
