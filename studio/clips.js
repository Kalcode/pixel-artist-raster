// Named clips point to immutable revisions, including alternate takes.
function clipList() {
  return project.clips || [];
}
// Older projects only stored the playhead. Follow manual edits back to the
// nearest named take, stopping at the start of a different animation.
function inferClip(id) {
  while (Number.isInteger(id) && id >= 0) {
    const matches = clipList().filter((c) => c.id === id);
    if (matches.length) return matches.length === 1 ? matches[0].name : null;
    const v = project.versions[id];
    if (
      !v?.manual ||
      !(v.parent >= 0 && v.parent < id) ||
      v.parent === null ||
      v.motion?.id !== project.versions[v.parent]?.motion?.id
    )
      break;
    id = v.parent;
  }
  return null;
}
function currentClip() {
  return clipList().find((c) => c.name === project.activeClip);
}
function clipStatus() {
  const bar = $("clipStatus"),
    clip = currentClip(),
    canSave = art?.frames.length > 1;
  bar.hidden = !canSave;
  if (!canSave) return;
  const changed = clip && clip.id !== project.head;
  const label = $("clipTarget");
  label.textContent = clip ? clip.name : "New loop";
  label.title = clip
    ? clip.name + " · saved revision " + (clip.id + 1) + " · current revision " + (project.head + 1)
    : "Save this animation as a named clip";
  $("clipState").textContent = changed ? "Edited" : clip ? "Saved" : "Unnamed";
  bar.classList.toggle("edited", !!changed);
  const save = $("saveClip");
  save.disabled = !!clip && !changed;
  save.textContent =
    clip && !changed ? ($("storage").className === "warn" ? "Session only" : "Saved ✓") : "Save clip";
  save.title = (clip ? "Save to " + clip.name : "Name this clip") + " (" + keyName("mod+s") + ")";
  save.setAttribute("aria-label", save.title);
  $("clipState").hidden = !!clip && !changed;
  $("saveAsClip").hidden = !clip;
}
function persistClip(name) {
  const ok = persist();
  if (tab === "clips") panel();
  else clipStatus();
  if (ok)
    message(
      "Saved “" + name + "” · revision " + (project.head + 1) + ". Earlier revisions are in History.",
    );
}
function updateClip() {
  if (!(art?.frames.length > 1)) return;
  const clip = currentClip();
  if (!clip) return saveClipAs();
  if (clip.id === project.head) return;
  clip.id = project.head;
  persistClip(clip.name);
}
function saveClip(name) {
  const clean = name.trim();
  check(clean && clean.length <= 50, "Choose a clip name up to 50 characters.");
  check(
    !clipList().some((c) => c.name.toLowerCase() === clean.toLowerCase()),
    "That clip name already exists.",
  );
  (project.clips ??= []).push({ name: clean, id: project.head });
  project.activeClip = clean;
  persistClip(clean);
}
function saveClipAs() {
  if (!(art?.frames.length > 1)) return;
  stop();
  const d = dialog("Save as new clip");
  const input = create("input");
  input.id = "clipName";
  input.type = "text";
  input.maxLength = 50;
  const stem = (
    currentClip()?.name || (version.motion ? moves[version.motion.kind][0] : version.title)
  ).slice(0, 46);
  input.value = stem;
  for (let i = 2; clipList().some((c) => c.name.toLowerCase() === input.value.toLowerCase()); i++)
    input.value = stem + " " + i;
  field(d, "Clip name", input);
  const submit = btn(
    "Save revision " + (project.head + 1),
    () => {
      try {
        const existing = clipList().find(
          (c) => c.name.toLowerCase() === input.value.trim().toLowerCase(),
        );
        if (existing) {
          const confirm = dialog("Replace “" + existing.name + "”?");
          confirm.append(
            create(
              "p",
              "",
              "Point this clip to revision " +
                (project.head + 1) +
                " instead of revision " +
                (existing.id + 1) +
                "? The old revision stays in History.",
            ),
            btn(
              "Replace clip",
              () => {
                project.activeClip = existing.name;
                existing.id = project.head;
                $("modal").close();
                persistClip(existing.name);
              },
              "primary",
            ),
            btn("Cancel", () => $("modal").close(), "plain"),
          );
          return;
        }
        saveClip(input.value);
        $("modal").close();
      } catch (e) {
        errorIn(d, e);
      }
    },
    "primary",
  );
  input.onkeydown = (e) => {
    if (e.key === "Enter") submit.click();
  };
  d.append(submit);
  input.select();
}
function clipsPanel(area) {
  area.append(create("div", "eyebrow", "Saved clips"));
  if (art?.frames.length > 1) {
    const save = btn("Save as new clip", saveClipAs, "entry");
    save.prepend(icon("plus"));
    area.append(save);
  }
  if (!clipList().length)
    area.append(
      create(
        "p",
        "",
        "Save an animation here to keep that exact take. Use Save clip to update it after editing.",
      ),
    );
  for (const [index, c] of clipList().entries()) {
    const v = project.versions[c.id],
      frames = v.art.frames;
    const b = rowButton(
      c.name,
      frames.length + " frames · " + frames.reduce((n, f) => n + f.ms, 0) + " ms · v" + (c.id + 1),
      v.art,
      () => {
        visit(c.id, c.name);
        if (!playing && motionOK) play();
      },
      currentClip() === c,
    );
    const remove = btn(
      "",
      () => {
        const d = dialog("Remove " + c.name + "?");
        d.append(
          create(
            "p",
            "",
            "The frames stay in History. Only the shortcut and export tag will be removed.",
          ),
          btn(
            "Remove clip",
            () => {
              if (currentClip() === c) project.activeClip = null;
              project.clips.splice(index, 1);
              persist();
              $("modal").close();
              panel();
            },
            "primary",
          ),
        );
      },
      "plain",
    );
    remove.title = "Remove clip";
    remove.append(icon("close"));
    const wrapper = create("div", "row clipRow");
    wrapper.append(b, remove);
    area.append(wrapper);
  }
  if (clipList().length) area.append(btn("Export clips", exportsMenu, "entry"));
  if (art) area.append(btn("Animate from this frame", animateDialog, "primary"));
}
function clipBook(p) {
  const list = p.clips || [];
  check(list.length > 0, "No clips saved.");
  const base = p.versions[list[0].id].art;
  const book = { ...base, frames: [] },
    tags = [];
  for (const clip of list) {
    const src = p.versions[clip.id].art;
    check(
      JSON.stringify(src.size) === JSON.stringify(base.size) &&
        JSON.stringify(src.palette) === JSON.stringify(base.palette) &&
        JSON.stringify(Object.keys(src.frames[0].layers)) ===
          JSON.stringify(Object.keys(base.frames[0].layers)),
      "Combined clips need matching sizes, palettes and layer order. Export each separately or match the layers and colors.",
    );
    tags.push({
      name: clip.name,
      from: book.frames.length,
      to: book.frames.length + src.frames.length - 1,
    });
    book.frames.push(...src.frames);
  }
  check(book.frames.length <= 64, "Limit this combined export to 64 frames.");
  return { art: validate(book), tags };
}
function clipExports(d, stem, json, png) {
  if (!clipList().length) return;
  const choice = (title, note, fn) =>
    d.append(
      rowButton(title, note, null, () => {
        try {
          fn(clipBook(project));
        } catch (e) {
          errorIn(d, e);
        }
      }),
    );
  d.append(create("div", "eyebrow", "Named clips · " + clipList().length));
  choice("Tagged Aseprite", "One timeline with named animation ranges", (b) =>
    download(stem + "-clips.aseprite", aseFile(b.art, b.tags), "application/octet-stream"),
  );
  choice("Clip sheet", "All clips in one strip", (b) => png("-clips.png", sheet(b.art)));
  choice("Clip timing", "Frame positions, timing and inclusive ranges", (b) =>
    json("-clips.json", { ...timings(b.art), tags: b.tags }),
  );
}
