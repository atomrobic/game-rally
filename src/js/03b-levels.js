/* ---------------- art themes & level definitions ---------------- */
const THEMES = [
  { // Rose Dusk
    name: 'Rose Dusk',
    sky: ['#07142f', '#142856', '#433f7d', '#a8557e', '#f19a6f'],
    horizon: '#ffb27d', glow: 'rgba(255,170,120,.32)',
    far: '#5c5a8e', farSnow: '#efb5bd', mid: '#364274', midSnow: '#d9d6ee', near: '#1e3159', nearSnow: '#c8dcf3',
    forestFar: '#26365f', forestNear: '#132845', haze: 'rgba(255,160,130,.14)',
    aurora: ['#4df0c0', '#63d8ff', '#b684ff'], auroraAlpha: 0.9, starAlpha: 0.8, moon: '#fff3cf', moonX: 0.81, moonY: 0.15,
    snow: '#f7fcff', rockTop: '#3e5d85', rockMid: '#223d62', rockLow: '#112847', rockLine: 'rgba(8,22,44,.22)'
  },
  { // Violet Hour
    name: 'Violet Hour',
    sky: ['#07112c', '#1a2253', '#44357a', '#8e4a87', '#ec8b78'],
    horizon: '#ffa48c', glow: 'rgba(255,150,140,.28)',
    far: '#554d8b', farSnow: '#e7b0c6', mid: '#303a70', midSnow: '#d4cff0', near: '#1a2d56', nearSnow: '#c4d7f2',
    forestFar: '#22325d', forestNear: '#102341', haze: 'rgba(255,150,160,.13)',
    aurora: ['#58f0c8', '#78b7ff', '#d183ff'], auroraAlpha: 1.0, starAlpha: 0.85, moon: '#fff6db', moonX: 0.16, moonY: 0.14,
    snow: '#f5fbff', rockTop: '#3b5884', rockMid: '#20395f', rockLow: '#102544', rockLine: 'rgba(8,20,44,.24)'
  },
  { // Arctic Twilight
    name: 'Arctic Twilight',
    sky: ['#06152f', '#132f58', '#31537f', '#6c6da0', '#e29c9e'],
    horizon: '#f6b4a0', glow: 'rgba(240,170,170,.26)',
    far: '#4e6394', farSnow: '#eccdd6', mid: '#2c4470', midSnow: '#d6e3f5', near: '#172f56', nearSnow: '#c4dcf4',
    forestFar: '#20375f', forestNear: '#0e2543', haze: 'rgba(200,210,255,.12)',
    aurora: ['#48f5cc', '#62e0ff', '#9f97ff'], auroraAlpha: 1.08, starAlpha: 0.9, moon: '#fff8e3', moonX: 0.77, moonY: 0.12,
    snow: '#f4fbff', rockTop: '#37567f', rockMid: '#1d385e', rockLow: '#0e2443', rockLine: 'rgba(6,18,40,.26)'
  },
  { // Deep Night
    name: 'Deep Night',
    sky: ['#040c22', '#0d1f47', '#242c64', '#5a3c7d', '#cf717d'],
    horizon: '#ee8e82', glow: 'rgba(255,140,130,.22)',
    far: '#433f79', farSnow: '#d9a6c0', mid: '#283569', midSnow: '#c6c9ea', near: '#142950', nearSnow: '#b9d3ef',
    forestFar: '#1c2e57', forestNear: '#0b1e3b', haze: 'rgba(220,150,180,.11)',
    aurora: ['#3df2c4', '#52d3ff', '#b57aff', '#ff8fc9'], auroraAlpha: 1.18, starAlpha: 1, moon: '#fff2cf', moonX: 0.2, moonY: 0.13,
    snow: '#f2faff', rockTop: '#34517a', rockMid: '#1b3459', rockLow: '#0c203e', rockLine: 'rgba(5,16,36,.28)'
  },
  { // Aurora Summit
    name: 'Aurora Summit',
    sky: ['#040f27', '#0f2852', '#2a3c7c', '#5b478f', '#e88883'],
    horizon: '#ffa58a', glow: 'rgba(255,160,140,.26)',
    far: '#4b5090', farSnow: '#edc1d4', mid: '#2b3d76', midSnow: '#d3ddf6', near: '#152e58', nearSnow: '#c0dcf6',
    forestFar: '#1b3561', forestNear: '#0a2142', haze: 'rgba(210,190,255,.13)',
    aurora: ['#3ff7cc', '#5fe1ff', '#b385ff', '#ff8fd0'], auroraAlpha: 1.3, starAlpha: 1, moon: '#fff6dc', moonX: 0.82, moonY: 0.11,
    snow: '#f4fbff', rockTop: '#3a5a88', rockMid: '#1f3b63', rockLow: '#0e2546', rockLine: 'rgba(5,16,38,.28)'
  }
];

