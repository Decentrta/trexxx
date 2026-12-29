'use strict';
// The Marconi men in the lamp look. Uniform: shorts/titanic_wireless/CAST.md (cut est., company uniform sourced).
const NAVY = '#26335a';
const MARCONI = { style: 'lamp', top: NAVY, bottomColor: NAVY, buttons: '#c9a64a', jacket: 0.14, collar: 'shirt', shirt: '#f2efe6', tie: '#16161a', shoes: '#141210', headsetColor: '#3a3f4a' };
const PHILLIPS = Object.assign({}, MARCONI, { accessories: ['headset'], hair: '#3a2a20', hairStyle: 'sidepart', skin: '#e6bf9c' });
const PHILLIPS_BARE = Object.assign({}, PHILLIPS, { accessories: [] });
const EVANS = Object.assign({}, MARCONI, { accessories: ['headset'], top: '#2c3a55', bottomColor: '#2c3a55', hair: '#6a4a2c', hairStyle: 'short', skin: '#efcdb0' });
module.exports = { PHILLIPS, PHILLIPS_BARE, EVANS, NAVY, HEIGHT_M: 1.73, PROPORTIONS: 'documentary' };
