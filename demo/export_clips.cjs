// Export exactly the same named clips that the editor presents on first launch.
const fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const root = path.resolve(__dirname, "..");
const page = fs.readFileSync(path.join(root, "index.html"), "utf8");
const project = JSON.parse(page.match(/<script id="data" type="application\/json">(.*?)<\/script>/s)[1])
  .projects[0];
const editor = vm.createContext({ project, TextEncoder });
for (const f of ["art", "formats", "clips"])
  vm.runInContext(fs.readFileSync(path.join(root, "studio", f + ".js"), "utf8"), editor);
const dest = process.argv[2] || path.join(root, "showcase");
fs.mkdirSync(dest, { recursive: true });
vm.runInContext("const book=clipBook(project)", editor);
function output(file, expression) {
  fs.writeFileSync(path.join(dest, file), vm.runInContext(expression, editor));
}
output("Wick.aseprite", "aseFile(book.art,book.tags)");
output("Wick.json", "JSON.stringify({...timings(book.art),tags:book.tags},null,2)");
output("Wick.gif", "gifFile(book.art)");
