"use strict";

window.SkateboardTrick = {
  gameState: {
    currentLevel: 1,
    player: {
      positionX: 145,
      positionY: 590,
      get x() {
        return this.positionX;
      },
      set x(value) {
        this.positionX = value;
      },
      get y() {
        return this.positionY;
      },
      set y(value) {
        this.positionY = value;
      },
      startX: 145,
      groundY: 590,
      width: 100,
      height: 150,
      collisionBounds: Object.freeze({
        offsetX: 0,
        offsetY: -145,
        width: 76,
        height: 145,
      }),
      speed: 0,
      horizontalSpeed: 0,
      verticalVelocity: 0,
      get verticalSpeed() {
        return this.verticalVelocity;
      },
      set verticalSpeed(value) {
        this.verticalVelocity = value;
      },
      maxSpeed: 340,
      minSpeed: -140,
      acceleration: 560,
      deceleration: 980,
      friction: 320,
      airControlAcceleration: 180,
      boostMultiplier: 1.55,
      boostAccelerationMultiplier: 1.2,
      direction: 1,
      rotation: 0,
      animationState: "idle",
      grounded: true,
      get isGrounded() {
        return this.grounded;
      },
      set isGrounded(value) {
        this.grounded = value;
      },
      gravity: 1750,
      jumpStrength: 700,
      fallSpeed: 1000,
      airTime: 0,
      lastAirTime: 0,
      landingTime: 0,
      supportSurfaceId: "ground",
      fallen: false,
      crashedThisJump: false,
      jumpPrepared: false,
      wheelRotation: 0,
      animationTime: 0,
      perfectLandingTime: 0,
      visualPose: {
        state: "idle",
        crouch: 0,
        lean: 0,
        bob: 0,
        boardTilt: 0,
        boardLift: 0,
        armSwing: 0,
        airborne: 0,
      },
    },
    score: 0,
    balance: 100,
    currentTrick: null,
    status: "main_menu",
  },
  skatepark: Object.freeze({
    width: 1280,
    height: 720,
    ground: Object.freeze({ x: 0, y: 590, width: 1280, height: 130 }),
    bounds: Object.freeze({ left: 0, right: 1280 }),
    collisionSurfaces: Object.freeze([
      Object.freeze({ id: "ground", type: "ground", x: 0, y: 590, width: 1280 }),
      Object.freeze({ id: "main-platform", type: "platform", x: 450, y: 510, width: 350 }),
      Object.freeze({ id: "right-platform", type: "platform", x: 990, y: 535, width: 170 }),
    ]),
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

const previousPlayerPosition = { x: 0, y: 0 };

window.SkateboardTrick.updateGame = function updateGame(deltaTime) {
  const {
    gameState,
    skatepark,
    input,
    playerRenderer,
    playerController,
    physics,
    tricks,
    balance,
    collision,
    scoring,
    hud,
    menu,
    audio,
  } = window.SkateboardTrick;

  if (menu.state.currentScreen !== "GAMEPLAY" || gameState.status !== "running") {
    return;
  }

  previousPlayerPosition.x = gameState.player.positionX;
  previousPlayerPosition.y = gameState.player.positionY;
  collision.updateCollision(deltaTime);
  const controls = input.getState();
  if (!gameState.player.fallen) {
    playerController.updatePlayerMovement(
      gameState.player,
      controls,
      deltaTime,
      skatepark.bounds,
    );
  }
  physics.updatePhysics(deltaTime, previousPlayerPosition);
  tricks.updateTrick(deltaTime);
  balance.updateBalance(deltaTime);
  scoring.updateScoring(deltaTime);
  hud.updateHUD(deltaTime);
  playerRenderer.updatePlayerAnimation(
    gameState.player,
    controls,
    deltaTime,
    tricks.state,
    menu.state.currentScreen,
  );
  audio.updateRolling(
    gameState.player.speed,
    gameState.player.grounded,
    gameState.player.fallen,
  );
};
