// Bright stars (J2000, RA in hours, Dec in degrees, visual magnitude) and constellation stick figures
// used by the planisphere on the sign-in page.
export const STARS = {
  dubhe: [11.062, 61.75, 1.8], merak: [11.031, 56.38, 2.4], phecda: [11.897, 53.69, 2.4], megrez: [12.257, 57.03, 3.3],
  alioth: [12.900, 55.96, 1.8], mizar: [13.399, 54.93, 2.2], alkaid: [13.792, 49.31, 1.9],
  polaris: [2.530, 89.26, 2.0], yildun: [17.537, 86.59, 4.4], epsUmi: [16.766, 82.04, 4.2], zetaUmi: [15.734, 77.79, 4.3],
  kochab: [14.845, 74.16, 2.1], pherkad: [15.345, 71.83, 3.0], etaUmi: [16.292, 75.76, 5.0],
  caph: [0.153, 59.15, 2.3], schedar: [0.675, 56.54, 2.2], gammaCas: [0.945, 60.72, 2.5], ruchbah: [1.430, 60.24, 2.7], segin: [1.907, 63.67, 3.4],
  betelgeuse: [5.919, 7.41, 0.5], rigel: [5.242, -8.20, 0.1], bellatrix: [5.419, 6.35, 1.6], mintaka: [5.533, -0.30, 2.2],
  alnilam: [5.603, -1.20, 1.7], alnitak: [5.679, -1.94, 1.8], saiph: [5.796, -9.67, 2.1], meissa: [5.585, 9.93, 3.4],
  aldebaran: [4.599, 16.51, 0.9], elnath: [5.438, 28.61, 1.7], zetaTau: [5.627, 21.14, 3.0], ain: [4.477, 19.18, 3.5], gammaTau: [4.330, 15.63, 3.6],
  castor: [7.577, 31.89, 1.6], pollux: [7.755, 28.03, 1.1], alhena: [6.629, 16.40, 1.9], mebsuta: [6.383, 25.13, 3.0], wasat: [7.335, 21.98, 3.5],
  sirius: [6.752, -16.72, -1.5], mirzam: [6.378, -17.96, 2.0], adhara: [6.977, -28.97, 1.5], wezen: [7.140, -26.39, 1.8], aludra: [7.402, -29.30, 2.4],
  procyon: [7.655, 5.22, 0.4], gomeisa: [7.453, 8.29, 2.9],
  capella: [5.278, 46.00, 0.1], menkalinan: [5.992, 44.95, 1.9], mahasim: [5.995, 37.21, 2.6], hassaleh: [4.950, 33.17, 2.7],
  mirfak: [3.405, 49.86, 1.8], algol: [3.136, 40.96, 2.1], deltaPer: [3.715, 47.79, 3.0], gammaPer: [3.080, 53.51, 2.9], epsPer: [3.964, 40.01, 2.9],
  alpheratz: [0.140, 29.09, 2.1], mirach: [1.162, 35.62, 2.1], almach: [2.065, 42.33, 2.1],
  markab: [23.080, 15.21, 2.5], scheat: [23.063, 28.08, 2.4], algenib: [0.220, 15.18, 2.8],
  deneb: [20.690, 45.28, 1.3], sadr: [20.370, 40.26, 2.2], albireo: [19.512, 27.96, 3.1], gienah: [20.770, 33.97, 2.5], deltaCyg: [19.750, 45.13, 2.9],
  vega: [18.616, 38.78, 0.0], sheliak: [18.835, 33.36, 3.5], sulafat: [18.982, 32.69, 3.3],
  altair: [19.846, 8.87, 0.8], tarazed: [19.771, 10.61, 2.7], alshain: [19.922, 6.41, 3.7],
  regulus: [10.140, 11.97, 1.4], denebola: [11.818, 14.57, 2.1], algieba: [10.333, 19.84, 2.0], zosma: [11.235, 20.52, 2.6],
  chertan: [11.237, 15.43, 3.3], adhafera: [10.278, 23.42, 3.4], rasalas: [9.879, 26.01, 3.9], epsLeo: [9.764, 23.77, 3.0],
  arcturus: [14.261, 19.18, -0.1], izar: [14.750, 27.07, 2.4], muphrid: [13.911, 18.40, 2.7], seginus: [14.535, 38.31, 3.0], nekkar: [15.032, 40.39, 3.5],
  spica: [13.420, -11.16, 1.0], antares: [16.490, -26.43, 1.0], alphard: [9.460, -8.66, 2.0], fomalhaut: [22.961, -29.62, 1.2],
  hamal: [2.120, 23.46, 2.0], sheratan: [1.911, 20.81, 2.6], diphda: [0.727, -17.99, 2.0], menkar: [3.038, 4.09, 2.5],
  eltanin: [17.943, 51.49, 2.2], rastaban: [17.507, 52.30, 2.8], alphecca: [15.578, 26.71, 2.2]
};

