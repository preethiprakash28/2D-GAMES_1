"use strict";

(function registerLevels() {
  const { gameState } = window.SkateboardTrick;
  const definitions = window.SkateboardTrickLevelData;
  const LEVEL_COUNT = 5;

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

  if (!Array.isArray(definitions) || definitions.length !== LEVEL_COUNT) {
    throw new Error(`Exactly ${LEVEL_COUNT} collision level definitions are required.`);
  }

  for (let index = 0; index < definitions.length; index += 1) {
    const level = definitions[index];
    if (
      level.id !== index + 1 ||
      typeof level.name !== "string" ||
      level.name.length === 0 ||
      !Number.isSafeInteger(level.scoreTarget) ||
      level.scoreTarget <= 0 ||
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

  function getLevelDefinition(levelId) {
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > LEVEL_COUNT) {
      throw new RangeError(`Level must be between 1 and ${LEVEL_COUNT}.`);
    }

    return definitions[levelId - 1];
  }

  function getCollisionData(levelId = gameState.currentLevel) {
    return getLevelDefinition(levelId).collision;
  }

  window.SkateboardTrick.levels = Object.freeze({
    count: LEVEL_COUNT,
    definitions,
    getCollisionData,
    getLevelDefinition,
  });
})();
