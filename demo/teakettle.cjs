// Replay original art directions through the same recipe decoder as chat handoff.
const fs = require("fs"),
  path = require("path"),
  vm = require("vm");
const read = (f) => fs.readFileSync(path.resolve(__dirname, f), "utf8");
const { name, brief, rounds } = JSON.parse(read("teakettle.json"));
const p = { name, brief, n: 32, head: -1, versions: [] };
const ctx = vm.createContext({ p, TextEncoder });
for (const f of ["art", "artist", "formats"]) vm.runInContext(read("../studio/" + f + ".js"), ctx);
rounds.forEach((response, stage) => {
  ctx.response = response;
  const parent = p.head,
    group = p.versions.length;
  for (const option of vm.runInContext("decode(response,p," + stage + ',"")', ctx))
    p.versions.push({ ...option, group, parent });
  p.head = group + (response.pick || 0);
});
const out = path.resolve(__dirname, "../showcase");
fs.writeFileSync(path.join(out, "pip-project.json"), JSON.stringify({ astra: 1, project: p }));
fs.writeFileSync(path.join(out, "pip.gif"), vm.runInContext("gifFile(p.versions[p.head].art)", ctx));
