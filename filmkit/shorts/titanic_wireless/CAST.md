# CAST.md — who is on screen, what they wear, what they hold, and how big everything is

Episode: **What did a Titanic wireless operator actually do all day?** (On Watch)
Read with `script.txt`, `SHOTPLAN.md`, `facts.json` and the reference specs in `filmkit/refs/`.

Every costume is a claim. Items marked **(sourced)** come from a source listed at the end.
Items marked **(est.)** are period-typical guesses: before the final video, compare them with the
photographs named under each character and fix what differs. No character is a portrait. They
are stylised figures in the kit's look, but clothes, age, props and scale must be right.

**Verification status (14 Dec 2026):** ages for Phillips, Bride, Cottam, Evans, Smith and Rostron
are now **sourced** (inquiry transcripts and the biographies below). The costume **(est.)** items
could NOT be compared against the photographs in this sandbox (no image access): the Phillips
portrait and the Fr. Browne Marconi-room photograph check remains open for the human. Text
sources confirm the Marconi company uniform and brass buttons existed (element14 blog; Marconi
uniform buttons, Harveys London, 1912).

---

## 1. The scale rule for every shot

One scene, one scale: `const SC = PR.scene({ pxPerM, x0, baseY })`; people with
`{ scene: SC, heightM }`; objects with `SC.draw(ctx, PR.load(id), …)`. R3 fails a frame that mixes
scales. Nobody's real height is recorded in these sources, so all adults use the same estimate.

| Thing | Real size | Status | Use |
|---|---|---|---|
| Adult man (all four operators, both captains) | 1.73 m tall | est. (no records; British adult male of the period) | `heightM: 1.73` |
| Adult hand, wrist to fingertip | 0.19 m | est. | the hand on the key covers ~⅔ of its length |
| Morse key | 0.29 m long × 0.085 m high | **sourced** (`refs/morse_key.json`) | sits under the right hand, knob nearest the operator |
| Magnetic detector ("Maggie") | 0.542 m wide × 0.241 m high | **sourced** (`refs/magnetic_detector.json`) | on the desk to the right of the tuner |
| Multiple tuner | 0.483 m wide × 0.133 m high | **sourced** (`refs/multiple_tuner.json`) | on the desk, centre, behind the key |
| Desk top | 0.76 m above the floor, 0.60 m deep, ~2.2 m long | est. | the operator's elbows rest at desk height when seated |
| Chair seat | 0.45 m | est. | pose `sit` |
| Headphones | band ~0.17 m wide, earpieces ~0.06 m across | est. | rig accessory `headset` |
| Message form ("Marconigram") | ~0.21 × 0.13 m | est. | cream paper, printed header |
| Wall clock | ~0.30 m across | est. | above the desk |
| Room height | ~2.4 m | est. | deckhead just above a standing man's cap |
| RMS Titanic | 269.1 m long, 53.3 m keel to funnel top | **sourced** (`refs/titanic.json`) | 4 funnels |
| RMS Carpathia | 170.1 m long | **sourced** (`refs/carpathia.json`) | 1 red funnel, black top; 4 masts |
| SS Californian | 136.4 m long | **sourced** (`refs/californian.json`) | 1 pink funnel, black top; 4 masts |

What the ratios mean on screen:
* Seated at the desk, the operator's head is about 1.25 m above the floor, about 0.5 m above the
  desk top. The key is shorter than his forearm. The Maggie is wider than his shoulders (~0.45 m).
* Titanic is 156 people long. Next to it, Carpathia is about ⅔ of its length and the Californian
  about ½. The "three ships to scale" shot (SHOTPLAN SH24) must show exactly that.

## 2. The operators' uniform (shared look)

The Marconi operators were company employees, not ship's crew, and wore the Marconi uniform
**(sourced)**: the company badge on the cap and wireless-officer insignia on the sleeves **(sourced)**.

| Item | Look | Status |
|---|---|---|
| Jacket | dark navy, double-breasted reefer, two rows of brass buttons | est. (period merchant-officer cut; check photos) |
| Trousers | same navy | est. |
| Shirt and tie | white stiff collar, black tie | est. |
| Cap | navy peaked cap with a gold company badge at the front | badge **(sourced)**, colours est. |
| Sleeve insignia | thin gold braid near each cuff | **(sourced)** that insignia existed; form est. |
| Shoes | black | est. |

Rig2 starting point (preset `officer1912` minus the beard):

