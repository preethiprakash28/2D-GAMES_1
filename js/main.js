"use strict";

const { gameState, skatepark } = window.SkateboardTrick;

const canvas = document.getElementById("gameCanvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required canvas element "#gameCanvas" was not found.');
}

canvas.width = skatepark.width;
canvas.height = skatepark.height;

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("Could not initialize the 2D canvas rendering context.");
}

function clearCanvas() {
  context.clearRect(0, 0, skatepark.width, skatepark.height);
}

function drawCloud(x, y, scale = 1) {
  context.fillStyle = "rgb(255 255 255 / 68%)";
  context.beginPath();
  context.ellipse(x, y, 34 * scale, 15 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x - 24 * scale, y + 5 * scale, 22 * scale, 12 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x + 24 * scale, y + 4 * scale, 23 * scale, 13 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x + 2 * scale, y - 9 * scale, 21 * scale, 17 * scale, 0, 0, Math.PI * 2);
  context.fill();
}

function drawBackground() {
  const sky = context.createLinearGradient(0, 0, 0, 590);
  sky.addColorStop(0, "#55c8f2");
  sky.addColorStop(0.58, "#a6e5f7");
  sky.addColorStop(1, "#f5d6a5");
  context.fillStyle = sky;
  context.fillRect(0, 0, skatepark.width, skatepark.ground.y);

  const sunGlow = context.createRadialGradient(1035, 145, 8, 1035, 145, 112);
  sunGlow.addColorStop(0, "rgb(255 244 177 / 78%)");
  sunGlow.addColorStop(1, "rgb(255 244 177 / 0%)");
  context.fillStyle = sunGlow;
  context.fillRect(900, 20, 270, 250);
  context.fillStyle = "#ffe99a";
  context.beginPath();
  context.arc(1035, 145, 43, 0, Math.PI * 2);
  context.fill();

  drawCloud(190, 130, 1.1);
  drawCloud(510, 205, 0.75);
  drawCloud(850, 92, 0.85);

  context.fillStyle = "#9dc9bd";
  context.beginPath();
  context.moveTo(0, 390);
  context.quadraticCurveTo(170, 335, 330, 390);
  context.quadraticCurveTo(500, 430, 680, 365);
  context.quadraticCurveTo(860, 325, 1030, 390);
  context.quadraticCurveTo(1160, 430, 1280, 365);
  context.lineTo(1280, 510);
  context.lineTo(0, 510);
  context.closePath();
  context.fill();

  const buildings = [
    { x: 15, width: 82, height: 128, color: "#7398a6" },
    { x: 112, width: 58, height: 95, color: "#829da6" },
    { x: 186, width: 96, height: 162, color: "#6f8f9b" },
    { x: 296, width: 66, height: 116, color: "#92a9aa" },
    { x: 382, width: 108, height: 145, color: "#7799a4" },
    { x: 502, width: 72, height: 105, color: "#8aa5a9" },
    { x: 594, width: 112, height: 176, color: "#6e8d9b" },
    { x: 720, width: 72, height: 122, color: "#8ca5a6" },
    { x: 812, width: 92, height: 150, color: "#7796a1" },
    { x: 920, width: 66, height: 112, color: "#90a8a7" },
    { x: 1086, width: 83, height: 156, color: "#7896a0" },
    { x: 1183, width: 97, height: 120, color: "#8da6a5" },
  ];

  for (const building of buildings) {
    const top = 475 - building.height;
    context.fillStyle = building.color;
    context.fillRect(building.x, top, building.width, building.height);
    context.fillStyle = "rgb(226 244 234 / 48%)";

    for (let windowX = building.x + 12; windowX < building.x + building.width - 8; windowX += 22) {
      for (let windowY = top + 16; windowY < 460; windowY += 26) {
        context.fillRect(windowX, windowY, 8, 10);
      }
    }
  }
}

