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
    "jumping",
    "trick-preparation",
    "trick-performance",
    "landing",
    "falling",
    "victory",
  ]);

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

  function drawSkateboardWheels(context) {
    for (const wheel of WHEEL_POSITIONS) {
      context.fillStyle = OUTLINE;
      context.beginPath();
      context.ellipse(wheel.x, wheel.y, 6, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "#182636";
      context.lineWidth = 1.5;
      context.stroke();

      context.fillStyle = "#d9e3da";
      context.beginPath();
      context.arc(wheel.x, wheel.y, 2.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#85b8ae";
      context.beginPath();
      context.arc(wheel.x, wheel.y, 1, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawSkateboard(context) {
    drawSkateboardWheels(context);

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
    context.fillStyle = "#ed8b4e";
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 3;
    context.stroke();

    context.strokeStyle = "#ffe08a";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-30, -29);
    context.lineTo(-18, -29);
    context.moveTo(17, -29);
    context.lineTo(31, -29);
    context.stroke();

    context.fillStyle = "#2c6970";
    context.beginPath();
    context.arc(0, -25, 3.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#f8d879";
    context.lineWidth = 1.5;
    context.stroke();
  }

  function drawPlayerBody(context) {
    drawLimb(context, -9, -66, -17, -43, -22, -29, TROUSERS, 17, 12);
    drawLimb(context, 8, -66, 19, -43, 16, -29, TROUSERS, 17, 12);

    drawLimb(context, -11, -101, -26, -84, -34, -92, SKIN, 13, 8);
    drawLimb(context, 11, -101, 28, -112, 39, -103, SKIN, 13, 8);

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

  function drawPlayer(context, player) {
    updatePlayerVisuals(player);

    context.save();
    context.translate(player.x, player.y);
    context.rotate(player.rotation);
    context.scale(player.visualScaleX, player.visualScaleY);

    context.fillStyle = "rgb(39 52 54 / 22%)";
    context.beginPath();
    context.ellipse(0, -1, 51, 8, 0, 0, Math.PI * 2);
    context.fill();

    drawSkateboard(context);
    drawPlayerBody(context);
    drawPlayerHead(context);
    context.restore();
  }

  window.SkateboardTrick.playerAnimationStates = animationStates;
  window.SkateboardTrick.playerRenderer = Object.freeze({
    drawPlayer,
    drawPlayerBody,
    drawPlayerHead,
    drawSkateboard,
    drawSkateboardWheels,
    updatePlayerVisuals,
  });
})();
