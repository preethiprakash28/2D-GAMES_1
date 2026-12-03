"use strict";

(function registerTrickSystem() {
  const { gameState, scoring, collision, levels, audio, effects } = window.SkateboardTrick;
  const TRICK_CONFIG = Object.freeze({
    ollie: Object.freeze({ name: "Ollie", duration: 0.18, baseScore: 100 }),
    kickflip: Object.freeze({ name: "Kickflip", duration: 0.2, baseScore: 200 }),
    heelflip: Object.freeze({ name: "Heelflip", duration: 0.2, baseScore: 200 }),
    "shove-it": Object.freeze({ name: "Shove-it", duration: 0.18, baseScore: 150 }),
    "varial-flip": Object.freeze({ name: "Varial Flip", duration: 0.22, baseScore: 260 }),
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
  const comboState = {
    comboCount: 0,
    tricksPerformed: [],
    currentComboScore: 0,
    multiplier: 1,
    active: false,
    successfulLanding: false,
    failed: false,
    outcome: "READY",
    message: "",
    textAnimationElapsed: 0,
    textAnimationActive: false,
    scorePopup: 0,
    scorePopupElapsed: 0,
    scorePopupActive: false,
    scorePopupDuration: 1.2,
    successEffectElapsed: 0,
    successEffectActive: false,
    successEffectDuration: 0.65,
    failureMessageElapsed: 0,
    failureMessageActive: false,
    failureMessageDuration: 1.15,
    textAnimationDuration: 0.72,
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
    const isVarialFlip = trickState.trickType === "varial-flip";

    visualTransform.type = trickState.trickType;
    visualTransform.progress = progress;
    visualTransform.playerLift = trickState.trickType === "ollie"
      ? -Math.sin(progress * Math.PI) * 10
      : 0;
    visualTransform.boardScaleX = trickState.trickType === "shove-it" || isVarialFlip
      ? Math.cos(angle)
      : 1;
    visualTransform.boardScaleY = trickState.trickType === "kickflip" ||
      trickState.trickType === "heelflip" ||
      isVarialFlip
      ? Math.cos(angle)
      : 1;
    visualTransform.boardRotation = trickState.trickType === "shove-it" || isVarialFlip
      ? Math.sin(angle) * 0.12
      : Math.sin(angle) * 0.035;
    visualTransform.boardOffsetY = trickState.trickType === "ollie"
      ? -Math.sin(progress * Math.PI) * 18
      : trickState.trickType === "kickflip" ||
        trickState.trickType === "heelflip" ||
        isVarialFlip
      ? Math.sin(angle) * 4
      : 0;
    visualTransform.boardUnderside = isVarialFlip
      ? visualTransform.boardScaleX < 0 || visualTransform.boardScaleY < 0
      : trickState.trickType === "shove-it"
      ? visualTransform.boardScaleX < 0
      : visualTransform.boardScaleY < 0;
  }

  function startTrick(trickType) {
    const config = TRICK_CONFIG[trickType];
    if (
      !config ||
      trickState.active ||
      gameState.status !== "running" ||
      gameState.player.grounded ||
      gameState.player.fallen
    ) {
      return false;
    }

    const startsCombo = !comboState.active || comboState.comboCount === 0;
    if (comboState.successfulLanding || comboState.failed) {
      resetCombo();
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
    comboState.active = true;
    comboState.successfulLanding = false;
    comboState.failed = false;
    comboState.outcome = "IN AIR";
    comboState.message = "";
    gameState.currentTrick = config.name;
    updateVisualTransform();
    effects.trickStarted(
      trickType,
      gameState.player.positionX,
      gameState.player.positionY,
    );
    window.SkateboardTrick.balance.applyTrick(trickType, comboState.comboCount);
    if (gameState.player.fallen) {
      return false;
    }
    audio.playEffect(trickType);
    if (startsCombo) {
      audio.playEffect("combo-start");
    }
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

    const config = TRICK_CONFIG[trickState.trickType];
    const previousMultiplier = comboState.multiplier;
    const multiplier = Math.min(comboState.comboCount + 1, 4);
    scoring.addTrickScore(config.baseScore, config.baseScore * multiplier);
    comboState.comboCount += 1;
    comboState.multiplier = Math.min(comboState.comboCount, 4);
    comboState.tricksPerformed.push(config.name);
    comboState.currentComboScore += config.baseScore * comboState.multiplier;
    comboState.active = true;
    comboState.outcome = "IN AIR";
    comboState.textAnimationElapsed = 0;
    comboState.textAnimationActive = true;
    effects.trickCompleted(
      config.name,
      config.baseScore * comboState.multiplier,
      comboState.comboCount + 1,
      Math.min(comboState.comboCount + 1, 4),
      gameState.player.positionX,
      gameState.player.positionY,
    );
    levels.recordCompletedTrick(config.name);
    if (comboState.multiplier > previousMultiplier) {
      audio.playEffect("combo-multiplier");
    }
  }

  function failCombo(message = "COMBO FAILED - NO SCORE") {
    if (!comboState.active) {
      return false;
    }

    audio.playEffect("combo-failed");
    effects.comboFailed(gameState.player.positionX, gameState.player.positionY);
    scoring.discardPendingScore();
    if (trickState.active) {
      trickState.active = false;
      trickState.completed = false;
      trickState.success = false;
      trickState.failed = true;
      trickState.status = "FAILED";
      trickState.progress = trickState.duration > 0
        ? Math.min(trickState.elapsedTime / trickState.duration, 1)
        : 0;
    }

    comboState.comboCount = 0;
    comboState.tricksPerformed.length = 0;
    comboState.currentComboScore = 0;
    comboState.multiplier = 1;
    comboState.active = false;
    comboState.successfulLanding = false;
    comboState.failed = true;
    comboState.outcome = "FAILED";
    comboState.message = message;
    comboState.textAnimationActive = false;
    comboState.scorePopupActive = false;
    comboState.successEffectActive = false;
    comboState.failureMessageElapsed = 0;
    comboState.failureMessageActive = true;
    return true;
  }

  function failTrick() {
    if (!trickState.active) {
      return;
    }
    failCombo();
  }

  function resetCombo() {
    comboState.comboCount = 0;
    comboState.tricksPerformed.length = 0;
    comboState.currentComboScore = 0;
    comboState.multiplier = 1;
    comboState.active = false;
    comboState.successfulLanding = false;
    comboState.failed = false;
    comboState.outcome = "READY";
    comboState.message = "";
    comboState.textAnimationElapsed = 0;
    comboState.textAnimationActive = false;
    comboState.scorePopup = 0;
    comboState.scorePopupElapsed = 0;
    comboState.scorePopupActive = false;
    comboState.successEffectElapsed = 0;
    comboState.successEffectActive = false;
    comboState.failureMessageElapsed = 0;
    comboState.failureMessageActive = false;
  }

  function beginJump() {
    resetTrick();
    scoring.beginJumpScoring();
  }

  function handleLanding(surface, balanceAtLanding) {
    const player = gameState.player;
    const balance = window.SkateboardTrick.balance;
    const level = levels.getLevelDefinition(gameState.currentLevel);
    const conditions = level.completionConditions || {};
    const completedTrickCount = comboState.comboCount;
    const completedTricks = [...comboState.tricksPerformed];
    const unfinishedTrick = trickState.active;
    const safeLanding = collision.isSafeLandingSurface(
      surface,
      levels.getCollisionData(),
    );
    const crashed = player.fallen ||
      balance.state.falling ||
      player.crashedThisJump;
    const comboAttempted = comboState.active &&
      (completedTrickCount > 0 || unfinishedTrick);

    if (unfinishedTrick) {
      failTrick();
    }

    const landingBalance = balanceAtLanding ?? balance.state.value;
    const comboSuccessful = comboAttempted &&
      !unfinishedTrick &&
      safeLanding &&
      !crashed &&
      (
        !conditions.requireStableComboLanding ||
        landingBalance >= conditions.minimumLandingBalance
      ) &&
      (
        !conditions.requireSafeLandingZone ||
        levels.isSafeLandingZone(
          level.id,
          surface.id,
          player.positionX,
        )
      );
    const comboScore = comboSuccessful ? comboState.currentComboScore : 0;

    if (comboSuccessful) {
      comboState.active = false;
      comboState.successfulLanding = true;
      comboState.failed = false;
      comboState.outcome = "SUCCESS";
      comboState.message = `LANDED +${comboScore}`;
      comboState.scorePopupActive = false;
      comboState.successEffectElapsed = 0;
      comboState.successEffectActive = true;
    } else if (comboAttempted && comboState.active) {
      failCombo();
    }

    const landingRecorded = levels.recordLandingResult({
      surface,
      positionX: player.positionX,
      trickLanded: comboAttempted,
      safeLanding,
      balance: landingBalance,
      unfinishedTrick,
      crashed,
      trickCount: completedTrickCount,
      tricksPerformed: completedTricks,
    });
    if (
      comboSuccessful &&
      landingRecorded &&
      balance.getLevelSettings().controlledLandingRecovery > 0
    ) {
      balance.recoverBalance(
        balance.getLevelSettings().controlledLandingRecovery,
      );
    }

    const result = scoring.awardLanding({
      comboScore,
      comboSuccessful,
      safeLanding,
      balance: landingBalance,
      unfinishedTrick,
      crashed,
    });
    effects.landed({
      x: player.positionX,
      y: player.positionY,
      perfect: result.perfect,
      failed: crashed || !safeLanding || (comboAttempted && !comboSuccessful),
    });
    if (result.perfect) {
      player.perfectLandingTime = 0.55;
      player.animationState = "perfect-landing";
    }
    if (comboSuccessful && landingRecorded) {
      effects.comboLanded(
        player.positionX,
        player.positionY,
      );
    }
    if (comboSuccessful && landingRecorded) {
      audio.playEffect("combo-landed");
    }
    if (result.perfect) {
      audio.playEffect("perfect-landing");
    }
    return result.awardedPoints > 0;
  }

  function updateComboFeedback(deltaTime) {
    if (comboState.textAnimationActive) {
      comboState.textAnimationElapsed += deltaTime;
      if (comboState.textAnimationElapsed >= comboState.textAnimationDuration) {
        comboState.textAnimationActive = false;
      }
    }
    if (comboState.scorePopupActive) {
      comboState.scorePopupElapsed += deltaTime;
      if (comboState.scorePopupElapsed >= comboState.scorePopupDuration) {
        comboState.scorePopupActive = false;
      }
    }
    if (comboState.successEffectActive) {
      comboState.successEffectElapsed += deltaTime;
      if (comboState.successEffectElapsed >= comboState.successEffectDuration) {
        comboState.successEffectActive = false;
      }
    }
    if (comboState.failureMessageActive) {
      comboState.failureMessageElapsed += deltaTime;
      if (comboState.failureMessageElapsed >= comboState.failureMessageDuration) {
        comboState.failureMessageActive = false;
      }
    }
  }

  function updateTrick(deltaTime) {
    if (gameState.status !== "running") {
      return;
    }

    updateComboFeedback(deltaTime);
    if (!trickState.active) {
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
    playerRenderer.drawPlayer(
      context,
      player,
      trickState.active ? visualTransform : null,
      comboState,
    );
    return trickState.active;
  }

  function getVisualTransform() {
    return Object.freeze({ ...visualTransform });
  }

  function resetTrick() {
    scoring.discardPendingScore();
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
    resetCombo();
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
    comboState,
    completeTrick,
    beginJump,
    drawTrick,
    failCombo,
    failTrick,
    handleLanding,
    getVisualTransform,
    resetTrick,
    startTrick,
    updateTrick,
  });
})();
