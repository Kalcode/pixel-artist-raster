"""A separate 16px inventory study."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "skills/astra/scripts"))
from pixel import Grid, frame, sprite, png, dump
from astra import save, init

p = Path(sys.argv[1]) / "moon"
init(
    p,
    "Astra selects a luminous teal night-sight potion with a brass cork, for a dark inventory grid. 16x16 front view. Alternatives: round moon flask, tall tonic, pyramid elixir.",
)


def g():
    return Grid(16, 16)


pal = "211833 534479 908ac4 d1edff fffcd8 156774 18bca7 87ffe3 b3563f f3aa51"
board = Grid(48, 16)
for i, name in enumerate(["Moon", "Tonic", "Pyramid"]):
    shape = g().rect(5, 0, 6, 4, "1").rect(4, 3, 8, 2, "1")
    if i == 0:
        shape.oval(2, 5, 12, 11, "1")
    elif i == 1:
        shape.rect(6, 5, 4, 3, "1").rect(4, 8, 8, 7, "1")
    else:
        for y in range(5, 15):
            shape.rect(6 - (y - 5) // 2, y, 4 + 2 * ((y - 5) // 2), 1, "1")
    board.stamp(16 * i, 0, shape)
    save(p, sprite(16, 16, pal, [frame(Bottle=shape)]), "concept", name)
png(p / "ideas.png", board, pal.split(), 10)


def make(rows):
    solid = g().stamp(0, 0, rows)

    def separate(keys):
        return Grid(
            16, 16, ["".join(c if c in keys else "." for c in r) for r in solid.data()]
        )

    return sprite(
        16,
        16,
        pal,
        [
            frame(
                Glass=separate("1234"),
                Potion=separate("678"),
                Cork=separate("9A"),
                Glints=separate("5"),
            )
        ],
        [8, 14],
    )


base = """
.....111111.....
.....1AAA91.....
....11111111....
....14444441....
....11222211....
.....122221.....
....12222221....
...1222222221...
..127777777721..
..127777777721..
..127777777721..
..127777777721..
...1277777721...
....12777721....
.....111111.....
................
"""
save(
    p,
    make(base),
    "low-fi",
    "Astra chose Moon for liquid visibility, opened up the rim and left one bottom pixel clear.",
    "001",
)
detail = """
.....111111.....
.....1AAA91.....
....11111111....
....15444331....
....11222211....
.....143321..5..
....14432221555.
...15432222215..
..154887778831..
..147778887631..
..137777776621..
..137777766621..
...1366666621...
....13333321....
.....111111.....
................
"""
save(p, make(detail), "hi-fi", "Add star, glints and a wavy meniscus against shadow.")
better = (
    detail.replace("....15444331....", "....15444331..5.")
    .replace("....11222211....", "....11222211.555")
    .replace(".....143321..5..", ".....143321...5.")
    .replace("....14432221555.", "....14432221....")
    .replace("...15432222215..", "...1543222221...")
    .replace("..137777776621..", "..137775776621..")
)
save(
    p,
    make(better),
    "cleanup",
    "Lift the star away from the glass to eliminate a tangent. Keep a single bright bubble to imply magic.",
)
