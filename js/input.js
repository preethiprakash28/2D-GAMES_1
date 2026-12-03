"use strict";

(function registerKeyboardInput() {
  const { gameState, playerController, skatepark } = window.SkateboardTrick;
  const handledKeys = new Set([
    "ArrowLeft",
    "ArrowRight",
    "Space",
    "ShiftLeft",
    "ShiftRight",
    "KeyR",
    "KeyP",
    "KeyZ",
    "KeyX",
    "KeyC",
    "KeyV",
  ]);
  const trickKeys = Object.freeze({
    KeyZ: "ollie",
    KeyX: "kickflip",
    KeyC: "heelflip",
    KeyV: "shove-it",
  });
  const pressedKeys = new Set();
  const controls = {
    left: false,
    right: false,
    boost: false,
    jumpPrepared: false,
    jumpPressed: false,
  };
  let initialized = false;

  function updateControlState() {
    controls.left = pressedKeys.has("ArrowLeft");
    controls.right = pressedKeys.has("ArrowRight");
    controls.boost = pressedKeys.has("ShiftLeft") || pressedKeys.has("ShiftRight");
    controls.jumpPrepared = pressedKeys.has("Space");
  }

  function clearInput() {
    pressedKeys.clear();
    updateControlState();
    controls.jumpPressed = false;
  }

  function handleKeyDown(event) {
    if (!handledKeys.has(event.code)) {
      return;
    }

    event.preventDefault();

    if (event.repeat && (event.code === "KeyP" || event.code === "KeyR")) {
      return;
    }

    if (event.code === "KeyP") {
      gameState.status = gameState.status === "paused" ? "running" : "paused";
      clearInput();
      gameState.player.jumpPrepared = false;
      return;
    }

    if (event.code === "KeyR") {
      playerController.resetPlayerPosition(gameState.player, skatepark.bounds);
      window.SkateboardTrick.tricks.resetTrick();
      clearInput();
      return;
    }

    const wasPressed = pressedKeys.has(event.code);
    pressedKeys.add(event.code);
    if (event.code === "Space" && !wasPressed && gameState.status === "running") {
      controls.jumpPressed = true;
    }
    if (trickKeys[event.code] && !wasPressed && gameState.status === "running") {
      window.SkateboardTrick.tricks.startTrick(trickKeys[event.code]);
    }
    updateControlState();
  }

  function handleKeyUp(event) {
    if (!handledKeys.has(event.code)) {
      return;
    }

    event.preventDefault();
    pressedKeys.delete(event.code);
    updateControlState();
  }

  function initializeInput() {
    if (initialized) {
      return;
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", clearInput);
    initialized = true;
  }

  function consumeJumpPress() {
    const jumpPressed = controls.jumpPressed;
    controls.jumpPressed = false;
    return jumpPressed;
  }

  window.SkateboardTrick.input = Object.freeze({
    clearInput,
    consumeJumpPress,
    getState: () => controls,
    handleKeyDown,
    handleKeyUp,
    initializeInput,
  });
})();