const LEVEL_SPECS = [];

/* ================= TRAIL 01 — FIRST SNOW ================= */
LEVEL_SPECS.push({
  id: 0, name: 'First Snow', diffLabel: 'EASY', difficulty: 1, theme: 0, seed: 101,
  blurb: 'Rolling hills, a gentle leap and your first frozen bridge.',
  star3: 6.6, star2: 9.0,
  startX: 100, checkpoints: [1760, 3490, 5210, 5610],
  icicles: [{ x: 6120, trigger: 400 }],
  cabins: [300, 1230, 3970, 5770],
  lanternStep: 335,
  build(b) {
    b.flat(420);                              // 0 – 420      start village straight
    b.hill(340, -50);                         // 420 – 760    up
    b.hill(330, 60);                          // 760 – 1090   down
    b.hill(300, -40);                         // 1090 – 1390  up
    b.hill(320, 45);                          // 1390 – 1710  down
    b.flat(130);                              // 1710 – 1840  checkpoint 1
    b.ice(230, 24);                           // 1840 – 2070  first ice patch
    b.flat(150);                              // 2070 – 2220
    b.hill(290, -72);                         // 2220 – 2510  climb to jump 1
    b.flat(100);                              // 2510 – 2610
    b.kick(145, 60, 0.55);                    // 2610 – 2755  ramp 1
    b.gap(290, 170);                          // 2755 – 3045  gap 1
    b.land(360, 140, 0.55);                   // 3045 – 3405  landing 1
    b.flat(160);                              // 3405 – 3565  checkpoint 2
    b.whoops(310, 10, 2);                     // 3565 – 3875  snow whoops
    b.flat(130);                              // 3875 – 4005
    b.hill(250, -42);                         // 4005 – 4255
    b.flat(120);                              // 4255 – 4375
    b.kick(140, 60, 0.55);                    // 4375 – 4515  ramp 2
    b.gap(270, 160);                          // 4515 – 4785  gap 2
    b.land(330, 125, 0.55);                   // 4785 – 5115  landing 2
    b.flat(235);                              // 5115 – 5350  checkpoint 3
    b.gap(200, 0, { bridge: { life: 1.85, planks: 7 } }); // 5350 – 5550  breakable bridge
    b.flat(920);                              // 5550 – 6470  checkpoint 4, icicle, finish straight
  }
});

