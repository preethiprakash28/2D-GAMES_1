"use strict";

(function registerAudioManager() {
  const PREFERENCES_KEY = "skateboard-trick-audio-v1";
  const DEFAULT_SETTINGS = Object.freeze({
    soundEnabled: true,
    musicEnabled: true,
    soundVolume: 70,
    musicVolume: 35,
    muted: false,
  });
  const MUSIC_PATTERNS = Object.freeze({
    menu: Object.freeze({
      bpm: 104,
      notes: Object.freeze([
        261.63, 329.63, 392, 329.63, 293.66, 349.23, 392, 349.23,
        261.63, 329.63, 440, 392, 293.66, 349.23, 440, 392,
      ]),
      bass: Object.freeze([130.81, 146.83, 110, 146.83]),
    }),
    gameplay: Object.freeze({
      bpm: 124,
      notes: Object.freeze([
        220, 261.63, 329.63, 261.63, 246.94, 293.66, 369.99, 293.66,
        196, 246.94, 329.63, 246.94, 220, 293.66, 349.23, 293.66,
      ]),
      bass: Object.freeze([110, 123.47, 98, 110]),
    }),
    victory: Object.freeze({
      bpm: 96,
      notes: Object.freeze([
        392, 493.88, 587.33, 783.99, 698.46, 587.33, 493.88, 587.33,
        440, 554.37, 659.25, 880, 783.99, 659.25, 554.37, 659.25,
      ]),
      bass: Object.freeze([196, 220, 174.61, 220]),
    }),
  });
  const EFFECTS = Object.freeze({
    acceleration: {
      cooldown: 0.14,
      notes: [
        { frequency: 250, slideTo: 390, duration: 0.12, waveform: "triangle", gain: 0.18 },
      ],
    },
    jump: {
      cooldown: 0.12,
      notes: [
        { frequency: 310, slideTo: 520, duration: 0.16, waveform: "sine", gain: 0.2 },
      ],
    },
    landing: {
      cooldown: 0.1,
      notes: [
        { frequency: 125, slideTo: 72, duration: 0.11, waveform: "triangle", gain: 0.24 },
      ],
    },
    "perfect-landing": {
      cooldown: 0.18,
      notes: [
        { frequency: 523.25, duration: 0.12, waveform: "sine", gain: 0.17 },
        { frequency: 659.25, delay: 0.07, duration: 0.16, waveform: "sine", gain: 0.16 },
      ],
    },
    fall: {
      cooldown: 0.3,
      notes: [
        { frequency: 390, slideTo: 95, duration: 0.42, waveform: "sawtooth", gain: 0.14 },
      ],
    },
    "game-over": {
      cooldown: 0.4,
      notes: [
        { frequency: 392, slideTo: 262, duration: 0.2, waveform: "triangle", gain: 0.13 },
        { frequency: 262, slideTo: 196, delay: 0.16, duration: 0.32, waveform: "triangle", gain: 0.14 },
      ],
    },
    collision: {
      cooldown: 0.18,
      noise: { duration: 0.11, gain: 0.2, frequency: 620 },
      notes: [
        { frequency: 150, slideTo: 70, duration: 0.15, waveform: "square", gain: 0.1 },
      ],
    },
    ollie: {
      cooldown: 0.08,
      notes: [
        { frequency: 390, slideTo: 540, duration: 0.13, waveform: "triangle", gain: 0.13 },
      ],
    },
    kickflip: {
      cooldown: 0.08,
      notes: [
        { frequency: 580, slideTo: 760, duration: 0.12, waveform: "square", gain: 0.1 },
      ],
    },
    heelflip: {
      cooldown: 0.08,
      notes: [
        { frequency: 670, slideTo: 480, duration: 0.12, waveform: "triangle", gain: 0.12 },
      ],
    },
    "shove-it": {
      cooldown: 0.08,
      notes: [
        { frequency: 340, slideTo: 440, duration: 0.12, waveform: "sine", gain: 0.15 },
      ],
    },
    "varial-flip": {
      cooldown: 0.08,
      notes: [
        { frequency: 460, slideTo: 720, duration: 0.18, waveform: "square", gain: 0.12 },
        { frequency: 690, delay: 0.06, slideTo: 510, duration: 0.13, waveform: "triangle", gain: 0.08 },
      ],
    },
    "combo-start": {
      cooldown: 0.12,
      notes: [
        { frequency: 392, duration: 0.12, waveform: "sine", gain: 0.12 },
        { frequency: 523.25, delay: 0.06, duration: 0.16, waveform: "sine", gain: 0.12 },
      ],
    },
    "combo-multiplier": {
      cooldown: 0.1,
      notes: [
        { frequency: 523.25, duration: 0.1, waveform: "triangle", gain: 0.12 },
        { frequency: 659.25, delay: 0.05, duration: 0.1, waveform: "triangle", gain: 0.12 },
        { frequency: 783.99, delay: 0.1, duration: 0.14, waveform: "triangle", gain: 0.13 },
      ],
    },
    "combo-landed": {
      cooldown: 0.2,
      notes: [
        { frequency: 392, duration: 0.18, waveform: "sine", gain: 0.12 },
        { frequency: 493.88, delay: 0.05, duration: 0.2, waveform: "sine", gain: 0.12 },
        { frequency: 587.33, delay: 0.1, duration: 0.24, waveform: "sine", gain: 0.12 },
      ],
    },
    "combo-failed": {
      cooldown: 0.2,
      notes: [
        { frequency: 330, slideTo: 210, duration: 0.2, waveform: "triangle", gain: 0.14 },
      ],
    },
    "button-click": {
      cooldown: 0.045,
      notes: [
        { frequency: 720, duration: 0.035, waveform: "sine", gain: 0.08 },
      ],
    },
    "menu-select": {
      cooldown: 0.08,
      notes: [
        { frequency: 520, duration: 0.08, waveform: "sine", gain: 0.1 },
        { frequency: 660, delay: 0.04, duration: 0.09, waveform: "sine", gain: 0.1 },
      ],
    },
    "level-unlock": {
      cooldown: 0.3,
      notes: [
        { frequency: 523.25, duration: 0.12, waveform: "triangle", gain: 0.14 },
        { frequency: 659.25, delay: 0.08, duration: 0.14, waveform: "triangle", gain: 0.14 },
        { frequency: 783.99, delay: 0.16, duration: 0.2, waveform: "triangle", gain: 0.14 },
      ],
    },
    "level-complete": {
      cooldown: 0.3,
      notes: [
        { frequency: 392, duration: 0.2, waveform: "sine", gain: 0.13 },
        { frequency: 493.88, delay: 0.08, duration: 0.23, waveform: "sine", gain: 0.13 },
        { frequency: 587.33, delay: 0.16, duration: 0.28, waveform: "sine", gain: 0.13 },
      ],
    },
    "final-victory": {
      cooldown: 0.6,
      notes: [
        { frequency: 392, duration: 0.28, waveform: "sine", gain: 0.16 },
        { frequency: 493.88, delay: 0.1, duration: 0.3, waveform: "sine", gain: 0.15 },
        { frequency: 587.33, delay: 0.2, duration: 0.34, waveform: "sine", gain: 0.15 },
        { frequency: 783.99, delay: 0.3, duration: 0.48, waveform: "triangle", gain: 0.17 },
      ],
    },
  });
  const loadedEffects = new Map();
  const loadedMusic = new Map();
  const lastEffectTimes = new Map();
  const recentEffects = [];
  const pendingEffects = [];
  const warnedErrors = new Set();
  let settings = loadPreferences();
  let audioContext = null;
  let effectsGain = null;
  let musicGain = null;
  let rollGain = null;
  let rollingSource = null;
  let loadedMusicSource = null;
  let loadedMusicScene = null;
  let musicTimer = null;
  let musicStep = 0;
  let nextMusicTime = 0;
  let currentScene = "menu";
  let musicPaused = false;
  let unlocked = false;

  function warnOnce(key, message, error) {
    if (warnedErrors.has(key)) {
      return;
    }
    warnedErrors.add(key);
    console.warn(`[audio] ${message}`, error);
  }

  function loadPreferences() {
    let serialized;
    try {
      serialized = window.localStorage.getItem(PREFERENCES_KEY);
    } catch (error) {
      warnOnce("read-preferences", "Could not read audio preferences; using defaults.", error);
      return { ...DEFAULT_SETTINGS };
    }
    if (serialized === null) {
      return { ...DEFAULT_SETTINGS };
    }

    try {
      const saved = JSON.parse(serialized);
      if (
        !saved ||
        typeof saved !== "object" ||
        typeof saved.soundEnabled !== "boolean" ||
        typeof saved.musicEnabled !== "boolean" ||
        typeof saved.muted !== "boolean" ||
        !Number.isInteger(saved.soundVolume) ||
        saved.soundVolume < 0 ||
        saved.soundVolume > 100 ||
        !Number.isInteger(saved.musicVolume) ||
        saved.musicVolume < 0 ||
        saved.musicVolume > 100
      ) {
        throw new TypeError("Audio preference data has an invalid shape.");
      }
      return {
        soundEnabled: saved.soundEnabled,
        musicEnabled: saved.musicEnabled,
        soundVolume: saved.soundVolume,
        musicVolume: saved.musicVolume,
        muted: saved.muted,
      };
    } catch (error) {
      warnOnce("invalid-preferences", "Saved audio preferences are invalid; using defaults.", error);
      return { ...DEFAULT_SETTINGS };
    }
  }

  function persistPreferences() {
    try {
      window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(settings));
      return true;
    } catch (error) {
      warnOnce("write-preferences", "Could not save audio preferences.", error);
      return false;
    }
  }

  function getSettings() {
    return Object.freeze({ ...settings });
  }

  function ensureContext() {
    if (audioContext) {
      return audioContext;
    }
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      warnOnce("unsupported", "Web Audio is unavailable; audio playback is disabled.");
      return null;
    }

    try {
      audioContext = new AudioContextConstructor();
      effectsGain = audioContext.createGain();
      musicGain = audioContext.createGain();
      rollGain = audioContext.createGain();
      rollGain.connect(effectsGain);
      effectsGain.connect(audioContext.destination);
      musicGain.connect(audioContext.destination);
      applyVolumes();
      return audioContext;
    } catch (error) {
      audioContext = null;
      warnOnce("context-create", "Could not initialize Web Audio; audio playback is disabled.", error);
      return null;
    }
  }

  function rampGain(node, value, timeConstant = 0.035) {
    if (!audioContext || !node) {
      return;
    }
    try {
      node.gain.cancelScheduledValues(audioContext.currentTime);
      node.gain.setTargetAtTime(value, audioContext.currentTime, timeConstant);
    } catch (error) {
      warnOnce("gain-update", "Could not update an audio volume.", error);
    }
  }

  function applyVolumes() {
    if (!audioContext) {
      return;
    }
    const muted = settings.muted;
    const effectsLevel = settings.soundEnabled && !muted
      ? (settings.soundVolume / 100) ** 2 * 0.24
      : 0;
    const musicLevel = settings.musicEnabled && !muted
      ? (settings.musicVolume / 100) ** 2 * 0.18
      : 0;
    rampGain(effectsGain, effectsLevel);
    rampGain(musicGain, musicLevel);
    if (!settings.soundEnabled || muted || settings.soundVolume === 0) {
      stopRolling();
    }
    syncMusic();
  }

  function unlock() {
    const context = ensureContext();
    if (!context) {
      return false;
    }
    unlocked = true;
    if (context.state === "suspended") {
      try {
        context.resume().then(() => {
          applyVolumes();
          const queued = pendingEffects.splice(0);
          for (const effect of queued) {
            playEffect(effect);
          }
        }).catch((error) => {
          warnOnce("resume", "Could not resume the audio context.", error);
        });
      } catch (error) {
        warnOnce("resume", "Could not resume the audio context.", error);
        return false;
      }
    } else {
      applyVolumes();
    }
    return true;
  }

  function playToneAt(
    frequency,
    duration,
    destination,
    {
      waveform = "sine",
      gain = 0.12,
      slideTo = null,
    } = {},
    startTime = audioContext.currentTime,
  ) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const endTime = startTime + duration;
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    if (slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(slideTo, endTime);
    }
    envelope.gain.setValueAtTime(0.0001, startTime);
    envelope.gain.linearRampToValueAtTime(gain, startTime + Math.min(0.018, duration / 4));
    envelope.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.start(startTime);
    oscillator.stop(endTime + 0.015);
  }

  function playNoiseAt(duration, destination, gain, cutoff, startTime = audioContext.currentTime) {
    const frameCount = Math.max(1, Math.floor(audioContext.sampleRate * duration));
    const buffer = audioContext.createBuffer(1, frameCount, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < frameCount; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
    }

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const envelope = audioContext.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    envelope.gain.setValueAtTime(gain, startTime);
    envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(destination);
    source.start(startTime);
    source.stop(startTime + duration + 0.01);
  }

  function playSynthEffect(effect, startTime) {
    if (effect.noise) {
      playNoiseAt(
        effect.noise.duration,
        effectsGain,
        effect.noise.gain,
        effect.noise.frequency,
        startTime,
      );
    }
    for (const note of effect.notes || []) {
      playToneAt(
        note.frequency,
        note.duration,
        effectsGain,
        note,
        startTime + (note.delay || 0),
      );
    }
  }

  function playEffect(name) {
    if (
      !unlocked ||
      !settings.soundEnabled ||
      settings.muted ||
      settings.soundVolume === 0
    ) {
      return false;
    }
    const context = ensureContext();
    if (!context) {
      return false;
    }
    if (context.state !== "running") {
      if (unlocked && !pendingEffects.includes(name) && pendingEffects.length < 8) {
        pendingEffects.push(name);
      }
      return false;
    }
    const now = context.currentTime;
    const previousTime = lastEffectTimes.get(name) ?? -Infinity;
    const effect = EFFECTS[name];
    if (!loadedEffects.has(name) && !effect) {
      return false;
    }
    if (now - previousTime < (effect?.cooldown ?? 0.08)) {
      return false;
    }

    try {
      const buffer = loadedEffects.get(name);
      if (buffer) {
        try {
          const source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(effectsGain);
          source.start();
        } catch (error) {
          loadedEffects.delete(name);
          warnOnce(`effect-buffer-${name}`, `Could not play loaded sound effect "${name}"; using its synthesized fallback.`, error);
          if (!effect) {
            return false;
          }
          playSynthEffect(effect, now);
        }
      } else {
        playSynthEffect(effect, now);
      }
      lastEffectTimes.set(name, now);
      recentEffects.push(name);
      if (recentEffects.length > 16) {
        recentEffects.shift();
      }
      return true;
    } catch (error) {
      warnOnce(`effect-${name}`, `Could not play the "${name}" sound effect.`, error);
      return false;
    }
  }

  function stopRolling() {
    if (!rollingSource) {
      return;
    }
    rampGain(rollingSource.gain, 0, 0.06);
    const source = rollingSource.source;
    rollingSource = null;
    try {
      source.stop(audioContext.currentTime + 0.05);
    } catch (error) {
      warnOnce("stop-roll", "Could not stop the skateboard rolling sound.", error);
    }
  }

  function updateRolling(speed, grounded, fallen) {
    if (
      !unlocked ||
      !settings.soundEnabled ||
      settings.muted ||
      settings.soundVolume === 0 ||
      !grounded ||
      fallen ||
      !Number.isFinite(speed) ||
      Math.abs(speed) < 22
    ) {
      stopRolling();
      return false;
    }
    const context = ensureContext();
    if (!context || context.state !== "running") {
      return false;
    }

    try {
      if (!rollingSource) {
        const frameCount = context.sampleRate;
        const buffer = context.createBuffer(1, frameCount, context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let index = 0; index < frameCount; index += 1) {
          data[index] = (Math.random() * 2 - 1) * 0.35;
        }
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        source.buffer = buffer;
        source.loop = true;
        filter.type = "lowpass";
        filter.frequency.value = 540;
        source.connect(filter);
        filter.connect(gain);
        gain.connect(effectsGain);
        source.start();
        rollingSource = { source, gain };
      }
      const speedAmount = Math.min(Math.abs(speed) / 300, 1);
      rampGain(rollingSource.gain, 0.16 + speedAmount * 0.3, 0.08);
      return true;
    } catch (error) {
      warnOnce("rolling", "Could not play the skateboard rolling sound.", error);
      stopRolling();
      return false;
    }
  }

  function stopMusicTimer() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function stopLoadedMusic() {
    if (!loadedMusicSource) {
      return;
    }
    const source = loadedMusicSource;
    loadedMusicSource = null;
    loadedMusicScene = null;
    try {
      source.stop();
    } catch (error) {
      warnOnce("stop-music", "Could not stop a loaded music track.", error);
    }
  }

  function canPlayMusic() {
    return Boolean(
      audioContext &&
      unlocked &&
      !musicPaused &&
      settings.musicEnabled &&
      !settings.muted &&
      settings.musicVolume > 0 &&
      audioContext.state === "running",
    );
  }

  function startLoadedMusic(scene) {
    const buffer = loadedMusic.get(scene);
    if (!buffer) {
      return false;
    }
    if (loadedMusicSource && loadedMusicScene === scene) {
      return true;
    }
    stopLoadedMusic();
    try {
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(musicGain);
      source.start();
      loadedMusicSource = source;
      loadedMusicScene = scene;
      return true;
    } catch (error) {
      warnOnce(`music-${scene}`, `Could not play the "${scene}" music track.`, error);
      return false;
    }
  }

  function scheduleMusic() {
    if (!canPlayMusic()) {
      stopMusicTimer();
      rampGain(musicGain, 0);
      return;
    }
    try {
      const pattern = MUSIC_PATTERNS[currentScene];
      if (!pattern) {
        return;
      }
      const stepDuration = 60 / pattern.bpm / 2;
      const horizon = audioContext.currentTime + 0.14;
      while (nextMusicTime < horizon) {
        const step = musicStep % pattern.notes.length;
        const noteTime = nextMusicTime;
        playToneAt(
          pattern.notes[step],
          stepDuration * 0.82,
          musicGain,
          { waveform: "triangle", gain: 0.16 },
          noteTime,
        );
        if (step % 4 === 0) {
          const bass = pattern.bass[Math.floor(step / 4) % pattern.bass.length];
          playToneAt(
            bass,
            stepDuration * 1.65,
            musicGain,
            { waveform: "sine", gain: 0.18 },
            noteTime,
          );
        }
        musicStep += 1;
        nextMusicTime += stepDuration;
      }
    } catch (error) {
      warnOnce("music-synth", "Could not synthesize the background music.", error);
      stopMusicTimer();
      rampGain(musicGain, 0);
    }
  }

  function startSynthMusic() {
    if (musicTimer !== null || !canPlayMusic()) {
      return;
    }
    nextMusicTime = audioContext.currentTime + 0.04;
    scheduleMusic();
    musicTimer = window.setInterval(scheduleMusic, 50);
  }

  function syncMusic() {
    if (!audioContext) {
      return;
    }
    if (!canPlayMusic()) {
      stopMusicTimer();
      rampGain(musicGain, 0);
      return;
    }

    rampGain(musicGain, (settings.musicVolume / 100) ** 2 * 0.18);
    if (loadedMusic.has(currentScene)) {
      stopMusicTimer();
      if (!startLoadedMusic(currentScene)) {
        startSynthMusic();
      }
    } else {
      stopLoadedMusic();
      startSynthMusic();
    }
  }

  function setScene(scene) {
    if (!Object.hasOwn(MUSIC_PATTERNS, scene)) {
      throw new RangeError(`Unknown audio scene: ${scene}`);
    }
    if (scene !== currentScene) {
      stopMusicTimer();
      stopLoadedMusic();
      currentScene = scene;
      musicStep = 0;
      nextMusicTime = 0;
    }
    musicPaused = false;
    syncMusic();
  }

  function pauseMusic() {
    musicPaused = true;
    stopMusicTimer();
    rampGain(musicGain, 0, 0.06);
    stopRolling();
  }

  function resumeMusic() {
    musicPaused = false;
    syncMusic();
  }

  function stopMusic() {
    musicPaused = true;
    stopMusicTimer();
    stopLoadedMusic();
    rampGain(musicGain, 0, 0.04);
  }

  function setPreference(name, value) {
    settings[name] = value;
    persistPreferences();
    applyVolumes();
  }

  function setSoundEnabled(enabled) {
    if (typeof enabled !== "boolean") {
      throw new TypeError("Sound enabled must be a boolean.");
    }
    setPreference("soundEnabled", enabled);
  }

  function setMusicEnabled(enabled) {
    if (typeof enabled !== "boolean") {
      throw new TypeError("Music enabled must be a boolean.");
    }
    setPreference("musicEnabled", enabled);
  }

  function setSoundVolume(volume) {
    if (!Number.isInteger(volume) || volume < 0 || volume > 100) {
      throw new RangeError("Sound volume must be an integer from 0 to 100.");
    }
    setPreference("soundVolume", volume);
  }

  function setMusicVolume(volume) {
    if (!Number.isInteger(volume) || volume < 0 || volume > 100) {
      throw new RangeError("Music volume must be an integer from 0 to 100.");
    }
    setPreference("musicVolume", volume);
  }

  function setMuted(muted) {
    if (typeof muted !== "boolean") {
      throw new TypeError("Muted must be a boolean.");
    }
    setPreference("muted", muted);
  }

  async function decodeAudioFile(url) {
    if (typeof url !== "string" || url.trim() === "") {
      throw new TypeError("An audio file URL is required.");
    }
    const context = ensureContext();
    if (!context) {
      return null;
    }
    const response = await window.fetch(url);
    if (!response.ok) {
      throw new Error(`Audio request failed with status ${response.status}.`);
    }
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async function loadSoundEffect(name, url) {
    if (typeof name !== "string" || name.trim() === "") {
      throw new TypeError("A sound effect name is required.");
    }
    try {
      const buffer = await decodeAudioFile(url);
      if (!buffer) {
        return false;
      }
      loadedEffects.set(name, buffer);
      return true;
    } catch (error) {
      warnOnce(`load-effect-${name}`, `Could not load sound effect "${name}"; synthesized fallback remains available.`, error);
      return false;
    }
  }

  async function loadMusicTrack(scene, url) {
    if (!Object.hasOwn(MUSIC_PATTERNS, scene)) {
      throw new RangeError(`Unknown audio scene: ${scene}`);
    }
    try {
      const buffer = await decodeAudioFile(url);
      if (!buffer) {
        return false;
      }
      loadedMusic.set(scene, buffer);
      if (currentScene === scene) {
        syncMusic();
      }
      return true;
    } catch (error) {
      warnOnce(`load-music-${scene}`, `Could not load music for "${scene}"; synthesized fallback remains active.`, error);
      return false;
    }
  }

  function getDiagnostics() {
    return Object.freeze({
      supported: Boolean(window.AudioContext || window.webkitAudioContext),
      unlocked,
      scene: currentScene,
      musicActive: Boolean(
        canPlayMusic() && (musicTimer || loadedMusicSource),
      ),
      musicPaused,
      rolling: Boolean(rollingSource),
      loadedEffectNames: Object.freeze([...loadedEffects.keys()]),
      loadedMusicScenes: Object.freeze([...loadedMusic.keys()]),
      recentEffects: Object.freeze([...recentEffects]),
      contextState: audioContext ? audioContext.state : "not-created",
      settings: getSettings(),
    });
  }

  window.SkateboardTrick.audio = Object.freeze({
    getSettings,
    getDiagnostics,
    loadMusicTrack,
    loadSoundEffect,
    pauseMusic,
    playEffect,
    stopMusic,
    resumeMusic,
    setMuted,
    setMusicEnabled,
    setMusicVolume,
    setScene,
    setSoundEnabled,
    setSoundVolume,
    unlock,
    updateRolling,
  });
})();
