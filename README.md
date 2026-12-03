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
- R: reset the player
- P: pause or resume

Movement, jumping, gravity, and landing on the ground or configured horizontal
platforms are implemented. Airborne tricks can be chained into combos; combo
points use trick base values with x1/x2/x3/x4 combo multipliers and are banked
only after a successful landing. Balance decreases from tricks and sustained
leaning, recovers during normal riding, and can cause a temporary fall at zero.
Collision data and reusable ground, platform, Bezier-ramp, and obstacle checks
are prepared for exactly five level profiles. Dangerous obstacle collisions
reuse the fall and combo-failure system. Full level layouts and level selection
are not implemented yet. Trick and combo points are banked on a safe landing,
with normal or perfect landing bonuses. Each of the five level profiles has
its own score target; reaching a target is reported without starting level
progression.
