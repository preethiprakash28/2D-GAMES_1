# Skateboard Trick

Skateboard Trick is a 2D HTML5 Canvas game about chaining tricks without
exceeding your balance limits.

## Features

- Responsive 1280 × 720 Canvas gameplay with keyboard controls.
- Acceleration, braking, jumping, gravity, ramps, platforms, and collision checks.
- Five tricks: Ollie, Kickflip, Heelflip, Shove-it, and Varial Flip.
- Trick combos, landing-gated scoring, balance management, and fall recovery.
- Five individually designed levels with objectives, score targets, and sequential unlocks.
- Saved completions, unlocked levels, and best scores using browser localStorage.
- Main menu, level select, instructions, settings, pause, game-over, completion,
  and final-victory screens.
- Procedural Web Audio music and effects, plus configurable visual effects.
- No frameworks, game engines, external packages, or external media assets.

## Controls

| Key | Action |
| --- | --- |
| Right Arrow | Accelerate |
| Left Arrow | Brake, then roll backward |
| Shift + Right Arrow | Accelerate with a temporary boost |
| A / D | Adjust balance left / right |
| Space | Jump while grounded |
| Z | Ollie while airborne |
| X | Kickflip while airborne |
| C | Heelflip while airborne |
| V | Shove-it while airborne |
| B | Varial Flip while airborne |
| R | Reset the skater to the current level's start |
| P / Escape | Pause or resume gameplay |
| Arrow keys, Enter, Space | Navigate menus and activate selections |

Mouse and touch pointer input can also select on-screen buttons.

## The five levels

| Level | Difficulty | Target | Challenge |
| --- | --- | ---: | --- |
| Beginner Skatepark | Easy | 500 | Reach the far landing area, land an Ollie, and maintain balance. |
| Trick Combination | Easy–Medium | 1,000 | Land multiple distinct tricks in a safe combo. |
| Balance Challenge | Medium | 1,800 | Build a three-trick combo and land in a marked safe zone. |
| Advanced Skatepark | Hard | 2,800 | Navigate elevated platforms and ramps, then land a four-trick combo. |
| Ultimate Trick Challenge | Very Hard | 4,000 | Clear the final obstacles and land a five-trick combo on the final platform. |

Only the first level is initially unlocked. Completing a level unlocks the next;
Level 5 is the final level. There is no Level 6.

## Run with VS Code and Live Server

1. Open this project folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not already installed.
3. Open `index.html`, right-click in the editor, and choose **Open with Live Server**.
4. Play in the browser tab opened by Live Server.

Alternatively, open `index.html` directly in a modern browser. No dependency
installation or build step is required.

## Project structure

```text
.
├── index.html
├── style.css
├── README.md
├── data/
│   └── level-data.js
├── js/
│   ├── audio.js
│   ├── balance.js
│   ├── collision.js
│   ├── effects.js
│   ├── game.js
│   ├── hud.js
│   ├── input.js
│   ├── levels.js
│   ├── main.js
│   ├── menu.js
│   ├── physics.js
│   ├── player.js
│   ├── scoring.js
│   └── tricks.js
└── assets/
    ├── audio/
    │   ├── effects/
    │   └── music/
    ├── backgrounds/
    ├── images/
    └── sprites/
```

Backgrounds and character art are rendered with Canvas. Audio is synthesized
through Web Audio; the asset directories are reserved for future original or
properly licensed media.
