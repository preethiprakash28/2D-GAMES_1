"use strict";

(function registerKeyboardInput() {
  const { gameState, playerController, skatepark, audio } = window.SkateboardTrick;
  const handledKeys = new Set([
    "ArrowLeft",
    "ArrowRight",
    "Escape",
    "Space",
    "ShiftLeft",
    "ShiftRight",
    "KeyR",
    "KeyP",
    "KeyA",
    "KeyD",
    "KeyZ",
    "KeyX",
    "KeyC",
    "KeyV",
    "KeyB",
  ]);
  const trickKeys = Object.freeze({
    KeyZ: "ollie",
    KeyX: "kickflip",
    KeyC: "heelflip",
    KeyV: "shove-it",
    KeyB: "varial-flip",
  });
  const pressedKeys = new Set();
  const controls = {
    left: false,
    right: false,
    boost: false,
    jumpPrepared: false,
    jumpPressed: false,
    balanceLeft: false,
    balanceRight: false,
  };
  let initialized = false;

  function updateControlState() {
    controls.left = pressedKeys.has("ArrowLeft");
    controls.right = pressedKeys.has("ArrowRight");
    controls.boost = pressedKeys.has("ShiftLeft") || pressedKeys.has("ShiftRight");
    controls.jumpPrepared = pressedKeys.has("Space");
    controls.balanceLeft = pressedKeys.has("KeyA");
    controls.balanceRight = pressedKeys.has("KeyD");
  }

  function clearInput() {
    pressedKeys.clear();
    updateControlState();
    controls.jumpPressed = false;
  }

  function handleKeyDown(event) {
    const menu = window.SkateboardTrick.menu;
    if (menu && menu.isMenuInputActive()) {
      event.preventDefault();
      if (!event.repeat) {
        audio.unlock();
        menu.handleMenuInput(event);
      }
      clearInput();
      return;
    }

    if (!handledKeys.has(event.code)) {
      return;
    }

    event.preventDefault();
    if (!event.repeat) {
      audio.unlock();
    }

    if (
      event.repeat &&
      (event.code === "KeyP" || event.code === "KeyR" || event.code === "Escape")
    ) {
      return;
    }

    if (event.code === "KeyP" || event.code === "Escape") {
      const currentScreen = menu.state.currentScreen;
      if (currentScreen === "GAMEPLAY") {
        menu.changeMenuScreen("PAUSED");
      } else if (currentScreen === "PAUSED") {
        menu.changeMenuScreen("GAMEPLAY");
      }
      clearInput();
      gameState.player.jumpPrepared = false;
      return;
    }

    if (event.code === "KeyR") {
      playerController.resetPlayerPosition(gameState.player, skatepark.bounds);
      window.SkateboardTrick.tricks.resetTrick();
      window.SkateboardTrick.balance.resetBalance();
      clearInput();
      return;
    }

    const wasPressed = pressedKeys.has(event.code);
    pressedKeys.add(event.code);
    if (
      !wasPressed &&
      (
        event.code === "ArrowRight" ||
        (
          (event.code === "ShiftLeft" || event.code === "ShiftRight") &&
          controls.right
        )
      )
    ) {
      audio.playEffect("acceleration");
    }
    if (
      event.code === "Space" &&
      !wasPressed &&
      gameState.status === "running" &&
      !gameState.player.fallen
    ) {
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
