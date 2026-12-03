"use strict";

window.SkateboardTrick = {
  gameState: {
    currentLevel: 1,
    player: {
      x: 145,
      y: 590,
      speed: 0,
    },
    score: 0,
    balance: 0,
    currentTrick: null,
    status: "ready",
  },
  skatepark: Object.freeze({
    width: 1280,
    height: 720,
    ground: Object.freeze({ x: 0, y: 590, width: 1280, height: 130 }),
    bounds: Object.freeze({ left: 0, right: 1280 }),
    platforms: Object.freeze([
      Object.freeze({ x: 450, y: 510, width: 350, height: 28 }),
      Object.freeze({ x: 990, y: 535, width: 170, height: 24 }),
    ]),
    ramps: Object.freeze([
      Object.freeze({
        start: Object.freeze({ x: 280, y: 590 }),
        control1: Object.freeze({ x: 360, y: 590 }),
        control2: Object.freeze({ x: 360, y: 510 }),
        end: Object.freeze({ x: 450, y: 510 }),
        thickness: 28,
      }),
      Object.freeze({
        start: Object.freeze({ x: 800, y: 510 }),
        control1: Object.freeze({ x: 850, y: 510 }),
        control2: Object.freeze({ x: 855, y: 590 }),
        end: Object.freeze({ x: 925, y: 590 }),
        thickness: 28,
      }),
      Object.freeze({
        start: Object.freeze({ x: 925, y: 590 }),
        control1: Object.freeze({ x: 970, y: 590 }),
        control2: Object.freeze({ x: 955, y: 535 }),
        end: Object.freeze({ x: 990, y: 535 }),
        thickness: 24,
      }),
    ]),
  }),
};
