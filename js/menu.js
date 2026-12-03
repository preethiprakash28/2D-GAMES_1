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
  } = window.SkateboardTrick;
  const SCREEN_STATUS = Object.freeze({
    MAIN_MENU: "main_menu",
    LEVEL_SELECT: "level_select",
    HOW_TO_PLAY: "how_to_play",
    SETTINGS: "settings",
    GAMEPLAY: "running",
    PAUSED: "paused",
  });
  const DIFFICULTIES = Object.freeze([
    "Easy",
    "Easy–Medium",
    "Medium",
    "Hard",
    "Very Hard",
  ]);
  const SCREENS = new Set(Object.keys(SCREEN_STATUS));
  const menuState = {
    currentScreen: "MAIN_MENU",
    unlockedLevel: 1,
    selectedLevel: 1,
    elapsedTime: 0,
    hoveredButtonId: null,
    focusedButtonId: null,
    pressedButtonTime: 0,
    notice: "",
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      volume: 70,
    },
  };
  const hoverProgress = new Map();
  let canvas = null;
  let buttons = [];
  let initialized = false;

  if (levels.count !== 5 || levels.definitions.length !== 5) {
    throw new Error("The main menu requires exactly five configured levels.");
  }

  window.SkateboardTrick.audioSettings = menuState.settings;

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
        button.y + button.height / 2 - 9,
        button.width - 170,
      );
      context.fillStyle = button.disabled ? "#cad3d1" : "#f8f2d9";
      context.font = "650 12px system-ui, sans-serif";
      context.fillText(
        button.secondaryText,
        button.x + 22,
        button.y + button.height / 2 + 13,
        button.width - 44,
      );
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

  function drawLevelSelect(context) {
    drawHeading(context, "CHOOSE YOUR PARK", "Five levels, from first ollie to ultimate challenge.");
    drawPanel(context, 275, 145, 730, 490, "#80d9b1");
    const levelsToShow = levels.definitions;

    levelsToShow.forEach((level, index) => {
      const unlocked = level.id <= menuState.unlockedLevel;
      const selected = level.id === menuState.selectedLevel;
      addButton(context, {
        id: `level-${level.id}`,
        x: 340,
        y: 160 + index * 70,
        width: 600,
        height: 60,
        label: `LEVEL ${String(level.id).padStart(2, "0")}  |  ${level.name}`,
        secondaryText: `DIFFICULTY: ${DIFFICULTIES[index]}`,
        badge: unlocked ? "UNLOCKED" : "LOCKED",
        disabled: !unlocked,
        selected,
        action: () => {
          if (!unlocked) {
            menuState.notice = `Complete Level ${level.id - 1} to unlock this park.`;
            return;
          }
          menuState.selectedLevel = level.id;
          menuState.notice = "";
        },
      });
    });

    addButton(context, {
      id: "start-selected-level",
      x: 425,
      y: 525,
      width: 205,
      height: 58,
      label: `PLAY LEVEL ${menuState.selectedLevel}`,
      action: () => startGame(menuState.selectedLevel),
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
      ["TRICKS", "Press Z for Ollie, X for Kickflip, C for Heelflip, or V for Shove-it."],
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
    drawHeading(context, "SETTINGS", "Adjust your audio preferences.");
    drawPanel(context, 365, 170, 550, 420, "#f4c95d");
    const settings = menuState.settings;

    context.textBaseline = "middle";
    context.textAlign = "left";
    context.font = "800 19px system-ui, sans-serif";
    context.fillStyle = "#fff3cf";
    context.fillText("SOUND EFFECTS", 420, 248);
    addButton(context, {
      id: "toggle-sound",
      x: 690,
      y: 218,
      width: 160,
      height: 58,
      label: settings.soundEnabled ? "ON" : "OFF",
      secondary: !settings.soundEnabled,
      action: () => {
        settings.soundEnabled = !settings.soundEnabled;
      },
    });

    context.fillText("MUSIC", 420, 340);
    addButton(context, {
      id: "toggle-music",
      x: 690,
      y: 310,
      width: 160,
      height: 58,
      label: settings.musicEnabled ? "ON" : "OFF",
      secondary: !settings.musicEnabled,
      action: () => {
        settings.musicEnabled = !settings.musicEnabled;
      },
    });

    context.fillText("VOLUME", 420, 432);
    addButton(context, {
      id: "volume-down",
      x: 630,
      y: 402,
      width: 58,
      height: 58,
      label: "-",
      action: () => {
        settings.volume = Math.max(0, settings.volume - 10);
      },
    });
    context.textAlign = "center";
    context.font = "850 20px system-ui, sans-serif";
    context.fillStyle = "#fff3cf";
    context.fillText(`${settings.volume}%`, 745, 432);
    addButton(context, {
      id: "volume-up",
      x: 802,
      y: 402,
      width: 58,
      height: 58,
      label: "+",
      action: () => {
        settings.volume = Math.min(100, settings.volume + 10);
      },
    });

    context.textAlign = "center";
    context.font = "600 12px system-ui, sans-serif";
    context.fillStyle = "#c8dbd4";
    context.fillText(
      "Preferences are ready for audio playback when assets are added.",
      640,
      492,
      470,
    );
    addButton(context, {
      id: "back-settings",
      x: 525,
      y: 515,
      width: 230,
      height: 56,
      label: "BACK TO MENU",
      action: () => changeMenuScreen("MAIN_MENU"),
    });
  }

  function drawPaused(context) {
    context.fillStyle = "rgb(9 26 37 / 70%)";
    context.fillRect(0, 0, 1280, 720);
    drawPanel(context, 390, 215, 500, 300, "#ffd166");
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "900 44px system-ui, sans-serif";
    context.fillStyle = "#fff1b1";
    context.fillText("PAUSED", 640, 275);
    context.font = "650 16px system-ui, sans-serif";
    context.fillStyle = "#e7f2e8";
    context.fillText("Take a breather, then get back out there.", 640, 320);
    context.restore();
    addButton(context, {
      id: "resume-game",
      x: 495,
      y: 365,
      width: 290,
      height: 58,
      label: "RESUME",
      action: () => changeMenuScreen("GAMEPLAY"),
    });
    addButton(context, {
      id: "pause-main-menu",
      x: 495,
      y: 435,
      width: 290,
      height: 54,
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
    buttons = [];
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
    }
  }

  function setGameStatus(screen) {
    gameState.status = SCREEN_STATUS[screen];
  }

  function changeMenuScreen(screen) {
    if (!SCREENS.has(screen)) {
      throw new RangeError(`Unknown menu screen: ${screen}`);
    }
    menuState.currentScreen = screen;
    menuState.hoveredButtonId = null;
    menuState.focusedButtonId = null;
    menuState.pressedButtonTime = 0;
    if (screen !== "LEVEL_SELECT") {
      menuState.notice = "";
    }
    setGameStatus(screen);
    input.clearInput();
    gameState.player.jumpPrepared = false;
  }

  function startGame(levelId = menuState.selectedLevel) {
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > levels.count) {
      throw new RangeError(`Level must be between 1 and ${levels.count}.`);
    }
    if (levelId > menuState.unlockedLevel) {
      menuState.notice = `Complete Level ${levelId - 1} to unlock this park.`;
      return false;
    }

    menuState.selectedLevel = levelId;
    tricks.resetTrick();
    playerController.resetPlayerPosition(gameState.player, window.SkateboardTrick.skatepark.bounds);
    balance.resetBalance();
    scoring.startLevel(levelId);
    collision.clearCollisionState();
    changeMenuScreen("GAMEPLAY");
    return true;
  }

  function handleButtonAction(button) {
    if (button && typeof button.action === "function") {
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
    const point = getCanvasPosition(event);
    handleButtonAction(findButtonAt(point.x, point.y));
  }

  function handleMenuInput(event) {
    if (menuState.currentScreen === "GAMEPLAY") {
      return false;
    }

    if (event.code === "Escape" || event.code === "Backspace") {
      if (menuState.currentScreen === "PAUSED") {
        changeMenuScreen("GAMEPLAY");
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
      if (levelId <= menuState.unlockedLevel) {
        menuState.selectedLevel = levelId;
        menuState.notice = "";
      } else {
        menuState.notice = `Complete Level ${levelId - 1} to unlock ${level.name}.`;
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
      menuState.selectedLevel = Math.max(
        1,
        Math.min(levels.count, menuState.selectedLevel + direction),
      );
      menuState.notice = menuState.selectedLevel > menuState.unlockedLevel
        ? `Complete Level ${menuState.selectedLevel - 1} to unlock this park.`
        : "";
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
        startGame(menuState.selectedLevel);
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
    initialized = true;
  }

  function updateMenu(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Menu delta time must be a non-negative number.");
    }
    menuState.elapsedTime += deltaTime;
    menuState.pressedButtonTime = Math.max(0, menuState.pressedButtonTime - deltaTime);
    for (const button of buttons) {
      const progress = hoverProgress.get(button.id) || 0;
      const target = button.id === menuState.hoveredButtonId && !button.disabled ? 1 : 0;
      hoverProgress.set(button.id, progress + (target - progress) * (1 - Math.exp(-14 * deltaTime)));
    }

    if (
      menuState.currentScreen === "GAMEPLAY" &&
      scoring.getScoreSummary().targetReached
    ) {
      const completedLevel = gameState.currentLevel;
      menuState.unlockedLevel = Math.min(
        levels.count,
        Math.max(menuState.unlockedLevel, completedLevel + 1),
      );
    }
  }

  window.SkateboardTrick.menu = Object.freeze({
    state: menuState,
    changeMenuScreen,
    drawMenu,
    handleMenuInput,
    initializeMenu,
    isMenuInputActive: () => menuState.currentScreen !== "GAMEPLAY",
    startGame,
    updateMenu,
  });
})();
