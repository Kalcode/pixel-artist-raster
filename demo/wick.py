"""Wick, night keeper of the Shoal. Run with an empty destination."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "skills/astra/scripts"))
from pixel import Grid, frame, sprite, flat, png, dump
from astra import init, save, compare

# Ink, wine, brick, vermilion, peach, sun, paper, kelp, jade, verdigris,
# foam, navy, slate, ochre, gold, mist
PAL = "171631 49213c a03340 eb5040 ff9160 ffce68 fff4c7 10344a 126064 239286 6ed4ae 273053 526083 b06237 ee993c b9d4cb"


def grid():
    return Grid(48, 48)


def beacon(g, x, y, glow="6"):
    g.stamp(
        x,
        y,
        """
.......1.......
......161......
......141......
.....13331.....
...113444311...
..13445544331..
.1111111111111.
...1C11111C1...
...1D16661C1...
...1D16761C1...
...1D16661C1...
.1111111111111.
.1B18188818181.
.1111111111111.
...17777GDD1...
...1777GGDD1...
..15544333321..
..14444333221..
..14443332221..
.11777GGDDDC11.
.17777GGGDDDC1.
""".replace(
            "6", glow
        ),
    )


def house(dy, glow, style):
    g = grid()
    if style == "bell":
        g.oval(19, 10 + dy, 21, 24, "1").oval(21, 12 + dy, 17, 20, "E")
        g.oval(24, 15 + dy, 11, 11, "1").oval(25, 16 + dy, 9, 9, "6")
        g.rect(28, 15 + dy, 2, 10, "2").rect(24, 19 + dy, 11, 2, "2")
        g.rect(17, 25 + dy, 25, 4, "1").rect(18, 26 + dy, 23, 2, "F")
        g.oval(26, 6 + dy, 7, 7, "1").oval(28, 8 + dy, 3, 3, "F")
    elif style == "sail":
        g.rect(28, 4 + dy, 2, 25, "1")
        for i in range(18):
            g.line(
                30, 6 + dy + i, 30 + int(i * 0.75), 6 + dy + i, "7" if i < 13 else "4"
            )
        g.rect(18, 24 + dy, 26, 4, "1").rect(20, 25 + dy, 22, 2, "E")
        g.stamp(19, 4 + dy, "444444444\n.33334444\n...333333")
    else:
        beacon(g, 22, 2 + dy, glow)
        g.stamp(30, 3 + dy, "44....44\n3444444.\n..333...")
    g.stamp(
        17,
        21 + dy,
        """
........111111111.......
.....111BBBBBAAAA11.....
...11BABBBBA99999AA11...
..1BBAAA99988888889AA1..
.1BAAA99888111111889A1..
.1AAA99881199999A18891..
1BAA9988199AABBA9A18991.
1BA998819AB9999BA918991.
1AA998819B981189A918981.
1A9988819A9888999188981.
1A998881899999991888981.
.199888818888811888981..
.199988881111188889981..
..1899988888888899981...
...18899999999999881....
....118888888888811.....
......11111111111.......
""",
    )
    return g


def feet():
    g = grid()
    for x, y in [(31, 34), (24, 35), (15, 35)]:
        g.stamp(
            x,
            y,
            """
..11111...
.1544431..
154311431.
1431..131.
131....121
11......11
""",
        )
    return g


def face(dy, blink):
    g = grid()
    g.stamp(
        8,
        25 + dy,
        """
.......111111.....
....11155554411...
..11555554444431..
.1555544444444431.
.15444444444444331
154444444444443331
144555444444433321
145555544443333221
.1444444433333221.
..11333333222211..
.....111111111....
""",
    )
    for x in (10, 17):
        g.rect(x + 1, 22 + dy, 4, 6, "1").rect(x + 2, 23 + dy, 2, 5, "4")
        g.stamp(
            x,
            19 + dy,
            (
                """
.1111.
1777G1
1711G1
1111G1
1111G1
.1111.
"""
                if not blink
                else """
