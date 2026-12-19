"""Dusk on the breakwater. All scenery drawn on the native grid."""
from pixel import Grid, flat, png
import subprocess
import tempfile
from pathlib import Path


def setting(wick, buoy, i):
    s = Grid(144, 80)
    s.rect(0, 0, 144, 80, "C").rect(0, 19, 144, 34, "H").rect(0, 33, 144, 20, "I")
    s.rect(0, 42, 144, 7, "J").rect(0, 49, 144, 31, "8")
    s.oval(96, 10, 17, 17, "7").oval(93, 8, 16, 16, "C")
    for x, y in [
        (10, 9),
        (18, 27),
        (46, 7),
        (79, 18),
        (122, 8),
        (86, 31),
        (129, 22),
        (62, 5),
        (95, 6),
        (33, 13),
        (6, 21),
        (116, 16),
    ]:
        s.at(x, y, "G")
    for x, y in [(26, 6), (74, 9), (136, 13)]:
        s.line(x - 1, y, x + 1, y, "G").line(x, y - 1, x, y + 1, "G").at(x, y, "7")
    for x, y, n in [
        (5, 29, 11),
        (9, 28, 10),
        (0, 31, 26),
        (106, 30, 19),
        (111, 29, 17),
        (121, 31, 15),
        (96, 31, 7),
        (62, 39, 35),
        (68, 38, 12),
    ]:
        s.rect(x, y, n, 1, "K")
    for x, y in [(83, 27), (91, 23), (76, 26)]:
        s.stamp(x, y, "C...C\n.CCC.\n..C..")
    for x, y, w, h in [
        (116, 41, 40, 13),
        (125, 35, 30, 23),
        (-9, 39, 29, 15),
        (58, 45, 31, 8),
    ]:
        s.oval(x, y, w, h, "C")
    for x, y in [(125, 36), (134, 31), (139, 33), (6, 37), (13, 40), (68, 43)]:
        s.stamp(x, y, "..C..\n..C..\n.CCC.\n.CCC.\nCCCCC\n..C..")
    s.rect(0, 49, 144, 31, "8").rect(0, 49, 144, 4, "9")
    for x, y, n in [
        (5, 52, 16),
        (78, 55, 6),
        (64, 57, 7),
        (71, 49, 20),
        (58, 63, 32),
        (65, 67, 11),
        (80, 73, 13),
        (126, 62, 21),
        (119, 53, 34),
        (60, 71, 17),
        (97, 77, 11),
        (97, 66, 24),
        (135, 73, 9),
    ]:
        s.rect(x, y, n, 1, "9")
    for x, y, n in [
        (90, 49, 9),
        (98, 50, 15),
        (99, 53, 9),
        (94, 55, 8),
        (101, 57, 10),
        (82, 51, 3),
        (72, 60, 4),
        (131, 54, 6),
    ]:
        s.rect(x, y, n, 1, "B")
    # Piles behind the deck and the shadow beneath the planks.
    for x in (7, 33, 60):
        s.rect(x, 60, 7, 20, "1").rect(x + 1, 69, 2, 11, "C")
        s.rect(x - 2, 74, 11, 1, "9").rect(x + 2, 75, 7, 1, "8")
    s.rect(0, 60, 72, 8, "1").rect(0, 61, 71, 4, "2").rect(0, 61, 71, 1, "E")
    for x in (2, 13, 22, 34, 48, 58, 66):
        s.rect(x, 63, 4, 1, "E").rect(x + 5, 60, 1, 5, "1")
    for x in (4, 63):
        s.rect(x, 51, 7, 13, "1").rect(x + 1, 52, 5, 8, "2").rect(x + 1, 52, 5, 1, "F")
        s.rect(x, 55, 7, 2, "E").rect(x + 1, 55, 3, 1, "6")
    s.stamp(15, 19, flat(wick, i))
    s.oval(93, 64, 26, 4, "1")
    s.stamp(94, 44 - (i in (2, 3, 4)), flat(buoy, 0))
    for x, y, n, c in [
        (96, 66, 8, "A"),
        (108, 66, 10, "9"),
        (103, 68, 7, "E"),
        (100, 70, 6, "F"),
        (108, 72, 4, "E"),
        (104, 74, 4, "E"),
    ]:
        s.rect(x, y, n, 1, c)
    return s


def render(root, wick, buoy):
    colors = wick["palette"] + " 454875 806185 e99a85 c47a88".split()
    png(root / "harbor.png", setting(wick, buoy, 0), colors, 7)
    with tempfile.TemporaryDirectory() as d:
        args = []
        for i, f in enumerate(wick["frames"]):
            path = Path(d) / f"{i}.png"
            png(path, setting(wick, buoy, i), colors)
            args += ["-delay", str(f["ms"] // 10), str(path)]
        subprocess.run(
            [
                "magick",
                *args,
                "-sample",
                "600%",
                "-loop",
                "0",
                str(root / "harbor.gif"),
            ],
            check=True,
        )
