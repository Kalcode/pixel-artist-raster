const assert = require("node:assert/strict");
const w = require("./editor.cjs"),
  d = w.document;
const run = (s) => w.eval(s),
  $ = (id) => d.getElementById(id),
  click = (id) => $(id).click();
const key = (key, el = d.body) =>
  el.dispatchEvent(new w.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
function input(id, value) {
  $(id).value = value;
  $(id).dispatchEvent(new w.Event("input"));
}
try {
  assert.equal(run("frame"), 0);
  click("play");
  assert.equal(run("playing"), true);
  key("ArrowLeft");
  assert.equal(run("frame"), 7);
  assert.equal(run("playing"), false);
  key("ArrowRight");
  assert.equal(run("frame"), 0);
  key(".");
  assert.equal(run("frame"), 1);
  key(",");
  assert.equal(run("frame"), 0);
  key("End");
  assert.equal($("scrub").value, "8");
  key("Home");
  assert.equal($("scrub").value, "1");
  input("scrub", 3);
  assert.equal(run("frame"), 2);
  key("ArrowLeft", $("scrub"));
  assert.equal(run("frame"), 1);
  key("ArrowLeft", $("ms"));
  key("ArrowRight", $("feedback"));
  assert.equal(run("frame"), 1);
  click("nextFrame");
  assert.equal($("scrub").value, "3");
  click("prevFrame");
  assert.equal($("scrub").value, "2");
  const original = run("JSON.stringify(art)");
  key("a");
  assert.equal(d.querySelectorAll(".motionCards button").length, 3);
  d.querySelector('[data-kind="walk"]').click();
  d.querySelectorAll(".motionCards button")[1].click();
  $("poseCount").value = 12;
  $("poseCount").onchange();
  d.querySelector("dialog .chips button").click();
  click("createMotion");
  assert.equal(run("version.motion.phase"), 0);
  assert.equal(run("art.frames.length"), 4);
  assert.equal(run("version.motion.frame"), 1);
  assert.equal(
    run("JSON.stringify(art.frames[0].layers)"),
    JSON.stringify(JSON.parse(original).frames[1].layers),
  );
  assert.equal(
    run(
      "art.frames.every(f=>JSON.stringify(f.layers.Feet)===JSON.stringify(art.frames[0].layers.Feet))",
    ),
    true,
  );
  assert.equal($("remove").disabled, true);
  input("scrub", 2);
  run('setTool("pencil")');
  $("overlay").onpointerdown({ button: 0, clientX: 0, clientY: 0 });
  $("overlay").onpointerup();
  assert.equal(run("version.motion.phase"), 0);
  click("next");
  assert.equal(run("art.frames.length"), 12);
  assert.equal(run("composite(art,3)[0][0]"), "1");
  click("next");
  assert.equal(run("version.motion.phase"), 2);
  assert.equal($("exposure").children.length, 12);
  $("exposure").children[3].click();
  const duration = run("art.frames[3].ms");
  run('retime("Hold ×2")');
  assert.equal(run("art.frames[3].ms"), duration * 2);
  run('retime("Shorten")');
  assert.equal(run("art.frames[3].ms"), duration);
  input("scrub", 4);
  $("ms").value = "270";
  $("ms").onchange();
  click("next");
  assert.equal(run("version.motion.phase"), 3);
  assert.equal(run("art.frames[3].ms"), 270);
  click("checkSeam");
  assert.equal(run("frame"), 11);
  click("checkSeam");
  assert.equal(run("frame"), 0);
  assert.equal(run("JSON.stringify(project.versions[7].art)"), original);
  d.querySelector('[data-tab="clips"]').click();
  d.querySelector("#panel .entry").click();
  $("clipName").value = "My walk";
  d.querySelector("#modal .primary").click();
  assert.equal(run("clipList().length"), 4);
  assert.equal(run("clipBook(project).tags[3].from"), 24);
  assert.equal(run("clipBook(project).tags[3].to"), 35);
  d.querySelector("#panel .clipRow button").click();
  assert.equal(run("project.head"), 7);
  assert.equal(run("art.frames.length"), 8);
  assert.equal($("scrub").max, "8");
  key("Home");
  for (const kind of ["idle", "walk", "run", "attack", "float"]) {
    run("visit(7)");
    click("animate");
    d.querySelector('[data-kind="' + kind + '"]').click();
    click("createMotion");
    click("next");
    click("next");
    click("next");
    assert.equal(run("version.motion.kind"), kind);
    assert.equal(run("version.motion.phase"), 3);
    assert.equal(run("art.frames.length"), 8);
    assert.ok(run("new Set(art.frames.map(f=>JSON.stringify(f.layers))).size") > 1);
    assert.ok(run("art.frames.every((_,i)=>composite(art,i).some(row=>/[^.]/.test(row)))"));
  }
  run("visit(7)");
  input("scrub", 4);
  click("animate");
  d.querySelector('[data-kind="custom"]').click();
  $("customMotion").value = "Wave twice";
  click("createMotion");
  assert.ok($("reply"));
  assert.ok(d.querySelector("#dialogBody textarea").value.includes("Wave twice"));
  const request = run("studioSnapshot().pending.request");
  w.studioCommand({
    name: "astra_reply",
    args: {
      request,
      options: [
        {
          title: "Wave",
          note: "Hold",
          palette: [],
          commands: ["timing 100 200 100", "@1 Arm shift 0 -1"],
        },
      ],
    },
  });
  assert.equal(run("version.motion.phase"), 2);
  assert.equal(run("art.frames.length"), 3);
  assert.equal(
    run("JSON.stringify(art.frames[0].layers)"),
    JSON.stringify(JSON.parse(original).frames[3].layers),
  );
  assert.throws(() => w.studioCommand({ name: "astra_reply", args: { request, options: [] } }));
  console.log("Motion editor controls, clips and MCP handoff passed");
} finally {
  w.close();
}
