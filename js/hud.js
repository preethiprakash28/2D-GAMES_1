"use strict";

(function registerHud() {
  const { gameState, levels } = window.SkateboardTrick;
  const COLORS = Object.freeze({
    panel: "rgb(16 34 48 / 88%)",
    panelBorder: "rgb(153 229 227 / 72%)",
    text: "#fff6da",
    muted: "#b8ccd1",
    teal: "#a9d8dd",
    green: "#75d6a5",
    yellow: "#ffd166",
    red: "#ff6978",
    gold: "#ffe08a",
  });
  const PANELS = Object.freeze({
    level: Object.freeze({ x: 18, y: 18, width: 300, height: 90 }),
    score: Object.freeze({ x: 334, y: 18, width: 612, height: 90 }),
    balance: Object.freeze({ x: 962, y: 18, width: 300, height: 90 }),
    trick: Object.freeze({ x: 18, y: 608, width: 285, height: 94 }),
    combo: Object.freeze({ x: 319, y: 608, width: 626, height: 94 }),
    controls: Object.freeze({ x: 961, y: 608, width: 301, height: 94 }),
  });
  let displayedBalance = window.SkateboardTrick.balance.state.value;

  function getUiScale(context) {
    const displayWidth = context.canvas.clientWidth || context.canvas.width;
    return Math.max(1, Math.min(1.3, context.canvas.width / displayWidth));
  }

  function setFont(context, size, weight = 500, scale = 1) {
    context.font = `${weight} ${size * scale}px system-ui, sans-serif`;
  }

  function roundedRectPath(context, x, y, width, height, radius) {
    const corner = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + corner, y);
    context.lineTo(x + width - corner, y);
    context.quadraticCurveTo(x + width, y, x + width, y + corner);
    context.lineTo(x + width, y + height - corner);
    context.quadraticCurveTo(
      x + width,
      y + height,
      x + width - corner,
      y + height,
    );
    context.lineTo(x + corner, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - corner);
    context.lineTo(x, y + corner);
    context.quadraticCurveTo(x, y, x + corner, y);
    context.closePath();
  }

  function drawPanel(context, panel, accent = COLORS.teal) {
    context.save();
    context.shadowColor = "rgb(5 18 28 / 36%)";
    context.shadowBlur = 10;
    context.shadowOffsetY = 3;
    roundedRectPath(
      context,
      panel.x,
      panel.y,
      panel.width,
      panel.height,
      13,
    );
    context.fillStyle = COLORS.panel;
    context.fill();
    context.shadowColor = "transparent";
    context.shadowBlur = 0;
    context.shadowOffsetY = 0;
    context.strokeStyle = COLORS.panelBorder;
    context.lineWidth = 1.5;
    context.stroke();
    roundedRectPath(
      context,
      panel.x + 2,
      panel.y + 13,
      4,
      panel.height - 26,
      2,
    );
    context.fillStyle = accent;
    context.fill();
    context.restore();
  }

  function drawPill(context, label, x, y, width, height, color, scale) {
    context.save();
    roundedRectPath(context, x, y, width, height, height / 2);
    context.fillStyle = "rgb(255 255 255 / 8%)";
    context.fill();
    context.strokeStyle = color;
    context.lineWidth = 1.2;
    context.stroke();
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    setFont(context, 10, 800, scale);
    context.fillText(label, x + width / 2, y + height / 2, width - 12);
    context.restore();
  }

  function drawFittedText(context, text, x, y, maxWidth, align = "left") {
    const original = String(text);
    let fitted = original;
    while (fitted.length > 0 && context.measureText(fitted).width > maxWidth) {
      fitted = fitted.slice(0, -1);
    }
    if (
      fitted !== original &&
      context.measureText(`${fitted}...`).width <= maxWidth
    ) {
      fitted = `${fitted}...`;
    }
    context.textAlign = align;
    context.fillText(fitted, x, y, maxWidth);
  }

  function drawMeter(context, x, y, width, height, progress, color) {
    const clampedProgress = Math.max(0, Math.min(progress, 1));
    roundedRectPath(context, x, y, width, height, height / 2);
    context.fillStyle = "rgb(4 17 26 / 72%)";
    context.fill();
    if (clampedProgress <= 0) {
      return;
    }

    const fillWidth = Math.max(height, width * clampedProgress);
    roundedRectPath(context, x, y, Math.min(fillWidth, width), height, height / 2);
    context.fillStyle = color;
    context.fill();
  }

  function getGameStatus(player, score, tricks, balance) {
    if (gameState.status === "paused") {
      return "PAUSED";
    }
    if (gameState.status === "level_completed") {
      return "LEVEL COMPLETED";
    }
    if (gameState.status === "level_failed") {
      return "LEVEL FAILED";
    }
    if (player.fallen || balance.falling) {
      return "FALLING";
    }
    if (tricks.state.active) {
      return "TRICK ACTIVE";
    }
    if (player.grounded && player.landingTime > 0) {
      return "LANDED";
    }
    if (!player.grounded) {
      return player.verticalVelocity < 0 ? "JUMPING" : "IN AIR";
    }
    return Math.abs(player.speed) > 1 ? "RIDING" : "READY";
  }

  function getStatusColor(status) {
    if (status === "FALLING" || status === "LEVEL FAILED") {
      return COLORS.red;
    }
    if (status === "LEVEL COMPLETED" || status === "LANDED") {
      return COLORS.green;
    }
    if (status === "TRICK ACTIVE" || status === "JUMPING" || status === "IN AIR") {
      return COLORS.gold;
    }
    if (status === "PAUSED") {
      return COLORS.yellow;
    }
    return COLORS.teal;
  }

  function drawLevelInfo(context, scale) {
    const panel = PANELS.level;
    const level = levels.getLevelDefinition(gameState.currentLevel);
    drawPanel(context, panel, "#ff9d68");
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.fillStyle = COLORS.gold;
    setFont(context, 15, 900, scale);
    context.fillText("SKATEBOARD TRICK", panel.x + 18, panel.y + 31);
    context.fillStyle = COLORS.text;
    setFont(context, 12, 700, scale);
    drawFittedText(
      context,
      `LEVEL ${String(level.id).padStart(2, "0")}  |  ${level.name}`,
      panel.x + 18,
      panel.y + 61,
      panel.width - 36,
    );
  }

  function drawGameStatus(context, status, scale) {
    const panel = PANELS.score;
    const color = getStatusColor(status);
    drawPill(
      context,
      status,
      panel.x + panel.width - 164,
      panel.y + 8,
      146,
      23,
      color,
      scale,
    );
  }

  function drawScorePanel(context, score, status, scale) {
    const panel = PANELS.score;
    const progress = score.levelScoreTarget > 0
      ? score.currentScore / score.levelScoreTarget
      : 0;
    drawPanel(context, panel, COLORS.green);

    context.textBaseline = "middle";
    context.textAlign = "left";
    context.fillStyle = COLORS.muted;
    setFont(context, 10, 700, scale);
    context.fillText("CURRENT SCORE", panel.x + 18, panel.y + 17);
    context.fillStyle = COLORS.text;
    setFont(context, 23, 900, scale);
    context.fillText(String(score.currentScore), panel.x + 18, panel.y + 42);

    context.textAlign = "right";
    context.fillStyle = COLORS.muted;
    setFont(context, 11, 700, scale);
    context.fillText(
      `TARGET ${score.levelScoreTarget}`,
      panel.x + 222,
      panel.y + 23,
    );
    context.textAlign = "left";
    context.fillText(`TOTAL ${score.totalScore}`, panel.x + 222, panel.y + 45);
    drawGameStatus(context, status, scale);

    const barX = panel.x + 18;
    const barY = panel.y + 59;
    const barWidth = panel.width - 36;
    drawMeter(context, barX, barY, barWidth, 9, progress, COLORS.green);
    context.textAlign = "left";
    context.fillStyle = COLORS.muted;
    setFont(context, 9, 650, scale);
    context.fillText(
      score.targetReached
        ? "LEVEL TARGET REACHED"
        : `${score.pointsRemaining} POINTS TO TARGET`,
      panel.x + 18,
      panel.y + 80,
    );
    context.textAlign = "right";
    context.fillText(
      `BEST ${score.bestLevelScore}`,
      panel.x + panel.width - 18,
      panel.y + 80,
    );
  }

  function drawLevelObjectives(context, scale) {
    const attempt = levels.getLevelAttempt(gameState.currentLevel);
    if (attempt.status === "INACTIVE") {
      return;
    }

    const panel = { x: 437, y: 118, width: 406, height: 112 };
    let completeCount = 0;
    for (const objective of attempt.objectives) {
      if (objective.completed) {
        completeCount += 1;
      }
    }
    drawPanel(context, panel, COLORS.gold);
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.fillStyle = COLORS.gold;
    setFont(context, 11, 900, scale);
    context.fillText(
      `LEVEL ${String(gameState.currentLevel).padStart(2, "0")} OBJECTIVES  ${completeCount}/${attempt.objectives.length}`,
      panel.x + 16,
      panel.y + 16,
    );
    attempt.objectives.forEach((objective, index) => {
      const y = panel.y + 34 + index * 14;
      context.fillStyle = objective.completed ? COLORS.green : COLORS.muted;
      setFont(context, 8, 900, scale);
      context.fillText(objective.completed ? "DONE" : "TODO", panel.x + 16, y);
      context.fillStyle = objective.completed ? COLORS.text : COLORS.muted;
      setFont(context, 9, objective.completed ? 750 : 600, scale);
      context.textAlign = "left";
      context.fillText(
        objective.description,
        panel.x + 59,
        y,
        panel.width - 75,
      );
    });
  }

  function getBalanceColor(value, falling) {
    if (falling || value <= 0 || value < 40) {
      return COLORS.red;
    }
    if (value < 70) {
      return COLORS.yellow;
    }
    return COLORS.green;
  }

  function drawBalanceMeter(context, balance, scale) {
    const panel = PANELS.balance;
    const actualValue = Math.max(0, Math.min(balance.value, 100));
    const color = getBalanceColor(actualValue, balance.falling);
    const condition = balance.falling
      ? "FALLEN"
      : actualValue <= 0
        ? "CRITICAL"
        : balance.condition;
    drawPanel(context, panel, color);
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.fillStyle = COLORS.text;
    setFont(context, 12, 800, scale);
    context.fillText("BALANCE", panel.x + 18, panel.y + 23);
    context.textAlign = "right";
    context.fillStyle = color;
    setFont(context, 17, 900, scale);
    context.fillText(`${Math.round(displayedBalance)}%`, panel.x + panel.width - 18, panel.y + 23);

    drawMeter(
      context,
      panel.x + 18,
      panel.y + 41,
      panel.width - 36,
      13,
      displayedBalance / 100,
      color,
    );
    context.textAlign = "left";
    context.fillStyle = COLORS.muted;
    setFont(context, 10, 700, scale);
    context.fillText("CONDITION", panel.x + 18, panel.y + 72);
    context.textAlign = "right";
    context.fillStyle = color;
    context.fillText(condition, panel.x + panel.width - 18, panel.y + 72);
  }

  function getTrickStatus(player, trickState) {
    if (player.fallen) {
      return "FAILED";
    }
    if (trickState.active) {
      return "ACTIVE";
    }
    if (trickState.failed) {
      return "FAILED";
    }
    if (trickState.completed) {
      return "COMPLETED";
    }
    return player.grounded ? "READY" : "IN AIR";
  }

  function drawTrickInfo(context, player, trickState, score, scale) {
    const panel = PANELS.trick;
    const status = getTrickStatus(player, trickState);
    const statusColor = status === "FAILED"
      ? COLORS.red
      : status === "COMPLETED"
        ? COLORS.green
        : status === "ACTIVE"
          ? COLORS.gold
          : COLORS.teal;
    drawPanel(context, panel, "#f18f62");
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.fillStyle = COLORS.muted;
    setFont(context, 10, 750, scale);
    context.fillText("CURRENT TRICK", panel.x + 18, panel.y + 18);
    context.fillStyle = COLORS.text;
    setFont(context, 16, 850, scale);
    drawFittedText(
      context,
      trickState.trickName || "No trick yet",
      panel.x + 18,
      panel.y + 47,
      panel.width - 125,
    );
    drawPill(
      context,
      status,
      panel.x + panel.width - 94,
      panel.y + 36,
      76,
      22,
      statusColor,
      scale,
    );
    context.textAlign = "left";
    context.fillStyle = COLORS.gold;
    setFont(context, 9, 700, scale);
    context.fillText(
      `LAST TRICK: ${score.lastTrickPoints}`,
      panel.x + 18,
      panel.y + 79,
    );
  }

  function getComboSequence(comboState) {
    return comboState.tricksPerformed.length
      ? comboState.tricksPerformed.join(" + ")
      : "No tricks yet";
  }

  function drawComboInfo(context, comboState, score, scale) {
    const panel = PANELS.combo;
    const comboScore = comboState.failed ? 0 : comboState.currentComboScore;
    const scoreLabel = comboState.active
      ? "POTENTIAL"
      : comboState.successfulLanding
        ? "LANDED"
        : "COMBO";
    drawPanel(context, panel, COLORS.gold);
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.fillStyle = COLORS.gold;
    setFont(context, 12, 900, scale);
    context.fillText(`COMBO ${comboState.comboCount}`, panel.x + 18, panel.y + 18);
    context.textAlign = "right";
    context.fillStyle = COLORS.text;
    context.fillText(
      `MULTIPLIER x${comboState.multiplier}`,
      panel.x + panel.width - 18,
      panel.y + 18,
    );

    context.textAlign = "left";
    context.fillStyle = COLORS.text;
    setFont(context, 11, 650, scale);
    drawFittedText(
      context,
      getComboSequence(comboState),
      panel.x + 18,
      panel.y + 41,
      panel.width - 36,
    );

    context.textAlign = "left";
    context.fillStyle = COLORS.muted;
    setFont(context, 10, 700, scale);
    context.fillText(`${scoreLabel} SCORE`, panel.x + 18, panel.y + 62);
    context.textAlign = "right";
    context.fillStyle = comboState.failed ? COLORS.red : COLORS.green;
    setFont(context, 13, 900, scale);
    context.fillText(String(comboScore), panel.x + panel.width - 18, panel.y + 62);
    context.textAlign = "left";
    context.fillStyle = COLORS.muted;
    setFont(context, 9, 650, scale);
    drawFittedText(
      context,
      `TRICK SCORE ${score.trickScore}  |  COMBO BONUS ${score.comboBonus}`,
      panel.x + 18,
      panel.y + 82,
      panel.width - 36,
    );
  }

  function drawPauseIndicator(context, collisionState, gameStatus, score, scale) {
    const panel = PANELS.controls;
    const paused = gameStatus === "PAUSED";
    drawPanel(context, panel, paused ? COLORS.yellow : COLORS.teal);
    drawPill(
      context,
      paused ? "PAUSED" : "P  PAUSE",
      panel.x + 18,
      panel.y + 8,
      86,
      20,
      paused ? COLORS.yellow : COLORS.teal,
      scale,
    );

    const hasCrash = collisionState.messageTimeRemaining > 0;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillStyle = hasCrash ? COLORS.red : COLORS.muted;
    setFont(context, 9, 700, scale);
    if (hasCrash) {
      drawFittedText(
        context,
        collisionState.crashMessage,
        panel.x + 116,
        panel.y + 18,
        panel.width - 134,
      );
    }

    context.fillStyle = COLORS.text;
    setFont(context, 9, 600, scale);
    const firstControlY = hasCrash ? panel.y + 45 : panel.y + 40;
    const secondControlY = hasCrash ? panel.y + 61 : panel.y + 56;
    drawFittedText(
      context,
      "ARROWS Ride  |  SPACE Jump  |  SHIFT Boost",
      panel.x + 18,
      firstControlY,
      panel.width - 36,
    );
    context.fillStyle = COLORS.gold;
    setFont(context, 9, 700, scale);
    context.fillText(
      `LANDING BONUS: ${score.landingBonus}`,
      panel.x + 18,
      panel.y + 80,
    );
    drawFittedText(
      context,
      "A/D Balance  |  Z/X/C/V/B Tricks  |  R Reset",
      panel.x + 18,
      secondControlY,
      panel.width - 36,
    );
  }

  function drawComboEffects(context, player, comboState) {
    if (comboState.successEffectActive) {
      const progress = Math.min(
        comboState.successEffectElapsed / comboState.successEffectDuration,
        1,
      );
      context.save();
      context.globalAlpha = 1 - progress;
      context.strokeStyle = COLORS.green;
      context.lineWidth = 5 * (1 - progress) + 1;
      context.beginPath();
      context.ellipse(
        player.positionX,
        player.positionY - 18,
        24 + progress * 76,
        10 + progress * 22,
        0,
        0,
        Math.PI * 2,
      );
      context.stroke();
      context.restore();
    }

    if (comboState.textAnimationActive && comboState.comboCount > 0) {
      const progress = Math.min(
        comboState.textAnimationElapsed / comboState.textAnimationDuration,
        1,
      );
      context.save();
      context.globalAlpha = 1 - progress;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "800 16px system-ui, sans-serif";
      context.fillStyle = COLORS.gold;
      context.shadowColor = "rgb(16 34 48 / 80%)";
      context.shadowBlur = 5;
      context.fillText(
        `COMBO x${comboState.comboCount}!`,
        player.positionX,
        player.positionY - player.height - 34 - progress * 18,
      );
      context.restore();
    }

    const score = window.SkateboardTrick.scoring.state;
    if (score.popupActive) {
      const progress = Math.min(score.popupElapsed / score.popupDuration, 1);
      context.save();
      context.globalAlpha = 1 - progress;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "900 22px system-ui, sans-serif";
      context.fillStyle = "#9df2c1";
      context.shadowColor = "rgb(16 34 48 / 85%)";
      context.shadowBlur = 6;
      context.fillText(
        `+${score.popupPoints}`,
        player.positionX,
        player.positionY - player.height - 48 - progress * 48,
      );
      context.restore();
    }

    if (comboState.failureMessageActive) {
      const progress = Math.min(
        comboState.failureMessageElapsed / comboState.failureMessageDuration,
        1,
      );
      context.save();
      context.globalAlpha = 1 - progress;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "800 17px system-ui, sans-serif";
      context.fillStyle = COLORS.red;
      context.shadowColor = "rgb(16 34 48 / 85%)";
      context.shadowBlur = 6;
      context.fillText(
        "COMBO FAILED",
        player.positionX,
        player.positionY - player.height - 38 - progress * 24,
      );
      context.restore();
    }
  }

  function updateHUD(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("HUD delta time must be a non-negative number.");
    }

    const targetBalance = window.SkateboardTrick.balance.state.value;
    const smoothing = 1 - Math.exp(-12 * deltaTime);
    displayedBalance += (targetBalance - displayedBalance) * smoothing;
    if (Math.abs(targetBalance - displayedBalance) < 0.05) {
      displayedBalance = targetBalance;
    }
  }

  function drawHUD(context, player) {
    const { state: trickState, comboState } = window.SkateboardTrick.tricks;
    const balanceState = window.SkateboardTrick.balance.state;
    const collisionState = window.SkateboardTrick.collision.state;
    const score = window.SkateboardTrick.scoring.getScoreSummary();
    const uiScale = getUiScale(context);
    const gameStatus = getGameStatus(
      player,
      score,
      { state: trickState },
      balanceState,
    );

    drawLevelInfo(context, uiScale);
    drawScorePanel(context, score, gameStatus, uiScale);
    drawBalanceMeter(context, balanceState, uiScale);
    drawLevelObjectives(context, uiScale);
    drawTrickInfo(context, player, trickState, score, uiScale);
    drawComboInfo(context, comboState, score, uiScale);
    drawPauseIndicator(context, collisionState, gameStatus, score, uiScale);
    drawComboEffects(context, player, comboState);
  }

  window.SkateboardTrick.hud = Object.freeze({
    drawBalanceMeter,
    drawComboInfo,
    drawGameStatus,
    drawHUD,
    drawLevelInfo,
    drawPauseIndicator,
    drawScorePanel,
    drawTrickInfo,
    updateHUD,
  });
})();
