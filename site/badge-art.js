"use strict";
// Original vector stickers. Each scene has its own silhouette and a 100-unit canvas.
const badgeArt = (() => {
  const ink = "#483347",
    white = "#fffaf0",
    rose = "#ff8296",
    coral = "#fa6564",
    peach = "#ffba91",
    pink = "#ffd0d6",
    honey = "#ffce54",
    orange = "#fc9149",
    sky = "#92daef",
    blue = "#6788d9",
    navy = "#44517e",
    lilac = "#bd9cf6",
    green = "#94d87f",
    mint = "#6bd0bc",
    teal = "#40998b",
    cream = "#fff0b9",
    none = "none";
  const path = (d, fill = none, stroke = ink, w = 2.4) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const oval = (x, y, a, b, fill, stroke = ink, w = 2.4) =>
    `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const dot = (x, y, r, fill, stroke = none) => oval(x, y, r, r, fill, stroke);
  const rect = (x, y, w, h, fill, r = 3, stroke = ink) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/>`;
  const at = (x, y, art, scale = 1, angle = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`;
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const mirror = (art) =>
    art + `<g transform="translate(100 0) scale(-1 1)">${art}</g>`;
  const ring = (n, art) => repeat(n, (i) => at(0, 0, art, 1, (i * 360) / n));
  const heart = (x, y, s, fill = coral) =>
    at(x, y, path("M0 10C-23-4-7-17 0-7C7-17 23-4 0 10Z", fill), s);
  const star = (x, y, s, fill = honey) =>
    at(
      x,
      y,
      path("M0-17 5-6 17-5 8 4 10 16 0 10-10 16-8 4-17-5-5-6Z", fill),
      s,
    );
  const shine = (x, y, s = 1) =>
    at(
      x,
      y,
      path("M0-8Q0 0 6 0Q0 0 0 8Q0 0-6 0Q0 0 0-8", honey, "#d68b38", 1),
      s,
    );
  const leaf = (x, y, a = 0) =>
    at(
      x,
      y,
      path("M0 0Q-18-3-18-18Q-1-18 0 0Z", green) +
        path("M-9-9 0 0", none, teal, 1.6),
      1,
      a,
    );
  const face = (x, y, s = 1) =>
    at(
      x,
      y,
      oval(-10, -1, 2.45, 3.5, ink, none) +
        oval(10, -1, 2.45, 3.5, ink, none) +
        oval(-15, 4, 4.4, 2.4, rose, none) +
        oval(15, 4, 4.4, 2.4, rose, none) +
        path("M-4 2Q0 8 4 2", none, ink, 2.2),
      s,
    );
  const bloom = (x, y, s, fill) =>
    at(
      x,
      y,
      ring(6, oval(0, -11, 6.6, 9.8, fill)) + dot(0, 0, 8, honey, ink),
      s,
    );
  const cloud = path(
    "M-21 10C-36 10-34-10-19-9C-14-30 14-28 15-9C34-14 36 11 20 10Z",
    white,
  );
  const animalHead = (c) =>
    path("M16 55C16 15 84 15 84 55C95 96 5 96 16 55Z", c);
  const kittyEars = mirror(
    path("M17 48 19 14Q20 7 43 30Z", orange) +
      path("M23 36 24 21 34 30Z", rose, none),
  );
  const babies = [
    [
      "Pocket Bunny",
      mirror(
        at(
          35,
          31,
          oval(0, 0, 10, 25, white) + oval(0, 0, 4.8, 17, pink, none),
          1,
          -14,
        ),
      ) +
        oval(50, 62, 34, 27, white) +
        face(50, 62, 1.45) +
        bloom(75, 40, 0.56, rose),
    ],
    [
      "Puddle Duck",
      path(
        "M15 56Q-1 81 40 88Q87 96 91 52Q80 59 69 55C86 9 19 2 18 40Z",
        honey,
      ) +
        path("M22 39Q-7 47 21 54Q31 55 33 46Z", orange) +
        dot(38, 36, 4, ink) +
        oval(40, 46, 6, 3, rose, none) +
        path("M42 63Q51 54 73 61Q63 84 42 73", cream) +
        path("M34 17Q33 9 41 15Q41 4 49 16", honey),
    ],
    [
      "Gingersnap",
      kittyEars +
        animalHead(orange) +
        path("M23 62Q50 45 77 62Q80 82 50 83Q18 82 23 62Z", white, none) +
        mirror(path("M7 54 24 58M9 69 24 65M37 33 40 41", none, ink, 2.8)) +
        path("M50 31V39") +
        face(50, 59, 1.3) +
        heart(50, 89, 0.77),
    ],
    [
      "Bamboo Buddy",
      mirror(dot(25, 28, 15, navy, ink)) +
        animalHead(white) +
        mirror(
          at(33, 53, oval(0, 0, 11, 14, navy) + dot(2, -3, 3, white), 1, 31) +
            oval(30, 68, 6, 3, pink, none),
        ) +
        path("M46 60Q50 58 54 60L50 64ZM45 68Q50 74 55 68", ink) +
        leaf(47, 26) +
        leaf(47, 26, 85),
    ],
    [
      "Maple Fox",
      mirror(
        path("M19 52Q8 24 13 12Q30 13 42 30", orange) +
          path("M21 37 19 21 34 32", cream, none),
      ) +
        path("M8 59Q24 22 50 26Q76 22 92 59Q81 75 50 87Q19 75 8 59Z", orange) +
        mirror(
          path("M10 59Q34 58 50 76V85Q24 77 10 59", white, none) +
            path("M25 53Q30 46 36 53"),
        ) +
        oval(50, 74, 6, 4, ink) +
        leaf(64, 30, 100),
    ],
    [
      "Cloud Elephant",
      mirror(oval(24, 54, 20, 27, sky) + oval(23, 54, 13, 18, pink, none)) +
        oval(50, 50, 30, 31, sky) +
        face(50, 52, 1.35) +
        path("M43 61V75C43 100 75 95 70 77L60 79Q58 85 57 75V61", sky) +
        path("M43 68H50M43 75H49") +
        path("M31 23Q50-8 69 23Z", lilac) +
        dot(50, 10, 5, honey, ink),
    ],
    [
      "Sunny Cub",
      at(50, 50, ring(12, oval(0, -31, 13, 14, orange))) +
        dot(50, 50, 33, orange, none) +
        mirror(dot(29, 33, 11, honey, ink)) +
        oval(50, 55, 28, 26, honey) +
        oval(50, 64, 15, 11, cream, none) +
        face(50, 55, 1.23) +
        path("M37 29 31 10 44 18 50 6 56 18 69 10 63 29Z", honey) +
        dot(50, 21, 3, coral),
    ],
    [
      "Moon Unicorn",
      path("M50 20Q90 7 81 42Q105 55 79 73Q77 97 48 91L37 52Z", lilac) +
        mirror(path("M24 48Q13 33 18 17L42 34", white)) +
        animalHead(white) +
        oval(50, 73, 19, 11, pink, none) +
        face(50, 60, 1.33) +
        path("M27 43Q32 14 69 25Q57 47 27 43Z", rose) +
        path("M42 30 51 4 59 30Z", honey) +
        path("M46 19 55 15M45 26 56 22") +
        star(77, 35, 0.55),
    ],
    [
      "Star Dragon",
      mirror(
        path("M30 43Q11 48 5 28Q24 25 30 33", mint) +
          path("M25 30Q13 15 25 6L39 31Z", honey),
      ) +
        path("M34 34 39 15 49 24 60 12 68 36Z", lilac) +
        animalHead(mint) +
        mirror(path("M28 51Q36 46 39 53") + dot(32, 60, 5, rose)) +
        oval(50, 72, 25, 16, cream) +
        mirror(dot(39, 68, 2.5, ink)) +
        path("M43 76Q50 82 57 76") +
        star(50, 38, 0.53),
    ],
  ];

  const duo = (art) => at(27, 55, art, 1, -12) + at(73, 55, art, 1, 12);
  const bird = (c) =>
    oval(0, 2, 20, 25, c) +
    oval(0, 8, 15, 17, white, none) +
    path("M-4-1H4L0 5Z", orange) +
    dot(-8, -6, 2.4, ink) +
    dot(8, -6, 2.4, ink) +
    path("M-19 3Q-30 22-14 16", c);
  const bee =
    oval(-7, -12, 8, 11, white) +
    oval(8, -12, 8, 11, white) +
    oval(0, 1, 21, 15, honey) +
    path("M-7-12Q-12 1-7 14M5-12Q0 1 5 14", none, ink, 5) +
    dot(13, 1, 2.3, ink);
  const mushroom = (c) =>
    rect(-13, 0, 26, 27, cream, 9) +
    path("M-20 4C-22-32 22-32 20 4Q0 10-20 4Z", c) +
    dot(-8, -6, 4, white) +
    dot(4, -13, 5, white) +
    dot(12, -3, 3, white) +
    face(0, 16, 0.55);
  const sun =
    at(0, 0, ring(10, path("M0-25V-32", none, orange, 4))) +
    dot(0, 0, 20, honey, ink) +
    face(0, 1, 0.9);
  const moon =
    path("M7-25A26 26 0 1 0 24 13Q-9 14 7-25Z", cream) +
    path("M-14 1Q-9 7-5 1") +
    dot(-12, 9, 3, rose);
  const fish = (c) =>
    path("M-13-5-24-14V14L-13 5Z", c) +
    oval(2, 0, 20, 15, c) +
    dot(11, -2, 3, ink) +
    path("M-5-13Q-12 0-5 13", none, white, 5) +
    path("M-4-1Q-3 7 4 4");
  const twins = [
    [
      "Cherry Chums",
      path("M27 63Q49 42 52 14Q57 49 73 60", none, teal, 4) +
        at(50, 16, path("M0 0Q22-10 35 12Q12 20 0 0Z", green)) +
        mirror(dot(29, 66, 21, coral, ink) + oval(21, 56, 5, 3, white, none)) +
        face(29, 67, 0.82) +
        face(71, 67, 0.82),
    ],
    [
      "Cozy Toes",
      heart(50, 16, 0.75) +
        mirror(
          at(
            29,
            56,
            path("M-12-20H13V14C12 37-25 36-25 16Q-25 6-12 5Z", mint) +
              rect(-16, -28, 33, 12, cream) +
              path("M-12-8H12M-12 0H12", none, white, 4) +
              path("M-17 6Q-6 12-10 30Q-27 27-25 16Q-24 8-17 6Z", rose),
            1,
            -12,
          ),
        ),
    ],
    [
      "Day & Night",
      at(36, 40, sun) + at(70, 65, moon) + star(79, 23, 0.56) + shine(21, 78),
    ],
    [
      "Coral Cove",
      at(40, 34, fish(orange), 1.26, -13) +
        at(59, 69, fish(sky), 1.26, 167) +
        dot(79, 16, 4, white, blue) +
        dot(18, 82, 5, white, blue) +
        dot(14, 69, 3, sky),
    ],
    [
      "Lovebirds",
      at(29, 54, bird(rose), 1.02, -8) +
        at(71, 54, bird(sky), 1.02, 8) +
        heart(50, 17, 0.8) +
        path("M11 82Q49 78 91 82", none, ink, 4) +
        leaf(86, 82, 60),
    ],
    [
      "Honeybees",
      at(31, 39, bee, 1.12, -18) +
        at(71, 65, bee, 1.1, 161) +
        bloom(27, 79, 0.64, rose) +
        bloom(77, 23, 0.54, lilac),
    ],
    [
      "Woodland Pals",
      at(28, 56, mushroom(coral), 1.09, -11) +
        at(73, 57, mushroom(orange), 0.85, 14) +
        bloom(52, 80, 0.54, white) +
        shine(60, 21),
    ],
    ["Night Owls", moonScene()],
    [
      "Polar Pals",
      path("M6 73 32 65 94 74 82 88 20 89Z", sky) +
        duo(bird(navy)) +
        mirror(
          path("M7 44Q20 8 46 36L43 45Z", rose) + dot(26, 24, 5, white, ink),
        ) +
        heart(50, 14, 0.74),
    ],
  ];
  function moonScene() {
    const owl =
      path("M-20-22-10-16Q0-21 10-16L20-22V5C20 35-20 35-20 5Z", lilac) +
      dot(-9, -2, 9, white, ink) +
      dot(9, -2, 9, white, ink) +
      dot(-8, -2, 4, ink) +
      dot(8, -2, 4, ink) +
      path("M-4 6H4L0 12Z", honey);
    return (
      duo(owl) +
      path("M9 82H91", none, ink, 4) +
      star(49, 16, 0.68) +
      shine(75, 16, 0.7)
    );
  }
  const trio = (fn, offset = 0) =>
    at(22, 59, fn(0), 0.77, -14) +
    at(78, 59, fn(2), 0.77, 14) +
    at(50, 42 + offset, fn(1), 0.88);
  const candy = [rose, honey, sky, mint];
  const boat = (c) =>
    path("M-24 8H24L16 20H-15Z", c) +
    path("M-18 2 0-24V2Z", white) +
    path("M6-18 20 2H6Z", c);
  const butterfly = (c) => mirrorWings(c) + rect(-2, -8, 4, 19, ink);
  function mirrorWings(c) {
    return [-1, 1]
      .map(
        (x) =>
          `<g transform="scale(${x} 1)">${path("M0 0Q6-24 20-18Q30-4 13 1Q26 18 9 18Q1 16 0 0Z", c)}${dot(15, -9, 4, white)}${path("M0 1Q0-11 7-15")}</g>`,
      )
      .join("");
  }
  const cupcake = (c) =>
    path("M-17 4  -12 23H12L17 4Z", honey) +
    path("M-6 10V20M4 10V20") +
    path("M-17 6C-25 0-18-10-12-9Q-11-20 0-17Q11-20 12-9C19-10 25 0 17 6Z", c) +
    dot(0, -19, 5, coral, ink);
  const balloon = (c) =>
    oval(0, 0, 18, 22, c) +
    path("M0 21-5 27H5Z", c) +
    oval(-7, -12, 5, 3, white, none) +
    face(0, 3, 0.78);
  const triplets = [
    [
      "Three Peas",
      path("M8 47Q47 0 92 47L78 74H21Z", teal) +
        repeat(3, (i) =>
          at(
            22 + 28 * i,
            i === 1 ? 40 : 46,
            dot(0, 0, 15, green, ink) + face(0, 0, 0.61),
          ),
        ) +
        path("M5 47Q51 74 95 47Q78 109 5 47Z", green) +
        leaf(82, 52, 92),
    ],
    [
      "Wild Bouquet",
      path("M20 38 50 87 80 38M50 21V85", none, teal, 4) +
        trio((i) => bloom(0, -20, 1.12, candy[i])) +
        heart(50, 75, 1.1),
    ],
    [
      "Sky Party",
      path("M20 46 50 90 80 46M50 30V90") +
        at(23, 41, balloon(sky), 1, -18) +
        at(77, 41, balloon(rose), 1, 18) +
        at(50, 29, balloon(honey)) +
        heart(50, 83, 0.68),
    ],
    [
      "Nestlings",
      trio((i) => bird(candy[i])) +
        path("M7 58Q50 71 93 58Q85 91 50 91Q15 91 7 58Z", peach) +
        path("M18 69Q52 82 82 65M31 86 70 69") +
        leaf(88, 64, 91),
    ],
    [
      "Sugar Trio",
      trio((i) => cupcake([rose, mint, lilac][i]), -7) +
        shine(19, 22) +
        shine(77, 23),
    ],
    [
      "Mini Regatta",
      trio((i) => boat([coral, honey, blue][i]), -10) +
        path("M9 80Q20 72 31 80T53 80T75 80T92 80", none, teal, 5),
    ],
    [
      "Flutter Friends",
      trio((i) => butterfly([lilac, orange, rose][i]), -12) +
        bloom(50, 79, 0.63, white),
    ],
    [
      "Moon Choir",
      at(50, 75, cloud, 1.33) +
        trio((i) => star(0, -8, 1.17, candy[i]) + face(0, -6, 0.48), -9) +
        shine(14, 20),
    ],
    [
      "Treasure Trio",
      path("M16 60V31Q16 13 31 13H69Q84 13 84 31V60Z", orange) +
        rect(23, 21, 54, 36, navy) +
        repeat(3, (i) => star(23 + 27 * i, 47 - (i % 2) * 9, 0.94, candy[i])) +
        rect(10, 56, 80, 33, orange) +
        rect(9, 55, 82, 10, honey) +
        rect(42, 58, 16, 17, honey) +
        dot(50, 66, 3, ink),
    ],
  ];

  const four = (fn) =>
    repeat(4, (i) => at(i % 2 ? 70 : 30, i < 2 ? 30 : 70, fn(i), 0.84));
  const diamond = (c) =>
    path("M-22-5-11-17H11L22-5 0 21Z", c) +
    path("M-22-5H22M-11-17-6-5 0 21 7-5 11-17M-6-5 0-17 7-5", none, ink, 1.6);
  const planet = (c) =>
    dot(0, 0, 16, c, ink) +
    oval(-5, -8, 4, 2.5, white, none) +
    path("M-15-4C-48 8 36 13 15-5", none, ink, 6) +
    path("M-15-4C-48 8 36 13 15-5", none, cream, 3);
  const quads = [
    [
      "Lucky Clover",
      path("M49 42Q51 76 65 92", none, teal, 5) +
        at(48, 46, ring(4, heart(0, -21, 1.8, green))) +
        dot(48, 46, 12, cream, ink) +
        face(48, 46, 0.54),
    ],
    [
      "Playroom",
      four(
        (i) =>
          rect(-21, -21, 42, 42, candy[i], 7) +
          [
            heart(0, 0, 1.1, white),
            star(0, 0, 0.78, orange),
            bloom(0, 0, 0.63, white),
            at(0, 0, cloud, 0.49),
          ][i],
      ),
    ],
    [
      "Tulip Parade",
      repeat(4, (i) =>
        at(
          17 + i * 22,
          i % 2 ? 43 : 33,
          path("M0 7V39", none, teal, 3) +
            path("M-10-16-4-9 0-18 6-9 10-16V-2C10 15-10 15-10-2Z", candy[i]) +
            at(0, 32, leaf(0, 0), 0.63),
        ),
      ) +
        path("M8 70H92L86 90H14Z", peach) +
        face(50, 79, 0.66),
    ],
    [
      "Duck Crossing",
      four((i) =>
        at(
          0,
          0,
          oval(-3, 6, 21, 14, honey) +
            dot(6, -6, 14, honey, ink) +
            path("M16-6 25-2 16 2Z", orange) +
            dot(9, -8, 2.8, ink) +
            oval(-8, 7, 8, 5, cream, none),
          0.9,
          i % 2 ? 10 : -10,
        ),
      ),
    ],
    [
      "Heart Mobile",
      path("M14 28 50 10 86 28M15 28H85") +
        repeat(4, (i) =>
          at(
            17 + 22 * i,
            28,
            path(`M0 0V${i % 2 ? 45 : 28}`) +
              heart(0, i % 2 ? 49 : 32, 0.97, candy[i]),
          ),
        ) +
        star(50, 15, 0.6),
    ],
    [
      "Four Scoops",
      path("M23 50 50 94 77 50Z", peach) +
        path("M37 63 61 73M59 63 45 77") +
        repeat(4, (i) =>
          dot(i % 2 ? 65 : 35, i < 2 ? 31 : 53, 17, candy[i], ink),
        ) +
        face(50, 46, 1.15) +
        path("M30 25 35 21M61 24H66M28 54 32 56M63 57 68 54", none, white, 3),
    ],
    [
      "Little Orbit",
      four((i) => at(0, 0, planet(candy[i]), 1, -26)) +
        shine(50, 49) +
        shine(51, 8, 0.7),
    ],
    [
      "Royal Gems",
      path("M10 31 33 45 50 15 67 45 90 31 80 84H20Z", honey) +
        rect(17, 73, 66, 14, orange) +
        repeat(4, (i) =>
          at(26 + 16 * i, 59, diamond([rose, sky, mint, lilac][i]), 0.35),
        ) +
        star(50, 18, 0.65),
    ],
    [
      "Star Quartet",
      at(50, 49, ring(4, at(0, -26, star(0, 0, 1, cream) + face(0, 2, 0.49)))) +
        dot(50, 49, 11, lilac, ink) +
        heart(50, 49, 0.55, white) +
        mirror(shine(20, 19, 0.9) + shine(20, 79, 0.9)),
    ],
  ];
  const months = [
    [
      "First Sprout",
      path("M50 64Q59 28 37 21", none, teal, 4) +
        at(50, 40, leaf(0, 0), 1.68) +
        at(51, 51, leaf(0, 0, 88), 1.69) +
        path("M23 59H77L69 88H31Z", peach) +
        rect(18, 53, 64, 11, coral) +
        face(50, 74, 0.89),
    ],
    [
      "Rain Maker",
      oval(78, 53, 15, 20, sky) +
        oval(78, 53, 9, 14, white) +
        path("M37 67 8 33 18 30 37 46Z", mint) +
        path("M7 44 20 22 26 34 16 45Z", honey) +
        rect(30, 33, 49, 49, mint, 11) +
        rect(35, 28, 39, 8, teal) +
        face(54, 58, 1.06) +
        path("M12 52 9 60M23 58 20 66", none, blue, 4),
    ],
    [
      "In Bloom",
      path("M50 42V92", none, teal, 5) +
        leaf(49, 87) +
        leaf(52, 79, 90) +
        bloom(50, 38, 1.55, honey) +
        dot(50, 38, 16, orange, ink) +
        face(50, 37, 0.7),
    ],
    [
      "Birthday Wish",
      rect(16, 41, 68, 43, peach, 8) +
        path("M17 61H83", none, cream, 8) +
        path(
          "M15 49V39Q14 33 25 33H75Q85 33 85 39V48Q77 55 70 47T55 47T39 47T25 47Q19 53 15 49Z",
          pink,
        ) +
        rect(46, 20, 8, 13, sky) +
        path("M50 20Q39 17 51 5Q62 17 50 20Z", honey) +
        face(50, 67, 1.07) +
        rect(9, 82, 82, 6, mint),
    ],
    [
      "Golden Hour",
      path(
        "M26 14H74Q73 39 54 49Q73 61 74 84H26Q27 61 46 49Q27 39 26 14Z",
        sky,
      ) +
        path("M35 30H65L50 48 65 74H35L50 48Z", honey, none) +
        rect(19, 10, 62, 9, peach) +
        rect(19, 81, 62, 9, peach) +
        shine(13, 51) +
        shine(87, 42, 0.8),
    ],
    [
      "Berry Sweet",
      path("M16 51C9 11 91 11 84 51Q81 75 50 91Q19 75 16 51Z", coral) +
        path(
          "M19 32 39 24 29 11 49 22 58 8 62 24 83 22 62 37 51 32 42 41 40 32Z",
          green,
        ) +
        face(50, 55, 1.25) +
        mirror(
          dot(33, 42, 2, cream) + dot(42, 72, 2, cream) + dot(27, 61, 2, cream),
        ),
    ],
    [
      "Up & Away",
      path("M32 60 42 79H58L68 60", cream) +
        rect(38, 76, 24, 15, peach) +
        path("M36 68C-49-9 149-9 64 68Z", rose) +
        path("M44 68C12-9 88-9 56 68Z", honey) +
        face(50, 39, 1.2) +
        at(20, 70, cloud, 0.5),
    ],
    [
      "Stargazer",
      path("M24 89 51 50 75 89M51 50V88", none, ink, 5) +
        at(
          51,
          41,
          rect(-39, -6, 76, 13, honey) +
            rect(-16, -12, 51, 25, lilac) +
            rect(30, -17, 9, 34, blue),
          1,
          -27,
        ) +
        star(22, 18, 0.72) +
        shine(47, 15),
    ],
    [
      "Cosmic Journey",
      at(50, 51, planet(lilac), 1.85, -22) +
        face(49, 39, 0.9) +
        star(18, 23, 0.6) +
        shine(79, 79) +
        shine(87, 16, 0.7),
    ],
  ];
  const windowPane = (x, y) => rect(x, y, 10, 13, sky, 2);
  const house =
    rect(18, 40, 64, 47, cream) +
    path("M8 43 50 10 92 43 86 50 50 23 14 50Z", coral) +
    rect(41, 59, 18, 28, mint, 5) +
    windowPane(25, 54) +
    windowPane(66, 54) +
    heart(50, 42, 0.59);
  const waves = path("M8 85Q18 78 29 85T50 85T71 85T92 85", none, teal, 5);
  const places = [
    ["First Door", house],
    [
      "Helping Hands",
      rect(10, 41, 80, 45, sky) +
        rect(29, 14, 42, 72, white) +
        mirror(rect(15, 49, 9, 10, cream) + rect(15, 65, 9, 10, cream)) +
        path("M44 22H56V31H65V42H56V51H44V42H35V31H44Z", coral) +
        rect(39, 66, 22, 20, mint) +
        path("M50 67V85"),
    ],
    [
      "Base Camp",
      path("M7 82 48 21 93 82Z", orange) +
        path("M35 82 49 49 65 82Z", cream) +
        path("M48 22V5L69 13 48 18", mint) +
        at(23, 30, cloud, 0.5) +
        star(79, 31, 0.69),
    ],
    [
      "Guiding Light",
      path("M29 80 39 36H61L71 80Z", white) +
        path("M35 54 63 44 66 56 32 68Z", coral) +
        rect(36, 21, 28, 18, honey) +
        path("M29 22 50 6 71 22Z", coral) +
        rect(28, 38, 44, 6, sky) +
        mirror(path("M28 29 9 24M27 34 11 39", none, orange, 4)) +
        waves,
    ],
    [
      "Tailwind",
      path("M28 88 39 36 50 20 61 36 72 88Z", peach) +
        rect(44, 68, 12, 20, teal) +
        at(50, 44, ring(4, path("M0 0-10-30 4-37Z", white)), 1, 38) +
        dot(50, 44, 7, honey, ink),
    ],
    [
      "Castle Keep",
      rect(32, 25, 36, 62, lilac) +
        mirror(
          rect(12, 47, 24, 41, pink) +
            path("M7 47 24 20 41 47Z", blue) +
            windowPane(19, 56),
        ) +
        path("M29 29 50 5 71 29Z", coral) +
        heart(50, 44, 0.72) +
        path("M41 88V70Q50 55 59 70V88Z", peach),
    ],
    [
      "City Lights",
      rect(9, 44, 27, 43, mint) +
        rect(61, 33, 30, 54, rose) +
        rect(31, 17, 34, 70, blue) +
        path("M48 6V17") +
        repeat(4, (i) => rect(38, 25 + 14 * i, 19, 7, cream, 1)) +
        mirror(repeat(3, (i) => rect(16, 52 + 11 * i, 8, 5, honey, 1))),
    ],
    [
      "World Traveler",
      dot(50, 50, 39, sky, ink) +
        path(
          "M15 34 31 19 47 17 47 29 34 37 39 49 26 50ZM29 57 48 51 57 61 42 84 37 68ZM74 23 86 42 74 51 81 64 68 76 58 57 62 41 53 30Z",
          green,
          teal,
          1.5,
        ) +
        heart(54, 41, 1.06),
    ],
    [
      "New Horizons",
      at(
        53,
        46,
        path("M-6 29Q-10 43 0 51Q10 43 6 29", honey) +
          path("M-12 0Q-31 12-24 34L0 20 24 34Q31 12 12 0Z", coral) +
          path("M-12 29Q-27-8 0-44Q27-8 12 29Z", white) +
          path("M-12-23 0-44 12-23Z", rose) +
          dot(0, -3, 10, sky, ink) +
          dot(-3, -6, 3, white) +
          rect(-12, 27, 24, 6, blue),
        1,
        37,
      ) +
        star(21, 19, 0.59) +
        shine(81, 74),
    ],
  ];
  return [babies, twins, months, triplets, quads, places].map((collection) =>
    collection.map(([name, scene]) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 100 100"><g stroke-linejoin="round" stroke-linecap="round">${scene}</g></svg>`;
      return {
        name,
        src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
      };
    }),
  );
})();
