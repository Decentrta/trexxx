# LOOK_GUIDE.md — the lamp look (kit 2.1)

The channel's picture style from episode 2 on: one light source per scene, textured surfaces, human
proportions, hands that do the work. It is opt-in per character, so older episodes render as before.
Working example: `shorts/style_test/style_test.js` (four shots). Copy from it.

## 1. A character

```js
const you = R.character({ id: 'you', proportions: 'documentary', look: { ...CAST.WORKMAN, style: 'lamp' } });
```

| Who | proportions |
|---|---|
| adult | `documentary` (6.3 heads) |
| about 13 | `teen` |
| about 8 | `child` |

Never use `chibi` or `explainer` in a lamp scene. `bottom: 'kilt'` is a kilt tied at the hips.

## 2. One light per scene

```js
const lamp = LT.lamp(t, { x, y, r: 900 });         // flicker: 0.15 for electric light, 1 for a flame
FAR    LT.rock | LT.planks   then LT.glow(fc, lamp)
MID    LT.floor, R.wallShadow(mc, you, lt, M, lamp, { spread: 1.4, color: <a dark tone of the wall> })
NEAR   PE.figure(nc, you, lt, M, { framing: 'mediumClose', hooks: { light: lamp } })   // same lamp, every figure
FRONT  LT.dark(vc, lamp)                            // what the lamp does not reach
```

Every figure and arm in the shot gets the same `lamp`. Draw the shadow before the figure. The caption band
starts at y 908: keep the lamp, hands and tools above it.

## 3. Hands that work

* **Tool in hand:** `R.motion({ …, hold: { N: { draw(ctx, hr, u, flat) { … } } } })`. Draw in the hand frame: y runs
  along the forearm, x across the palm, `hr` is the hand radius. If `flat` is set, draw one flat shape in that colour.
* **Aim with `reach`** in canvas px; work out where the tool's end lands from the hand, not the other way round.
* **One rhythm function** drives hand, body, chips and sound (see `swing` in the example).
* **Insert:** `R.arm(ctx, { from, elbow, to, w, skin, sleeve, cuff, shape, hold, light })` for writing, pressing, holding.
  If the hand touches something, draw both on the same depth layer, or parallax pulls them apart.

## 4. Framing

* `mediumClose` = figure 480–820 px. At least a third of hero shots use it or an insert.
* `reframe: { z, x, y }` on a shot object crops the whole scene in on a point. The caption guard uses the
  un-cropped position, so look at the still.
* Order within a section: place → working figure → hands.

## 5. Check without eyes

`node ../../look.js` flags STILL, DARK, LOST, EMPTY and SMALL. Fix the shot, never the limits. Limits are a floor:
the contact sheet still goes to someone who can see before the film is approved.

## 6. Do not

* Mix lamp and classic figures in one film.
* Show drawn signs as if they were a real text: label them ILLUSTRATION.
* Add a second light without a visible source.
