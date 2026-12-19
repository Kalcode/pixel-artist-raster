const assert = require("node:assert/strict"),
  fs = require("fs"),
  w = require("./editor.cjs"),
  d = w.document,
  $ = (id) => d.getElementById(id);
const click = (id) => $(id).click();
const run = (s) => w.eval(s);
const sel = (id, v) => {
  $(id).value = v;
  $(id).dispatchEvent(new w.Event("change"));
};
async function walkthrough() {
  try {
    assert.match($("project").textContent, /Wick/);
    assert.equal($("frames").children.length, 8);
    click("compare");
    assert.equal($("wipe").hidden, false);
    sel("previous", "3");
    assert.equal(run("compareID"), 3);
    click("compare");
    click("lines");
    click("onion");
    click("sil");
    click("duplicate");
    assert.equal($("frames").children.length, 9);
    click("remove");
    assert.equal($("frames").children.length, 8);
    sel("ms", 300);
    assert.equal(run("art.frames[frame].ms"), 300);
    run("undo()");
    run("forward()");
    click("new");
    $("name").value = "Bluebird";
    $("brief").value = "A blue gull with a blink loop";
    d.querySelector("dialog .primary").click();
    assert.equal(d.querySelectorAll(".choice").length, 3);
    d.querySelectorAll(".choice")[1].click();
    click("next");
    assert.equal(run("version.stage"), 1);
    assert.equal(run("version.variant"), 1);
    assert.equal($("conceptBar").children.length, 3);
    assert.equal($("scene").dataset.bg, "light");
    click("next");
    assert.equal(run("version.stage"), 2);
    click("next");
    assert.equal(run("version.stage"), 3);
    assert.equal(run("art.frames.length"), 6);
    click("next");
    assert.equal(run("version.stage"), 4);
    click("next");
    assert.equal(run("version.approved"), true);
    $("modal").close();
    const saved = run("JSON.stringify(art)");
    $("feedback").value = "mirror";
    $("ask").requestSubmit();
    assert.notEqual(run("JSON.stringify(art)"), saved);
    assert.equal(run("version.approved"), undefined);
    run("undo()");
    assert.equal(run("JSON.stringify(art)"), saved);
    run("forward()");
    d.querySelector('[data-tab="layers"]').click();
    d.querySelector("#panel button.entry").click();
    assert.equal(run("Object.keys(art.frames[0].layers).length"), 4);
    const prior = run("project.head");
    run("setTool('pencil')");
    $("overlay").onpointerdown({ clientX: 0, clientY: 0, button: 0 });
    $("overlay").onpointerup();
    assert.equal(run("project.head"), prior + 1);
    assert.equal(run("composite(art)[0][0]"), "1");
    run("undo()");
    assert.equal(run("composite(art)[0][0]"), ".");
    sel("engine", "chat");
    $("feedback").value = "Test patch";
    $("ask").requestSubmit();
    $("reply").value = JSON.stringify({
      options: [{ title: "Eye", note: "New glint", commands: ["Glint dot 4 4 7"], palette: [] }],
    });
    d.querySelector("dialog .primary").click();
    assert.equal(run("composite(art)[4][4]"), "7");
    assert.equal(run('subject("purple bottle")'), "flask");
    assert.equal(run('subject("a bot")'), "bot");
    assert.equal(run('subject("robot")'), "bot");
    assert.equal(run('subject("a violet potion")'), "flask");
    for (const prompt of ["cat", "gull", "mushroom", "potion", "sprout", "robot", "spirit"]) {
      const count = run(
        'new Set([0,1,2].map(v=>composite(kit("' + prompt + '",32,v,1)).join(""))).size',
      );
      assert.equal(count, 3, prompt);
    }
    assert.throws(() =>
      run(
        "decode({options:[{title:'A',note:'B',palette:[],commands:['Body eval 1 1 2']}]},project,3,'test')",
      ),
    );
    run('setTool("select")');
    $("overlay").onpointerdown({ button: 0, clientX: 0, clientY: 0 });
    $("overlay").onpointermove({ clientX: run("zoom*5"), clientY: run("zoom*5") });
    $("overlay").onpointerup();
    assert.equal($("selection").hidden, false);
    const outside = run(
      'JSON.stringify(art.frames.map((_,i)=>composite(art,i).map((row,y)=>[...row].map((c,x)=>x<=5&&y<=5?"":art.palette[keys.indexOf(c)-1]))))',
    );
    $("feedback").value = "Fix glint";
    $("ask").requestSubmit();
    $("reply").value = JSON.stringify({
      options: [{ title: "Patch", note: "Test", palette: [], commands: ["Glint rect 0 0 32 32 5"] }],
    });
    d.querySelector("dialog .primary").click();
    assert.equal(run("composite(art)[0][0]"), "5");
    assert.equal(
      run(
        'JSON.stringify(art.frames.map((_,i)=>composite(art,i).map((row,y)=>[...row].map((c,x)=>x<=5&&y<=5?"":art.palette[keys.indexOf(c)-1]))))',
      ),
      outside,
    );
    assert.equal($("selection").hidden, true);
    click("new");
    sel("provider", "chat");
    $("brief").value = "A brass kettle";
    d.querySelector("dialog .primary").click();
    for (const round of JSON.parse(fs.readFileSync("demo/teakettle.json")).rounds) {
      if (run("project.name") === "A brass kettle") click("next");
      $("reply").value = JSON.stringify(round);
      d.querySelector("dialog .primary").click();
      if (round.pick !== undefined) run("visit(version.group+" + round.pick + ")");
    }
    assert.equal(run("art.frames.length"), 6);
    assert.equal(run("version.stage"), 4);
    assert.deepEqual(
      JSON.parse(run("JSON.stringify(art)")),
      JSON.parse(fs.readFileSync("showcase/pip-project.json")).project.versions.at(-1).art,
    );
    assert.ok(run("JSON.stringify(unpacked(packed(state)))===JSON.stringify(state)"));
    // Model bridge stub, including a separate visual cleanup reply.
    run('boot.token="test"; chooseMode("ai")');
    w.HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,proof";
    let calls = 0;
    w.fetch = async (url, req) => {
      calls++;
      assert.equal(url, "/generate");
      assert.equal(req.headers["X-Astra"], "test");
      const body = JSON.parse(req.body);
      assert.equal(body.image, "proof");
      if (calls === 2) assert.match(body.prompt, /Visually critique/);
      return {
        ok: true,
        json: async () => ({
          options: [
            {
              title: "Steam",
              note: "Checked the steam.",
              palette: [],
              commands: ["Steam dot " + calls + " 0 7"],
            },
          ],
        }),
      };
    };
    await run('generate(project,4,"Add a wisp of steam")');
    assert.equal(calls, 2);
    assert.equal(run("composite(art)[0].slice(1,3)"), "77");
    const count = run("project.versions.length");
    w.fetch = async () => ({ ok: false, json: async () => ({ error: "Test failure" }) });
    await run('generate(project,4,"Change the shading")');
    assert.equal(run("project.versions.length"), count);
    assert.equal($("error").textContent, "Test failure");
    console.log("Studio flows passed");
    console.log(
      "Saved " +
        run("packed(state).length") +
        " characters instead of " +
        run("JSON.stringify(state).length"),
    );
  } finally {
    w.close();
  }
}
walkthrough().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
