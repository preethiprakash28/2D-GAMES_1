"use strict";

(function registerPhysics() {
  const { gameState, skatepark, input } = window.SkateboardTrick;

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
    player.verticalVelocity = -player.jumpStrength;
    player.airTime = 0;
    player.landingTime = 0;
    player.jumpPrepared = false;
    player.animationState = "jumping";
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

  function overlapsSurface(player, surface) {
    const halfBoardWidth = player.width / 2;
    return (
      player.positionX + halfBoardWidth > surface.x &&
      player.positionX - halfBoardWidth < surface.x + surface.width
    );
  }

  function findSupportSurface(player) {
    return skatepark.collisionSurfaces.find(
      (surface) => surface.id === player.supportSurfaceId && overlapsSurface(player, surface),
    );
  }

  function checkGroundCollision(previousY, nextY) {
    const player = gameState.player;

    if (player.verticalVelocity <= 0 || nextY < previousY) {
      return null;
    }

    let landingSurface = null;
    for (const surface of skatepark.collisionSurfaces) {
      const crossedSurface = previousY <= surface.y && nextY >= surface.y;
      if (
        crossedSurface &&
        overlapsSurface(player, surface) &&
        (!landingSurface || surface.y < landingSurface.y)
      ) {
        landingSurface = surface;
      }
    }

    return landingSurface;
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

    if (comboWasActive) {
      balance.applyLandingPenalty(comboCount);
    }
    if (!player.fallen) {
      tricks.handleLanding();
    }
  }

  function updatePhysics(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Physics delta time must be a non-negative number.");
    }

    const player = gameState.player;
    if (player.fallen) {
      return;
    }

    if (player.grounded) {
      const supportSurface = findSupportSurface(player);
      if (supportSurface) {
        player.positionY = supportSurface.y;
      } else {
        player.grounded = false;
        player.supportSurfaceId = null;
        player.verticalVelocity = 0;
        player.animationState = "falling";
      }
    }

    handleJump(input.consumeJumpPress());

    if (player.grounded) {
      resetVerticalVelocity();
      return;
    }

    const previousY = player.positionY;
    updateAirMovement(deltaTime);
    applyGravity(deltaTime);
    const nextY = previousY + player.verticalVelocity * deltaTime;
    player.positionY = nextY;
    player.airTime += deltaTime;
    player.animationState = player.verticalVelocity < 0 ? "jumping" : "falling";

    const landingSurface = checkGroundCollision(previousY, nextY);
    if (landingSurface) {
      handleLanding(landingSurface);
    }
  }

  window.SkateboardTrick.physics = Object.freeze({
    applyGravity,
    checkGroundCollision,
    handleJump,
    handleLanding,
    resetVerticalVelocity,
    updateAirMovement,
    updatePhysics,
  });
})();
