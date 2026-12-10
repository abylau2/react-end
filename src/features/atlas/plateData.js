// Positions on the engraved plate (public/atlas/plate-tonight.svg), in percent of its width and height.
// The plate is a stereographic chart centred on RA 5h45m, Dec +9°, the southern sky over Almaty in December.
export const PLATE = { w: 1312, h: 700, src: '/atlas/plate-tonight.svg' };
export const LABELS = [{"t": "Betelgeuse", "x": 48.48, "y": 48.57, "k": "star", "a": "start"}, {"t": "Rigel", "x": 58.08, "y": 75.43, "k": "star", "a": "start"}, {"t": "Aldebaran", "x": 66.16, "y": 32.0, "k": "star", "a": "start"}, {"t": "Castor", "x": 26.75, "y": 2.29, "k": "star", "a": "end"}, {"t": "Pollux", "x": 25.3, "y": 11.86, "k": "star", "a": "start"}, {"t": "Procyon", "x": 24.09, "y": 50.71, "k": "star", "a": "start"}, {"t": "Bellatrix", "x": 55.18, "y": 50.43, "k": "star", "a": "start"}, {"t": "Elnath", "x": 54.57, "y": 11.71, "k": "star", "a": "start"}, {"t": "Alhena", "x": 38.95, "y": 35.43, "k": "star", "a": "start"}, {"t": "Orion", "x": 54.12, "y": 58.14, "k": "con", "a": "middle"}, {"t": "Taurus", "x": 68.37, "y": 40.71, "k": "con", "a": "middle"}, {"t": "Gemini", "x": 34.15, "y": 14.29, "k": "con", "a": "middle"}, {"t": "Monoceros", "x": 42.68, "y": 67.14, "k": "con", "a": "middle"}, {"t": "Canis Minor", "x": 24.47, "y": 43.29, "k": "con", "a": "middle"}, {"t": "M 1", "x": 53.2, "y": 25.0, "k": "m", "a": "start"}, {"t": "M 35", "x": 45.81, "y": 20.86, "k": "m", "a": "start"}, {"t": "M 36", "x": 52.67, "y": 3.57, "k": "m", "a": "start"}, {"t": "M 37", "x": 49.47, "y": 6.43, "k": "m", "a": "start"}, {"t": "M 42", "x": 53.2, "y": 72.43, "k": "m", "a": "start"}, {"t": "M 44", "x": 11.13, "y": 21.71, "k": "m", "a": "start"}, {"t": "M 45", "x": 76.52, "y": 17.71, "k": "m", "a": "start"}, {"t": "M 78", "x": 50.53, "y": 63.0, "k": "m", "a": "start"}, {"t": "South", "x": 50.0, "y": 98.0, "k": "az", "a": "middle"}, {"t": "South-west", "x": 88.57, "y": 98.0, "k": "az", "a": "middle"}];
export const MARKS = {"M1": [52.26, 24.49], "M35": [44.91, 20.32], "M36": [51.73, 3.02], "M37": [48.53, 5.88], "M42": [52.25, 71.89], "M44": [10.18, 21.13], "M45": [75.57, 17.21], "M78": [49.59, 62.49]};
export const STAR_POS = {"betelgeuse": [47.69, 49.72], "rigel": [57.09, 76.81], "bellatrix": [54.53, 51.51], "aldebaran": [65.36, 33.09], "procyon": [23.32, 51.93], "pollux": [24.55, 9.83], "castor": [27.5, 3.42], "elnath": [53.89, 12.83], "alhena": [38.3, 33.69]};
/** Bright named stars: name, Bayer designation, RA (h), Dec (°), true colour, a line about it, distance in light-years. */
export const STAR_INFO = {
 "betelgeuse": [
  "Betelgeuse",
  "α Orionis",
  5.919,
  7.407,
  "#ffb27a",
  "A red supergiant about 550 light-years away. Set in place of the Sun, it would reach past the orbit of Mars.",
  550
 ],
 "rigel": [
  "Rigel",
  "β Orionis",
  5.242,
  -8.2,
  "#b9ccff",
  "A blue supergiant about 860 light-years away, the hunter’s left foot.",
  860
 ],
 "bellatrix": [
  "Bellatrix",
  "γ Orionis",
  5.419,
  6.35,
  "#c9d6ff",
  "A hot blue giant about 250 light-years away, the hunter’s right shoulder.",
  250
 ],
 "aldebaran": [
  "Aldebaran",
  "α Tauri",
  4.599,
  16.51,
  "#ffc58f",
  "An orange giant 65 light-years away, the eye of the Bull. It only looks like part of the Hyades behind it.",
  65
 ],
 "procyon": [
  "Procyon",
  "α Canis Minoris",
  7.655,
  5.22,
  "#fff1d8",
  "One of the nearest bright stars, only 11.5 light-years away.",
  11.5
 ],
 "pollux": [
  "Pollux",
  "β Geminorum",
  7.755,
  28.03,
  "#ffd29b",
  "An orange giant 34 light-years away, with a planet larger than Jupiter.",
  34
 ],
 "castor": [
  "Castor",
  "α Geminorum",
  7.577,
  31.89,
  "#e6eeff",
  "Looks like one star but is six: three pairs circling each other, 51 light-years away.",
  51
 ],
 "elnath": [
  "Elnath",
  "β Tauri",
  5.438,
  28.61,
  "#dde6ff",
  "The tip of the Bull’s northern horn, about 130 light-years away.",
  130
 ],
 "alhena": [
  "Alhena",
  "γ Geminorum",
  6.629,
  16.4,
  "#e8eeff",
  "A white star about 110 light-years away, at the feet of the twins.",
  110
 ]
};