/* ================= TRAIL 02 — PINEWOOD PLUNGE ================= */
LEVEL_SPECS.push({
  id: 1, name: 'Pinewood Plunge', diffLabel: 'EASY+', difficulty: 2, theme: 1, seed: 202,
  blurb: 'Longer leaps, two creaky bridges and an icicle over the pines.',
  star3: 8.0, star2: 10.5,
  startX: 100, finishX: 7400, checkpoints: [1450, 3600, 5650, 6860],
  icicles: [{ x: 7330, trigger: 400 }],
  cabins: [280, 1120, 2420, 4150, 6180, 6990],
  lanternStep: 330,
  build(b) {
    b.flat(380);                              // 0 – 380      start
    b.hill(330, 55);                          // 380 – 710    down
    b.hill(300, -40);                         // 710 – 1010   up
    b.hill(310, 50);                          // 1010 – 1320  down
    b.flat(240);                              // 1320 – 1560  checkpoint 1
    b.ice(250, 36);                           // 1560 – 1810  ice patch 1
    b.flat(140);                              // 1810 – 1950
    b.whoops(300, 12, 2);                     // 1950 – 2250  whoops
    b.flat(120);                              // 2250 – 2370
    b.hill(290, -70);                         // 2370 – 2660  climb to jump 1
    b.flat(100);                              // 2660 – 2760
    b.kick(145, 60, 0.55);                    // 2760 – 2905  ramp 1
    b.gap(290, 170);                          // 2905 – 3195  gap 1
    b.land(360, 140, 0.55);                   // 3195 – 3555  landing 1
    b.flat(150);                              // 3555 – 3705  checkpoint 2
    b.gap(210, 0, { bridge: { life: 2.0, planks: 8 } }); // 3705 – 3915  bridge 1
    b.flat(180);                              // 3915 – 4095
    b.ice(240, 22);                           // 4095 – 4335  ice patch 2
    b.flat(150);                              // 4335 – 4485
    b.hill(250, -42);                         // 4485 – 4735  climb to jump 2
    b.flat(120);                              // 4735 – 4855
    b.kick(140, 60, 0.55);                    // 4855 – 4995  ramp 2
    b.gap(270, 160);                          // 4995 – 5265  gap 2
    b.land(330, 125, 0.55);                   // 5265 – 5595  landing 2
    b.flat(170);                              // 5595 – 5765  checkpoint 3
    b.ice(200, 16);                           // 5765 – 5965  ice patch 3
    b.flat(180);                              // 5965 – 6145
    b.whoops(300, 11, 2);                     // 6145 – 6445  whoops
    b.flat(130);                              // 6445 – 6575
    b.gap(190, 0, { bridge: { life: 2.0, planks: 8 } }); // 6575 – 6765  bridge 2
    b.flat(735);                              // 6765 – 7500  checkpoint 4, icicle, finish straight
  }
});

/* ================= TRAIL 03 — GLACIER GALLOP ================= */
LEVEL_SPECS.push({
  id: 2, name: 'Glacier Gallop', diffLabel: 'TRICKY', difficulty: 3, theme: 2, seed: 303,
  blurb: 'Slippery ice shelves, three big airs and a tumbling bridge finale.',
  star3: 8.4, star2: 12.0,
  startX: 100, finishX: 8830, checkpoints: [1400, 3950, 6020, 8010, 8300],
  icicles: [{ x: 8780, trigger: 400 }],
  cabins: [250, 880, 2350, 4100, 6120, 8250],
  lanternStep: 310,
  build(b) {
    b.flat(360);                              // 0 – 360       start
    b.hill(320, 50);                          // 360 – 680     down
    b.hill(300, -44);                         // 680 – 980     up
    b.hill(300, 48);                          // 980 – 1280    down
    b.flat(240);                              // 1280 – 1520   checkpoint 1
    b.ice(260, 30);                           // 1520 – 1780   ice shelf 1
    b.flat(150);                              // 1780 – 1930
    b.gap(220, 0, { bridge: { life: 1.95, planks: 8 } }); // 1930 – 2150  bridge 1
    b.flat(150);                              // 2150 – 2300
    b.whoops(300, 11, 2);                     // 2300 – 2600   whoops
    b.flat(110);                              // 2600 – 2710
    b.hill(290, -70);                         // 2710 – 3000   climb to jump 1
    b.flat(100);                              // 3000 – 3100
    b.kick(145, 60, 0.55);                    // 3100 – 3245   ramp 1
    b.gap(290, 170);                          // 3245 – 3535   gap 1
    b.land(360, 140, 0.55);                   // 3535 – 3895   landing 1
    b.flat(150);                              // 3895 – 4045   checkpoint 2
    b.ice(240, 20);                           // 4045 – 4285   ice shelf 2
    b.flat(140);                              // 4285 – 4425
    b.whoops(300, 10, 2);                     // 4425 – 4725   whoops
    b.flat(120);                              // 4725 – 4845
    b.hill(250, -42);                         // 4845 – 5095   climb to jump 2
    b.flat(120);                              // 5095 – 5215
    b.kick(140, 60, 0.55);                    // 5215 – 5355   ramp 2
    b.gap(270, 160);                          // 5355 – 5625   gap 2
    b.land(330, 125, 0.55);                   // 5625 – 5955   landing 2
    b.flat(170);                              // 5955 – 6125   checkpoint 3
    b.gap(210, 0, { bridge: { life: 1.9, planks: 8 } }); // 6125 – 6335  bridge 2
    b.flat(160);                              // 6335 – 6495
    b.ice(220, 18);                           // 6495 – 6715   ice shelf 3
    b.flat(140);                              // 6715 – 6855
    b.hill(240, -40);                         // 6855 – 7095   climb to jump 3
    b.flat(110);                              // 7095 – 7205
    b.kick(140, 60, 0.55);                    // 7205 – 7345   ramp 3
    b.gap(270, 165);                          // 7345 – 7615   gap 3
    b.land(330, 130, 0.55);                   // 7615 – 7945   landing 3
    b.flat(170);                              // 7945 – 8115   checkpoint 4
    b.ice(180, 12);                           // 8115 – 8295   ice shelf 4
    b.flat(620);                              // 8295 – 8915   checkpoint 5, icicle, finish straight
  }
});

