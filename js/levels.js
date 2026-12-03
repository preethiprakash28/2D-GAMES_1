"use strict";

(function registerLevels() {
  const { gameState } = window.SkateboardTrick;
  const definitions = window.SkateboardTrickLevelData;
  const LEVEL_COUNT = 5;
  const PROGRESS_STORAGE_KEY = "skateboard-trick-progress-v1";
  const ENVIRONMENT_COLORS = Object.freeze([
    "skyTop",
    "horizon",
    "groundTop",
    "groundBottom",
    "ramp",
    "platform",
    "obstacle",
  ]);
  let storageAvailable = true;

  function isSurface(surface) {
    return (
      Boolean(surface) &&
      typeof surface.id === "string" &&
      surface.id.length > 0 &&
      Number.isFinite(surface.x) &&
      Number.isFinite(surface.y) &&
      Number.isFinite(surface.width) &&
      surface.width > 0
    );
  }

  function isRamp(ramp) {
    return Boolean(ramp) &&
      [ramp.start, ramp.control1, ramp.control2, ramp.end].every(
        (point) => point &&
          Number.isFinite(point.x) &&
          Number.isFinite(point.y),
      );
  }

  function isObstacle(obstacle) {
    return (
      Boolean(obstacle) &&
      typeof obstacle.id === "string" &&
      obstacle.id.length > 0 &&
      Number.isFinite(obstacle.x) &&
      Number.isFinite(obstacle.y) &&
      Number.isFinite(obstacle.width) &&
      obstacle.width > 0 &&
      Number.isFinite(obstacle.height) &&
      obstacle.height > 0 &&
      typeof obstacle.dangerous === "boolean"
    );
  }

  function isEnvironment(environment) {
    return Boolean(environment) &&
      ENVIRONMENT_COLORS.every((key) =>
        typeof environment[key] === "string" &&
        /^#[0-9a-f]{6}$/i.test(environment[key])
      );
  }

  if (!Array.isArray(definitions) || definitions.length !== LEVEL_COUNT) {
    throw new Error(`Exactly ${LEVEL_COUNT} collision level definitions are required.`);
  }

  for (let index = 0; index < definitions.length; index += 1) {
    const level = definitions[index];
    if (
      level.id !== index + 1 ||
      typeof level.name !== "string" ||
      level.name.length === 0 ||
      typeof level.difficulty !== "string" ||
      level.difficulty.length === 0 ||
      !Number.isSafeInteger(level.scoreTarget) ||
      level.scoreTarget <= 0 ||
      !isEnvironment(level.environment) ||
      !level.collision ||
      !isSurface(level.collision.ground) ||
      !Array.isArray(level.collision.platforms) ||
      !Array.isArray(level.collision.ramps) ||
      !Array.isArray(level.collision.obstacles) ||
      !level.collision.platforms.every(isSurface) ||
      !level.collision.ramps.every(isRamp) ||
      !level.collision.obstacles.every(isObstacle)
    ) {
      throw new Error(`Collision data for level ${index + 1} is incomplete.`);
    }

    if (
      level.id === 1 &&
      (
        !level.startingPosition ||
        !Number.isFinite(level.startingPosition.x) ||
        !Number.isFinite(level.startingPosition.y) ||
        !Array.isArray(level.objectives) ||
        level.objectives.length !== 5 ||
        !level.objectives.every((objective) =>
          objective &&
          typeof objective.id === "string" &&
          typeof objective.description === "string"
        ) ||
        !level.completionConditions ||
        typeof level.completionConditions.requireGrounded !== "boolean" ||
        typeof level.completionConditions.requireNoActiveTrick !== "boolean" ||
        typeof level.completionConditions.requireNoActiveCombo !== "boolean" ||
        !Number.isInteger(level.completionConditions.maximumFailedAttempts) ||
        level.completionConditions.maximumFailedAttempts < 1 ||
        !Number.isFinite(level.completionConditions.minimumLandingBalance) ||
        level.completionConditions.minimumLandingBalance < 0 ||
        !Array.isArray(level.safeLandingZones) ||
        !level.safeLandingZones.every((zone) =>
          zone &&
          typeof zone.id === "string" &&
          typeof zone.surfaceId === "string" &&
          Number.isFinite(zone.x) &&
          Number.isFinite(zone.width) &&
          zone.width > 0
        ) ||
        level.safeLandingZones.some((zone) =>
          zone.surfaceId !== level.collision.ground.id &&
          !level.collision.platforms.some((platform) => platform.id === zone.surfaceId) &&
          !level.collision.ramps.some((ramp) => ramp.id === zone.surfaceId)
        )
      )
    ) {
      throw new Error("Level 1 objectives, start position, or safe landing zones are incomplete.");
    }
  }

  function createDefaultProgress() {
    return {
      version: 1,
      unlockedLevel: 1,
      completedLevels: [],
      selectedLevel: 1,
      bestScores: Object.fromEntries(
        definitions.map((level) => [String(level.id), 0]),
      ),
    };
  }

  function isValidProgress(saved) {
    if (
      !saved ||
      typeof saved !== "object" ||
      saved.version !== 1 ||
      !Number.isInteger(saved.unlockedLevel) ||
      saved.unlockedLevel < 1 ||
      saved.unlockedLevel > LEVEL_COUNT ||
      !Number.isInteger(saved.selectedLevel) ||
      saved.selectedLevel < 1 ||
      saved.selectedLevel > saved.unlockedLevel ||
      !Array.isArray(saved.completedLevels) ||
      !saved.bestScores ||
      typeof saved.bestScores !== "object" ||
      Array.isArray(saved.bestScores)
    ) {
      return false;
    }

    const completed = new Set(saved.completedLevels);
    if (
      completed.size !== saved.completedLevels.length ||
      [...completed].some((levelId) =>
        !Number.isInteger(levelId) || levelId < 1 || levelId > LEVEL_COUNT
      )
    ) {
      return false;
    }
    for (let levelId = 2; levelId <= LEVEL_COUNT; levelId += 1) {
      if (completed.has(levelId) && !completed.has(levelId - 1)) {
        return false;
      }
    }
    const maximumCompleted = completed.size
      ? Math.max(...completed)
      : 0;
    const expectedUnlockedLevel = Math.min(LEVEL_COUNT, maximumCompleted + 1);
    if (saved.unlockedLevel !== expectedUnlockedLevel) {
      return false;
    }

    const scoreKeys = Object.keys(saved.bestScores);
    if (scoreKeys.length !== LEVEL_COUNT) {
      return false;
    }
    return definitions.every((level) => {
      const score = saved.bestScores[String(level.id)];
      return Number.isSafeInteger(score) && score >= 0;
    });
  }

  function persistProgress() {
    if (!storageAvailable) {
      return false;
    }
    try {
      window.localStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify(progressState),
      );
      return true;
    } catch (error) {
      storageAvailable = false;
      console.warn("Could not save game progress; changes will last for this session.", error);
      return false;
    }
  }

  function loadProgress() {
    let serialized;
    try {
      serialized = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    } catch (error) {
      storageAvailable = false;
      console.warn("Could not read saved game progress; using default progress.", error);
      return createDefaultProgress();
    }

    if (serialized === null) {
      return createDefaultProgress();
    }

    let saved;
    try {
      saved = JSON.parse(serialized);
    } catch (error) {
      console.warn("Saved game progress is invalid; initializing default progress.", error);
      return createDefaultProgress();
    }

    if (!isValidProgress(saved)) {
      console.warn("Saved game progress has an invalid shape; initializing default progress.");
      return createDefaultProgress();
    }

    return {
      version: 1,
      unlockedLevel: saved.unlockedLevel,
      completedLevels: [...saved.completedLevels].sort((a, b) => a - b),
      selectedLevel: saved.selectedLevel,
      bestScores: Object.fromEntries(
        definitions.map((level) => [
          String(level.id),
          saved.bestScores[String(level.id)],
        ]),
      ),
    };
  }

  const progressState = loadProgress();
  persistProgress();
  const levelOneDefinition = definitions[0];
  const levelOneAttempt = {
    active: false,
    status: "INACTIVE",
    failedAttempts: 0,
    lastFailure: "",
    objectives: Object.fromEntries(
      levelOneDefinition.objectives.map((objective) => [objective.id, false]),
    ),
  };

  function resetLevelOneAttempt() {
    levelOneAttempt.failedAttempts = 0;
    levelOneAttempt.lastFailure = "";
    levelOneAttempt.objectives = Object.fromEntries(
      levelOneDefinition.objectives.map((objective) => [objective.id, false]),
    );
    levelOneAttempt.active = true;
    levelOneAttempt.status = "IN_PROGRESS";
  }

  function getLevelAttempt() {
    return Object.freeze({
      active: levelOneAttempt.active,
      status: levelOneAttempt.status,
      failedAttempts: levelOneAttempt.failedAttempts,
      remainingAttempts: Math.max(
        0,
        levelOneDefinition.completionConditions.maximumFailedAttempts -
          levelOneAttempt.failedAttempts,
      ),
      lastFailure: levelOneAttempt.lastFailure,
      objectives: Object.freeze(
        levelOneDefinition.objectives.map((objective) =>
          Object.freeze({
            id: objective.id,
            description: objective.description,
            completed: levelOneAttempt.objectives[objective.id],
          })
        ),
      ),
    });
  }

  function getLevelDefinition(levelId) {
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > LEVEL_COUNT) {
      throw new RangeError(`Level must be between 1 and ${LEVEL_COUNT}.`);
    }

    return definitions[levelId - 1];
  }

  function getCollisionData(levelId = gameState.currentLevel) {
    return getLevelDefinition(levelId).collision;
  }

  function getProgress() {
    return Object.freeze({
      unlockedLevel: progressState.unlockedLevel,
      completedLevels: Object.freeze([...progressState.completedLevels]),
      selectedLevel: progressState.selectedLevel,
      bestScores: Object.freeze({ ...progressState.bestScores }),
    });
  }

  function getBestScore(levelId) {
    getLevelDefinition(levelId);
    return progressState.bestScores[String(levelId)];
  }

  function isLevelUnlocked(levelId) {
    getLevelDefinition(levelId);
    return levelId <= progressState.unlockedLevel;
  }

  function isLevelCompleted(levelId) {
    getLevelDefinition(levelId);
    return progressState.completedLevels.includes(levelId);
  }

  function setSelectedLevel(levelId) {
    getLevelDefinition(levelId);
    if (!isLevelUnlocked(levelId)) {
      return false;
    }
    if (progressState.selectedLevel !== levelId) {
      progressState.selectedLevel = levelId;
      persistProgress();
    }
    return true;
  }

  function recordBestScore(levelId, score) {
    getLevelDefinition(levelId);
    if (!Number.isSafeInteger(score) || score < 0) {
      throw new RangeError("Best score must be a non-negative safe integer.");
    }
    const key = String(levelId);
    if (score <= progressState.bestScores[key]) {
      return progressState.bestScores[key];
    }
    progressState.bestScores[key] = score;
    persistProgress();
    return score;
  }

  function startLevelAttempt(levelId) {
    getLevelDefinition(levelId);
    if (levelId !== 1) {
      levelOneAttempt.active = false;
      levelOneAttempt.status = "INACTIVE";
      return false;
    }
    resetLevelOneAttempt();
    return true;
  }

  function recordCompletedTrick(trickName) {
    if (!levelOneAttempt.active || typeof trickName !== "string") {
      return false;
    }
    const ollieObjective = levelOneDefinition.objectives.find(
      (objective) => objective.id === "ollie",
    );
    if (trickName !== ollieObjective.trickName) {
      return false;
    }
    levelOneAttempt.objectives.ollie = true;
    return true;
  }

  function recordAttemptFailure(reason) {
    if (
      !levelOneAttempt.active ||
      levelOneAttempt.status !== "IN_PROGRESS"
    ) {
      return false;
    }
    if (typeof reason !== "string" || reason.trim() === "") {
      throw new TypeError("Level attempt failure needs a message.");
    }
    levelOneAttempt.failedAttempts += 1;
    levelOneAttempt.lastFailure = reason;
    return true;
  }

  function recordLandingResult({
    surface,
    positionX,
    trickLanded,
    safeLanding,
    balance,
    unfinishedTrick,
    crashed,
  }) {
    if (!levelOneAttempt.active || levelOneAttempt.status !== "IN_PROGRESS") {
      return false;
    }
    if (
      !surface ||
      typeof surface.id !== "string" ||
      !Number.isFinite(positionX) ||
      typeof trickLanded !== "boolean" ||
      typeof safeLanding !== "boolean" ||
      !Number.isFinite(balance) ||
      typeof unfinishedTrick !== "boolean" ||
      typeof crashed !== "boolean"
    ) {
      throw new TypeError("Level 1 landing result is invalid.");
    }

    const safeZone = levelOneDefinition.safeLandingZones.find((zone) =>
      zone.surfaceId === surface.id &&
      positionX >= zone.x &&
      positionX <= zone.x + zone.width
    );
    const minimumBalance =
      levelOneDefinition.completionConditions.minimumLandingBalance;
    const successfulLanding = trickLanded &&
      safeLanding &&
      Boolean(safeZone) &&
      balance >= minimumBalance &&
      !unfinishedTrick &&
      !crashed;

    if (successfulLanding) {
      levelOneAttempt.objectives["land-trick"] = true;
      levelOneAttempt.objectives.balance = true;
      return true;
    }

    if (trickLanded || unfinishedTrick || crashed) {
      recordAttemptFailure(
        crashed
          ? "Crash during landing"
          : unfinishedTrick
            ? "Trick was unfinished at landing"
            : safeLanding
              ? "Landing balance was too low"
              : "Landing surface was unsafe",
      );
    }
    return false;
  }

  function updateLevelAttempt({ player, score, trickState, comboState }) {
    if (!levelOneAttempt.active) {
      return "INACTIVE";
    }
    if (
      !player ||
      !Number.isFinite(player.positionX) ||
      typeof player.grounded !== "boolean" ||
      typeof player.fallen !== "boolean" ||
      !score ||
      !Number.isSafeInteger(score.currentScore) ||
      !trickState ||
      typeof trickState.active !== "boolean" ||
      !comboState ||
      typeof comboState.active !== "boolean"
    ) {
      throw new TypeError("Level 1 attempt state is invalid.");
    }

    const forwardObjective = levelOneDefinition.objectives.find(
      (objective) => objective.id === "forward",
    );
    const scoreObjective = levelOneDefinition.objectives.find(
      (objective) => objective.id === "score",
    );
    if (player.positionX >= forwardObjective.targetX) {
      levelOneAttempt.objectives.forward = true;
    }
    if (score.currentScore >= scoreObjective.scoreTarget) {
      levelOneAttempt.objectives.score = true;
    }

    if (
      levelOneAttempt.failedAttempts >=
        levelOneDefinition.completionConditions.maximumFailedAttempts &&
      player.grounded &&
      !player.fallen
    ) {
      levelOneAttempt.status = "FAILED";
      return levelOneAttempt.status;
    }

    return "IN_PROGRESS";
  }

  function isLevelOneReadyToComplete(currentScore) {
    const player = gameState.player;
    const tricks = window.SkateboardTrick.tricks;
    const conditions = levelOneDefinition.completionConditions;
    return levelOneAttempt.active &&
      levelOneAttempt.status === "IN_PROGRESS" &&
      levelOneDefinition.objectives.every(
        (objective) => levelOneAttempt.objectives[objective.id],
      ) &&
      currentScore >= levelOneDefinition.scoreTarget &&
      (!conditions.requireGrounded || player.grounded) &&
      !player.fallen &&
      !player.crashedThisJump &&
      (!conditions.requireNoActiveTrick || !tricks.state.active) &&
      (!conditions.requireNoActiveCombo || !tricks.comboState.active);
  }

  function completeLevel(levelId, currentScore) {
    const level = getLevelDefinition(levelId);
    if (!Number.isSafeInteger(currentScore) || currentScore < level.scoreTarget) {
      return false;
    }
    if (!isLevelUnlocked(levelId)) {
      return false;
    }
    if (levelId === 1 && !isLevelOneReadyToComplete(currentScore)) {
      return false;
    }

    let changed = false;
    if (!progressState.completedLevels.includes(levelId)) {
      progressState.completedLevels.push(levelId);
      progressState.completedLevels.sort((first, second) => first - second);
      changed = true;
    }
    const unlockedLevel = Math.max(
      progressState.unlockedLevel,
      Math.min(LEVEL_COUNT, levelId + 1),
    );
    if (unlockedLevel !== progressState.unlockedLevel) {
      progressState.unlockedLevel = unlockedLevel;
      changed = true;
    }
    if (levelId === 1) {
      levelOneAttempt.active = false;
      levelOneAttempt.status = "COMPLETED";
    }
    if (changed) {
      persistProgress();
    }
    return true;
  }

  window.SkateboardTrick.levels = Object.freeze({
    count: LEVEL_COUNT,
    definitions,
    completeLevel,
    getCollisionData,
    getLevelAttempt,
    getLevelDefinition,
    getBestScore,
    getProgress,
    isLevelCompleted,
    isLevelUnlocked,
    recordBestScore,
    recordAttemptFailure,
    recordCompletedTrick,
    recordLandingResult,
    setSelectedLevel,
    startLevelAttempt,
    updateLevelAttempt,
  });
})();
