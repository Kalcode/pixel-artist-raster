# Raster Studio

**[Connect Claude Code or Codex](MCP.md)** · [Wick animation preview](../showcase/Wick-preview.gif) · [Tagged Aseprite file](../showcase/Wick.aseprite)

## Open the studio

**For a connected chat**, open Raster with Claude.command or Raster with Codex.command and ask your assistant to open Raster Studio. The first tool call launches the page. See the [MCP guide](MCP.md) for setup across projects.

**Double-click Raster Studio.command on macOS** for the AI-enabled local app. Alternatively run `python3 studio/serve.py` from the project directory. The launcher serves the studio at http://127.0.0.1:8731/ and opens the default browser. Keep its terminal open. Stop with Control-C.

Use Python 3.10+ and a current signed-in Codex CLI on PATH. The launcher reads the included files directly. No npm install, build, or Aseprite setup is required to draw. Use `--port 8740` if the default port is taken and `--no-open` to launch without opening a browser.

**Open index.html directly** for a single-file studio. Offline kit and Chat handoff are available. File and server storage are separate. Move work between them with Export → Project backup and Import.

## Inside the editor

These previews use the bundled projects and the editor’s HTML and canvas data. A print renderer drew these views, so spacing and controls may differ slightly in your browser. Select an image to see it at full size.

| Concepts · Compare Pip’s three silhouettes | Layers · Reorder Wick’s arm and save Scuttle |
| --- | --- |
| [![Pip’s Copper belly concept selected alongside two other kettle silhouettes](../showcase/studio/concepts.png)](../showcase/studio/concepts.png) | [![Wick with Arm selected below Claw and Save clip available](../showcase/studio/layers.png)](../showcase/studio/layers.png) |
| **Clips · Switch between three named loops** | **History · Revisit the moon potion’s six revisions** |
| [![Wick’s Scuttle loop selected beside Idle and Snap](../showcase/studio/clips.png)](../showcase/studio/clips.png) | [![The final 16-pixel moon potion alongside earlier versions](../showcase/studio/history.png)](../showcase/studio/history.png) |

[![Timing view with Pip’s fourth frame selected](../showcase/studio/timing.png)](../showcase/studio/timing.png)

**Timing** lets you adjust the length of each pose. Pip’s fourth frame is selected above.

## Walk through a project

1. Choose **New sprite**. Select a canvas size and generation mode. Try “A white gull captain with a blink loop” in Offline kit. Try your own subject in Codex.
2. Pick a pitch. Sketch concepts, select the strongest silhouette, then block in the colors. Stages wait for you to advance. In the kit the chosen pitch puts that silhouette first.
3. Submit notes in Direction. To protect most of the drawing, press M and drag a box on the sprite before sending a change. Outside pixels stay identical across frames. Escape clears the selection. It applies to the next feedback request only.
4. Refine details. Inspect pixels highlights potential noise and holes. Keep intentional marks. Compare revisions by selecting an earlier version on the left and dragging the split. Use Layers to pick a drawing layer. Try changing a palette swatch or a frame delay.
5. Prepare final. Review the loop. Approve when ready, then export. Exports use all layers without overlays. Each saved edit is a new revision. History lets you branch from an older version without removing its descendants.

**Try Pip** from the project menu for a complete five-stage example. The kettle was built with the same drawing commands as chat handoff. Its six poses include a blink and a drifting steam puff. Wick, the buoy and the Moon potion are imported projects from the original art workflow. Stages with no saved work are disabled.

## Animate a drawing

Stop on a frame you like. Press **A** or choose **Animate**. The original revision stays in History. Select Idle, Walk, Run, Attack or Float, compare three strengths, and choose an 8, 12 or 16 frame loop. Pin individual layers to keep them still. The built-in presets use pixel translations and the location of the sprite's lower edge to suggest motion. They are editable starting poses. Unusual anatomy, feet close to the canvas edge, and large actions often need individual corrections.

1. Edit the four **Keyframes**. For example, lift a claw on the anticipation pose. The key count stays fixed in this step.
2. Choose **Fill in-betweens**. Inspect the generated poses with onion skin. Drag thumbnails to reorder them or duplicate a frame to draw a new pose.
3. Choose **Set timing**. The width of each block shows its duration. Pick a block and change its hold. The millisecond field sets the exported delay. The speed menu changes preview playback only.
4. Choose **Review loop**. Inspect the seam by switching between the last and first frames. The comparison marks additions in mint, removals in pink and recoloring in amber. Approve after checking the artwork.

**Custom** accepts a motion brief using Codex or chat handoff and goes directly to Timing once the animated artwork arrives. Direct custom requests can use a different frame count if the model interprets the brief differently.

**Edit a saved clip.** Select a loop in **Clips**. Open **Layers** and drag a row. The bar above the panel shows the clip name and **Edited**. Choose **Save clip** (Cmd/Ctrl + S) to update that loop. The old revision stays in History. Choose **Save as…** (Cmd/Ctrl + Shift + S) for a separate take. To restore a revision from History over a clip, enter its existing name in the save dialog and confirm **Replace clip**. Use Cmd/Ctrl + E for export.

