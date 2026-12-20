const $ = (id) => document.getElementById(id);
const create = (tag, cls = "", txt = "") => {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = txt;
  return el;
};
const btn = (text, click, cls = "") => {
  const b = create("button", cls, text);
  b.type = "button";
  b.onclick = click;
  return b;
};
const ic = {
  lower: "M12 5v14m-6-6 6 6 6-6",
  grip: "M9 5h.4M15 5h.4M9 12h.4M15 12h.4M9 19h.4M15 19h.4",
  locked: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2",
  unlocked: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 15v2",
  motion: "M4 4v16M8 4v16M12 5l10 7-10 7z",
  prev: "M5 5v14M19 5L9 12l10 7z",
  next: "M19 5v14M5 5l10 7-10 7z",
  select: "M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M11 3h2M3 11v2M21 11v2M11 21h2",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  down: "m6 9 6 6 6-6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  arrowup: "M12 19V5m-6 6 6-6 6 6",
  close: "M6 6l12 12M18 6 6 18",
  upload: "M12 16V3M7 8l5-5 5 5M4 15v5h16v-5",
  download: "M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5",
  checker: "M3 3h18v18H3zM3 3h9v9H3zm9 9h9v9h-9z",
  grid: "M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18",
  sil: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 3v18M9 5v14M6 8v8",
  compare: "M12 2v20M8 5H3v14h5m8-14h5v14h-5",
  palette: "M12 3a9 9 0 0 0 0 18c5 0 0-5 4-5h2c6 0 3-13-6-13M7 12h.5M10 8h.5M15 8h.5M17 12h.5",
  onion: "M10 5a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 5a7 7 0 1 1 0 14",
  copy: "M8 8h12v13H8zM4 16V4h12",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
  help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3M12 17h.1",
  play: "M6 4l13 8-13 8z",
  pause: "M8 5v14M16 5v14",
  check: "m4 12 5 5L20 6",
  pencil: "M4 16L16 4l4 4L8 20H4zM13 7l4 4",
  eraser: "M3 13 14 2l8 8-11 11H9zm5-5 8 8m-6 5h11",
  fill: "m3 13 9-9 9 9-9 9zM4 13h16M6 2l7 7M21 17v3",
  pick: "M14 7l4-4 3 3-4 4m-5-5 7 7m-5-5L4 17v3h3l10-10",
  undo: "M9 5l-6 6 6 6M3 11h11q7 0 7 8",
  redo: "m15 5 6 6-6 6m6-6H10q-7 0-7 8",
  eye: "M2 12Q12-3 22 12 12 27 2 12M12 9a3 3 0 1 0 .01 0",
  hide: "M3 3l18 18M3 11q4-6 8-5M21 13q-4 6-8 5",
  pan: "M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3m14-6 3 3-3 3M9 19l3 3 3-3",
};
function icon(name, size = 17) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [a, v] of Object.entries({
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: name === "play" ? "currentColor" : "none",
    stroke: "currentColor",
    "stroke-width": name === "pause" ? 4 : 1.8,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": true,
  }))
    svg.setAttribute(a, v);
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", ic[name]);
  svg.append(path);
  return svg;
}
document.querySelectorAll("[data-icon]").forEach((i) => i.replaceWith(icon(i.dataset.icon)));
const boot = JSON.parse($("data").textContent);
const storeKey = "astra:studio:v1";
const defaults = { projects: boot.projects, index: 0 };
// Intern identical rows across layers and versions while retaining plain JSON for backups.
function packed(data) {
  const dictionary = new Map();
  const body = JSON.stringify(data, (key, value) => {
    if (key !== "layers" || !value || Array.isArray(value) || typeof value !== "object") return value;
    return Object.fromEntries(
      Object.entries(value).map(([name, rows]) => [
        name,
        rows.map((row) => {
          if (!dictionary.has(row)) dictionary.set(row, dictionary.size);
          return dictionary.get(row);
        }),
      ]),
    );
  });
  return '{"rows":' + JSON.stringify([...dictionary.keys()]) + ',"body":' + body + "}";
}
function unpacked(text) {
  const data = JSON.parse(text);
  if (!data?.rows) return data;
  for (const p of data.body.projects)
    for (const v of p.versions)
      for (const f of v.art?.frames || []) {
        for (const name of Object.keys(f.layers))
          f.layers[name] = f.layers[name].map((index) => data.rows[index]);
      }
  return data.body;
}
let state = defaults,
  mode = boot.token ? (location.hash === "#mcp" ? "chat" : "ai") : "local";
try {
  const stored = unpacked(localStorage.getItem(storeKey));
  if (stored?.projects?.[stored.index]) state = stored;
} catch {}
// Add the sample loops to existing local Wick workspaces without shifting user revisions.
if (state !== defaults) {
  const sample = boot.projects[0],
    existing = state.projects[0];
  if (existing?.name === "Wick" && !existing.clips && existing.versions[7]?.art?.size[0] === 48) {
    existing.clips = [{ name: "Idle", id: 7 }];
    for (const clip of sample.clips.slice(1)) {
      const id = existing.versions.length;
      existing.versions.push({ ...sample.versions[clip.id], group: id });
      existing.clips.push({ name: clip.name, id });
    }
  }
}
let selection = null,
  compareID;
let project,
  version,
  art,
  frame = 0,
  layer,
  hidden = new Set(),
  tab = "direction",
  tool = "pan",
  color = 1,
  timer,
  playing = false,
  zoom = 0,
  offset = [0, 0],
  stroke,
  redo = [],
  timeout;
