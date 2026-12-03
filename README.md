# Skateboard Trick

## Game description

Skateboard Trick is a 2D skateboarding game about chaining tricks without
exceeding your balance limits.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript

The project does not use a framework or external game engine.

## Run the project

Open `index.html` in a modern web browser.

## Controls

- Right Arrow: accelerate forward
- Left Arrow: brake, then roll backward
- A / D: adjust skateboard balance left / right
- Shift + Right Arrow: accelerate with a temporary speed boost
- Space: jump while grounded
- Z: Ollie while airborne
- X: Kickflip while airborne
- C: Heelflip while airborne
- V: Shove-it while airborne
- B: Varial Flip while airborne
- R: reset the player
- P: pause or resume

Movement, jumping, gravity, and landing on the ground or configured horizontal
platforms are implemented. Airborne tricks can be chained into combos; combo
points use trick base values with x1/x2/x3/x4 combo multipliers and are banked
only after a successful landing. Balance decreases from tricks and sustained
leaning, recovers during normal riding, and can cause a temporary fall at zero.
The game contains exactly five configured levels with sequential unlocks,
individual objectives, and score targets. Progress, completions, and best
scores are saved in browser local storage and persist across refreshes. Level 5
is the final challenge; completing it marks the game complete. To erase saved
progress, use **Settings → Reset Progress** and confirm the warning. Safe,
stable landings gate combo scoring and level objectives; dangerous obstacles
reuse the existing fall and combo-failure system.

Pause with **P** or **Escape**. The pause screen freezes gameplay and offers
resume, current-level restart, settings, and main-menu options. Failed attempts
show a retry/main-menu screen; successful levels show objectives and the next
unlock. Finishing Level 5 opens the final victory screen, where **Play Again**
restarts Level 1 without erasing progress.

Audio uses original procedural music and sound effects through the Web Audio
API. No external audio files are included; `assets/audio/music` and
`assets/audio/effects` are reserved for original or properly licensed assets.
Sound and music volumes, enable switches, and mute preference are saved
separately from game progression.

Player poses transition smoothly between riding, accelerating, braking, jump
preparation, takeoff, tricks, landing, falling, and victory. Trick-specific
board movement, landing particles, score feedback, animated clouds, and Level 5
confetti are rendered by the visual-only effects system. Choose **Settings →
Visual Effects** to cycle between full, reduced, and off; the preference is
saved separately from game progress.
