"use strict";

const {
  gameState,
  skatepark,
  playerRenderer,
  input,
  tricks,
  hud,
  menu,
  levels,
  effects,
  updateGame,
} = window.SkateboardTrick;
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
const FINAL_BUILDING_COLORS = ["#302d63", "#39346e", "#494080", "#36336c"];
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

function clearCanvas() {
  context.clearRect(0, 0, skatepark.width, skatepark.height);
}

function drawSky() {
  const { environment } = levels.getLevelDefinition(gameState.currentLevel);
  const sky = context.createLinearGradient(0, 0, 0, skatepark.ground.y);
  sky.addColorStop(0, environment.skyTop);
  sky.addColorStop(0.52, environment.horizon);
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
  for (let index = 0; index < CLOUDS.length; index += 1) {
    const cloud = CLOUDS[index];
    const x = (cloud.x + effects.getCloudOffset(index) + 70) % 1420 - 70;
    drawCloud(x, cloud.y, cloud.scale);
  }
}

function drawCityBackground() {
  const { environment } = levels.getLevelDefinition(gameState.currentLevel);
  context.fillStyle = environment.horizon;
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

  context.fillStyle = environment.groundBottom;
  context.beginPath();
  context.moveTo(0, 435);
  context.quadraticCurveTo(210, 385, 400, 433);
  context.quadraticCurveTo(630, 472, 840, 420);
  context.quadraticCurveTo(1080, 375, 1280, 438);
  context.lineTo(1280, 500);
  context.lineTo(0, 500);
  context.closePath();
  context.fill();

  for (let index = 0; index < CITY_BUILDINGS.length; index += 1) {
    const building = CITY_BUILDINGS[index];
    const top = 475 - building.height;
    context.fillStyle = gameState.currentLevel === 5
      ? FINAL_BUILDING_COLORS[index % FINAL_BUILDING_COLORS.length]
      : building.color;
    context.fillRect(building.x, top, building.width, building.height);
    context.fillStyle = gameState.currentLevel === 5
      ? "rgb(255 230 150 / 72%)"
      : "rgb(226 244 234 / 48%)";

    for (let windowX = building.x + 12; windowX < building.x + building.width - 8; windowX += 22) {
      for (let windowY = top + 16; windowY < 460; windowY += 26) {
        context.fillRect(windowX, windowY, 8, 10);
      }
    }

    context.fillStyle = gameState.currentLevel === 5
      ? "rgb(15 19 57 / 24%)"
      : "rgb(41 70 82 / 12%)";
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

  const isFinalLevel = gameState.currentLevel === 5;
  context.fillStyle = isFinalLevel ? "#53dccc" : "#d3a85e";
  context.fillRect(70, 432, 150, 26);
  context.fillStyle = isFinalLevel ? "#282653" : "#4f6b6b";
  context.fillRect(70, 432, 150, 4);
  context.font = "700 12px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#fff8d8";
  context.fillText(isFinalLevel ? "ULTIMATE PARK" : "RIVERFRONT PARK", 145, 446);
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
  const isFinalLevel = gameState.currentLevel === 5;
  const fenceTop = 458;
  const fenceBottom = 505;
  context.strokeStyle = isFinalLevel ? "#453d87" : "#41676a";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(0, fenceTop);
  context.lineTo(skatepark.width, fenceTop);
  context.moveTo(0, fenceBottom);
  context.lineTo(skatepark.width, fenceBottom);
  context.stroke();

  context.strokeStyle = isFinalLevel
    ? "rgb(119 102 221 / 58%)"
    : "rgb(63 104 104 / 48%)";
  context.lineWidth = 2;
  for (let x = 25; x <= skatepark.width; x += 29) {
    context.beginPath();
    context.moveTo(x, fenceTop + 4);
    context.lineTo(x, fenceBottom - 2);
    context.stroke();
  }

  context.fillStyle = isFinalLevel ? "#50e8df" : "#f3ca69";
  context.fillRect(0, fenceTop - 5, skatepark.width, 4);
  context.fillStyle = "rgb(255 255 255 / 40%)";
  context.fillRect(0, fenceBottom - 2, skatepark.width, 2);
}

function drawStreetlight(x, top) {
  const isFinalLevel = gameState.currentLevel === 5;
  context.fillStyle = isFinalLevel ? "#36336c" : "#3e6668";
  context.fillRect(x - 4, top + 22, 8, 505 - (top + 22));
  context.fillStyle = isFinalLevel ? "#554c9a" : "#55797a";
  context.fillRect(x - 8, 501, 16, 5);

  context.strokeStyle = isFinalLevel ? "#36336c" : "#3e6668";
  context.lineWidth = 7;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(x, top + 25);
  context.lineTo(x, top + 8);
  context.lineTo(x + 23, top + 8);
  context.stroke();

  context.fillStyle = isFinalLevel ? "#73fff0" : "#ffe59a";
  context.beginPath();
  context.ellipse(x + 25, top + 12, 19, 9, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = isFinalLevel
    ? "rgb(90 238 226 / 28%)"
    : "rgb(255 231 148 / 22%)";
  context.beginPath();
  context.ellipse(x + 25, top + 25, 29, 13, 0, 0, Math.PI * 2);
  context.fill();
}

function drawMiddleGround() {
  const isFinalLevel = gameState.currentLevel === 5;
  for (const light of STREETLIGHTS) {
    drawStreetlight(light.x, light.top);
  }

  context.save();
  context.shadowColor = isFinalLevel ? "rgb(80 232 223 / 70%)" : "transparent";
  context.shadowBlur = isFinalLevel ? 18 : 0;
  context.fillStyle = isFinalLevel ? "#27244e" : "#344f5a";
  context.fillRect(515, 402, 250, 49);
  context.fillStyle = isFinalLevel ? "#50e8df" : "#f4c95d";
  context.fillRect(515, 402, 250, 6);
  context.fillStyle = isFinalLevel ? "#f24f88" : "#83c9bb";
  context.fillRect(527, 414, 5, 25);
  context.fillRect(748, 414, 5, 25);
  context.font = "800 20px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#f8fafc";
  context.fillText(isFinalLevel ? "ULTIMATE ARENA" : "SKATE ZONE", 640, 430);
  context.font = "600 9px system-ui, sans-serif";
  context.fillStyle = isFinalLevel ? "#bafcf5" : "#b8d7ce";
  context.fillText(
    isFinalLevel ? "FINAL RUN / RIDE TO WIN" : "RIDE / CREATE / REPEAT",
    640,
    444,
  );
  context.restore();
}

function drawSkateparkGround() {
  const ground = skatepark.ground;
  const { environment } = levels.getLevelDefinition(gameState.currentLevel);
  const concrete = context.createLinearGradient(0, ground.y, 0, skatepark.height);
  concrete.addColorStop(0, environment.groundTop);
  concrete.addColorStop(0.48, environment.groundBottom);
  concrete.addColorStop(1, environment.groundBottom);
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

function drawConfiguredLevelGeometry(level) {
  const { collision: collisionData, environment } = level;

  for (const platform of collisionData.platforms) {
    drawPlatform({ ...platform, height: 24 }, environment.platform);
  }
  for (const ramp of collisionData.ramps) {
    context.fillStyle = "rgb(36 57 59 / 18%)";
    context.beginPath();
    context.ellipse(
      (ramp.start.x + ramp.end.x) / 2,
      skatepark.ground.y + 4,
      Math.abs(ramp.end.x - ramp.start.x) / 2 + 15,
      8,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();
    drawRamp({ ...ramp, thickness: 28 }, environment.ramp);
  }
  for (const obstacle of collisionData.obstacles) {
    const color = obstacle.dangerous ? environment.obstacle : "#74b9a2";
    if (obstacle.type === "rail") {
      const supportBottom = Math.min(
        skatepark.ground.y,
        obstacle.y + obstacle.height + 24,
      );
      context.fillStyle = environment.obstacle;
      context.fillRect(obstacle.x + 7, obstacle.y + obstacle.height, 5, supportBottom - obstacle.y);
      context.fillRect(
        obstacle.x + obstacle.width - 12,
        obstacle.y + obstacle.height,
        5,
        supportBottom - obstacle.y,
      );
      context.lineCap = "round";
      context.strokeStyle = color;
      context.lineWidth = Math.max(6, obstacle.height);
      context.beginPath();
      context.moveTo(obstacle.x, obstacle.y + obstacle.height / 2);
      context.lineTo(obstacle.x + obstacle.width, obstacle.y + obstacle.height / 2);
      context.stroke();
      context.strokeStyle = "#e7eee0";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(obstacle.x + 3, obstacle.y + 1);
      context.lineTo(obstacle.x + obstacle.width - 3, obstacle.y + 1);
      context.stroke();
      continue;
    }

    context.fillStyle = color;
    context.fillRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      obstacle.height,
    );
    context.fillStyle = "rgb(255 240 176 / 78%)";
    context.fillRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      Math.min(5, obstacle.height),
    );
    context.strokeStyle = environment.obstacle;
    context.lineWidth = 2;
    context.strokeRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      obstacle.height,
    );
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

function renderSceneLayers() {
  const level = levels.getLevelDefinition(gameState.currentLevel);
  drawSky();
  drawCityBackground();
  drawDistantStructures();
  drawTrees();
  drawFences();
  drawMiddleGround();
  drawSkateparkGround();
  drawConfiguredLevelGeometry(level);
  drawDecorations();
}

let renderedLevelId = null;

function renderGame() {
  if (renderedLevelId !== gameState.currentLevel) {
    context = sceneContext;
    clearCanvas();
    renderSceneLayers();
    renderedLevelId = gameState.currentLevel;
  }
  context = screenContext;
  clearCanvas();
  context.drawImage(sceneCanvas, 0, 0);
  drawClouds();
  if (
    menu.state.currentScreen === "GAMEPLAY" ||
    menu.state.currentScreen === "PAUSED" ||
    menu.state.currentScreen === "LEVEL_COMPLETED" ||
    menu.state.currentScreen === "GAME_OVER" ||
    menu.state.currentScreen === "FINAL_VICTORY"
  ) {
    tricks.drawTrick(context, playerRenderer, gameState.player);
    hud.drawHUD(context, gameState.player);
  }
  effects.draw(context);
  if (menu.state.currentScreen !== "GAMEPLAY") {
    menu.drawMenu(context, playerRenderer, gameState.player);
  }
  effects.drawScreenEffects(context, menu.state.currentScreen);
}

let previousFrameTime = null;

function gameLoop(timestamp) {
  const deltaTime = previousFrameTime === null
    ? 0
    : Math.min(Math.max((timestamp - previousFrameTime) / 1000, 0), 0.05);
  previousFrameTime = timestamp;

  updateGame(deltaTime);
  menu.updateMenu(deltaTime);
  if (menu.state.currentScreen === "FINAL_VICTORY") {
    playerRenderer.updatePlayerAnimation(
      gameState.player,
      input.getState(),
      deltaTime,
      tricks.state,
      menu.state.currentScreen,
    );
  }
  effects.update(
    deltaTime,
    menu.state.currentScreen,
    gameState.player,
    tricks.state,
  );
  renderGame();
  window.requestAnimationFrame(gameLoop);
}

renderSceneLayers();
renderedLevelId = gameState.currentLevel;
context = screenContext;
menu.initializeMenu(canvas);
input.initializeInput();
window.addEventListener("resize", renderGame, { passive: true });
window.requestAnimationFrame(gameLoop);
