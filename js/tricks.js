"use strict";

(function registerTrickSystem() {
  const { gameState } = window.SkateboardTrick;
  const TRICK_CONFIG = Object.freeze({
    ollie: Object.freeze({ name: "Ollie", duration: 0.54 }),
    kickflip: Object.freeze({ name: "Kickflip", duration: 0.64 }),
    heelflip: Object.freeze({ name: "Heelflip", duration: 0.68 }),
    "shove-it": Object.freeze({ name: "Shove-it", duration: 0.6 }),
  });
  const trickState = {
    trickName: null,
    trickType: null,
    duration: 0,
    elapsedTime: 0,
    active: false,
    completed: false,
    success: null,
    failed: false,
    status: "READY",
    progress: 0,
  };
  const visualTransform = {
    type: null,
    progress: 0,
    playerLift: 0,
    boardScaleX: 1,
    boardScaleY: 1,
    boardRotation: 0,
    boardOffsetY: 0,
    boardUnderside: false,
  };

  function updateVisualTransform() {
    const progress = trickState.progress;
    const angleDirection = trickState.trickType === "heelflip" ? -1 : 1;
    const angle = progress * Math.PI * 2 * angleDirection;

    visualTransform.type = trickState.trickType;
    visualTransform.progress = progress;
    visualTransform.playerLift = trickState.trickType === "ollie"
      ? -Math.sin(progress * Math.PI) * 22
      : 0;
    visualTransform.boardScaleX = trickState.trickType === "shove-it" ? Math.cos(angle) : 1;
    visualTransform.boardScaleY = trickState.trickType === "kickflip" ||
      trickState.trickType === "heelflip"
      ? Math.cos(angle)
      : 1;
    visualTransform.boardRotation = trickState.trickType === "shove-it"
      ? Math.sin(angle) * 0.12
      : Math.sin(angle) * 0.035;
    visualTransform.boardOffsetY = trickState.trickType === "kickflip" ||
      trickState.trickType === "heelflip"
      ? Math.sin(angle) * 4
      : 0;
    visualTransform.boardUnderside = trickState.trickType === "shove-it"
      ? visualTransform.boardScaleX < 0
      : visualTransform.boardScaleY < 0;
  }

  function startTrick(trickType) {
    const config = TRICK_CONFIG[trickType];
    if (
      !config ||
      trickState.active ||
      gameState.status !== "running" ||
      gameState.player.grounded
    ) {
      return false;
    }

    trickState.trickName = config.name;
    trickState.trickType = trickType;
    trickState.duration = config.duration;
    trickState.elapsedTime = 0;
    trickState.active = true;
    trickState.completed = false;
    trickState.success = null;
    trickState.failed = false;
    trickState.status = "IN AIR";
    trickState.progress = 0;
    gameState.currentTrick = config.name;
    updateVisualTransform();
    return true;
  }

  function completeTrick() {
    if (!trickState.active) {
      return;
    }

    trickState.active = false;
    trickState.completed = true;
    trickState.success = true;
    trickState.failed = false;
    trickState.status = "COMPLETED";
    trickState.progress = 1;
  }

  function failTrick() {
    if (!trickState.active) {
      return;
    }

    trickState.active = false;
    trickState.completed = false;
    trickState.success = false;
    trickState.failed = true;
    trickState.status = "FAILED";
    trickState.progress = trickState.duration > 0
      ? Math.min(trickState.elapsedTime / trickState.duration, 1)
      : 0;
  }

  function updateTrick(deltaTime) {
    if (!trickState.active || gameState.status !== "running") {
      return;
    }

    trickState.elapsedTime = Math.min(
      trickState.elapsedTime + deltaTime,
      trickState.duration,
    );
    trickState.progress = trickState.elapsedTime / trickState.duration;
    updateVisualTransform();

    if (trickState.elapsedTime >= trickState.duration) {
      completeTrick();
    }
  }

  function drawTrick(context, playerRenderer, player) {
    if (!trickState.active) {
      return false;
    }

    playerRenderer.drawPlayer(context, player, visualTransform);
    return true;
  }

  function resetTrick() {
    trickState.trickName = null;
    trickState.trickType = null;
    trickState.duration = 0;
    trickState.elapsedTime = 0;
    trickState.active = false;
    trickState.completed = false;
    trickState.success = null;
    trickState.failed = false;
    trickState.status = "READY";
    trickState.progress = 0;
    gameState.currentTrick = null;
    visualTransform.type = null;
    visualTransform.progress = 0;
    visualTransform.playerLift = 0;
    visualTransform.boardScaleX = 1;
    visualTransform.boardScaleY = 1;
    visualTransform.boardRotation = 0;
    visualTransform.boardOffsetY = 0;
    visualTransform.boardUnderside = false;
  }

  window.SkateboardTrick.tricks = Object.freeze({
    state: trickState,
    completeTrick,
    drawTrick,
    failTrick,
    resetTrick,
    startTrick,
    updateTrick,
  });
})();
