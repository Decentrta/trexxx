'use strict';
// The people of the film in the lamp look. Ages and uniform: CAST.md. Faces, hair and builds are est.: made to be told apart, not portraits.
// Phillips and Bride share scenes, so they differ in hair, face, build AND clothes (Bride works with his jacket off; cap and jacket on deck).
const NAVY = '#26335a', WHITE = '#efe9dc';
const MARCONI = { style: 'lamp', top: NAVY, bottomColor: NAVY, buttons: '#c9a64a', jacket: 0.14, collar: 'shirt', shirt: '#f2efe6', tie: '#16161a', shoes: '#141210', headsetColor: '#3a3f4a' };
const SHIRT = { style: 'lamp', top: WHITE, bottomColor: NAVY, jacket: 0, collar: 'shirt', shirt: '#f2efe6', tie: '#16161a', shoes: '#141210', headsetColor: '#3a3f4a' };
const on = (o, x) => Object.assign({}, o, x);
// 25, the chief: dark side parting, long jaw, heavy brows, jacket on
const PHILLIPS_BARE = on(MARCONI, { accessories: [], hair: '#2c201a', hairStyle: 'sidepart', skin: '#e6bf9c', face: { w: 0.98, jaw: 1.0, chin: 1.12, brow: 1.35, nose: 1.15, hairline: 0.06 } });
const PHILLIPS = on(PHILLIPS_BARE, { accessories: ['headset'] });
// 22, the assistant: fair brown hair, low fringe, round soft face, big eyes, grey waistcoat and shirtsleeves
const BRIDE_FACE = { hair: '#a87442', hairStyle: 'short', skin: '#f0c8a6', face: { w: 1.03, jaw: 1.1, chin: 0.72, brow: 0.8, nose: 0.75, eyes: 1.14, hairline: -0.05 } };
const BRIDE = on(SHIRT, on(BRIDE_FACE, { vest: '#5b6270', accessories: ['headset'] }));
const BRIDE_BARE = on(BRIDE, { accessories: [] });
const BRIDE_DECK = on(MARCONI, on(BRIDE_FACE, { accessories: [], hat: 'peaked', hatColor: '#22283c' }));
// 20, alone on the Californian: ginger-brown, thin face, grey-blue jacket
const EVANS = on(MARCONI, { accessories: ['headset'], top: '#2c3a55', bottomColor: '#2c3a55', hair: '#7a4422', hairStyle: 'short', skin: '#efcdb0', face: { w: 0.94, jaw: 0.9, chin: 1.0, brow: 0.9, eyes: 1.05 } });
const EVANS_BARE = on(EVANS, { accessories: [] });
// 21, the Carpathia: black hair, square jaw, dark waistcoat, coat off (sourced)
const COTTAM = on(SHIRT, { vest: '#2e2a30', accessories: ['headset'], hair: '#1d1a1c', hairStyle: 'sidepart', skin: '#d9a883', face: { w: 1.03, jaw: 1.16, chin: 0.95, brow: 1.2, hairline: 0.0 } });
// the Titanic's bridge officer: older, moustache, cap
const OFFICER = on(MARCONI, { top: '#18223a', bottomColor: '#18223a', accessories: [], hat: 'peaked', hatColor: '#141c30', hair: '#6d5a48', hairStyle: 'short', skin: '#dcae8c', facialHair: 'moustache', face: { w: 1.02, jaw: 1.14, brow: 1.3, nose: 1.2 } });
// Rostron, 42: lean, clean-shaven, greying, long coat colour
const ROSTRON = on(MARCONI, { top: '#141b2c', bottomColor: '#141b2c', accessories: [], hat: 'peaked', hatColor: '#10172a', hair: '#8b8279', hairStyle: 'short', skin: '#e3b795', face: { w: 0.96, jaw: 0.95, chin: 1.15, brow: 1.25, nose: 1.35 } });
const BUILD = { PHILLIPS: 'average', PHILLIPS_BARE: 'average', BRIDE: 'slim', BRIDE_BARE: 'slim', BRIDE_DECK: 'slim', EVANS: 'slim', EVANS_BARE: 'slim', COTTAM: 'stocky', OFFICER: 'stocky', ROSTRON: 'average' };
module.exports = { PHILLIPS, PHILLIPS_BARE, BRIDE, BRIDE_BARE, BRIDE_DECK, EVANS, EVANS_BARE, COTTAM, OFFICER, ROSTRON, BUILD, NAVY, HEIGHT_M: 1.73, PROPORTIONS: 'documentary' };
