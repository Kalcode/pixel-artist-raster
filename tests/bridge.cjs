const w = require("./editor.cjs");
const lines = require("node:readline").createInterface({ input: process.stdin });
lines.on("line", (line) => {
  try {
    const result = w.studioCommand(JSON.parse(line));
    console.log(JSON.stringify(result));
  } catch (error) {
    console.log(JSON.stringify({ error: error.message }));
  }
});
lines.on("close", () => w.close());
