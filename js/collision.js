"use strict";

(function registerCollisionSystem() {
  const { levels, audio } = window.SkateboardTrick;
  const MAX_SUPPORT_STEP = 14;
  const CROSSING_SAMPLES = 12;
  const surfaceCache = new WeakMap();
  const collisionState = {
    crashMessage: "",
    messageTimeRemaining: 0,
    lastObstacleId: null,
  };

  function validatePlayerShape(player, positionX, positionY) {
    const shape = player.collisionBounds;
    if (
      !Number.isFinite(positionX) ||
      !Number.isFinite(positionY) ||
      !shape ||
      !Number.isFinite(shape.width) ||
      !Number.isFinite(shape.height) ||
      shape.width <= 0 ||
      shape.height <= 0 ||
      !Number.isFinite(shape.offsetX) ||
      !Number.isFinite(shape.offsetY)
    ) {
      throw new RangeError("Player collision bounds must have finite offsets and positive dimensions.");
    }

    return shape;
  }

  function getPlayerBounds(player, positionX = player.positionX, positionY = player.positionY) {
    const shape = validatePlayerShape(player, positionX, positionY);
    const left = positionX + shape.offsetX - shape.width / 2;
    const top = positionY + shape.offsetY;
    return {
      left,
      right: left + shape.width,
      top,
      bottom: top + shape.height,
    };
  }

  function intersectsAABB(first, second) {
    return (
      first.left < second.right &&
      first.right > second.left &&
      first.top < second.bottom &&
      first.bottom > second.top
    );
  }

  function getSurfaceList(collisionData) {
    let surfaces = surfaceCache.get(collisionData);
    if (!surfaces) {
      surfaces = [collisionData.ground, ...collisionData.platforms];
      surfaceCache.set(collisionData, surfaces);
    }
    return surfaces;
  }

  function cubicBezier(start, control1, control2, end, t, axis) {
    const inverse = 1 - t;
    return inverse ** 3 * start[axis] +
      3 * inverse ** 2 * t * control1[axis] +
      3 * inverse * t ** 2 * control2[axis] +
      t ** 3 * end[axis];
  }

  function getRampSurfaceY(ramp, positionX, clampToEdge = false) {
    const minimumX = Math.min(ramp.start.x, ramp.end.x);
    const maximumX = Math.max(ramp.start.x, ramp.end.x);
    if (!clampToEdge && (positionX < minimumX || positionX > maximumX)) {
      return null;
    }
    if (ramp.start.x === ramp.end.x) {
      return ramp.start.y;
    }

    const targetX = Math.max(minimumX, Math.min(positionX, maximumX));
    const increasingX = ramp.end.x > ramp.start.x;
    let low = 0;
    let high = 1;
    for (let iteration = 0; iteration < 16; iteration += 1) {
      const middle = (low + high) / 2;
      const sampleX = cubicBezier(
        ramp.start,
        ramp.control1,
        ramp.control2,
        ramp.end,
        middle,
        "x",
      );
      if (increasingX ? sampleX < targetX : sampleX > targetX) {
        low = middle;
      } else {
        high = middle;
      }
    }

    return cubicBezier(
      ramp.start,
      ramp.control1,
      ramp.control2,
      ramp.end,
      (low + high) / 2,
      "y",
    );
  }

  function horizontalOverlap(bounds, surface) {
    return bounds.right > surface.x && bounds.left < surface.x + surface.width;
  }

  function findSupportSurface(player, collisionData) {
    const playerBounds = getPlayerBounds(player);
    let closestRamp = null;
    let closestRampDistance = Infinity;

    for (const ramp of collisionData.ramps) {
      const y = getRampSurfaceY(ramp, player.positionX);
      if (y === null) {
        continue;
      }
      const rampStart = Math.min(ramp.start.x, ramp.end.x);
      const rampEnd = Math.max(ramp.start.x, ramp.end.x);
      if (playerBounds.right <= rampStart || playerBounds.left >= rampEnd) {
        continue;
      }
      const distance = Math.abs(player.positionY - y);
      if (distance <= MAX_SUPPORT_STEP && distance < closestRampDistance) {
        closestRamp = { id: ramp.id, type: "ramp", y };
        closestRampDistance = distance;
      }
    }

    if (closestRamp) {
      return closestRamp;
    }

    let closestSurface = null;
    let closestSurfaceDistance = Infinity;
    for (const surface of getSurfaceList(collisionData)) {
      if (!horizontalOverlap(playerBounds, surface)) {
        continue;
      }
      const distance = Math.abs(player.positionY - surface.y);
      if (distance <= MAX_SUPPORT_STEP && distance < closestSurfaceDistance) {
        closestSurface = surface;
        closestSurfaceDistance = distance;
      }
    }
    return closestSurface;
  }

  function findHorizontalLanding(player, previousPosition, currentPosition, collisionData) {
    const previousBounds = getPlayerBounds(player, previousPosition.x, previousPosition.y);
    const currentBounds = getPlayerBounds(player, currentPosition.x, currentPosition.y);
    const verticalDistance = currentBounds.bottom - previousBounds.bottom;
    if (verticalDistance <= 0) {
      return null;
    }

    let earliestLanding = null;
    for (const surface of getSurfaceList(collisionData)) {
      if (
        previousBounds.bottom > surface.y ||
        currentBounds.bottom < surface.y
      ) {
        continue;
      }

      const time = (surface.y - previousBounds.bottom) / verticalDistance;
      const crossingX = previousPosition.x +
        (currentPosition.x - previousPosition.x) * time;
      const crossingBounds = getPlayerBounds(player, crossingX, surface.y);
      if (!horizontalOverlap(crossingBounds, surface)) {
        continue;
      }
      if (!earliestLanding || time < earliestLanding.impactTime) {
        earliestLanding = { ...surface, impactTime: time };
      }
    }
    return earliestLanding;
  }

  function findRampLanding(player, previousPosition, currentPosition, collisionData) {
    let earliestLanding = null;
    for (const ramp of collisionData.ramps) {
      let previousGap = null;
      let previousTime = 0;
      let previousX = previousPosition.x;

      for (let sample = 0; sample <= CROSSING_SAMPLES; sample += 1) {
        const time = sample / CROSSING_SAMPLES;
        const sampleX = previousPosition.x +
          (currentPosition.x - previousPosition.x) * time;
        const sampleY = previousPosition.y +
          (currentPosition.y - previousPosition.y) * time;
        const rampY = getRampSurfaceY(ramp, sampleX, true);
        const gap = sampleY - rampY;
        const rampMinX = Math.min(ramp.start.x, ramp.end.x);
        const rampMaxX = Math.max(ramp.start.x, ramp.end.x);

        if (
          previousGap !== null &&
          previousGap <= 0 &&
          gap >= 0 &&
          time > previousTime
        ) {
          const gapChange = gap - previousGap;
          const crossingRatio = gapChange === 0 ? 0 : -previousGap / gapChange;
          const impactTime = previousTime + (time - previousTime) * crossingRatio;
          const impactX = previousX + (sampleX - previousX) * crossingRatio;
          if (impactX >= rampMinX && impactX <= rampMaxX) {
            const impactBounds = getPlayerBounds(player, impactX, sampleY);
            if (
              impactBounds.right > rampMinX &&
              impactBounds.left < rampMaxX &&
              (!earliestLanding || impactTime < earliestLanding.impactTime)
            ) {
              const landingX = currentPosition.x;
              earliestLanding = {
                id: ramp.id,
                type: "ramp",
                y: getRampSurfaceY(ramp, landingX, true),
                impactTime,
              };
            }
          }
        }

        previousGap = gap;
        previousTime = time;
        previousX = sampleX;
      }
    }
    return earliestLanding;
  }

  function findLandingSurface(
    player,
    previousPosition,
    currentPosition,
    collisionData,
    verticalVelocity,
  ) {
    if (verticalVelocity <= 0) {
      return null;
    }

    const horizontalLanding = findHorizontalLanding(
      player,
      previousPosition,
      currentPosition,
      collisionData,
    );
    const rampLanding = findRampLanding(
      player,
      previousPosition,
      currentPosition,
      collisionData,
    );
    if (!horizontalLanding) {
      return rampLanding;
    }
    if (!rampLanding || horizontalLanding.impactTime <= rampLanding.impactTime) {
      return horizontalLanding;
    }
    return rampLanding;
  }

  function isSafeLandingSurface(surface, collisionData = levels.getCollisionData()) {
    if (!surface || typeof surface.id !== "string") {
      return false;
    }

    return surface.id === collisionData.ground.id ||
      collisionData.platforms.some((platform) => platform.id === surface.id) ||
      collisionData.ramps.some((ramp) => ramp.id === surface.id);
  }

  function detectObstacleCollision(player, previousPosition, currentPosition, obstacles) {
    const shape = validatePlayerShape(
      player,
      previousPosition.x,
      previousPosition.y,
    );
    validatePlayerShape(player, currentPosition.x, currentPosition.y);
    const leftOffset = shape.offsetX - shape.width / 2;
    const distance = Math.max(
      Math.abs(currentPosition.x - previousPosition.x),
      Math.abs(currentPosition.y - previousPosition.y),
    );
    const samples = Math.min(32, Math.max(1, Math.ceil(distance / 8)));

    for (let sample = 0; sample <= samples; sample += 1) {
      const time = sample / samples;
      const x = previousPosition.x + (currentPosition.x - previousPosition.x) * time;
      const y = previousPosition.y + (currentPosition.y - previousPosition.y) * time;
      const left = x + leftOffset;
      const right = left + shape.width;
      const top = y + shape.offsetY;
      const bottom = top + shape.height;

      for (const obstacle of obstacles) {
        if (!obstacle.dangerous) {
          continue;
        }
        if (
          left < obstacle.x + obstacle.width &&
          right > obstacle.x &&
          top < obstacle.y + obstacle.height &&
          bottom > obstacle.y
        ) {
          return obstacle;
        }
      }
    }
    return null;
  }

  function handleObstacleCollision(obstacle) {
    if (!obstacle.dangerous) {
      return false;
    }

    const label = obstacle.label || obstacle.type || "obstacle";
    collisionState.lastObstacleId = obstacle.id;
    collisionState.crashMessage = `CRASHED: ${label.toUpperCase()}`;
    collisionState.messageTimeRemaining = 2.2;
    audio.playEffect("collision");
    window.SkateboardTrick.balance.triggerFall(
      `${collisionState.crashMessage} - COMBO FAILED`,
    );
    return true;
  }

  function updateCollision(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Collision delta time must be a non-negative number.");
    }
    collisionState.messageTimeRemaining = Math.max(
      0,
      collisionState.messageTimeRemaining - deltaTime,
    );
    if (collisionState.messageTimeRemaining === 0) {
      collisionState.crashMessage = "";
      collisionState.lastObstacleId = null;
    }
  }

  function clearCollisionState() {
    collisionState.crashMessage = "";
    collisionState.messageTimeRemaining = 0;
    collisionState.lastObstacleId = null;
  }

  window.SkateboardTrick.collision = Object.freeze({
    state: collisionState,
    clearCollisionState,
    detectObstacleCollision,
    findLandingSurface,
    findSupportSurface,
    getPlayerBounds,
    getRampSurfaceY,
    handleObstacleCollision,
    isSafeLandingSurface,
    intersectsAABB,
    updateCollision,
  });
})();