/* ================= TRAIL 04 — FROSTFIRE RIDGE ================= */
LEVEL_SPECS.push({
  id: 3, name: 'Frostfire Ridge', diffLabel: 'HARD', difficulty: 4, theme: 3, seed: 404,
  blurb: 'Three flights over the gorge, twin icicles and tight ice-run landings.',
  star3: 9.4, star2: 13.2,
  startX: 100, finishX: 8970, checkpoints: [1400, 3575, 6030, 7725, 8430],
  icicles: [{ x: 1470, trigger: 430 }, { x: 8880, trigger: 560 }],
  cabins: [260, 930, 2480, 3720, 6120, 8350],
  lanternStep: 300,
  build(b) {
    b.flat(340);                              // 0 – 340       start
    b.hill(320, 52);                          // 340 – 660     down
    b.hill(300, -46);                         // 660 – 960     up
    b.hill(310, 50);                          // 960 – 1270    down
    b.flat(250);                              // 1270 – 1520   checkpoint 1
    b.ice(250, 28);                           // 1520 – 1770   ice shelf 1
    b.flat(150);                              // 1770 – 1920
    b.whoops(300, 11, 2);                     // 1920 – 2220   whoops
    b.flat(110);                              // 2220 – 2330
    b.hill(290, -70);                         // 2330 – 2620   climb to jump 1
    b.flat(100);                              // 2620 – 2720
    b.kick(145, 60, 0.55);                    // 2720 – 2865   ramp 1
    b.gap(290, 170);                          // 2865 – 3155   gap 1
    b.land(360, 140, 0.55);                   // 3155 – 3515   landing 1
    b.flat(150);                              // 3515 – 3665   checkpoint 2
    b.ice(240, 22);                           // 3665 – 3905   ice shelf 2
    b.flat(150);                              // 3905 – 4055
    b.gap(220, 0, { bridge: { life: 1.95, planks: 8 } }); // 4055 – 4275  bridge 1
    b.flat(160);                              // 4275 – 4435
    b.whoops(300, 10, 2);                     // 4435 – 4735   whoops
    b.flat(120);                              // 4735 – 4855
    b.hill(250, -42);                         // 4855 – 5105   climb to jump 2
    b.flat(120);                              // 5105 – 5225
    b.kick(140, 60, 0.55);                    // 5225 – 5365   ramp 2
    b.gap(270, 160);                          // 5365 – 5635   gap 2
    b.land(330, 125, 0.55);                   // 5635 – 5965   landing 2
    b.flat(170);                              // 5965 – 6135   checkpoint 3
    b.ice(220, 18);                           // 6135 – 6355   ice shelf 3
    b.flat(150);                              // 6355 – 6505
    b.hill(260, -40);                         // 6505 – 6765   climb to jump 3
    b.flat(100);                              // 6765 – 6865
    b.kick(145, 60, 0.55);                    // 6865 – 7010   ramp 3
    b.gap(290, 170);                          // 7010 – 7300   gap 3
    b.land(360, 140, 0.55);                   // 7300 – 7660   landing 3
    b.flat(160);                              // 7660 – 7820   checkpoint 4
    b.gap(215, 0, { bridge: { life: 1.95, planks: 8 } }); // 7820 – 8035  bridge 2
    b.flat(180);                              // 8035 – 8215
    b.ice(200, 14);                           // 8215 – 8415   ice shelf 4
    b.flat(620);                              // 8415 – 9035   checkpoint 5, icicle, finish straight
  }
});

