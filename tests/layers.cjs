const assert = require("node:assert/strict");
const w = require("./editor.cjs"),
  d = w.document,
  $ = (id) => d.getElementById(id);
const run = (s) => w.eval(s);
function key(key, options = {}, target = d.body) {
  const event = new w.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...options });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}
const shift = { shiftKey: true },
  ctrl = { ctrlKey: true };
const rows = () => Array.from(d.querySelectorAll(".layerRow"));
const order = () => Array.from(run("stack()"));
const head = () => run("project.head");
const snapshot = () => run("JSON.stringify(art)");
function positions() {
  $("panel").getBoundingClientRect = () => ({ left: 0, right: 300, top: 0, bottom: 400 });
  rows().forEach((el, i) => (el.getBoundingClientRect = () => ({ top: 50 * i + 20, height: 50 })));
}
try {
  key("l");
  const original = order(),
    before = snapshot(),
    base = head(),
    names = original.slice();
  assert.equal(rows().length, names.length);
  positions();
  const drag = { preventDefault() {}, clientY: 30, dataTransfer: { setData() {} } };
  const list = d.querySelector(".layerStack");
  rows().at(-1).ondragstart(drag);
  list.ondragover(drag);
  assert.ok(rows()[0].classList.contains("dropBefore"));
  list.ondrop(drag);
  names.unshift(names.pop());
  assert.deepEqual(order(), names);
  const after = snapshot();
  assert.equal(run("version.parent"), base);
  for (const [i, f] of JSON.parse(after).frames.entries()) {
    assert.deepEqual(Object.keys(f.layers).reverse(), names);
    assert.deepEqual(f.layers, JSON.parse(before).frames[i].layers);
  }
  assert.equal(
    run("JSON.stringify(unpacked(packed(state)).projects[state.index].versions[project.head].art)"),
    after,
  );
  const bytes = Buffer.from(run("aseFile(art)"));
  let offset = 144;
  for (const name of names.slice().reverse()) {
    assert.equal(bytes.readUInt16LE(offset + 4), 0x2004);
    assert.equal(
      bytes.toString("utf8", offset + 24, offset + 24 + bytes.readUInt16LE(offset + 22)),
      name,
    );
    offset += bytes.readUInt32LE(offset);
  }
  key("z", ctrl);
  assert.equal(snapshot(), before);
  key("z", { shiftKey: true, metaKey: true });
  assert.equal(snapshot(), after);
  positions();
  const grip = rows()[0].querySelector(".grip");
  const pointer = { button: 0, pointerId: 5, clientX: 50, clientY: 275, preventDefault() {} };
  grip.onpointerdown(pointer);
  grip.onpointermove(pointer);
  assert.ok(rows().at(-1).classList.contains("dropAfter"));
  key("Escape");
  grip.onpointerup(pointer);
  assert.equal(snapshot(), after);
  grip.onpointerdown(pointer);
  grip.onpointermove(pointer);
  grip.onpointerup(pointer);
  assert.equal(snapshot(), before);
  key("}", shift);
  assert.equal(order().at(-2), original.at(-1));
  key("{", shift);
  assert.equal(snapshot(), before);
  key("]");
  assert.equal(run("layer"), original.at(-2));
  key("h");
  key("[");
  key("H", shift);
  assert.equal(run("hidden.size"), names.length - 1);
  key("H", shift);
  assert.equal(run("hidden.size"), 1);
  key("N", shift);
  const added = run("layer"),
    blank = head();
  key("k");
  key("b");
  const draw = { button: 0, clientX: run("zoom*2"), clientY: run("zoom*2") };
  $("overlay").onpointerdown(draw);
  $("overlay").onpointerup();
  assert.equal(head(), blank);
  key("k");
  key("2");
  key("x");
  assert.equal(run("color"), 1);
  $("overlay").onpointerdown(draw);
  $("overlay").onpointerup();
  assert.equal(run("composite(art,0)[2][2]"), "1");
  key("ArrowRight", shift);
  assert.equal(run("art.frames[0].layers[layer][2][3]"), "1");
  assert.equal(run("art.frames[1].layers[layer][2][3]"), ".");
  key("D", shift);
  assert.equal(run("layer"), added + " copy");
  key("r");
  $("renameLayer").value = added;
  key("Enter", {}, $("renameLayer"));
  assert.ok($("error"));
  $("renameLayer").value = "Detail";
  key("Enter", {}, $("renameLayer"));
  assert.equal(run("layer"), "Detail");
  key("Backspace", shift);
  d.querySelector("dialog .primary").click();
  assert.ok(!order().includes("Detail"));
  key("z", ctrl);
  assert.ok(order().includes("Detail"));
  const prev = head();
  assert.equal(key("N", shift, $("feedback")), false);
  assert.equal(head(), prev);
  key("?", shift);
  const input = $("findCommand");
  input.value = "duplicate layer";
  input.dispatchEvent(new w.Event("input"));
  assert.equal(d.querySelectorAll(".commandItem").length, 1);
  key("Enter", {}, input);
  assert.notEqual(head(), prev);
  assert.equal($("modal").open, false);
  key("ArrowRight");
  assert.equal(run("frame"), 1);
  key("k", ctrl);
  assert.ok($("modal").open);
  $("modal").close();
  run("choose(" + base + ',true);motionStart("float",2,16)');
  const expected = run(
    "JSON.stringify(motionStudy({...art,frames:[art.frames[0]]},version.motion,16).frames.map(f=>f.layers.Arm))",
  );
  run('renameLayer("Arm")');
  $("renameLayer").value = "Sleeve";
  key("Enter", {}, $("renameLayer"));
  run("moveLayer(1);nextMotion()");
  assert.equal(run("JSON.stringify(art.frames.map(f=>f.layers.Sleeve))"), expected);
  key("N", shift);
  const point = (x, y) => ({ clientX: x * run("zoom"), clientY: y * run("zoom"), button: 0 });
  $("overlay").onpointerdown({ ...point(1, 1), shiftKey: true });
  $("overlay").onpointermove(point(1, 9));
  $("overlay").onpointermove(point(7, 1));
  $("overlay").onpointerup();
  assert.equal(run("art.frames[0].layers[layer][1].slice(1,8)"), "1111111");
  assert.equal(run("art.frames[0].layers[layer][9][1]"), ".");
  $("overlay").onpointerdown({ ...point(1, 1), button: 2 });
  $("overlay").onpointerup();
  assert.equal(run("art.frames[0].layers[layer][1][1]"), ".");
  assert.equal(run("tool"), "pencil");
  console.log("Layer drag, Aseprite order, undo, shortcuts and command search passed");
} finally {
  w.close();
}