let flags = { lines: false, sil: false, compare: false, onion: false, marks: false };
const motionOK = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
function message(text) {
  clearTimeout(timeout);
  $("notice").textContent = text;
  $("notice").hidden = false;
  timeout = setTimeout(() => ($("notice").hidden = true), 5200);
}
function persist() {
  try {
    localStorage.setItem(storeKey, packed(state));
    $("storage").className = "";
    $("storage").textContent = "Saved locally";
    return true;
  } catch {
    $("storage").className = "warn";
    $("storage").textContent = "Session only";
    message("Browser storage is unavailable or full. Export the project JSON to keep this work.");
  }
}
function dialog(title) {
  const root = $("dialogBody");
  root.replaceChildren(create("h2", "", title));
  const close = btn("", () => $("modal").close(), "plain close");
  close.setAttribute("aria-label", "Close");
  close.append(icon("close"));
  root.append(close);
  if (!$("modal").open) $("modal").showModal();
  return root;
}
function field(parent, label, el) {
  const l = create("label", "", label);
  l.htmlFor = el.id;
  parent.append(l, el);
  return el;
}
function errorIn(root, e) {
  let el = $("error");
  if (!el) {
    el = create("div");
    el.id = "error";
    root.append(el);
  }
  el.textContent = e.message || String(e);
}
function darkSketch(s) {
  const colors = [...new Set(composite(s).join(""))].filter((c) => c !== ".");
  return (
    colors.length > 0 &&
    colors.length <= 3 &&
    colors.every((c) => Math.max(...rgb(s.palette[keys.indexOf(c) - 1])) < 130)
  );
}
function thumb(s, i = 0) {
  const c = create("canvas");
  if (s) {
    paint(c, s, i);
    if (darkSketch(s)) c.style.backgroundColor = "#e8e3d5";
  }
  return c;
}
function rowButton(title, note, s, action, active = false) {
  const b = btn("", action, "entry" + (active ? " active" : ""));
  const text = create("div");
  text.append(create("strong", "", title), create("small", "", note));
  if (s) b.append(thumb(s));
  b.append(text);
  return b;
}
function newProject(p) {
  state.index = state.projects.push(p) - 1;
  tab = "direction";
  redo = [];
  $("modal").close();
  choose(p.head, true);
}
function addOptions(p, options, feedback = "") {
  const start = p.versions.length;
  for (const opt of options) p.versions.push({ ...opt, feedback, parent: p.head, group: start });
  p.head = start;
}
function choose(id, reset = false, keepFrame = false) {
  stop();
  project = state.projects[state.index];
  project.head = id;
  if (project.activeClip === undefined) project.activeClip = inferClip(id);
  version = project.versions[id];
  art = version.art;
  if (reset) {
    if (art) $("scene").dataset.bg = darkSketch(art) ? "light" : "grid";
    selection = null;
    offset = [0, 0];
    zoom = 0;
    layerReset();
    lastColor = 1;
    layer = null;
    flags = { lines: false, sil: false, compare: false, onion: false, marks: false };
    tool = "pan";
    color = 1;
  }
  if (!keepFrame) frame = 0;
  if (reset && window.innerWidth <= 890) window.scrollTo({ top: 0, behavior: "instant" });
  if (selection && !art) selection = null;
  if (selection && art && (selection[2] >= art.size[0] || selection[3] >= art.size[1]))
    selection = null;
  flags.compare = false;
  compareID = version.parent;
  if (art) {
    frame = Math.min(frame, art.frames.length - 1);
    const names = Object.keys(art.frames[frame].layers);
    if (!names.includes(layer)) layer = names.at(-1);
    if (soloState && !names.includes(soloState.name)) {
      hidden = soloState.previous;
      soloState = null;
    }
    color = Math.min(color, art.palette.length);
    lastColor = Math.min(lastColor, art.palette.length);
    if (!zoom) fit();
  }
  persist();
  render();
  if (art?.frames.length > 1 && motionOK && !keepFrame && tool === "pan") play();
}
function visit(id, clipName) {
  const target = state.projects[state.index];
  if (clipName !== undefined) target.activeClip = clipName;
  else if (id !== target.head) delete target.activeClip;
  redo = [];
  choose(id, true);
}
function commit(updated, note, extra = {}) {
  if (JSON.stringify(updated) === JSON.stringify(art) && !extra.force) return;
  const next = {
    stage: version.stage,
    title: version.title,
    note,
    art: validate(updated),
    manual: true,
    motion: version.motion,
    ...extra,
  };
  addOptions(project, [next]);
  redo = [];
  choose(project.head, false, true);
}
function undo() {
  if (version.parent != null && version.parent >= 0) {
    redo.push(project.head);
    choose(version.parent, false, true);
  }
}
function forward() {
  if (redo.length) choose(redo.pop(), false, true);
}
function parentArt() {
  const a = project.versions[compareID]?.art;
  return a && String(a.size) === String(art?.size) ? a : null;
}
function fit() {
  if (!art) return;
  const { clientWidth: w, clientHeight: h } = $("scene");
  zoom = Math.max(
    1,
    Math.floor(Math.min(((w || 740) - 110) / art.size[0], ((h || 500) - 54) / art.size[1])),
  );
  offset = [0, 0];
  display();
}
function display() {
  if (!art) return;
  const [w, h] = art.size;
  const b = $("bounds");
  Object.assign(b.style, {
    width: w * zoom + "px",
    height: h * zoom + "px",
    left: "calc(50% + " + (offset[0] - (w * zoom) / 2) + "px)",
    top: "calc(50% + " + (offset[1] - (h * zoom) / 2) + "px)",
  });
  $("fit").textContent = zoom + "×";
  $("coords").textContent = art.size.join(" × ") + " px  ·  " + layer;
  $("overlay").style.cursor = tool === "pan" ? "grab" : "crosshair";
  draw();
}
function draw(current = art) {
  if (!current) return;
  const [w, h] = current.size;
  const sil = flags.sil ? ($("scene").dataset.bg === "light" ? "#141420" : "#f6edd9") : false;
  paint($("native"), current, frame, hidden, sil);
  const c = $("art");
  paint(c, current, frame, hidden, sil);
  const ctx = c.getContext("2d");
  const prev = parentArt();
  if (flags.compare && prev) {
    const split = Math.round((w * Number($("slide").value)) / 100);
    ctx.save();
    ctx.clearRect(0, 0, split, h);
    ctx.beginPath();
    ctx.rect(0, 0, split, h);
    ctx.clip();
    ctx.drawImage(thumb(prev, frame), 0, 0);
    ctx.restore();
  }
  if (flags.onion && current.frames.length > 1) {
    ctx.globalAlpha = 0.22;
    ctx.drawImage(
      paint(
        create("canvas"),
        current,
        (frame + current.frames.length - 1) % current.frames.length,
        hidden,
      ),
      0,
      0,
    );
    ctx.globalAlpha = 1;
  }
  const ov = $("overlay");
  // Bound the backing canvas even at very high zoom.
  const z = Math.min(zoom, 16);
  ov.width = w * z;
  ov.height = h * z;
  const x = ov.getContext("2d");
  if (flags.lines && zoom >= 4) {
    x.fillStyle = "#c8c9ff31";
    for (let i = 1; i < w; i++) x.fillRect(i * z, 0, 1, ov.height);
    for (let i = 1; i < h; i++) x.fillRect(0, i * z, ov.width, 1);
  }
  if (flags.marks) {
    const q = inspect(current, frame);
    for (const [items, tint] of [
      [q.dots, "#ff4e93"],
      [q.holes, "#54edff"],
    ]) {
      x.strokeStyle = tint;
      x.lineWidth = 1;
      for (const [a, b] of items) x.strokeRect(a * z + 0.5, b * z + 0.5, z - 1, z - 1);
    }
  }
  if (selection) {
    const [l, t, r, b] = selection;
    x.fillStyle = "#0a0b1460";
    x.fillRect(0, 0, w * z, h * z);
    x.clearRect(l * z, t * z, (r - l + 1) * z, (b - t + 1) * z);
    x.strokeStyle = "#ffda87";
    x.setLineDash([4, 3]);
    x.strokeRect(l * z + 0.5, t * z + 0.5, (r - l + 1) * z - 1, (b - t + 1) * z - 1);
  }
  if (flags.compare) {
    x.fillStyle = "#fff";
    x.fillRect(Math.round((w * Number($("slide").value)) / 100) * z, 0, 1, ov.height);
  }
}
function stop() {
  clearTimeout(timer);
  playing = false;
  $("play").replaceChildren(icon("play"));
  $("play").setAttribute("aria-label", "Play animation");
}
function seek(index, focus = false) {
  if (!art || stroke) return;
  stop();
  frame = (index + art.frames.length) % art.frames.length;
  frameStatus();
  draw();
  if (flags.marks && tab === "direction") panel();
  if (focus) $("frames").children[frame]?.focus({ preventScroll: true });
}
$("prevFrame").onclick = () => seek(frame - 1);
$("nextFrame").onclick = () => seek(frame + 1);
$("scrub").onpointerdown = stop;
$("scrub").oninput = () => seek(Number($("scrub").value) - 1);
$("speed").onchange = () => {
  if (playing) {
    stop();
    play();
  }
};
function play() {
  if (playing) return;
  if (!art || art.frames.length < 2) return;
  if (flags.marks) {
    flags.marks = false;
    panel();
    draw();
  }
  playing = true;
  $("play").replaceChildren(icon("pause"));
  $("play").setAttribute("aria-label", "Pause animation");
  const tick = () => {
    timer = setTimeout(
      () => {
        frame = (frame + 1) % art.frames.length;
        draw();
        frameStatus();
        tick();
      },
      art.frames[frame].ms / Number($("speed").value),
    );
  };
  tick();
}
function frameStatus() {
  updateLayerThumbs();
  updateExposure();
  const scrub = $("scrub");
  scrub.max = art.frames.length;
  scrub.value = frame + 1;
  scrub.setAttribute("aria-valuetext", "Frame " + (frame + 1) + " of " + art.frames.length);
  scrub.style.setProperty("--progress", (frame / Math.max(art.frames.length - 1, 1)) * 100 + "%");
  $("ms").value = art.frames[frame].ms;
  $("duration").textContent =
    frame +
    1 +
    " / " +
    art.frames.length +
    " · " +
    Number((art.frames.reduce((a, f) => a + f.ms, 0) / 1000).toFixed(2)) +
    "s";
  const strip = $("frames");
  [...strip.children].forEach((b, i) => {
    b.classList.toggle("active", i === frame);
    b.setAttribute("aria-pressed", String(i === frame));
  });
  const active = strip.children[frame];
  if (active) {
    const x = active.offsetLeft;
    if (x < strip.scrollLeft) strip.scrollLeft = x;
    else if (x + active.offsetWidth > strip.scrollLeft + strip.clientWidth)
      strip.scrollLeft = x + active.offsetWidth - strip.clientWidth;
  }
}
function frameBar() {
  $("frames").replaceChildren();
  art.frames.forEach((_, i) => {
    const b = btn("", () => seek(i));
    b.title = "Frame " + (i + 1) + " · " + art.frames[i].ms + " ms";
    b.draggable = version.motion?.phase !== 0;
    b.ondragstart = (e) => {
      stop();
      e.dataTransfer.setData("application/x-astra-frame", String(i));
    };
    b.ondragover = (e) => {
      if (e.dataTransfer.types.includes("application/x-astra-frame")) e.preventDefault();
    };
    b.ondrop = (e) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData("application/x-astra-frame");
      if (!raw || !/^\d+$/.test(raw) || Number(raw) === i || Number(raw) >= art.frames.length) return;
      const a = copy(art);
      a.frames.splice(i, 0, a.frames.splice(Number(raw), 1)[0]);
      frame = i;
      commit(a, "Moved frame " + (Number(raw) + 1) + " to " + (i + 1) + ".");
    };
    b.setAttribute("aria-label", "Frame " + (i + 1));
    b.append(thumb(art, i), create("span", "", i + 1));
    $("frames").append(b);
  });
  $("play").disabled = $("remove").disabled = $("onion").disabled = art.frames.length < 2;
  $("duplicate").disabled = art.frames.length >= 64 || version.motion?.phase === 0;
  if (version.motion?.phase === 0) $("remove").disabled = true;
  for (const id of ["prevFrame", "nextFrame", "speed", "scrub"]) $(id).disabled = art.frames.length < 2;
  frameStatus();
}
function palette() {
  $("swatches").replaceChildren();
  art.palette.forEach((hex, i) => {
    const b = btn("", () => chooseColor(i + 1), i + 1 === color ? "active" : "");
    b.style.background = "#" + hex;
    b.title = keys[i + 1] + " · #" + hex;
    b.setAttribute("aria-label", b.title);
    $("swatches").append(b);
  });
  $("colorHex").textContent = "#" + art.palette[color - 1].toUpperCase();
  $("color").value = "#" + art.palette[color - 1];
  $("addColor").disabled = art.palette.length >= 59;
}
function setTool(t) {
  tool = t;
  if (t !== "pan") stop();
  tools();
  display();
}
function tools() {
  const box = $("tools");
  box.replaceChildren();
  for (const [name, title] of Object.entries({
    pan: "Move view (V)",
    select: "Focus feedback on a rectangle (M)",
    pencil: "Pencil (B)",
    eraser: "Eraser (E)",
    fill: "Fill layer (F)",
    pick: "Pick color (I)",
    undo: "Previous revision (" + keyName("mod+z") + ")",
    redo: "Redo (" + keyName("mod+shift+z") + ")",
  })) {
    if (name === "undo") box.append(create("hr"));
    const b = btn(
      "",
      name === "undo" ? undo : name === "redo" ? forward : () => setTool(name),
      tool === name ? "active" : "",
    );
    b.title = title;
    b.setAttribute("aria-label", title);
    b.append(icon(name));
    b.disabled =
      name === "undo"
        ? !(version.parent >= 0 && version.parent != null)
        : name === "redo" && !redo.length;
    box.append(b);
  }
  for (const k of ["lines", "sil", "compare", "onion"]) $(k).classList.toggle("active", flags[k]);
  $("previous").replaceChildren();
  for (let i = 0; i < project.versions.length; i++) {
    const v = project.versions[i];
    if (i !== project.head && v.art && String(v.art.size) === String(art.size))
      $("previous").add(new Option(i + 1 + " · " + steps[v.stage], i));
  }
  if (parentArt()) $("previous").value = String(compareID);
  else compareID = $("previous").value === "" ? null : Number($("previous").value);
  $("compare").disabled = !parentArt();
  $("wipe").hidden = !flags.compare;
}
function alternatives() {
  return project.versions.map((v, i) => ({ ...v, i })).filter((v) => v.group === version.group);
}
function render() {
  $("project").replaceChildren(create("span", "", project.name), icon("down", 15));
  $("engine").value = mode;
  $("steps").replaceChildren();
  steps.forEach((s, i) => {
    if (i) $("steps").append(create("span", "link"));
    const target =
      version.stage === i ? project.head : project.versions.findLastIndex((v) => v.stage === i);
    const b = btn(
      s,
      () => {
        tab = "direction";
        visit(target);
      },
      i === version.stage ? "active" : target >= 0 ? "visited" : "",
    );
    b.disabled = target < 0;
    b.prepend(create("strong", "", String(i + 1)));
    $("steps").append(b);
  });
  $("animate").disabled = !art;
  $("ideas").hidden = !!art;
  $("drawing").classList.toggle("ideaMode", !art);
  for (const el of document.querySelectorAll(
    ".paletteBar,.timeline,.viewbar,#tools,#surface,#nativeBox,#coords",
  ))
    el.style.visibility = art ? "visible" : "hidden";
  const board = $("conceptBar");
  const choices = version.stage === 1 ? alternatives() : [];
  board.hidden = choices.length < 2;
  document.querySelector(".timeline").hidden = !board.hidden;
  if (!board.hidden) {
    board.replaceChildren();
    for (const [j, v] of choices.entries()) {
      const b = btn("", () => visit(v.i), v.i === project.head ? "active" : "");
      const label = v.title === "Concept" ? v.note.split("•").at(-1).trim() : v.title;
      b.append(
        thumb(v.art),
        create("span", "clip", String.fromCharCode(65 + j) + "  " + label.replace(/^[ABC] · /, "")),
      );
      b.title = v.note;
      board.append(b);
    }
  }
  if (art) {
    tools();
    display();
    palette();
    frameBar();
  } else {
    $("ideas").replaceChildren(
      create("div", "eyebrow", "01  /  Ideas"),
      create("h2", "", "Choose a direction"),
    );
    const cards = create("div", "cards");
    alternatives().forEach((v, i) => {
      const b = btn("", () => visit(v.i), "choice" + (v.i === project.head ? " active" : ""));
      b.append(
        create("b", "", String.fromCharCode(65 + i)),
        create("strong", "", v.title),
        create("span", "", v.note),
      );
      cards.append(b);
    });
    $("ideas").append(cards);
  }
  $("next").textContent =
    version.stage === 4
      ? version.approved
        ? "Export artwork"
        : "Approve artwork"
      : ["Sketch concepts", "Block in colors", "Refine details", "Prepare final"][version.stage];
  $("next").append(icon("arrow"));
  if (version.motion) motionNav(version.motion);
  $("hint").textContent =
    mode === "ai"
      ? "Uses your Codex login"
      : mode === "chat"
        ? "Copy a request to chat"
        : "Color, flip, bounce or speed";
  $("feedback").placeholder =
    mode === "local" ? (art ? "Try “make it warmer”" : "Try “a robot”") : "Describe a change…";
  panel();
}
function selectionStatus() {
  $("selection").hidden = !selection;
  if (selection) {
    const [l, t, r, b] = selection;
    $("selection").textContent = "Feedback area · " + (r - l + 1) + " × " + (b - t + 1) + " px  ×";
  }
}
$("selection").onclick = () => {
  selection = null;
  selectionStatus();
  draw();
};
function panel() {
  clipStatus();
  selectionStatus();
  const area = $("panel");
  cancelLayerDrag();
  area.replaceChildren();
  document
    .querySelectorAll("[data-tab]")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  if (tab === "clips") return clipsPanel(area);
  if (tab === "history") {
    area.append(create("div", "eyebrow", project.versions.length + " saved versions"));
    for (let i = project.versions.length - 1; i >= 0; i--) {
      const v = project.versions[i];
      const b = rowButton(
        i + 1 + " · " + v.title,
        (v.approved ? "Approved · " : "") + v.note,
        v.art,
        () => visit(i),
        project.head === i,
      );
      if (v.parent >= 0 && v.parent != null) b.title = "Based on revision " + (v.parent + 1);
      area.append(b);
    }
    return;
  }
  if (tab === "layers") {
    if (art) layerPanel(area);
    else area.append(create("p", "", "Choose a pitch and sketch concepts to start drawing."));
    return;
  }
  area.append(create("div", "eyebrow", "Art brief"), create("p", "brief", project.brief));
  if (version.feedback) area.append(create("div", "bubble", version.feedback));
  if (
    version.title &&
    version.title.toLowerCase() !== steps[version.stage].toLowerCase() &&
    version.title.length > 8
  )
    area.append(create("h3", "", version.title));
  const author = create("div", "author");
  author.append(
    create("span", "star", "✦"),
    create("span", "", "Raster"),
    create("small", "", version.motion ? motionNames[version.motion.phase] : steps[version.stage]),
  );
  area.append(author, create("p", "answer", version.note));
  if (art && version.motion?.phase === 2) timingPanel(area);
  if (art && version.motion?.phase === 3) seamPanel(area);
  if (art && alternatives().length > 1) {
    alternatives().forEach((v) =>
      area.append(rowButton(v.title, v.note, v.art, () => visit(v.i), v.i === project.head)),
    );
  }
  if (art) {
    const stat = create("div", "stat"),
      r = create("div", "row");
    for (const [top, bottom] of [
      [art.size.join(" × "), "Pixels"],
      [art.palette.length, "Colors"],
      [art.frames.length, "Frames"],
    ]) {
      const div = create("div");
      div.append(create("strong", "", top), create("small", "", bottom));
      r.append(div);
    }
    stat.append(r);
    const review = btn(flags.marks ? "Hide inspection" : "Inspect pixels", () => {
      stop();
      flags.marks = !flags.marks;
      panel();
      draw();
    });
    review.prepend(icon("eye", 15));
    stat.append(review);
    if (flags.marks) {
      const q = inspect(art, frame);
      stat.append(
        create(
          "p",
          "",
          q.dots.length +
            " isolated colors in pink. " +
            q.holes.length +
            " single-pixel holes in blue. " +
            q.changed +
            " pixels changed from the previous frame.",
        ),
        create("small", "", "Check glints and intentional gaps before cleaning up."),
      );
    }
    area.append(stat);
    const chips = create("div", "chips");
    const prompts =
      mode === "local"
        ? ["Mirror", "Make it blue", art.frames.length > 1 ? "Slower" : "Add bounce"]
        : ["Simplify the outline", "Warm the highlights", "Make it grumpier"];
    prompts.forEach((t) =>
      chips.append(
        btn(t, () => {
          $("feedback").value = t;
          $("feedback").focus();
        }),
      ),
    );
    area.append(create("div", "eyebrow", "Try a change"), chips);
  }
}
function chooseMode(value) {
  if (value === "ai" && !boot.token) {
    $("engine").value = mode;
    const d = dialog("Connect Codex");
    d.append(
      create(
        "p",
        "",
        "This copy is running from a file. Start the local studio to generate directly with your signed-in Codex CLI.",
      ),
      create("code", "", "python3 studio/serve.py"),
      create(
        "p",
        "",
        "Browser storage is separate for file and local server URLs. Export your project JSON before switching.",
      ),
      btn(
        "Use chat handoff",
        () => {
          chooseMode("chat");
          $("modal").close();
        },
        "primary",
      ),
    );
    return false;
  }
  mode = value;
  render();
  return true;
}
function proof(art, index = 0) {
  const c = create("canvas"),
    [w, h] = art.size;
  const scale = Math.max(1, Math.floor(384 / Math.max(w, h)));
  c.width = w * scale * 2;
  const tile = Math.min(96, Math.floor(c.width / 4));
  const count = Math.min(art.frames.length, 16);
  const columns = Math.floor(c.width / tile);
  const stripTop = h * scale + Math.max(h, 48) + 10;
  c.height = stripTop + (count > 1 ? Math.ceil(count / columns) * tile : 0);
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  const src = thumb(art, index);
  for (const i of [0, 1]) {
    x.fillStyle = i ? "#191929" : "#ffeecd";
    x.fillRect((i * c.width) / 2, 0, c.width / 2, c.height);
    x.drawImage(src, (i * c.width) / 2, 0, c.width / 2, h * scale);
    x.drawImage(src, (i * c.width) / 2 + 5, h * scale + 5);
  }
  if (count > 1) {
    x.fillStyle = "#353744";
    x.fillRect(0, stripTop, c.width, c.height - stripTop);
    const factor = (tile - 4) / Math.max(w, h);
    for (let i = 0; i < count; i++) {
      const ix = Math.round((i * (art.frames.length - 1)) / (count - 1));
      x.drawImage(
        thumb(art, ix),
        tile * (i % columns) + 2,
        stripTop + tile * Math.floor(i / columns) + 2,
        Math.round(w * factor),
        Math.round(h * factor),
      );
    }
  }
  return c.toDataURL("image/png").split(",")[1];
}
let pending = null;
async function model(prompt, image, signal) {
  const r = await fetch("/generate", {
    method: "POST",
    headers: { "content-type": "application/json", "X-Astra": boot.token },
    body: JSON.stringify({ prompt, image }),
    signal,
  });
  const value = await r.json();
  check(r.ok, value.error || "Codex did not complete the drawing.");
  return value;
}
function handoff(p, stage, feedback, complete) {
  const d = dialog("Work with your chat");
  d.append(
    create(
      "p",
      "",
      boot.token && linkOn
        ? "Ask Claude Code or Codex to read and answer the pending Raster request. You can also copy and paste the JSON manually."
        : "Send this request to your chat, then paste the JSON response here. Close to return to your current version.",
    ),
  );
  const req = create("textarea");
  req.readOnly = true;
  req.rows = 5;
  req.value = artistRequest(p, stage, feedback);
  waitingArt = {
    id: editorID + "-" + Date.now(),
    prompt: req.value,
    apply: (answer) => complete(decode(answer, p, stage, feedback)),
  };
  const input = create("textarea");
  input.rows = 5;
  input.id = "reply";
  const cp = btn("Copy request", async () => {
    req.select();
    try {
      await navigator.clipboard.writeText(req.value);
      cp.textContent = "Copied";
    } catch {
      cp.textContent = "Selected · press copy";
    }
  });
  d.append(req, cp);
  field(d, "Response JSON", input);
  d.append(
    btn(
      "Apply response",
      () => {
        try {
          const raw = input.value
            .trim()
            .replace(/^```(?:json)?/i, "")
            .replace(/```$/, "");
          complete(decode(JSON.parse(raw), p, stage, feedback));
        } catch (e) {
          errorIn(d, e);
        }
      },
      "primary",
    ),
  );
}
async function generate(p, stage, feedback = "", fresh = false, still = null) {
  stop();
  const box = !still && feedback && selection && p.versions[p.head]?.art ? selection.slice() : null;
  const complete = (opts) => {
    if (box) {
      for (const o of opts) {
        o.art = restrictEdit(p.versions[p.head].art, o.art, box);
        o.note +=
          " Limited to (" + box.slice(0, 2).join(", ") + ") through (" + box.slice(2).join(", ") + ").";
      }
    }
    opts.forEach((o) => {
      delete o.approved;
      if (still) {
        check(o.art.frames.length > 1, "The custom response must include animation timing.");
        o.motion = { id: p.versions.length, kind: "custom", phase: 2, source: p.head, frame };
      } else if (p.versions[p.head]?.motion && feedback) o.motion = p.versions[p.head].motion;
      if (feedback && stage > 0) {
        if (
          mode === "local" &&
          !box &&
          stage < 3 &&
          p.versions[p.head]?.variant !== undefined &&
          !p.versions[p.head].manual
        ) {
          o.retouch = [...(p.versions[p.head].retouch || []), feedback];
        } else o.manual = true;
      }
    });
    if (still) p.activeClip = null;
    addOptions(p, opts, feedback);
    $("feedback").value = "";
    $("modal").close();
    redo = [];
    tab = "direction";
    if (fresh) newProject(p);
    else choose(p.head, true);
  };
  if (!still && mode === "local") {
    try {
      complete(localOptions(p, stage, feedback));
    } catch (e) {
      if ($("modal").open) errorIn($("dialogBody"), e);
      else message(e.message);
    }
    return;
  }
  const input = still
    ? { ...p, head: 0, versions: [{ ...p.versions[p.head], art: still }] }
    : box
      ? { ...p, selection: box }
      : p;
  if (mode === "chat" || (still && mode === "local")) return handoff(input, stage, feedback, complete);
  const d = dialog("Drawing with Codex");
  const label = create(
    "p",
    "",
    stage === 0 ? "Exploring three directions…" : "Drawing the next revision…",
  );
  d.append(
    label,
    create(
      "small",
      "",
      "This uses your Codex account. Your current artwork stays unchanged until the response passes validation.",
    ),
  );
  const controller = new AbortController();
  pending = controller;
  try {
    const source = input.versions[input.head]?.art;
    const answer = await model(
      artistRequest(input, stage, feedback),
      source ? proof(source) : null,
      controller.signal,
    );
    if (controller.signal.aborted) return;
    let opts = decode(answer, input, stage, feedback);
    if (stage >= 2 && opts.length === 1) {
      label.textContent = "Checking the drawing at native size and enlarged on two backgrounds…";
      const temp = { ...input, head: 0, versions: opts };
      try {
        const correction = await model(
          artistRequest(temp, stage, "", true),
          proof(opts[0].art),
          controller.signal,
        );
        const fixed = decode(correction, temp, stage, "", true)[0];
        fixed.title = opts[0].title;
        fixed.note = opts[0].note + " " + fixed.note;
        opts = [fixed];
      } catch (e) {
        if (!controller.signal.aborted)
          opts[0].note += " Visual review could not complete. Inspect this draft before approval.";
      }
    }
    if (!controller.signal.aborted) {
      pending = null;
      complete(opts);
    }
  } catch (e) {
    if (!controller.signal.aborted) {
      label.textContent = "The existing project is unchanged.";
      errorIn(d, e);
      d.append(
        btn(
          "Use chat handoff",
          () => {
            chooseMode("chat");
            handoff(input, stage, feedback, complete);
          },
          "primary",
        ),
        btn("Retry", () => generate(p, stage, feedback, fresh, still), "entry"),
      );
    }
  } finally {
    if (pending === controller) pending = null;
  }
}
$("modal").addEventListener("close", () => {
  pending?.abort();
  pending = null;
});
function start() {
  const d = dialog("New sprite");
  const name = create("input");
  name.id = "name";
  name.type = "text";
  name.maxLength = 64;
  name.placeholder = "Harbor scout";
  const brief = create("textarea");
  brief.id = "brief";
  brief.rows = 4;
  brief.maxLength = 1600;
  brief.placeholder = "A grumpy seagull captain with a gold bill and a blink loop…";
  const n = create("select");
  n.id = "size";
  for (const v of [16, 24, 32, 48, 64]) n.add(new Option(v + " × " + v + " px", v));
  n.value = "32";
  field(d, "Project name", name);
  field(d, "What are we drawing?", brief);
  const explain = create("small");
  const presets = create("div", "chips");
  for (const [label, text] of Object.entries({
    Gull: "A white gull captain with a blink loop",
    Cat: "A golden cat with a curled tail",
    Robot: "A little blue robot with a blinking face",
    Plant: "A green potted flower",
    Potion: "A violet potion bottle",
    Ghost: "A lilac ghost with an idle loop",
    Mushroom: "A red mushroom with a tiny face",
  }))
    presets.append(
      btn(label, () => {
        brief.value = text;
        if (!name.value) name.value = label;
      }),
    );
  const controls = create("div", "row");
  const provider = $("engine").cloneNode(true);
  provider.id = "provider";
  provider.value = mode;
  function refresh() {
    explain.textContent =
      provider.value === "local"
        ? "Seven hand-drawn kits. Pick a subject and a color. Some details require Codex."
        : provider.value === "chat"
          ? "Use Claude Code or Codex over MCP, or copy a request and paste the JSON reply."
          : "Open-ended AI art direction using the local Codex CLI. Your prompt and preview go to your Codex account.";
    presets.hidden = provider.value !== "local";
  }
  provider.onchange = refresh;
  refresh();
  controls.append(n, provider);
  d.append(presets, controls, explain);
  const submit = btn(
    "Explore ideas",
    () => {
      if (!brief.value.trim()) {
        brief.focus();
        return;
      }
      if (provider.value === "ai" && !boot.token) {
        errorIn(
          d,
          "For direct Codex generation start Raster Studio.command. Here you can use Chat handoff or the Offline kit.",
        );
        return;
      }
      if (!chooseMode(provider.value)) return;
      const p = {
        name: name.value.trim() || brief.value.trim().slice(0, 36),
        brief: brief.value.trim(),
        n: Number(n.value),
        versions: [],
        head: -1,
      };
      generate(p, 0, "", true);
    },
    "primary",
  );
  submit.append(icon("arrow"));
  d.append(submit);
  brief.focus();
}
function download(name, content, type) {
  const a = create("a");
  const url = URL.createObjectURL(new Blob([content], { type }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function exportsMenu() {
  const d = dialog("Export " + project.name);
  const stem = project.name.replace(/[^a-z0-9_-]+/gi, "-") || "sprite";
  const json = (file, data) => download(stem + file, JSON.stringify(data, null, 2), "application/json");
  const png = (file, c) => c.toBlob((b) => download(stem + file, b, "image/png"));
  d.append(
    create(
      "p",
      "",
      "Exports use all layers. Back up the complete project to keep every branch and idea.",
    ),
  );
  if (art) {
    for (const [title, note, action] of [
      [
        "Aseprite",
        "Editable layers and timing",
        () => download(stem + ".aseprite", aseFile(art), "application/octet-stream"),
      ],
      ["PNG", "Current frame at native size", () => png(".png", thumb(art, frame))],
      ["Animated GIF", "Loop at native size", () => download(stem + ".gif", gifFile(art), "image/gif")],
      ["Sprite sheet", "One row, transparent PNG", () => png("-sheet.png", sheet(art))],
      ["Sheet metadata", "Frame positions and timing", () => json("-sheet.json", timings(art))],
      ["Sprite JSON", "Continue with the Raster skill", () => json(".json", art)],
    ]) {
      if (art.frames.length === 1 && ["Animated GIF", "Sprite sheet", "Sheet metadata"].includes(title))
        continue;
      d.append(rowButton(title, note, null, action));
    }
  }
  clipExports(d, stem, json, png);
  d.append(
    rowButton("Project backup", "All revisions · Raster Studio JSON", null, () =>
      json("-project.json", { astra: 1, project }),
    ),
  );
}
async function load(file) {
  if (!file) return;
  try {
    check(file.size < 12000000, "Choose a file under 12 MB.");
    let a;
    if (file.name.toLowerCase().endsWith(".png")) {
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        a = importPNG(image);
      } finally {
        URL.revokeObjectURL(url);
      }
    } else {
      const data = JSON.parse(await file.text());
      if (data.astra === 1) {
        const p = data.project;
        check(
          typeof p.name === "string" &&
            typeof p.brief === "string" &&
            p.versions[p.head] &&
            [16, 24, 32, 48, 64].includes(p.n),
          "Invalid studio project.",
        );
        p.versions.forEach((v, i) => {
          check(
            Number.isInteger(v.stage) &&
              steps[v.stage] &&
              typeof v.title === "string" &&
              typeof v.note === "string" &&
              Number.isInteger(v.group) &&
              v.group <= i &&
              (v.parent === null || (Number.isInteger(v.parent) && v.parent < i)),
            "Invalid revision.",
          );
          if (v.stage > 0) validate(v.art);
          if (v.motion) {
            const m = v.motion;
            check(
              v.stage === 4 &&
                Number.isInteger(m.id) &&
                m.id >= 0 &&
                m.id <= i &&
                Number.isInteger(m.source) &&
                m.source >= 0 &&
                m.source < i &&
                Number.isInteger(m.frame) &&
                p.versions[m.source].art?.frames?.[m.frame] &&
                Number.isInteger(m.phase) &&
                motionNames[m.phase] &&
                Object.hasOwn(moves, m.kind) &&
                (m.phase !== 0 || ([8, 12, 16].includes(m.count) && v.art.frames.length === 4)),
              "Invalid animation source or motion stage.",
            );
          }
        });
        if (p.clips !== undefined)
          check(
            Array.isArray(p.clips) &&
              p.clips.every(
                (c) =>
                  typeof c.name === "string" &&
                  c.name.length <= 50 &&
                  Number.isInteger(c.id) &&
                  p.versions[c.id]?.art?.frames.length > 1,
              ),
            "Invalid clip list.",
          );
        newProject(p);
        return;
      }
      a = validate(data);
    }
    newProject({
      name: file.name.replace(/\.[^.]+$/, ""),
      brief: "Imported from " + file.name,
      n: 32,
      head: 0,
      versions: [
        {
          stage: 3,
          title: "Imported artwork",
          note: "Select a layer to edit, or describe a change.",
          art: a,
          manual: true,
          group: 0,
          parent: null,
        },
      ],
    });
  } catch (e) {
    message(e.message);
  }
}
$("file").onchange = async (e) => {
  await load(e.target.files[0]);
  e.target.value = "";
};
$("load").onclick = () => $("file").click();
$("project").onclick = () => {
  const d = dialog("Your sprites");
  state.projects.forEach((p, i) => {
    const v = p.versions[p.head];
    d.append(
      rowButton(
        p.name,
        steps[v.stage] + " · " + p.versions.length + " revisions",
        v.art,
        () => {
          state.index = i;
          $("modal").close();
          tab = "direction";
          $("feedback").value = "";
          visit(p.head);
        },
        i === state.index,
      ),
    );
  });
  d.append(btn("New sprite", start, "primary"));
};
$("new").onclick = start;
$("animate").onclick = animateDialog;
$("export").onclick = exportsMenu;
$("engine").onchange = (e) => chooseMode(e.target.value);
$("help").onclick = () => {
  const d = dialog("Drawing with Raster");
  for (const [name, desc] of [
    [
      "Offline kit",
      "Seven illustrated subjects, color shifts, mirroring and simple motion. After a manual edit, advancing preserves your pixels.",
    ],
    [
      "Codex",
      "Use the local launcher for open briefs, custom changes and visual review. Submitting a request uses your signed-in account.",
    ],
    [
      "Chat handoff",
      "Copy a drawing request into your current Codex conversation and paste the JSON reply.",
    ],
    [
      "Editing",
      "V moves the view. M selects a rectangle for feedback only. Escape clears it. B draws, E erases, I samples and F fills the active layer. G toggles the grid. Space plays. Undo moves to the parent.",
    ],
    [
      "Motion",
      "A starts from the displayed frame. Left/Right or comma/period step through the loop. Home/End jump to the ends. Drag the scrubber to pause and seek. Clips saves named versions for tagged export.",
    ],
    [
      "Saving",
      "Edits become revisions in browser storage. Use Export → Project backup for a portable file.",
    ],
  ])
    d.append(create("h3", "", name), create("p", "", desc));
};
$("ask").onsubmit = (e) => {
  e.preventDefault();
  const request = $("feedback").value.trim();
  if (request) generate(project, version.stage, request);
  else $("feedback").focus();
};
$("feedback").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $("ask").requestSubmit();
  }
};
$("next").onclick = () => {
  if (version.motion?.phase < 3) {
    try {
      nextMotion();
    } catch (e) {
      message(e.message);
    }
    return;
  }
  if (version.stage === 4) {
    if (version.approved) exportsMenu();
    else {
      commit(art, "Approved for delivery.", { force: true, approved: true });
      exportsMenu();
    }
  } else generate(project, version.stage + 1);
};
document.querySelectorAll("[data-tab]").forEach(
  (b) =>
    (b.onclick = () => {
      changeTab(b.dataset.tab);
    }),
);
$("play").onclick = () => (playing ? stop() : play());
$("slide").oninput = () => draw();
$("previous").onchange = () => {
  compareID = Number($("previous").value);
  draw();
};
for (const name of ["lines", "sil", "compare", "onion"])
  $(name).onclick = () => {
    flags[name] = !flags[name];
    tools();
    draw();
  };