export const NAMED = ['sirius', 'betelgeuse', 'rigel', 'capella', 'vega', 'arcturus', 'aldebaran', 'procyon', 'altair', 'deneb', 'polaris', 'castor', 'pollux', 'regulus', 'spica', 'antares'];

export const FIGURES = [
  ['Ursa Major', [['dubhe', 'merak'], ['merak', 'phecda'], ['phecda', 'megrez'], ['megrez', 'dubhe'], ['megrez', 'alioth'], ['alioth', 'mizar'], ['mizar', 'alkaid']]],
  ['Ursa Minor', [['polaris', 'yildun'], ['yildun', 'epsUmi'], ['epsUmi', 'zetaUmi'], ['zetaUmi', 'kochab'], ['kochab', 'pherkad'], ['pherkad', 'etaUmi'], ['etaUmi', 'zetaUmi']]],
  ['Cassiopeia', [['caph', 'schedar'], ['schedar', 'gammaCas'], ['gammaCas', 'ruchbah'], ['ruchbah', 'segin']]],
  ['Orion', [['betelgeuse', 'bellatrix'], ['betelgeuse', 'alnitak'], ['bellatrix', 'mintaka'], ['mintaka', 'alnilam'], ['alnilam', 'alnitak'], ['alnitak', 'saiph'], ['mintaka', 'rigel'], ['betelgeuse', 'meissa'], ['meissa', 'bellatrix']]],
  ['Taurus', [['aldebaran', 'zetaTau'], ['ain', 'elnath'], ['gammaTau', 'aldebaran'], ['gammaTau', 'ain']]],
  ['Gemini', [['castor', 'mebsuta'], ['pollux', 'wasat'], ['wasat', 'alhena'], ['castor', 'pollux']]],
  ['Canis Major', [['sirius', 'mirzam'], ['sirius', 'wezen'], ['wezen', 'adhara'], ['wezen', 'aludra']]],
  ['Canis Minor', [['procyon', 'gomeisa']]],
  ['Auriga', [['capella', 'menkalinan'], ['menkalinan', 'mahasim'], ['mahasim', 'elnath'], ['elnath', 'hassaleh'], ['hassaleh', 'capella']]],
  ['Perseus', [['gammaPer', 'mirfak'], ['mirfak', 'deltaPer'], ['deltaPer', 'epsPer'], ['mirfak', 'algol']]],
  ['Pegasus', [['alpheratz', 'scheat'], ['scheat', 'markab'], ['markab', 'algenib'], ['algenib', 'alpheratz']]],
  ['Andromeda', [['alpheratz', 'mirach'], ['mirach', 'almach']]],
  ['Cygnus', [['deneb', 'sadr'], ['sadr', 'albireo'], ['deltaCyg', 'sadr'], ['sadr', 'gienah']]],
  ['Lyra', [['vega', 'sheliak'], ['sheliak', 'sulafat'], ['sulafat', 'vega']]],
  ['Aquila', [['tarazed', 'altair'], ['altair', 'alshain']]],
  ['Leo', [['regulus', 'algieba'], ['algieba', 'zosma'], ['zosma', 'denebola'], ['denebola', 'chertan'], ['chertan', 'regulus'], ['algieba', 'adhafera'], ['adhafera', 'rasalas'], ['rasalas', 'epsLeo']]],
  ['Boötes', [['arcturus', 'izar'], ['izar', 'nekkar'], ['nekkar', 'seginus'], ['seginus', 'arcturus'], ['arcturus', 'muphrid']]],
  ['Aries', [['hamal', 'sheratan']]],
  ['Draco', [['eltanin', 'rastaban']]]
];
