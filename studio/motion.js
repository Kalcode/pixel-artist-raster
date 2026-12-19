// Native-grid motion studies. Each loop starts at the exact selected drawing.
const motionNames = ["Keyframes", "In-betweens", "Timing", "Polish"];
const moves = {
  idle: ["Idle", "Plant the feet and lift the upper body. Keep the weight over the anchor.", 180],
  walk: ["Walk", "Alternate contact and passing poses with a small rise.", 110],
  run: ["Run", "Longer steps, a flight phase and a quicker return.", 70],
  attack: ["Attack", "Anticipate, strike left, then recover. The first pose stays at rest.", 100],
  float: ["Float", "Lift the whole sprite and settle back down.", 150],
  custom: ["Custom", "Describe the action for Codex or chat handoff.", 120],
};
function poseMotion(base, config, index, count) {
  const { kind, amount, locks = [], ms } = config;
  const [w, h] = base.size;
  const f = copy(base.frames[0]);
  f.ms = ms;
  if (index === 0) return f;
  const phase = index / count,
    theta = 2 * Math.PI * phase;
  const bob = (t) => (1 - Math.cos(t)) / 2;
  const stride = kind === "walk" || kind === "run";
  const dash = kind === "run";
  const center = base.anchor[0];
  // Bound the whole moving group together. A near-edge antenna must not drift
  // away from the body when one layer reaches the top of the canvas.
  const active = Object.entries(f.layers).filter(([name]) => !locks.includes(name));
  let top = h,
    bottom = -1,
    left = w,
    right = -1;
  for (const [, rows] of active)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (rows[y][x] !== ".") {
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
  if (bottom < 0) return f;
  const clamp = (n, l, r) => Math.max(l, Math.min(r, n));
  const span = Math.max(2, Math.round((bottom - top + 1) * 0.2));
  const split = Math.max(top, bottom - span);
  const pattern = [0, 0.6, 1, 0.35, -1, -0.8, -0.3, -0.1, 0];
  const beat = phase * 8,
    at = Math.floor(beat);
  const attack = amount * 2 * (pattern[at] + (pattern[at + 1] - pattern[at]) * (beat - at));
  const dx = kind === "attack" ? clamp(Math.round(attack), -left, w - right - 1) : 0;
  const rise =
    kind === "float"
      ? 2 * amount * bob(theta)
      : kind === "attack"
        ? phase < 0.5
          ? -amount * bob(theta * 2)
          : 0
        : stride
          ? amount * (dash ? 1.5 : 0.7) * bob(theta * 2)
          : amount * bob(theta);
  const dy = clamp(-Math.round(rise), -top, Math.min(h - bottom - 1, span - 1));
  for (const [name, rows] of active) {
    const g = grid(w, h);
    // A floating prop is one rigid object. The planted motions bend only the
    // last fifth of the drawing. Sample backwards to avoid cracks on extension.
    if (kind === "float") {
      g.stamp(dx, dy, rows.join("/"));
    } else {
      const arm = /arm|hand|claw|weapon/i.test(name);
      let armX = dx;
      if (arm && stride) {
        let l = w,
          r = -1;
        rows.forEach((row) =>
          [...row].forEach((c, x) => {
            if (c !== ".") {
              l = Math.min(l, x);
              r = Math.max(r, x);
            }
          }),
        );
        armX = clamp(Math.round((r < center ? 1 : -1) * Math.sin(theta) * amount), -l, w - 1 - r);
      }
      const torsoEnd = split + dy;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let sx = x - armX,
            sy = y - dy;
          if (!arm && y > torsoEnd) {
            const side = x < center ? -1 : 1;
            const lift = stride
              ? Math.round(
                  (dash ? amount * bob(2 * theta) : 0) + Math.max(0, side * Math.sin(theta)) * amount,
                )
              : 0;
            const footY = Math.max(torsoEnd + 1, bottom - lift);
            if (y > footY) continue;
            const t = (y - torsoEnd) / (footY - torsoEnd);
            sy = split + Math.max(1, Math.round((bottom - split) * t));
            const reach = stride ? side * Math.sin(theta) * amount * (dash ? 1.5 : 1) : 0;
            sx = x - clamp(Math.round(dx * (1 - t) + reach * t), -left, w - right - 1);
          }
          if (rows[sy]?.[sx] && rows[sy][sx] !== ".") g.at(x, y, rows[sy][sx]);
        }
    }
    f.layers[name] = g.rows();
  }
  return f;
}
function motionStudy(source, config, count) {
  const result = { ...source, frames: range(count).map((i) => poseMotion(source, config, i, count)) };
  return validate(result);
}
function motionStart(kind, amount = 1, count = 8, ms = moves[kind]?.[2], locks = []) {
  check(art && moves[kind] && kind !== "custom", "Choose an action with a sprite selected.");
  check(
    [8, 12, 16].includes(count) &&
      [1, 2, 3].includes(amount) &&
      Number.isInteger(ms) &&
      ms >= 30 &&
      ms <= 1000 &&
      ms % 10 === 0,
    "Invalid motion settings.",
  );
  check(
    Array.isArray(locks) && locks.every((n) => Object.hasOwn(art.frames[frame].layers, n)),
    "Unknown pinned layer.",
  );
  const config = {
    kind,
    amount,
    count,
    ms,
    locks,
    source: project.head,
    frame,
    phase: 0,
    id: project.versions.length,
  };
  const base = { ...art, frames: [art.frames[frame]] };
  const draft = motionStudy(base, config, 4);
  check(
    draft.frames.some((f) => JSON.stringify(f.layers) !== JSON.stringify(draft.frames[0].layers)),
    "No room to move. Unpin a layer, choose another motion or leave a margin around the art.",
  );
  saveMotion(
    draft,
    config,
    "Check the four key poses. Edit any frame before filling the gaps. " + moves[kind][1],
  );
}
function saveMotion(a, m, note) {
  const title = moves[m.kind][0] + " · " + motionNames[m.phase];
  const next = { art: validate(a), motion: m, stage: 4, title, note, manual: true };
  if (m.phase === 0) project.activeClip = null;
  addOptions(project, [next]);
  redo = [];
  tab = "direction";
  $("modal").close();
  choose(project.head, true);
}
function nextMotion() {
  const m = copy(version.motion);
  const a = copy(art);
  if (m.phase === 0) {
    check(
      a.frames.length === 4,
      "Keep four key poses for this step. Undo frame additions or removals first.",
    );
    const original = project.versions[m.source].art;
    const base = { ...original, frames: [original.frames[m.frame]] };
    const keys = a.frames;
    const generated = motionStudy(base, m, m.count);
    const interval = m.count / 4;
    a.frames = generated.frames.map((f, i) => {
      const k = Math.floor(i / interval);
      if (i % interval === 0) return keys[k];
      // Propagate any local corrections relative to the closest key.
      const nearest = Math.round(i / interval) % 4;
      const reference = generated.frames[nearest * interval];
      const edited = keys[nearest];
      const layers = {};
      for (const [name, rows] of Object.entries(edited.layers)) {
        const source = Object.hasOwn(m.layerSources || {}, name) ? m.layerSources[name] : name;
        const before = source === null ? null : reference.layers[source];
        if (!before) {
          layers[name] = rows;
          continue;
        }
        layers[name] = rows.map((row, y) =>
          [...row].map((c, x) => (c === before[y][x] ? f.layers[source][y][x] : c)).join(""),
        );
      }
      return { ...f, layers };
    });
    m.phase = 1;
    saveMotion(
      a,
      m,
      "Scrub between the key poses. Watch for popping edges and check the planted pixels with onion skin.",
    );
  } else if (m.phase === 1) {
    m.phase = 2;
    a.frames.forEach((f, i) => {
      if (f.ms !== m.ms) return;
      const ratio =
        m.kind === "attack"
          ? i === 0
            ? 2
            : i === m.count / 2
              ? 1.7
              : 0.85
          : m.kind === "idle"
            ? i === 0
              ? 2.4
              : i === m.count / 2
                ? 1.5
                : 1
            : 1;
      f.ms = Math.round((m.ms * ratio) / 10) * 10;
    });
    saveMotion(
      a,
      m,
      "Adjust the hold on each pose in milliseconds. The speed menu affects preview only.",
    );
  } else if (m.phase === 2) {
    m.phase = 3;
    const loop = inspect(a, 0);
    const peak = Math.max(...a.frames.map((_, i) => inspect(a, i).changed));
    saveMotion(
      a,
      m,
      "Loop check · " +
        loop.changed +
        " pixels change across the seam. The largest step changes " +
        peak +
        ". Check the transition and fix stray pixels before approval.",
    );
    stop();
    seek(0);
  }
}
function motionNav(m) {
  const nav = $("steps");
  nav.replaceChildren();
  nav.append(
    btn(
      "← Sprite",
      () => {
        visit(m.source);
        seek(m.frame);
      },
      "visited",
    ),
  );
  motionNames.forEach((title, i) => {
    const id = project.versions.findLastIndex((v) => v.motion?.id === m.id && v.motion.phase === i);
    const b = btn(title, () => visit(id), i === m.phase ? "active" : id >= 0 ? "visited" : "");
    b.disabled = id < 0;
    b.prepend(create("strong", "", i + 1));
    nav.append(create("span", "link"), b);
  });
  if (m.phase < 3) {
    $("next").textContent = ["Fill in-betweens", "Set timing", "Review loop"][m.phase];
    $("next").append(icon("arrow"));
  }
}
function animateDialog() {
  if (!art) return;
  stop();
  const d = dialog("Animate " + project.name);
  const chosen = frame;
  const label = create(
    "p",
    "",
    "Start from frame " + (chosen + 1) + ". Your original stays in History.",
  );
  const options = create("div", "motionKinds");
  const note = create("p", "motionNote");
  const settings = create("div", "row motionSettings");
  const count = create("select");
  count.id = "poseCount";
  for (const n of [8, 12, 16]) count.add(new Option(n + " frames", n));
  const delay = create("select");
  delay.id = "poseDelay";
  for (const n of [50, 70, 90, 100, 110, 120, 150, 180, 220, 300]) delay.add(new Option(n + " ms", n));
  settings.append(count, delay);
  const custom = create("textarea");
  custom.id = "customMotion";
  custom.rows = 3;
  custom.placeholder = "An eager hop followed by a slow blink…";
  const previews = create("div", "motionCards");
  const pins = create("div", "chips");
  const lockLabel = create("div", "eyebrow", "Pin layers");
  const error = create("div");
  error.id = "motionError";
  let kind = "idle",
    amount = 1,
    previewTimer,
    locks = [];
  const apply = btn(
    "Create keyframes",
    () => {
      error.textContent = "";
      try {
        if (kind === "custom") {
          check(custom.value.trim(), "Describe the motion.");
          const prompt =
            "Animate the supplied still as a " +
            count.value +
            " frame loop. Start with the original pixels in frame one. Use " +
            delay.value +
            " ms as a baseline. " +
            custom.value.trim();
          const source = { ...art, frames: [art.frames[chosen]] };
          generate(project, 4, prompt, false, source);
        } else motionStart(kind, amount, Number(count.value), Number(delay.value), locks);
      } catch (e) {
        error.textContent = e.message;
      }
    },
    "primary",
  );
  apply.id = "createMotion";
  function variations() {
    clearTimeout(previewTimer);
    previews.replaceChildren();
    error.textContent = "";
    note.textContent = moves[kind][1];
    custom.hidden = kind !== "custom";
    pins.hidden = lockLabel.hidden = previews.hidden = kind === "custom";
    apply.textContent =
      kind === "custom"
        ? mode === "ai"
          ? "Generate with Codex"
          : "Create chat request"
        : "Create keyframes";
    [...options.children].forEach((b) => b.classList.toggle("active", b.dataset.kind === kind));
    if (kind === "custom") return;
    const src = { ...art, frames: [art.frames[chosen]] };
    const drawn = [];
    for (let i = 1; i <= 3; i++) {
      const a = motionStudy(
        src,
        { kind, amount: i, locks, ms: Number(delay.value) },
        Number(count.value),
      );
      const b = btn(
        "",
        () => {
          amount = i;
          [...previews.children].forEach((c, j) => c.classList.toggle("active", j === i - 1));
        },
        i === amount ? "active" : "",
      );
      const c = thumb(a, Math.floor(a.frames.length / 2));
      b.append(c, create("small", "", ["Subtle", "Lively", "Bold"][i - 1]));
      previews.append(b);
      drawn.push([a, c]);
    }
    let t = 0;
    function tick() {
      if (!$("modal").open || !previews.isConnected) return;
      for (const [a, c] of drawn) paint(c, a, t);
      t++;
      previewTimer = setTimeout(tick, Number(delay.value));
    }
    if (motionOK) tick();
  }
  for (const [id, [title]] of Object.entries(moves)) {
    const b = btn(title, () => {
      kind = id;
      delay.value = moves[id][2];
      variations();
    });
    b.dataset.kind = id;
    options.append(b);
  }
  for (const name of Object.keys(art.frames[chosen].layers)) {
    const b = btn(name, () => {
      locks = locks.includes(name) ? locks.filter((n) => n !== name) : [...locks, name];
      b.classList.toggle("active", locks.includes(name));
      variations();
    });
    pins.append(b);
  }
  delay.value = moves.idle[2];
  count.onchange = delay.onchange = variations;
  d.append(label, options, note, previews, custom, settings, lockLabel, pins, error, apply);
  variations();
}

