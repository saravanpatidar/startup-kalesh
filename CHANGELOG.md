# Changelog

## 1.1.0: post-MVP upgrade

### Difficulty
- Easy, **Normal (default)** and Nightmare (`game/systems/difficulty.ts`). Each changes time limits, stress, energy drain, coffee cooldown, event frequency, deadlines, queue size, mini-game complexity and the score multiplier (×0.7 / ×1 / ×1.75).
- All nine mini-games have three tiers: more steps and rounds, narrower targets, hidden checklists, fewer lives.
- Risk and reward: a combo multiplier for clean tasks and events in a row, and a speed bonus for finishing early. A mistake resets the combo.
- Time limits never drop below a per-task "human minimum", whatever the difficulty and character.

### Characters
- Six playable: Junior Developer plus Frontend, Backend, Product Manager, Intern and QA.
- Each has its own speed, time limits by task type, bug chance, stress and energy rates, look, dialogue and an ability (**F** or the on-screen button).

### Chaos
- Ten new events, 15 in total, each with its own interaction: sentence building, scope cutting, git bisect, cable matching, buzzword clapping, lights-out switches, a fleeing Decline button, an assertiveness meter, whack-a-failing-test and a memory sequence.
- Four events need you to run somewhere first, and two are delivered by the walking manager.
- No event repeats within a shift, only one is live at a time, and none starts too late to finish.

### Replayability
- Daily challenge: the date fixes character, sprint theme, task and event order and a bonus goal.
- Seven sprint themes that change the task mix or bend a rule.
- Personal best per difficulty and per day (the 1.0 best carries over to Normal).
- 14 achievements, and more ending messages.

### Visuals
- Day-to-night lighting, emergency recolouring and screen effects, confetti bursts, drink, fidget and victory animations, per-character accessories.
- End-of-shift close-up, score count-up and confetti or falling paperwork on the results screen.

### Changed behaviour
- Normal is much harder than 1.0.
- Events come from a pool of 15, so a shift shows only some of them.
- StackOverflow, coffee, headphones, controls, sharing and saved settings work as before.

### Fixed
- On touch screens, the StackOverflow button was hidden behind task popups in 1.0. It (and the ability button, where useful) is now inside the popup.

### Balance (simulated players, 200 shifts per cell)
Share of shifts survived. The player model adds walking and reaction time and makes mistakes; it is not a substitute for playtesting.

| | Expert | Average | Weak | Does nothing |
|---|---|---|---|---|
| Easy | 100% | 99% | 83% | 1% |
| Normal | 97% | 68% | 27% | 0% |
| Nightmare | 52% | 17% | 0% | 0% |
