"use strict";

const { gameState, skatepark } = window.SkateboardTrick;
const canvas = document.getElementById("gameCanvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required canvas element "#gameCanvas" was not found.');
}

canvas.width = skatepark.width;
canvas.height = skatepark.height;

const screenContext = canvas.getContext("2d");

if (!screenContext) {
  throw new Error("Could not initialize the 2D canvas rendering context.");
}

const sceneCanvas = document.createElement("canvas");
sceneCanvas.width = skatepark.width;
sceneCanvas.height = skatepark.height;
const sceneContext = sceneCanvas.getContext("2d");

if (!sceneContext) {
  throw new Error("Could not initialize the offscreen scene rendering context.");
}

let context = sceneContext;

const CLOUDS = [
  { x: 175, y: 120, scale: 1.05 },
  { x: 395, y: 185, scale: 0.72 },
  { x: 705, y: 108, scale: 0.88 },
  { x: 995, y: 190, scale: 0.66 },
];
const CITY_BUILDINGS = [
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
const TREES = [70, 1205];
const BUSHES = [350, 935, 1080];
const STREETLIGHTS = [
  { x: 300, top: 378 },
  { x: 1015, top: 390 },
];
const GROUND_SEAMS = [120, 330, 540, 750, 960, 1170];
const GROUND_BOLTS = [
  [85, 635],
  [390, 612],
  [890, 650],
  [1180, 620],
];
const PLATFORM_COLORS = ["#e58b68", "#e7a75c"];
const RAMP_COLORS = ["#df8063", "#df8063", "#e9a15d"];
const PLAYER_WHEELS = [-21, 21];

function clearCanvas() {
  context.clearRect(0, 0, skatepark.width, skatepark.height);
}

function drawSky() {
  const sky = context.createLinearGradient(0, 0, 0, skatepark.ground.y);
  sky.addColorStop(0, "#45bce9");
  sky.addColorStop(0.52, "#91dcf1");
  sky.addColorStop(1, "#f4d8ad");
  context.fillStyle = sky;
  context.fillRect(0, 0, skatepark.width, skatepark.ground.y);

  const sunGlow = context.createRadialGradient(1035, 145, 8, 1035, 145, 118);
  sunGlow.addColorStop(0, "rgb(255 242 174 / 76%)");
  sunGlow.addColorStop(1, "rgb(255 242 174 / 0%)");
  context.fillStyle = sunGlow;
  context.fillRect(905, 18, 270, 260);

  context.fillStyle = "#ffe99a";
  context.beginPath();
  context.arc(1035, 145, 42, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgb(255 255 255 / 54%)";
  context.lineWidth = 3;
  context.stroke();
}

function drawCloud(x, y, scale) {
  context.fillStyle = "rgb(255 255 255 / 76%)";
  context.beginPath();
  context.ellipse(x, y, 34 * scale, 15 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x - 24 * scale, y + 5 * scale, 22 * scale, 12 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x + 24 * scale, y + 4 * scale, 23 * scale, 13 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x + 2 * scale, y - 9 * scale, 21 * scale, 17 * scale, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgb(60 145 179 / 10%)";
  context.beginPath();
  context.ellipse(x, y + 7 * scale, 36 * scale, 8 * scale, 0, 0, Math.PI * 2);
  context.fill();
}

function drawClouds() {
  for (const cloud of CLOUDS) {
    drawCloud(cloud.x, cloud.y, cloud.scale);
  }
}

function drawCityBackground() {
  context.fillStyle = "#a9cdb9";
  context.beginPath();
  context.moveTo(0, 394);
  context.quadraticCurveTo(170, 335, 330, 390);
  context.quadraticCurveTo(500, 430, 680, 365);
  context.quadraticCurveTo(860, 325, 1030, 390);
  context.quadraticCurveTo(1160, 430, 1280, 365);
  context.lineTo(1280, 492);
  context.lineTo(0, 492);
  context.closePath();
  context.fill();

  context.fillStyle = "#8ab5a8";
  context.beginPath();
  context.moveTo(0, 435);
  context.quadraticCurveTo(210, 385, 400, 433);
  context.quadraticCurveTo(630, 472, 840, 420);
  context.quadraticCurveTo(1080, 375, 1280, 438);
  context.lineTo(1280, 500);
  context.lineTo(0, 500);
  context.closePath();
  context.fill();

  for (const building of CITY_BUILDINGS) {
    const top = 475 - building.height;
    context.fillStyle = building.color;
    context.fillRect(building.x, top, building.width, building.height);
    context.fillStyle = "rgb(226 244 234 / 48%)";

    for (let windowX = building.x + 12; windowX < building.x + building.width - 8; windowX += 22) {
      for (let windowY = top + 16; windowY < 460; windowY += 26) {
        context.fillRect(windowX, windowY, 8, 10);
      }
    }

    context.fillStyle = "rgb(41 70 82 / 12%)";
    context.fillRect(building.x, top, 5, building.height);
  }
}

function drawDistantStructures() {
  context.fillStyle = "#789b91";
  context.beginPath();
  context.moveTo(785, 458);
  context.lineTo(785, 447);
  context.quadraticCurveTo(820, 438, 850, 454);
  context.lineTo(868, 458);
  context.closePath();
  context.fill();

  context.fillStyle = "#71938d";
  context.beginPath();
  context.moveTo(900, 458);
  context.lineTo(900, 445);
  context.quadraticCurveTo(943, 426, 982, 453);
  context.lineTo(994, 458);
  context.closePath();
  context.fill();

  context.strokeStyle = "rgb(238 244 211 / 66%)";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(800, 455);
  context.quadraticCurveTo(835, 442, 860, 456);
  context.moveTo(915, 455);
  context.quadraticCurveTo(946, 435, 978, 456);
  context.stroke();

  context.fillStyle = "#d3a85e";
  context.fillRect(70, 432, 150, 26);
  context.fillStyle = "#4f6b6b";
  context.fillRect(70, 432, 150, 4);
  context.font = "700 12px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#fff8d8";
  context.fillText("RIVERFRONT PARK", 145, 446);
}

function drawTree(x) {
  context.fillStyle = "#705846";
  context.fillRect(x - 6, 444, 12, 66);

  context.fillStyle = "#517f62";
  context.beginPath();
  context.arc(x, 424, 33, 0, Math.PI * 2);
  context.arc(x - 23, 441, 24, 0, Math.PI * 2);
  context.arc(x + 24, 442, 25, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#76a66e";
  context.beginPath();
  context.arc(x - 10, 416, 15, 0, Math.PI * 2);
  context.arc(x + 17, 430, 13, 0, Math.PI * 2);
  context.fill();
}

function drawTrees() {
  for (const x of TREES) {
    drawTree(x);
  }

  for (const x of BUSHES) {
    context.fillStyle = "#4d8268";
    context.beginPath();
    context.ellipse(x, 480, 36, 16, 0, 0, Math.PI * 2);
    context.ellipse(x - 20, 485, 21, 12, 0, 0, Math.PI * 2);
    context.ellipse(x + 22, 485, 23, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#86af70";
    context.beginPath();
    context.arc(x - 10, 474, 5, 0, Math.PI * 2);
    context.arc(x + 13, 477, 4, 0, Math.PI * 2);
    context.fill();
  }
}

function drawFences() {
  const fenceTop = 458;
  const fenceBottom = 505;
  context.strokeStyle = "#41676a";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(0, fenceTop);
  context.lineTo(skatepark.width, fenceTop);
  context.moveTo(0, fenceBottom);
  context.lineTo(skatepark.width, fenceBottom);
  context.stroke();

  context.strokeStyle = "rgb(63 104 104 / 48%)";
  context.lineWidth = 2;
  for (let x = 25; x <= skatepark.width; x += 29) {
    context.beginPath();
    context.moveTo(x, fenceTop + 4);
    context.lineTo(x, fenceBottom - 2);
    context.stroke();
  }

  context.fillStyle = "#f3ca69";
  context.fillRect(0, fenceTop - 5, skatepark.width, 4);
  context.fillStyle = "rgb(255 255 255 / 40%)";
  context.fillRect(0, fenceBottom - 2, skatepark.width, 2);
}

function drawStreetlight(x, top) {
  context.fillStyle = "#3e6668";
  context.fillRect(x - 4, top + 22, 8, 505 - (top + 22));
  context.fillStyle = "#55797a";
  context.fillRect(x - 8, 501, 16, 5);

  context.strokeStyle = "#3e6668";
  context.lineWidth = 7;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(x, top + 25);
  context.lineTo(x, top + 8);
  context.lineTo(x + 23, top + 8);
  context.stroke();

  context.fillStyle = "#ffe59a";
  context.beginPath();
  context.ellipse(x + 25, top + 12, 19, 9, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgb(255 231 148 / 22%)";
  context.beginPath();
  context.ellipse(x + 25, top + 25, 29, 13, 0, 0, Math.PI * 2);
  context.fill();
}

function drawMiddleGround() {
  for (const light of STREETLIGHTS) {
    drawStreetlight(light.x, light.top);
  }

  context.fillStyle = "#344f5a";
  context.fillRect(515, 402, 250, 49);
  context.fillStyle = "#f4c95d";
  context.fillRect(515, 402, 250, 6);
  context.fillStyle = "#83c9bb";
  context.fillRect(527, 414, 5, 25);
  context.fillRect(748, 414, 5, 25);
  context.font = "800 20px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#f8fafc";
  context.fillText("SKATE ZONE", 640, 430);
  context.font = "600 9px system-ui, sans-serif";
  context.fillStyle = "#b8d7ce";
  context.fillText("RIDE / CREATE / REPEAT", 640, 444);
}

function drawSkateparkGround() {
  const ground = skatepark.ground;
  const concrete = context.createLinearGradient(0, ground.y, 0, skatepark.height);
  concrete.addColorStop(0, "#d6d7cd");
  concrete.addColorStop(0.48, "#c0cbc5");
  concrete.addColorStop(1, "#a9b8b2");
  context.fillStyle = concrete;
  context.fillRect(ground.x, ground.y, ground.width, ground.height);

  context.fillStyle = "#f7d56d";
  context.fillRect(0, ground.y, skatepark.width, 6);
  context.fillStyle = "rgb(67 91 96 / 32%)";
  context.fillRect(0, ground.y + 6, skatepark.width, 3);

  context.strokeStyle = "rgb(93 113 111 / 25%)";
  context.lineWidth = 2;
  for (const x of GROUND_SEAMS) {
    context.beginPath();
    context.moveTo(x, ground.y + 20);
    context.lineTo(x - 30, skatepark.height);
    context.stroke();
  }

  context.strokeStyle = "rgb(255 255 255 / 46%)";
  context.setLineDash([17, 15]);
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(0, ground.y + 90);
  context.lineTo(skatepark.width, ground.y + 90);
  context.stroke();
  context.setLineDash([]);

  context.strokeStyle = "rgb(94 126 121 / 19%)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, ground.y + 126);
  context.lineTo(skatepark.width, ground.y + 126);
  context.stroke();

  context.fillStyle = "rgb(87 111 111 / 30%)";
  for (const [x, y] of GROUND_BOLTS) {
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

function drawPlatform(platform, color) {
  context.fillStyle = "rgb(47 57 59 / 18%)";
  context.fillRect(platform.x + 4, platform.y + platform.height, platform.width, 12);
  context.fillStyle = "#a9564f";
  context.fillRect(platform.x, platform.y, platform.width, platform.height);
  context.fillStyle = color;
  context.fillRect(platform.x, platform.y, platform.width, 8);
  context.fillStyle = "#fff0b0";
  context.fillRect(platform.x, platform.y, platform.width, 4);
  context.strokeStyle = "#744a4b";
  context.lineWidth = 3;
  context.strokeRect(platform.x, platform.y, platform.width, platform.height);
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

  for (let index = 0; index < skatepark.platforms.length; index += 1) {
    drawPlatform(skatepark.platforms[index], PLATFORM_COLORS[index]);
  }

  drawRamp(skatepark.beginnerRamp, "#eab064");
  for (let index = 0; index < skatepark.ramps.length; index += 1) {
    drawRamp(skatepark.ramps[index], RAMP_COLORS[index]);
  }
}

function drawHalfPipe() {
  const halfPipe = skatepark.halfPipe;
  const centerY = halfPipe.groundY - 5;
  const shadow = context.createRadialGradient(
    halfPipe.x + halfPipe.width / 2,
    halfPipe.groundY,
    14,
    halfPipe.x + halfPipe.width / 2,
    halfPipe.groundY,
    halfPipe.width / 2,
  );
  shadow.addColorStop(0, "rgb(42 57 56 / 24%)");
  shadow.addColorStop(1, "rgb(42 57 56 / 0%)");
  context.fillStyle = shadow;
  context.fillRect(halfPipe.x - 12, halfPipe.topY, halfPipe.width + 24, 48);

  context.beginPath();
  context.moveTo(halfPipe.x, halfPipe.groundY);
  context.lineTo(halfPipe.x, halfPipe.topY);
  context.bezierCurveTo(
    halfPipe.x + halfPipe.width * 0.2,
    centerY,
    halfPipe.x + halfPipe.width * 0.8,
    centerY,
    halfPipe.x + halfPipe.width,
    halfPipe.topY,
  );
  context.lineTo(halfPipe.x + halfPipe.width, halfPipe.groundY);
  context.closePath();
  const surface = context.createLinearGradient(0, halfPipe.topY, 0, halfPipe.groundY);
  surface.addColorStop(0, "#d17a63");
  surface.addColorStop(1, "#a9564f");
  context.fillStyle = surface;
  context.fill();
  context.strokeStyle = "#744a4b";
  context.lineWidth = 4;
  context.stroke();

  context.beginPath();
  context.moveTo(halfPipe.x, halfPipe.topY);
  context.bezierCurveTo(
    halfPipe.x + halfPipe.width * 0.2,
    centerY,
    halfPipe.x + halfPipe.width * 0.8,
    centerY,
    halfPipe.x + halfPipe.width,
    halfPipe.topY,
  );
  context.strokeStyle = "#fff0b0";
  context.lineWidth = 5;
  context.stroke();

  context.fillStyle = "#f5cf72";
  context.fillRect(halfPipe.x - 5, halfPipe.topY - 5, 12, 8);
  context.fillRect(halfPipe.x + halfPipe.width - 7, halfPipe.topY - 5, 12, 8);
}

function drawRails() {
  for (const rail of skatepark.rails) {
    context.fillStyle = "rgb(43 53 53 / 20%)";
    context.beginPath();
    context.ellipse(rail.x + rail.width / 2, rail.baseY + 2, rail.width / 2 + 8, 5, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#52646a";
    context.fillRect(rail.x + 12, rail.y + 5, 7, rail.baseY - rail.y - 5);
    context.fillRect(rail.x + rail.width - 19, rail.y + 5, 7, rail.baseY - rail.y - 5);
    context.fillStyle = "#83939a";
    context.fillRect(rail.x + 9, rail.baseY - 3, 13, 4);
    context.fillRect(rail.x + rail.width - 22, rail.baseY - 3, 13, 4);

    context.lineCap = "round";
    context.strokeStyle = "#344a55";
    context.lineWidth = 11;
    context.beginPath();
    context.moveTo(rail.x, rail.y);
    context.lineTo(rail.x + rail.width, rail.y);
    context.stroke();
    context.strokeStyle = "#d8e0dc";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(rail.x + 2, rail.y - 2);
    context.lineTo(rail.x + rail.width - 2, rail.y - 2);
    context.stroke();
  }
}

function drawStairs() {
  for (const step of skatepark.stairs) {
    context.fillStyle = "#9c6c5a";
    context.fillRect(step.x, step.y, step.width, step.height);
    context.fillStyle = "#e6b278";
    context.fillRect(step.x, step.y, step.width, 5);
    context.strokeStyle = "#714f49";
    context.lineWidth = 2;
    context.strokeRect(step.x, step.y, step.width, step.height);
  }
}

function drawLedges() {
  for (const ledge of skatepark.ledges) {
    context.fillStyle = "rgb(44 56 56 / 18%)";
    context.fillRect(ledge.x + 4, ledge.y + ledge.height, ledge.width, 8);
    context.fillStyle = "#548b89";
    context.fillRect(ledge.x, ledge.y, ledge.width, ledge.height);
    context.fillStyle = "#8ed0ba";
    context.fillRect(ledge.x, ledge.y, ledge.width, 5);
    context.strokeStyle = "#315d62";
    context.lineWidth = 3;
    context.strokeRect(ledge.x, ledge.y, ledge.width, ledge.height);
  }
}

function drawDecorations() {
  context.save();
  context.globalAlpha = 0.68;
  context.strokeStyle = "#69a9a1";
  context.lineWidth = 4;
  context.beginPath();
  context.arc(1110, 665, 34, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(1110, 665, 23, Math.PI * 0.15, Math.PI * 1.82);
  context.stroke();
  context.fillStyle = "#e08063";
  context.font = "800 12px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("SK8", 1110, 665);

  context.strokeStyle = "#ed9e62";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(246, 672);
  context.lineTo(317, 672);
  context.moveTo(260, 682);
  context.lineTo(303, 682);
  context.stroke();
  context.restore();

  context.fillStyle = "#e8c86e";
  for (let x = 20; x < skatepark.width; x += 90) {
    context.fillRect(x, skatepark.height - 8, 42, 3);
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

  for (const offset of PLAYER_WHEELS) {
    context.fillStyle = "#283442";
    context.beginPath();
    context.arc(x + offset, y - 8, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#d6e0d9";
    context.beginPath();
    context.arc(x + offset, y - 8, 2, 0, Math.PI * 2);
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

function renderSceneLayers() {
  drawSky();
  drawClouds();
  drawCityBackground();
  drawDistantStructures();
  drawTrees();
  drawFences();
  drawMiddleGround();
  drawSkateparkGround();
  drawRamps();
  drawHalfPipe();
  drawStairs();
  drawLedges();
  drawRails();
  drawDecorations();
}

function renderGame() {
  context = screenContext;
  clearCanvas();
  context.drawImage(sceneCanvas, 0, 0);
  drawPlayerPlaceholder();
}

function gameLoop() {
  renderGame();
  window.requestAnimationFrame(gameLoop);
}

renderSceneLayers();
context = screenContext;
window.addEventListener("resize", renderGame, { passive: true });
gameLoop();
