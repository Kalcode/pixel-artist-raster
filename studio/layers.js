// The file format stores layers back to front. The list uses visual order.
const locked = new Set();
let soloState = null,
  layerDrag = null;
function stack() {
  return Object.keys(art.frames[0].layers).reverse();
}
function layerReset() {
  cancelLayerDrag();
  soloState = null;
  locked.clear();
  hidden.clear();
}
function layerFocus(control = "pick") {
  const el = document.querySelector(".layerRow.active");
  if (!el) return;
  el.scrollIntoView?.({ block: "nearest" });
  if (control) el.querySelector("." + control)?.focus({ preventScroll: true });
}
function selectLayer(name, focus = false) {
  if (!name) return;
  layer = name;
  if (soloState) {
    soloState.name = name;
    hidden = new Set(stack().filter((n) => n !== name));
  }
  if (tool === "pan") setTool("pencil");
  else stop();
  display();
  const names = stack();
  document.querySelectorAll(".layerRow").forEach((row, i) => {
    const n = names[i],
      active = n === name;
    row.classList.toggle("active", active);
    row.querySelector(".pick").setAttribute("aria-pressed", String(active));
    if (soloState) updateEye(row.querySelector(".eye"), n);
  });
  const buttons = document.querySelectorAll(".layerHead button");
  for (const button of buttons) {
    if (button.dataset.action === "arrowup") button.disabled = names[0] === name;
    if (button.dataset.action === "lower") button.disabled = names.at(-1) === name;
    if (button.dataset.action === "trash") button.disabled = names.length === 1 || locked.has(name);
  }
  layerFocus(focus ? "pick" : null);
}
function toggleVisible(name = layer, solo = false) {
  if (solo) {
    if (soloState?.name === name) {
      hidden = soloState.previous;
      soloState = null;
    } else {
      soloState = { name, previous: soloState?.previous || new Set(hidden) };
      hidden = new Set(stack().filter((n) => n !== name));
    }
  } else {
    soloState = null;
    if (hidden.has(name)) hidden.delete(name);
    else hidden.add(name);
  }
  draw();
  panel();
  if (solo)
    message(
      soloState
        ? "Solo · " + name + " · Shift-click again to restore"
        : "Previous visibility restored.",
    );
}
function toggleLock(name = layer) {
  if (locked.has(name)) locked.delete(name);
  else locked.add(name);
  panel();
  message(name + (locked.has(name) ? " locked for drawing" : " unlocked"));
}
function changeStack(names, note, { source = {}, active = layer } = {}) {
  const a = copy(art);
  const order = names.slice().reverse();
  for (const f of a.frames) {
    const before = f.layers;
    f.layers = Object.fromEntries(
      order.map((n) => {
        const key = Object.hasOwn(source, n) ? source[n] : n;
        return [n, key === null ? Array(a.size[1]).fill(".".repeat(a.size[0])) : before[key]];
      }),
    );
  }
  validate(a);
  if (Object.keys(a.frames[0].layers).some((n, i) => order[i] !== n)) {
    message("Rename numeric layers before moving them.");
    return;
  }
  layer = active;
  if (soloState) {
    hidden = soloState.previous;
    soloState = null;
  }
  tab = "layers";
  const extra = {};
  if (version.motion?.phase === 0) {
    const motion = version.motion;
    // Track the original moving cel even through duplicate, rename and reorder.
    const layerSources = Object.fromEntries(
      names.map((n) => {
        const key = Object.hasOwn(source, n) ? source[n] : n;
        return [
          n,
          key !== null && Object.hasOwn(motion.layerSources || {}, key)
            ? motion.layerSources[key]
            : key,
        ];
      }),
    );
    extra.motion = { ...motion, layerSources };
  }
  commit(a, note, extra);
  layerFocus();
  message(note);
}
function reorderLayer(name, to) {
  const names = stack(),
    from = names.indexOf(name);
  if (from < 0 || from === to || to < 0 || to >= names.length) return;
  names.splice(from, 1);
  names.splice(to, 0, name);
  changeStack(names, "Moved " + name + " to position " + (to + 1) + " of " + names.length + ".", {
    active: name,
  });
}
function moveLayer(direction) {
  reorderLayer(layer, stack().indexOf(layer) + direction);
}
function addLayer(duplicate = false) {
  const names = stack();
  if (names.length >= 32) return message("This sprite already has 32 layers.");
  let name = duplicate ? layer.slice(0, 52) + " copy" : "Layer" + (names.length + 1);
  const stem = name;
  for (let i = 2; names.includes(name); i++) name = stem + " " + i;
  names.splice(names.indexOf(layer), 0, name);
  locked.delete(name);
  hidden.delete(name);
  changeStack(names, (duplicate ? "Duplicated " + layer + " as " : "Added ") + name + ".", {
    active: name,
    source: { [name]: duplicate ? layer : null },
  });
  setTool("pencil");
}
function renameLayer(name = layer) {
  stop();
  const d = dialog("Rename layer");
  const input = create("input");
  input.id = "renameLayer";
  input.type = "text";
  input.maxLength = 64;
  input.value = name;
  field(d, "Layer name", input);
  const apply = btn(
    "Rename",
    () => {
      const next = input.value.trim();
      if (next === name) {
        $("modal").close();
        return;
      }
      if (
        !next ||
        ["constructor", "prototype", "__proto__"].includes(next) ||
        /^(0|[1-9]\d*)$/.test(next)
      )
        return errorIn(d, "Choose a name that includes a letter or symbol.");
      if (stack().includes(next)) return errorIn(d, "A layer already has that name.");
      for (const set of [locked, hidden, soloState?.previous].filter(Boolean)) {
        set.delete(next);
        if (set.delete(name)) set.add(next);
      }
      $("modal").close();
      changeStack(
        stack().map((n) => (n === name ? next : n)),
        "Renamed " + name + " to " + next + ".",
        { active: next, source: { [next]: name } },
      );
    },
    "primary",
  );
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) apply.click();
  };
  d.append(apply);
  input.select();
}
function deleteLayer() {
  const names = stack();
  if (names.length === 1) return message("Keep at least one layer.");
  if (locked.has(layer)) return message("Unlock this layer first.");
  stop();
  const d = dialog("Delete " + layer + "?");
  d.append(
    create(
      "p",
      "",
      "Remove this layer from all " +
        art.frames.length +
        " frames. Undo restores the previous revision.",
    ),
    btn(
      "Delete layer",
      () => {
        $("modal").close();
        const i = names.indexOf(layer);
        names.splice(i, 1);
        changeStack(names, "Deleted " + layer + ".", { active: names[Math.min(i, names.length - 1)] });
      },
      "primary",
    ),
  );
}
function cancelLayerDrag() {
  if (!layerDrag) return;
  cancelAnimationFrameIfNeeded();
  layerDrag.row.draggable = true;
  layerDrag.row.classList.remove("dragging");
  layerDrag = null;
  document
    .querySelectorAll(".dropBefore,.dropAfter")
    .forEach((n) => n.classList.remove("dropBefore", "dropAfter"));
}
function cancelAnimationFrameIfNeeded() {
  if (layerDrag?.raf) window.cancelAnimationFrame(layerDrag.raf);
}
function dragLayerTo(y) {
  const drag = layerDrag;
  const rows = [...drag.list.children];
  drag.y = y;
  let slot = rows.findIndex((el) => {
    const r = el.getBoundingClientRect();
    return y < r.top + r.height / 2;
  });
  if (slot < 0) slot = rows.length;
  drag.to = slot - (slot > drag.from ? 1 : 0);
  rows.forEach((el, i) => {
    el.classList.toggle("dropBefore", drag.to !== drag.from && i === slot);
    el.classList.toggle("dropAfter", drag.to !== drag.from && slot === rows.length && i === slot - 1);
  });
  const box = $("panel"),
    r = box.getBoundingClientRect();
  const speed = y < r.top + 64 ? -9 : y > r.bottom - 28 ? 9 : 0;
  cancelAnimationFrameIfNeeded();
  if (speed && window.requestAnimationFrame)
    drag.raf = requestAnimationFrame(() => {
      if (drag !== layerDrag) return;
      const old = box.scrollTop;
      box.scrollTop += speed;
      if (old !== box.scrollTop) dragLayerTo(drag.y);
    });
}
function finishLayerDrag() {
  const drag = layerDrag;
  if (!drag) return;
  cancelLayerDrag();
  if (drag.from !== drag.to) reorderLayer(drag.name, drag.to);
}
function wireLayerDrag(row, handle, name, index) {
  const start = () => {
    cancelLayerDrag();
    stop();
    layerDrag = { name, from: index, to: index, list: row.parentElement, row };
    row.classList.add("dragging");
  };
  // Native mouse drag on the row. Pointer capture on the grip also serves touch and pen.
  row.draggable = true;
  row.ondragstart = (e) => {
    if (stroke || layerDrag?.pointer != null) {
      e.preventDefault();
      return;
    }
    start();
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/x-astra-layer", name);
  };
  row.ondragend = cancelLayerDrag;
  handle.onpointerdown = (e) => {
    if (e.button !== 0 || stroke) return;
    e.preventDefault();
    start();
    row.draggable = false;
    layerDrag.pointer = e.pointerId;
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove = (e) => {
    if (layerDrag?.row === row && layerDrag.pointer === e.pointerId) dragLayerTo(e.clientY);
  };
  handle.onpointerup = (e) => {
    if (layerDrag?.row !== row || layerDrag.pointer !== e.pointerId) return;
    const box = $("panel").getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      return cancelLayerDrag();
    dragLayerTo(e.clientY);
    finishLayerDrag();
  };
  handle.onlostpointercapture = handle.onpointercancel = () => {
    if (layerDrag?.row === row) cancelLayerDrag();
  };
}
function updateLayerThumbs() {
  if (!art || tab !== "layers") return;
  const layers = art.frames[frame].layers;
  document.querySelectorAll(".layerRow canvas").forEach((c) => {
    const rows = layers[c.dataset.name];
    if (rows) paint(c, { ...art, frames: [{ layers: { Only: rows } }] });
  });
}
function updateEye(eye, n) {
  eye.title = (hidden.has(n) ? "Show " : "Hide ") + n + " · Shift-click to isolate";
  eye.setAttribute("aria-label", eye.title);
  eye.setAttribute("aria-pressed", String(!hidden.has(n)));
  eye.replaceChildren(icon(hidden.has(n) ? "hide" : "eye", 16));
  eye.closest(".layerRow")?.classList.toggle("muted", hidden.has(n));
}
function layerPanel(area) {
  const names = stack(),
    i = names.indexOf(layer);
  const head = create("div", "layerHead");
  head.append(create("strong", "", "Layers · " + names.length), create("span", "spacer"));
  const action = (label, symbol, fn, disabled = false) => {
    const b = btn("", fn, "plain");
    b.dataset.action = symbol;
    b.title = label;
    b.setAttribute("aria-label", label);
    b.append(icon(symbol, 16));
    b.disabled = disabled;
    head.append(b);
  };
  action("Raise layer (Shift + ])", "arrowup", () => moveLayer(-1), i === 0);
  action("Lower layer (Shift + [)", "lower", () => moveLayer(1), i === names.length - 1);
  action("Duplicate layer (Shift + D)", "copy", () => addLayer(true), names.length >= 32);
  action("Rename layer (R)", "pencil", () => renameLayer());
  action("Delete layer", "trash", deleteLayer, names.length === 1 || locked.has(layer));
  const list = create("div", "layerStack");
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", "Layers, front to back");
  list.ondragover = (e) => {
    if (layerDrag?.list === list) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      dragLayerTo(e.clientY);
    }
  };
  list.ondrop = (e) => {
    if (layerDrag?.list === list) {
      e.preventDefault();
      dragLayerTo(e.clientY);
      finishLayerDrag();
    }
  };
  names.forEach((n, index) => {
    const active = n === layer;
    const row = create("div", "layerRow" + (active ? " active" : "") + (hidden.has(n) ? " muted" : ""));
    const handle = create("span", "grip");
    handle.title = "Drag to reorder";
    handle.append(icon("grip", 16));
    const eye = btn("", (e) => toggleVisible(n, e.altKey || e.shiftKey), "plain eye");
    updateEye(eye, n);
    const lock = btn("", () => toggleLock(n), "plain lock");
    lock.title = (locked.has(n) ? "Unlock " : "Lock drawing on ") + n;
    lock.setAttribute("aria-label", lock.title);
    lock.setAttribute("aria-pressed", String(locked.has(n)));
    lock.append(icon(locked.has(n) ? "locked" : "unlocked", 15));
    const thumb = create("canvas");
    thumb.dataset.name = n;
    thumb.setAttribute("aria-hidden", "true");
    const pick = btn("", () => selectLayer(n, true), "plain pick");
    pick.append(thumb, create("span", "clip", n));
    pick.title = n + " · Double-click to rename";
    pick.setAttribute("aria-pressed", String(active));
    pick.ondblclick = () => renameLayer(n);
    row.append(handle, eye, pick, lock);
    list.append(row);
    wireLayerDrag(row, handle, n, index);
  });
  const add = btn("Add layer", () => addLayer(), "entry addLayer");
  add.prepend(icon("plus", 16));
  add.append(create("kbd", "", "Shift N"));
  add.disabled = names.length >= 32;
  area.append(
    head,
    list,
    add,
    create(
      "small",
      "layerHint",
      "Drag to reorder every frame. Shift-click an eye to isolate. Locks guard manual drawing. Exports include hidden layers.",
    ),
  );
  updateLayerThumbs();
}
