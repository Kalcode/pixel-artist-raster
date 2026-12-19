const assert = require("node:assert/strict"),
  w = require("./editor.cjs"),
  d = w.document,
  run = (s) => w.eval(s),
  $ = (id) => d.getElementById(id);
const key = (shiftKey = false) =>
  d.body.dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "s",
      metaKey: true,
      shiftKey,
      bubbles: true,
      cancelable: true,
    }),
  );
try {
  run('changeTab("clips")');
  d.querySelectorAll(".clipRow .entry")[1].click();
  const initial = run("project.head"),
    before = run("JSON.stringify(art)");
  assert.equal($("clipTarget").textContent, "Scuttle");
  run('changeTab("layers");moveLayer(1)');
  const edited = run("project.head");
  assert.equal(run("inferClip(project.head)"), "Scuttle");
  assert.equal(run("currentClip().id"), initial);
  assert.equal($("clipState").textContent, "Edited");
  $("saveClip").click();
  assert.equal(run("clipList().length"), 3);
  assert.equal(run("currentClip().id"), edited);
  assert.equal(run("JSON.stringify(project.versions[" + initial + "].art)"), before);
  assert.equal(run("unpacked(localStorage.getItem(storeKey)).projects[0].clips[1].id"), edited);
  assert.equal($("saveClip").disabled, true);
  run('visit(7);changeTab("clips")');
  d.querySelectorAll(".clipRow .entry")[1].click();
  assert.equal(run("project.head"), edited);
  run("undo()");
  key();
  assert.equal(run("currentClip().id"), initial);
  assert.equal(run("clipList()[0].id"), 7);
  key(true);
  $("clipName").value = "Alt";
  d.querySelector("dialog .primary").click();
  run("moveLayer(1)");
  key();
  assert.equal(run("currentClip().name"), "Alt");
  assert.equal(run("clipList()[1].id"), initial);
  run('motionStart("float")');
  assert.equal(run("currentClip()"), undefined);
  key();
  $("clipName").value = "Alt";
  d.querySelector("dialog .primary").click();
  assert.equal(run("currentClip()"), undefined);
  d.querySelector("dialog .primary").click();
  assert.equal(run("currentClip().id===project.head"), true);
  console.log("Clip update, local backup, alternate takes and replacement passed");
} finally {
  w.close();
}
