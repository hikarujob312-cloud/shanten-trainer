(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const ALL_TILE_CODES = [
    "1m","2m","3m","4m","5m","6m","7m","8m","9m",
    "1p","2p","3p","4p","5p","6p","7p","8p","9p",
    "1s","2s","3s","4s","5s","6s","7s","8s","9s",
    "1z","2z","3z","4z","5z","6z","7z",
    "0m","0p","0s"
  ];
  const CODE_SET = new Set(ALL_TILE_CODES);
  const MAN_NUMERALS = Object.freeze(["", "一", "二", "三", "四", "五", "六", "七", "八", "九"]);
  const MAN_FONT_FAMILY = '"UD デジタル 教科書体 NP-R", "UD Digi Kyokasho NP-R", "Yu Mincho", "BIZ UDPMincho", "MS Mincho", serif';
  const HONORS = {
    "1z": { text: "東", color: "#1f2d3d" },
    "2z": { text: "南", color: "#1f2d3d" },
    "3z": { text: "西", color: "#1f2d3d" },
    "4z": { text: "北", color: "#1f2d3d" },
    "5z": { text: "白", color: "#6b7480", white: true },
    "6z": { text: "發", color: "#167243" },
    "7z": { text: "中", color: "#c7242f" }
  };

  function svgEl(name, attrs) {
    const el = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attrs || {})) el.setAttribute(key, String(value));
    return el;
  }

  function textEl(text, attrs) {
    const el = svgEl("text", attrs);
    el.textContent = text;
    return el;
  }

  function addTileBase(svg) {
    const defs = svgEl("defs");
    const grad = svgEl("linearGradient", { id: uniqueId("tileGrad"), x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#ffffff" }));
    grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#eef2f7" }));
    defs.appendChild(grad);
    svg.appendChild(defs);
    svg.appendChild(svgEl("rect", { class: "tile-face", x: 3, y: 2, width: 58, height: 82, rx: 8, fill: `url(#${grad.id})`, stroke: "#aeb9c8", "stroke-width": 1.3 }));
    svg.appendChild(svgEl("rect", { x: 7, y: 6, width: 50, height: 74, rx: 5, fill: "none", stroke: "#e4e8ef", "stroke-width": 1 }));
  }

  let uidCounter = 0;
  function uniqueId(prefix) {
    uidCounter += 1;
    return `${prefix}-${uidCounter}`;
  }

  function parseCode(code) {
    if (!CODE_SET.has(code)) throw new Error(`Unknown mahjong tile code: ${code}`);
    const suit = code.slice(-1);
    const raw = code.slice(0, -1);
    const red = raw === "0";
    const rank = red ? 5 : Number(raw);
    return { suit, rank, red };
  }

  function renderTile(code, options) {
    const opts = options || {};
    let parsed;
    try {
      parsed = parseCode(code);
    } catch (err) {
      if (opts.placeholderOnUnknown) return renderUnknown(code, opts);
      throw err;
    }
    const wrap = document.createElement("span");
    const size = opts.size || "hand";
    wrap.className = `mj-tile mj-tile--${size}`;
    wrap.dataset.tile = code;
    wrap.setAttribute("title", code);
    wrap.setAttribute("aria-label", code);
    if (opts.orientation === "sideways") wrap.classList.add("mj-tile--sideways");
    if (opts.drawn) wrap.classList.add("mj-tile--drawn");
    if (opts.called) wrap.classList.add("mj-tile--called");
    if (opts.highlight) wrap.classList.add(`mj-tile--highlight-${opts.highlight}`);

    const svg = svgEl("svg", { viewBox: "0 0 64 88", role: "img", "aria-label": code });
    addTileBase(svg);
    if (parsed.suit === "m") drawMan(svg, parsed);
    if (parsed.suit === "p") drawPin(svg, parsed);
    if (parsed.suit === "s") drawSou(svg, parsed);
    if (parsed.suit === "z") drawHonor(svg, code);
    wrap.appendChild(svg);
    return wrap;
  }

  function renderUnknown(code, opts) {
    const wrap = document.createElement("span");
    wrap.className = `mj-tile mj-tile--${(opts && opts.size) || "hand"}`;
    const svg = svgEl("svg", { viewBox: "0 0 64 88" });
    addTileBase(svg);
    svg.appendChild(textEl("?", { x: 32, y: 52, "text-anchor": "middle", "font-size": 34, "font-weight": 700, fill: "#c73030" }));
    wrap.appendChild(svg);
    return wrap;
  }

  function drawMan(svg, tile) {
    const numberColor = tile.red ? "#c9242f" : "#173f77";
    const manColor = "#c9242f";
    svg.appendChild(textEl(MAN_NUMERALS[tile.rank], {
      x: 32,
      y: 35,
      "text-anchor": "middle",
      "font-size": 25,
      "font-weight": 400,
      fill: numberColor,
      "font-family": MAN_FONT_FAMILY
    }));
    svg.appendChild(textEl("萬", {
      x: 32,
      y: 66,
      "text-anchor": "middle",
      "font-size": 25,
      "font-weight": 400,
      fill: manColor,
      "font-family": MAN_FONT_FAMILY
    }));
    if (tile.red) addRedMark(svg);
  }

  const PIN_LAYOUTS = {
    2: [[32, 29, "dark"], [32, 59, "dark"]],
    3: [[22, 27, "dark"], [32, 44, "red"], [42, 61, "dark"]],
    4: [[23, 29, "dark"], [41, 29, "dark"], [23, 59, "dark"], [41, 59, "dark"]],
    5: [[23, 27, "dark"], [41, 27, "dark"], [32, 44, "red"], [23, 61, "dark"], [41, 61, "dark"]],
    6: [[23, 23, "dark"], [41, 23, "dark"], [23, 44, "red"], [41, 44, "red"], [23, 65, "red"], [41, 65, "red"]],
    7: [[20, 20, "dark"], [30, 29, "dark"], [40, 38, "dark"], [23, 53, "red"], [41, 53, "red"], [23, 68, "red"], [41, 68, "red"]],
    8: [[23, 17, "dark"], [41, 17, "dark"], [23, 35, "dark"], [41, 35, "dark"], [23, 53, "dark"], [41, 53, "dark"], [23, 71, "dark"], [41, 71, "dark"]],
    9: [[18, 23, "dark"], [32, 23, "dark"], [46, 23, "dark"], [18, 44, "red"], [32, 44, "red"], [46, 44, "red"], [18, 65, "dark"], [32, 65, "dark"], [46, 65, "dark"]]
  };

  function drawPin(svg, tile) {
    if (tile.rank === 1) {
      drawOnePin(svg);
      if (tile.red) addRedMark(svg);
      return;
    }
    const layout = PIN_LAYOUTS[tile.rank];
    layout.forEach(([x, y, tone]) => drawPip(svg, x, y, tone));
    if (tile.red) addRedMark(svg);
  }

  function drawOnePin(svg) {
    const group = svgEl("g", { class: "pin-one" });
    group.appendChild(svgEl("circle", { cx: 32, cy: 44, r: 14, fill: "#fbfaf7", stroke: "#302f2d", "stroke-width": 2.2 }));
    group.appendChild(svgEl("circle", { cx: 32, cy: 44, r: 10.2, fill: "none", stroke: "#c92536", "stroke-width": 3.1 }));
    group.appendChild(svgEl("circle", { cx: 32, cy: 44, r: 6.1, fill: "#f9e9ea", stroke: "#302f2d", "stroke-width": 1.25 }));
    group.appendChild(svgEl("circle", { cx: 32, cy: 44, r: 3.2, fill: "#c92536" }));
    group.appendChild(svgEl("circle", { cx: 30.8, cy: 42.8, r: .85, fill: "#ffffff", opacity: .8 }));
    svg.appendChild(group);
  }

  function drawPip(svg, x, y, tone) {
    const isRed = tone === "red";
    const inner = isRed ? "#971b2a" : "#3d3c39";
    const middle = isRed ? "#df5965" : "#aaa7a1";
    const group = svgEl("g", { class: `pin-pip pin-pip--${tone}` });
    group.appendChild(svgEl("circle", { cx: x, cy: y, r: 5.7, fill: "#f9f8f4", stroke: "#302f2d", "stroke-width": 1.35 }));
    group.appendChild(svgEl("circle", { cx: x, cy: y, r: 3.65, fill: middle, stroke: isRed ? "#8f1f2c" : "#595652", "stroke-width": .75 }));
    group.appendChild(svgEl("circle", { cx: x, cy: y, r: 1.85, fill: inner }));
    group.appendChild(svgEl("circle", { cx: x - .7, cy: y - .7, r: .55, fill: "#ffffff", opacity: .75 }));
    svg.appendChild(group);
  }

  function drawSou(svg, tile) {
    if (tile.rank === 1) {
      drawPeacockSou(svg, tile.red);
      if (tile.red) addRedMark(svg);
      return;
    }
    const positions = bambooPositions(tile.rank);
    positions.forEach((pos) => drawBamboo(svg, pos[0], pos[1], pos[2], pos[3] || 17, pos[4] || 0));
    if (tile.red) addRedMark(svg);
  }

  function bambooPositions(rank) {
    const g = "#1f7a43", r = "#c7242f";
    const maps = {
      2: [[32, 29, g, 19], [32, 59, g, 19]],
      3: [[32, 25, g, 18], [22, 57, g, 18], [42, 57, g, 18]],
      4: [[23, 29, g, 18], [41, 29, g, 18], [23, 59, g, 18], [41, 59, g, 18]],
      5: [[22, 26, g, 17], [42, 26, g, 17], [32, 44, r, 18], [22, 62, g, 17], [42, 62, g, 17]],
      6: [[19, 30, g, 18], [32, 30, g, 18], [45, 30, g, 18], [19, 58, g, 18], [32, 58, g, 18], [45, 58, g, 18]],
      7: [[32, 21, r, 15], [19, 44, g, 15], [32, 44, g, 15], [45, 44, g, 15], [19, 67, g, 15], [32, 67, g, 15], [45, 67, g, 15]],
      8: [[20, 25, g, 14], [27, 25, g, 14, -45], [37, 25, g, 14, 45], [44, 25, g, 14], [20, 61, g, 14], [27, 61, g, 14, 45], [37, 61, g, 14, -45], [44, 61, g, 14]],
      9: [[19, 20, g, 14], [32, 20, r, 14], [45, 20, g, 14], [19, 44, g, 14], [32, 44, r, 14], [45, 44, g, 14], [19, 68, g, 14], [32, 68, r, 14], [45, 68, g, 14]]
    };
    return maps[rank];
  }

  function drawBamboo(svg, x, y, color, height, angle) {
    const h = height || 18;
    const top = y - h / 2;
    const bottom = y + h / 2;
    const dark = color === "#c7242f" ? "#8f1720" : "#0d4c2d";
    const light = color === "#c7242f" ? "#ffd9dc" : "#d8f0df";
    const groupAttrs = { class: "sou-bamboo" };
    if (angle) groupAttrs.transform = `rotate(${angle} ${x} ${y})`;
    const group = svgEl("g", groupAttrs);

    group.appendChild(svgEl("rect", {
      x: x - 2.8,
      y: top,
      width: 5.6,
      height: h,
      rx: .35,
      fill: color,
      stroke: dark,
      "stroke-width": 1
    }));
    [top + 3, y, bottom - 3].forEach((bandY) => {
      group.appendChild(svgEl("rect", { x: x - 3.35, y: bandY - .8, width: 6.7, height: 1.6, rx: .15, fill: dark }));
      group.appendChild(svgEl("line", { x1: x - 2.45, y1: bandY - .15, x2: x + 2.45, y2: bandY - .15, stroke: light, "stroke-width": .55 }));
    });
    svg.appendChild(group);
  }

  function drawPeacockSou(svg, red) {
    const green = "#287a47";
    const dark = "#123b2b";
    const blue = red ? "#b82b35" : "#245a78";
    const eye = "#101916";
    const group = svgEl("g", { class: "sou-peacock" });

    const tailEyes = [
      [32, 20], [22, 25], [42, 25], [17, 35], [28, 33], [39, 34], [48, 36]
    ];
    group.appendChild(svgEl("path", {
      d: "M 14 48 C 9 31, 17 13, 32 14 C 47 13, 56 31, 50 49 C 44 43, 39 43, 32 51 C 25 43, 20 43, 14 48 Z",
      fill: "#3e7655",
      stroke: dark,
      "stroke-width": 1.35
    }));
    tailEyes.forEach(([cx, cy]) => {
      group.appendChild(svgEl("ellipse", { cx, cy, rx: 3.8, ry: 5, fill: "#d4a735", stroke: dark, "stroke-width": .8 }));
      group.appendChild(svgEl("ellipse", { cx, cy, rx: 2.25, ry: 3.2, fill: blue }));
      group.appendChild(svgEl("circle", { cx, cy: cy + .4, r: 1.05, fill: eye }));
    });
    group.appendChild(svgEl("path", { d: "M 31 40 C 26 45, 24 55, 27 64 C 29 69, 36 69, 39 63 C 42 57, 39 49, 38 44 C 40 41, 44 42, 47 39 C 51 35, 48 29, 43 29 C 37 29, 34 34, 31 40 Z", fill: green, stroke: dark, "stroke-width": 1.55, "stroke-linejoin": "round" }));
    group.appendChild(svgEl("path", { d: "M 29 47 C 25 52, 27 61, 34 63 C 38 59, 38 52, 34 47 C 32 45, 30 46, 29 47 Z", fill: blue, stroke: dark, "stroke-width": 1 }));
    group.appendChild(svgEl("path", { d: "M 48 35 L 57 38.5 L 48 42 Z", fill: "#d9a52b", stroke: "#684914", "stroke-width": .9, "stroke-linejoin": "round" }));
    group.appendChild(svgEl("circle", { cx: 44.5, cy: 34.8, r: 2, fill: "#f4f0d2", stroke: dark, "stroke-width": .65 }));
    group.appendChild(svgEl("circle", { cx: 44.8, cy: 34.8, r: .9, fill: eye }));
    group.appendChild(svgEl("path", { d: "M 40 29 C 39 24, 37 22, 35 20 M 43 29 C 43 24, 44 21, 47 19 M 45 30 C 47 25, 50 24, 52 23", fill: "none", stroke: dark, "stroke-width": 1.25, "stroke-linecap": "round" }));
    [[35, 20], [47, 19], [52, 23]].forEach(([cx, cy]) => group.appendChild(svgEl("circle", { cx, cy, r: 1.5, fill: blue, stroke: dark, "stroke-width": .5 })));
    group.appendChild(svgEl("path", { d: "M 29 67 L 27 73 M 36 67 L 38 73 M 27 73 L 23 75 M 27 73 L 29 76 M 38 73 L 35 76 M 38 73 L 42 75", fill: "none", stroke: "#9b5d2b", "stroke-width": 1.8, "stroke-linecap": "round" }));
    if (red) group.appendChild(svgEl("circle", { cx: 32, cy: 55, r: 2.2, fill: "#e1353e", stroke: "#8d1e27", "stroke-width": .65 }));
    svg.appendChild(group);
  }

  function drawHonor(svg, code) {
    const honor = HONORS[code];
    if (honor.white) {
      svg.appendChild(svgEl("rect", { x: 17, y: 24, width: 30, height: 38, rx: 4, fill: "#f8fafc", stroke: "#cad2de", "stroke-width": 1.6 }));
      svg.appendChild(textEl(honor.text, { x: 32, y: 52, "text-anchor": "middle", "font-size": 18, "font-weight": 700, fill: honor.color, opacity: .72, "font-family": "Yu Gothic, Meiryo, sans-serif" }));
      return;
    }
    svg.appendChild(textEl(honor.text, { x: 32, y: 56, "text-anchor": "middle", "font-size": 33, "font-weight": 800, fill: honor.color, "font-family": "Yu Mincho, SimSun, serif" }));
  }

  function addRedMark(svg) {
    svg.appendChild(svgEl("circle", { cx: 50, cy: 15, r: 4, fill: "#d52d2d", opacity: .85 }));
  }

  window.MahjongTileRenderer = { renderTile, ALL_TILE_CODES: Object.freeze(ALL_TILE_CODES.slice()) };
})();
