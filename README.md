# Raster Studio

Draw pixel art with an AI collaborator, then take the pencil yourself. Choose a silhouette, refine individual pixels, animate a pose, and export editable layers to Aseprite.

![Wick, a tiny lighthouse keeper with claws, on the breakwater at dusk](showcase/harbor.gif)

**[Studio ZIP](dist/raster-studio.zip)** · [Art pack](dist/astra-art.zip) · [Portable skill](dist/raster-skill.zip) · [Codex & Claude Code setup](studio/MCP.md) · [MIT](LICENSE)

## Start with a finished sprite

Download the **Studio ZIP** using GitHub’s **Download raw file** button. Extract it and open **index.html** in a browser. The four example projects, drawing tools, animation presets and exports work offline. No build step, account or Aseprite installation is required.

Click the project name in the upper left to switch examples.

| Wick | Pip | Signal buoy | Moon potion |
| :---: | :---: | :---: | :---: |
| <img src="showcase/Wick-preview.gif" alt="Wick idles, scuttles and snaps" width="160"> | <img src="showcase/pip.gif" alt="Pip blinks as steam rises" width="128"> | <img src="showcase/buoy/002/export/preview.png" alt="Gold signal lamp on a striped buoy" width="150"> | <img src="showcase/moon/006/export/preview.png" alt="Teal potion bottle with a gold star" width="144"> |
| 48 × 48 · Three loops | 32 × 32 · Six poses | 24 × 24 · Shared palette | 16 × 16 · Shape study |
| [Tagged Aseprite](showcase/Wick.aseprite) | [Full project](showcase/pip-project.json) | [Layered buoy](showcase/buoy/002/export/sprite.aseprite) | [Layered potion](showcase/moon/006/export/sprite.aseprite) |

## Inside the editor

These previews use the bundled projects and the editor’s HTML and canvas data. A print renderer drew these views, so spacing and controls may differ slightly in your browser. Select an image to see it at full size.

| Concepts · Compare Pip’s three silhouettes | Layers · Reorder Wick’s arm and save Scuttle |
| --- | --- |
| [![Pip’s Copper belly concept selected alongside two other kettle silhouettes](showcase/studio/concepts.png)](showcase/studio/concepts.png) | [![Wick with Arm selected below Claw and Save clip available](showcase/studio/layers.png)](showcase/studio/layers.png) |
| **Clips · Switch between three named loops** | **History · Revisit the moon potion’s six revisions** |
| [![Wick’s Scuttle loop selected beside Idle and Snap](showcase/studio/clips.png)](showcase/studio/clips.png) | [![The final 16-pixel moon potion alongside earlier versions](showcase/studio/history.png)](showcase/studio/history.png) |

## Walkthrough · Change Wick’s animation

### 1. Find a pose

Open **Wick → Clips → Scuttle**. Press **←** or **→** to pause and step a frame at a time. Drag the scrubber to jump to a pose. Press **O** for onion skin so you can compare the previous frame.

![Eight poses from Wick’s idle animation, shown in playback order](showcase/wick/008/export/strip.png)

### 2. Move a layer and save the clip

Press **L**. Drag **Arm** below **Claw** using the grip. The front layer is at the top. Look through the frames to see how the overlap changes. One undo restores the order across the whole loop.

The bar above the panel shows **Scuttle · Edited**. Choose **Save clip** or press **Cmd/Ctrl + S**. Switch to **Idle**, then back to **Scuttle** to check the change. The previous version stays in **History**. Choose **Save as…** to keep both takes in the clip list.

### 3. Make a new loop

Stop on a pose you like and press **A**. Choose **Float**, compare the three strengths and select eight frames. Pin a layer if you want it to stay still. Adjust the four key poses, fill the in-betweens, then set the timing. Step from the last frame to the first to spot a jump. Save the loop under a new name.

![Pip in the Timing editor with frame four selected in the eight-frame Float animation](showcase/studio/timing.png)

**Timing view.** Pip’s fourth pose lasts 150 ms. **Hold ×2** doubles that pose’s duration. The speed menu changes playback in the editor only.

