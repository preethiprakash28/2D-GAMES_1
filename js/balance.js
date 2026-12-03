"use strict";

(function registerBalanceSystem() {
  const { gameState, input, levels, audio, effects } = window.SkateboardTrick;
  const BALANCE_LIMIT = 100;
  const RECOVERY_VALUE = 55;
  const FALL_DURATION = 0.9;
  const CONTROL_RATE = 110;
  const RETURN_RATE = 90;
  const TRICK_COSTS = Object.freeze({
    ollie: 3,
    kickflip: 6,
    heelflip: 7,
    "shove-it": 5,
    "varial-flip": 9,
  });
  const TRICK_LEAN = Object.freeze({
    ollie: 0,
    kickflip: 1,
    heelflip: -1,
    "shove-it": 1,
    "varial-flip": -1,
  });
  const DEFAULT_SETTINGS = Object.freeze({
    trickCostMultiplier: 1,
    activeTrickDrainMultiplier: 1,
    comboDrainMultiplier: 1,
    landingPenaltyMultiplier: 1,
    controlledLandingRecovery: 0,
  });
  const balanceState = {
    value: BALANCE_LIMIT,
    lean: 0,
    condition: "PERFECT",
    status: "PERFECT",
    falling: false,
    fallElapsed: 0,
    fallStartY: gameState.player.groundY,
    fallDirection: 1,
    fallMessage: "",
  };

  function getCondition(value) {
    if (value >= 100) {
      return "PERFECT";
    }
    if (value >= 70) {
      return "GOOD";
    }
    if (value >= 40) {
      return "UNSTABLE";
    }
    if (value > 0) {
      return "POOR";
    }
    return "FALLEN";
  }

  function syncBalanceState() {
    gameState.balance = balanceState.value;
    balanceState.condition = balanceState.falling
      ? "FALLEN"
      : getCondition(balanceState.value);
    balanceState.status = balanceState.falling
      ? "FALLEN"
      : balanceState.condition;
  }

  function validateAmount(amount, label) {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError(`${label} must be a non-negative finite number.`);
    }
  }

  function getLevelSettings() {
    return levels.getLevelDefinition(gameState.currentLevel).balanceSettings ||
      DEFAULT_SETTINGS;
  }

  function triggerFall(message = "FALLEN - COMBO FAILED") {
    const player = gameState.player;
    if (balanceState.falling || player.fallen) {
      return false;
    }
    if (typeof message !== "string" || message.trim() === "") {
      throw new TypeError("Fall message must be a non-empty string.");
    }

    audio.playEffect("fall");
    effects.falling(player.positionX, player.positionY);
    balanceState.falling = true;
    balanceState.fallElapsed = 0;
    balanceState.fallStartY = player.positionY;
    balanceState.fallDirection = balanceState.lean < 0 ? -1 : 1;
    balanceState.fallMessage = message;
    player.fallen = true;
    player.crashedThisJump = true;
    player.grounded = false;
    player.supportSurfaceId = null;
    player.verticalVelocity = 0;
    player.speed = 0;
    player.horizontalSpeed = 0;
    player.animationState = "falling";
    player.rotation = 0;
    player.jumpPrepared = false;

    window.SkateboardTrick.levels.recordAttemptFailure(message);
    window.SkateboardTrick.tricks.failCombo(message);
    input.clearInput();
    syncBalanceState();
    return true;
  }

  function checkBalanceFailure() {
    if (balanceState.value > 0 || balanceState.falling) {
      return false;
    }

    balanceState.value = 0;
    syncBalanceState();
    return triggerFall();
  }

  function reduceBalance(amount) {
    validateAmount(amount, "Balance reduction");
    if (balanceState.falling) {
      return balanceState.value;
    }

    balanceState.value = Math.max(0, balanceState.value - amount);
    syncBalanceState();
    checkBalanceFailure();
    return balanceState.value;
  }

  function recoverBalance(amount) {
    validateAmount(amount, "Balance recovery");
    if (balanceState.falling) {
      return balanceState.value;
    }

    balanceState.value = Math.min(BALANCE_LIMIT, balanceState.value + amount);
    syncBalanceState();
    return balanceState.value;
  }

  function adjustBalance(direction, deltaTime) {
    if (!Number.isFinite(direction) || !Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Balance direction and delta time must be finite values.");
    }
    if (balanceState.falling) {
      return balanceState.lean;
    }

    const normalizedDirection = Math.sign(direction);
    if (normalizedDirection === 0) {
      const returnAmount = RETURN_RATE * deltaTime;
      balanceState.lean = Math.abs(balanceState.lean) <= returnAmount
        ? 0
        : balanceState.lean - Math.sign(balanceState.lean) * returnAmount;
    } else {
      balanceState.lean = Math.max(
        -BALANCE_LIMIT,
        Math.min(
          BALANCE_LIMIT,
          balanceState.lean + normalizedDirection * CONTROL_RATE * deltaTime,
        ),
      );
    }
    return balanceState.lean;
  }

  function applyTrick(trickType, chainCount) {
    const baseCost = TRICK_COSTS[trickType];
    if (baseCost === undefined) {
      throw new RangeError(`Unknown trick type: ${trickType}`);
    }
    if (!Number.isInteger(chainCount) || chainCount < 0) {
      throw new RangeError("Trick chain count must be a non-negative integer.");
    }

    const direction = trickType === "shove-it" && chainCount % 2 === 1
      ? -1
      : TRICK_LEAN[trickType];
    balanceState.lean = Math.max(
      -BALANCE_LIMIT,
      Math.min(BALANCE_LIMIT, balanceState.lean + direction * 14),
    );
    reduceBalance(
      (baseCost + Math.min(chainCount, 4) * 2) *
        getLevelSettings().trickCostMultiplier,
    );
  }

  function applyLandingPenalty(comboCount) {
    if (!Number.isInteger(comboCount) || comboCount < 0) {
      throw new RangeError("Landing combo count must be a non-negative integer.");
    }
    reduceBalance(
      (2 + Math.min(comboCount, 4) * 1.25) *
        getLevelSettings().landingPenaltyMultiplier,
    );
  }

  function finishFall() {
    const player = gameState.player;
    player.positionY = player.groundY;
    player.grounded = true;
    player.supportSurfaceId = "ground";
    player.verticalVelocity = 0;
    player.speed = 0;
    player.horizontalSpeed = 0;
    player.rotation = 0;
    player.fallen = false;
    player.crashedThisJump = false;
    player.animationState = "landing";
    player.landingTime = 0.35;

    balanceState.falling = false;
    balanceState.fallElapsed = 0;
    balanceState.fallMessage = "";
    balanceState.lean = 0;
    balanceState.value = RECOVERY_VALUE;
    syncBalanceState();
  }

  function updateFall(deltaTime) {
    const player = gameState.player;
    balanceState.fallElapsed = Math.min(
      balanceState.fallElapsed + deltaTime,
      FALL_DURATION,
    );
    const progress = balanceState.fallElapsed / FALL_DURATION;
    const easedProgress = 1 - (1 - progress) * (1 - progress);
    player.positionY = balanceState.fallStartY +
      (player.groundY - balanceState.fallStartY) * easedProgress;
    player.rotation = balanceState.fallDirection * progress * 0.8;

    if (balanceState.fallElapsed >= FALL_DURATION) {
      finishFall();
    }
  }

  function updateBalance(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Balance delta time must be a non-negative number.");
    }
    if (balanceState.falling) {
      updateFall(deltaTime);
      return;
    }

    const { player } = gameState;
    const controls = input.getState();
    const direction = controls.balanceLeft === controls.balanceRight
      ? 0
      : controls.balanceLeft ? -1 : 1;
    adjustBalance(direction, deltaTime);

    if (direction !== 0) {
      reduceBalance((2 + Math.abs(balanceState.lean) * 0.06) * deltaTime);
    } else if (!window.SkateboardTrick.tricks.comboState.active && player.grounded) {
      recoverBalance(14 * deltaTime);
    } else if (!window.SkateboardTrick.tricks.comboState.active) {
      recoverBalance(4 * deltaTime);
    }

    if (balanceState.falling) {
      return;
    }

    const tricks = window.SkateboardTrick.tricks;
    const settings = getLevelSettings();
    if (tricks.state.active) {
      reduceBalance(5 * settings.activeTrickDrainMultiplier * deltaTime);
    } else if (tricks.comboState.active && tricks.comboState.comboCount > 0) {
      reduceBalance(
        (1.5 + tricks.comboState.comboCount * 1.5) *
          settings.comboDrainMultiplier *
          deltaTime,
      );
    }
  }

  function resetBalance() {
    const player = gameState.player;
    balanceState.value = BALANCE_LIMIT;
    balanceState.lean = 0;
    balanceState.falling = false;
    balanceState.fallElapsed = 0;
    balanceState.fallMessage = "";
    balanceState.fallStartY = player.groundY;
    balanceState.fallDirection = 1;
    if (player.fallen) {
      player.positionY = player.groundY;
      player.grounded = true;
      player.supportSurfaceId = "ground";
      player.verticalVelocity = 0;
      player.speed = 0;
      player.horizontalSpeed = 0;
      player.rotation = 0;
      player.fallen = false;
      player.crashedThisJump = false;
      player.jumpPrepared = false;
      player.animationState = "idle";
    }
    syncBalanceState();
  }

  function initializeBalance() {
    resetBalance();
  }

  initializeBalance();
  window.SkateboardTrick.balance = Object.freeze({
    state: balanceState,
    adjustBalance,
    applyLandingPenalty,
    applyTrick,
    checkBalanceFailure,
    getLevelSettings,
    initializeBalance,
    recoverBalance,
    reduceBalance,
    resetBalance,
    triggerFall,
    updateBalance,
  });
})();
