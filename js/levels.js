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

  function completeLevel(levelId, currentScore) {
    const level = getLevelDefinition(levelId);
    if (!Number.isSafeInteger(currentScore) || currentScore < level.scoreTarget) {
      return false;
    }
    if (!isLevelUnlocked(levelId)) {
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
    getLevelDefinition,
    getBestScore,
    getProgress,
    isLevelCompleted,
    isLevelUnlocked,
    recordBestScore,
    setSelectedLevel,
  });
})();