......
......
.1111.
144451
111111
.1111.
"""
            ),
        )
    g.stamp(12, 30 + dy, "1....1\n.1111.")
    return g


def claw(dy):
    g = grid()
    g.stamp(
        1,
        24 + dy,
        """
....11.....
..1151..11.
.15541.151.
15543115431
15443154331
15444444331
14444443331
.144433331.
..1333331..
...11221...
.....1111..
""",
    )
    return g


def arm(dy):
    g = grid()
    g.stamp(
        21,
        29 + dy,
        """
..11...11...
.1541.1541..
15443154431.
15544444431.
.1544444331.
.1444433321.
..13333321..
...111111...
""",
    )
    return g


def finish(layers, body, shell, hand, blink, glow, phase):
    face = layers["Face"]
    for x in (9, 17):
        face.rect(x, 18 + body, 7, 7, ".")
        face.stamp(
            x,
            18 + body,
            (
                """
..111..
.17771.
1777771
1711771
1111771
1G11GG1
.11111.
"""
                if not blink
                else """
.......
.......
.......
.11111.
1555441
1111111
.14441.
"""
            ),
        )
    # Carry the arch of the smile into a raised cheek.
    face.stamp(11, 29 + body, "4455444444\n4444444144\n4411111444\n5544444444")
    claw = layers["Claw"]
    claw.stamp(4, 32 + hand, ".3333311\n..1222331\n...111111")
    layers["Arm"].stamp(23, 32 + body, "55444433\n44444333")
    legs = grid()
    for x, y in [(33, 33), (25, 34), (16, 34)]:
        legs.stamp(
            x,
            y,
            """
.1111.....
1554311...
14315431..
.11115431.
.....1431.
......141.
......131.
......111.
""",
        )
    legs.stamp(
        11,
        34,
        """
...11111
..155431
.154311.
14311...
141.....
131.....
111.....
""",
    )
    layers["Feet"] = legs
    g = layers["Shell"]
    g.stamp(
        23,
        8 + shell,
        """
1111111111111
..1FFFF6FE1..
..1677776F1..
..1677776F1..
..1F6666FE1..
1111111111111
1BA1AA1AA1A91
1111111111111
""".replace(
            "7", glow if glow != "6" else "7"
        ),
    )
    if phase in (2, 3):
        g.rect(26, 9 + shell, 6, 3, "7")
    g.stamp(27, 16 + shell, "77GGDD1\n7GGDDD1")
    g.rect(30, 2 + shell, 10, 4, ".")
    g.stamp(
        30,
        3 + shell,
        (
            "44....44\n3444444.\n..333..."
            if phase < 2 or phase > 4
            else "44...444\n344444..\n..333..."
        ),
    )
    g.stamp(28, 5 + shell, "3331")
    g.stamp(26, 6 + shell, "3544431")
    # Separate the curl from the tip of the claw.
    g.stamp(
        26,
        25 + shell,
        "88111111889A1\n11999AAA18891\n99AABBA9A1899\nAB99999BA9189\nB981119A91898\nA988899918898\n8999999188898",
    )


def keeper(style="tower", animated=False, rough=False, polish=True):
    poses = [
        (460, 0, 0, 0, False, "6"),
        (140, 0, -1, 0, False, "6"),
        (200, -1, -1, -1, False, "7"),
        (240, -1, -1, 0, False, "7"),
        (120, -1, 0, 0, False, "6"),
        (300, 0, 0, 0, False, "6"),
        (100, 0, 0, 0, True, "F"),
        (240, 0, 0, 0, False, "6"),
    ]
    frames = []
    for ms, shell, body, hand, blink, glow in poses if animated else poses[:1]:
        layers = dict(
            Feet=feet(),
            Shell=house(shell, glow, style),
            Face=face(body, blink),
            Claw=claw(hand),
            Arm=arm(body),
        )
        if polish:
            finish(layers, body, shell, hand, blink, glow, len(frames))
        if rough:
            groups = dict(zip("123456789ABCDEFG", "114447788AA81847"))
            for g in layers.values():
                g.paint(g, groups)
        frames.append(frame(ms, **layers))
    return sprite(48, 48, PAL, frames, [23, 40])


def final_loop():
    s = keeper(animated=True)
    for f in s["frames"]:
        layers = f["layers"]
        feet = Grid(48, 48, layers["Feet"])
        feet.rect(15, 37, 3, 1, ".").rect(15, 36, 3, 1, "1")
        layers["Feet"] = feet.data()
        shell = Grid(48, 48, layers["Shell"])
        tip = 1 if shell.get(29, 1) == "1" else 2
        shell.rect(32, tip + 3, 3, 1, ".")
        layers["Shell"] = shell.data()
    return s


def buoy():
    g = Grid(24, 24)
    g.stamp(
        3,
        2,
        """