/* ================= TRAIL 05 — AURORA SUMMIT ================= */
LEVEL_SPECS.push({
  id: 4, name: 'Aurora Summit', diffLabel: 'EXPERT', difficulty: 5, theme: 4, seed: 505,
  racers: 3,
  blurb: 'The full gauntlet: three bridges, three icicles and endless frozen air.',
  star3: 12.2, star2: 16.0,
  startX: 100, finishX: 10610, checkpoints: [1400, 4010, 6405, 9160, 9890],
  icicles: [{ x: 4330, trigger: 520 }, { x: 7010, trigger: 500 }, { x: 10430, trigger: 540 }],
  cabins: [250, 910, 2450, 4150, 6050, 7300, 9100, 10100],
  lanternStep: 290,
  build(b) {
    b.flat(340);                              // 0 – 340       start
    b.hill(320, 52);                          // 340 – 660     down
    b.hill(300, -46);                         // 660 – 960     up
    b.hill(300, 48);                          // 960 – 1260    down
    b.flat(250);                              // 1260 – 1510   checkpoint 1
    b.ice(260, 30);                           // 1510 – 1770   ice shelf 1
    b.flat(150);                              // 1770 – 1920
    b.gap(220, 0, { bridge: { life: 2.0, planks: 8 } }); // 1920 – 2140  bridge 1
    b.flat(160);                              // 2140 – 2300
    b.whoops(300, 11, 2);                     // 2300 – 2600   whoops
    b.flat(110);                              // 2600 – 2710
    b.hill(290, -70);                         // 2710 – 3000   climb to jump 1
    b.flat(100);                              // 3000 – 3100
    b.kick(145, 60, 0.55);                    // 3100 – 3245   ramp 1
    b.gap(290, 170);                          // 3245 – 3535   gap 1
    b.land(360, 140, 0.55);                   // 3535 – 3895   landing 1
    b.flat(520);                              // 3895 – 4415   checkpoint 2, icicle 1 straight
    b.ice(240, 22);                           // 4415 – 4655   ice shelf 2
    b.flat(150);                              // 4655 – 4805
    b.whoops(300, 10, 2);                     // 4805 – 5105   whoops
    b.flat(120);                              // 5105 – 5225
    b.hill(250, -42);                         // 5225 – 5475   climb to jump 2
    b.flat(120);                              // 5475 – 5595
    b.kick(140, 60, 0.55);                    // 5595 – 5735   ramp 2
    b.gap(270, 160);                          // 5735 – 6005   gap 2
    b.land(330, 125, 0.55);                   // 6005 – 6335   landing 2
    b.flat(170);                              // 6335 – 6505   checkpoint 3
    b.flat(700);                              // 6505 – 7205   icicle 2 straight
    b.ice(220, 18);                           // 7205 – 7425   ice shelf 3
    b.flat(150);                              // 7425 – 7575
    b.gap(220, 0, { bridge: { life: 2.0, planks: 8 } }); // 7575 – 7795  bridge 2
    b.flat(160);                              // 7795 – 7955
    b.hill(250, -42);                         // 7955 – 8205   climb to jump 3
    b.flat(120);                              // 8205 – 8325
    b.kick(140, 60, 0.55);                    // 8325 – 8465   ramp 3
    b.gap(270, 160);                          // 8465 – 8735   gap 3
    b.land(330, 125, 0.55);                   // 8735 – 9065   landing 3
    b.flat(180);                              // 9065 – 9245   checkpoint 4
    b.ice(200, 14);                           // 9245 – 9445   ice shelf 4
    b.flat(150);                              // 9445 – 9595
    b.gap(215, 0, { bridge: { life: 1.95, planks: 8 } }); // 9595 – 9810  bridge 3
    b.flat(180);                              // 9810 – 9990   checkpoint 5
    b.flat(700);                              // 9990 – 10690  icicle 3, finish straight
  }
});