function drawSkatepark() {
  const fenceTop = 458;
  const fenceBottom = 505;
  context.strokeStyle = "#55777b";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(0, fenceTop);
  context.lineTo(skatepark.width, fenceTop);
  context.moveTo(0, fenceBottom);
  context.lineTo(skatepark.width, fenceBottom);
  context.stroke();

  context.lineWidth = 3;
  for (let x = 26; x <= skatepark.width; x += 58) {
    context.beginPath();
    context.moveTo(x, fenceTop);
    context.lineTo(x, fenceBottom);
    context.stroke();
  }

  context.fillStyle = "#334e58";
  context.fillRect(515, 403, 250, 48);
  context.fillStyle = "#f4c95d";
  context.fillRect(515, 403, 250, 5);
  context.font = "700 20px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#f8fafc";
  context.fillText("SKATE ZONE", 640, 429);

  context.fillStyle = "#335e57";
  context.fillRect(1150, 386, 12, 72);
  context.fillStyle = "#f7e0a2";
  context.beginPath();
  context.ellipse(1156, 382, 34, 15, 0, Math.PI, Math.PI * 2);
  context.fill();
  context.fillRect(1122, 382, 68, 8);

  for (const x of [70, 1205]) {
    context.fillStyle = "#637f62";
    context.beginPath();
    context.arc(x, 442, 31, 0, Math.PI * 2);
    context.arc(x - 21, 454, 23, 0, Math.PI * 2);
    context.arc(x + 22, 455, 25, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#725b49";
    context.fillRect(x - 5, 454, 10, 52);
  }
}

function drawGround() {
  const ground = skatepark.ground;
  const concrete = context.createLinearGradient(0, ground.y, 0, skatepark.height);
  concrete.addColorStop(0, "#d6d5ca");
  concrete.addColorStop(1, "#a9b5b4");
  context.fillStyle = concrete;
  context.fillRect(ground.x, ground.y, ground.width, ground.height);

  context.fillStyle = "#f7d56d";
  context.fillRect(0, ground.y, skatepark.width, 5);
  context.fillStyle = "rgb(67 91 96 / 24%)";
  context.fillRect(0, ground.y + 5, skatepark.width, 2);

  context.strokeStyle = "rgb(96 117 117 / 28%)";
  context.lineWidth = 2;
  for (let x = 120; x < skatepark.width; x += 210) {
    context.beginPath();
    context.moveTo(x, ground.y + 26);
    context.lineTo(x - 34, skatepark.height);
    context.stroke();
  }

  context.strokeStyle = "rgb(255 255 255 / 40%)";
  context.setLineDash([14, 14]);
  context.beginPath();
  context.moveTo(0, ground.y + 86);
  context.lineTo(skatepark.width, ground.y + 86);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = "rgb(87 111 111 / 26%)";
  for (const [x, y] of [[85, 635], [390, 612], [890, 650], [1180, 620]]) {
    context.beginPath();
    context.arc(x, y, 3, 0, Math.PI * 2);
    context.fill();
  }
}

function drawRamp(ramp, color) {
  const { start, control1, control2, end, thickness } = ramp;
  const lowerEdge = (point) => Math.min(point.y + thickness, skatepark.ground.y);
  const fill = context.createLinearGradient(0, end.y, 0, skatepark.ground.y);
  fill.addColorStop(0, color);
  fill.addColorStop(1, "#b65f52");

  context.beginPath();
  context.moveTo(start.x, start.y);
  context.bezierCurveTo(
    control1.x,
    control1.y,
    control2.x,
    control2.y,
    end.x,
    end.y,
  );
  context.lineTo(end.x, lowerEdge(end));
  context.bezierCurveTo(
    control2.x,
    lowerEdge(control2),
    control1.x,
    lowerEdge(control1),
    start.x + thickness,
    lowerEdge(start),
  );
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = "#744a4b";
  context.lineWidth = 3;
  context.stroke();

  context.beginPath();
  context.moveTo(start.x, start.y);
  context.bezierCurveTo(
    control1.x,
    control1.y,
    control2.x,
    control2.y,
    end.x,
    end.y,
  );
  context.strokeStyle = "#fff0b0";
  context.lineWidth = 5;
  context.stroke();
}

function drawRamps() {
  for (const ramp of skatepark.ramps) {
    context.fillStyle = "rgb(36 57 59 / 18%)";
    context.beginPath();
    context.ellipse(
      (ramp.start.x + ramp.end.x) / 2,
      skatepark.ground.y + 4,
      Math.abs(ramp.end.x - ramp.start.x) / 2 + 20,
      10,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();
  }

  const platformColors = ["#e58b68", "#e7a75c"];
  skatepark.platforms.forEach((platform, index) => {
    context.fillStyle = "#a9564f";
    context.fillRect(platform.x, platform.y, platform.width, platform.height);
    context.fillStyle = platformColors[index];
    context.fillRect(platform.x, platform.y, platform.width, 8);
    context.fillStyle = "#fff0b0";
    context.fillRect(platform.x, platform.y, platform.width, 4);
    context.strokeStyle = "#744a4b";
    context.lineWidth = 3;
    context.strokeRect(platform.x, platform.y, platform.width, platform.height);
  });

  drawRamp(skatepark.ramps[0], "#df8063");
  drawRamp(skatepark.ramps[1], "#df8063");
  drawRamp(skatepark.ramps[2], "#e9a15d");

  context.fillStyle = "#f7d56d";
  for (const platform of skatepark.platforms) {
    for (let x = platform.x + 18; x < platform.x + platform.width - 10; x += 42) {
      context.fillRect(x, platform.y + 12, 13, 4);
    }
  }
}

function drawRoundedRect(x, y, width, height, radius) {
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

function drawPlayerPlaceholder() {
  const { x, y } = gameState.player;

  context.fillStyle = "rgb(39 52 54 / 22%)";
  context.beginPath();
  context.ellipse(x, y - 1, 49, 9, 0, 0, Math.PI * 2);
  context.fill();

  drawRoundedRect(x - 31, y - 24, 62, 9, 4);
  context.fillStyle = "#f3a342";
  context.fill();
  context.strokeStyle = "#493c42";
  context.lineWidth = 2;
  context.stroke();

  for (const wheelX of [x - 21, x + 21]) {
    context.fillStyle = "#283442";
    context.beginPath();
    context.arc(wheelX, y - 8, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#d6e0d9";
    context.beginPath();
    context.arc(wheelX, y - 8, 2, 0, Math.PI * 2);
    context.fill();
  }

  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "#283c5b";
  context.lineWidth = 11;
  context.beginPath();
  context.moveTo(x - 4, y - 70);
  context.lineTo(x + 15, y - 49);
  context.lineTo(x + 8, y - 30);
  context.moveTo(x - 2, y - 70);
  context.lineTo(x - 17, y - 49);
  context.lineTo(x - 10, y - 30);
  context.stroke();

  context.strokeStyle = "#f4c9a0";
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(x - 3, y - 99);
  context.lineTo(x - 25, y - 84);
  context.lineTo(x - 39, y - 96);
  context.moveTo(x + 4, y - 99);
  context.lineTo(x + 25, y - 112);
  context.lineTo(x + 37, y - 102);
  context.stroke();

  context.fillStyle = "#ed704b";
  context.beginPath();
  context.moveTo(x - 13, y - 112);
  context.lineTo(x + 8, y - 116);
  context.lineTo(x + 15, y - 71);
  context.lineTo(x - 8, y - 68);
  context.closePath();
  context.fill();
  context.strokeStyle = "#b94f45";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#f4c9a0";
  context.beginPath();
  context.arc(x + 2, y - 132, 15, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#35a9a0";
  context.beginPath();
  context.ellipse(x + 2, y - 141, 17, 10, -0.08, Math.PI, Math.PI * 2);
  context.lineTo(x + 19, y - 138);
  context.quadraticCurveTo(x + 4, y - 124, x - 14, y - 137);
  context.closePath();
  context.fill();

  context.fillStyle = "#283c5b";
  context.beginPath();
  context.arc(x + 9, y - 132, 1.8, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#f4c9a0";
  drawRoundedRect(x - 19, y - 35, 18, 8, 4);
  context.fill();
  drawRoundedRect(x + 2, y - 35, 19, 8, 4);
  context.fill();

  context.fillStyle = "#fff0b0";
  context.beginPath();
  context.arc(x - 39, y - 96, 4, 0, Math.PI * 2);
  context.arc(x + 37, y - 102, 4, 0, Math.PI * 2);
  context.fill();
}

function renderGame() {
  clearCanvas();
  drawBackground();
  drawSkatepark();
  drawGround();
  drawRamps();
  drawPlayerPlaceholder();
}

function gameLoop() {
  renderGame();
  window.requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", renderGame, { passive: true });
gameLoop();
