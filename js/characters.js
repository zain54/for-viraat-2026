/**
 * characters.js
 * ---------------------------------------------------------------------------
 * The artwork and the clickable region of every character in it.
 *
 * Coordinates are in the ORIGINAL image's pixel space (2493 × 1564), with
 * (0, 0) at the top-left corner. The SVG overlay uses the same coordinate
 * system through its viewBox, so these shapes scale with the image
 * automatically at any screen size. You never need to convert anything to
 * percentages.
 *
 * Each character's `regions` is a list of polygons written in the SVG
 * "points" format: "x,y x,y x,y …". Most characters need one polygon, but you
 * can add more when a body part is separated from the rest of the character
 * (Frieren's mug, for example, is hidden partly behind Stark's).
 *
 * The polygons share their boundary points where characters touch, so the
 * regions never overlap. When you move a shared point, move it in both
 * characters. Open the site with ?debug=true to see the regions and read
 * image coordinates under your cursor.
 *
 * `regions` are the clickable shapes, kept a little generous so a character
 * is easy to click or tap. `highlight` is the character's exact outline in
 * the artwork (js/highlight-masks.js), used only to paint the hover
 * highlight. Without `highlight`, the highlight follows `regions`.
 */

import { HIGHLIGHT_MASKS } from './highlight-masks.js';

export const ARTWORK = {
  src: 'assets/1343297.webp',
  width: 2493,
  height: 1564,
  // The artwork's flat background colour (RGB, 0–255). The hover highlight
  // uses it to tell the characters apart from the background. The page
  // background in css/styles.css (--color-page) is the same colour.
  background: [222, 218, 213],
  alt:
    'Fern, Himmel, Frieren and Stark from Frieren: Beyond Journey’s End, ' +
    'raising wooden mugs together in a toast.',
};

/**
 * Listed from left to right. This is also the keyboard Tab order.
 * `accent` is a colour taken from the artwork, used for small touches in that
 * character's letter.
 */
export const CHARACTERS = [
  {
    id: 'fern',
    name: 'Fern',
    accent: '#6c5a9c',
    debugColor: '#8a5cf6',
    regions: [
      // Hair, body, black sleeve, raised hand and the left-most mug, up to
      // the narrow V of Himmel's cape beside her arm.
      `410,325 480,312 570,318 640,355 685,430 700,520 690,698 707,736 718,767
       730,794 733,813 724,832 733,852 742,871 750,900 765,940 785,980 812,950
       832,918 848,880 846,845 836,700 838,600 860,578 950,572 1033,583
       1048,700 1040,780 1030,820 1016,846 953,848 935,880 930,915 925,955
       928,980 945,1030 960,1090 965,1140 960,1250 830,1315 812,1317 747,1279
       751,1350 768,1422 786,1478 795,1564 150,1564 138,1450 135,1200 150,950
       185,780 230,640 265,540 285,450 340,370`,
    ],
    highlight: HIGHLIGHT_MASKS.fern,
  },
  {
    id: 'himmel',
    name: 'Himmel',
    accent: '#5b77a6',
    debugColor: '#2f8fe0',
    regions: [
      // Head, splash, the raised mug, cape and tunic. Wraps around Fern's
      // mug and arm on the left, and on the right follows Frieren's hair,
      // mug, sleeve and dress, with his cape shoulder above the mugs and
      // the cape hanging behind her dress.
      `760,90 880,85 1010,115 1095,165 1140,240 1215,245 1245,370 1210,470
       1300,470 1335,480 1320,530 1312,585 1183,585 1085,588 1076,700 1085,838
       1182,848 1203,850 1200,900 1198,985 1175,1005 1160,1035 1175,1070
       1200,1090 1202,1150 1210,1205 1240,1222 1300,1228 1335,1243 1307,1300
       1279,1379 1260,1450 1235,1500 1200,1564 795,1564 786,1478 768,1422
       751,1350 747,1279 812,1317 830,1315 960,1250 965,1140 960,1090 945,1030
       928,980 925,955 930,915 935,880 953,848 1016,846 1030,820 1040,780
       1048,700 1033,583 950,572 860,578 838,600 836,700 846,845 848,880
       832,918 812,950 785,980 765,940 750,900 742,871 733,852 724,832 733,813
       730,794 718,767 707,736 690,698 700,520 690,480 740,460 755,350 745,200`,
    ],
    highlight: HIGHLIGHT_MASKS.himmel,
  },
  {
    id: 'frieren',
    name: 'Frieren',
    accent: '#5d958f',
    debugColor: '#18b394',
    regions: [
      // Head, hair, ears and collar (above Stark's outstretched arm).
      `1312,585 1320,530 1335,480 1300,470 1300,415 1345,390 1395,405 1430,435
       1500,425 1545,405 1600,400 1640,430 1668,500 1692,580 1708,612 1697,648
       1692,695 1680,705 1658,740 1634,770 1619,800 1600,820 1550,835 1440,812
       1376,805 1380,700 1372,585`,
      // Her mug, partly hidden behind Stark's.
      `1085,588 1183,585 1173,700 1182,848 1085,838 1076,700`,
      // Raised sleeve, capelet and dress (below Stark's arm).
      `1203,850 1350,850 1345,1000 1352,1085 1400,1105 1412,1122 1448,1135
       1510,1138 1534,1130 1542,1112 1560,1100
       1640,1100 1672,1040 1700,1030 1718,1060 1745,1100 1758,1225 1745,1350
       1728,1450 1720,1564 1200,1564 1235,1500 1260,1450 1279,1379 1307,1300
       1335,1243 1300,1228 1240,1222 1210,1205 1202,1150 1200,1090 1175,1070
       1160,1035 1175,1005 1198,985 1200,900`,
    ],
    highlight: HIGHLIGHT_MASKS.frieren,
  },
  {
    id: 'stark',
    name: 'Stark',
    accent: '#a8443a',
    debugColor: '#e0483a',
    regions: [
      // Front-right mug, hand and rolled-up beige cuff reaching across
      // Frieren, then hair, red jacket and bandaged hand.
      `1183,585 1372,585 1380,700 1376,805 1440,812 1550,835 1600,820 1619,800
       1634,770 1658,740 1680,705 1692,695 1697,648 1708,612 1705,560 1695,460
       1675,380 1645,330 1650,300 1700,230 1790,190 1850,140 1930,130 1990,165
       2060,210 2110,280 2125,380 2085,500 2070,590 2150,640 2230,700 2290,820
       2320,1000 2360,1250 2375,1400 2345,1480 2330,1564 1720,1564 1728,1450
       1745,1350 1758,1225 1745,1100 1718,1060 1700,1030 1672,1040 1640,1100
       1560,1100 1542,1112 1534,1130 1510,1138 1448,1135 1412,1122 1400,1105
       1352,1085 1345,1000 1350,850 1203,850
       1182,848 1173,700`,
    ],
    highlight: HIGHLIGHT_MASKS.stark,
  },
];