$("backdrop").onclick = () => {
  const list = ["grid", "light", "ink", "sky"];
  $("scene").dataset.bg = list[(list.indexOf($("scene").dataset.bg) + 1) % list.length];
  draw();
};
$("fit").onclick = fit;
$("less").onclick = () => zoomBy(-1);
$("more").onclick = () => zoomBy(1);
let wheelDistance = 0,
  lastWheel = 0;
$("overlay").addEventListener(
  "wheel",
  (e) => {
    if (!art || stroke || e.ctrlKey || e.metaKey || !e.deltaY) return;
    e.preventDefault();
    if (e.timeStamp - lastWheel > 180 || Math.sign(wheelDistance) !== Math.sign(e.deltaY))
      wheelDistance = 0;
    lastWheel = e.timeStamp;
    wheelDistance += e.deltaY;
    if (e.deltaMode || Math.abs(wheelDistance) >= 40) {
      zoomBy(-Math.sign(e.deltaY), e);
      wheelDistance = 0;
    }
  },
  { passive: false },
);
$("overlay").oncontextmenu = (e) => e.preventDefault();
$("ms").onfocus = stop;
$("ms").onchange = () => {
  const ms = Number($("ms").value);
  if (!Number.isInteger(ms) || ms < 10 || ms > 65530 || ms % 10) {
    message("Choose a multiple of 10 ms.");
    frameStatus();
    return;
  }
  const a = copy(art);
  a.frames[frame].ms = ms;
  stop();
  commit(a, "Adjusted frame " + (frame + 1) + " to " + ms + " ms.");
};
$("duplicate").onclick = () => {
  const a = copy(art);
  a.frames.splice(frame, 0, copy(a.frames[frame]));
  frame++;
  commit(a, "Duplicated a frame.");
};
$("remove").onclick = () => {
  const a = copy(art);
  a.frames.splice(frame, 1);
  commit(a, "Removed frame " + (frame + 1) + ".");
};
$("color").onchange = () => {
  const a = copy(art);
  a.palette[color - 1] = $("color").value.slice(1);
  commit(a, "Adjusted swatch " + keys[color] + " across all frames.");
};
$("addColor").onclick = () => {
  const a = copy(art);
  color = a.palette.push("ffffff");
  commit(a, "Added a palette color.");
  $("color").click();
};
function pos(e) {
  const r = $("overlay").getBoundingClientRect();
  return [Math.floor((e.clientX - r.left) / zoom), Math.floor((e.clientY - r.top) / zoom)];
}
$("overlay").onpointerdown = (e) => {
  if (stroke || layerDrag || !art || e.button > 2) return;
  e.preventDefault?.();
  $("overlay").focus({ preventScroll: true });
  const [x, y] = pos(e);
  const currentTool = e.button === 2 ? "eraser" : e.button === 1 ? "pan" : tool;
  if (currentTool === "pick" || e.altKey) return pickPixel(x, y, e.altKey);
  if (currentTool === "select") {
    stroke = { select: [x, y], previous: selection };
    selection = [x, y, x, y];
    draw();
  } else if (currentTool === "pan") stroke = { start: [e.clientX, e.clientY], offset };
  else {
    if (!canDraw()) return;
    stop();
    const a = copy(art);
    const g = grid(...art.size, a.frames[frame].layers[layer]);
    const c = currentTool === "eraser" ? "." : keys[color];
    if (currentTool === "fill") g.fill(x, y, c);
    else g.at(x, y, c);
    stroke = { a, g, c, x, y, straight: e.shiftKey, tool: currentTool, layer, frame };
    a.frames[frame].layers[layer] = g.rows();
    draw(a);
  }
  $("overlay").setPointerCapture(e.pointerId);
};
$("overlay").onpointermove = (e) => {
  const [x, y] = pos(e);
  if (!stroke) {
    $("coords").textContent = art.size.join(" × ") + " px  ·  " + x + ", " + y + "  ·  " + layer;
    return;
  }
  if (stroke.select) {
    const [a, b] = stroke.select;
    const xx = Math.min(art.size[0] - 1, Math.max(x, 0)),
      yy = Math.min(art.size[1] - 1, Math.max(y, 0));
    selection = [Math.min(a, xx), Math.min(b, yy), Math.max(a, xx), Math.max(b, yy)];
    draw();
    return;
  }
  if (stroke.start) {
    offset = [e.clientX, e.clientY].map((v, i) => stroke.offset[i] + v - stroke.start[i]);
    display();
    return;
  }
  if (stroke.tool === "fill") return;
  if (stroke.straight) stroke.g = grid(...art.size, art.frames[stroke.frame].layers[stroke.layer]);
  stroke.g.line(stroke.x, stroke.y, x, y, stroke.c);
  if (!stroke.straight) {
    stroke.x = x;
    stroke.y = y;
  }
  stroke.a.frames[stroke.frame].layers[stroke.layer] = stroke.g.rows();
  draw(stroke.a);
};
$("overlay").onpointerup = () => {
  const s = stroke;
  stroke = null;
  if (s?.select) {
    selectionStatus();
    $("feedback").focus();
    return;
  }
  if (s?.a)
    commit(s.a, "Edited " + s.layer + " on frame " + (s.frame + 1) + " with the " + s.tool + ".");
};
$("overlay").onlostpointercapture = $("overlay").onpointercancel = () => {
  if (stroke?.select) selection = stroke.previous;
  stroke = null;
  draw();
};
$("overlay").onpointerleave = () => {
  if (art) $("coords").textContent = art.size.join(" × ") + " px  ·  " + layer;
};
window.addEventListener("keydown", shortcut);
window.addEventListener("blur", cancelLayerDrag);
$("saveClip").onclick = updateClip;
$("saveAsClip").onclick = saveClipAs;
$("shortcuts").onclick = showCommands;
window.addEventListener("resize", fit);
choose(state.projects[state.index].head, true);