```js
const MARCONI = { top: '#1d2740', bottomColor: '#1d2740', buttons: '#c9a64a', jacket: 0.14,
  collar: 'shirt', shirt: '#f2efe6', tie: '#16161a', shoes: '#141210',
  hat: 'peaked', hatColor: '#1d2740', facialHair: 'none',   // rig2 `badge` draws on the CHEST, not the cap: don't use it
  accessories: ['headset'], headsetColor: '#2b2e36' };
// cap badge: rig2 has no cap badge — add a small #c9a64a oval on the cap front in the episode, or leave it out (log it).
// sleeve braid: rig2 has no cuff bands yet — add two thin #c9a64a bands at the cuffs in the episode,
// or leave them out (log it in QA_REPORT). Indoors at the desk the cap hangs on a hook (est.).
```

## 3. Characters

**The looks in `cast.js` win over the `Rig:` lines below** (29 Dec 2026). They are est. and made to be told apart: Phillips dark hair and jacket; Bride fair hair, grey waistcoat, shirtsleeves; Evans ginger-brown and thin; Cottam black hair, broad, dark waistcoat; the bridge officer moustache and cap; Rostron greying, lean, cap.

### Jack Phillips: senior operator, RMS Titanic
* **Age 25** **(sourced)**: born 11 April 1887, so he turned 25 during the voyage.
* **Role in the film:** the hero of the night watch (8 pm–2 am). Fast, proud of his work, very
  tired after the all-night repair.