function retime(action) {
  stop();
  const next = copy(art),
    duration = next.frames.reduce((a, b) => a + b.ms, 0);
  const snap = (ms) => Math.max(10, Math.min(65530, Math.round(ms / 10) * 10));
  if (action === "Even") {
    const units = duration / 10,
      n = next.frames.length;
    next.frames.forEach((f, i) => (f.ms = 10 * (Math.floor(units / n) + (i < units % n ? 1 : 0))));
  } else if (action === "Hold ×2") {
    next.frames[frame].ms = snap(next.frames[frame].ms * 2);
  } else if (action === "Shorten") {
    next.frames[frame].ms = snap(next.frames[frame].ms / 2);
  } else {
    const multiplier = action === "Slower" ? 1.25 : 0.8;
    next.frames.forEach((f) => (f.ms = snap(f.ms * multiplier)));
  }
  commit(
    next,
    "Timing · " +
      action +
      (action === "Hold ×2" || action === "Shorten" ? " on frame " + (frame + 1) : "") +
      ".",
  );
}
function updateExposure() {
  const bar = $("exposure");
  if (!bar) return;
  [...bar.children].forEach((el, i) => el.classList.toggle("active", i === frame));
  const time = art.frames.slice(0, frame).reduce((a, b) => a + b.ms, 0);
  $("exposureInfo").textContent =
    "Frame " + (frame + 1) + " · " + time + "–" + (time + art.frames[frame].ms) + " ms";
}
function timingPanel(area) {
  const block = create("div", "stat");
  const bar = create("div");
  bar.id = "exposure";
  const info = create("small");
  info.id = "exposureInfo";
  art.frames.forEach((f, i) => {
    const b = btn("", () => seek(i));
    b.title = "Frame " + (i + 1) + " · " + f.ms + " ms";
    b.setAttribute("aria-label", b.title);
    b.style.flex = f.ms + " 1 0px";
    if (art.frames.length < 13) b.textContent = i + 1;
    bar.append(b);
  });
  const controls = create("div", "chips");
  for (const name of ["Hold ×2", "Shorten", "Even", "Slower", "Faster"])
    controls.append(btn(name, () => retime(name)));
  block.append(create("div", "eyebrow", "Frame holds"), bar, info, controls);
  area.append(block);
  updateExposure();
}
function seamPanel(area) {
  const box = create("div", "stat");
  const previous = art.frames.length - 1;
  const a = composite(art, previous),
    b = composite(art, 0);
  const diff = grid(...art.size);
  let added = 0,
    removed = 0,
    adjusted = 0;
  b.forEach((row, y) =>
    [...row].forEach((pixel, x) => {
      if (a[y][x] === pixel) return;
      if (a[y][x] === ".") {
        diff.at(x, y, "1");
        added++;
      } else if (pixel === ".") {
        diff.at(x, y, "2");
        removed++;
      } else {
        diff.at(x, y, "3");
        adjusted++;
      }
    }),
  );
  const preview = create("div", "seam");
  const delta = {
    size: art.size,
    palette: ["80eac8", "ff74a9", "ffdb84"],
    frames: [{ layers: { Delta: diff.rows() } }],
  };
  for (const [image, label, target] of [
    [thumb(art, previous), "Last", previous],
    [thumb(delta), "Changes", 0],
    [thumb(art, 0), "First", 0],
  ]) {
    const control = btn("", () => seek(target));
    control.append(image, create("small", "", label));
    preview.append(control);
  }
  box.append(
    create("div", "eyebrow", "Loop seam"),
    preview,
    create("small", "", added + " added · " + removed + " removed · " + adjusted + " recolored"),
  );
  const toggle = btn("Toggle first / last", () => seek(frame === 0 ? previous : 0));
  toggle.id = "checkSeam";
  box.append(toggle);
  area.append(box);
}
