(() => {
  const silver = [
    [0, "#f5f7f6"],
    [0.38, "#d9dddc"],
    [0.56, "#8a9a9c"],
    [0.72, "#f2f5f3"],
    [1, "#aeb8b8"],
  ];

  function kMark(
    x = 479,
    y = 36,
    { color = "#fbffff", mono = false, size = 27, thai = false } = {},
  ) {
    const r = size * 0.36;
    oval(
      x - r,
      y - size * 0.37,
      r + 1,
      r + 1,
      mono ? null : "#fff",
      mono ? color : "#c91f31",
      2,
    );
    path(
      `M${x - r} ${y - 3} q${-r * 1.05} ${-r * 0.8} ${-r * 0.63} ${-r * 1.39}
      q${r * 0.72} ${r * 0.32} ${r * 0.63} ${r * 0.88} q${r * 0.12} ${-r * 0.67} ${r * 0.68} ${-r * 0.83}
      q${r * 0.4} ${r * 0.65} ${-r * 0.68} ${r * 1.34}Z`,
      mono ? color : "#00904d",
    );
    if (thai) {
      textLabel("ธนาคารกสิกรไทย", x - r * 2 - 8, y - 6, {
        size: size * 0.78,
        fill: color,
        weight: 680,
        align: "right",
      });
      textLabel("KASIKORNBANK", x - r * 2 - 8, y + 8, {
        size: size * 0.38,
        fill: color,
        align: "right",
        weight: 700,
        track: 1.1,
      });
    } else
      textLabel("KBank", x - r * 2 - 6, y, {
        size,
        fill: color,
        weight: 740,
        align: "right",
        track: -0.65,
      });
  }

  pattern(
    "kbank-amway",
    () => {
      field(
        linear(28, 0, 457, 314, [
          [0, "#284a78"],
          [0.28, "#566785"],
          [0.59, "#8e9f9e"],
          [0.82, "#aa9a8f"],
          [1, "#b1b6b2"],
        ]),
      );
      field(
        radial(236, 274, 272, [
          [0, "#caf9ff9e"],
          [0.36, "#9cc8d381"],
          [1, "#b8d2ef00"],
        ]),
      );
      textLabel("amway", -15, 161, {
        size: 157,
        weight: 850,
        track: -8.4,
        fill: linear(0, 30, 500, 169, [
          [0, "#03233878"],
          [0.42, "#3428475b"],
          [1, "#3a241b66"],
        ]),
      });
      path(
        "M0 223 C134 185 333 164 505 171 L505 183 C325 198 157 202 0 235Z",
        "#19282b39",
      );
      path("M0 163 C157 128 263 113 505 104", null, "#cddcf514", 19);
      textLabel("Amway", 35, 40, { size: 26, weight: 750, italic: true });
      path("M32 48 Q82 37 121 45", null, "#f6f6f5", 1.6);
      kMark();
      grain(201, 0.12);
    },
    {
      chip: [14, 51],
      contactless: [91, 51],
      owner: [7, 82],
      network: "visa",
      tier: "Platinum",
    },
  );

  function lineMascots() {
    const ink = "#82d7cb";
    at(83, 104, 1, -0.06, () => {
      path(
        "M9 71 C-2 52 0 26 18 12 C42 -7 77 -5 97 15 C116 33 111 69 95 84 Q83 102 62 102 Q24 104 9 71Z M13 56 C16 26 35 16 64 22 Q99 27 96 61 L90 75 Q68 95 32 83 Q11 76 13 56Z M34 22 L37 3 M71 22 L68 2 M13 48 L27 36 L25 66 M33 31 Q46 36 53 32 Q61 30 72 26 L80 40 M84 38 L88 53 M16 81 L20 99 15 112 Q23 122 37 117 L52 103 M92 85 L108 100 Q118 99 123 108 L111 120 Q94 122 85 110 M53 100 L44 124 40 142 Q50 156 67 142 L69 126 M75 100 L77 120 90 139 Q101 145 113 132 L103 120 94 106 M48 120 Q74 127 93 115",
        null,
        ink,
        2.5,
      );
      oval(49, 54, 6, 10, ink);
      oval(72, 54, 6, 10, ink);
      path("M51 69 Q64 65 75 69 Q62 91 51 69Z", null, ink, 2);
      path(
        "M8 79 Q-3 71 -7 81 L-6 89 -13 90 Q-10 104 12 101 M95 83 Q111 76 112 88 L121 86 Q125 100 108 108",
        null,
        ink,
        2.3,
      );
    });
    at(199, 117, 0.91, 0.03, () => {
      path(
        "M11 39 Q-3 10 15 5 Q29 0 38 19 Q64 5 92 19 Q103 -1 119 10 Q132 20 117 39 C145 89 114 116 68 116 C18 116 -12 86 11 39Z M31 107 Q15 123 10 139 Q22 156 43 148 L53 133 M91 110 Q114 129 122 143 Q108 159 90 153 L75 134 M44 116 L44 134 Q65 142 91 130 L90 116 M29 103 Q21 117 9 118",
        null,
        ink,
        2.5,
      );
      oval(52, 59, 5, 6, ink);
      oval(81, 59, 5, 6, ink);
      oval(66, 79, 12, 14, null, ink, 2);
      path("M61 72 Q66 83 72 72 M65 80 L65 88", null, ink, 1.8);
    });
  }

  pattern(
    "kbank-line-points",
    () => {
      field(
        linear(124, 0, 290, 326, [
          [0, "#5b5c5c"],
          [0.49, "#292d30"],
          [1, "#0f1417"],
        ]),
      );
      field(
        radial(10, -33, 339, [
          [0, "#d4d6d04f"],
          [1, "#9babab00"],
        ]),
      );
      lineMascots();
      [
        [84, 72, 5],
        [151, 83, 7],
        [273, 111, 8],
        [314, 60, 6],
        [354, 129, 5],
        [298, 181, 5],
        [340, 216, 4],
        [266, 247, 4],
      ].forEach(([x, y, r]) => spark(x, y, r, "#80d7cb"));
      oval(223, 62, 15, 15, "#6fc9c1");
      textLabel("P", 223, 70, {
        size: 22,
        weight: 780,
        fill: "#164c46",
        align: "center",
      });
      kMark();
      textLabel("LINE POINTS", 480, 75, {
        size: 16,
        weight: 700,
        align: "right",
      });
      grain(199, 0.08);
    },
    { chip: [84, 57], owner: [8, 89], network: "visa", tier: "Platinum" },
  );

  pattern(
    "kbank-the-premier",
    () => {
      field(
        linear(0, 10, 480, 310, [
          [0, "#7a9797"],
          [0.27, "#7d9696"],
          [0.55, "#aab5b3"],
          [1, "#b5c3c2"],
        ]),
      );
      rect(
        26,
        0,
        111,
        316,
        linear(50, 0, 129, 295, [
          [0, "#346361"],
          [0.44, "#477878"],
          [1, "#244d4b"],
        ]),
      );
      rect(
        0,
        0,
        25,
        316,
        linear(0, 0, 25, 0, [
          [0, "#c9d4ce"],
          [0.66, "#edf0e9"],
          [1, "#a6c6c4"],
        ]),
      );
      rect(24, 0, 2, 316, "#edf4e9a6");
      rect(137, 0, 1.5, 316, "#b6c9c5");
      rosette(77, 65, 54, 13, 18, "#d0e2d633", { lineWidth: 0.55 });
      rosette(335, 234, 159, 12, 12, "#e9ece47a", { lineWidth: 1, teeth: 2 });
      rosette(335, 234, 106, 10, 10, "#f2f6ec65", { lineWidth: 0.8 });
      brushed(11, 0.25);
      rim("#e9ede7", 3, 8);
      kMark(483, 49, { thai: true, size: 43 });
      textLabel("THE PREMIER", 154, 146, {
        family: "Georgia",
        size: 27,
        fill: "#edf5ee",
        track: 3.8,
      });
    },
    {
      chip: [17, 41],
      owner: [8, 85],
      network: "visa",
      tier: "Signature",
      netInk: "#22456e",
    },
  );

  function wisdom({ background, metal, lines, print, seed, text, mono }) {
    field(linear(17, 308, 477, 14, background));
    field(
      radial(260, 146, 241, [
        [0, text ? "#21171b70" : "#4e3b353d"],
        [0.5, text ? "#271a22a0" : "#4e3b3524"],
        [1, "#271a2200"],
      ]),
    );
    grain(seed, 0.16, 10300);
    const center = 254;
    for (let i = 0; i < 15; i++) {
      const t = i * ((Math.PI * 2) / 15);
      oval(
        center + 91 * Math.cos(t),
        160 + 91 * Math.sin(t),
        73,
        56,
        null,
        lines,
        0.85,
        t,
      );
    }
    rosette(center, 159, 198, 12, 26, lines, { teeth: 3, lineWidth: 0.86 });
    rosette(center, 159, 101, 10, 21, metal, { teeth: 2, lineWidth: 0.54 });
    oval(center, 158, 119, 119, null, metal, 1);
    rect(
      155,
      118,
      195,
      82,
      radial(250, 157, 95, [
        [0, text ? "#22171b77" : "#2c201a15"],
        [1, "#21162600"],
      ]),
    );
    path("M153 137 H229 M277 137 H349 M157 179 H349", null, metal, 1.1);
    textLabel("THE", 253, 136, {
      family: "Georgia",
      align: "center",
      fill: print,
      size: 13,
      track: 2.9,
    });
    textLabel("WISDOM", 253, 169, {
      family: "Georgia",
      align: "center",
      fill: print,
      size: 33,
      track: 8.1,
    });
    if (text)
      textLabel("KBank PRIVATE BANKING", 12, 40, {
        size: 12,
        weight: 680,
        fill: metal,
        track: 2.5,
      });
    kMark(480, 37, { color: metal, mono, size: 26 });
  }

  pattern(
    "kbank-wisdom-private",
    () =>
      wisdom({
        background: [
          [0, "#331a14"],
          [0.55, "#642d1b"],
          [1, "#793d22"],
        ],
        metal: "#dab17a",
        lines: "#e49b64a0",
        print: "#f1ddcf",
        seed: 707,
        text: true,
        mono: true,
      }),
    {
      chip: [16, 44],
      metal: "gold",
      network: "visa",
      tier: "Infinite",
      netInk: "#ce9e4e",
      owner: [7, 90],
    },
  );
  pattern(
    "kbank-wisdom-infinite",
    () =>
      wisdom({
        background: [
          [0, "#8b7044"],
          [0.55, "#c5ad75"],
          [1, "#b59a69"],
        ],
        metal: "#ffecb5",
        lines: "#f4dc9c89",
        print: "#4e2623",
        seed: 801,
        mono: true,
      }),
    {
      chip: [16, 38],
      metal: "gold",
      network: "visa",
      tier: "Infinite",
      netInk: "#fae58e",
      owner: [7, 91],
      ink: "#412b22",
    },
  );
  pattern(
    "kbank-wisdom-signature",
    () =>
      wisdom({
        background: [
          [0, "#5f6061"],
          [0.48, "#96999b"],
          [1, "#b1afb0"],
        ],
        metal: "#f7f8f8",
        lines: "#f5f4f2a0",
        print: "#502b2d",
        seed: 678,
        mono: true,
      }),
    { chip: [17, 42], network: "visa", tier: "Signature", owner: [7, 91] },
  );

  pattern(
    "kbank-jcb",
    () => {
      field(
        linear(40, 70, 473, 258, [
          [0, "#858b8c"],
          [0.22, "#b3b4b4"],
          [0.41, "#656769"],
          [0.64, "#c2c4c4"],
          [1, "#414548"],
        ]),
      );
      for (let i = -6; i < 141; i++) {
        const x = i * 3.6;
        const points = [];
        for (let y = -7; y <= 321; y += 4) {
          const relief =
            Math.sin(i * 0.35 + y * 0.027) * 10 +
            Math.sin(i * 0.17 - y * 0.045) * 15;
          const lean = Math.sin(y * 0.022) * (13 + 8 * Math.sin(i * 0.08));
          points.push([x + relief * Math.sin(y * 0.014 + i * 0.07) + lean, y]);
        }
        strokePoints(
          points,
          i % 4 === 0 ? "#f3f6f4da" : "#27292ce6",
          i % 3 === 0 ? 1.13 : 0.7,
        );
      }
      field(
        linear(0, 90, 500, 74, [
          [0, "#b2b6ad86"],
          [0.18, "#a5a8a610"],
          [0.38, "#ecece95e"],
          [0.61, "#34373800"],
          [1, "#525451a3"],
        ]),
      );
      kMark(477, 49, { size: 45 });
      textLabel("Platinum", 22, 31, { size: 19, weight: 680, fill: "#efefec" });
      grain(105, 0.11);
    },
    { chip: [13, 36], contactless: [93, 36], network: "jcb", owner: [7, 80] },
  );

  function platinum(cardType) {
    field("#06080a");
    path(
      "M0 0 H176 Q123 69 111 158 Q119 202 156 244 Q179 284 141 316 H27 C70 227 23 204 18 178 C8 133 85 60 0 26Z",
      linear(25, 104, 161, 240, [
        [0, "#080909"],
        [0.28, "#696f6a"],
        [0.46, "#9b9c94"],
        [0.64, "#252824"],
        [1, "#555a53"],
      ]),
    );
    path(
      "M242 -8 H409 C435 56 367 91 314 130 C253 177 252 225 314 311 L208 326 C211 270 175 236 164 186 C142 129 217 78 242 -8Z",
      linear(184, 195, 408, 6, [
        [0, "#191e1b"],
        [0.19, "#454946"],
        [0.44, "#b4b9b4"],
        [0.59, "#545754"],
        [0.81, "#141514"],
        [1, "#727372"],
      ]),
    );
    path(
      "M402 -16 C486 11 462 125 422 159 C370 211 385 269 500 274 V316 H293 C324 270 313 226 341 179 C368 121 448 61 402 -16Z",
      linear(330, 273, 460, 2, [
        [0, "#1c4235"],
        [0.28, "#5e6657"],
        [0.45, "#101c16"],
        [0.68, "#124637"],
        [1, "#355347"],
      ]),
    );
    path(
      "M0 79 C167 175 181 272 312 320 H189 C159 241 93 172 0 109Z",
      linear(9, 72, 297, 278, [
        [0, "#2c3e19"],
        [0.44, "#788d35"],
        [1, "#1b2016"],
      ]),
    );
    path(
      "M0 217 C134 242 347 198 501 215 L501 230 C323 218 161 260 0 233Z",
      linear(0, 217, 500, 217, [
        [0, "#c0c9b9"],
        [0.29, "#dbdbcf"],
        [0.58, "#e9d2b7"],
        [0.79, "#94aa83"],
        [1, "#d8e6d8"],
      ]),
    );
    if (cardType === "visa") {
      textLabel("platinum", 25, 50, { size: 28, weight: 650, fill: "#e8dcc4" });
      field(
        radial(436, 308, 200, [
          [0, "#02010090"],
          [1, "#14200d00"],
        ]),
      );
    } else
      textLabel("platinum", 250, 142, {
        size: 22,
        align: "center",
        fill: "#f0f5f9",
        track: 1.1,
      });
    kMark(479, 70, { size: 46 });
    grain(cardType === "visa" ? 129 : 340, 0.12);
  }
  pattern("kbank-mastercard-platinum", () => platinum("mastercard"), {
    chip: [17, 42],
    owner: [7, 83],
    network: "mastercard",
  });
  pattern("kbank-visa-platinum", () => platinum("visa"), {
    chip: [17, 43],
    contactless: [89, 43],
    owner: [7, 85],
    network: "visa",
  });

  function oneSiam(bright) {
    field(
      bright
        ? linear(0, 0, 325, 312, [
            [0, "#dfe1e1"],
            [0.42, "#c1c4c4"],
            [0.62, "#f0f1f0"],
            [1, "#b9baba"],
          ])
        : linear(0, 0, 428, 316, [
            [0, "#3a3e3f"],
            [0.45, "#303435"],
            [1, "#252727"],
          ]),
    );
    brushed(bright ? 223 : 881, bright ? 0.24 : 0.14, 2650);
    const ink = bright ? "#141c3c" : "#e8edef";
    textLabel("ONE", 37, 54, {
      family: "Georgia",
      size: 47,
      weight: 700,
      fill: ink,
      track: -3,
    });
    textLabel("SIAM", 37, 94, {
      family: "Georgia",
      size: 47,
      weight: 700,
      fill: ink,
      track: -4,
    });
    if (bright) oval(75, 50, 6, 6, "#df3555");
    kMark(478, 44, { mono: true, color: "#f8faf8" });
  }
  pattern("kbank-one-siam-signature", () => oneSiam(false), {
    chip: [17, 42],
    contactless: [91, 39],
    owner: [7, 87],
    network: "visa",
    tier: "Signature",
  });
  pattern("kbank-one-siam-platinum", () => oneSiam(true), {
    chip: [17, 42],
    contactless: [91, 39],
    owner: [7, 87],
    network: "visa",
    tier: "Platinum",
    ink: "#353944",
    netInk: "#fff",
  });

  pattern(
    "kbank-the-passion",
    () => {
      field(
        linear(0, 0, 500, 0, [
          [0, "#783a37"],
          [0.1, "#98673b"],
          [0.154, "#d4a55d"],
          [0.225, "#a87669"],
          [0.31, "#dcaf8a"],
          [0.38, "#fff0ce"],
          [0.437, "#d6a37b"],
          [0.492, "#fff1d6"],
          [0.545, "#edbc9c"],
          [0.635, "#b76e73"],
          [1, "#b56f74"],
        ]),
      );
      rect(
        0,
        285,
        500,
        31,
        linear(2, 285, 484, 316, [
          [0, "#052e40"],
          [0.41, "#657d83"],
          [0.65, "#dee4db"],
          [1, "#58717d"],
        ]),
      );
      brushed(185, 0.1, 1100);
      kMark(480, 50, { size: 37 });
      textLabel("THE", 296, 128, {
        size: 13,
        family: "Georgia",
        fill: "#e2bb75",
      });
      textLabel("PASSION", 477, 140, {
        align: "right",
        size: 31,
        fill: "#e6b779",
        track: 1.3,
      });
    },
    {
      chip: [17, 42],
      owner: [8, 79],
      ink: "#38262a",
      network: "visa",
      tier: "Signature",
    },
  );

  pattern(
    "kbank-plustinum",
    () => {
      field(
        linear(33, 313, 367, 55, [
          [0, "#948079"],
          [0.23, "#5f6051"],
          [0.46, "#26352b"],
          [0.65, "#0e3522"],
          [1, "#0c4323"],
        ]),
      );
      field(
        radial(84, -48, 310, [
          [0, "#0b111f"],
          [0.64, "#20272960"],
          [1, "#16572b00"],
        ]),
      );
      for (let i = 0; i < 9; i++) {
        const inc = i * 3.8;
        const ink = linear(10, 275, 500, 81, [
          [0, "#b4bca815"],
          [0.3, "#909e8960"],
          [0.59, "#bdd39bb2"],
          [1, "#53887415"],
        ]);
        path(
          `M${151 + inc} -14 C${201 + inc} 60 ${283 - inc * 0.01} 109 ${282 - inc * 0.25} ${149 + inc * 0.6}
        C${280 - inc * 0.29} ${182 + inc * 0.66} 180 ${193 + inc * 0.8} -10 ${253 + inc}`,
          null,
          ink,
          1.05,
        );
        path(
          `M501 ${100 + inc} C415 ${120 + inc * 0.89} 317 ${140 + inc * 0.7} ${302 + inc * 0.26} ${155 + inc * 0.48}
        C${281 + inc * 0.07} ${176 + inc * 0.71} ${321 + inc * 0.44} 227 ${373 + inc * 0.65} 326`,
          null,
          ink,
          1.04,
        );
      }
      textLabel("PLUSTINUM", 15, 46, {
        size: 28,
        track: 0.75,
        fill: "#e0eee5",
      });
      kMark(480, 44);
      grain(904, 0.09);
    },
    { chip: [17, 42], owner: [8, 87], network: "visa" },
  );

  pattern(
    "kbank-blue",
    () => {
      field(
        linear(155, 0, 155, 500, [
          [0, "#080a0d"],
          [0.29, "#121823"],
          [0.65, "#172b42"],
          [1, "#086594"],
        ]),
      );
      path(
        "M-25 126 C99 137 151 226 154 301 C162 392 113 451 32 497 L0 445 C69 392 91 362 83 306 C73 233 49 183 -4 174Z",
        linear(20, 113, 161, 440, [
          [0, "#0d8faa"],
          [0.24, "#175573"],
          [0.56, "#1b2f51"],
          [1, "#101b2c"],
        ]),
      );
      path(
        "M-21 327 C70 264 102 202 196 200 C296 196 345 270 326 374 C312 450 271 491 224 520 L158 518 C215 472 268 445 278 370 C291 281 235 244 181 250 C110 259 30 383 -11 404Z",
        linear(21, 354, 312, 468, [
          [0, "#060e1b"],
          [0.32, "#142136"],
          [0.58, "#233751"],
          [0.83, "#1d4364"],
          [1, "#1779ac"],
        ]),
      );
      textLabel("blue", 158, 99, {
        size: 58,
        align: "center",
        fill: linear(52, 62, 254, 98, silver),
        track: -4,
        weight: 600,
      });
      textLabel("CREDIT CARD", 158, 117, {
        size: 12,
        align: "center",
        weight: 700,
        track: 3.3,
        fill: "#e1e6e8",
      });
      grain(593, 0.09);
    },
    {
      portrait: true,
      chip: [42, 81],
      contactless: [84, 71],
      owner: [7, 70],
      network: "visa",
      tier: "Platinum",
    },
  );

  pattern(
    "kbank-shopee",
    () => {
      field(
        linear(0, 193, 502, 273, [
          [0, "#f23f25"],
          [0.29, "#f44a28"],
          [0.63, "#f87028"],
          [1, "#f1472d"],
        ]),
      );
      field(
        radial(294, 22, 316, [
          [0, "#ff852d9d"],
          [1, "#e8281d00"],
        ]),
      );
      for (let i = 0; i < 35; i++) {
        const r = 44 + i * 10;
        path(
          `M${-r * 0.34} ${r + 38} C${r * 0.04} ${r * 0.34} ${r * 0.7} ${-r * 0.21} ${r + 19} -22`,
          null,
          "#ffb15363",
          i % 3 === 0 ? 2.3 : 1.35,
        );
      }
      path("M500 186 V316 H392 C415 277 457 228 500 186Z", "#ff8830b8");
      path("M25 242 H86 L82 297 H29Z", "#fff8ea");
      path("M41 243 Q40 220 55 221 Q74 222 74 243", null, "#fff8ea", 4);
      textLabel("S", 55, 288, { size: 43, align: "center", fill: "#f45429" });
      textLabel("Shopee", 97, 287, { size: 51, weight: 500, fill: "#fff8ea" });
      kMark(482, 46, { mono: true, size: 36 });
      grain(225, 0.08);
    },
    {
      chip: [17, 43],
      contactless: [92, 42],
      owner: [6, 60],
      network: "visa",
      tier: "Platinum",
    },
  );

  pattern(
    "kbank-unionpay",
    () => {
      field(
        linear(71, 36, 483, 287, [
          [0, "#342d29"],
          [0.34, "#171615"],
          [0.56, "#4f423a"],
          [0.76, "#080908"],
          [1, "#403834"],
        ]),
      );
      const foil = "#e5e0dabb";
      oval(155, 162, 142, 145, "#1e1f21aa", "#e0dfd4", 4);
      clipped("M155 16 A142 145 0 1 1 154.9 16Z", () => {
        const random = seeded(994);
        for (let i = 0; i < 43; i++) {
          const x = 23 + random() * 254;
          const y = 24 + random() * 280;
          flower(
            x,
            y,
            5 + (i % 4),
            9 + random() * 18,
            foil,
            0.96,
            random() * 4,
          );
          const r = 11 + random() * 19;
          path(
            `M${x} ${y} q${r} 8 ${r + 3} 24 q-12 -9 -21 -3 q7 -10 18 3`,
            null,
            foil,
            1.2,
          );
        }
        path(
          "M57 242 C112 255 154 240 168 208 C178 180 132 164 140 130 C148 94 186 89 208 111 C216 89 208 76 201 65 C228 69 231 61 244 47 C255 69 245 97 238 112 Q245 122 260 121 Q247 137 221 131 C196 128 192 143 207 162 C234 194 193 224 175 234 C132 256 97 263 57 242Z",
          "#dedcd4",
          foil,
          2.7,
        );
        path(
          "M82 244 C133 232 161 229 186 198 C207 170 170 150 171 122 Q193 104 215 124 M146 227 Q168 209 154 184 M181 154 L203 151 L218 145 M244 67 Q244 82 229 87 M222 109 l7 -4",
          null,
          "#393831",
          2.1,
        );
        for (let i = 0; i < 21; i++) {
          const y = 231 - i * 5;
          const x = 169 + Math.sin(i * 0.32) * 23;
          path(`M${x} ${y} q8 9 15 0`, null, "#3a3931", 0.85);
        }
      });
      kMark(478, 49, { thai: true, size: 46 });
      textLabel("PLATINUM", 477, 133, {
        size: 19,
        fill: "#f3ede6",
        align: "right",
        track: 1.3,
      });
      grain(1974, 0.14);
    },
    { chip: [17, 43], owner: [7, 86], network: "unionpay" },
  );

  pattern(
    "kbank-xpress-cash",
    () => {
      field(
        linear(62, 308, 396, 26, [
          [0, "#121422"],
          [0.33, "#17253e"],
          [0.57, "#09566a"],
          [0.78, "#167467"],
          [1, "#112f32"],
        ]),
      );
      for (let i = 0; i < 27; i++) {
        const x = 17 + i * 19;
        const color =
          i % 6 === 0 ? "#54dbd26a" : i % 3 === 0 ? "#078cb059" : "#4b8c8b21";
        path(
          `M${x - 77} -9 H${x - 71 + (i % 7)} L${x + 187} 321 H${x + 174}`,
          color,
        );
      }
      field(
        radial(209, -47, 254, [
          [0, "#56dfd7d4"],
          [0.54, "#1b9c9729"],
          [1, "#14395400"],
        ]),
      );
      field(
        radial(32, 286, 323, [
          [0, "#151623c9"],
          [1, "#15162600"],
        ]),
      );
      kMark(476, 44, { size: 38 });
      textLabel("Xpress", 258, 171, {
        size: 55,
        italic: true,
        track: -2.5,
        align: "center",
        fill: "#edffff",
      });
      textLabel("Cash", 286, 197, {
        size: 31,
        italic: true,
        align: "center",
        fill: "#dcedef",
      });
      path("M154 173 H175 M326 195 H352", null, "#cee6ed", 1.8);
      rim("#bce8e36d", 2, 2);
    },
    { chip: [17, 42], owner: [8, 85], network: "unionpay" },
  );
})();
