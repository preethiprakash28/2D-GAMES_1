"use strict";

(function registerPhysics() {
  const { gameState, input, levels, collision, scoring, audio } = window.SkateboardTrick;
  const fallbackFrameStart = { x: 0, y: 0 };
  const currentPosition = { x: 0, y: 0 };

  function resetVerticalVelocity() {
    gameState.player.verticalVelocity = 0;
  }

  function handleJump(jumpPressed) {
    const player = gameState.player;

    if (!jumpPressed || !player.grounded || player.fallen) {
      return false;
    }

    window.SkateboardTrick.tricks.beginJump();
    player.grounded = false;
    player.supportSurfaceId = null;
    const jumpStrengthMultiplier = levels.getLevelDefinition(
      gameState.currentLevel,
    ).physicsSettings?.jumpStrengthMultiplier ?? 1;
    player.verticalVelocity = -player.jumpStrength * jumpStrengthMultiplier;
    player.airTime = 0;
    player.crashedThisJump = false;
    player.landingTime = 0;
    player.jumpPrepared = false;
    player.animationState = "jumping";
    audio.playEffect("jump");
    return true;
  }

  function applyGravity(deltaTime) {
    const player = gameState.player;

    if (player.grounded) {
      return;
    }

    player.verticalVelocity = Math.min(
      player.fallSpeed,
      player.verticalVelocity + player.gravity * deltaTime,
    );
  }

  function updateAirMovement(deltaTime) {
    const player = gameState.player;
    const controls = input.getState();

    if (player.grounded) {
      return;
    }

    if (controls.right !== controls.left) {
      const steeringDirection = controls.right ? 1 : -1;
      player.speed += steeringDirection * player.airControlAcceleration * deltaTime;
    }

    const speedLimit = player.maxSpeed *
      (controls.right && controls.boost ? player.boostMultiplier : 1);
    if (player.speed > speedLimit) {
      player.speed = Math.max(
        speedLimit,
        player.speed - player.airControlAcceleration * deltaTime,
      );
    }

    player.speed = Math.max(player.minSpeed, Math.min(player.speed, speedLimit));
    player.horizontalSpeed = player.speed;
    player.direction = player.speed < -0.5 ? -1 : player.speed > 0.5 ? 1 : player.direction;
  }

  function findSupportSurface(player, collisionData = levels.getCollisionData()) {
    return collision.findSupportSurface(player, collisionData);
  }

  function checkGroundCollision(
    previousPosition,
    nextPosition,
    collisionData = levels.getCollisionData(),
  ) {
    return collision.findLandingSurface(
      gameState.player,
      previousPosition,
      nextPosition,
      collisionData,
      gameState.player.verticalVelocity,
    );
  }

  function handleLanding(surface) {
    const player = gameState.player;
    const { tricks, balance } = window.SkateboardTrick;

    if (player.grounded) {
      return;
    }

    const comboWasActive = tricks.comboState.active;
    const comboCount = tricks.comboState.comboCount;
    player.positionY = surface.y;
    player.grounded = true;
    player.supportSurfaceId = surface.id;
    player.lastAirTime = player.airTime;
    player.airTime = 0;
    player.landingTime = 0.2;
    player.jumpPrepared = false;
    player.animationState = "landing";
    resetVerticalVelocity();
    audio.playEffect("landing");

    if (comboWasActive) {
      balance.applyLandingPenalty(comboCount);
    }
    if (!player.fallen) {
      tricks.handleLanding(surface, balance.state.value);
    }
  }

  function updatePhysics(deltaTime, previousPosition = null) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Physics delta time must be a non-negative number.");
    }

    const player = gameState.player;
    if (player.fallen) {
      return;
    }

    const frameStart = previousPosition || fallbackFrameStart;
    if (!previousPosition) {
      frameStart.x = player.positionX;
      frameStart.y = player.positionY;
    }
    const collisionData = levels.getCollisionData();

    if (player.grounded) {
      const supportSurface = findSupportSurface(player, collisionData);
      if (supportSurface) {
        player.positionY = supportSurface.y;
        player.supportSurfaceId = supportSurface.id;
      } else {
        player.grounded = false;
        player.supportSurfaceId = null;
        player.verticalVelocity = 0;
        player.animationState = "falling";
        scoring.beginJumpScoring();
      }
    }

    handleJump(input.consumeJumpPress());

    if (player.grounded) {
      currentPosition.x = player.positionX;
      currentPosition.y = player.positionY;
      const obstacle = collision.detectObstacleCollision(
        player,
        frameStart,
        currentPosition,
        collisionData.obstacles,
      );
      if (obstacle) {
        collision.handleObstacleCollision(obstacle);
        return;
      }
      resetVerticalVelocity();
      return;
    }

    updateAirMovement(deltaTime);
    applyGravity(deltaTime);
    currentPosition.x = player.positionX;
    currentPosition.y = player.positionY + player.verticalVelocity * deltaTime;
    player.positionY = currentPosition.y;
    player.airTime += deltaTime;

    const obstacle = collision.detectObstacleCollision(
      player,
      frameStart,
      currentPosition,
      collisionData.obstacles,
    );
    if (obstacle) {
      collision.handleObstacleCollision(obstacle);
      return;
    }

    player.animationState = player.verticalVelocity < 0 ? "jumping" : "falling";
    const landingSurface = checkGroundCollision(frameStart, currentPosition, collisionData);
    if (landingSurface) {
      handleLanding(landingSurface);
    }
  }

  window.SkateboardTrick.physics = Object.freeze({
    applyGravity,
    checkGroundCollision,
    findSupportSurface,
    handleJump,
    handleLanding,
    resetVerticalVelocity,
    updateAirMovement,
    updatePhysics,
  });
})();
