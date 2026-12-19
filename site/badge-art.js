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
  const hues = [rose, sky, mint, lilac];
  const skin = ["#ffcda1", "#c57d57", "#ffdbbf", "#995e45"];
  const letters = (x, y, word, sz, fill = ink) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${sz}" font-weight="900" fill="${fill}">${word.replaceAll("&", "&amp;")}</text>`;
  const glints = shine(12, 28, 0.85) + shine(87, 65, 1) + dot(81, 15, 3, honey);
  // Nursery symbols centered on the local origin so sets can be arranged together.
  const hat = (color) =>
    path("M-21 5C-22-21 11-26 19-8L22 6Z", color) +
    rect(-24, 1, 48, 10, white, 5) +
    repeat(7, (i) => path(`M${-17 + i * 5.6} 4v4`, none, color, 2.5)) +
    dot(3, -18, 6, color, ink);
  const baby = (i, eyesOpen = false) =>
    oval(0, 1, 20, 19, skin[i], ink) +
    (eyesOpen
      ? face(0, 5, 0.85)
      : path("M-12 4q4 5 8 0M4 4q4 5 8 0M-2 11q2 2 4 0") +
        dot(-13, 9, 2.6, rose) +
        dot(13, 9, 2.6, rose)) +
    at(0, -10, hat(hues[i]), 0.89);
  const bundle = (i) =>
    rect(-24, -25, 48, 66, hues[i], 23) +
    at(0, -13, baby(i)) +
    path("M-24-7Q-6 11 20 12L-6 37Q-26 30-24-7Z", white) +
    path("M-19 5Q-3 14 15 17", none, hues[i], 4) +
    path("M24-7Q10 8-23 19Q-15 46 9 39Q29 32 24-7Z", hues[i]) +
    path("M-16 23Q6 17 22 4", none, white, 4) +
    heart(3, 26, 0.72, white);
  const sole = (color) =>
    path(
      "M-11-6C-12-21 14-21 11-5Q7 3 8 11C11 25-9 25-7 10Q-4 4-11-6Z",
      color,
      ink,
      1.8,
    ) +
    [
      [-11, -23, 4.5],
      [-3, -25, 3.2],
      [4, -24, 2.8],
      [10, -21, 2.4],
      [14, -17, 2],
    ]
      .map(([x, y, r]) => oval(x, y, r, r * 1.14, color, ink, 1.3))
      .join("");
  const feet = (a, b) =>
    `<g transform="translate(-15 4) scale(-1 1) rotate(15)">${sole(a)}</g>` +
    at(15, -2, sole(b), 1, 15);
  const dummy = (c) =>
    oval(0, 11, 11, 12, white) +
    dot(0, 12, 6, c, ink) +
    path("M-22-6Q-20-19-4-12Q0-10 4-12Q20-19 22-6Q24 13 0 10Q-24 13-22-6Z", c) +
    dot(0, -2, 9, cream, ink) +
    dot(-14, -3, 2, white) +
    dot(14, -3, 2, white);
  const band = (c, id) =>
    rect(-36, -10, 72, 20, c, 10) +
    rect(-20, -13, 40, 26, white, 4) +
    dot(-28, 0, 3, white, ink) +
    dot(28, 0, 2, ink) +
    letters(-9, 5, id, 14) +
    repeat(4, (i) => path(`M${2 + 4 * i}-7v14`, none, ink, (i % 2) + 1));
  const capTag = (i, letter) =>
    at(0, 4, hat(hues[i])) + letters(0, 3, letter, 12);
  const suit = (c) =>
    path(
      "M-11-21-26-12-20 1-14-2-14 14Q-6 14-5 23H5Q6 14 14 14L14-2 20 1 26-12 11-21Q0-8-11-21Z",
      c,
    ) +
    heart(0, 1, 0.71, white) +
    dot(0, 18, 1.6, ink);
  const bottle = (c) =>
    rect(-12, -12, 24, 38, white, 7) +
    path("M-8-17V-21Q-4-21-4-26C-4-33 4-33 4-26Q4-21 8-21V-17Z", peach) +
    rect(-14, -17, 28, 9, c, 3) +
    rect(-9, 0, 18, 22, cream, 5, none) +
    path("M-10-2H-5M-10 5H-3M-10 12H-5") +
    heart(3, 12, 0.48, c);
  const crib = (w, c) =>
    rect(-w / 2, 0, w, 21, c, 6) +
    rect(-w / 2 - 2, -4, w + 4, 8, white, 4) +
    path(`M${-w / 2 + 9} 21v8M${w / 2 - 9} 21v8`, none, ink, 4) +
    heart(0, 12, 0.64, white);
  const trace = (x, y, color) =>
    at(
      x,
      y,
      path(
        "M0 0l5 2 5-3 4 1 4-4 6 1 6-6 3 3 5-1 4 5 4-1 4 5 4-2 6 1 4-3",
        none,
        color,
        2.6,
      ),
    );
  const monitor = (rows = 1) =>
    rect(6, 15, 88, 66, navy, 10) +
    rect(12, 21, 76, 49, white, 4) +
    repeat(8, (i) => path(`M${20 + 9 * i} 22v47`, none, pink, 1)) +
    repeat(rows, (i) =>
      trace(18, rows === 1 ? 40 : 34 + i * 17, i ? blue : coral),
    ) +
    path("M17 61Q28 62 36 56Q46 43 56 54T82 61", none, teal, 2.3) +
    dot(83, 75, 2.6, mint) +
    path("M37 86H63", none, ink, 5);
  const tee = (c) =>
    path("M30 14L5 29 14 53 23 48 20 89H80L77 48 86 53 95 29 70 14Z", c) +
    path("M30 14Q50 22 70 14L50 39Z", white) +
    path("M28 17 50 42 72 17", none, ink, 3) +
    rect(53, 51, 18, 18, white, 2) +
    heart(62, 58, 0.6, rose);
  const nurse = (i, c) => {
    const hair = [ink, "#753f32", "#b76732", ink][i];
    return (
      dot(70, 17, 13, hair, ink) +
      path("M14 93Q15 64 50 64T86 93Z", c) +
      path("M34 68 50 83 66 68", skin[i]) +
      oval(50, 41, 33, 31, hair) +
      oval(50, 45, 28, 26, skin[i]) +
      face(50, 49, 1.27) +
      path("M21 43Q14 15 47 15Q84 12 80 43Q63 42 56 28Q38 44 21 43Z", hair) +
      path("M16 34Q12 6 51 5Q88 5 84 34Q49 23 16 34Z", c) +
      heart(51, 17, 0.7, white) +
      path("M29 67Q20 90 39 87M68 67Q78 81 67 87", none, navy, 3) +
      dot(66, 87, 5, white, ink)
    );
  };
  const scope =
    path("M19 14C9 56 48 61 50 17M32 48C25 98 89 98 80 52", none, ink, 9) +
    path("M19 14C9 56 48 61 50 17M32 48C25 98 89 98 80 52", none, mint, 4.5) +
    dot(19, 15, 5, navy, ink) +
    dot(50, 17, 5, navy, ink) +
    dot(79, 43, 14, sky, ink) +
    dot(79, 43, 8, white, ink);
  const stork =
    path(
      "M85 74Q98 37 70 39Q61 39 68 30C86-1 32-4 36 27Q38 40 52 40Q44 75 85 74Z",
      white,
    ) +
    path("M41 24 10 49 45 34Z", orange) +
    dot(48, 22, 3, ink) +
    oval(54, 30, 5, 3, rose, none) +
    path("M64 54Q72 39 93 56Q86 70 64 54Z", sky) +
    path("M38 14Q54-1 68 14L65 19 37 19Z", mint) +
    heart(53, 12, 0.46, white);
  const babies = [
    ["My First Catch", glints + at(50, 51, bundle(0), 1.04, -16)],
    [
      "Tiny Toes Club",
      heart(50, 55, 3.72, pink) +
        at(50, 53, feet(rose, sky), 0.95) +
        shine(50, 15),
    ],
    [
      "Swaddle Squad",
      at(
        50,
        51,
        rect(-34, -37, 68, 74, white, 9) +
          path("M-33-23H33M-33 23H33", none, sky, 6) +
          path("M-33-16H33M-33 16H33", none, rose, 4),
        0.94,
        13,
      ) +
        at(49, 48, bundle(1), 0.93, -13) +
        shine(83, 27),
    ],
    ["Strip Whisperer", monitor() + heart(77, 21, 1.48) + shine(15, 13)],
    ["Birthday Duty", nurse(1, mint) + shine(10, 49) + shine(90, 39, 0.75)],
    [
      "Baby Catcher",
      path("M8 67Q0 43 16 30L30 21 75 26Q99 47 86 70L60 93H29Z", peach) +
        at(49, 40, baby(3, true), 1.1) +
        path(
          "M29 88Q6 88 9 42Q15 28 25 39L40 64 74 55Q91 48 89 65L59 91Z",
          orange,
        ) +
        path("M21 49 27 46M30 61 37 57M46 70 51 78M61 64 66 72") +
        heart(37, 80, 0.68, white),
    ],
    [
      "Special Delivery",
      stork + at(25, 70, bundle(2), 0.55, -9) + path("M13 47 19 49"),
    ],
    [
      "A Thousand Hellos",
      mirror(
        path("M6 45Q9 37 15 44L22 60Q25 50 32 56L46 71V91H24L10 73Z", sky),
      ) +
        at(50, 37, baby(0, true), 1.07) +
        heart(50, 76, 1.23) +
        shine(83, 24),
    ],
    [
      "L&D Legend",
      nurse(3, lilac) +
        path("M31 24 22 6 40 13 50 3 61 14 78 5 70 25Q50 20 31 24Z", honey) +
        heart(50, 16, 0.5) +
        star(81, 69, 0.84) +
        shine(9, 46),
    ],
  ];

  const duo = (left, right = left, scale = 0.87) =>
    at(29, 52, left, scale, -11) + at(71, 52, right, scale, 11);
  const trio = (draw, scale = 0.68) =>
    at(23, 59, draw(0), scale, -15) +
    at(77, 59, draw(2), scale, 15) +
    at(50, 38, draw(1), scale);
  const four = (draw, scale = 0.78) =>
    repeat(4, (i) =>
      at(i % 2 ? 71 : 29, i < 2 ? 29 : 71, draw(i), scale, i % 2 ? 8 : -8),
    );
  const chart = (paper) =>
    rect(17, 12, 66, 80, peach, 8) +
    rect(23, 19, 54, 67, white, 3) +
    rect(37, 8, 26, 16, mint, 5) +
    dot(50, 13, 2, ink) +
    paper;
  const note = (x, y, color) =>
    at(x, y, path("M0 0V-17L11-14", none, ink, 3) + oval(-4, 1, 6, 4, color));
  const boot = (c) =>
    path("M-11-16H14L15 9Q17 27-14 23C-29 22-28 4-11 3Z", c) +
    rect(-15, -21, 32, 10, white, 4) +
    heart(0, 6, 0.64, white);
  const twins = [
    ["Two Tiny Hellos", duo(bundle(0), bundle(3), 0.83) + heart(50, 16, 0.92)],
    [
      "A Meets B",
      at(45, 33, band(mint, "A"), 1.05, -14) +
        at(56, 66, band(rose, "B"), 1.05, 12) +
        shine(80, 15) +
        shine(15, 81),
    ],
    [
      "Double Take",
      monitor(2) + at(53, 78, heart(-12, 0, 1, rose) + heart(12, 0, 1, sky)),
    ],
    [
      "Hats Off to Two",
      duo(capTag(0, "A"), capTag(1, "B"), 0.95) +
        mirror(shine(22, 22)) +
        heart(50, 80, 0.86),
    ],
    [
      "Pacifier Pals",
      path("M24 45Q24 14 50 19Q80 17 75 45", none, teal, 4) +
        duo(dummy(lilac), dummy(mint), 0.92) +
        heart(50, 18, 0.9),
    ],
    [
      "Twice the Toes",
      chart(
        at(50, 41, feet(rose, lilac), 0.49) + at(50, 69, feet(sky, mint), 0.49),
      ) +
        shine(83, 38) +
        shine(16, 72),
    ],
    [
      "Double Rounds",
      glints + duo(bottle(mint), bottle(lilac), 1.15) + heart(50, 17, 0.83),
    ],
    [
      "Two First Cries",
      duo(baby(2, true), baby(1, true), 0.94) +
        note(15, 24, teal) +
        note(86, 27, rose) +
        at(50, 69, crib(78, mint), 0.86),
    ],
    [
      "Twin Team",
      nurse(0, sky) +
        at(19, 75, bundle(3), 0.55, -16) +
        at(81, 75, bundle(2), 0.55, 16),
    ],
  ];
  const knitRow = (n) =>
    path("M5 19Q50 56 95 19", none, ink, 2.6) +
    repeat(n, (i) => {
      const x = 16 + (68 * i) / (n - 1),
        y = 49 - Math.abs(x - 50) * 0.39;
      return at(x, y, suit(hues[i]), n === 3 ? 0.61 : 0.46, (50 - x) * 0.46);
    });
  const circled = (a, c) => dot(0, 0, 16, c, ink) + letters(0, 7, a, 20);
  const roll = (c) =>
    path("M-27-9Q-37 0-27 10H26V-9Z", white) +
    path("M-16-8V9M-7-8V9", none, c, 5) +
    oval(26, 0, 7, 10, c) +
    path("M28 0q0-4-3-3q-3 4 2 7");
  const partyCap = path("M-10 0 0-18 10 0Z", honey) + dot(0, -18, 3, rose, ink);
  const triplets = [
    [
      "Hello A B C",
      trio((i) => bundle(i), 0.71) +
        repeat(3, (i) => at(23 + i * 27, 81, circled("ABC"[i], hues[i]), 0.68)),
    ],
    [
      "Charmed by Three",
      path("M19 21Q47 64 81 21", none, ink, 3) +
        at(50, 21, band(sky, "3")) +
        repeat(3, (i) => heart(22 + 28 * i, i === 1 ? 74 : 56, 1.16, hues[i])) +
        shine(81, 81),
    ],
    [
      "Triple Wrap",
      at(46, 72, roll(rose), 1.03) +
        at(57, 52, roll(mint), 1.01) +
        at(46, 32, roll(sky), 1.02, -6) +
        heart(73, 22, 1.2) +
        shine(16, 59),
    ],
    [
      "Scrubs for Three",
      tee(mint) +
        at(32, 53, baby(0), 0.47) +
        at(51, 53, baby(3), 0.47) +
        at(70, 53, baby(2), 0.47) +
        rect(22, 61, 58, 22, white, 5) +
        letters(51, 77, "L&D", 14),
    ],
    [
      "Triple Check",
      chart(
        repeat(3, (i) =>
          at(
            50,
            35 + i * 19,
            rect(-19, -5, 10, 10, white) +
              path("M-18-3-14 2-7-7", none, teal, 3) +
              path("M-2 0H8") +
              heart(17, 0, 0.54, hues[i]),
          ),
        ),
      ) +
        at(
          81,
          47,
          rect(-4, -31, 8, 52, honey) + path("M-4 21 0 32 4 21Z", peach),
          1,
          19,
        ),
    ],
    [
      "Three on the Line",
      knitRow(3) + heart(50, 80, 0.8) + mirror(shine(24, 70)),
    ],
    [
      "Three Little Beats",
      scope +
        heart(32, 28, 0.87) +
        heart(57, 52, 0.92, lilac) +
        heart(71, 76, 0.95, rose),
    ],
    [
      "Trio on Board",
      stork +
        repeat(3, (i) => at(20 + i * 23, 68, baby(i), 0.57)) +
        path("M6 70Q43 83 80 70Q63 109 6 70Z", mint) +
        path("M11 70 12 48") +
        heart(44, 82, 0.55, white),
    ],
    [
      "Birthday Trio",
      rect(10, 58, 80, 28, lilac, 8) +
        rect(9, 53, 82, 12, white, 4) +
        repeat(3, (i) =>
          at(24 + 26 * i, 43, baby(i, true) + at(1, -24, partyCap), 0.61),
        ) +
        repeat(3, (i) => heart(30 + i * 20, 75, 0.6, hues[i])) +
        shine(9, 20) +
        shine(90, 21),
    ],
  ];
  const quads = [
    [
      "Four First Faces",
      four((i) => baby(i, i % 2 === 0), 0.81) + heart(50, 49, 0.86),
    ],
    [
      "The ABCD Shift",
      repeat(4, (i) =>
        at(
          50 + (i % 2 ? 6 : -6),
          18 + i * 21,
          band(hues[i], "ABCD"[i]),
          0.83,
          -6,
        ),
      ) +
        shine(13, 47) +
        shine(87, 34),
    ],
    ["Four Knit Caps", four((i) => capTag(i, "ABCD"[i]), 0.79) + shine(51, 45)],
    [
      "Forty Tiny Toes",
      rect(11, 8, 78, 84, white, 9) +
        path("M50 10V90M12 50H88", none, peach, 2) +
        four((i) => at(i % 2 ? -2 : 2, 0, feet(hues[i], hues[i]), 0.52), 1) +
        heart(50, 50, 0.6),
    ],
    [
      "Quad Goals",
      path("M49 36Q25 47 23 24Q20 2 48 20Q83-3 77 26Q69 47 49 36", rose) +
        dot(50, 26, 10, honey, ink) +
        path(
          "M50 33V47M12 58Q50 34 88 58M12 58V69M88 58V69M37 47V80M63 47V80",
        ) +
        repeat(4, (i) =>
          at(12 + 25.3 * i, i === 0 || i === 3 ? 76 : 84, dummy(hues[i]), 0.47),
        ),
    ],
    [
      "Four Pairs of Booties",
      four(
        (i) =>
          at(0, 0, boot(hues[i]), 0.86, -9) + at(10, 4, boot(white), 0.76, 12),
        0.82,
      ),
    ],
    [
      "Fourfold Love",
      path("M51 82C-24 46 24-5 50 24C75-4 125 46 51 82Z", pink) +
        repeat(4, (i) => at(18 + i * 21, 49, baby(i), 0.55, (i - 1.5) * 9)) +
        heart(50, 67, 0.9, coral) +
        shine(10, 15) +
        shine(89, 19),
    ],
    [
      "The Quad Squad",
      nurse(2, mint) +
        repeat(4, (i) => at(15 + 23 * i, 80, bundle(i), 0.46, (i - 1.5) * 9)),
    ],
    [
      "Four Birthday Wishes",
      repeat(4, (i) =>
        at(
          19 + i * 20,
          38,
          rect(-5, -11, 10, 24, hues[i]) +
            path("M-5-7 5-2M-5 3 5 8", none, white, 2) +
            path("M0-13Q-10-16 1-30Q9-16 0-13Z", honey),
        ),
      ) +
        rect(10, 47, 80, 40, peach, 8) +
        rect(9, 45, 82, 12, white, 6) +
        repeat(4, (i) => at(21 + i * 19, 73, sole(hues[i]), 0.44, -14)) +
        shine(9, 24, 0.65) +
        shine(90, 19, 0.65),
    ],
  ];

  const moon =
    path("M7-25A26 26 0 1 0 24 13Q-9 14 7-25Z", cream) +
    path("M-14 1Q-9 7-5 1") +
    dot(-12, 9, 3, rose);
  const cup = (c, art) =>
    path("M24 27 31 86Q50 95 69 86L76 27Z", c) +
    rect(18, 20, 64, 11, white, 5) +
    path("M24 19 29 11H71L76 19Z", navy) +
    art;
  const ball =
    path(
      "M-9-11C-48-55-61 48-10 17Q0 9 10 17C61 48 48-55 9-11Q0-5-9-11Z",
      lilac,
    ) +
    path("M-27-18Q-39 0-27 20M27-18Q39 0 27 20", none, white, 3) +
    face(0, 1, 0.85);
  const reel = (color, art) =>
    rect(41, 8, 18, 32, white, 4) +
    rect(43, 65, 14, 24, color, 4) +
    rect(32, 82, 36, 9, navy) +
    dot(50, 44, 33, color, ink) +
    dot(50, 44, 27, white, ink) +
    art;
  const clock =
    dot(50, 52, 37, white, ink) +
    at(50, 52, ring(12, path("M0-29V-32"))) +
    path("M50 30V52L66 64", none, blue, 4) +
    heart(50, 52, 0.92) +
    mirror(at(21, 19, rect(-13, -6, 26, 12, rose, 6), 1, -31));
  const months = [
    [
      "On Birth Watch",
      reel(
        lilac,
        letters(50, 48, "L&D", 19) +
          heart(50, 29, 0.56, rose) +
          path("M32 55Q49 63 67 55", none, teal, 2.5),
      ) + shine(15, 68),
    ],
    [
      "Peanut Ball Pro",
      at(50, 52, ball, 1.12, -22) +
        heart(24, 17, 0.89) +
        mirror(shine(13, 28, 0.67)) +
        shine(79, 81),
    ],
    [
      "Coffee & Contractions",
      cup(
        peach,
        rect(24, 38, 52, 34, white, 5) +
          path("M28 62Q36 62 40 50T52 50T71 62", none, teal, 3) +
          heart(60, 49, 0.76, rose),
      ) + shine(87, 36),
    ],
    [
      "Birthday Business",
      rect(16, 21, 68, 69, white, 8) +
        rect(15, 18, 70, 21, rose, 6) +
        mirror(rect(28, 10, 7, 16, mint, 3)) +
        at(50, 64, feet(rose, sky), 0.69) +
        star(82, 77, 0.78),
    ],
    [
      "Night Shift Magic",
      at(40, 39, moon, 1.13) +
        star(71, 24, 0.78) +
        shine(16, 19) +
        at(62, 64, bundle(1), 0.72, 27) +
        shine(17, 79),
    ],
    ["Time to Push", clock + at(77, 70, hat(mint), 0.84, -14) + shine(9, 52)],
    [
      "Roll With It",
      path("M15 20H74Q90 20 90 34V66H34Q19 66 19 47Z", sky) +
        oval(20, 35, 13, 16, white) +
        dot(20, 35, 6, lilac, ink) +
        path("M34 32Q39 72 14 80H71Q93 73 90 32Z", white) +
        at(35, 48, trace(0, 0, rose), 0.79) +
        path("M29 70Q40 70 46 61T58 61T77 70", none, teal, 2.2) +
        heart(65, 23, 1.13),
    ],
    [
      "Scrub Life",
      tee(sky) +
        path(
          "M36 24C13 26 22 67 30 62Q41 58 43 39M64 24Q78 23 70 47",
          none,
          ink,
          3.4,
        ) +
        dot(70, 48, 7, mint, ink) +
        dot(70, 48, 3, white) +
        letters(39, 78, "L&D", 12) +
        shine(86, 15),
    ],
    [
      "Labor of Love",
      scope +
        heart(54, 56, 1.7, coral) +
        at(55, 58, sole(white), 0.46, 12) +
        shine(67, 14) +
        shine(13, 74),
    ],
  ];
  const sign = (w, y, c, text, size) =>
    rect(50 - w / 2, y, w, 25, c, 5) + letters(50, y + 18, text, size);
  const pin = (c) =>
    path("M0 36Q-28 10-28-5A28 28 0 1 1 28-5Q28 10 0 36Z", c) +
    dot(0, -5, 20, white, ink);
  const hospital =
    rect(9, 42, 82, 45, sky) +
    rect(29, 18, 42, 69, white) +
    mirror(rect(15, 50, 8, 10, cream) + rect(15, 67, 8, 10, cream)) +
    heart(50, 35, 1.23) +
    rect(38, 65, 24, 22, mint) +
    path("M50 66V86") +
    letters(50, 58, "L&D", 12);
  const bag = (c, art) =>
    path("M32 33V20Q50-2 68 20V33", none, ink, 6) +
    rect(11, 28, 78, 59, c, 11) +
    rect(17, 37, 66, 40, white, 7) +
    art +
    dot(25, 90, 4, ink) +
    dot(74, 90, 4, ink);
  const car =
    path("M10 70V50L21 46 30 25H66L79 46 92 51V70Z", mint) +
    dot(27, 70, 11, navy, ink) +
    dot(75, 70, 11, navy, ink) +
    dot(27, 70, 5, white) +
    dot(75, 70, 5, white) +
    path("M29 46 37 31H62L70 46Z", sky) +
    rect(44, 17, 12, 8, coral) +
    heart(51, 58, 0.91, white);
  const globe =
    dot(50, 50, 38, sky, ink) +
    path(
      "M16 34 31 19 47 17 47 29 34 37 39 49 26 50ZM29 57 48 51 57 61 42 84 37 68ZM74 23 86 42 74 51 81 64 68 76 58 57 62 41 53 30Z",
      green,
      teal,
      1.5,
    );
  const places = [
    ["Home Unit", hospital + shine(12, 20)],
    [
      "New Badge Day",
      path("M25 6 50 40 75 6", none, ink, 12) +
        path("M25 6 50 40 75 6", none, mint, 8) +
        rect(15, 32, 70, 57, white, 7) +
        rect(40, 27, 20, 11, lilac) +
        at(33, 56, baby(1, true), 0.54) +
        letters(62, 59, "L&D", 13) +
        rect(22, 72, 56, 9, rose, 4),
    ],
    [
      "Have Scrubs Will Travel",
      bag(peach, at(26, 30, tee(mint), 0.49)) + shine(15, 18),
    ],
    [
      "Follow the Heartbeat",
      path("M7 72 30 61 62 73 92 62V86L62 96 30 85 7 95Z", mint) +
        at(50, 40, pin(rose)) +
        at(34, 37, trace(0, 0, teal), 0.51) +
        heart(51, 24, 0.61),
    ],
    [
      "Birth Crew on Call",
      car +
        at(16, 28, sole(rose), 0.5, -14) +
        at(83, 25, sole(sky), 0.52, 14) +
        shine(48, 9, 0.64),
    ],
    [
      "Welcome to L&D",
      path("M21 35 50 9 79 35") +
        dot(50, 10, 5, honey, ink) +
        sign(84, 31, mint, "L&D", 19) +
        path("M20 56V70M80 56V70") +
        sign(76, 67, white, "BIRTH UNIT", 11) +
        heart(50, 60, 0.83),
    ],
    [
      "Birth Bag Packed",
      path("M12 50Q50 6 88 50V72H12Z", lilac) +
        at(26, 39, bottle(mint), 0.88, -16) +
        at(56, 34, roll(rose), 0.64, 80) +
        at(76, 33, hat(sky), 0.64, 15) +
        path("M9 44H91L83 89H17Z", lilac) +
        path("M33 47Q50 81 67 47", none, ink, 4) +
        heart(50, 75, 0.83, white),
    ],
    [
      "Delivery Routes",
      path("M15 58Q-9 86 26 85T73 71", none, teal, 3) +
        at(45, 11, stork, 0.56) +
        at(20, 30, pin(sky), 0.63) +
        heart(20, 26, 0.68) +
        at(72, 73, bundle(3), 0.61, 22) +
        shine(36, 61),
    ],
    [
      "World of Births",
      globe +
        at(25, 23, scope, 0.62) +
        heart(47, 49, 1.4) +
        shine(86, 20) +
        shine(21, 81),
    ],
  ];
  return [babies, twins, months, triplets, quads, places].map((collection) =>
    collection.map(([name, scene]) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="-2 -2 104 104"><g stroke-linejoin="round" stroke-linecap="round">${scene}</g></svg>`;
      return {
        name,
        src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
      };
    }),
  );
})();
