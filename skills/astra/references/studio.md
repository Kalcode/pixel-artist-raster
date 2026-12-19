# Working at game scale

## Design

Start with the intended camera and test background. A 16 px face may have space for only a gaze and a single defining feature. Spend that space on expression. Make the contour answer what the character is carrying and where they are facing. Offset mirrored features. Check negative space around hands, ears and equipment. Fill the sprite with one color to test it.

Work big to small. Block the light and shadow masses first. Squint at a grayscale preview. If the face and torso merge, move a value boundary before adding an outline. Keep the brightest accents near the subject of attention. Reuse colors between materials to hold a set together.

## Deliberate marks

Read each contour as a sequence of horizontal or vertical runs. On a shallow curve, try 4, 3, 2, 2, 1. A jump from 3 to 1 and back to 3 often produces a bump. Watch for doubled inside corners. Look at the negative shape too. Preserve angular joints where they express structure.

Find thin stripes of shading that follow another edge pixel for pixel. Break this banding by changing the width of the shadow or joining it to a larger shape. Use intermediate colors on the solid side of a steep value transition sparingly. Avoid baking background colors into transparent edges. Resolve a lone pixel by testing both removal and attachment. Keep an eye glint or a distant star when it has a job.

## Light and materials

Pick a light direction and mark the planes facing it. Separate cast shadows from form shadows. Let warm light turn toward cooler shadows when the environment supports it. Compare neighboring colors in grayscale. A hue change alone can disappear in motion. Avoid uniformly darkening all edges.

Metal reads from sharp dark-to-light jumps. Let a highlight wrap across adjacent planes. Cloth wants wider shapes that turn at tension points. Describe wood grain with broken marks following the length. Use texture in a few patches near transitions. Leave areas of rest.

## Motion

Establish contact poses and a fixed ground anchor. Track the head, pelvis and load on separate layers. Lead with the source of force and let weight follow. Delay loose accessories. Use holds to express timing before adding in-betweens. One pixel is a large translation on a small sprite. Try changing coverage at one edge instead of moving the whole mass.

Watch loops against both backgrounds. Inspect the transition from last to first, including the combined duration of repeated poses. Look for swimming highlights, accidental thinning, volume changes and foot slide. Review the sheet at game scale with neighboring assets before export.

## Study sources

The technique notes are original guidance. For further study see Saint11's [cluster sketching](https://saint11.art/pixel_art_articles/article2/), [animation](https://saint11.art/pixel_art_articles/article3/), [shading](https://saint11.art/pixel_art_articles/article4/) and [anti-aliasing and banding](https://saint11.art/pixel_art_articles/article5/).

The saved URL list indexes [Saint11's gallery](https://saint11.art/blog/pixel-art-tutorials/). Use scripts/tutorials.py --online to populate a private cache or --source PATH for a local ZIP or directory. Check index.json for decoded frames, then view relevant frames in sequence. For movement start with characterIdle, Easings and loop. For contour work use Silhouette, Outlines and Fundamentals. For surface studies try Metal, Wood and Fabric. Attribute references and keep downloaded files outside the distributed skill. Only describe a tutorial as reviewed after viewing it.
