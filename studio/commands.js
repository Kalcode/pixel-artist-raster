// The menu and keyboard share one registry. Single-letter commands never run in text fields.
let lastColor = 1;
function chooseColor(index) {
  if (index < 1 || index > art.palette.length) return;
  if (color !== index) lastColor = color;
  color = index;
  palette();
  $("swatches").children[color - 1]?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  if (["pan", "pick", "eraser"].includes(tool)) setTool("pencil");
}
function zoomBy(delta, cursor) {
  if (!art) return;
  const next = Math.max(1, Math.min(Math.max(zoom, 64), zoom + delta));
  if (cursor) {
    const r = $("surface").getBoundingClientRect();
    const point = [cursor.clientX - r.left - r.width / 2, cursor.clientY - r.top - r.height / 2];
    offset = point.map((p, i) => Math.round(p - ((p - offset[i]) * next) / zoom));
  }
  zoom = next;
  display();
}
function changeTab(t) {
  tab = t;
  panel();
  if (t === "layers") layerFocus(null);
}
function nudge(dx, dy) {
  if (!canDraw()) return;
  const a = copy(art),
    [w, h] = art.size;
  const rows = a.frames[frame].layers[layer];
  if (
    (dx < 0 && rows.some((r) => r[0] !== ".")) ||
    (dx > 0 && rows.some((r) => r[w - 1] !== ".")) ||
    (dy < 0 && /[^.]/.test(rows[0])) ||
    (dy > 0 && /[^.]/.test(rows[h - 1]))
  ) {
    message("The layer would extend beyond the canvas.");
    return;
  }
  const g = grid(w, h);
  g.stamp(dx, dy, rows.join("/"));
  a.frames[frame].layers[layer] = g.rows();
  commit(a, "Moved " + layer + " one pixel in frame " + (frame + 1) + ".");
}
function canDraw() {
  if (locked.has(layer)) {
    message(layer + " is locked. Unlock it with K.");
    return false;
  }
  if (hidden.has(layer)) {
    message(layer + " is hidden. Show it with H.");
    return false;
  }
  return true;
}
function pickPixel(x, y, temporary = false) {
  const c = keys.indexOf(composite(art, frame, hidden)[y]?.[x]);
  if (c > 0) {
    const original = tool;
    chooseColor(c);
    if (temporary && tool !== original) setTool(original);
  }
}
function commandList() {
  const items = [];
  const command = (section, title, keys, execute, enabled = !!art, repeat = false) => {
    items.push({ section, title, keys: keys.split(" "), execute, enabled, repeat });
  };
  const click = (id) => () => $(id).click();
  const global = (title, key, fn) => command("Studio", title, key, fn, true);
  global("Search commands", "? mod+k", showCommands);
  global("Switch project", "p", click("project"));
  global("New sprite", "n", start);
  global("Import artwork", "mod+o", click("load"));
  if (art?.frames.length > 1) {
    global("Save clip", "mod+s", updateClip);
    global("Save as new clip", "mod+shift+s", saveClipAs);
  }
  global("Export and back up", art?.frames.length > 1 ? "mod+e" : "mod+s mod+e", exportsMenu);
  global("Focus art direction", "/", () => $("feedback").focus());
  for (const [t, k] of Object.entries({ direction: "d", layers: "l", clips: "c", history: "y" }))
    global("Show " + t, k, () => changeTab(t));
  command("Edit", "Undo", "mod+z", undo, version.parent != null && version.parent >= 0);
  command("Edit", "Redo", "mod+shift+z mod+y", forward, !!redo.length);
  for (const [name, key, title] of [
    ["pan", "v", "Pan canvas"],
    ["pencil", "b", "Pencil"],
    ["eraser", "e", "Eraser"],
    ["fill", "f", "Flood fill"],
    ["pick", "i", "Pick color"],
    ["select", "m", "Select feedback area"],
  ])
    command("Draw", title, key, () => setTool(name));
  command("Draw", "Clear feedback area", "escape", click("selection"), !!selection);
  command("Draw", "Swap last two colors", "x", () => chooseColor(lastColor));
  command(
    "Draw",
    "Previous swatch",
    ";",
    () => chooseColor(color > 1 ? color - 1 : art.palette.length),
    !!art,
    true,
  );
  command("Draw", "Next swatch", "'", () => chooseColor((color % art.palette.length) + 1), !!art, true);
  for (let n = 1; n <= 9; n++)
    command("Palette", "Swatch " + n, String(n), () => chooseColor(n), n <= art?.palette.length);
  const names = art ? stack() : [],
    i = names.indexOf(layer);
  const layerAction = (label, keys, fn, ok = !!art, repeat = false) =>
    command(
      "Layers",
      label,
      keys,
      () => {
        if (tab !== "layers") changeTab("layers");
        fn();
      },
      ok,
      repeat,
    );
  layerAction("Select above", "]", () => selectLayer(names[i - 1], true), i > 0, true);
  layerAction(
    "Select below",
    "[",
    () => selectLayer(names[i + 1], true),
    i >= 0 && i < names.length - 1,
    true,
  );
  layerAction("Raise layer", "shift+]", () => moveLayer(-1), i > 0);
  layerAction("Lower layer", "shift+[", () => moveLayer(1), i >= 0 && i < names.length - 1);
  layerAction("Show or hide layer", "h", () => toggleVisible());
  layerAction("Solo or restore", "shift+h", () => toggleVisible(layer, true));
  layerAction("Toggle drawing lock", "k", () => toggleLock());
  layerAction("Add layer", "shift+n", () => addLayer(), !!art && names.length < 32);
  layerAction("Duplicate layer", "shift+d", () => addLayer(true), !!art && names.length < 32);
  layerAction("Rename layer", "r", () => renameLayer());
  layerAction("Delete layer…", "shift+backspace", deleteLayer, names.length > 1 && !locked.has(layer));
  for (const [direction, dx, dy] of [
    ["left", -1, 0],
    ["right", 1, 0],
    ["up", 0, -1],
    ["down", 0, 1],
  ])
    command("Edit", "Nudge current layer " + direction, "shift+arrow" + direction, () => nudge(dx, dy));
  for (const [label, key, id] of [
    ["Zoom in", "=", "more"],
    ["Zoom out", "-", "less"],
    ["Fit view", "0", "fit"],
    ["Pixel grid", "g", "lines"],
    ["Silhouette", "s", "sil"],
    ["Backdrop", "t", "backdrop"],
    ["Compare versions", "w", "compare"],
    ["Onion skin", "o", "onion"],
  ])
    command("View", label, key, click(id), !!art && !$(id).disabled, id === "more" || id === "less");
  command("Animation", "Animate from frame", "a", animateDialog);
  const multi = art?.frames.length > 1;
  command("Animation", "Play or pause", "space", click("play"), multi);
  const jump = (n) => seek(n, $("frames").contains(document.activeElement));
  command("Animation", "Previous frame", "arrowleft ,", () => jump(frame - 1), multi, true);
  command("Animation", "Next frame", "arrowright .", () => jump(frame + 1), multi, true);
  command("Animation", "First frame", "home", () => jump(0), multi);
  command("Animation", "Last frame", "end", () => jump(art.frames.length - 1), multi);
  command(
    "Animation",
    "Duplicate frame",
    "shift+f",
    click("duplicate"),
    !!art && !$("duplicate").disabled,
  );
  command("Animation", "Remove frame", "shift+delete", click("remove"), !!art && !$("remove").disabled);
  return items;
}
function keyName(combo) {
  const labels = {
    mod: /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl",
    shift: "Shift",
    arrowup: "↑",
    arrowdown: "↓",
    arrowleft: "←",
    arrowright: "→",
    escape: "Esc",
    space: "Space",
    backspace: "Backspace",
    delete: "Delete",
    home: "Home",
    end: "End",
  };
  return combo
    .split("+")
    .map((k) => labels[k] || k.toUpperCase())
    .join(" ");
}
function showCommands() {
  stop();
  const root = dialog("Commands & shortcuts");
  const search = create("input");
  search.id = "findCommand";
  search.type = "search";
  search.placeholder = "Find a command or key…";
  search.setAttribute("aria-label", "Search commands");
  search.autocomplete = "off";
  const list = create("div", "commandList");
  const hint = create(
    "small",
    "commandHint",
    "Shift-drag for straight lines. Alt-click to sample. Right-drag to erase. Middle-drag to pan. Scroll to zoom.",
  );
  root.append(search, list, hint);
  let current, items;
  const all = commandList().filter((c) => c.execute !== showCommands);
  function highlight(next) {
    if (!items.length) return;
    current = (next + items.length) % items.length;
    items.forEach((b, i) => b.classList.toggle("highlighted", i === current));
    items[current].scrollIntoView?.({ block: "nearest" });
  }
  function refresh() {
    list.replaceChildren();
    items = [];
    const query = search.value.trim().toLowerCase().split(/\s+/);
    for (const group of new Set(all.map((a) => a.section))) {
      const entries = all.filter(
        (c) =>
          c.section === group &&
          query.every((word) =>
            (group + " " + c.title + " " + c.keys.join(" ") + " " + c.keys.map(keyName).join(" "))
              .toLowerCase()
              .includes(word),
          ),
      );
      if (!entries.length) continue;
      list.append(create("div", "eyebrow", group));
      for (const c of entries) {
        const b = btn(
          "",
          () => {
            $("modal").close();
            c.execute();
          },
          "commandItem",
        );
        b.disabled = !c.enabled;
        b.append(create("span", "", c.title), create("span", "spacer"));
        for (const k of c.keys) b.append(create("kbd", "", keyName(k)));
        list.append(b);
        if (c.enabled) items.push(b);
      }
    }
    if (!list.children.length) list.append(create("p", "", "No matching commands."));
    list.scrollTop = 0;
    highlight(0);
  }
  search.oninput = refresh;
  search.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      items[current]?.click();
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      highlight(current + (e.key === "ArrowUp" ? -1 : 1));
    }
  };
  refresh();
  search.focus();
}
function shortcut(e) {
  if (e.defaultPrevented || e.isComposing || e.altKey || $("modal").open || e.target.isContentEditable)
    return;
  if (layerDrag) {
    if (e.key === "Escape") cancelLayerDrag();
    return;
  }
  if (stroke) {
    if (e.key === "Escape") $("overlay").onpointercancel();
    return;
  }
  if (e.target !== $("scrub") && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === " " && e.target.tagName === "BUTTON" && !e.target.closest(".timeline")) return;
  const mapped = { " ": "space", "{": "[", "}": "]", "+": "=" };
  const key = mapped[e.key] || e.key.toLowerCase();
  const combo =
    (e.metaKey || e.ctrlKey ? "mod+" : "") +
    (e.shiftKey && !["?", "="].includes(key) ? "shift+" : "") +
    key;
  const action = commandList().find((c) => c.keys.includes(combo));
  if (!action) return;
  e.preventDefault();
  if (action.enabled && (!e.repeat || action.repeat)) action.execute();
}
