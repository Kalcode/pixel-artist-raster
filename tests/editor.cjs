const { JSDOM } = require("jsdom"),
  fs = require("fs");
const html = fs.readFileSync("index.html", "utf8");
const dom = new JSDOM(html, {
  runScripts: "dangerously",
  url: "http://127.0.0.1:8731",
  beforeParse(w) {
    w.TextEncoder = TextEncoder;
    w.HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,QUJD";
    w.matchMedia = () => ({ matches: true });
    w.HTMLCanvasElement.prototype.getContext = () => ({
      fillRect() {},
      save() {},
      restore() {},
      clearRect() {},
      drawImage() {},
      beginPath() {},
      rect() {},
      clip() {},
      strokeRect() {},
      setLineDash() {},
    });
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    w.HTMLElement.prototype.setPointerCapture = function () {};
  },
});
module.exports = dom.window;
