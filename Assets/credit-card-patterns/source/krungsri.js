(() => {
  function bankBadge(x, y, tall, palette) {
    at(x, y, tall / 103, 0, () => {
      rect(
        0,
        0,
        82,
        103,
        linear(-3, 0, 88, 91, [
          [0, palette[0]],
          [0.63, palette[1]],
          [1, palette[2]],
        ]),
      );
      const ink = palette[3];
      path(
        "M40 18 C25 18 13 30 13 46 C13 61 25 74 41 74 C57 74 70 61 70 46 C70 29 57 18 40 18Z",
        ink,
      );
      path(
        "M29 27 Q35 33 33 45 Q29 56 21 60 M49 27 Q44 35 49 45 Q54 59 60 61 M41 30 Q38 44 27 60 L34 64 L41 57 48 64 55 60 Q45 46 41 30Z",
        palette[1],
        palette[1],
        1.5,
      );
      textLabel("krungsri", 40, 89, {
        size: 14,
        align: "center",
        weight: 710,
        fill: ink,
      });
      textLabel("กรุงศรี", 40, 98, { size: 8, align: "center", fill: ink });
    });
  }

  pattern(
    "krungsri-central-the1",
    () => {
      field(
        linear(36, 9, 469, 312, [
          [0, "#ff333b"],
          [0.5, "#f5222c"],
          [1, "#ee1527"],
        ]),
      );
      field(
        radial(209, 120, 328, [
          [0, "#ff686343"],
          [1, "#f6232200"],
        ]),
      );
      grain(401, 0.11, 12200);
      brushed(625, 0.047);
      textLabel("CENTRALGROUP", 55, 44, { size: 17, weight: 630, track: 2.6 });
      const foil = linear(207, 97, 297, 158, [
        [0, "#ecf0ed"],
        [0.36, "#ffffff"],
        [0.53, "#aeadad"],
        [0.66, "#fefefe"],
        [1, "#cdd3d1"],
      ]);
      path(
        "M213 109H260V122H242V155H229V122H213Z M271 109H288V155H275V122H265V113Z",
        foil,
      );
      bankBadge(390, 0, 76, ["#cfcfca", "#ecf1f0", "#a5acaf", "#747b7d"]);
      textLabel("A member of MUFG", 418, 86, {
        size: 4.8,
        align: "center",
        track: 0.28,
        fill: "#ffebeb",
      });
    },
    { chip: [17, 42], owner: [7, 86], network: "mastercard" },
  );

  pattern(
    "krungsri-exclusive",
    () => {
      field(
        linear(6, 316, 496, 5, [
          [0, "#645651"],
          [0.52, "#5e4f4c"],
          [1, "#5a504c"],
        ]),
      );
      field(
        radial(94, 27, 336, [
          [0, "#917f748a"],
          [1, "#62545000"],
        ]),
      );
      for (let i = 0; i < 39; i++) {
        const off = i * 8;
        path(
          `M${-52 + off} 339 C${90 + off} ${228 - off * 0.41} ${186 + off} 105 ${270 + off} -22`,
          null,
          "#2920208e",
          0.92,
        );
        path(
          `M-16 ${240 + off * 0.36} C${119 + off * 0.14} ${215 - off * 0.33} ${228 + off * 0.21} ${158 + off * 0.36} ${383 + off * 0.34} ${319 + off * 0.25}`,
          null,
          "#2b22248a",
          0.96,
        );
        path(
          `M${299 + off * 0.45} -12 C${203 + off * 0.52} 93 ${282 + off * 0.52} 201 ${285 + off * 0.62} 331`,
          null,
          "#33272775",
          0.95,
        );
      }
      const gold = linear(17, 21, 140, 75, [
        [0, "#d5ad6b"],
        [0.36, "#edc78e"],
        [1, "#a77b4b"],
      ]);
      textLabel("krungsri", 23, 43, {
        size: 27,
        weight: 630,
        fill: gold,
        track: -0.6,
      });
      textLabel("EXCLUSIVE", 23, 68, {
        size: 22,
        weight: 450,
        fill: gold,
        track: 0.15,
      });
      bankBadge(389, 0, 112, ["#a17042", "#d4a66c", "#b98d5a", "#51433a"]);
      textLabel("A member of MUFG", 435, 119, {
        size: 7,
        align: "center",
        fill: "#deba90",
      });
      grain(204, 0.095);
    },
    {
      chip: [17, 42],
      owner: [7, 85],
      network: "visa",
      tier: "Signature",
      netInk: "#e7b77b",
    },
  );

  pattern(
    "krungsri-first-choice",
    () => {
      field(
        linear(15, 475, 327, 0, [
          [0, "#030b23"],
          [0.46, "#061d42"],
          [0.7, "#0c3c6a"],
          [1, "#549ed4"],
        ]),
      );
      field(
        radial(159, 35, 222, [
          [0, "#0991c27a"],
          [1, "#088dc200"],
        ]),
      );
      const metal = linear(27, 111, 222, 470, [
        [0, "#fff1c599"],
        [0.23, "#b8c8d4a6"],
        [0.52, "#bed6e0bb"],
        [1, "#e1cbba80"],
      ]);
      path(
        "M-28 113 C92 95 207 128 246 216 C285 307 205 446 134 470 C105 484 77 465 89 431 C146 324 171 189 60 112 M-20 228 C83 224 161 275 189 340 C224 424 88 517 39 508",
        null,
        metal,
        2.2,
      );
      path(
        "M21 34 Q52 17 63 46 Q65 70 28 83 Q40 50 21 34Z M29 28 Q53 26 72 39 L71 52 Q59 36 29 28Z",
        "#f7f9ff",
      );
      textLabel("First", 69, 53, { size: 36, weight: 500, track: -1.5 });
      textLabel("choice", 71, 76, { size: 21, weight: 350, track: -0.2 });
      bankBadge(251, 0, 57, ["#b9c9d5", "#eff4f7", "#9cabb7", "#637384"]);
      grain(451, 0.067);
    },
    {
      portrait: true,
      chip: [45, 81],
      contactless: [19, 81],
      owner: [8, 65],
      network: "visa",
      tier: "Platinum",
    },
  );
})();
