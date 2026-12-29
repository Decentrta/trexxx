'use strict';
// The Marconi men in the lamp look. Uniform: shorts/titanic_wireless/CAST.md (cut est., company uniform sourced).
// Braces: Phillips's watch 8 PM–2 AM on the Titanic (BRIDE, Sinking/US). Evans's 15 h day with meal breaks (BRIDE, Californian).
// Officers: Smith clean-shaven moustache, reached by Bride ~two minutes after the Mesaba slip (US Q13584) [OFFICER est. — no photo];
// Rostron peaked cap + overcoat [est. — refs/carpathia.json]. Cottam shirt-sleeves, no coat, no cap (US Q13094–13096).
const NAVY = '#26335a';
const MARCONI = { style: 'lamp', top: NAVY, bottomColor: NAVY, buttons: '#c9a64a', jacket: 0.14, collar: 'shirt', shirt: '#f2efe6', tie: '#16161a', shoes: '#141210', headsetColor: '#3a3f4a' };
const PHILLIPS = Object.assign({}, MARCONI, { accessories: ['headset'], hair: '#3a2a20', hairStyle: 'sidepart', skin: '#e6bf9c' });
const PHILLIPS_BARE = Object.assign({}, PHILLIPS, { accessories: [] });
const EVANS = Object.assign({}, MARCONI, { accessories: ['headset'], top: '#2c3a55', bottomColor: '#2c3a55', hair: '#6a4a2c', hairStyle: 'short', skin: '#efcdb0' });
const BRIDE = Object.assign({}, MARCONI, { accessories: ['headset'], hair: '#5a4030', hairStyle: 'short', skin: '#e2b492' });
const COTTAM = Object.assign({}, MARCONI, { top: '#f2efe6', bottomColor: '#26335a', jacket: 0, vest: '#2a2c36', hat: 'none', accessories: ['headset'], hair: '#3b2c22', hairStyle: 'sidepart', skin: '#e6c3a2' });
const OFFICER = { style: 'lamp', top: '#1e2a44', bottomColor: '#1e2a44', buttons: '#c9a64a', jacket: 0.14, collar: 'shirt', shirt: '#f2efe6', tie: '#16161a', shoes: '#141210', hat: 'none', hair: '#2e2418', hairStyle: 'short', skin: '#e6bf9c' };
const ROSTRON = Object.assign({}, OFFICER, { hat: 'peaked', hatColor: '#22283c', hair: '#4a3a28', hairStyle: 'short' });
// Marconi average 1.73 m (CAST.md AVERAGE; est. ±2.4 cm). PROPORTIONS documentary (G-APPROVED): a 25-year-old is 6.1 heads, not a hero 7.5.
module.exports = { PHILLIPS, PHILLIPS_BARE, BRIDE, EVANS, COTTAM, OFFICER, ROSTRON, NAVY, HEIGHT_M: 1.73, PROPORTIONS: 'documentary' };
