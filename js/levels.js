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
  const BALANCE_SETTING_KEYS = Object.freeze([
    "trickCostMultiplier",
    "activeTrickDrainMultiplier",
    "comboDrainMultiplier",
    "landingPenaltyMultiplier",
    "controlledLandingRecovery",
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
      !level.collision.obstacles.every(isObstacle) ||
      (
        level.balanceSettings !== undefined &&
        (
          !level.balanceSettings ||
          BALANCE_SETTING_KEYS.some((key) =>
            !Number.isFinite(level.balanceSettings[key]) ||
            level.balanceSettings[key] < 0
          )
        )
      ) ||
      (
        level.physicsSettings !== undefined &&
        (
          !level.physicsSettings ||
          !Number.isFinite(level.physicsSettings.jumpStrengthMultiplier) ||
          level.physicsSettings.jumpStrengthMultiplier <= 0
        )
      )
    ) {
      throw new Error(`Collision data for level ${index + 1} is incomplete.`);
    }

    if (
      level.objectives !== undefined &&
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
        (
          level.completionConditions.requireSafeLandingZone !== undefined &&
          typeof level.completionConditions.requireSafeLandingZone !== "boolean"
        ) ||
        (
          level.completionConditions.requireStableComboLanding !== undefined &&
          typeof level.completionConditions.requireStableComboLanding !== "boolean"
        ) ||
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
      throw new Error(`Level ${level.id} objectives, start position, or safe landing zones are incomplete.`);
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
    if (
      saved.gameCompleted !== undefined &&
      saved.gameCompleted !== (completed.size === LEVEL_COUNT)
    ) {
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
        JSON.stringify({
          ...progressState,
          gameCompleted: isGameCompleted(),
        }),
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
  const attemptStates = new Map(
    definitions.filter((level) => Array.isArray(level.objectives)).map((level) => [
      level.id,
      {
        active: false,
        status: "INACTIVE",
        failedAttempts: 0,
        lastFailure: "",
        hasSuccessfulLanding: false,
        completedTrickTypes: new Set(),
        objectives: Object.fromEntries(
          level.objectives.map((objective) => [objective.id, false]),
        ),
      },
    ]),
  );

  function getLevelAttempt(levelId = gameState.currentLevel) {
    const level = getLevelDefinition(levelId);
    const state = attemptStates.get(levelId);
    if (!state) {
      return Object.freeze({
        active: false,
        status: "INACTIVE",
        failedAttempts: 0,
        remainingAttempts: 0,
        lastFailure: "",
        hasSuccessfulLanding: false,
        objectives: Object.freeze([]),
      });
    }

    return Object.freeze({
      active: state.active,
      status: state.status,
      failedAttempts: state.failedAttempts,
      hasSuccessfulLanding: state.hasSuccessfulLanding,
      remainingAttempts: Math.max(
        0,
        level.completionConditions.maximumFailedAttempts -
          state.failedAttempts,
      ),
      lastFailure: state.lastFailure,
      objectives: Object.freeze(
        level.objectives.map((objective) =>
          Object.freeze({
            id: objective.id,
            description: objective.description,
            completed: state.objectives[objective.id],
          })
        ),
      ),
    });
  }

  function resetLevelAttempt(level, state) {
    state.failedAttempts = 0;
    state.lastFailure = "";
    state.hasSuccessfulLanding = false;
    state.completedTrickTypes.clear();
    state.objectives = Object.fromEntries(
      level.objectives.map((objective) => [objective.id, false]),
    );
    state.active = true;
    state.status = "IN_PROGRESS";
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

  function isSafeLandingZone(levelId, surfaceId, positionX) {
    const level = getLevelDefinition(levelId);
    if (typeof surfaceId !== "string" || !Number.isFinite(positionX)) {
      return false;
    }
    return Array.isArray(level.safeLandingZones) &&
      level.safeLandingZones.some((zone) =>
        zone.surfaceId === surfaceId &&
        positionX >= zone.x &&
        positionX <= zone.x + zone.width
      );
  }

  function getProgress() {
    return Object.freeze({
      unlockedLevel: progressState.unlockedLevel,
      completedLevels: Object.freeze([...progressState.completedLevels]),
      selectedLevel: progressState.selectedLevel,
      currentLevel: gameState.currentLevel,
      gameCompleted: isGameCompleted(),
      bestScores: Object.freeze({ ...progressState.bestScores }),
    });
  }

  function isGameCompleted() {
    return definitions.every((level) =>
      progressState.completedLevels.includes(level.id)
    );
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
    const level = getLevelDefinition(levelId);
    for (const state of attemptStates.values()) {
      state.active = false;
    }
    const state = attemptStates.get(levelId);
    if (!state) {
      return false;
    }
    resetLevelAttempt(level, state);
    return true;
  }

  function recordCompletedTrick(trickName) {
    const level = getLevelDefinition(gameState.currentLevel);
    const state = attemptStates.get(level.id);
    if (
      !state ||
      !state.active ||
      state.status !== "IN_PROGRESS" ||
      typeof trickName !== "string"
    ) {
      return false;
    }

    let updated = false;
    for (const objective of level.objectives) {
      if (objective.trickName === trickName) {
        state.objectives[objective.id] = true;
        updated = true;
      }
    }
    return updated;
  }

  function recordAttemptFailure(reason, levelId = gameState.currentLevel) {
    const state = attemptStates.get(levelId);
    if (
      !state ||
      !state.active ||
      state.status !== "IN_PROGRESS"
    ) {
      return false;
    }
    if (typeof reason !== "string" || reason.trim() === "") {
      throw new TypeError("Level attempt failure needs a message.");
    }
    state.failedAttempts += 1;
    state.lastFailure = reason;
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
    trickCount,
    tricksPerformed,
  }) {
    const level = getLevelDefinition(gameState.currentLevel);
    const state = attemptStates.get(level.id);
    if (!state || !state.active || state.status !== "IN_PROGRESS") {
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
      typeof crashed !== "boolean" ||
      !Number.isInteger(trickCount) ||
      trickCount < 0 ||
      !Array.isArray(tricksPerformed) ||
      tricksPerformed.some((name) => typeof name !== "string")
    ) {
      throw new TypeError(`Level ${level.id} landing result is invalid.`);
    }

    const safeZone = isSafeLandingZone(level.id, surface.id, positionX);
    const minimumBalance = level.completionConditions.minimumLandingBalance;
    const successfulLanding = trickLanded &&
      safeLanding &&
      Boolean(safeZone) &&
      balance >= minimumBalance &&
      !unfinishedTrick &&
      !crashed;

    if (successfulLanding) {
      state.hasSuccessfulLanding = true;
      for (const trickName of tricksPerformed) {
        state.completedTrickTypes.add(trickName);
      }
      for (const objective of level.objectives) {
        if (
          objective.minimumDistinctTricks &&
          state.completedTrickTypes.size >= objective.minimumDistinctTricks
        ) {
          state.objectives[objective.id] = true;
        }
        if (
          objective.minimumLandedTricks &&
          trickLanded &&
          trickCount >= objective.minimumLandedTricks
        ) {
          state.objectives[objective.id] = true;
        }
        if (
          objective.minimumComboTricks &&
          trickLanded &&
          trickCount >= objective.minimumComboTricks
        ) {
          state.objectives[objective.id] = true;
        }
        if (
          objective.requiresComboLanding &&
          trickLanded &&
          trickCount >= (objective.minimumComboTricks || 1)
        ) {
          state.objectives[objective.id] = true;
        }
        if (objective.requiresSafeLanding && safeZone) {
          state.objectives[objective.id] = true;
        }
        if (
          objective.minimumBalance &&
          balance >= objective.minimumBalance
        ) {
          state.objectives[objective.id] = true;
        }
      }
      return true;
    }

    if (trickLanded || unfinishedTrick || crashed) {
      recordAttemptFailure(
        crashed
          ? "Crash during landing"
          : unfinishedTrick
            ? "Trick was unfinished at landing"
            : !safeLanding
              ? "Landing surface was unsafe"
              : !safeZone
                ? "Landing missed a designated safe zone"
                : "Landing balance was too low",
        level.id,
      );
    }
    return false;
  }

  function updateLevelAttempt({ player, score, trickState, comboState }) {
    const level = getLevelDefinition(gameState.currentLevel);
    const state = attemptStates.get(level.id);
    if (!state || !state.active) {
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
      throw new TypeError(`Level ${level.id} attempt state is invalid.`);
    }

    for (const objective of level.objectives) {
      if (
        Number.isFinite(objective.targetX) &&
        player.positionX >= objective.targetX
      ) {
        state.objectives[objective.id] = true;
      }
      if (
        Number.isSafeInteger(objective.scoreTarget) &&
        score.currentScore >= objective.scoreTarget
      ) {
        state.objectives[objective.id] = true;
      }
    }

    if (
      state.failedAttempts >= level.completionConditions.maximumFailedAttempts &&
      player.grounded &&
      !player.fallen
    ) {
      state.status = "FAILED";
      return state.status;
    }

    return "IN_PROGRESS";
  }

  function isLevelReadyToComplete(level, currentScore) {
    const state = attemptStates.get(level.id);
    if (!state) {
      return false;
    }
    const player = gameState.player;
    const tricks = window.SkateboardTrick.tricks;
    const conditions = level.completionConditions;
    return state.active &&
      state.status === "IN_PROGRESS" &&
      state.failedAttempts === 0 &&
      state.hasSuccessfulLanding &&
      level.objectives.every(
        (objective) => state.objectives[objective.id],
      ) &&
      currentScore >= level.scoreTarget &&
      gameState.currentLevel === level.id &&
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
    if (!isLevelReadyToComplete(level, currentScore)) {
      return false;
    }

    let changed = false;
    const scoreKey = String(levelId);
    if (currentScore > progressState.bestScores[scoreKey]) {
      progressState.bestScores[scoreKey] = currentScore;
      changed = true;
    }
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
    const state = attemptStates.get(levelId);
    if (state) {
      state.active = false;
      state.status = "COMPLETED";
    }
    if (changed) {
      persistProgress();
    }
    return true;
  }

  function resetProgress() {
    progressState.unlockedLevel = 1;
    progressState.completedLevels = [];
    progressState.selectedLevel = 1;
    progressState.bestScores = Object.fromEntries(
      definitions.map((level) => [String(level.id), 0]),
    );
    gameState.currentLevel = 1;

    for (const [levelId, state] of attemptStates) {
      const level = getLevelDefinition(levelId);
      state.active = false;
      state.status = "INACTIVE";
      state.failedAttempts = 0;
      state.lastFailure = "";
      state.hasSuccessfulLanding = false;
      state.completedTrickTypes.clear();
      state.objectives = Object.fromEntries(
        level.objectives.map((objective) => [objective.id, false]),
      );
    }

    persistProgress();
    return getProgress();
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
    isGameCompleted,
    isSafeLandingZone,
    isLevelCompleted,
    isLevelUnlocked,
    recordBestScore,
    recordAttemptFailure,
    recordCompletedTrick,
    recordLandingResult,
    resetProgress,
    setSelectedLevel,
    startLevelAttempt,
    updateLevelAttempt,
  });
})();