.......1111.......
......1F6611......
......161.11......
.......1111.......
.....11F6FE11.....
....1F666FFEE1....
....1111111111....
.....16777661.....
.....1F7776F1.....
.....1F6666F1.....
....1111111111....
...1BBAAAAA9981...
..1BAA9999999881..
.1111111111111111.
155544444444333321
144444443333332221
.1111111111111111.
..1GG777GGGGDDC1..
...1A9999998881...
....1111111111....
""",
    )
    return sprite(24, 24, PAL, [frame(Beacon=g)], [12, 21])


def run(root):
    r = root / "wick"
    init(
        r,
        "Wick • Tidepool lighthouse keeper. Warm, slightly lopsided, instantly legible. 48px side view, light from upper left. Keep one palette across the harbor.",
    )
    board = Grid(144, 48)
    for i, (style, note) in enumerate(
        [
            ("bell", "A • A heavy diving bell suggests salvage more than navigation."),
            ("sail", "B • The sail makes a lively triangle but hides the light."),
            (
                "tower",
                "C • The striped lighthouse reads from afar. Choose this direction.",
            ),
        ]
    ):
        s = keeper(style, rough=True, polish=False)
        save(r, s, "concept", note, "001" if i else None)
        board.stamp(i * 48, 0, flat(s, 0))
    png(root / "concepts.png", board, PAL.split(), 5)
    save(
        r,
        keeper(rough=True),
        "low-fi",
        "Lock the short stance, tall roof and two separate claws.",
    )
    save(
        r,
        keeper(polish=False),
        "hi-fi",
        "Cool patina against warm coral. Keep windows bright and simplify the spiral.",
    )
    save(
        r,
        keeper(),
        "cleanup",
        "Open the eyes, brighten the lamp, separate the leg clusters and reconnect the claw.",
    )
    save(
        r,
        keeper(animated=True),
        "idle",
        "Lead with the chest, follow with the shell, settle, blink. Fixed feet.",
    )
    save(
        r,
        final_loop(),
        "final",
        "Separate the pennant from the roof and open the space between the front legs. Retain the pointed finial and one-pixel eye reflections.",
    )
    compare(keeper(rough=True), final_loop(), root / "refinement.png")
    init(
        root / "buoy",
        "A matching marker at the edge of the harbor. Same palette and light.",
    )
    save(
        root / "buoy",
        buoy(),
        "hi-fi",
        "Repeat brass fixture, striped base and teal rim.",
    )
    import harbor

    prop = flat(buoy(), 0)
    light = Grid(24, 24).stamp(0, 0, prop.select(0, 0, 24, 13))
    hull = prop.rect(0, 0, 24, 13, ".")
    save(
        root / "buoy",
        sprite(24, 24, PAL, [frame(Hull=hull, Lantern=light)], [12, 21]),
        "final",
        "The one-pixel gap is the brass hanging ring. Keep it open. Separate the lantern for relighting.",
    )
    harbor.render(root, final_loop(), buoy())


if __name__ == "__main__":
    run(Path(sys.argv[1]))
