(() => {
  function insignia({ copper = false, dark = false, prominent = false } = {}) {
    const ink = dark ? "#272828" : "#ecede9";
    if (!prominent) {
      ctx.save();
      ctx.globalAlpha = 0.8;
      oval(34, 27, 16, 16, null, ink, 0.8);
      path(
        "M21 31 Q22 16 34 17 Q45 17 47 25 Q42 24 39 27 L43 35 L36 32 L38 39 Q31 35 27 26 Q25 30 21 31Z M29 16 Q34 7 40 16 M17 24 Q11 28 20 37 M49 23 Q55 29 48 39 M23 39 Q34 47 45 39",
        ink,
        ink,
        1.1,
      );
      textLabel("Krungthai", 34, 58, { size: 7.1, fill: ink, align: "center" });
      ctx.restore();
    }
    const x = prominent ? 18 : 443;
    const y = prominent ? 22 : 17;
    at(x, y, prominent ? 1.2 : 1, -0.27, () => {
      const light = copper
        ? ["#f4ceaf", "#b77e59", "#7b4d3a"]
        : ["#f2f2ef", "#b7bdbd", "#656970"];
      path("M-5 11 L32 0 47 22 10 44Z", light[2]);
      path("M0 2 L33 0 49 23 13 32Z", light[1]);
      path(
        "M3 -2 L36 -2 47 21 8 24Z",
        linear(2, -2, 43, 21, [
          [0, light[0]],
          [0.44, light[1]],
          [1, light[0]],
        ]),
      );
      textLabel("KTC", 24, 17, {
        size: 14,
        align: "center",
        fill: copper || (!dark && !prominent) ? "#282824" : "#0d1117",
        weight: 740,
      });
    });
  }

  function koi(x, y, size, angle, tone, highlight) {
    at(x, y, size, angle, () => {
      const paint = linear(-20, -47, 21, 72, [
        [0, tone],
        [0.29, highlight],
        [0.49, tone],
        [1, tone],
      ]);
      path(
        "M4 -60 C-16 -51 -24 -22 -16 -2 C-7 20 8 20 15 38 Q14 47 5 64 C17 63 25 48 25 38 Q29 51 37 51 C37 37 27 25 19 15 C4 0 3 -15 11 -33 Q25 -52 4 -60Z",
        paint,
      );
      path(
        "M-13 -13 Q-35 -20 -32 -1 Q-25 13 -11 7 M1 0 Q3 -10 24 -16 Q22 -1 14 7 M17 27 Q35 24 40 38 Q24 40 19 34",
        paint,
      );
      path(
        "M7 -52 Q-12 -35 -11 -17 M-3 -9 Q-1 -2 5 5 M15 14 Q24 28 23 40 M16 42 Q15 53 8 61",
        null,
        highlight,
        1.8,
      );
      for (let i = 0; i < 13; i++) {
        const y = -38 + i * 4;
        const x = -4 + Math.sin(i * 0.36) * 7;
        oval(
          x,
          y,
          2.7 + (i % 3),
          2 + (i % 2),
          i % 3 === 0 ? "#fcefe9" : highlight,
          null,
          1,
          0.3,
        );
      }
      oval(8, -48, 2.2, 2.1, "#271d1c");
    });
  }

  pattern(
    "ktc-jcb-platinum",
    () => {
      field(
        linear(2, 293, 473, 16, [
          [0, "#aa9d94"],
          [0.47, "#bfb7b1"],
          [1, "#d2d0cb"],
        ]),
      );
      field(
        radial(389, 36, 214, [
          [0, "#eff0edaf"],
          [1, "#dad7d700"],
        ]),
      );
      brushed(4016, 0.095, 1500);
      grain(301, 0.14);
      koi(417, 131, 0.78, 2.48, "#bb242e", "#ed5c56");
      koi(453, 159, 0.74, -0.25, "#788688", "#bac4c4");
      insignia({ dark: true });
      textLabel("PLATINUM", 24, 289, { size: 17, track: 4.5, fill: "#fffcf7" });
      rim(
        linear(22, 11, 501, 308, [
          [0, "#fff5f18a"],
          [0.59, "#806962"],
          [1, "#eb384c"],
        ]),
        1.8,
      );
    },
    {
      chip: [16, 44],
      owner: [5, 76],
      network: "jcb",
      netInk: "#e0e2de",
      networkTone: "foil",
      ink: "#303236",
    },
  );

  function goldBird(x, y, scale, angle) {
    at(x, y, scale, angle, () => {
      const copper = linear(-55, -51, 75, 53, [
        [0, "#562215"],
        [0.31, "#b97341"],
        [0.47, "#f1ab61"],
        [0.64, "#693127"],
        [1, "#edaa6f"],
      ]);
      path(
        "M-47 -62 C-48 -34 -31 -12 -13 4 Q-29 6 -61 0 Q-19 38 11 16 Q34 36 69 46 C48 25 44 4 32 -5 Q38 -12 42 -15 L32 -19 Q19 -24 12 -8 C-5 -14 -29 -35 -47 -62Z",
        copper,
        "#582615",
        1,
      );
      for (let i = 0; i < 12; i++) {
        const a = i * 2.9;
        path(
          `M${-46 + a} ${-53 + a} Q${-27 + a * 0.1} ${-18 + a * 0.5} 11 ${8 - a * 0.47}
          M${-53 + a} ${5 + a * 0.37} Q${-5 + a * 0.12} ${28 - a * 0.3} 14 ${12 - a * 0.28}`,
          null,
          i % 2 ? "#f2a75386" : "#612b1c91",
          0.69,
        );
      }
      path(
        "M27 -14 L35 -14 M18 3 Q28 13 33 27 M-4 13 Q9 18 17 13",
        null,
        "#f8bd79ca",
        1.1,
      );
    });
  }
  pattern(
    "ktc-jcb-ultimate",
    () => {
      field(
        linear(26, 296, 468, 47, [
          [0, "#5b3c31"],
          [0.59, "#674034"],
          [1, "#72493a"],
        ]),
      );
      field(
        radial(244, 154, 228, [
          [0, "#210f0b89"],
          [0.69, "#29120712"],
          [1, "#32170c00"],
        ]),
      );
      path(
        "M0 255 C141 198 263 150 340 143 C208 145 168 104 0 90 V0 H500 V316 H0Z",
        "#b9855d08",
      );
      goldBird(379, 112, 0.64, 0.28);
      goldBird(431, 167, 0.79, -0.59);
      brushed(776, 0.065);
      insignia({ copper: true });
      textLabel("ULTIMATE", 25, 289, { size: 18, track: 1.5, fill: "#f3d8c6" });
      rim("#9f674b82", 1.6);
    },
    {
      chip: [16, 44],
      owner: [5, 76],
      network: "jcb",
      netInk: "#d7d7d1",
      networkTone: "foil",
    },
  );

  pattern(
    "ktc-proud-mastercard",
    () => {
      field(
        linear(9, 1, 302, 488, [
          [0, "#050b0c"],
          [0.47, "#03030c"],
          [1, "#01040a"],
        ]),
      );
      oval(
        58,
        142,
        175,
        193,
        linear(5, 8, 189, 276, [
          [0, "#84e8b5"],
          [0.25, "#47bccc"],
          [0.5, "#396dca"],
          [0.83, "#2c2394"],
          [1, "#08061c"],
        ]),
        null,
        1,
        0.3,
      );
      oval(
        247,
        351,
        144,
        198,
        linear(124, 418, 301, 279, [
          [0, "#101235"],
          [0.42, "#362f9c"],
          [0.74, "#4138ae"],
          [1, "#352dac"],
        ]),
        null,
        1,
        -0.35,
      );
      field(
        radial(285, 47, 152, [
          [0, "#0000006e"],
          [1, "#08082000"],
        ]),
      );
      insignia({ prominent: true });
      textLabel("PROUD", 158, 265, {
        size: 21,
        weight: 350,
        track: 8.8,
        align: "center",
        fill: "#dfdef0",
      });
      grain(3020, 0.08);
    },
    {
      portrait: true,
      chip: [58, 16],
      contactless: [90, 16],
      owner: [9, 76],
      network: "mastercard",
    },
  );

  pattern(
    "ktc-proud-unionpay",
    () => {
      field("#050609");
      for (let i = 0; i < 29; i++) {
        const offset = i * 8.3;
        const color = linear(0, 165, 500, 157, [
          [0, "#981a384c"],
          [0.34, "#b342947d"],
          [0.61, "#3565bd78"],
          [1, "#118b7f68"],
        ]);
        path(
          `M${-64 + offset} -8 C${178 - offset} 97 ${180 + offset * 0.56} 269 ${-63 + offset * 1.13} 326
        M${561 - offset} -13 C${336 + offset} 85 ${319 - offset * 0.64} 279 ${556 - offset * 0.92} 323
        M-12 ${53 + offset} C153 ${-37 + offset} 276 ${295 - offset} 511 ${68 + offset}
        M-16 ${303 - offset} C188 ${213 - offset * 0.51} 351 ${-13 + offset * 0.79} 516 ${231 - offset}`,
          null,
          color,
          0.79,
        );
      }
      path("M0 175 H500", null, "#acc7e66d", 0.8);
      insignia({ prominent: true });
      textLabel("PROUD", 251, 162, {
        size: 24,
        track: 12.3,
        align: "center",
        fill: "#e6e2e1",
      });
      grain(3903, 0.08);
    },
    { chip: null, owner: [6, 76], network: "unionpay" },
  );

  pattern(
    "ktc-visa-infinite",
    () => {
      field(
        linear(12, 18, 458, 257, [
          [0, "#161a1b"],
          [0.41, "#1e2120"],
          [0.76, "#151715"],
          [1, "#141817"],
        ]),
      );
      path(
        "M13 0 H128 C116 81 84 146 99 192 Q109 233 129 316 H26 C41 215 66 176 48 124Z",
        linear(2, 155, 140, 151, [
          [0, "#7b838100"],
          [0.37, "#5b676435"],
          [0.69, "#a6b2ad3c"],
          [1, "#505c5900"],
        ]),
      );
      brushed(415, 0.061);
      grain(691, 0.1);
      insignia();
      rim("#616b6b7a", 1.25);
    },
    { chip: [16, 44], owner: [5, 87], network: "visa", tier: "Infinite" },
  );

  pattern(
    "ktc-visa-platinum",
    () => {
      field(
        linear(30, 18, 474, 305, [
          [0, "#5b6064"],
          [0.39, "#454c51"],
          [0.8, "#353d42"],
          [1, "#3d474b"],
        ]),
      );
      brushed(400, 0.04, 1680);
      grain(385, 0.3, 18400);
      insignia();
      rim(
        linear(0, 316, 493, 288, [
          [0, "#b483a2"],
          [0.32, "#4b86a0"],
          [1, "#76b7c2"],
        ]),
        1.5,
      );
    },
    { chip: [16, 44], owner: [5, 87], network: "visa", tier: "Platinum" },
  );

  pattern(
    "ktc-visa-signature",
    () => {
      field(
        linear(36, 296, 474, 16, [
          [0, "#412b27"],
          [0.45, "#634438"],
          [0.72, "#6c493c"],
          [1, "#52362f"],
        ]),
      );
      field(
        radial(252, 286, 282, [
          [0, "#ac704c56"],
          [1, "#7a503000"],
        ]),
      );
      brushed(762, 0.073, 1560);
      grain(923, 0.19, 13600);
      insignia({ copper: true });
      rim("#984f365a", 1);
    },
    { chip: [16, 44], owner: [5, 87], network: "visa", tier: "Signature" },
  );

  function xMark() {
    const gold = linear(425, 118, 472, 162, [
      [0, "#7b3d25"],
      [0.43, "#bd8057"],
      [0.66, "#e3af86"],
      [1, "#915435"],
    ]);
    for (let i = 0; i < 6; i++) {
      path(
        `M${431 + i * 2.3} 116 L${469 - i * 2.0} 167 M${471 - i * 2.4} 116 L${433 + i * 2.1} 167`,
        null,
        gold,
        1.25,
      );
    }
  }
  function xBase(seed) {
    field(
      linear(108, 0, 326, 311, [
        [0, "#211b17"],
        [0.28, "#4d4032"],
        [0.58, "#2a241f"],
        [1, "#1a1512"],
      ]),
    );
    field(
      radial(175, 59, 258, [
        [0, "#c1a88922"],
        [1, "#ae8c5700"],
      ]),
    );
    grain(seed, 0.45, 26600);
    insignia({ copper: true });
    rim("#99603e67", 1.65);
  }
  pattern(
    "ktc-x-visa-signature",
    () => {
      xBase(9217);
      xMark();
    },
    { chip: [16, 44], owner: [5, 88], network: "visa", tier: "Signature" },
  );
  pattern(
    "ktc-x-world-rewards",
    () => {
      xBase(581);
      rect(0, 144, 500, 172, "#1d1b1a");
      for (let i = 0; i < 111; i++) {
        const x = (i - 12) * 13.5;
        const start = 145 - (i % 2 ? 1 : 0);
        path(
          `M${x} ${start} Q${30 + x * 0.72} ${183 + i * 0.55} ${133 + i * 3.1} 322`,
          null,
          linear(5, start, 290, 319, [
            [0, "#c2b3a6bb"],
            [0.3, "#665c5082"],
            [0.7, "#ad907070"],
            [1, "#4d473f40"],
          ]),
          i % 5 === 0 ? 3 : 1.1,
        );
      }
      xMark();
      textLabel("world", 23, 291, { size: 20, fill: "#ded3c7", weight: 700 });
      textLabel("REWARDS", 76, 291, { size: 12, track: 3.2, fill: "#b9aba0" });
    },
    { chip: [16, 44], owner: [5, 76], network: "mastercard" },
  );

  function dragon(x, y) {
    at(x, y, 1, -0.12, () => {
      path(
        "M168 13 C176 27 169 44 149 54 C165 56 154 68 139 72 C155 89 176 107 164 133 C150 160 96 166 73 153 C64 149 69 139 85 134 Q54 124 36 149 L15 162 C9 155 13 146 28 137 L12 125 Q28 113 44 126 C44 108 51 94 63 87 C60 105 71 114 89 119 C104 126 117 140 133 127 C146 117 136 100 119 90 C100 80 87 66 102 49 L84 46 Q87 34 105 38 Q97 20 114 14 Q119 13 131 29 Q151 29 168 13Z",
        "#0c1013",
        "#83899049",
        1.9,
      );
      path(
        "M134 39 Q157 31 161 25 M119 43 Q127 40 133 43 M89 45 Q113 51 111 58 Q99 62 79 58 M116 66 C120 89 184 97 157 136 M66 144 Q120 135 131 148 M109 29 Q99 19 101 6 M139 77 Q166 78 185 58 M119 94 Q90 89 78 77 M126 119 Q87 111 72 103 M48 146 Q44 157 24 174 M38 134 Q27 126 3 134 M47 116 Q42 112 25 110",
        null,
        "#72797c88",
        1.6,
      );
      for (let i = 0; i < 12; i++)
        path(`M${101 + i * 4} ${82 + i * 4} q6 3 13 1`, null, "#59616380", 0.9);
    });
  }
  pattern(
    "ktc-unionpay-diamond",
    () => {
      field(
        linear(0, 3, 484, 300, [
          [0, "#15191d"],
          [0.61, "#252b31"],
          [1, "#0e1318"],
        ]),
      );
      const random = seeded(780);
      for (let i = 0; i < 172; i++) {
        const x = random() * 520;
        const y = random() * 316;
        const r = 8 + random() * 32;
        path(
          `M${x} ${y} q${r * 0.38} ${-r} ${r} ${-r * 0.25} q${r * 0.64} -4 ${r * 0.96} 15
        l${-r * 0.54} ${r * 0.64} q${-r * 1.3} 4 ${-r * 1.42} ${-15 + r * -0.39}Z`,
          i % 3 === 0 ? "#ced6e209" : "#02060410",
          "#95999514",
          1,
        );
      }
      grain(402, 0.3, 17500);
      dragon(292, 61);
      insignia();
      textLabel("Asia", 429, 47, {
        size: 32,
        align: "right",
        family: "Georgia",
        italic: true,
        fill: "#e3e6e5",
      });
      textLabel("PRESTIGE", 429, 59, { size: 8, align: "right", track: 2.9 });
      textLabel("DIAMOND", 25, 296, { size: 17, track: 2.2, fill: "#c6af95" });
    },
    {
      chip: [16, 44],
      owner: [5, 78],
      network: "unionpay",
      netInk: "#d7dbdf",
      networkTone: "foil",
    },
  );

  pattern(
    "ktc-royal-orchid-plus",
    () => {
      field("#010102");
      path(
        "M-22 55 C67 80 126 114 246 169 L250 173 C130 138 64 94 -21 66Z",
        linear(9, 71, 247, 173, [
          [0, "#b4763c"],
          [0.56, "#eeaa58"],
          [1, "#eed8a0"],
        ]),
      );
      path(
        "M-18 205 C25 219 49 240 72 263 C38 251 11 231 -20 218Z M152 296 Q184 305 206 317 L159 307Z",
        "#d39354",
      );
      const arc = [
        [177, 137],
        [210, 149],
        [241, 162],
        [270, 168],
        [296, 169],
        [326, 166],
        [348, 158],
        [359, 143],
        [353, 122],
        [337, 102],
        [319, 83],
        [295, 66],
        [274, 56],
        [246, 39],
        [213, 27],
        [184, 15],
      ];
      arc.forEach(([x, y], i) => {
        oval(x, y, 5.5 - i * 0.21, 5.5 - i * 0.21, "#dce1e9", "#757982", 1);
        if (i < 4 || i > 14) spark(x, y, i < 4 ? 10 : 5, "#e9ebf187");
      });
      insignia();
      at(357, 43, 0.72, 0, () => {
        path(
          "M0 12 Q24 -19 46 12 Q24 42 0 12Z M9 12 Q24 -4 36 12 Q22 27 9 12Z M21 4 L26 12 21 20 16 12Z",
          null,
          "#ddd6cc",
          2.15,
        );
      });
      ["ROYAL", "ORCHID", "PLUS"].forEach((line, i) =>
        textLabel(line, 397, 37 + i * 11, {
          size: 10,
          fill: "#eee7dc",
          track: 0.4,
          weight: 670,
        }),
      );
      textLabel("world", 32, 296, { size: 17, weight: 740 });
    },
    {
      chip: [16, 45],
      owner: [5, 77],
      network: "mastercard",
      netInk: "#d6dbdf",
      networkTone: "foil",
    },
  );
})();
