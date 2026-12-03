"use strict";

(function registerEffects() {
  const PREFERENCES_KEY = "skateboard-trick-effects-v1";
  const QUALITY = Object.freeze(["FULL", "REDUCED", "OFF"]);
  const MAX_PARTICLES = Object.freeze({ FULL: 220, REDUCED: 64, OFF: 0 });
  const COLORS = Object.freeze({
    dust: "#e9d8b8",
    spark: "#ffe08a",
    impact: "#ff9d68",
    confetti: ["#ffd166", "#80d9b1", "#ff8b73", "#72d9e8", "#c79cff"],
    tricks: Object.freeze({
      ollie: "#a9e7ea",
      kickflip: "#ffd166",
      heelflip: "#ff9c78",
      "shove-it": "#8ed0ba",
      "varial-flip": "#c79cff",
    }),
  });
  const particles = [];
  const particlePool = [];
  const floatingTexts = [];
  const state = {
    quality: loadQuality(),
    elapsed: 0,
    trailElapsed: 0,
    confettiElapsed: 0,
    activeScreen: "MAIN_MENU",
    droppedParticles: 0,
    peakParticleCount: 0,
  };

  function loadQuality() {
    try {
      const saved = window.localStorage.getItem(PREFERENCES_KEY);
      return QUALITY.includes(saved) ? saved : "FULL";
    } catch (error) {
      console.warn("[effects] Could not read visual-effects preference.", error);
      return "FULL";
    }
  }

  function saveQuality() {
    try {
      window.localStorage.setItem(PREFERENCES_KEY, state.quality);
    } catch (error) {
      console.warn("[effects] Could not save visual-effects preference.", error);
    }
  }

  function getQuality() {
    return state.quality;
  }

  function setQuality(quality) {
    if (!QUALITY.includes(quality)) {
      throw new RangeError(`Visual-effects quality must be one of: ${QUALITY.join(", ")}.`);
    }
    state.quality = quality;
    if (quality === "OFF") {
      clear();
    } else {
      trimParticles();
    }
    saveQuality();
    return state.quality;
  }

  function cycleQuality() {
    const index = QUALITY.indexOf(state.quality);
    return setQuality(QUALITY[(index + 1) % QUALITY.length]);
  }

  function trimParticles() {
    const limit = MAX_PARTICLES[state.quality];
    while (particles.length > limit) {
      particlePool.push(particles.pop());
    }
  }

  function clear() {
    while (particles.length) {
      particlePool.push(particles.pop());
    }
    floatingTexts.length = 0;
  }

  function emitParticle(kind, x, y, options = {}) {
    const limit = MAX_PARTICLES[state.quality];
    if (limit === 0) {
      return false;
    }
    if (particles.length >= limit) {
      state.droppedParticles += 1;
      return false;
    }

    const particle = particlePool.pop() || {};
    particle.kind = kind;
    particle.x = x;
    particle.y = y;
    particle.vx = options.vx ?? 0;
    particle.vy = options.vy ?? 0;
    particle.life = options.life ?? 0.5;
    particle.maxLife = particle.life;
    particle.size = options.size ?? 4;
    particle.rotation = options.rotation ?? 0;
    particle.rotationSpeed = options.rotationSpeed ?? 0;
    particle.gravity = options.gravity ?? 0;
    particle.color = options.color ?? COLORS.spark;
    particle.drag = options.drag ?? 0.96;
    particle.overlayScreen = options.overlayScreen ?? null;
    particles.push(particle);
    state.peakParticleCount = Math.max(state.peakParticleCount, particles.length);
    return true;
  }

  function emitBurst(kind, x, y, count, options = {}) {
    if (state.quality === "OFF") {
      return;
    }
    const qualityScale = state.quality === "REDUCED" ? 0.38 : 1;
    const particleCount = Math.max(0, Math.round(count * qualityScale));
    for (let index = 0; index < particleCount; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = options.speedMin +
        Math.random() * (options.speedMax - options.speedMin);
      emitParticle(kind, x, y, {
        vx: Math.cos(angle) * speed + (options.driftX || 0),
        vy: Math.sin(angle) * speed + (options.driftY || 0),
        life: options.lifeMin + Math.random() * (options.lifeMax - options.lifeMin),
        size: options.sizeMin + Math.random() * (options.sizeMax - options.sizeMin),
        rotation: Math.random() * Math.PI,
        rotationSpeed: options.rotationSpeed
          ? (Math.random() * 2 - 1) * options.rotationSpeed
          : 0,
        gravity: options.gravity || 0,
        color: options.colors
          ? options.colors[Math.floor(Math.random() * options.colors.length)]
          : options.color,
        drag: options.drag ?? 0.96,
        overlayScreen: options.overlayScreen,
      });
    }
  }

  function showText(
    text,
    x,
    y,
    color = "#fff1b1",
    size = 18,
    life = 0.95,
    overlayScreen = null,
  ) {
    if (state.quality === "OFF") {
      return;
    }
    if (floatingTexts.length >= 16) {
      floatingTexts.shift();
    }
    floatingTexts.push({
      text,
      x,
      y,
      color,
      size: state.quality === "REDUCED" ? Math.min(size, 17) : size,
      life,
      maxLife: life,
      vy: -28,
      overlayScreen,
    });
  }

  function trickStarted(type, x, y) {
    const color = COLORS.tricks[type] || COLORS.spark;
    if (type === "heelflip") {
      emitBurst("spark", x, y - 25, 10, {
        speedMin: 25,
        speedMax: 115,
        lifeMin: 0.2,
        lifeMax: 0.48,
        sizeMin: 2,
        sizeMax: 4,
        color,
        gravity: 35,
      });
    } else if (type === "ollie") {
      emitBurst("trail", x, y - 22, 7, {
        speedMin: 12,
        speedMax: 48,
        lifeMin: 0.2,
        lifeMax: 0.42,
        sizeMin: 3,
        sizeMax: 7,
        color,
        driftY: 10,
      });
    } else {
      emitBurst("trail", x, y - 22, 9, {
        speedMin: 18,
        speedMax: 70,
        lifeMin: 0.18,
        lifeMax: 0.38,
        sizeMin: 3,
        sizeMax: 6,
        color,
      });
    }
  }

  function trickCompleted(name, points, comboCount, multiplier, x, y) {
    showText(name, x, y - 170, COLORS.tricks[name.toLowerCase().replaceAll(" ", "-")] || "#ffe08a", 19);
    showText(`+${points} PENDING`, x, y - 144, "#fff1b1", 13, 0.8);
    showText(`COMBO ${comboCount}`, x, y - 118, "#a9e7ea", 12, 0.75);
    if (multiplier > 1) {
      showText(`MULTIPLIER x${multiplier}`, x, y - 94, "#ffd166", 13, 0.85);
    }
  }

  function comboFailed(x, y) {
    showText("COMBO FAILED", x, y - 162, "#ff8b73", 18, 1.1);
    emitBurst("impact", x, y - 24, 12, {
      speedMin: 28,
      speedMax: 105,
      lifeMin: 0.22,
      lifeMax: 0.55,
      sizeMin: 2,
      sizeMax: 5,
      color: COLORS.impact,
      gravity: 70,
    });
  }

  function falling(x, y) {
    showText("BAIL!", x, y - 170, "#ff8b73", 22, 1);
    emitBurst("impact", x, y - 22, 14, {
      speedMin: 25,
      speedMax: 115,
      lifeMin: 0.2,
      lifeMax: 0.52,
      sizeMin: 2,
      sizeMax: 5,
      color: COLORS.impact,
      gravity: 90,
    });
  }

  function landed({ x, y, perfect = false, failed = false } = {}) {
    if (failed) {
      emitBurst("impact", x, y - 22, 16, {
        speedMin: 35,
        speedMax: 145,
        lifeMin: 0.2,
        lifeMax: 0.55,
        sizeMin: 2,
        sizeMax: 5,
        color: COLORS.impact,
        gravity: 100,
      });
      showText("ROUGH LANDING", x, y - 165, COLORS.impact, 15, 0.8);
      return;
    }

    emitBurst("dust", x, y - 8, perfect ? 18 : 10, {
      speedMin: 18,
      speedMax: perfect ? 82 : 54,
      lifeMin: 0.28,
      lifeMax: perfect ? 0.72 : 0.5,
      sizeMin: 4,
      sizeMax: perfect ? 9 : 7,
      color: perfect ? "#fff0b1" : COLORS.dust,
      gravity: -18,
      driftY: -10,
    });
    if (perfect) {
      emitBurst("spark", x, y - 34, 12, {
        speedMin: 28,
        speedMax: 110,
        lifeMin: 0.24,
        lifeMax: 0.6,
        sizeMin: 2,
        sizeMax: 4,
        color: COLORS.spark,
        gravity: 48,
      });
      showText("PERFECT LANDING!", x, y - 170, "#fff0a8", 19, 1.1);
    }
  }

  function comboLanded(x, y) {
    emitBurst("spark", x, y - 55, 20, {
      speedMin: 32,
      speedMax: 130,
      lifeMin: 0.25,
      lifeMax: 0.68,
      sizeMin: 2,
      sizeMax: 4,
      colors: COLORS.confetti,
      gravity: 38,
    });
    showText("COMBO LANDED!", x, y - 220, "#9df2c1", 18, 1.15);
  }

  function levelUnlocked() {
    for (const x of [230, 1050]) {
      emitBurst("spark", x, 280, 18, {
        speedMin: 45,
        speedMax: 130,
        lifeMin: 0.35,
        lifeMax: 0.85,
        sizeMin: 2,
        sizeMax: 5,
        colors: ["#ffd166", "#80d9b1", "#fff1b1"],
        gravity: 40,
        overlayScreen: "LEVEL_COMPLETED",
      });
    }
    showText("NEW LEVEL UNLOCKED!", 640, 86, "#fff1b1", 24, 1.4, "LEVEL_COMPLETED");
  }

  function onScreenChange(screen) {
    state.activeScreen = screen;
    if (screen === "LEVEL_COMPLETED") {
      for (const x of [230, 1050]) {
        emitBurst("spark", x, 300, 18, {
          speedMin: 35,
          speedMax: 125,
          lifeMin: 0.35,
          lifeMax: 0.9,
          sizeMin: 2,
          sizeMax: 5,
          colors: ["#ffd166", "#80d9b1", "#fff1b1"],
          gravity: 55,
          overlayScreen: screen,
        });
      }
    } else if (screen === "GAME_OVER") {
      for (const x of [220, 1060]) {
        emitBurst("impact", x, 300, 12, {
          speedMin: 25,
          speedMax: 90,
          lifeMin: 0.24,
          lifeMax: 0.65,
          sizeMin: 2,
          sizeMax: 5,
          color: COLORS.impact,
          gravity: 85,
          overlayScreen: screen,
        });
      }
    } else if (screen === "FINAL_VICTORY") {
      emitBurst("confetti", 640, 80, 100, {
        speedMin: 55,
        speedMax: 210,
        lifeMin: 1.4,
        lifeMax: 3.2,
        sizeMin: 6,
        sizeMax: 12,
        colors: COLORS.confetti,
        gravity: 85,
        rotationSpeed: 6,
        drag: 0.99,
        overlayScreen: screen,
      });
      showText("ULTIMATE TRICK MASTER!", 640, 178, "#fff0a8", 27, 1.8);
    }
  }

  function updateParticle(particle, deltaTime) {
    particle.life -= deltaTime;
    particle.vx *= Math.pow(particle.drag, deltaTime * 60);
    particle.vy = particle.vy * Math.pow(particle.drag, deltaTime * 60) +
      particle.gravity * deltaTime;
    particle.x += particle.vx * deltaTime;
    particle.y += particle.vy * deltaTime;
    particle.rotation += particle.rotationSpeed * deltaTime;
    return particle.life > 0;
  }

  function update(deltaTime, screen, player, trickState) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Effects delta time must be a non-negative number.");
    }
    if (screen === "PAUSED") {
      return;
    }

    const frameTime = Math.min(deltaTime, 0.05);
    state.elapsed += frameTime;
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      if (!updateParticle(particles[index], frameTime)) {
        particlePool.push(particles[index]);
        particles.splice(index, 1);
      }
    }
    for (let index = floatingTexts.length - 1; index >= 0; index -= 1) {
      const item = floatingTexts[index];
      item.life -= frameTime;
      item.y += item.vy * frameTime;
      if (item.life <= 0) {
        floatingTexts.splice(index, 1);
      }
    }

    if (state.quality === "OFF") {
      return;
    }
    if (screen === "GAMEPLAY" && player && Math.abs(player.speed) > 90) {
      state.trailElapsed += frameTime;
      if (state.trailElapsed >= (state.quality === "REDUCED" ? 0.13 : 0.075)) {
        state.trailElapsed = 0;
        const color = trickState && trickState.active
          ? COLORS.tricks[trickState.trickType] || "#a9e7ea"
          : "#b9e2dc";
        emitParticle("trail", player.positionX - player.direction * 24, player.positionY - 28, {
          vx: -player.direction * 18,
          vy: 4,
          life: 0.24,
          size: 5,
          color,
          drag: 0.92,
        });
      }
    } else {
      state.trailElapsed = 0;
    }

    if (screen === "FINAL_VICTORY") {
      state.confettiElapsed += frameTime;
      const interval = state.quality === "REDUCED" ? 0.42 : 0.18;
      if (state.confettiElapsed >= interval) {
        state.confettiElapsed = 0;
        emitBurst("confetti", Math.random() * 1280, -8, state.quality === "REDUCED" ? 3 : 7, {
          speedMin: 12,
          speedMax: 48,
          lifeMin: 1.2,
          lifeMax: 2.6,
          sizeMin: 6,
          sizeMax: 12,
          colors: COLORS.confetti,
          gravity: 48,
          rotationSpeed: 6,
          driftY: 22,
          drag: 0.995,
          overlayScreen: screen,
        });
      }
    } else {
      state.confettiElapsed = 0;
    }
  }

  function drawConfettiParticle(context, particle, alpha) {
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = particle.color;
    context.translate(particle.x, particle.y);
    context.rotate(particle.rotation);
    context.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * 0.65);
    context.restore();
  }

  function drawParticle(context, particle, alpha) {
    context.globalAlpha = alpha;
    context.fillStyle = particle.color;
    if (particle.kind === "spark") {
      context.strokeStyle = particle.color;
      context.lineWidth = Math.max(1, particle.size * 0.45);
      context.beginPath();
      context.moveTo(particle.x, particle.y);
      context.lineTo(particle.x - particle.vx * 0.045, particle.y - particle.vy * 0.045);
      context.stroke();
    } else if (particle.kind === "confetti") {
      drawConfettiParticle(context, particle, alpha);
    } else if (particle.kind === "dust") {
      context.beginPath();
      context.ellipse(
        particle.x,
        particle.y,
        particle.size * 1.25,
        particle.size * 0.65,
        particle.rotation,
        0,
        Math.PI * 2,
      );
      context.fill();
    } else {
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawFloatingText(context, item, alpha) {
    context.globalAlpha = alpha;
    context.font = `900 ${item.size}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineWidth = 3;
    context.strokeStyle = "rgb(16 34 48 / 82%)";
    context.strokeText(item.text, item.x, item.y);
    context.fillStyle = item.color;
    context.fillText(item.text, item.x, item.y);
  }

  function draw(context) {
    if (state.quality === "OFF") {
      return;
    }
    context.save();
    for (const particle of particles) {
      if (particle.overlayScreen) {
        continue;
      }
      const alpha = Math.max(0, Math.min(1, particle.life / particle.maxLife));
      drawParticle(context, particle, alpha);
    }
    for (const item of floatingTexts) {
      if (!item.overlayScreen) {
        drawFloatingText(
          context,
          item,
          Math.max(0, Math.min(1, item.life / item.maxLife)),
        );
      }
    }
    context.restore();
  }

  function drawScreenEffects(context, screen) {
    if (state.quality === "OFF") {
      return;
    }
    context.save();
    for (const particle of particles) {
      if (particle.overlayScreen === screen) {
        const opacity = particle.kind === "confetti" ? 0.95 : 0.65;
        const alpha = Math.max(0, Math.min(1, particle.life / particle.maxLife));
        drawParticle(context, particle, alpha * opacity);
      }
    }
    for (const item of floatingTexts) {
      if (item.overlayScreen === screen) {
        drawFloatingText(
          context,
          item,
          Math.max(0, Math.min(1, item.life / item.maxLife)),
        );
      }
    }
    context.restore();
  }

  function getCloudOffset(index) {
    if (state.quality === "OFF") {
      return 0;
    }
    const speeds = [2.4, 1.3, 1.8, 1.1];
    const distance = (state.elapsed * speeds[index % speeds.length]) % 1420;
    return distance;
  }

  function getDiagnostics() {
    return Object.freeze({
      quality: state.quality,
      activeParticles: particles.length,
      pooledParticles: particlePool.length,
      floatingTexts: floatingTexts.length,
      droppedParticles: state.droppedParticles,
      peakParticleCount: state.peakParticleCount,
    });
  }

  window.SkateboardTrick.effects = Object.freeze({
    clear,
    comboFailed,
    comboLanded,
    draw,
    drawScreenEffects,
    getCloudOffset,
    getDiagnostics,
    getQuality,
    falling,
    landed,
    levelUnlocked,
    onScreenChange,
    setQuality,
    showText,
    trickCompleted,
    trickStarted,
    cycleQuality,
    update,
  });
})();
