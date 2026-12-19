"""Two hand-directed loops sharing the five layers of Wick's original idle."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "skills/astra/scripts"))
from pixel import Grid, frame, sprite, flat, png, dump

idle = json.loads((ROOT / "showcase/wick/008/sprite.json").read_text())


def layer(name, dx=0, dy=0, pose=0):
    return Grid(48, 48).stamp(dx, dy, idle["frames"][pose]["layers"][name])


def scuttle():
    # The far and near pairs take alternating steps. Along the planted arc
    # the tip moves to the right as the body travels left.
    path = [(-2, 0), (-1, 0), (0, 0), (1, 0), (2, 0), (2, -1), (0, -3), (-2, -2)]
    poses = []
    for i, ms in enumerate((100, 90, 80, 110) * 2):
        body = [0, -1, -1, 0][i % 4]
        lift = [0, 0, -1, -1][i % 4]
        feet = Grid(48, 48)
        for j, (hip, toe, direction) in enumerate(
            [(16, 12, -1), (19, 23, 1), (26, 32, 1), (34, 40, 1)]
        ):
            dx, dy = path[(i + (4 if j in (1, 3) else 0)) % 8]
            y = 40 + j % 2 + dy
            knee_x = toe + dx - direction
            knee_y = 36 + body + min(0, dy + 1)

            def bone(x0, y0, x1, y1):
                n = max(abs(x1 - x0), abs(y1 - y0), 1)
                return [
                    (round(x0 + (x1 - x0) * t / n), round(y0 + (y1 - y0) * t / n))
                    for t in range(n + 1)
                ]

            points = bone(hip, 34 + body, knee_x, knee_y) + bone(
                knee_x, knee_y, toe + dx, y - 1
            )
            for x, yy in points:
                feet.rect(x - 1, yy - 1, 3, 3, "1")
            for x, yy in points:
                feet.at(x, yy, "5" if yy <= knee_y else "4" if yy < y - 1 else "3")
        poses.append(
            frame(
                ms,
                Feet=feet,
                Shell=layer("Shell", 0, lift, 2 if i in (2, 3, 6, 7) else 0),
                Face=layer("Face", 0, body),
                Claw=layer("Claw", int(i in (1, 2)), body - int(i in (5, 6))),
                Arm=layer("Arm", [0, 1, 2, 1, 0, -1, -2, -1][i], body),
            )
        )
    return sprite(48, 48, " ".join(idle["palette"]), poses, idle["anchor"])


def snap():
    poses = []
    for i, (ms, body, back, x, y) in enumerate(
        [
            (450, 0, 0, 0, 0),
            (130, 1, 0, 2, 1),
            (170, 2, 1, 3, 0),
            (60, 0, 1, 0, -4),
            (100, -1, 0, -1, -5),
            (100, -1, -1, -1, -4),
            (150, 0, -1, 0, -2),
            (260, 0, 0, 0, 0),
        ]
    ):
        claw = layer("Claw", x, y)
        face = layer("Face", body, 0, 6 if i == 4 else 0)
        if i in (3, 4, 5):
            claw.line(8, 29 + y, 12, 31, "1").line(7, 30 + y, 11, 32, "1")
            claw.line(8, 30 + y, 11, 31, "3")
        if i in (4, 5):
            claw.stamp(4 + x, 24 + y, ".11111\n1554431\n5444431\n444443")
            if i == 4:
                claw.stamp(1, 13, "...6...6\n6..6..6.\n.6......\n...7..7.\n....7...")
            else:
                claw.stamp(0, 12, "...6....6\n6......\n.6.....")
        poses.append(
            frame(
                ms,
                Feet=layer("Feet"),
                Shell=layer("Shell", back, 0, 2 if i == 4 else 0),
                Face=face,
                Claw=claw,
                Arm=layer("Arm", back, -1 if i in (1, 2) else 0),
            )
        )
    return sprite(48, 48, " ".join(idle["palette"]), poses, idle["anchor"])


if __name__ == "__main__":
    clips = [
        dict(
            name="Scuttle",
            note="The near and far legs trade contact. The tower follows one beat behind.",
            art=scuttle(),
        ),
        dict(
            name="Snap",
            note="Wind up, shut the pincer, then settle back into the ready pose.",
            art=snap(),
        ),
    ]
    dump(ROOT / "showcase/wick-clips.json", clips)
