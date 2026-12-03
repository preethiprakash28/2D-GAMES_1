"use strict";

(function registerScoringSystem() {
  const { gameState, levels } = window.SkateboardTrick;
  const NORMAL_LANDING_BONUS = 100;
  const PERFECT_LANDING_BONUS = 250;
  const STABLE_BALANCE_MINIMUM = 70;
  const scoreState = {
    activeLevelId: null,
    currentScore: 0,
    totalScore: 0,
    trickScore: 0,
    lastTrickPoints: 0,
    comboBonus: 0,
    landingBonus: 0,
    bestLevelScore: 0,
    levelScoreTarget: 0,
    bestScores: Object.create(null),
    pendingTrickScore: 0,
    pendingLastTrickPoints: 0,
    pendingComboBonus: 0,
    pendingLandingBonus: 0,
    landingApproved: false,
    landingScored: false,
    popupPoints: 0,
    popupElapsed: 0,
    popupDuration: 1.2,
    popupActive: false,
  };

  function clearPendingScore() {
    scoreState.pendingTrickScore = 0;
    scoreState.pendingLastTrickPoints = 0;
    scoreState.pendingComboBonus = 0;
    scoreState.pendingLandingBonus = 0;
  }

  function updateBestLevelScore() {
    const levelKey = String(scoreState.activeLevelId);
    const previousBest = scoreState.bestScores[levelKey] || 0;
    if (scoreState.currentScore > previousBest) {
      scoreState.bestScores[levelKey] = scoreState.currentScore;
    }
    scoreState.bestLevelScore = scoreState.bestScores[levelKey] || 0;
  }

  function syncActiveLevel() {
    const level = levels.getLevelDefinition(gameState.currentLevel);
    if (scoreState.activeLevelId === level.id) {
      return;
    }

    if (scoreState.activeLevelId !== null) {
      updateBestLevelScore();
    }
    clearPendingScore();
    scoreState.activeLevelId = level.id;
    scoreState.currentScore = 0;
    scoreState.trickScore = 0;
    scoreState.lastTrickPoints = 0;
    scoreState.comboBonus = 0;
    scoreState.landingBonus = 0;
    scoreState.landingApproved = false;
    scoreState.landingScored = false;
    scoreState.popupPoints = 0;
    scoreState.popupElapsed = 0;
    scoreState.popupActive = false;
    scoreState.levelScoreTarget = level.scoreTarget;
    scoreState.bestLevelScore = scoreState.bestScores[String(level.id)] || 0;
  }

  function validatePoints(points, label) {
    if (!Number.isSafeInteger(points) || points < 0) {
      throw new RangeError(`${label} must be a non-negative safe integer.`);
    }
  }

  function initializeScoring() {
    scoreState.activeLevelId = null;
    scoreState.currentScore = 0;
    scoreState.totalScore = 0;
    scoreState.trickScore = 0;
    scoreState.lastTrickPoints = 0;
    scoreState.comboBonus = 0;
    scoreState.landingBonus = 0;
    scoreState.bestLevelScore = 0;
    scoreState.levelScoreTarget = 0;
    scoreState.bestScores = Object.create(null);
    scoreState.landingApproved = false;
    scoreState.landingScored = false;
    scoreState.popupPoints = 0;
    scoreState.popupElapsed = 0;
    scoreState.popupActive = false;
    clearPendingScore();
    gameState.score = 0;
    syncActiveLevel();
  }

  function beginJumpScoring() {
    clearPendingScore();
    scoreState.landingApproved = false;
    scoreState.landingScored = false;
  }

  function addTrickScore(points, awardedPoints = points) {
    validatePoints(points, "Trick score");
    validatePoints(awardedPoints, "Awarded trick score");
    syncActiveLevel();
    if (scoreState.landingScored) {
      throw new Error("Cannot add trick points after this jump has been scored.");
    }

    scoreState.pendingTrickScore += points;
    scoreState.pendingLastTrickPoints = awardedPoints;
    return scoreState.pendingTrickScore;
  }

  function addComboBonus(points) {
    validatePoints(points, "Combo bonus");
    syncActiveLevel();
    if (scoreState.landingScored) {
      throw new Error("Cannot add a combo bonus after this jump has been scored.");
    }

    scoreState.pendingComboBonus += points;
    return scoreState.pendingComboBonus;
  }

  function addLandingBonus(points) {
    validatePoints(points, "Landing bonus");
    syncActiveLevel();
    if (scoreState.landingScored) {
      throw new Error("Cannot add a landing bonus after this jump has been scored.");
    }

    scoreState.pendingLandingBonus += points;
    return scoreState.pendingLandingBonus;
  }

  function calculateFinalScore() {
    syncActiveLevel();
    if (scoreState.landingScored) {
      return 0;
    }
    if (!scoreState.landingApproved) {
      throw new Error("Score can only be finalized after a safe landing.");
    }

    const finalScore = scoreState.pendingTrickScore +
      scoreState.pendingComboBonus +
      scoreState.pendingLandingBonus;
    scoreState.trickScore = scoreState.pendingTrickScore;
    scoreState.comboBonus = scoreState.pendingComboBonus;
    scoreState.landingBonus = scoreState.pendingLandingBonus;
    if (scoreState.pendingTrickScore > 0) {
      scoreState.lastTrickPoints = scoreState.pendingLastTrickPoints;
    }

    if (finalScore > 0) {
      scoreState.currentScore += finalScore;
      scoreState.totalScore += finalScore;
      gameState.score = scoreState.totalScore;
      updateBestLevelScore();
      scoreState.popupPoints = finalScore;
      scoreState.popupElapsed = 0;
      scoreState.popupActive = true;
    }

    clearPendingScore();
    scoreState.landingApproved = false;
    scoreState.landingScored = true;
    return finalScore;
  }

  function awardLanding({
    comboScore = 0,
    comboSuccessful = false,
    safeLanding = false,
    balance = 0,
    unfinishedTrick = false,
    crashed = false,
  } = {}) {
    validatePoints(comboScore, "Combo score");
    if (
      typeof comboSuccessful !== "boolean" ||
      typeof safeLanding !== "boolean" ||
      !Number.isFinite(balance) ||
      typeof unfinishedTrick !== "boolean" ||
      typeof crashed !== "boolean"
    ) {
      throw new TypeError("Landing score details are invalid.");
    }
    syncActiveLevel();

    if (scoreState.landingScored) {
      return { awardedPoints: 0, landingBonus: 0, perfect: false };
    }
    if (!safeLanding || crashed) {
      clearPendingScore();
      scoreState.landingApproved = false;
      scoreState.landingScored = true;
      return { awardedPoints: 0, landingBonus: 0, perfect: false };
    }

    if (comboSuccessful) {
      if (comboScore < scoreState.pendingTrickScore) {
        throw new RangeError("Combo score cannot be lower than its completed trick scores.");
      }
      addComboBonus(comboScore - scoreState.pendingTrickScore);
    } else {
      scoreState.pendingTrickScore = 0;
      scoreState.pendingLastTrickPoints = 0;
      scoreState.pendingComboBonus = 0;
    }

    const perfect = balance >= STABLE_BALANCE_MINIMUM && !unfinishedTrick;
    const landingBonus = perfect
      ? PERFECT_LANDING_BONUS
      : NORMAL_LANDING_BONUS;
    addLandingBonus(landingBonus);
    scoreState.landingApproved = true;
    return {
      awardedPoints: calculateFinalScore(),
      landingBonus,
      perfect,
    };
  }

  function discardPendingScore() {
    clearPendingScore();
  }

  function resetLevelScore(levelId = gameState.currentLevel) {
    const level = levels.getLevelDefinition(levelId);
    syncActiveLevel();
    updateBestLevelScore();

    gameState.currentLevel = level.id;
    scoreState.activeLevelId = level.id;
    scoreState.currentScore = 0;
    scoreState.trickScore = 0;
    scoreState.lastTrickPoints = 0;
    scoreState.comboBonus = 0;
    scoreState.landingBonus = 0;
    scoreState.levelScoreTarget = level.scoreTarget;
    scoreState.bestLevelScore = scoreState.bestScores[String(level.id)] || 0;
    scoreState.landingApproved = false;
    scoreState.landingScored = false;
    scoreState.popupPoints = 0;
    scoreState.popupElapsed = 0;
    scoreState.popupActive = false;
    clearPendingScore();
    return getScoreSummary();
  }

  function startLevel(levelId) {
    return resetLevelScore(levelId);
  }

  function updateScoring(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Scoring delta time must be a non-negative number.");
    }
    if (!scoreState.popupActive) {
      return;
    }

    scoreState.popupElapsed = Math.min(
      scoreState.popupElapsed + deltaTime,
      scoreState.popupDuration,
    );
    if (scoreState.popupElapsed >= scoreState.popupDuration) {
      scoreState.popupActive = false;
    }
  }

  function getScoreSummary() {
    syncActiveLevel();
    const pointsRemaining = Math.max(
      0,
      scoreState.levelScoreTarget - scoreState.currentScore,
    );
    return Object.freeze({
      currentLevel: scoreState.activeLevelId,
      currentScore: scoreState.currentScore,
      totalScore: scoreState.totalScore,
      trickScore: scoreState.trickScore,
      lastTrickPoints: scoreState.lastTrickPoints,
      comboBonus: scoreState.comboBonus,
      landingBonus: scoreState.landingBonus,
      bestLevelScore: scoreState.bestLevelScore,
      levelScoreTarget: scoreState.levelScoreTarget,
      pointsRemaining,
      targetReached: pointsRemaining === 0,
    });
  }

  initializeScoring();
  window.SkateboardTrick.scoring = Object.freeze({
    state: scoreState,
    addComboBonus,
    addLandingBonus,
    addTrickScore,
    awardLanding,
    beginJumpScoring,
    calculateFinalScore,
    discardPendingScore,
    getScoreSummary,
    initializeScoring,
    resetLevelScore,
    startLevel,
    updateScoring,
  });
})();
