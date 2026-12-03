"use strict";

(function registerPlayerRenderer() {
  const BASE_WIDTH = 100;
  const BASE_HEIGHT = 150;
  const OUTLINE = "#26384d";
  const SKIN = "#efbd91";
  const TROUSERS = "#35506f";
  const SHOE = "#f4d36f";
  const WHEEL_POSITIONS = [
    { x: -32, y: -8 },
    { x: -25, y: -6 },
    { x: 25, y: -6 },
    { x: 32, y: -8 },
  ];
  const TRUCK_POSITIONS = [-29, 29];
  const animationStates = Object.freeze([
    "idle",
    "riding",
    "accelerating",
    "braking",
    "jump-preparation",
    "jump-takeoff",
    "jumping",
    "trick-preparation",
    "trick-performance",
    "airborne",
    "landing",
    "perfect-landing",
    "falling",
    "victory",
  ]);
  const POSE_PROPERTIES = Object.freeze([
    "crouch",
    "lean",
    "boardTilt",
    "boardLift",
    "armSwing",
  ]);
  const AIRBORNE_STATES = new Set([
    "jump-takeoff",
    "jumping",
    "trick-preparation",
    "trick-performance",
    "airborne",
    "falling",
  ]);
  const POSE_TARGETS = Object.freeze({
    idle: Object.freeze({ crouch: 0, lean: 0, boardTilt: 0, boardLift: 0, armSwing: 0 }),
    riding: Object.freeze({ crouch: 0.015, lean: 0, boardTilt: 0, boardLift: 0, armSwing: 2 }),
    accelerating: Object.freeze({ crouch: 0.025, lean: -0.035, boardTilt: -0.09, boardLift: 0, armSwing: 3 }),
    braking: Object.freeze({ crouch: 0.12, lean: 0.035, boardTilt: 0.1, boardLift: 0, armSwing: 1 }),
    "jump-preparation": Object.freeze({ crouch: 0.24, lean: 0.01, boardTilt: -0.035, boardLift: 0, armSwing: 1 }),
    "jump-takeoff": Object.freeze({ crouch: -0.035, lean: -0.045, boardTilt: 0, boardLift: -3, armSwing: 5 }),
    jumping: Object.freeze({ crouch: 0, lean: -0.035, boardTilt: 0, boardLift: -2, armSwing: 4 }),
    "trick-preparation": Object.freeze({ crouch: 0.055, lean: 0.02, boardTilt: 0, boardLift: -2, armSwing: 5 }),
    "trick-performance": Object.freeze({ crouch: 0.015, lean: 0, boardTilt: 0, boardLift: -2, armSwing: 6 }),
    airborne: Object.freeze({ crouch: 0, lean: -0.025, boardTilt: 0, boardLift: -2, armSwing: 4 }),
    landing: Object.freeze({ crouch: 0.17, lean: 0.015, boardTilt: 0.025, boardLift: 0, armSwing: 1 }),
    "perfect-landing": Object.freeze({ crouch: 0.12, lean: 0, boardTilt: 0, boardLift: 0, armSwing: 2 }),
    falling: Object.freeze({ crouch: 0.08, lean: 0.28, boardTilt: 0.12, boardLift: 0, armSwing: 7 }),
    victory: Object.freeze({ crouch: -0.025, lean: -0.025, boardTilt: 0, boardLift: -4, armSwing: 4 }),
  });

  function drawRoundedRect(context, x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.quadraticCurveTo(x + width, y, x + width, y + radius);
    context.lineTo(x + width, y + height - radius);
    context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    context.lineTo(x + radius, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
  }

  function drawLimb(context, startX, startY, jointX, jointY, endX, endY, color, outlineWidth, fillWidth) {
    context.beginPath();
    context.moveTo(startX, startY);
    context.lineTo(jointX, jointY);
    context.lineTo(endX, endY);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = OUTLINE;
    context.lineWidth = outlineWidth;
    context.stroke();
    context.strokeStyle = color;
    context.lineWidth = fillWidth;
    context.stroke();
  }

  function drawSkateboardWheels(context, rotation) {
    for (const wheel of WHEEL_POSITIONS) {
      context.save();
      context.translate(wheel.x, wheel.y);
      context.rotate(rotation);
      context.fillStyle = OUTLINE;
      context.beginPath();
      context.ellipse(0, 0, 6, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "#182636";
      context.lineWidth = 1.5;
      context.stroke();

      context.fillStyle = "#d9e3da";
      context.beginPath();
      context.arc(0, 0, 2.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#85b8ae";
      context.fillRect(-0.75, -2.25, 1.5, 4.5);
      context.beginPath();
      context.arc(0, 0, 1, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }

  function drawSkateboard(context, player, trickVisual = null) {
    const pose = player.visualPose || POSE_TARGETS.idle;
    context.save();
    context.translate(
      0,
      -25 + (trickVisual ? trickVisual.boardOffsetY : 0) + pose.boardLift,
    );
    context.rotate((trickVisual ? trickVisual.boardRotation : 0) + pose.boardTilt);
    context.scale(
      trickVisual ? trickVisual.boardScaleX : 1,
      trickVisual ? trickVisual.boardScaleY : 1,
    );
    context.translate(0, 25);
    drawSkateboardWheels(context, player.wheelRotation);

    context.strokeStyle = "#647884";
    context.lineWidth = 3;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-29, -22);
    context.lineTo(-29, -13);
    context.moveTo(29, -22);
    context.lineTo(29, -13);
    context.moveTo(-35, -13);
    context.lineTo(-23, -13);
    context.moveTo(23, -13);
    context.lineTo(35, -13);
    context.stroke();

    for (const truckX of TRUCK_POSITIONS) {
      context.fillStyle = "#d4dfd9";
      context.beginPath();
      context.arc(truckX, -22, 2, 0, Math.PI * 2);
      context.fill();
    }

    context.beginPath();
    context.moveTo(-47, -29);
    context.quadraticCurveTo(-44, -33, -37, -32);
    context.lineTo(37, -32);
    context.quadraticCurveTo(44, -33, 47, -29);
    context.lineTo(44, -22);
    context.quadraticCurveTo(42, -19, 36, -19);
    context.lineTo(-36, -19);
    context.quadraticCurveTo(-42, -19, -44, -22);
    context.closePath();
    context.fillStyle = trickVisual && trickVisual.boardUnderside ? "#35a9a0" : "#ed8b4e";
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 3;
    context.stroke();

    context.strokeStyle = trickVisual && trickVisual.boardUnderside ? "#f5e29b" : "#ffe08a";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-30, -29);
    context.lineTo(-18, -29);
    context.moveTo(17, -29);
    context.lineTo(31, -29);
    context.stroke();

    context.fillStyle = trickVisual && trickVisual.boardUnderside ? "#f4d36f" : "#2c6970";
    context.beginPath();
    context.arc(0, -25, 3.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#f8d879";
    context.lineWidth = 1.5;
    context.stroke();
    context.restore();
  }

  function drawPlayerBody(context, player) {
    const pose = player.visualPose || POSE_TARGETS.idle;
    const armMotion = Math.sin(player.animationTime * 10) * pose.armSwing;
    const airborne = Math.max(0, Math.min(1, pose.airborne || 0));
    const leftJointX = -26 - airborne * 3;
    const leftJointY = -84 - airborne;
    const leftEndX = -34 - airborne * 8;
    const leftEndY = -92 + airborne * 15 - armMotion;
    const rightJointX = 28 + airborne;
    const rightJointY = -112 + airborne * 26;
    const rightEndX = 39 + airborne * 4;
    const rightEndY = -103 + airborne * 25 + armMotion;
    drawLimb(context, -9, -66, -17, -43, -22, -29, TROUSERS, 17, 12);
    drawLimb(context, 8, -66, 19, -43, 16, -29, TROUSERS, 17, 12);

    drawLimb(context, -11, -101, leftJointX, leftJointY, leftEndX, leftEndY, SKIN, 13, 8);
    drawLimb(context, 11, -101, rightJointX, rightJointY, rightEndX, rightEndY, SKIN, 13, 8);

    context.fillStyle = "#23a59b";
    context.beginPath();
    context.moveTo(-16, -105);
    context.lineTo(-5, -111);
    context.lineTo(11, -108);
    context.lineTo(18, -101);
    context.lineTo(11, -95);
    context.lineTo(-12, -95);
    context.closePath();
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 3;
    context.stroke();

    context.fillStyle = SKIN;
    context.beginPath();
    context.arc(-35, -92, 5, 0, Math.PI * 2);
    context.arc(40, -103, 5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 2;
    context.stroke();

    context.fillStyle = "#168f89";
    context.beginPath();
    context.moveTo(-14, -102);
    context.quadraticCurveTo(-12, -108, -5, -108);
    context.lineTo(9, -107);
    context.quadraticCurveTo(17, -105, 17, -98);
    context.lineTo(14, -72);
    context.quadraticCurveTo(1, -65, -13, -71);
    context.closePath();
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 3;
    context.stroke();

    context.fillStyle = "#f0a74f";
    context.beginPath();
    context.moveTo(-10, -102);
    context.lineTo(10, -101);
    context.lineTo(7, -91);
    context.lineTo(-12, -91);
    context.closePath();
    context.fill();

    context.fillStyle = "#f7e3a0";
    context.beginPath();
    context.arc(2, -84, 3, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = TROUSERS;
    context.beginPath();
    context.moveTo(-13, -74);
    context.quadraticCurveTo(0, -79, 14, -73);
    context.lineTo(12, -63);
    context.quadraticCurveTo(1, -57, -10, -62);
    context.closePath();
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 2;
    context.stroke();

    drawRoundedRect(context, -37, -33, 26, 12, 5);
    context.fillStyle = "#e76450";
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 2.5;
    context.stroke();
    drawRoundedRect(context, 4, -33, 27, 12, 5);
    context.fillStyle = SHOE;
    context.fill();
    context.stroke();

    context.fillStyle = "#fff4d2";
    context.fillRect(-33, -27, 15, 2);
    context.fillRect(8, -27, 16, 2);
    context.fillStyle = "#34475a";
    context.fillRect(-35, -22, 20, 2);
    context.fillRect(6, -22, 20, 2);
  }

  function drawPlayerHead(context) {
    context.fillStyle = SKIN;
    context.fillRect(-4, -115, 12, 15);

    context.fillStyle = "#29374b";
    context.beginPath();
    context.ellipse(-1, -127, 17, 19, -0.08, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = SKIN;
    context.beginPath();
    context.ellipse(4, -126, 14, 17, 0.02, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 2.5;
    context.stroke();

    context.fillStyle = "#e9ae82";
    context.beginPath();
    context.arc(-8, -125, 4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 1.5;
    context.stroke();

    context.fillStyle = OUTLINE;
    context.beginPath();
    context.arc(9, -130, 2, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#9c574c";
    context.lineWidth = 1.7;
    context.beginPath();
    context.moveTo(5, -119);
    context.quadraticCurveTo(10, -116, 14, -120);
    context.stroke();

    context.fillStyle = SKIN;
    context.beginPath();
    context.moveTo(16, -126);
    context.lineTo(21, -123);
    context.lineTo(16, -121);
    context.closePath();
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 1.5;
    context.stroke();

    context.fillStyle = "#f4a747";
    context.beginPath();
    context.moveTo(-12, -138);
    context.quadraticCurveTo(-8, -151, 6, -151);
    context.quadraticCurveTo(19, -150, 21, -139);
    context.lineTo(25, -136);
    context.quadraticCurveTo(26, -132, 19, -132);
    context.lineTo(-8, -132);
    context.quadraticCurveTo(-14, -133, -12, -138);
    context.closePath();
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 2.5;
    context.stroke();

    context.fillStyle = "#db7547";
    context.beginPath();
    context.ellipse(13, -135, 14, 3.5, 0.04, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 1.5;
    context.stroke();

    context.strokeStyle = "#ffe3a1";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-5, -145);
    context.quadraticCurveTo(2, -148, 9, -145);
    context.stroke();
  }

  function updatePlayerVisuals(player) {
    if (
      !Number.isFinite(player.width) ||
      !Number.isFinite(player.height) ||
      player.width <= 0 ||
      player.height <= 0
    ) {
      throw new RangeError("Player width and height must be positive finite values.");
    }

    player.visualScaleX = player.width / BASE_WIDTH;
    player.visualScaleY = player.height / BASE_HEIGHT;
  }

  function getAnimationState(player, controls, trickState, screen) {
    if (screen === "FINAL_VICTORY") {
      return "victory";
    }
    if (player.fallen || player.animationState === "falling") {
      return "falling";
    }
    if (player.perfectLandingTime > 0) {
      return "perfect-landing";
    }
    if (player.landingTime > 0) {
      return "landing";
    }
    if (player.grounded && player.jumpPrepared) {
      return "jump-preparation";
    }
    if (!player.grounded) {
      if (trickState && trickState.active) {
        return trickState.progress < 0.24
          ? "trick-preparation"
          : "trick-performance";
      }
      return player.airTime < 0.1 ? "jump-takeoff" : "airborne";
    }
    if (controls && controls.left) {
      return "braking";
    }
    if (controls && controls.right) {
      return "accelerating";
    }
    return Math.abs(player.speed) > 1 ? "riding" : "idle";
  }

  function updatePlayerAnimation(player, controls, deltaTime, trickState, screen) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Player animation delta time must be a non-negative number.");
    }
    if (screen === "PAUSED") {
      return;
    }

    const pose = player.visualPose || (player.visualPose = {
      state: "idle",
      crouch: 0,
      lean: 0,
      bob: 0,
      boardTilt: 0,
      boardLift: 0,
      armSwing: 0,
      airborne: 0,
    });
    const state = getAnimationState(player, controls, trickState, screen);
    const target = POSE_TARGETS[state];
    pose.state = state;
    player.animationTime += deltaTime;
    const blend = 1 - Math.exp(-14 * deltaTime);
    for (const property of POSE_PROPERTIES) {
      pose[property] += (target[property] - pose[property]) * blend;
    }
    const targetAirborne = AIRBORNE_STATES.has(state) ? 1 : 0;
    pose.airborne += (targetAirborne - pose.airborne) * blend;
    const targetBob = state === "riding" || state === "accelerating"
      ? Math.sin(player.animationTime * 8) * 1.2
      : state === "victory"
        ? Math.sin(player.animationTime * 5) * 1.5
        : 0;
    pose.bob += (targetBob - pose.bob) * blend;
    player.perfectLandingTime = Math.max(0, player.perfectLandingTime - deltaTime);
  }

  function drawComboGlow(context, comboVisual) {
    if (!comboVisual || !comboVisual.active || comboVisual.comboCount < 2) {
      return;
    }

    const pulse = 0.6 + Math.sin(comboVisual.textAnimationElapsed * 18) * 0.2;
    context.save();
    context.globalAlpha = pulse;
    context.fillStyle = "rgb(255 224 138 / 18%)";
    context.beginPath();
    context.ellipse(0, -25, 55, 17, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#ffe08a";
    context.lineWidth = 2;
    context.stroke();
    context.restore();
  }

  function drawPlayer(context, player, trickVisual = null, comboVisual = null) {
    updatePlayerVisuals(player);

    const pose = player.visualPose || POSE_TARGETS.idle;
    const airborneTilt = -0.035 * (pose.airborne || 0);
    context.save();
    const trickLift = trickVisual ? trickVisual.playerLift : 0;
    context.translate(
      player.positionX,
      player.positionY + pose.bob + pose.crouch * 8 + trickLift,
    );
    context.rotate(player.rotation + pose.lean);
    context.scale(
      player.visualScaleX * player.direction,
      player.visualScaleY * (1 - pose.crouch * 0.08),
    );

    context.fillStyle = "rgb(39 52 54 / 22%)";
    context.beginPath();
    context.ellipse(0, -1, 51, 8, 0, 0, Math.PI * 2);
    context.fill();

    drawComboGlow(context, comboVisual);
    drawSkateboard(context, player, trickVisual);
    context.save();
    context.translate(0, -65);
    context.rotate(airborneTilt);
    context.translate(0, 65);
    context.translate(0, -65);
    context.rotate(pose.lean * 0.28);
    context.scale(1, 1 - pose.crouch * 0.05);
    context.rotate(-pose.lean * 0.28);
    context.translate(0, 65);
    drawPlayerBody(context, player);
    drawPlayerHead(context);
    context.restore();
    context.restore();
  }

  function moveTowards(value, target, maxDelta) {
    if (Math.abs(target - value) <= maxDelta) {
      return target;
    }

    return value + Math.sign(target - value) * maxDelta;
  }

  function applyAcceleration(player, deltaTime, boosted) {
    const speedLimit = player.maxSpeed * (boosted ? player.boostMultiplier : 1);
    const acceleration = player.acceleration *
      (boosted ? player.boostAccelerationMultiplier : 1);
    player.speed = Math.min(speedLimit, player.speed + acceleration * deltaTime);
  }

  function applyBraking(player, deltaTime) {
    const targetSpeed = player.speed > 0 ? 0 : player.minSpeed;
    player.speed = moveTowards(
      player.speed,
      targetSpeed,
      player.deceleration * deltaTime,
    );
  }

  function updatePlayerMovement(player, controls, deltaTime, bounds) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Player movement delta time must be a non-negative number.");
    }

    if (player.grounded) {
      const accelerating = controls.right && !controls.left;
      const braking = controls.left;
      const boosted = accelerating && controls.boost;

      if (accelerating) {
        const speedLimit = player.maxSpeed * (boosted ? player.boostMultiplier : 1);
        if (player.speed > speedLimit) {
          player.speed = moveTowards(
            player.speed,
            speedLimit,
            player.deceleration * deltaTime,
          );
        } else {
          applyAcceleration(player, deltaTime, boosted);
        }
      } else if (braking) {
        applyBraking(player, deltaTime);
      } else if (player.speed > player.maxSpeed) {
        player.speed = moveTowards(
          player.speed,
          player.maxSpeed,
          player.deceleration * deltaTime,
        );
      } else {
        player.speed = moveTowards(player.speed, 0, player.friction * deltaTime);
      }
    }

    player.speed = Math.max(player.minSpeed, Math.min(player.speed, player.maxSpeed * player.boostMultiplier));
    player.positionX += player.speed * deltaTime;
    const minimumX = bounds.left + player.width / 2;
    const maximumX = bounds.right - player.width / 2;

    if (player.positionX < minimumX) {
      player.positionX = minimumX;
      player.speed = Math.max(0, player.speed);
    } else if (player.positionX > maximumX) {
      player.positionX = maximumX;
      player.speed = Math.min(0, player.speed);
    }

    player.horizontalSpeed = player.speed;
    player.direction = player.speed < -0.5 ? -1 : player.speed > 0.5 ? 1 : player.direction;
    player.jumpPrepared = controls.jumpPrepared && player.grounded;

    if (player.grounded) {
      if (player.landingTime > 0) {
        player.landingTime = Math.max(0, player.landingTime - deltaTime);
        player.animationState = player.landingTime > 0
          ? "landing"
          : Math.abs(player.speed) > 1 ? "riding" : "idle";
      } else {
        player.animationState = Math.abs(player.speed) > 1 ? "riding" : "idle";
      }
    }

    player.wheelRotation = (player.wheelRotation + player.speed * deltaTime / 6) % (Math.PI * 2);
  }

  function resetPlayerPosition(player, bounds) {
    player.positionX = Math.max(
      bounds.left + player.width / 2,
      Math.min(player.startX, bounds.right - player.width / 2),
    );
    player.positionY = player.groundY;
    player.speed = 0;
    player.horizontalSpeed = 0;
    player.verticalVelocity = 0;
    player.direction = 1;
    player.rotation = 0;
    player.animationState = "idle";
    player.grounded = true;
    player.fallen = false;
    player.crashedThisJump = false;
    player.supportSurfaceId = "ground";
    player.airTime = 0;
    player.lastAirTime = 0;
    player.landingTime = 0;
    player.jumpPrepared = false;
    player.wheelRotation = 0;
    player.animationTime = 0;
    player.perfectLandingTime = 0;
    player.visualPose = {
      state: "idle",
      crouch: 0,
      lean: 0,
      bob: 0,
      boardTilt: 0,
      boardLift: 0,
      armSwing: 0,
      airborne: 0,
    };
  }

  window.SkateboardTrick.playerAnimationStates = animationStates;
  window.SkateboardTrick.playerRenderer = Object.freeze({
    drawPlayer,
    drawPlayerBody,
    drawPlayerHead,
    drawSkateboard,
    drawSkateboardWheels,
    updatePlayerAnimation,
    updatePlayerVisuals,
  });
  window.SkateboardTrick.playerController = Object.freeze({
    applyAcceleration,
    applyBraking,
    resetPlayerPosition,
    updatePlayerMovement,
  });
})();
