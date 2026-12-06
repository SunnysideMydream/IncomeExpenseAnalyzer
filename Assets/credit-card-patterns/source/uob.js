(() => {
  function brand(x = 22, y = 60, size = 45, fill = "#f8faff") {
    const h = size * 0.81;
    const step = h * 0.18;
    const left = x + step * 0.18;
    for (let i = 0; i < 4; i++)
      rect(left + i * step, y - h, step * 0.44, h + 2, fill);
    rect(x - 2, y - h * 0.57, step * 4, step * 0.45, fill);
    textLabel("UOB", x + step * 4 + 5, y, {
      size,
      fill,
      weight: 690,
      track: -1.9,
    });
  }
  function foil(x0, y0, x1, y1) {
    return linear(x0, y0, x1, y1, [
      [0, "#f4dfc7"],
      [0.21, "#e4eefa"],
      [0.43, "#dcceda"],
      [0.68, "#eafaf4"],
      [1, "#e9dfb9"],
    ]);
  }

  pattern(
    "uob-cash-plus",
    () => {
      field(
        linear(31, 12, 454, 299, [
          [0, "#d2d5d5"],
          [0.36, "#a3a9ae"],
          [0.66, "#959da0"],
          [1, "#acb5b6"],
        ]),
      );
      rect(
        353,
        1,
        146,
        159,
        linear(351, 1, 482, 165, [
          [0, "#dfe4e9"],
          [1, "#a3adb3"],
        ]),
      );
      field(
        linear(0, 3, 0, 316, [
          [0, "#f5efe638"],
          [0.56, "#e8e8e300"],
          [1, "#6f777c61"],
        ]),
      );
      brushed(2207, 0.13);
      path("M353 95 V220 M289 159 H505", null, "#e8f4e4bb", 1.5);
      textLabel("CASH", 335, 143, {
        size: 28,
        align: "right",
        track: 8.2,
        fill: "#fafbf5",
        weight: 450,
      });
      textLabel("PLUS", 372, 143, {
        size: 28,
        track: 8.2,
        fill: "#fafbf5",
        weight: 450,
      });
      brand(23, 65, 50, foil(15, 46, 183, 46));
      rim(foil(0, 0, 499, 316), 4.5, 3.5);
    },
    { chip: null, owner: [6, 86], network: "none", ink: "#233136" },
  );

  const botanicalTiles = [
    "M1 22 Q9 15 17 22 Q20 33 9 41 Q-5 35 1 22Z M6 26 Q12 27 9 36 M12 25 l4 4 M-1 16 Q3 7 11 9 Q21 10 23 15",
    "M0 29 C0 17 15 15 16 7 C24 14 21 22 16 24 Q16 35 8 35Z M5 25 Q14 20 16 14 M4 35 Q0 39 -6 39",
    "M3 24 Q2 15 9 12 L14 15 Q23 8 27 18 Q23 23 17 25 Q18 33 13 37 Q5 33 3 24Z M8 23 Q14 23 15 30 M14 20 Q18 19 20 15",
    "M-2 23 Q6 13 14 21 Q17 11 23 13 Q31 14 30 24 Q22 24 21 32 Q13 40 7 35 Q5 30 -2 23Z M8 25 q6 -1 7 6 M22 20 l4 -4",
  ];
  function batik(seed, stroke) {
    const random = seeded(seed);
    for (let y = -22; y < 322; y += 28) {
      for (let x = -20; x < 515; x += 30) {
        const dx = 7 + (random() - 0.5) * 19;
        const dy = (random() - 0.5) * 19;
        at(
          x + dx,
          y + dy,
          0.62 + random() * 0.28,
          random() * Math.PI * 2,
          () => {
            const motif =
              botanicalTiles[Math.floor(random() * botanicalTiles.length)];
            path(motif, null, stroke, 1.55);
            if (random() > 0.35)
              flower(-8, 3, 5 + Math.round(random() * 3), 6, stroke, 1);
            path("M-8 12 q-8 -12 -17 -6 M25 -1 q10 6 11 13", null, stroke, 0.9);
          },
        );
      }
    }
  }
  function krisFlyer(elite) {
    const background = elite
      ? [
          [0, "#161519"],
          [0.31, "#272527"],
          [0.63, "#2c2a2b"],
          [1, "#100f12"],
        ]
      : [
          [0, "#331e18"],
          [0.29, "#69473b"],
          [0.56, "#896253"],
          [1, "#3d261d"],
        ];
    field(linear(7, 0, 476, 313, background));
    batik(elite ? 827 : 466, elite ? "#c7c5c1b9" : "#f1daccbd");
    const cut =
      "M-1 214 C132 170 344 128 501 77 V266 C350 252 212 187 149 185 C68 177 45 196 -1 214Z";
    path(
      cut,
      elite
        ? linear(96, 212, 362, 109, [
            [0, "#79746d"],
            [0.42, "#595752"],
            [0.67, "#353434"],
            [1, "#262628"],
          ])
        : linear(80, 204, 392, 117, [
            [0, "#a57260"],
            [0.39, "#886156"],
            [0.72, "#714b40"],
            [1, "#492d27"],
          ]),
    );
    clipped(cut, () => {
      for (let i = 0; i < 27; i++) {
        path(
          `M-20 ${194 + i * 3.7} C189 ${145 + i * 2.5} 264 ${140 + i * 2.8} 516 ${87 + i * 7.5}`,
          null,
          elite ? "#d1d0c94a" : "#f8d5bc56",
          0.85,
        );
      }
    });
    path(
      "M0 214 C136 171 342 128 501 78",
      null,
      elite ? "#f1f0ea" : "#e5b894",
      3.3,
    );
    brushed(elite ? 773 : 514, 0.14);
    const border = elite ? "#d5d6d3" : "#bb825f";
    rim(border, 8, 4.5);
    rim(elite ? "#a29e9a8a" : "#f6caa680", 1.2, 10);
    brand(25, 65, 43);
    textLabel("KRISFLYER", 480, 57, {
      size: 26,
      fill: "#f3e9df",
      family: "Georgia",
      align: "right",
      track: -0.3,
    });
    path("M347 63 Q397 59 478 63", null, "#eae8df", 0.8);
    textLabel(elite ? "world elite" : "world", 475, 209, {
      size: 14,
      align: "right",
      fill: "#fffdfa",
      weight: 630,
    });
  }
  pattern("uob-krisflyer-world", () => krisFlyer(false), {
    chip: [18, 42],
    metal: "gold",
    owner: [8, 85],
    network: "mastercard",
  });
  pattern("uob-krisflyer-world-elite", () => krisFlyer(true), {
    chip: [18, 42],
    metal: "gold",
    owner: [8, 85],
    network: "mastercard",
    networkTone: "foil",
    netInk: "#d3d8db",
  });

  pattern(
    "uob-lazada",
    () => {
      field(
        linear(0, 0, 315, 475, [
          [0, "#483178"],
          [0.45, "#362453"],
          [1, "#533378"],
        ]),
      );
      for (let row = 0; row < 22; row++) {
        for (let col = 0; col < 13; col++) {
          const x = col * 33 - 18 + (row % 2) * 16.5;
          const y = row * 24 - 8;
          path(
            `M${x} ${y + 2} l16.5 -9.5 16.5 9.5 v13 l-16.5 10 -16.5 -10Z`,
            (row + col) % 3 ? "#49316c" : "#543e83",
            "#745593",
            0.8,
          );
          path(
            `M${x + 1} ${y + 4} l15.5 9 15.5 -9 v8 l-15.5 9 -15.5 -9Z`,
            "#261d4f91",
          );
          path(
            `M${x + 1} ${y + 2} l15.5 -8.4 15.5 8.4 -15.5 8.5Z`,
            "#6f4a9a38",
          );
        }
      }
      rect(
        0,
        0,
        316,
        500,
        radial(19, 203, 307, [
          [0, "#af1f8142"],
          [1, "#34154c00"],
        ]),
      );
      const edge = linear(0, 18, 316, 96, [
        [0, "#ffb000"],
        [0.31, "#ff7f2b"],
        [0.68, "#eb426e"],
        [1, "#a52f7f"],
      ]);
      rim(edge, 9, 4.5);
      rim("#e7c6ff49", 1.15, 10);
      brand(146, 84, 45);
      path(
        "M137 285 L155 275 Q160 273 164 278 L173 284 183 277 Q188 274 192 277 L202 285 V300 L171 320 L141 302Z",
        linear(139, 283, 193, 311, [
          [0, "#ffb136"],
          [0.43, "#fb8134"],
          [1, "#e6467c"],
        ]),
      );
      path("M171 295 L202 285 V300 L171 320Z", "#ff456a");
      path("M137 285 L171 295 V320 L141 302Z", "#f76c2e");
      textLabel("Lazada", 208, 306, {
        size: 26,
        weight: 690,
        fill: "#fff7ff",
        track: -0.4,
      });
      grain(6061, 0.095);
      textLabel("platinum", 287, 399, {
        size: 13,
        align: "right",
        fill: "#e5dff0",
      });
    },
    { portrait: true, chip: [42, 83], owner: [9, 71], network: "mastercard" },
  );

  pattern(
    "uob-makro",
    () => {
      field("#030406");
      for (let i = 0; i < 72; i++) {
        const d = i * 3.38;
        path(
          `M-24 ${85 + d} C179 ${38 + d * 0.72} 255 ${142 + d * 0.25} 335 160 C398 ${150 - d * 0.18} 438 ${28 + d * 0.78} 522 ${9 + d}`,
          null,
          linear(8, 210, 500, 158, [
            [0, "#858b8c65"],
            [0.33, "#4c505077"],
            [0.66, "#e0e8e7ac"],
            [0.83, "#c7cccb8c"],
            [1, "#797b7bb5"],
          ]),
          i % 4 === 0 ? 1.3 : 0.62,
        );
        path(
          `M-15 ${301 + d * 0.33} Q203 ${153 + d * 0.61} 336 159 Q437 ${191 - d * 0.25} 508 ${298 - d * 0.62}`,
          null,
          "#b9c1c25f",
          0.66,
        );
      }
      path(
        "M228 316 Q281 208 337 160 Q399 131 482 58 C377 183 424 239 516 316Z",
        linear(315, 152, 355, 264, [
          [0, "#f2f6f5bd"],
          [0.27, "#929c9e38"],
          [1, "#20232600"],
        ]),
      );
      textLabel("makro", 25, 64, {
        size: 53,
        weight: 780,
        fill: "#e62a26",
        track: -2.3,
      });
      brand(339, 70, 45);
      grain(513, 0.13);
    },
    { chip: [16, 41], owner: [6, 88], network: "visa", tier: "Platinum" },
  );

  pattern(
    "uob-one",
    () => {
      field(
        linear(25, 68, 289, 461, [
          [0, "#ededed"],
          [0.39, "#c4c7c9"],
          [0.78, "#eff0ee"],
          [1, "#aeb1b3"],
        ]),
      );
      for (let row = 0; row < 17; row++) {
        for (let col = 0; col < 13; col++) {
          const x = col * 31 + (row % 2) * 15 - 22;
          const y = row * 32 - 23;
          path(
            `M${x} ${y + 30} q13 -25 28 -27 v28 q-14 1 -28 16Z`,
            linear(x, y + 11, x + 27, y + 32, [
              [0, "#f5f5f163"],
              [0.47, "#e5e7e769"],
              [1, "#939aab64"],
            ]),
          );
          path(`M${x + 3} ${y + 28} q12 -22 25 -23`, null, "#f7f7f577", 1);
        }
      }
      field(
        radial(257, 252, 201, [
          [0, "#bdbcc059"],
          [1, "#66707e00"],
        ]),
      );
      field(
        radial(58, 49, 118, [
          [0, "#76889450"],
          [1, "#65778000"],
        ]),
      );
      brand(20, 63, 44, foil(27, 54, 178, 57));
      textLabel("ONE", 284, 303, {
        size: 78,
        align: "right",
        weight: 770,
        track: -3,
        fill: linear(141, 277, 288, 277, [
          [0, "#bfeffc"],
          [0.32, "#f0f2ed"],
          [0.62, "#f6edc5"],
          [1, "#f6cfd9"],
        ]),
      });
      textLabel("world", 293, 392, {
        size: 16,
        align: "right",
        fill: "#3d4048",
        weight: 660,
      });
      brushed(129, 0.18);
    },
    {
      portrait: true,
      chip: [42, 82],
      owner: [8, 69],
      network: "mastercard",
      ink: "#303745",
    },
  );

  function paisley(x, y, scale, angle, color) {
    at(x, y, scale, angle, () => {
      for (let i = 0; i < 8; i++) {
        const n = i * 3.3;
        path(
          `M${-43 + n * 0.8} ${24 - n * 0.5} C${-57 + n} ${-15 + n} ${-24 + n * 0.7} ${-44 + n * 0.5} ${17 - n * 0.3} ${-30 + n * 0.37}
          C${39 - n * 0.3} ${-23 + n * 0.5} ${45 - n * 0.6} ${7 + n * 0.36} ${66 - n * 0.39} ${24 - n * 0.2}
          Q${37 - n * 0.43} ${43 - n * 0.6} ${19 - n * 0.15} ${26 - n * 0.4} C${8 - n * 0.2} ${60 - n * 0.75} ${-24 + n * 0.4} ${57 - n * 0.7} ${-43 + n * 0.8} ${24 - n * 0.5}Z`,
          null,
          color,
          i === 0 ? 1.3 : 0.7,
        );
      }
      flower(-14, 4, 7, 17, color, 1);
      flower(13, 13, 5, 8, color, 0.8);
      path(
        "M-28 24 Q-11 16 0 31 Q-6 39 -16 39 M1 -21 Q15 2 39 17",
        null,
        color,
        0.9,
      );
    });
  }
  pattern(
    "uob-premier",
    () => {
      field(
        linear(0, 293, 482, 11, [
          [0, "#8b9197"],
          [0.45, "#a3aab3"],
          [1, "#858b90"],
        ]),
      );
      const embossed = "#e2e6ec77";
      const relief = "#525b6588";
      const shapes = [
        [29, 44, 0.76, 0.41],
        [91, 109, 1.25, 0.26],
        [302, 45, 1.1, 3.08],
        [427, 99, 1.3, 1.83],
        [340, 255, 1.3, -2.37],
        [215, 252, 1.65, 2.52],
        [100, 265, 1.05, 0.13],
        [463, 266, 0.82, 2.58],
        [66, 210, 1, -0.89],
      ];
      shapes.forEach(([x, y, s, a]) => {
        paisley(x + 1, y + 1, s, a, relief);
        paisley(x, y, s, a, embossed);
      });
      for (let x = 20; x <= 480; x += 17) {
        path(
          `M${x} 11 l8 9 -8 9 -8 -9Z M${x} 288 l8 8 -8 8 -8 -8Z`,
          null,
          "#e4e6f276",
          0.8,
        );
      }
      path(
        "M90 53 H477 V210 H118 M121 208 Q113 267 137 305 M104 211 Q96 265 120 305",
        null,
        embossed,
        2.05,
      );
      field(
        radial(256, 135, 115, [
          [0, "#9ca4aeab"],
          [0.57, "#b9c0c84f"],
          [1, "#a9b0b000"],
        ]),
      );
      brand(26, 67, 47, foil(16, 62, 175, 52));
      textLabel("P", 177, 151, {
        family: "Georgia",
        italic: true,
        size: 54,
        fill: "#f4dfe9",
      });
      textLabel("REMIER", 213, 143, {
        size: 18,
        fill: foil(212, 145, 356, 109),
        track: 5.7,
        weight: 650,
      });
      brushed(1971, 0.22);
      rim("#dce5ee98", 1.55);
    },
    { chip: [18, 43], owner: [6, 86], network: "mastercard", ink: "#273040" },
  );

  pattern(
    "uob-privi-miles",
    () => {
      field(
        linear(21, 37, 473, 314, [
          [0, "#202121"],
          [0.58, "#353332"],
          [1, "#191919"],
        ]),
      );
      brushed(455, 0.15, 2500);
      field(
        radial(314, 59, 220, [
          [0, "#615c594f"],
          [1, "#38363100"],
        ]),
      );
      path("M166 135 H227 M391 135 H500", null, "#d9d7d589", 1.55);
      path(
        "M170 135 l18 -3 3 -10 2 0 -1 10 18 2 -18 3 1 11 -2 0 -3 -10Z",
        "#eeede8",
      );
      textLabel("PRIVI MILES", 243, 141, {
        size: 15,
        track: 5.25,
        weight: 500,
        fill: "#d9d8d7",
      });
      brand(27, 69, 44, foil(23, 59, 187, 59));
      rim("#8c8a846e", 1.4);
    },
    { chip: [17, 42], owner: [7, 86], network: "visa", tier: "Infinite" },
  );

  pattern(
    "uob-simple",
    () => {
      field(
        linear(12, 103, 316, 313, [
          [0, "#054f87"],
          [0.51, "#03396b"],
          [1, "#064477"],
        ]),
      );
      path(
        "M-23 173 C16 63 64 1 134 -19 C192 -20 270 7 320 -1 V206 C255 169 190 206 151 225 C93 252 30 296 -5 242Z",
        linear(-5, 154, 284, 163, [
          [0, "#02a9e0"],
          [0.27, "#0778b0"],
          [0.66, "#05477f"],
          [1, "#052e62"],
        ]),
      );
      path(
        "M-8 295 C74 296 138 238 208 240 C282 241 327 275 320 324 C319 388 291 424 264 507 H128 C156 459 185 393 141 355 C99 318 26 328 -8 362Z",
        linear(59, 313, 317, 337, [
          [0, "#043e75"],
          [0.66, "#0a6da5"],
          [1, "#10b7e8"],
        ]),
      );
      brand(27, 68, 44);
      textLabel("SIMPLE", 286, 191, {
        size: 20,
        align: "right",
        fill: "#dcebfa",
        track: 10.3,
      });
      textLabel("platinum", 290, 391, {
        size: 14,
        align: "right",
        fill: "#edf5fb",
      });
      grain(254, 0.069);
    },
    { portrait: true, chip: [41, 82], owner: [8, 67], network: "mastercard" },
  );

  pattern(
    "uob-world",
    () => {
      field(
        linear(69, 12, 434, 306, [
          [0, "#141044"],
          [0.39, "#262952"],
          [0.66, "#1265a0"],
          [1, "#0d79a4"],
        ]),
      );
      const center = "166 133";
      const facets = [
        ["0 0 122 0", "#170b418c"],
        ["128 0 217 0", "#0d0a387d"],
        ["222 0 335 0", "#1f2357b3"],
        ["335 0 500 0", "#6a548478"],
        ["500 0 500 108", "#62517c60"],
        ["500 108 500 166", "#42648d49"],
        ["500 166 500 251", "#0281b468"],
        ["500 251 465 316", "#14a3d77e"],
        ["469 316 388 316", "#0196cd91"],
        ["391 316 216 316", "#006590a6"],
        ["224 316 120 316", "#00496d84"],
        ["120 316 29 316", "#094d77ba"],
        ["29 316 0 238", "#0952797b"],
        ["0 238 0 105", "#0639649b"],
        ["0 105 0 0", "#0b124b5c"],
      ];
      facets.forEach(([corners, color]) =>
        path(`M${center} L${corners}Z`, color),
      );
      field(
        radial(502, -5, 302, [
          [0, "#986aae54"],
          [1, "#38355d00"],
        ]),
      );
      brand(27, 69, 45);
      textLabel("WORLD", 162, 146, {
        size: 21,
        fill: "#eef0f8",
        track: 4.2,
        weight: 590,
      });
      textLabel("world", 477, 213, {
        size: 15,
        align: "right",
        fill: "#f1f8f8",
        weight: 670,
      });
    },
    { chip: [16, 40], owner: [7, 87], network: "mastercard" },
  );

  pattern(
    "uob-zenith",
    () => {
      field(
        linear(32, 18, 423, 314, [
          [0, "#101b22"],
          [0.4, "#121f25"],
          [0.66, "#0c151b"],
          [1, "#121e23"],
        ]),
      );
      for (let i = -5; i < 62; i++) {
        const points = [];
        for (let x = -10; x <= 510; x += 6)
          points.push([
            x,
            i * 6.05 +
              Math.sin(x * 0.032 + i * 0.24) * (12 + 4 * Math.sin(i * 0.2)) +
              Math.sin(x * 0.017 - i * 0.18) * 6.8,
          ]);
        const tint = linear(20, 179, 491, 70, [
          [0, "#546a6b90"],
          [0.32, "#6d807e85"],
          [0.62, "#5372798a"],
          [1, "#9baaa378"],
        ]);
        strokePoints(points, tint, i % 5 === 0 ? 1.8 : 1.15);
      }
      field(
        radial(422, 62, 134, [
          [0, "#030e14b5"],
          [1, "#08171a00"],
        ]),
      );
      field(
        radial(92, 55, 100, [
          [0, "#030c11c2"],
          [1, "#09131a00"],
        ]),
      );
      textLabel("ZENITH", 30, 63, {
        size: 25,
        fill: "#f4f7f5",
        weight: 650,
        track: 1.1,
      });
      brand(327, 81, 50);
      rim(
        linear(17, 3, 482, 302, [
          [0, "#dfe5e7"],
          [0.25, "#7d878c"],
          [0.5, "#ecefeb"],
          [0.8, "#858e92"],
          [1, "#d9dde1"],
        ]),
        7,
        5,
      );
      rim("#f8f8ef88", 1, 10.5);
      grain(58, 0.09);
    },
    { chip: [16, 40], owner: [6, 86], network: "none" },
  );
})();
