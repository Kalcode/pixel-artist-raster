// Pure, indexed drawing functions shared by the generator, editor and exporters.
const keys = ".123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz@#";
const copy = (value) => JSON.parse(JSON.stringify(value));
const range = (n) => Array.from({ length: n }, (_, i) => i);
function check(ok, message) {
  if (!ok) throw new Error(message);
}
function validate(art) {
  const [w, h] = art.size;
  check(
    art.version === 1 && [w, h].every((n) => Number.isInteger(n) && n > 0 && n <= 128),
    "Choose a Raster sprite up to 128 × 128.",
  );
  check(
    art.anchor.length === 2 &&
      art.anchor.every((n, i) => Number.isInteger(n) && n >= 0 && n < art.size[i]),
    "Invalid anchor.",
  );
  check(
    art.palette.length > 0 &&
      art.palette.length <= 59 &&
      art.palette.every((c) => /^[a-f0-9]{6}$/i.test(c)),
    "Invalid palette.",
  );
  check(art.frames.length > 0 && art.frames.length <= 64, "Use 1–64 frames.");
  let names = Object.keys(art.frames[0].layers);
  check(
    names.length > 0 &&
      names.length <= 32 &&
      names.every(
        (k) => k.length && k.length <= 64 && !["__proto__", "constructor", "prototype"].includes(k),
      ),
    "Invalid layer names.",
  );
  for (let f of art.frames) {
    check(
      Number.isInteger(f.ms) && f.ms >= 10 && f.ms <= 65530 && f.ms % 10 === 0,
      "Use durations in multiples of 10 ms.",
    );
    check(
      JSON.stringify(Object.keys(f.layers)) === JSON.stringify(names),
      "Layer order must match across frames.",
    );
    for (let rows of Object.values(f.layers))
      check(
        rows.length === h &&
          rows.every(
            (row) =>
              typeof row === "string" &&
              row.length === w &&
              [...row].every((c) => keys.slice(0, art.palette.length + 1).includes(c)),
          ),
        "Check pixel codes and row lengths.",
      );
  }
  return art;
}
function grid(w, h, rows) {
  const data = rows ? rows.map((r) => [...r]) : range(h).map(() => Array(w).fill("."));
  function at(x, y, c) {
    if (x >= 0 && y >= 0 && x < w && y < h) data[y][x] = c;
  }
  function line(x, y, a, b, c) {
    let n = Math.max(1, Math.abs(a - x), Math.abs(b - y));
    for (let i = 0; i <= n; i++)
      at(Math.round(x + (i * (a - x)) / n), Math.round(y + (i * (b - y)) / n), c);
  }
  function rect(x, y, w, h, c) {
    for (let i = 0; i < h; i++) line(x, y + i, x + w - 1, y + i, c);
  }
  function oval(x, y, w, h, c) {
    for (let i = 0; i < h; i++)
      for (let j = 0; j < w; j++)
        if (((2 * i + 1 - h) / h) ** 2 + ((2 * j + 1 - w) / w) ** 2 <= 1) at(x + j, y + i, c);
  }
  function stamp(x, y, pattern) {
    pattern.split("/").forEach((r, i) =>
      [...r].forEach((c, j) => {
        if (c !== ".") at(x + j, y + i, c);
      }),
    );
  }
  function fill(x, y, c) {
    const old = data[y][x],
      stack = [[x, y]];
    while (c !== old && stack.length) {
      const [a, b] = stack.pop();
      if (data[b]?.[a] !== old) continue;
      at(a, b, c);
      stack.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
  }
  return { data, at, line, rect, oval, stamp, fill, rows: () => data.map((r) => r.join("")) };
}
function composite(art, i = 0, hidden = new Set()) {
  const [w, h] = art.size,
    g = grid(w, h);
  for (const [name, rows] of Object.entries(art.frames[i % art.frames.length].layers))
    if (!hidden.has(name)) g.stamp(0, 0, rows.join("/"));
  return g.rows();
}
function paint(canvas, art, i = 0, hidden = new Set(), sil = false) {
  const [w, h] = art.size;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  composite(art, i, hidden).forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ".") {
        ctx.fillStyle = sil || "#" + art.palette[keys.indexOf(c) - 1];
        ctx.fillRect(x, y, 1, 1);
      }
    }),
  );
  return canvas;
}
function inspect(art, i) {
  const rows = composite(art, i),
    prev = composite(art, (i + art.frames.length - 1) % art.frames.length);
  const dots = [],
    holes = [],
    used = new Set();
  let changed = 0;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const adj = [row[x - 1], row[x + 1], rows[y - 1]?.[x], rows[y + 1]?.[x]];
      if (c !== ".") {
        used.add(c);
        if (!adj.includes(c)) dots.push([x, y]);
      } else if (adj.every((v) => v && v !== ".")) holes.push([x, y]);
      if (prev[y][x] !== c) changed++;
    }),
  );
  return { dots, holes, changed, count: used.size };
}
function resizeArt(s, n) {
  const [w, h] = s.size;
  const res = copy(s);
  res.size = [n, n];
  res.anchor = s.anchor.map((a, i) => Math.floor((a * n) / s.size[i]));
  res.frames.forEach((f) => {
    for (const [k, rows] of Object.entries(f.layers)) {
      f.layers[k] = range(n).map((y) =>
        range(n)
          .map((x) => rows[Math.floor(((y + 0.5) * h) / n)][Math.floor(((x + 0.5) * w) / n)])
          .join(""),
      );
    }
  });
  return res;
}
const ramps = {
  coral: "19172e 452438 a33948 ee6150 ffab73 ffe396 fff4cd 24405a 317477 61d0ae b9f1cd 786794",
  blue: "17182e 273052 344e94 4d87ec 81cffa ffc774 fff6de 35264c 8a456f c06e8e f4aeb6 887dac",
  green: "152331 1e4140 2d745d 65b95e b5df72 ffbe66 fff5bd 532744 9d4855 ef795a fbb784 577774",
  purple: "211732 412c59 6846a8 9a72dc c7a0ff ffcd79 fff7d4 1d3a50 226a7c 5fd0ce a8efe4 70618d",
  gold: "271a2b 572a36 a84b29 ee952a ffd35b f57860 fff3cd 2a374b 336973 5bb6b3 b4e4d6 846454",
  frost: "161b33 343450 58679a 99afd7 e0ecfa f9af54 fff7cc 293c57 3a8587 6ac2b6 c2f0c8 826a86",
};
function colorWord(t) {
  for (let [r, re] of Object.entries({
    blue: /blue|cobalt|ocean/,
    green: /green|moss|leaf|forest|lime/,
    gold: /gold|yellow|orange|sunny/,
    purple: /purple|violet|lilac|lavender/,
    frost: /white|ice|frost|snow|silver/,
    coral: /pink|red|coral|warm/,
  }))
    if (re.test(t.toLowerCase())) return r;
}
const subjects = {
  gull: ["gull|bird|duck|penguin", "frost", "Dockside scout", "Little skipper", "Storm watcher"],
  cat: ["cat|kitten|fox|feline", "gold", "Alley scout", "Harbor captain", "Night familiar"],
  bot: ["robot|bot|mech|android", "blue", "Beacon unit", "Cargo hauler", "Signal keeper"],
  cap: ["mushroom|toadstool|fungus|shroom", "coral", "Button sprout", "Wide brim", "Spore king"],
  flask: ["bottle|potion|flask|elixir", "purple", "Dewdrop", "Tall tonic", "Alchemy jar"],
  plant: ["plant|cactus|flower|seed|sprout", "green", "First bloom", "Twin leaves", "Wild garden"],
  ghost: ["ghost|spirit|phantom|specter", "purple", "Wisp", "Shy shade", "Crown spirit"],
};
function subject(t) {
  return Object.keys(subjects).find((k) =>
    new RegExp("\\b(?:" + subjects[k][0] + ")s?\\b", "i").test(t),
  );
}
function directions(brief) {
  const k = subject(brief);
  check(
    k,
    "The offline kit knows gulls, cats, robots, mushrooms, potions, plants and ghosts. Use Codex for other subjects.",
  );
  const notes = {
    cat: [
      "Pointed ears, round cheeks and a curling tail.",
      "A sailor cap and a low, confident stance.",
      "A tall witch hat and a dark, tucked tail.",
    ],
    gull: [
      "A round little gull with an oversized bill.",
      "A peaked cap, long bill and a proud stance.",
      "Windswept crest and wings lifted for takeoff.",
    ],
    bot: [
      "A compact screen with one antenna.",
      "A wide chassis with side-mounted headphones.",
      "Twin antennae around a single glowing lens.",
    ],
    cap: [
      "A domed cap over a short stem.",
      "A wide canopy above a tiny face.",
      "A tall bell with a gilded crown.",
    ],
    flask: [
      "A round flask with a short neck.",
      "A narrow vial with a long glass shoulder.",
      "A squat jar with a broad cork.",
    ],
    plant: [
      "One flower above a terracotta pot.",
      "Two big leaves and a low profile.",
      "A cluster of three little blooms.",
    ],
    ghost: [
      "A round wisp with a scalloped hem.",
      "A shy shade peering out under a cap.",
      "A floating crown over a long cloak.",
    ],
  };
  return subjects[k].slice(2).map((title, i) => ({ title, note: notes[k][i], variant: i }));
}
// These are hand-authored kits for local exploration. Model drawings use the recipe decoder below.
function kit(brief, n, v, stage) {
  const k = subject(brief);
  check(k, "This subject needs Codex.");
  const theme = colorWord(brief) || subjects[k][1];
  const palette = ramps[theme].split(" ");
  const detail = stage >= 3;
  const frames = (
    detail && /idle|animat|loop|blink|bounce/i.test(brief) ? [540, 130, 240, 130, 100, 300] : [160]
  ).map((ms, i) => {
    const base = grid(32, 32),
      body = grid(32, 32),
      trim = grid(32, 32);
    const d = i === 2 ? -1 : 0,
      y = i === 1 || i === 2 ? -1 : 0;
    function orb(g, x, y, w, h, a = "3", b = "4") {
      g.oval(x, y, w, h, "1");
      g.oval(x + 1, y + 1, w - 2, h - 2, a);
      g.oval(x + 1, y + 1, w - 3, h - 4, b);
      if (detail && w > 8) g.line(x + 3, y + 2, x + Math.floor(w / 2), y + 2, "5");
    }
    function eye(x, top) {
      if (i === 4) {
        trim.rect(x, top + 2, 3, 1, "1");
        return;
      }
      trim.rect(x, top, 3, 4, "1");
      if (detail) trim.at(x, top, "7");
      if (/grump|angry|stern/i.test(brief)) trim.line(x - 1, top - 1, x + 3, top + 1, "1");
    }
    function hat(x, top) {
      trim.stamp(
        x,
        top,
        "...1111111.../.11777777711./17777A9777771/.11111111111./..188888881../...1111111111",
      );
    }
    function crown(x, top) {
      trim.stamp(x, top, "1....1....1/161.161.161/15616561651/.166666661./.111111111.");
    }
    if (k === "cat") {
      base.stamp(
        v === 2 ? 3 : 22,
        13,
        "...111../..15431./..1431../...1431./...1431./...1431./..14331./.14331../.1331.../.111....",
      );
      orb(base, 9, 15, 15, 14);
      base.stamp(8, 24, "11111......11111/154431....154431/144431....144431/.1111......1111.");
      for (const x of [6, 18])
        body.stamp(x, 6 + y, "..11..../.1541.../.15241../.152241./15444431/14444331");
      orb(body, 5, 9 + y, 22, 14);
      body.oval(10, 16 + y, 12, 6, "5");
      eye(10, 13 + y);
      eye(19, 13 + y);
      trim.stamp(13, 17 + y, ".111./..1../11.11");
      trim.stamp(9, 22 + y, "899AAA999888/.8888899A88./.......891../.......81...");
      if (v === 1) hat(8, 5 + d);
      if (v === 2)
        trim.stamp(
          4,
          1 + d,
          "............11111/..........118811/.........188811/........188891/.......1888891/......188888891/.....1AAAA999991/..1111111111111111/11888888888888888811",
        );
    } else if (k === "gull") {
      for (const x of [12, 19]) base.stamp(x, 23, "..11./..16./..16./11661/16661/11111");
      body.stamp(20, 14 + y, "......11/....1151/..115541/.155441./.14431../13331...");
      orb(body, 8, 12 + y, 18, 13);
      orb(body, 6, 7 + y, 15, 14);
      trim.stamp(2, 13 + y, "..111111/.16666661/166666661/.1111111./...1661../....11...");
      eye(12, 11 + y);
      if (v === 2) {
        trim.stamp(10, 4 + d, "...111.11/..1541141/..144441/...4444");
        orb(trim, 18, 9 + d, 10, 11, "2", "3");
      } else {
        orb(trim, 14, 16 + y, 11, 7, "2", "3");
        trim.line(17, 18 + y, 21, 18 + y, "4");
      }
      if (v === 1) hat(6, 4 + d);
    } else if (k === "bot") {
      base.stamp(
        7,
        18,
        "111111111111111111/1888999AAA99998881/188899999999998881/111443333333344111/..14433333333441../..11111111111111../..19991....19991../..18881....18881../.111111....111111./.188881....188881./.111111....111111.",
      );
      const l = v === 1 ? 3 : 6;
      for (const x of v === 2 ? [10, 21] : [15]) {
        body.rect(x, 4 + d, 2, 6, "1");
        orb(body, x - 1, 3 + d, 4, 4, "6", "6");
      }
      body.rect(l, 8 + y, 32 - 2 * l, 13, "1");
      body.rect(l + 1, 9 + y, 30 - 2 * l, 11, "3");
      body.rect(l + 1, 9 + y, 29 - 2 * l, 9, "4");
      body.rect(l + 3, 11 + y, 26 - 2 * l, 7, "1");
      body.rect(l + 4, 12 + y, 24 - 2 * l, 5, "8");
      if (v === 2) orb(trim, 12, 10 + y, 8, 8, "9", "A");
      else for (const x of [11, 19]) trim.rect(x, 13 + y, 2, i === 4 ? 1 : 3, "B");
      if (v === 1) for (const x of [1, 26]) orb(trim, x, 11 + y, 5, 8, "8", "9");
      trim.rect(14, 21, 4, 1, "6");
    } else if (k === "cap") {
      orb(base, 10, 12, 12, 17, "6", "7");
      eye(12, 20 + y);
      eye(17, 20 + y);
      const l = [5, 2, 7][v],
        top = [6, 10, 4][v] + y;
      orb(body, l, top, 32 - 2 * l, 20 - top);
      body.rect(l + 2, 16 + y, 28 - 2 * l, 2, "2");
      if (detail)
        for (const [x, yy] of [
          [10, 12],
          [15, 10],
          [19, 13],
        ])
          body.oval(x, Math.max(yy + y, top + 2), 3, 3, "7");
      if (v === 2) crown(10, 1 + d);
    } else if (k === "flask") {
      const l = [5, 9, 4][v],
        top = [9, 6, 12][v] + y;
      orb(body, l, top, 32 - 2 * l, 29 - top, "8", "B");
      body.rect(11, 5 + y, 10, 9, "1");
      body.rect(12, 5 + y, 8, 9, "B");
      body.rect(10, 5 + y, 12, 4, "1");
      body.rect(11, 6 + y, 10, 2, "7");
      body.rect(12, 2 + y, 8, 4, "1");
      body.rect(13, 3 + y, 6, 2, "6");
      for (let b = 15 + y; b < 28; b++)
        for (let a = l; a < 32 - l; a++)
          if (body.data[b][a] === "B") body.at(a, b, b === 15 + y ? "5" : b > 23 ? "3" : "4");
      if (detail) {
        trim.rect(l + 3, 15 + y, 2, 4, "7");
        trim.at(17, 19 + d, "7");
        trim.at(14, 22 + y, "5");
      }
    } else if (k === "plant") {
      base.stamp(
        7,
        18,
        "111111111111111111/156666666666666631/144444444444444431/111111111111111111/..14444444444431../..14444444444431../..14444444444431../...144444444431.../...133333333331.../....1111111111....",
      );
      body.rect(15, 10 + y, 2, 8 - y, "8");
      orb(body, 6, 10 + y, 10, 7, "9", "A");
      orb(body, 16, 8 + y, 10, 8, "9", "A");
      if (v !== 1)
        for (const [x, b] of v === 2
          ? [
              [8, 9],
              [21, 8],
              [14, 5],
            ]
          : [[15, 7]]) {
          orb(trim, x - 4, b - 3 + d, 9, 8);
          trim.oval(x - 1, b - 1 + d, 3, 3, "6");
        }
    } else {
      const l = [6, 7, 5][v];
      orb(body, l, 7 + y, 32 - 2 * l, 20);
      body.rect(l, 17 + y, 32 - 2 * l, 7, "1");
      body.rect(l + 1, 17 + y, 30 - 2 * l, 6, "4");
      for (let x = l + 1; x < 24; x += 6) orb(body, x, 20 + y, 6, 7);
      eye(11, 13 + y);
      eye(18, 13 + y);
      trim.rect(15, 18 + y, 2, 2, "1");
      if (v === 1) hat(9, 5 + d);
      if (v === 2) crown(10, 2 + d);
    }
    if (/crown/i.test(brief)) crown(10, 2 + d);
    else if (/hat|captain/i.test(brief)) hat(9, 4 + d);
    const layers = { Base: base.rows(), Body: body.rows(), Details: trim.rows() };
    if (!detail) {
      const map = stage === 1 ? "111111111111" : "113446713441";
      for (let name in layers)
        layers[name] = layers[name].map((r) =>
          [...r].map((c) => (c === "." ? c : map[keys.indexOf(c) - 1])).join(""),
        );
    }
    return { ms, layers };
  });
  return validate(resizeArt({ version: 1, size: [32, 32], anchor: [16, 27], palette, frames }, n));
}

