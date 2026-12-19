// Only structured, validated art operations cross the MCP bridge.
const editorID = crypto.randomUUID?.() || Math.random().toString(36).slice(2);
let waitingArt = null;
function revisionHandle() {
  return [editorID, state.index, project.head, project.versions.length].join("-");
}
function studioSnapshot(pixels = false) {
  const waiting = $("modal").open && $("reply") && waitingArt;
  const result = {
    project: project.name,
    projects: state.projects.map((p) => p.name),
    revision: project.head + 1,
    expected: revisionHandle(),
    brief: project.brief,
    stage: version.motion ? motionNames[version.motion.phase] : steps[version.stage],
    note: version.note,
    approved: !!version.approved,
    history: project.versions.map((v, i) => ({
      revision: i + 1,
      title: v.title,
      stage: v.motion ? motionNames[v.motion.phase] : steps[v.stage],
    })),
    clips: clipList().map((c) => ({ name: c.name, revision: c.id + 1 })),
    selection,
    mode,
    playing,
  };
  if (waiting) result.pending = { request: waiting.id, prompt: waiting.prompt };
  if (art) {
    Object.assign(result, {
      size: art.size,
      anchor: art.anchor,
      palette: art.palette,
      frame: frame + 1,
      layers: Object.keys(art.frames[frame].layers),
      timing: art.frames.map((f) => f.ms),
      image: proof(art, frame),
    });
    if (pixels) result.pixels = art.frames[frame].layers;
  } else
    result.directions = alternatives().map((v) => ({
      title: v.title,
      note: v.note,
      revision: v.i + 1,
    }));
  return result;
}
function studioCommand({ name, args: a }) {
  const readOnly = name === "astra_inspect" || (name === "astra_open" && !a.project && !a.revision);
  check(
    readOnly || (!stroke && !pending && (!$("modal").open || name === "astra_reply")),
    "Finish the open operation in the studio first.",
  );
  if (name === "astra_open") {
    let index = state.index;
    if (a.project) {
      index = state.projects.findIndex((x) => x.name === a.project);
      check(index >= 0, "Unknown project. Inspect the studio for available projects.");
    }
    const p = state.projects[index];
    const id = a.revision === undefined ? p.head : a.revision - 1;
    check(Number.isInteger(id) && p.versions[id], "Unknown revision.");
    if (a.project || a.revision) {
      state.index = index;
      tab = "direction";
      visit(id);
    }
  } else if (name === "astra_create") {
    check(
      typeof a.name === "string" &&
        a.name.trim() &&
        a.name.length <= 80 &&
        typeof a.brief === "string" &&
        a.brief.length <= 3000,
      "Choose a name and brief.",
    );
    check(!state.projects.some((p) => p.name === a.name), "Use a distinct project name.");
    check(
      [16, 24, 32, 48, 64].includes(a.size) &&
        Array.isArray(a.options) &&
        a.options.length >= 1 &&
        a.options.length <= 3,
      "Supply one to three drawing options and a supported size.",
    );
    const p = { name: a.name, brief: a.brief, n: a.size, head: -1, versions: [] };
    const list = a.options.map((o) => decode({ options: [o] }, p, 3, "")[0]);
    if (list.length > 1) list.forEach((o) => (o.stage = 1));
    addOptions(p, list);
    newProject(p);
  } else if (name === "astra_edit" || name === "astra_animate") {
    check(
      art && a.expected === revisionHandle(),
      "The active sprite changed. Inspect it before editing.",
    );
    if (name === "astra_edit") {
      const opt = decode({ options: [a.option] }, project, version.stage, "MCP edit")[0];
      const edited = selection ? restrictEdit(art, opt.art, selection) : opt.art;
      commit(edited, opt.note, { title: opt.title, stage: Math.max(version.stage, 3) });
      selection = null;
      selectionStatus();
      draw();
    } else {
      if (a.action === "advance") {
        check(version.motion?.phase < 3, "Start a motion first or inspect the finished loop.");
        nextMotion();
      } else {
        check(Object.hasOwn(moves, a.action) && a.action !== "custom", "Unknown motion preset.");
        motionStart(a.action, a.amount, a.frames, a.ms, a.pin);
      }
    }
  } else if (name === "astra_timeline") {
    check(art, "Select artwork first.");
    const n = a.frame ?? frame + 1;
    check(Number.isInteger(n) && n >= 1 && n <= art.frames.length, "Frame out of range.");
    seek(n - 1);
    if (a.play === true) play();
  } else if (name === "astra_reply") {
    check(
      $("modal").open && $("reply") && waitingArt?.id === a.request,
      "This request is no longer pending.",
    );
    waitingArt.apply({ options: a.options });
    waitingArt = null;
  } else check(name === "astra_inspect", "Unknown studio action.");
  if (!readOnly) message("MCP · " + project.name + " · revision " + (project.head + 1));
  return studioSnapshot(a.pixels === true);
}

async function linkMessage(path, payload) {
  const response = await fetch("/astra/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Astra": boot.token },
    keepalive: !!payload.release,
    body: JSON.stringify({ client: editorID, ...payload }),
  });
  if (!response.ok) throw Error("Reload this tab to reconnect.");
  return response.json();
}
let linkOn = false,
  claim = false,
  linkEpoch = 0;
function linkLabel(label) {
  $("link").textContent = label;
  $("link").title = linkOn
    ? "Disconnect this tab from local MCP clients"
    : "Connect this tab to local MCP clients";
}
async function pollLink(epoch) {
  let delay = 0;
  try {
    const packet = await linkMessage("poll", { claim });
    if (epoch !== linkEpoch) return;
    claim = false;
    if (packet.standby) {
      linkOn = false;
      linkLabel("Link MCP");
      return;
    }
    linkLabel("MCP linked");
    if (packet.command) {
      let response;
      try {
        response = studioCommand(packet.command);
      } catch (e) {
        response = { error: e.message };
      }
      await linkMessage("ack", { id: packet.id, response });
    }
  } catch {
    if (epoch !== linkEpoch) return;
    linkLabel("MCP offline");
    delay = 4000;
  }
  if (linkOn && epoch === linkEpoch) setTimeout(() => pollLink(epoch), delay);
}
function toggleLink(on, force = false) {
  linkEpoch++;
  linkOn = on;
  claim = force;
  if (on) {
    linkLabel("Linking…");
    pollLink(linkEpoch);
  } else {
    linkLabel("Link MCP");
    linkMessage("poll", { release: true }).catch(() => {});
  }
}
if (boot.token) {
  $("link").hidden = false;
  $("link").onclick = () => toggleLink(!linkOn, true);
  let restoring = false;
  window.addEventListener("pagehide", () => {
    restoring = linkOn;
    if (linkOn) toggleLink(false);
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && restoring) toggleLink(true);
  });
  toggleLink(true, location.hash === "#mcp");
}
