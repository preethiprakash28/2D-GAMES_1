"use strict";

window.SkateboardTrick = {
  gameState: {
    currentLevel: 1,
    player: {
      x: 145,
      y: 590,
      width: 100,
      height: 150,
      speed: 0,
      horizontalSpeed: 0,
      verticalSpeed: 0,
      rotation: 0,
      animationState: "idle",
      grounded: true,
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
    beginnerRamp: Object.freeze({
      start: Object.freeze({ x: 195, y: 590 }),
      control1: Object.freeze({ x: 220, y: 590 }),
      control2: Object.freeze({ x: 245, y: 560 }),
      end: Object.freeze({ x: 270, y: 560 }),
      thickness: 16,
    }),
    halfPipe: Object.freeze({
      x: 520,
      topY: 548,
      width: 225,
      groundY: 590,
      depth: 42,
    }),
    rails: Object.freeze([
      Object.freeze({ x: 580, y: 478, width: 150, baseY: 510 }),
      Object.freeze({ x: 1040, y: 504, width: 92, baseY: 535 }),
    ]),
    stairs: Object.freeze([
      Object.freeze({ x: 1160, y: 535, width: 20, height: 55 }),
      Object.freeze({ x: 1180, y: 549, width: 20, height: 41 }),
      Object.freeze({ x: 1200, y: 563, width: 20, height: 27 }),
      Object.freeze({ x: 1220, y: 577, width: 24, height: 13 }),
    ]),
    ledges: Object.freeze([
      Object.freeze({ x: 465, y: 488, width: 62, height: 22 }),
      Object.freeze({ x: 1002, y: 512, width: 32, height: 23 }),
    ]),
  }),
};