**Combined exports.** Wick includes Idle, Scuttle and Snap. Export clips creates one tagged Aseprite timeline or a strip and metadata with inclusive zero-based ranges. Compatible clips need matching canvas size, palette and layer order with up to 64 frames combined. See the [Aseprite tags specification](https://github.com/aseprite/aseprite/blob/main/docs/ase-file-specs.md#tags-chunk-0x2018).

## How generation works

| Mode | How it works |
| --- | --- |
| Codex | Submitting a brief, advancing a generation step, or sending feedback runs the CLI with your local login. From low-fi onward, a second request reviews the rendered art and can correct pixels. |
| Chat handoff | Ask a connected MCP client to read and answer the request or copy it into a chat and paste the returned JSON. The app validates and draws the response locally. Use this for custom subjects without the local server. |
| Offline kit | Seven hand-authored families cover gulls, cats, robots, plants, potions, mushrooms and ghosts. Try color words, mirror, lighter, darker, bounce, slower or faster. This mode has no AI inference. Manual edits are preserved when advancing and can replace automatic progression. |

Codex mode sends the brief, current direction, relevant alternatives, pixel data and a proof to your Codex provider. The proof includes light and dark backgrounds plus sampled animation frames. Requests may count toward account usage. The server binds only to loopback, checks request origin and a per-launch token, and runs an ephemeral, read-only CLI session in a temporary directory. Returned drawing commands are parsed as data. Closing the generation dialog discards the reply. An in-flight CLI call may still finish or hit its four-minute timeout. Only one can run at a time.

## Layers and shortcuts

Press **?** or **Cmd/Ctrl + K** to search commands. Type an action, use the arrow keys to choose a result, and press Enter. The **Shortcuts** button opens the same menu. Text fields keep their normal editing keys.

Press **L** for Layers. Drag a row with the mouse or use its grip with touch or pen. The line marks the insertion point. The top row draws in front. One drop updates every frame and creates one undoable revision. The up and down buttons do the same thing one position at a time. Double-click a layer name to rename it.

Shift-click an eye to see one layer, then Shift-click again to restore visibility. The padlock protects against drawing, nudging and deleting. Locks and visibility are temporary editor settings. Export includes every layer. To hold a layer still during animation, pin it in **Animate**.

Shift-drag with the pencil or eraser to preview a straight line. Release to apply or press Escape to cancel. Alt-click (Option-click on Mac) samples the visible color. Right-drag erases, middle-drag pans and scrolling over the sprite zooms around the pointer.

| Key | Action |
| --- | --- |
| [ / ] | Select the layer below or above |
| Shift + [ / ] | Lower or raise the active layer |
| Shift + N / Shift + D | Add a blank layer or duplicate the current layer |
| R / Shift + Backspace | Rename or confirm deletion of the active layer |
| K / H / Shift + H | Lock drawing, hide, or solo the active layer |
| Shift + arrow | Nudge this layer on the current frame by one pixel. Stops at the canvas edge. |
| 1–9 / X | Select a swatch or swap the last two colors |
| Minus / equals / 0 | Zoom out, zoom in or fit the view |
| O / T / W | Toggle onion skin, cycle backgrounds or compare revisions |
| Shift + F / Shift + Delete | Duplicate or remove a frame |
| D / L / C / Y | Open Direction, Layers, Clips or History |
| A | Animate the displayed frame |
| Left / Right or comma / period | Pause and step one frame. The ends wrap. |
| Home / End | Jump to the first or last frame |
| Drag the scrubber | Pause and seek through frames |
| V | Pan the artwork. Click the zoom number to fit it again. |
| M | Mark a feedback area |
| B, E, F, I | Pencil, eraser, fill, color picker |
| G, S | Toggle grid or silhouette |
| Space | Play or pause with the canvas focused |
| Cmd/Ctrl Z, Shift Cmd/Ctrl Z | Undo or redo |
| N | New sprite |

## Saving and handoff

Browser storage keeps the projects on this device. The top bar warns if storage fails. Export a project backup before clearing data or changing browser, file location, or port. Local files are only written through browser downloads. The studio does not change the workspace's original art archives.

Import a Raster project backup, the skill's sprite.json, or a transparent PNG. Images can be up to 128 × 128 with up to 59 visible colors and binary alpha. Aseprite is export-only. Choose Sprite JSON to continue the current art with the portable skill. Frame timing uses 10 ms increments.

## Development

Run `python3 studio/build.py` after editing the frontend to refresh index.html. The server builds the page when it starts. Run `node demo/teakettle.cjs` to regenerate the Pip fixtures before building if its recipe changes.

Run `python3 -m unittest discover -s tests -v` with ImageMagick 7 and Node available. Use `node tests/clips.cjs`, `node tests/layers.cjs`, `node tests/studio.cjs` and `node tests/motion.cjs` with jsdom 24 installed for the browser interaction checks. The bridge test uses private socket pairs, with no listening port. Run `python3 demo/wick_moves.py`, `python3 studio/build.py` and `node demo/export_clips.cjs` in sequence to regenerate the Wick clip examples. The tests simulate DOM events, canvas calls, server requests and model replies. Pixel export tests decode GIFs and read Aseprite cels separately. A live Codex response, a real browser rendering and reopening in Aseprite still need verification on an unrestricted desktop.
