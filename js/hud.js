"use strict";

(function registerHud() {
  const PANEL = Object.freeze({ x: 24, y: 22, width: 278, height: 126 });

  function drawRoundedPanel(context) {
    const { x, y, width, height } = PANEL;
    context.beginPath();
    context.moveTo(x + 12, y);
    context.lineTo(x + width - 12, y);
    context.quadraticCurveTo(x + width, y, x + width, y + 12);
    context.lineTo(x + width, y + height - 12);
    context.quadraticCurveTo(x + width, y + height, x + width - 12, y + height);
    context.lineTo(x + 12, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - 12);
    context.lineTo(x, y + 12);
    context.quadraticCurveTo(x, y, x + 12, y);
    context.closePath();
    context.fillStyle = "rgb(16 34 48 / 88%)";
    context.fill();
    context.strokeStyle = "rgb(153 229 227 / 72%)";
    context.lineWidth = 2;
    context.stroke();
  }

  function drawHUD(context) {
    const { state } = window.SkateboardTrick.tricks;
    const statusColor = state.status === "COMPLETED"
      ? "#91e1a3"
      : state.status === "FAILED"
        ? "#ff8b79"
        : state.status === "IN AIR"
          ? "#ffe08a"
          : "#b8d5dc";
    const progress = Math.max(0, Math.min(state.progress, 1));

    context.save();
    drawRoundedPanel(context);
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.font = "700 12px system-ui, sans-serif";
    context.fillStyle = "#a9d8dd";
    context.fillText("TRICK", PANEL.x + 18, PANEL.y + 21);
    context.textAlign = "right";
    context.fillStyle = statusColor;
    context.fillText(state.status, PANEL.x + PANEL.width - 18, PANEL.y + 21);

    context.textAlign = "left";
    context.font = "700 20px system-ui, sans-serif";
    context.fillStyle = "#fff6da";
    context.fillText(state.trickName || "Choose a trick", PANEL.x + 18, PANEL.y + 49);

    context.font = "11px system-ui, sans-serif";
    context.fillStyle = "#b8ccd1";
    context.fillText("Z Ollie   X Kickflip   C Heelflip   V Shove-it", PANEL.x + 18, PANEL.y + 75);

    context.fillStyle = "rgb(220 238 234 / 22%)";
    context.fillRect(PANEL.x + 18, PANEL.y + 94, PANEL.width - 36, 9);
    context.fillStyle = statusColor;
    context.fillRect(PANEL.x + 18, PANEL.y + 94, (PANEL.width - 36) * progress, 9);

    context.font = "10px system-ui, sans-serif";
    context.textAlign = "right";
    context.fillStyle = "#d7e5df";
    context.fillText(`PROGRESS ${Math.round(progress * 100)}%`, PANEL.x + PANEL.width - 18, PANEL.y + 116);
    context.restore();
  }

  window.SkateboardTrick.hud = Object.freeze({ drawHUD });
})();