// Preserve continuous colors outside a selection, even if the artist changed a swatch.
function restrictEdit(base, proposal, box) {
  check(
    String(base.size) === String(proposal.size) && base.frames.length === proposal.frames.length,
    "Clear the selection to change canvas size or timing.",
  );
  const [w, h] = base.size,
    out = copy(base);
  const [left, top, right, bottom] = box;
  const names = Object.keys(proposal.frames[0].layers);
  const existing = Object.keys(base.frames[0].layers);
  check(
    existing.every((name, i) => name === names[i]),
    "A selected edit must preserve the existing layers.",
  );
  const blank = Array(h).fill(".".repeat(w));
  function map(c) {
    if (c === ".") return c;
    const hex = proposal.palette[keys.indexOf(c) - 1].toLowerCase();
    let i = out.palette.findIndex((v) => v.toLowerCase() === hex);
    if (i === -1) i = out.palette.push(hex) - 1;
    check(i < 59, "This selection would exceed the palette limit.");
    return keys[i + 1];
  }
  out.frames.forEach((f, i) => {
    for (const name of names) {
      const rows = proposal.frames[i].layers[name];
      f.layers[name] = (f.layers[name] || blank).map((r, y) => {
        if (y < top || y > bottom) return r;
        return (
          r.slice(0, left) + [...rows[y].slice(left, right + 1)].map(map).join("") + r.slice(right + 1)
        );
      });
    }
  });
  return validate(out);
}
