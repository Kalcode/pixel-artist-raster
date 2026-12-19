# Local tools

Python 3.10+ and ImageMagick 7 (magick on PATH for GIFs and imports). In the examples set S to the absolute path of this skill's scripts folder. Use a separate project per asset. Keep working recipes and draft files alongside the project, outside numbered directories.

```sh
export PYTHONPATH="$S"
python3 "$S/astra.py" init art/seed "Small plum seedling, left light, green ramp"
python3 - <<'PY'
from pixel import Grid, frame, sprite, dump
plant = Grid(12,12).line(6,9,6,4,"1").stamp(2,2,"222..22\n.22222.\n..222..")
pot = Grid(12,12).rect(3,7,7,2,"3").rect(4,9,5,2,"1")
dump("draft.json",sprite(12,12,"342342 84bc64 d16858",[frame(Plant=plant,Pot=pot)]))
PY
python3 "$S/astra.py" save art/seed draft.json --stage low-fi --note "Check the space between leaves"
python3 "$S/astra.py" history art/seed
```

Every save creates a revision like 001 containing record.json, sprite.json, proof.png, review.json and export/. Read HEAD for the latest number. All paths in these examples are relative to your working directory. Never edit archived files in place.

- save accepts --parent 001 to fork. Use the desired source JSON as a starting point.
- approve PROJECT --note "User chose B" records confirmation as a new snapshot.
- restore PROJECT 001 --note "Return to the early silhouette" creates another snapshot.
- compare PROJECT 001 --out changes.png marks changed and added pixels teal and removed pixels pink.
- render PROJECT --out zoom.png renders the first frame. inspect PROJECT --out DIR rebuilds the review. export PROJECT --out EMPTY_DIR recreates deliverables. All three and compare accept --at 002.

Proof columns from left to right show light, dark, silhouette, concerns and a previous-frame overlay. Pink concerns are isolated colors, blue concerns are similar luma. In the overlay pink means removed, blue added and ivory recolored. The first row compares to the last. Review JSON uses zero-based coordinates. Check feet against anchorRowSpan.

## Drawing API

Sprite version 1 stores size [w,h], anchor [x,y], palette of up to 59 RGB hex strings and ordered frames. Each frame has ms in multiples of 10 and layers mapping names to rectangular arrays of row strings, bottom first. Keep names and order consistent. The dot is transparent. See pixel.KEYS for color codes beginning with 123456789ABC. Use flat(sprite,index) to composite. Use png(path,grid,palette,scale) for enlargements and boards.

Grid(w,h,rows=None) has chainable at, rect, oval, line, fill, stamp(x,y,art), and paint(mask, color_mapping). Lines include both ends. Rectangles and ovals take x,y,width,height,color. Coordinates start at top left. Drawing clips at the canvas. stamp accepts a multiline string, rows or a Grid, skipping dots unless erase=True. select(x,y,w,h,flip=True) copies a horizontally reflected region. Move by selecting, clearing the original rectangle with dots, then stamping.

For edits use json.loads on the archived sprite, construct Grid(*s["size"], rows) on the affected layer, and assign g.data() back. Compare before presenting. For a PNG use pixel.import_png(path) for lossless binary-alpha sources. When the palette exceeds capacity or there is partial alpha, keep the source and decide on a reduced palette or edge treatment explicitly.

## Review together

Run `python3 "$S/gallery.py" art/seed art/another --out review.html` for a self-contained review page. Supply one or more project directories. Regenerate after saving. It embeds the briefs and history, so share only with the intended reviewers. The comparison shows the selected older version on the left and the current version on the right. Drag the divider, toggle layers, or scrub frames. A gallery is a snapshot and does not change the archive.

For grounded sprites, set the anchor explicitly. The default is the middle pixel of the bottom row. The review reports changes in the span of occupied pixels on that row. Inspect individual contact points visually as well. Pinholes are orthogonally enclosed single transparent pixels. Contour bumps are one-pixel reversals along the outer envelope. Parallel runs flag horizontally aligned strips of contrasting color. Treat these as places to look closely. A hanging ring, rivet or sparkle can deserve every flagged pixel.

Exports include palette.gpl, a reusable palette with the drawing key and RGB hex value for each swatch. When combining assets, compare their palette arrays and anchors before assembling the scene.
