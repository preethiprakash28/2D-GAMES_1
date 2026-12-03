"use strict";

(function registerMenu() {
  const {
    gameState,
    levels,
    scoring,
    playerController,
    balance,
    collision,
    tricks,
    input,
    audio,
    effects,
  } = window.SkateboardTrick;
  const SCREEN_STATUS = Object.freeze({
    MAIN_MENU: "main_menu",
    LEVEL_SELECT: "level_select",
    HOW_TO_PLAY: "how_to_play",
    SETTINGS: "settings",
    GAMEPLAY: "running",
    PAUSED: "paused",
    GAME_OVER: "game_over",
    LEVEL_COMPLETED: "level_completed",
    FINAL_VICTORY: "final_victory",
  });
  const SCREENS = new Set(Object.keys(SCREEN_STATUS));
  const menuState = {
    currentScreen: "MAIN_MENU",
    elapsedTime: 0,
    hoveredButtonId: null,
    focusedButtonId: null,
    pressedButtonTime: 0,
    notice: "",
    resetConfirmationOpen: false,
    settingsReturnScreen: "MAIN_MENU",
    completionNotice: "",
    transitionElapsed: 1,
  };
  const publicState = Object.freeze({
    get currentScreen() {
      return menuState.currentScreen;
    },
    get unlockedLevel() {
      return levels.getProgress().unlockedLevel;
    },
    get completedLevels() {
      return levels.getProgress().completedLevels;
    },
    get selectedLevel() {
      return levels.getProgress().selectedLevel;
    },
    get bestScores() {
      return levels.getProgress().bestScores;
    },
    get gameCompleted() {
      return levels.isGameCompleted();
    },
    get settings() {
      return audio.getSettings();
    },
  });
  const hoverProgress = new Map();
  let canvas = null;
  let buttons = [];
  let initialized = false;

  if (levels.count !== 5 || levels.definitions.length !== 5) {
    throw new Error("The main menu requires exactly five configured levels.");
  }

  function roundedRect(context, x, y, width, height, radius) {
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

  function drawPanel(context, x, y, width, height, accent = "#ffd166") {
    context.save();
    context.shadowColor = "rgb(7 20 30 / 42%)";
    context.shadowBlur = 18;
    context.shadowOffsetY = 7;
    roundedRect(context, x, y, width, height, 24);
    context.fillStyle = "rgb(17 43 57 / 92%)";
    context.fill();
    context.shadowColor = "transparent";
    context.shadowBlur = 0;
    context.shadowOffsetY = 0;
    context.lineWidth = 2;
    context.strokeStyle = "rgb(202 239 223 / 70%)";
    context.stroke();
    roundedRect(context, x + 3, y + 24, 7, height - 48, 4);
    context.fillStyle = accent;
    context.fill();
    context.restore();
  }

  function fitText(context, text, x, y, maxWidth, align = "left") {
    let value = String(text);
    while (value && context.measureText(value).width > maxWidth) {
      value = value.slice(0, -1);
    }
    context.textAlign = align;
    context.fillText(value, x, y, maxWidth);
  }

  function addButton(context, options) {
    const button = {
      ...options,
      right: options.x + options.width,
      bottom: options.y + options.height,
    };
    buttons.push(button);
    if (!menuState.focusedButtonId) {
      menuState.focusedButtonId = button.id;
    }

    const hovered = menuState.hoveredButtonId === button.id;
    const focused = menuState.focusedButtonId === button.id;
    const selected = Boolean(button.selected);
    const highlight = button.disabled ? 0 : hoverProgress.get(button.id) || 0;
    const press = menuState.pressedButtonTime > 0 && hovered ? 0.025 : 0;
    const scale = 1 + highlight * 0.018 - press;
    const centerX = button.x + button.width / 2;
    const centerY = button.y + button.height / 2;
    context.save();
    context.translate(centerX, centerY);
    context.scale(scale, scale);
    context.translate(-centerX, -centerY);
    roundedRect(
      context,
      button.x,
      button.y,
      button.width,
      button.height,
      Math.min(18, button.height / 2),
    );
    if (button.disabled) {
      context.fillStyle = "rgb(59 77 84 / 92%)";
    } else if (selected || hovered) {
      context.fillStyle = "#f5b657";
    } else if (button.secondary) {
      context.fillStyle = "rgb(72 131 137 / 92%)";
    } else {
      context.fillStyle = "#e88750";
    }
    context.fill();
    context.lineWidth = focused || selected ? 3 : 2;
    context.strokeStyle = selected
      ? "#80d9b1"
      : focused
        ? "#fff0a8"
        : "rgb(255 255 255 / 62%)";
    context.stroke();

    context.textBaseline = "middle";
    context.fillStyle = button.disabled ? "#b6c4c5" : "#182d3a";
    if (button.secondaryText) {
      context.textAlign = "left";
      context.font = "850 17px system-ui, sans-serif";
      fitText(
        context,
        button.label,
        button.x + 22,
        button.y + button.height / 2 - (button.tertiaryText ? 17 : 9),
        button.width - 170,
      );
      context.fillStyle = button.disabled ? "#cad3d1" : "#f8f2d9";
      context.font = "650 12px system-ui, sans-serif";
      context.fillText(
        button.secondaryText,
        button.x + 22,
        button.y + button.height / 2 + (button.tertiaryText ? 0 : 13),
        button.secondaryTextWidth || button.width - 44,
      );
      if (button.tertiaryText) {
        context.font = "650 10px system-ui, sans-serif";
        context.fillText(
          button.tertiaryText,
          button.x + 22,
          button.y + button.height / 2 + 18,
          button.tertiaryTextWidth || button.width - 44,
        );
      }
    } else {
      context.textAlign = "center";
      context.font = `850 ${button.fontSize || 20}px system-ui, sans-serif`;
      context.fillText(
        button.label,
        centerX,
        centerY,
        button.width - 32,
      );
    }

    if (button.badge) {
      context.textAlign = "right";
      context.fillStyle = button.disabled ? "#d2d7cf" : "#20363e";
      context.font = "850 11px system-ui, sans-serif";
      context.fillText(
        button.badge,
        button.right - 18,
        centerY,
        128,
      );
    }
    context.restore();
    return button;
  }

  function drawHeading(context, heading, subtitle = "") {
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "900 38px system-ui, sans-serif";
    context.fillStyle = "#fff1b1";
    context.shadowColor = "rgb(20 49 58 / 72%)";
    context.shadowBlur = 10;
    context.fillText(heading, 640, 82, 1000);
    context.shadowBlur = 0;
    if (subtitle) {
      context.font = "650 17px system-ui, sans-serif";
      context.fillStyle = "#eff8e5";
      context.fillText(subtitle, 640, 122, 1020);
    }
    context.restore();
  }

  function drawMainMenu(context, playerRenderer, player) {
    drawHeading(
      context,
      "SKATEBOARD TRICK",
      "Chain tricks without exceeding your balance.",
    );
    drawPanel(context, 365, 207, 550, 394, "#f19a59");

    const menuOptions = [
      { id: "play", label: "PLAY GAME", action: () => startGame() },
      {
        id: "levels",
        label: "LEVEL SELECT",
        action: () => changeMenuScreen("LEVEL_SELECT"),
      },
      {
        id: "how-to-play",
        label: "HOW TO PLAY",
        action: () => changeMenuScreen("HOW_TO_PLAY"),
      },
      {
        id: "settings",
        label: "SETTINGS",
        action: () => changeMenuScreen("SETTINGS"),
      },
    ];
    menuOptions.forEach((option, index) => {
      addButton(context, {
        ...option,
        x: 465,
        y: 235 + index * 78,
        width: 350,
        height: 58,
      });
    });

    context.save();
    context.fillStyle = "rgb(255 228 154 / 30%)";
    context.beginPath();
    context.arc(1038, 522, 105 + Math.sin(menuState.elapsedTime * 2) * 5, 0, Math.PI * 2);
    context.fill();
    const menuPlayer = {
      ...player,
      positionX: 1038,
      positionY: player.groundY,
      width: 92,
      height: 138,
      direction: -1,
      animationState: "riding",
      animationTime: menuState.elapsedTime,
      speed: 20,
      jumpPrepared: false,
      rotation: 0,
      wheelRotation: menuState.elapsedTime * 2,
    };
    playerRenderer.drawPlayer(context, menuPlayer);
    context.restore();

    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "750 13px system-ui, sans-serif";
    context.fillStyle = "#fff2cf";
    context.fillText("MOUSE / ENTER TO SELECT", 640, 630);
  }

  function drawLevelPreview(context, level, x, y, width, height) {
    const { collision: surfaces, environment } = level;
    const groundY = surfaces.ground.y;
    const surfaceHeights = [
      ...surfaces.platforms.map((surface) => surface.y),
      ...surfaces.ramps.flatMap((ramp) => [
        ramp.start.y,
        ramp.control1.y,
        ramp.control2.y,
        ramp.end.y,
      ]),
      ...surfaces.obstacles.map((obstacle) => obstacle.y),
    ];
    const highestPoint = Math.min(groundY, ...surfaceHeights);
    const verticalRange = Math.max(90, groundY - highestPoint);
    const scaleY = (height - 10) / verticalRange;
    const mapX = (value) => x + (value / surfaces.ground.width) * width;
    const mapY = (value) => y + height - 5 - (groundY - value) * scaleY;

    context.save();
    roundedRect(context, x, y, width, height, 8);
    context.clip();
    const sky = context.createLinearGradient(x, y, x, y + height);
    sky.addColorStop(0, environment.skyTop);
    sky.addColorStop(0.78, environment.horizon);
    sky.addColorStop(1, environment.groundBottom);
    context.fillStyle = sky;
    context.fillRect(x, y, width, height);
    context.fillStyle = environment.groundTop;
    context.fillRect(x, y + height - 7, width, 7);

    for (const ramp of surfaces.ramps) {
      context.beginPath();
      context.moveTo(mapX(ramp.start.x), mapY(ramp.start.y));
      context.bezierCurveTo(
        mapX(ramp.control1.x),
        mapY(ramp.control1.y),
        mapX(ramp.control2.x),
        mapY(ramp.control2.y),
        mapX(ramp.end.x),
        mapY(ramp.end.y),
      );
      context.strokeStyle = environment.ramp;
      context.lineWidth = 4;
      context.lineCap = "round";
      context.stroke();
    }

    for (const platform of surfaces.platforms) {
      const platformX = mapX(platform.x);
      const platformY = mapY(platform.y);
      const platformWidth = Math.max(4, (platform.width / surfaces.ground.width) * width);
      context.fillStyle = environment.platform;
      context.fillRect(platformX, platformY - 2, platformWidth, 4);
    }

    for (const obstacle of surfaces.obstacles) {
      const obstacleX = mapX(obstacle.x);
      const obstacleY = mapY(obstacle.y);
      const obstacleWidth = Math.max(3, (obstacle.width / surfaces.ground.width) * width);
      const obstacleHeight = Math.max(3, obstacle.height * scaleY);
      context.fillStyle = environment.obstacle;
      context.fillRect(
        obstacleX,
        obstacleY,
        obstacleWidth,
        Math.min(height - 6, obstacleHeight),
      );
    }
    context.restore();

    context.save();
    roundedRect(context, x, y, width, height, 8);
    context.strokeStyle = "rgb(255 246 216 / 75%)";
    context.lineWidth = 1.5;
    context.stroke();
    context.restore();
  }

  function drawLevelSelect(context) {
    drawHeading(context, "CHOOSE YOUR PARK", "Five levels, from first ollie to ultimate challenge.");
    drawPanel(context, 275, 145, 730, 490, "#80d9b1");
    const progress = levels.getProgress();

    levels.definitions.forEach((level, index) => {
      const unlocked = levels.isLevelUnlocked(level.id);
      const completed = levels.isLevelCompleted(level.id);
      const selected = level.id === progress.selectedLevel;
      const prerequisite = unlocked
        ? null
        : levels.getLevelDefinition(level.id - 1);
      const levelDetails =
        `${level.difficulty.toUpperCase()}  |  TARGET ${level.scoreTarget.toLocaleString()}  |  BEST ${levels.getBestScore(level.id).toLocaleString()}`;
      const rowY = 160 + index * 70;
      addButton(context, {
        id: `level-${level.id}`,
        x: 340,
        y: rowY,
        width: 600,
        height: 60,
        label: `LEVEL ${String(level.id).padStart(2, "0")}  |  ${level.name}`,
        secondaryText: levelDetails,
        secondaryTextWidth: 390,
        tertiaryText: prerequisite
          ? `Complete Level ${prerequisite.id} (${prerequisite.name}) to unlock`
          : "",
        tertiaryTextWidth: 390,
        badge: completed ? "COMPLETED" : unlocked ? "UNLOCKED" : "LOCKED",
        disabled: !unlocked,
        selected,
        action: () => {
          if (!unlocked) {
            const prerequisite = levels.getLevelDefinition(level.id - 1);
            menuState.notice = `Complete Level ${level.id - 1} (${prerequisite.name}) to unlock ${level.name}.`;
            return;
          }
          audio.playEffect("menu-select");
          levels.setSelectedLevel(level.id);
          menuState.notice = "";
        },
      });
      drawLevelPreview(context, level, 770, rowY + 8, 80, 44);
    });

    const selectedLevel = progress.selectedLevel;
    addButton(context, {
      id: "start-selected-level",
      x: 425,
      y: 525,
      width: 205,
      height: 58,
      label: `PLAY LEVEL ${selectedLevel}`,
      action: () => startGame(selectedLevel),
    });
    addButton(context, {
      id: "back-levels",
      x: 650,
      y: 525,
      width: 205,
      height: 58,
      label: "BACK",
      secondary: true,
      action: () => changeMenuScreen("MAIN_MENU"),
    });
    drawNotice(context, 640, 610);
  }

  function drawHowToPlay(context) {
    drawHeading(context, "HOW TO PLAY", "Ride, jump, chain tricks, and land with your balance intact.");
    drawPanel(context, 265, 150, 750, 485, "#76d5ae");
    const instructions = [
      ["MOVE", "Right Arrow accelerates; Left Arrow brakes or rolls backward."],
      ["JUMP", "Press Space while grounded to launch into the air."],
      ["TRICKS", "Z Ollie | X Kickflip | C Heelflip | V Shove-it | B Varial Flip."],
      ["COMBOS", "Finish one trick, then start another before you land."],
      ["BALANCE", "Hold A or D to adjust balance; release to recover toward center."],
      ["SCORE", "Complete tricks and land safely to bank points toward the level target."],
      ["RECOVER", "Press R to reset your skater; press P or Escape to pause."],
    ];
    context.save();
    context.textBaseline = "middle";
    instructions.forEach(([label, explanation], index) => {
      const y = 195 + index * 49;
      context.textAlign = "left";
      context.font = "900 15px system-ui, sans-serif";
      context.fillStyle = "#ffdc8a";
      context.fillText(label, 315, y);
      context.font = "600 14px system-ui, sans-serif";
      context.fillStyle = "#f3f6e8";
      fitText(context, explanation, 455, y, 505);
    });
    context.restore();
    addButton(context, {
      id: "back-how-to-play",
      x: 525,
      y: 555,
      width: 230,
      height: 56,
      label: "BACK TO MENU",
      action: () => changeMenuScreen("MAIN_MENU"),
    });
  }

  function drawSettings(context) {
    if (menuState.resetConfirmationOpen) {
      drawResetProgressConfirmation(context);
      return;
    }

    drawHeading(context, "SETTINGS", "Tune audio and visual effects.");
    drawPanel(context, 310, 135, 660, 510, "#f4c95d");
    const settings = audio.getSettings();

    context.textBaseline = "middle";
    context.textAlign = "left";
    context.font = "800 17px system-ui, sans-serif";
    context.fillStyle = "#fff3cf";
    context.fillText("SOUND EFFECTS", 365, 213);
    addButton(context, {
      id: "toggle-sound",
      x: 735,
      y: 188,
      width: 170,
      height: 50,
      label: settings.soundEnabled ? "ON" : "OFF",
      secondary: !settings.soundEnabled,
      action: () => audio.setSoundEnabled(!settings.soundEnabled),
    });

    context.fillText("BACKGROUND MUSIC", 365, 278);
    addButton(context, {
      id: "toggle-music",
      x: 735,
      y: 253,
      width: 170,
      height: 50,
      label: settings.musicEnabled ? "ON" : "OFF",
      secondary: !settings.musicEnabled,
      action: () => audio.setMusicEnabled(!settings.musicEnabled),
    });

    context.fillText("SOUND EFFECTS VOLUME", 365, 343);
    addButton(context, {
      id: "sound-volume-down",
      x: 620,
      y: 319,
      width: 52,
      height: 48,
      label: "-",
      action: () => audio.setSoundVolume(Math.max(0, settings.soundVolume - 10)),
    });
    context.textAlign = "center";
    context.font = "850 18px system-ui, sans-serif";
    context.fillStyle = "#fff3cf";
    context.fillText(`${settings.soundVolume}%`, 728, 343);
    addButton(context, {
      id: "sound-volume-up",
      x: 784,
      y: 319,
      width: 52,
      height: 48,
      label: "+",
      action: () => audio.setSoundVolume(Math.min(100, settings.soundVolume + 10)),
    });

    context.textAlign = "left";
    context.font = "800 17px system-ui, sans-serif";
    context.fillStyle = "#fff3cf";
    context.fillText("MUSIC VOLUME", 365, 408);
    addButton(context, {
      id: "music-volume-down",
      x: 620,
      y: 384,
      width: 52,
      height: 48,
      label: "-",
      action: () => audio.setMusicVolume(Math.max(0, settings.musicVolume - 10)),
    });
    context.textAlign = "center";
    context.font = "850 18px system-ui, sans-serif";
    context.fillStyle = "#fff3cf";
    context.fillText(`${settings.musicVolume}%`, 728, 408);
    addButton(context, {
      id: "music-volume-up",
      x: 784,
      y: 384,
      width: 52,
      height: 48,
      label: "+",
      action: () => audio.setMusicVolume(Math.min(100, settings.musicVolume + 10)),
    });

    context.textAlign = "left";
    context.font = "800 17px system-ui, sans-serif";
    context.fillStyle = "#fff3cf";
    context.fillText("MUTE ALL AUDIO", 365, 468);
    addButton(context, {
      id: "toggle-mute",
      x: 735,
      y: 443,
      width: 170,
      height: 50,
      label: settings.muted ? "UNMUTE" : "MUTE",
      secondary: settings.muted,
      action: () => audio.setMuted(!settings.muted),
    });

    context.textAlign = "left";
    context.fillText("VISUAL EFFECTS", 365, 510);
    addButton(context, {
      id: "visual-effects-quality",
      x: 735,
      y: 485,
      width: 170,
      height: 48,
      label: effects.getQuality(),
      secondary: effects.getQuality() !== "FULL",
      action: () => effects.cycleQuality(),
    });
    addButton(context, {
      id: "reset-progress",
      x: 420,
      y: 540,
      width: 440,
      height: 40,
      label: "RESET PROGRESS",
      secondary: true,
      action: () => {
        menuState.resetConfirmationOpen = true;
        menuState.hoveredButtonId = null;
        menuState.focusedButtonId = null;
      },
    });
    addButton(context, {
      id: "back-settings",
      x: 525,
      y: 590,
      width: 230,
      height: 42,
      label: menuState.settingsReturnScreen === "PAUSED"
        ? "BACK TO PAUSE"
        : "BACK TO MENU",
      action: returnFromSettings,
    });
  }

  function drawResetProgressConfirmation(context) {
    context.fillStyle = "rgb(5 17 26 / 78%)";
    context.fillRect(0, 0, 1280, 720);
    drawPanel(context, 360, 220, 560, 280, "#f18474");

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "900 30px system-ui, sans-serif";
    context.fillStyle = "#fff1b1";
    context.fillText("RESET ALL PROGRESS?", 640, 275);
    context.font = "650 16px system-ui, sans-serif";
    context.fillStyle = "#eff8e5";
    context.fillText(
      "Completed levels and best scores will be erased.",
      640,
      325,
    );
    context.fillText("This action cannot be undone.", 640, 352);
    context.restore();

    addButton(context, {
      id: "cancel-reset-progress",
      x: 405,
      y: 405,
      width: 205,
      height: 58,
      label: "CANCEL",
      secondary: true,
      action: () => {
        menuState.resetConfirmationOpen = false;
        menuState.focusedButtonId = null;
      },
    });
    addButton(context, {
      id: "confirm-reset-progress",
      x: 670,
      y: 405,
      width: 205,
      height: 58,
      label: "RESET PROGRESS",
      action: () => {
        levels.resetProgress();
        menuState.resetConfirmationOpen = false;
        changeMenuScreen("LEVEL_SELECT");
        menuState.notice = "Progress reset. Level 1 is unlocked.";
      },
    });
  }

  function drawPaused(context) {
    context.fillStyle = "rgb(9 26 37 / 70%)";
    context.fillRect(0, 0, 1280, 720);
    drawPanel(context, 390, 150, 500, 420, "#ffd166");
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "900 44px system-ui, sans-serif";
    context.fillStyle = "#fff1b1";
    context.fillText("PAUSED", 640, 210);
    context.font = "650 16px system-ui, sans-serif";
    context.fillStyle = "#e7f2e8";
    context.fillText("Take a breather, then get back out there.", 640, 250);
    context.restore();
    addButton(context, {
      id: "resume-game",
      x: 475,
      y: 280,
      width: 330,
      height: 48,
      label: "RESUME",
      action: () => changeMenuScreen("GAMEPLAY"),
    });
    addButton(context, {
      id: "pause-restart-level",
      x: 475,
      y: 338,
      width: 330,
      height: 48,
      label: "RESTART LEVEL",
      secondary: true,
      action: () => startGame(gameState.currentLevel),
    });
    addButton(context, {
      id: "pause-main-menu",
      x: 475,
      y: 396,
      width: 330,
      height: 48,
      label: "MAIN MENU",
      secondary: true,
      action: () => changeMenuScreen("MAIN_MENU"),
    });
    addButton(context, {
      id: "pause-settings",
      x: 475,
      y: 454,
      width: 330,
      height: 48,
      label: "SETTINGS",
      secondary: true,
      action: () => changeMenuScreen("SETTINGS"),
    });
  }

  function drawLevelOutcome(context, completed) {
    const level = levels.getLevelDefinition(gameState.currentLevel);
    const attempt = levels.getLevelAttempt(level.id);
    const score = scoring.getScoreSummary();
    context.fillStyle = "rgb(9 26 37 / 76%)";
    context.fillRect(0, 0, 1280, 720);
    drawPanel(
      context,
      330,
      112,
      620,
      496,
      completed ? "#80d9b1" : "#f18474",
    );

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "900 38px system-ui, sans-serif";
    context.fillStyle = completed ? "#fff1b1" : "#ffc2b2";
    context.fillText(
      completed ? `LEVEL ${level.id} COMPLETED!` : "GAME OVER",
      640,
      165,
    );
    context.font = "650 16px system-ui, sans-serif";
    context.fillStyle = completed ? "#eff8e5" : "#ffc2b2";
    context.fillText(
      completed
        ? menuState.completionNotice || `${level.name} complete.`
        : `${level.name} — ${attempt.lastFailure || "Attempt failed. Try again."}`,
      640,
      205,
      550,
    );
    context.font = "800 16px system-ui, sans-serif";
    context.fillStyle = "#fff1b1";
    context.fillText(
      `SCORE ${score.currentScore} / TARGET ${level.scoreTarget}     BEST ${levels.getBestScore(level.id)}`,
      640,
      250,
    );
    context.textAlign = "left";
    context.font = "900 14px system-ui, sans-serif";
    context.fillStyle = "#ffdc8a";
    context.fillText("LEVEL OBJECTIVES", 390, 292);
    attempt.objectives.forEach((objective, index) => {
      const y = 326 + index * 36;
      context.font = "850 12px system-ui, sans-serif";
      context.fillStyle = objective.completed ? "#80d9b1" : "#f3a292";
      context.fillText(objective.completed ? "DONE" : "TODO", 390, y);
      context.font = "650 13px system-ui, sans-serif";
      context.fillStyle = "#f3f6e8";
      fitText(context, objective.description, 450, y, 440);
    });
    context.restore();

    if (completed) {
      addButton(context, {
        id: "level-completed-retry",
        x: 370,
        y: 545,
        width: 170,
        height: 54,
        label: "RETRY",
        secondary: true,
        action: () => startGame(gameState.currentLevel),
      });
      if (level.id < levels.count) {
        addButton(context, {
          id: "level-completed-continue",
          x: 555,
          y: 545,
          width: 170,
          height: 54,
          label: "CONTINUE",
          action: () => startGame(level.id + 1),
        });
      }
      addButton(context, {
        id: "level-completed-main-menu",
        x: 740,
        y: 545,
        width: 170,
        height: 54,
        label: "MAIN MENU",
        secondary: true,
        action: () => changeMenuScreen("MAIN_MENU"),
      });
    } else {
      addButton(context, {
        id: "level-failed-retry",
        x: 420,
        y: 545,
        width: 200,
        height: 54,
        label: "RETRY",
        action: () => startGame(gameState.currentLevel),
      });
      addButton(context, {
        id: "level-failed-main-menu",
        x: 660,
        y: 545,
        width: 200,
        height: 54,
        label: "MAIN MENU",
        secondary: true,
        action: () => changeMenuScreen("MAIN_MENU"),
      });
    }
  }

  function drawFinalVictory(context) {
    const level = levels.getLevelDefinition(levels.count);
    const progress = levels.getProgress();
    const score = scoring.getScoreSummary();
    context.fillStyle = "rgb(9 26 37 / 78%)";
    context.fillRect(0, 0, 1280, 720);
    drawPanel(context, 290, 65, 700, 590, "#ffd166");

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "950 36px system-ui, sans-serif";
    context.fillStyle = "#fff1b1";
    const titlePulse = 1 + Math.sin(menuState.elapsedTime * 4) * 0.025;
    context.save();
    context.translate(640, 118);
    context.scale(titlePulse, titlePulse);
    context.fillText("ULTIMATE TRICK MASTER!", 0, 0, 650);
    context.restore();
    context.font = "700 17px system-ui, sans-serif";
    context.fillStyle = "#eff8e5";
    context.fillText("Congratulations — you conquered every skatepark!", 640, 158, 640);
    context.font = "850 16px system-ui, sans-serif";
    context.fillStyle = "#ffd166";
    context.fillText(
      `FINAL SCORE ${score.currentScore}     LEVEL 5 BEST ${levels.getBestScore(level.id)}`,
      640,
      205,
      640,
    );
    context.textAlign = "left";
    context.font = "900 14px system-ui, sans-serif";
    context.fillStyle = "#ffdc8a";
    context.fillText("FIVE-LEVEL CHALLENGE", 380, 250);
    levels.definitions.forEach((completedLevel, index) => {
      const y = 286 + index * 42;
      const isCompleted = levels.isLevelCompleted(completedLevel.id);
      context.font = "850 13px system-ui, sans-serif";
      context.fillStyle = isCompleted ? "#80d9b1" : "#f3a292";
      context.fillText(isCompleted ? "COMPLETE" : "INCOMPLETE", 390, y);
      context.font = "700 14px system-ui, sans-serif";
      context.fillStyle = "#f3f6e8";
      fitText(
        context,
        `LEVEL ${completedLevel.id} — ${completedLevel.name}`,
        505,
        y,
        380,
      );
    });
    context.textAlign = "center";
    context.font = "900 16px system-ui, sans-serif";
    context.fillStyle = progress.gameCompleted ? "#80d9b1" : "#f3a292";
    context.fillText(
      progress.gameCompleted
        ? "GAME COMPLETE — ALL FIVE LEVELS CLEARED!"
        : "Keep skating to complete the full game.",
      640,
      510,
      640,
    );
    context.restore();

    addButton(context, {
      id: "final-play-again",
      x: 405,
      y: 560,
      width: 220,
      height: 56,
      label: "PLAY AGAIN",
      action: () => startGame(1),
    });
    addButton(context, {
      id: "final-main-menu",
      x: 655,
      y: 560,
      width: 220,
      height: 56,
      label: "MAIN MENU",
      secondary: true,
      action: () => changeMenuScreen("MAIN_MENU"),
    });
  }

  function drawNotice(context, x, y) {
    if (!menuState.notice) {
      return;
    }
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "750 14px system-ui, sans-serif";
    context.fillStyle = "#ffe08a";
    context.fillText(menuState.notice, x, y, 680);
    context.restore();
  }

  function drawMenu(context, playerRenderer, player) {
    buttons.length = 0;
    context.save();
    const transitionProgress = Math.min(menuState.transitionElapsed / 0.18, 1);
    context.globalAlpha *= transitionProgress *
      transitionProgress *
      (3 - 2 * transitionProgress);
    if (menuState.currentScreen === "MAIN_MENU") {
      context.fillStyle = "rgb(10 29 40 / 15%)";
      context.fillRect(0, 0, 1280, 720);
      drawMainMenu(context, playerRenderer, player);
    } else if (menuState.currentScreen === "LEVEL_SELECT") {
      context.fillStyle = "rgb(10 29 40 / 28%)";
      context.fillRect(0, 0, 1280, 720);
      drawLevelSelect(context);
    } else if (menuState.currentScreen === "HOW_TO_PLAY") {
      context.fillStyle = "rgb(10 29 40 / 32%)";
      context.fillRect(0, 0, 1280, 720);
      drawHowToPlay(context);
    } else if (menuState.currentScreen === "SETTINGS") {
      context.fillStyle = "rgb(10 29 40 / 32%)";
      context.fillRect(0, 0, 1280, 720);
      drawSettings(context);
    } else if (menuState.currentScreen === "PAUSED") {
      drawPaused(context);
    } else if (menuState.currentScreen === "GAME_OVER") {
      drawLevelOutcome(context, false);
    } else if (menuState.currentScreen === "LEVEL_COMPLETED") {
      drawLevelOutcome(context, true);
    } else if (menuState.currentScreen === "FINAL_VICTORY") {
      drawFinalVictory(context);
    }
    context.restore();
  }

  function setGameStatus(screen) {
    gameState.status = SCREEN_STATUS[screen];
  }

  function changeMenuScreen(screen) {
    if (!SCREENS.has(screen)) {
      throw new RangeError(`Unknown menu screen: ${screen}`);
    }
    const previousScreen = menuState.currentScreen;
    if (screen !== previousScreen) {
      menuState.transitionElapsed = 0;
    }
    if (screen === "SETTINGS" && previousScreen !== "SETTINGS") {
      menuState.settingsReturnScreen = previousScreen === "PAUSED"
        ? "PAUSED"
        : "MAIN_MENU";
    }
    menuState.currentScreen = screen;
    menuState.hoveredButtonId = null;
    menuState.focusedButtonId = null;
    menuState.pressedButtonTime = 0;
    if (screen !== "SETTINGS") {
      menuState.resetConfirmationOpen = false;
    }
    if (screen !== "LEVEL_SELECT") {
      menuState.notice = "";
    }
    setGameStatus(screen);
    input.clearInput();
    gameState.player.jumpPrepared = false;
    if (screen !== previousScreen) {
      effects.onScreenChange(screen);
    }
    if (screen !== "GAMEPLAY") {
      audio.updateRolling(0, false, false);
    }
    if (screen === "GAMEPLAY") {
      audio.setScene("gameplay");
    } else if (screen === "PAUSED") {
      audio.pauseMusic();
    } else if (screen === "GAME_OVER") {
      audio.setScene("menu");
    } else if (screen === "FINAL_VICTORY") {
      audio.setScene("victory");
    } else if (screen === "SETTINGS" && menuState.settingsReturnScreen === "PAUSED") {
      audio.pauseMusic();
    } else if (
      screen === "MAIN_MENU" ||
      screen === "LEVEL_SELECT" ||
      screen === "HOW_TO_PLAY" ||
      screen === "SETTINGS"
    ) {
      audio.setScene("menu");
    }
  }

  function returnFromSettings() {
    const returnScreen = menuState.settingsReturnScreen;
    menuState.settingsReturnScreen = "MAIN_MENU";
    changeMenuScreen(returnScreen);
  }

  function startGame(levelId = levels.getProgress().selectedLevel) {
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > levels.count) {
      throw new RangeError(`Level must be between 1 and ${levels.count}.`);
    }
    if (!levels.isLevelUnlocked(levelId)) {
      const requiredLevel = levels.getLevelDefinition(levelId - 1);
      menuState.notice = `Complete Level ${levelId - 1} (${requiredLevel.name}) to unlock ${levels.getLevelDefinition(levelId).name}.`;
      return false;
    }

    const level = levels.getLevelDefinition(levelId);
    menuState.completionNotice = "";
    const startPosition = level.startingPosition || {
      x: gameState.player.startX,
      y: gameState.player.groundY,
    };
    levels.setSelectedLevel(levelId);
    gameState.player.startX = startPosition.x;
    gameState.player.groundY = startPosition.y;
    tricks.resetTrick();
    effects.clear();
    playerController.resetPlayerPosition(gameState.player, window.SkateboardTrick.skatepark.bounds);
    balance.resetBalance();
    scoring.startLevel(levelId);
    collision.clearCollisionState();
    levels.startLevelAttempt(levelId);
    changeMenuScreen("GAMEPLAY");
    return true;
  }

  function handleButtonAction(button) {
    if (button && typeof button.action === "function") {
      audio.playEffect("button-click");
      menuState.hoveredButtonId = button.id;
      menuState.focusedButtonId = button.id;
      menuState.pressedButtonTime = 0.12;
      button.action();
    }
  }

  function getCanvasPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function findButtonAt(x, y) {
    return buttons.find((button) =>
      x >= button.x &&
      x <= button.right &&
      y >= button.y &&
      y <= button.bottom
    ) || null;
  }

  function handlePointerMove(event) {
    if (menuState.currentScreen === "GAMEPLAY") {
      canvas.style.cursor = "default";
      return;
    }
    const point = getCanvasPosition(event);
    const button = findButtonAt(point.x, point.y);
    menuState.hoveredButtonId = button ? button.id : null;
    canvas.style.cursor = button && !button.disabled ? "pointer" : "default";
  }

  function handlePointerDown(event) {
    if (menuState.currentScreen === "GAMEPLAY") {
      return;
    }
    event.preventDefault();
    audio.unlock();
    const point = getCanvasPosition(event);
    handleButtonAction(findButtonAt(point.x, point.y));
  }

  function handleMenuInput(event) {
    if (menuState.currentScreen === "GAMEPLAY") {
      return false;
    }

    if (
      menuState.currentScreen === "SETTINGS" &&
      menuState.resetConfirmationOpen &&
      (event.code === "Escape" || event.code === "Backspace")
    ) {
      menuState.resetConfirmationOpen = false;
      menuState.focusedButtonId = null;
      return true;
    }

    if (event.code === "Escape" || event.code === "Backspace") {
      if (menuState.currentScreen === "PAUSED") {
        changeMenuScreen("GAMEPLAY");
      } else if (menuState.currentScreen === "SETTINGS") {
        returnFromSettings();
      } else if (menuState.currentScreen !== "MAIN_MENU") {
        changeMenuScreen("MAIN_MENU");
      }
      return true;
    }
    if (menuState.currentScreen === "PAUSED" && event.code === "KeyP") {
      changeMenuScreen("GAMEPLAY");
      return true;
    }

    if (
      menuState.currentScreen === "LEVEL_SELECT" &&
      /^Digit[1-5]$/.test(event.code)
    ) {
      const levelId = Number(event.code.slice(-1));
      const level = levels.getLevelDefinition(levelId);
      if (levels.isLevelUnlocked(levelId)) {
        audio.playEffect("menu-select");
        levels.setSelectedLevel(levelId);
        menuState.notice = "";
      } else {
        const prerequisite = levels.getLevelDefinition(levelId - 1);
        menuState.notice = `Complete Level ${prerequisite.id} (${prerequisite.name}) to unlock ${level.name}.`;
      }
      return true;
    }

    if (
      menuState.currentScreen === "LEVEL_SELECT" &&
      (event.code === "ArrowDown" || event.code === "ArrowRight" ||
        event.code === "ArrowUp" || event.code === "ArrowLeft")
    ) {
      const direction = event.code === "ArrowDown" || event.code === "ArrowRight"
        ? 1
        : -1;
      const selectedLevel = levels.getProgress().selectedLevel;
      const requestedLevel = Math.max(
        1,
        Math.min(levels.count, selectedLevel + direction),
      );
      if (levels.isLevelUnlocked(requestedLevel)) {
        audio.playEffect("menu-select");
        levels.setSelectedLevel(requestedLevel);
        menuState.notice = "";
      } else {
        const prerequisite = levels.getLevelDefinition(requestedLevel - 1);
        const requested = levels.getLevelDefinition(requestedLevel);
        menuState.notice = `Complete Level ${prerequisite.id} (${prerequisite.name}) to unlock ${requested.name}.`;
      }
      return true;
    }

    if (event.code === "ArrowDown" || event.code === "ArrowRight") {
      moveKeyboardFocus(1);
      return true;
    }
    if (event.code === "ArrowUp" || event.code === "ArrowLeft") {
      moveKeyboardFocus(-1);
      return true;
    }
    if (event.code === "Enter" || event.code === "Space") {
      if (menuState.currentScreen === "LEVEL_SELECT") {
        audio.playEffect("menu-select");
        startGame(levels.getProgress().selectedLevel);
      } else {
        const button = buttons.find((item) =>
          item.id === menuState.focusedButtonId && !item.disabled
        ) || buttons.find((item) => !item.disabled);
        handleButtonAction(button);
      }
      return true;
    }
    return true;
  }

  function moveKeyboardFocus(direction) {
    const available = buttons.filter((button) => !button.disabled);
    if (!available.length) {
      return;
    }
    let index = available.findIndex((button) => button.id === menuState.focusedButtonId);
    index = index < 0
      ? 0
      : (index + direction + available.length) % available.length;
    menuState.focusedButtonId = available[index].id;
  }

  function initializeMenu(targetCanvas) {
    if (!(targetCanvas instanceof HTMLCanvasElement)) {
      throw new TypeError("Menu requires the game canvas element.");
    }
    if (initialized) {
      return;
    }
    canvas = targetCanvas;
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.style.touchAction = "manipulation";
    menuState.currentScreen = "MAIN_MENU";
    setGameStatus(menuState.currentScreen);
    audio.setScene("menu");
    initialized = true;
  }

  function updateMenu(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Menu delta time must be a non-negative number.");
    }
    menuState.elapsedTime += deltaTime;
    menuState.transitionElapsed = Math.min(
      menuState.transitionElapsed + deltaTime,
      0.18,
    );
    menuState.pressedButtonTime = Math.max(0, menuState.pressedButtonTime - deltaTime);
    for (const button of buttons) {
      const progress = hoverProgress.get(button.id) || 0;
      const target = button.id === menuState.hoveredButtonId && !button.disabled ? 1 : 0;
      hoverProgress.set(button.id, progress + (target - progress) * (1 - Math.exp(-14 * deltaTime)));
    }

    const attempt = levels.getLevelAttempt(gameState.currentLevel);
    if (menuState.currentScreen === "GAMEPLAY" && attempt.active) {
      const score = scoring.getScoreSummary();
      const attemptStatus = levels.updateLevelAttempt({
        player: gameState.player,
        score,
        trickState: tricks.state,
        comboState: tricks.comboState,
      });
      if (attemptStatus === "FAILED") {
        changeMenuScreen("GAME_OVER");
        audio.playEffect("game-over");
      } else {
        const wasCompleted = levels.isLevelCompleted(gameState.currentLevel);
        const nextLevelWasUnlocked = gameState.currentLevel < levels.count &&
          levels.isLevelUnlocked(gameState.currentLevel + 1);
        if (levels.completeLevel(gameState.currentLevel, score.currentScore)) {
          audio.playEffect("level-complete");
          if (gameState.currentLevel === levels.count) {
            audio.setScene("victory");
            audio.playEffect("final-victory");
            changeMenuScreen("FINAL_VICTORY");
          } else {
            const completedLevel = levels.getLevelDefinition(gameState.currentLevel);
            const nextLevel = levels.getLevelDefinition(gameState.currentLevel + 1);
            menuState.completionNotice = nextLevelWasUnlocked
              ? `${completedLevel.name} complete.`
              : `NEW LEVEL UNLOCKED: LEVEL ${nextLevel.id} — ${nextLevel.name}`;
            if (!wasCompleted && !nextLevelWasUnlocked) {
              effects.levelUnlocked();
              audio.playEffect("level-unlock");
            }
            audio.setScene("menu");
            changeMenuScreen("LEVEL_COMPLETED");
          }
        }
      }
    }
  }

  window.SkateboardTrick.menu = Object.freeze({
    state: publicState,
    changeMenuScreen,
    drawMenu,
    handleMenuInput,
    initializeMenu,
    isMenuInputActive: () => menuState.currentScreen !== "GAMEPLAY",
    startGame,
    updateMenu,
  });
})();