* **Look:** Marconi uniform (section 2), jacket on, cap on the hook. Short dark hair, side part,
  clean-shaven (est.: match the portrait; reference: Wikipedia portrait "Phillips, c. 1912, in his
  Marconi uniform", the Godalming portrait).
* **Props:** headphones on (always on at the desk), right hand on the Morse key, pencil, a pile of
  passenger message forms on the left of the desk.
* **Rig:** `R.character({ id: 'phillips', look: { ...MARCONI, hair: '#2e231c', hairStyle: 'sidepart', skin: SKINS[1] }, build: 'slim' })`
* **Poses/faces by scene:** `sit` + `focus` (working Cape Race) · `annoyed` (only for the instant of
  the "shut up" reply: he's busy, not cruel) · `tired` (the repair) · `determined` (the distress calls).
* **Never shown:** his death. His last on-screen moment is at the key, calling.

### Harold Bride: junior operator, RMS Titanic
* **Age 22** **(sourced)**: born 11 January 1890.
* **Role:** relieves Phillips; writes up the accounts; carries slips to the captain and bridge;
  suggests SOS.
* **Look:** same Marconi uniform, looks younger than Phillips, lighter hair (est.: compare with Fr.
  Browne's photograph of the Marconi room with Bride seated, 11 April 1912). Cap on when he walks
  the deck to the bridge; off at the desk.
* **Props:** account book / message log and pen (S Rota); a folded message slip in the hand
  (S Traffic, S Warnings).
* **Rig:** `look: { ...MARCONI, hair: '#5a4030', hairStyle: 'short', skin: SKINS[0] }`, build `slim`.
* **Poses:** `write` (accounts) · walking with `carry` (slip) · `present` (handing the slip).
* **Never shown:** his injured feet, or anyone in the water. In the last shot his legs rest on a stool under a blanket.

### Cyril Evans: the only operator, SS Californian
* **Age 20** **(sourced)**: US Senate Inquiry, Day 8 (Evans): "Twenty years old, sir."
* **Role:** the other desk. Alone all day (about 15 hours on watch, sourced). Takes the headphones
  off at about 11:30 pm and goes to bed.
* **Look:** Marconi uniform, but tired and rumpled: jacket unbuttoned, tie loosened (est., a
  staging choice; mark the shot ILLUSTRATION). Smaller, plainer cabin than Titanic's.
* **Props:** headphones (taken off and hung on a hook in SH30), the Maggie on the desk beside him
  with its winding key, a bunk visible behind.
* **Rig:** `look: { ...MARCONI, accessories: [], hair: '#3a2a20', hairStyle: 'short', skin: SKINS[1] }`,
  build `average`.
* **Poses:** `sit` + `tired` · `listen` (headphones on) · standing, removing the headphones → `relaxed`.

### Harold Cottam: the only operator, RMS Carpathia
* **Age 21** **(sourced)**: born 27 January 1891.
* **Role:** the one who was still listening. He had taken his coat off and was about to go to bed,
  headphones still on, waiting for the Parisian (sourced).
* **Look:** **coat off** **(sourced)**: white shirt and black tie, braces or waistcoat (est.); the
  uniform jacket on a hook behind him; headphones on.
* **Props:** headphones, pencil, message pad; a lamp.
* **Rig:** `look: { ...MARCONI, top: '#f2efe6', jacket: 0, vest: '#2a2c36', hat: 'none', hair: '#3b2c22', hairStyle: 'sidepart' }`
* **Poses:** half-standing from the chair (about to leave) → `alert` when the call comes → `write`.

### Captain Edward Smith: master, RMS Titanic (small part)
* **Age 62** **(sourced)**: born 27 January 1850 (Wikipedia; Britannica; Encyclopedia Titanica), so 62 on 14 April 1912.
* **Look:** captain's uniform, navy, four gold sleeve rings (est.), peaked cap, **white beard**
  (match photographs). Rig preset `officer1912` with `hair: '#e6e2da'` and a white beard.
* **Role on screen:** receives message slips (S Traffic); the position slip (S One Who Listened)
  is seen in his hand. No dialogue. Never shown in the sinking.
  **CAUTION (F30 re-check, 14 Dec 2026):** Cottam's testimony (US Inquiry Day 1, Q1719–28) puts the
  "little slip of paper" in **Captain Rostron's** hand — the **Carpathia's** position, sent by Cottam
  to the Titanic. The slip in Smith's hand contradicts the record; this staging needs the human's
  decision before SHOTPLAN is approved.

### Captain Arthur Rostron: master, RMS Carpathia (one shot)
* **Age 42** **(sourced)**: born 14 May 1869 (Wikipedia; Encyclopedia Titanica; The Dreadnought Project), so 42 on 14 April 1912. Cunard captain's uniform (est.). Seen only small, on the
  bridge, as the ship turns. No face detail needed.

### Captain Stanley Lord: master, SS Californian (optional, background only)
* Not named in the script. If he appears (the ice warning being written out), a background figure
  in uniform. Don't give him an expression that judges him: the film doesn't.

## 4. Places (one palette each)

| Place | What's in it | Palette | Notes |
|---|---|---|---|
| Marconi room (Titanic) | **no window or porthole (inboard room; skylight above)**, long desk, tuner centre, Maggie right, key front, clock above, cap hook, message pigeonholes, pneumatic tube end (sourced ancillary) | warm wood `#6b3a22`, lamp `#ffb862`, navy shadows | the main set: build it once, reuse with new angles |
| Silent room (Titanic) | motor-generator, rotary spark gap behind a cover, condensers (sourced) | blue-white spark flashes on near-black | "the noisy part" |
| Bed room (Titanic) | two bunks, uniforms on hooks | dim, cold | only for "Bride took over at midnight" |
| Boat deck at night | the suite's door, a funnel base, aerial lead-in wires overhead | navy, starlight | Bride walking to the bridge with a slip |
| Californian cabin | small desk, Maggie, bunk, porthole | greyer, greenish dim | smaller than Titanic's room |
| Carpathia cabin | desk, coat on hook, lamp | warm, with a red accent (her funnel) | |
| Sea, long shots | the three ships to scale, calm flat sea, stars | dark blue | **no icebergs touching or beside Titanic** |

## 5. Do not show

The sinking, people in the water, bodies, injuries, panic. The ice is shown only on a chart or far
away, never striking the ship. The end card says "No sinking or casualties are shown."

## Sources for this file

* Jack Phillips: born 11 April 1887, died aged 25; Marconi employee: https://en.wikipedia.org/wiki/Jack_Phillips_(wireless_officer)
* Godalming portrait (company badge on cap, wireless insignia on sleeves): https://www.titanic.memorial/post/memorial/godalming+grammar+school+jack+phillips+portrait+godalming/
* Harold Bride: born 11 January 1890; Browne photograph of the Marconi room: https://en.wikipedia.org/wiki/Harold_Bride
* Harold Cottam: born 27 January 1891; sole operator on Carpathia: https://en.wikipedia.org/wiki/Harold_Cottam
* Marconi uniform marked them as company employees: https://community.element14.com/learn/publications/b/blog/posts/the-titanic-s-radio-operators
* Wireless suite (Silent Room, Marconi Room, Bed Room; magnetic detector, multiple tuner, valve receiver; aerial between masts): https://encyclopedia-titanica.org/the-marconi-wireless-installation-in-rms-titanic.html
* Object sizes and ships: see the `sources` block in each `refs/*.json`.
