"use strict";

function initializeGame() {
  const canvas = document.getElementById("gameCanvas");

  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Required canvas element "#gameCanvas" was not found.');
  }

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not initialize the 2D canvas rendering context.");
  }

  context.fillStyle = "#18283a";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#203b50";
  context.fillRect(0, canvas.height * 0.68, canvas.width, canvas.height * 0.32);

  context.strokeStyle = "#38bdf8";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(0, canvas.height * 0.68);
  context.lineTo(canvas.width, canvas.height * 0.68);
  context.stroke();
}

initializeGame();
