"use strict";

(function registerHud() {
  const PANEL = Object.freeze({ x: 24, y: 22, width: 370 });

  function drawRoundedPanel(context, height) {
    const { x, y, width } = PANEL;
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

  function getSequenceLines(context, combo) {
    context.save();
    context.font = "11px system-ui, sans-serif";
    const sequence = combo.tricksPerformed.length
      ? combo.tricksPerformed.join(" + ")
      : "No completed tricks";
    const words = sequence.split(" ");
    const lines = [];
    let line = "";
    const maxWidth = PANEL.width - 36;

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && context.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }

    if (line) {
      lines.push(line);
    }
    context.restore();
    return lines;
  }

  function drawComboEffects(context, player, combo) {
    if (!player) {
      return;
    }
    const score = window.SkateboardTrick.scoring.state;

    if (combo.successEffectActive) {
      const progress = Math.min(
        combo.successEffectElapsed / combo.successEffectDuration,
        1,
      );
      context.save();
      context.globalAlpha = 1 - progress;
      context.strokeStyle = "#75e3bd";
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

    if (combo.textAnimationActive && combo.comboCount > 0) {
      const progress = Math.min(
        combo.textAnimationElapsed / combo.textAnimationDuration,
        1,
      );
      const pulse = 1 + Math.sin(progress * Math.PI * 4) * 0.08;
      context.save();
      context.globalAlpha = 1 - progress;
      context.translate(
        player.positionX,
        player.positionY - player.height - 34 - progress * 18,
      );
      context.scale(pulse, pulse);
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 16px system-ui, sans-serif";
      context.fillStyle = "#ffe08a";
      context.shadowColor = "rgb(16 34 48 / 80%)";
      context.shadowBlur = 5;
      context.fillText(`COMBO x${combo.comboCount}!`, 0, 0);
      context.restore();
    }

    if (score.popupActive) {
      const progress = Math.min(score.popupElapsed / score.popupDuration, 1);
      context.save();
      context.globalAlpha = 1 - progress;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "800 22px system-ui, sans-serif";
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

    if (combo.failureMessageActive) {
      const progress = Math.min(
        combo.failureMessageElapsed / combo.failureMessageDuration,
        1,
      );
      context.save();
      context.globalAlpha = 1 - progress;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "800 17px system-ui, sans-serif";
      context.fillStyle = "#ff8b79";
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

  function drawHUD(context, player) {
    const { state, comboState } = window.SkateboardTrick.tricks;
    const balanceState = window.SkateboardTrick.balance.state;
    const collisionState = window.SkateboardTrick.collision.state;
    const score = window.SkateboardTrick.scoring.getScoreSummary();
    const hasCollisionMessage = collisionState.messageTimeRemaining > 0;
    const displayStatus = balanceState.falling ? "FALLEN" : state.status;
    const statusColor = displayStatus === "COMPLETED"
      ? "#91e1a3"
      : displayStatus === "FAILED" || displayStatus === "FALLEN"
        ? "#ff8b79"
        : displayStatus === "IN AIR"
          ? "#ffe08a"
          : "#b8d5dc";
    const progress = Math.max(0, Math.min(state.progress, 1));
    const balanceValue = Math.max(0, Math.min(balanceState.value, 100));
    const balanceColor = balanceState.falling || balanceValue < 40
      ? "#ff8b79"
      : balanceValue < 70
        ? "#ffd166"
        : "#75d6a5";
    const comboScoreLabel = comboState.successfulLanding
      ? "BANKED SCORE"
      : "POTENTIAL SCORE";
    const sequenceLines = getSequenceLines(context, comboState);
    const sequenceY = PANEL.y + 92;
    const potentialY = sequenceY + sequenceLines.length * 13 + 10;
    const outcomeY = potentialY + 20;
    const targetY = outcomeY + 15;
    const trickPointsY = targetY + 15;
    const bonusLineY = trickPointsY + 15;
    const progressBarY = bonusLineY + (hasCollisionMessage ? 44 : 29);
    const progressTextY = progressBarY + 17;
    const controlsY = progressTextY + 18;
    const balanceY = controlsY + 20;
    const balanceBarY = balanceY + 11;
    const panelHeight = balanceBarY + 19 - PANEL.y;

    context.save();
    drawRoundedPanel(context, panelHeight);
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.font = "700 12px system-ui, sans-serif";
    context.fillStyle = "#a9d8dd";
    context.fillText("TRICK", PANEL.x + 18, PANEL.y + 21);
    context.textAlign = "right";
    context.fillStyle = statusColor;
    context.fillText(displayStatus, PANEL.x + PANEL.width - 18, PANEL.y + 21);

    context.textAlign = "left";
    context.font = "700 20px system-ui, sans-serif";
    context.fillStyle = "#fff6da";
    context.fillText(state.trickName || "Choose a trick", PANEL.x + 18, PANEL.y + 49);

    context.font = "700 12px system-ui, sans-serif";
    context.fillStyle = "#d9eff0";
    context.fillText(`COMBO: ${comboState.comboCount}x`, PANEL.x + 18, PANEL.y + 72);
    context.textAlign = "right";
    context.fillStyle = "#ffe08a";
    context.fillText(`MULTIPLIER: x${comboState.multiplier}`, PANEL.x + PANEL.width - 18, PANEL.y + 72);

    context.textAlign = "left";
    context.font = "11px system-ui, sans-serif";
    context.fillStyle = "#b8ccd1";
    for (let index = 0; index < sequenceLines.length; index += 1) {
      context.fillText(sequenceLines[index], PANEL.x + 18, sequenceY + index * 13);
    }

    context.font = "700 12px system-ui, sans-serif";
    context.fillStyle = "#fff6da";
    context.fillText(
      `${comboScoreLabel}: ${comboState.currentComboScore}`,
      PANEL.x + 18,
      potentialY,
    );
    context.textAlign = "right";
    context.fillStyle = "#d9eff0";
    context.fillText(`TOTAL: ${score.totalScore}`, PANEL.x + PANEL.width - 18, potentialY);

    context.textAlign = "left";
    context.fillText(`LEVEL SCORE: ${score.currentScore}`, PANEL.x + 18, targetY);
    context.textAlign = "right";
    context.fillText(`TARGET: ${score.levelScoreTarget}`, PANEL.x + PANEL.width - 18, targetY);

    context.textAlign = "left";
    context.fillStyle = "#ffe08a";
    context.fillText(`LAST TRICK: ${score.lastTrickPoints}`, PANEL.x + 18, trickPointsY);
    context.textAlign = "right";
    context.fillStyle = "#d9eff0";
    context.fillText(`REMAINING: ${score.pointsRemaining}`, PANEL.x + PANEL.width - 18, trickPointsY);

    context.textAlign = "left";
    context.fillStyle = "#b8ccd1";
    context.fillText(`COMBO BONUS: ${score.comboBonus}`, PANEL.x + 18, bonusLineY);
    context.textAlign = "right";
    context.fillText(`LANDING: ${score.landingBonus}`, PANEL.x + PANEL.width - 18, bonusLineY);

    context.textAlign = "left";
    context.fillText(`BEST LEVEL: ${score.bestLevelScore}`, PANEL.x + 18, bonusLineY + 14);
    context.textAlign = "right";
    context.fillStyle = score.targetReached ? "#91e1a3" : "#b8ccd1";
    context.fillText(
      score.targetReached ? "TARGET REACHED" : `LEVEL ${score.currentLevel}`,
      PANEL.x + PANEL.width - 18,
      bonusLineY + 14,
    );

    context.textAlign = "left";
    context.font = "700 11px system-ui, sans-serif";
    context.fillStyle = comboState.outcome === "SUCCESS"
      ? "#91e1a3"
      : comboState.outcome === "FAILED"
        ? "#ff8b79"
        : "#b8ccd1";
    context.fillText(
      comboState.message || (comboState.active ? "COMBO IN PROGRESS" : "LAND TO BANK SCORE"),
      PANEL.x + 18,
      outcomeY,
    );
    if (hasCollisionMessage) {
      context.fillStyle = "#ff8b79";
      context.fillText(
        collisionState.crashMessage,
        PANEL.x + 18,
        bonusLineY + 29,
      );
    }

    context.fillStyle = "rgb(220 238 234 / 22%)";
    context.fillRect(PANEL.x + 18, progressBarY, PANEL.width - 36, 8);
    context.fillStyle = statusColor;
    context.fillRect(PANEL.x + 18, progressBarY, (PANEL.width - 36) * progress, 8);

    context.font = "10px system-ui, sans-serif";
    context.textAlign = "right";
    context.fillStyle = "#d7e5df";
    context.fillText(`TRICK PROGRESS ${Math.round(progress * 100)}%`, PANEL.x + PANEL.width - 18, progressTextY);

    context.textAlign = "left";
    context.fillStyle = "#b8ccd1";
    context.fillText(
      "A/D Balance   Z Ollie   X Kickflip   C Heelflip   V Shove-it",
      PANEL.x + 18,
      controlsY,
    );

    context.font = "700 11px system-ui, sans-serif";
    context.fillStyle = "#d9eff0";
    context.fillText("BALANCE", PANEL.x + 18, balanceY);
    context.textAlign = "right";
    context.fillStyle = balanceColor;
    context.fillText(
      balanceState.falling
        ? `${Math.round(balanceValue)}% FALLEN`
        : `${Math.round(balanceValue)}% ${balanceState.condition}`,
      PANEL.x + PANEL.width - 18,
      balanceY,
    );
    context.fillStyle = "rgb(220 238 234 / 22%)";
    context.fillRect(PANEL.x + 18, balanceBarY, PANEL.width - 36, 8);
    context.fillStyle = balanceColor;
    context.fillRect(
      PANEL.x + 18,
      balanceBarY,
      (PANEL.width - 36) * (balanceValue / 100),
      8,
    );
    const balanceBarX = PANEL.x + 18;
    const balanceBarWidth = PANEL.width - 36;
    context.fillStyle = "rgb(16 34 48 / 80%)";
    context.fillRect(balanceBarX + balanceBarWidth * 0.4, balanceBarY, 2, 8);
    context.fillRect(balanceBarX + balanceBarWidth * 0.7, balanceBarY, 2, 8);
    const leanMarkerX = balanceBarX +
      balanceBarWidth * (0.5 + balanceState.lean / 200);
    context.fillStyle = "#102230";
    context.fillRect(leanMarkerX - 2, balanceBarY - 2, 4, 12);
    context.strokeStyle = "#fff6da";
    context.lineWidth = 1;
    context.strokeRect(leanMarkerX - 2, balanceBarY - 2, 4, 12);
    context.restore();
    drawComboEffects(context, player, comboState);
  }

  window.SkateboardTrick.hud = Object.freeze({ drawHUD });
})();
