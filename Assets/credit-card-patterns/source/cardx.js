(() => {
  function mark(x = 482, y = 48, color = "#fff", align = "right", size = 37) {
    const scale = size / 41;
    at(
      x - (align === "center" ? 61 : 121) * scale,
      y - 29 * scale,
      scale,
      0,
      () => {
        path(
          "M29 8C21 -2 7 0 3 10C-2 21 5 31 16 31C22 31 27 27 33 22L49 9C54 4 62 6 64 13C66 20 63 26 57 27C52 28 48 25 47 22",
          null,
          color,
          6.1,
        );
        path(
          "M64 26V9 M73 27V11 M73 16Q77 9 84 10 M99 1V24Q96 30 90 28Q84 27 84 19Q83 11 91 11Q95 11 99 16",
          null,
          color,
          5.6,
        );
        path("M106 7L120 27 M120 7L106 27", null, color, 6.35);
      },
    );
  }

  pattern(
    "cardx-beyond",
    () => {
      field(
        linear(22, 20, 430, 316, [
          [0, "#1d203d"],
          [0.51, "#101b38"],
          [1, "#0a1534"],
        ]),
      );
      rect(
        0,
        0,
        500,
        316,
        radial(168, 192, 375, [
          [0, "#46507a3c"],
          [1, "#24274100"],
        ]),
      );
      const gold = linear(25, 190, 466, 9, [
        [0, "#c6a466"],
        [0.35, "#a57c48"],
        [0.64, "#ecd399"],
        [1, "#997b48"],
      ]);
      path("M96 -1 Q265 156 377 316 M-4 250 Q285 163 505 145", null, gold, 2.4);
      mark(483, 50, "#dac08b");
      textLabel("Beyond", 54, 197, { size: 25, fill: "#dabc81", weight: 550 });
      brushed(901, 0.04);
    },
    { chip: [17, 42], network: "mastercard", owner: [10, 82] },
  );

  pattern(
    "cardx-flex",
    () => {
      field(
        linear(440, 0, 40, 289, [
          [0, "#020307"],
          [0.48, "#070b20"],
          [0.78, "#101344"],
          [1, "#14091d"],
        ]),
      );
      field(
        radial(376, 251, 230, [
          [0, "#1a2a865d"],
          [1, "#0000"],
        ]),
      );
      field(
        radial(22, 26, 228, [
          [0, "#142e6a6b"],
          [1, "#0000"],
        ]),
      );
      for (let i = 0; i < 24; i++) {
        path(
          `M-12 ${128 + i * 4.9} C144 ${309 - i * 2.0} 229 ${255 - i * 1.36} 352 ${191 - i * 2.15} S474 ${115 - i * 0.3} 510 ${107 - i * 0.65}`,
          null,
          linear(0, 200, 500, 140, [
            [0, "#9414fa4a"],
            [0.25, "#a44cff92"],
            [0.44, "#30a9fac4"],
            [0.69, "#0586f18a"],
            [1, "#06c5fc27"],
          ]),
          i % 3 === 0 ? 1.6 : 0.8,
        );
      }
      ctx.save();
      ctx.shadowBlur = 17;
      ctx.shadowColor = "#258eff";
      path(
        "M53 193 C174 269 253 166 352 137 S454 106 510 96",
        null,
        linear(50, 207, 504, 100, [
          [0, "#8129ae00"],
          [0.16, "#c695ff"],
          [0.37, "#79e4ff"],
          [0.62, "#04beff"],
          [1, "#25d5f0"],
        ]),
        4.1,
      );
      ctx.restore();
      path(
        "M69 203 C158 251 251 171 352 137 S454 106 510 96",
        null,
        "#60efff88",
        1.6,
      );
      mark();
      textLabel("FLEX", 145, 143, { size: 29, weight: 650, track: 6 });
    },
    { chip: [17, 42], network: "mastercard", owner: [8, 83] },
  );

  function waveFans(shape, spacing, color, x0, y0, x1, y1) {
    clipped(shape, () => {
      for (let row = 0; row < y1; row += spacing * 0.5) {
        for (let x = x0 - (row % spacing); x < x1; x += spacing) {
          for (const r of [0.47, 0.34, 0.21]) {
            ctx.beginPath();
            ctx.arc(x, y0 + row, spacing * r, Math.PI, Math.PI * 2);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
      }
    });
  }

  pattern(
    "cardx-jcb-platinum",
    () => {
      field("#096ac3");
      path(
        "M0 0 H213 C200 74 153 103 171 164 C169 212 133 210 85 316 H0Z",
        "#fcffff",
      );
      path(
        "M0 221 C55 198 122 213 155 151 C145 223 189 259 198 316 H0Z",
        "#12c9c9",
      );
      path("M115 0 H210 Q196 36 147 39Z", "#bceaf7");
      path("M144 186 C73 205 69 268 128 316 H199 Q244 280 217 243Z", "#ccecff");
      path("M302 0 H500 V89 C451 115 438 55 358 76Z", "#11afce");
      for (let y = -5; y < 88; y += 23)
        for (let x = 307; x < 510; x += 23) {
          const dx = x + (y % 2 ? 11.5 : 0);
          const hex = `M${dx - 11} ${y} l5.5 -10 h11 l5.5 10 -5.5 10 h-11Z M${dx} ${y} l-5.5 -10 m5.5 10 l11 0 m-11 0 l-5.5 10`;
          path(hex, null, "#60edf062", 0.8);
        }
      waveFans(
        "M0 79 C72 49 91 84 143 71 C155 126 185 156 161 198 C101 201 43 206 0 235Z",
        33,
        "#08a1be",
        -2,
        68,
        173,
        169,
      );
      oval(250, 156, 136, 135, "#19c7c9");
      waveFans(
        "M336 69 C419 55 457 89 500 89 V160 C473 180 441 186 407 178 Q371 164 335 154Z",
        28,
        "#037dae80",
        335,
        78,
        516,
        116,
      );
      oval(35, 271, 26, 26, "#ccecff");
      mark(247, 134, "#e5f6f3", "center", 53);
      textLabel("Platinum", 479, 217, {
        size: 20,
        align: "right",
        weight: 650,
        fill: "#19c4e4",
        track: 1.2,
      });
    },
    { chip: [17, 42], network: "jcb", owner: [20, 87], ink: "#0b3855" },
  );

  pattern(
    "cardx-up2me",
    () => {
      field("#ffc200");
      path("M0 0 H118 V152 H0Z", "#11bdd5");
      path("M112 31 H222 V82 H112Z M297 205 H395 V316 H297Z", "#ff812e");
      path("M0 126 C49 91 111 109 165 148 L210 215 L174 316 H0Z", "#f4a5b7");
      rect(428, 197, 72, 98, "#17bfd4");
      const pearl = linear(0, 8, 0, 315, [
        [0, "#ededeb"],
        [0.36, "#fcfaf4"],
        [0.72, "#fffdf6"],
        [1, "#d8d7d4"],
      ]);
      path(
        "M0 0 H33 V78 C33 110 50 129 77 129 C103 129 119 114 119 78 V0 H155 V78 C155 125 133 155 77 155 C30 155 0 136 0 96Z M121 0 H181 C220 0 240 21 240 50 C240 82 218 101 182 101 H155 V155 H119Z M155 26 V71 H183 C216 71 216 26 183 26Z",
        pearl,
      );
      path(
        "M126 186 C145 154 172 153 197 153 C232 153 250 173 250 202 C250 231 228 249 205 271 L175 292 H252 V316 H127 V290 L180 242 C205 222 213 212 213 201 Q213 181 194 181 C181 181 167 187 158 203Z M266 171 H298 L339 235 L376 171 H406 V316 H378 V223 L342 271 H335 L297 223 V316 H266Z M410 171 H501 V199 H440 V223 H488 V254 H440 V287 H501 V316 H410Z",
        pearl,
      );
      brushed(1145, 0.065);
      mark(482, 49, "#fffcf1");
    },
    { chip: [17, 42], network: "mastercard", owner: [7, 83], ink: "#6a3046" },
  );

  pattern(
    "cardx-ultra",
    () => {
      field(
        linear(400, 25, 58, 279, [
          [0, "#050524"],
          [0.7, "#050c36"],
          [1, "#0b1b50"],
        ]),
      );
      at(241, 207, 1, -0.47, () => {
        ctx.scale(1, 0.24);
        rect(
          -650,
          -540,
          1300,
          1160,
          radial(-17, -1, 343, [
            [0, "#608acfa9"],
            [0.31, "#327accd9"],
            [0.63, "#204fa99c"],
            [1, "#0e7aff00"],
          ]),
        );
        rect(
          -650,
          -540,
          1300,
          1160,
          radial(53, 197, 369, [
            [0, "#9726b4a8"],
            [0.38, "#78139d90"],
            [1, "#6b22bb00"],
          ]),
        );
        rect(
          -650,
          -540,
          1300,
          1160,
          radial(-261, 25, 272, [
            [0, "#ffdfc5"],
            [0.31, "#a5cadfe4"],
            [0.61, "#547cc599"],
            [1, "#bbe1ff00"],
          ]),
        );
        rect(
          -650,
          -540,
          1300,
          1160,
          radial(-75, -80, 259, [
            [0, "#79c5f4b8"],
            [0.56, "#458de84d"],
            [1, "#478dca00"],
          ]),
        );
      });
      const random = seeded(2410);
      ctx.save();
      for (let i = 0; i < 2600; i++) {
        const x = random() * 500;
        const band = 282 - x * 0.38;
        const y = i < 950 ? band + (random() - random()) * 100 : random() * 316;
        ctx.globalAlpha = 0.1 + random() * (i < 950 ? 0.46 : 0.28);
        const r = i % 27 === 0 ? 1.3 : 0.35 + random() * 0.38;
        oval(x, y, r, r, i % 5 === 0 ? "#e7b9fc" : "#d1ebff");
      }
      ctx.restore();
      [
        [61, 246],
        [143, 276],
        [235, 205],
        [299, 222],
        [354, 140],
        [421, 168],
      ].forEach(([x, y]) => spark(x, y, 2.8, "#edf9ffbb"));
      textLabel("SCB", 22, 44, { size: 27, weight: 720, fill: "#f5edf4" });
      path(
        "M82 21H111V44H82Z M96 25 Q84 34 91 40 H102 Q107 33 96 25Z",
        "#f9f7f5",
        "#f9f7f5",
        0.5,
      );
      path("M96 26 Q85 34 91 40 H101 Q106 34 96 26Z", "#1f2243");
      mark();
      textLabel("ULTRA", 477, 160, { size: 25, align: "right", track: 1.4 });
    },
    { chip: [17, 41], network: "visa", owner: [7, 83] },
  );
})();