### 4. Take it into a game

Choose **Export → Aseprite** for the current loop or **Tagged Aseprite** for all named clips. Combined exports need the same canvas size, palette and layer order across clips, with at most 64 frames in total. If you reordered just Scuttle, export it separately or match the order in the other clips.

For a game engine, pair **Sprite sheet** with **Sheet metadata**. [Wick’s timing file](showcase/Wick.json) shows the frame rectangles, delays and tag ranges. Use **Project backup** to move the complete edit history between browsers or between offline and connected modes.

## Walkthrough · Draw something new

![Three directions for Wick’s shell, a diving bell, a sail and a lighthouse](showcase/concepts.png)

The lighthouse won because the bright lamp and stripes read at 48 pixels. In **Pip**, open **History** to explore a complete project from the first pitch through the final loop.

1. **Ideas.** Choose **New sprite**. For an offline first try, use “A white gull captain with a blink loop.” The kit includes gulls, cats, robots, mushrooms, potions, plants and ghosts.
2. **Concepts.** Pick a pitch, sketch alternatives and compare the silhouettes with **S**.
3. **Low-fi.** Block in the largest shapes and colors. Check the small native-size preview before adding detail.
4. **Hi-fi.** Press **M**, drag a rectangle around the eyes and ask for a change. Or use **B** to draw, **E** to erase and **Option/Alt-click** to sample a color.
5. **Final review.** Compare revisions, check the animation seam and export when ready.

Press **?** anywhere outside a text field to search commands. The [Studio guide](studio/README.md) covers shortcuts, selection, motion presets and backup files.

## Work with an assistant

> Open Raster Studio. Design a 32 × 32 ferryman for Wick’s harbor. He carries a kettle instead of a lantern. Show me three silhouettes, recommend one, and wait for my choice.

**Codex or Claude Code over MCP.** On macOS, open **Raster with Codex.command** or **Raster with Claude.command** in the extracted folder. Ask the assistant to open the studio. The first tool call opens a local browser tab. Follow the [MCP guide](studio/MCP.md) for persistent installation, other platforms and chat handoff.

**Codex from the editor.** With Python 3.10+ and a signed-in Codex CLI, run the following from the extracted folder.

```sh
python3 studio/serve.py
```

Open [localhost on port 8731](http://127.0.0.1:8731/) if the browser does not open. Codex mode sends the brief and relevant artwork to your configured provider and may use your account allowance. The offline kit runs locally.

**Portable skill.** Copy the [astra folder](skills/astra) into your project’s `.agents/skills/` directory. Start a new Codex session. The full command-line art toolkit uses Python 3.10+ and ImageMagick 7. See the [drawing guide](skills/astra/references/tools.md) and [art notes](skills/astra/references/studio.md).

## Development

The editor is plain JavaScript, HTML and CSS. Edit the source in [studio/](studio/), then rebuild the standalone page. The [demo recipes](demo/) and [numbered art revisions](showcase/) are included.

```sh
python3 studio/build.py
python3 -m unittest discover -s tests -v
node tests/review.mjs
python3 studio/package.py
```

For editor interaction tests, install jsdom 24 with Node.js and run `node tests/clips.cjs`, `node tests/layers.cjs`, `node tests/motion.cjs` and `node tests/studio.cjs`. See [development notes](studio/README.md#development) for details.

To refresh the gallery with browser screenshots, install Python Playwright and its Chromium browser, then run `python3 demo/screenshots.py` after rebuilding. Each capture starts in a fresh browser context with the bundled projects. Run `python3 studio/package.py` to include the new images in the ZIP.

## License and references

The code and bundled original example artwork are available under the [MIT License](LICENSE). Keep the license notice when redistributing them.

[Saint11’s pixel art tutorials](https://saint11.art/blog/pixel-art-tutorials/) informed the study library. The repository includes a [link index](skills/astra/references/saint11.txt). Third-party tutorial images remain with their creators and are excluded from the distribution. Run `python3 skills/astra/scripts/tutorials.py --online` to populate a local reference cache.
