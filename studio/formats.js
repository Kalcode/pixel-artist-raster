// All exports are composed locally. No canvas encoding is needed for GIF or Aseprite.
function u16(n) {
  return [n & 255, (n >>> 8) & 255];
}
function u32(n) {
  return [...u16(n), ...u16(n >>> 16)];
}
function utf(s) {
  return Array.from(new TextEncoder().encode(s));
}
function rgb(hex) {
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}
function aseFile(art, tags = []) {
  validate(art);
  const [w, h] = art.size,
    pal = art.palette.map(rgb);
  const chunk = (kind, b) => [...u32(b.length + 6), ...u16(kind), ...b];
  const frames = art.frames.flatMap((frame, i) => {
    let chunks = [];
    if (!i) {
      if (tags.length) {
        chunks.push(
          chunk(0x2018, [
            ...u16(tags.length),
            ...Array(8).fill(0),
            ...tags.flatMap((t) => {
              const label = utf(t.name);
              return [
                ...u16(t.from),
                ...u16(t.to),
                ...Array(13).fill(0),
                ...u16(label.length),
                ...label,
              ];
            }),
          ]),
        );
      }
      for (const name of Object.keys(frame.layers)) {
        const b = utf(name);
        chunks.push(chunk(0x2004, [1, ...Array(11).fill(0), 255, 0, 0, 0, ...u16(b.length), ...b]));
      }
      chunks.push(
        chunk(0x2019, [
          ...u32(pal.length),
          ...u32(0),
          ...u32(pal.length - 1),
          ...Array(8).fill(0),
          ...pal.flatMap((c) => [0, 0, ...c, 255]),
        ]),
      );
    }
    Object.values(frame.layers).forEach((rows, j) => {
      const bytes = [...rows.join("")].flatMap((c) =>
        c === "." ? [0, 0, 0, 0] : [...pal[keys.indexOf(c) - 1], 255],
      );
      chunks.push(
        chunk(0x2005, [
          ...u16(j),
          0,
          0,
          0,
          0,
          255,
          ...Array(9).fill(0),
          ...u16(w),
          ...u16(h),
          ...bytes,
        ]),
      );
    });
    const data = chunks.flat();
    return [
      ...u32(data.length + 16),
      0xfa,
      0xf1,
      ...u16(chunks.length),
      ...u16(frame.ms),
      0,
      0,
      ...u32(chunks.length),
      ...data,
    ];
  });
  const header = [
    ...u32(128 + frames.length),
    0xe0,
    0xa5,
    ...u16(art.frames.length),
    ...u16(w),
    ...u16(h),
    32,
    0,
    1,
    0,
    0,
    0,
    ...u16(art.frames[0].ms),
    ...Array(12).fill(0),
    ...u16(pal.length),
    1,
    1,
  ];
  return new Uint8Array([...header, ...Array(128 - header.length).fill(0), ...frames]);
}
function gifFile(art) {
  validate(art);
  const [w, h] = art.size,
    bytes = [
      ...utf("GIF89a"),
      ...u16(w),
      ...u16(h),
      0xf5,
      0,
      0,
      0,
      0,
      0,
      ...art.palette.flatMap(rgb),
      ...Array((63 - art.palette.length) * 3).fill(0),
      33,
      255,
      11,
      ...utf("NETSCAPE2.0"),
      3,
      1,
      0,
      0,
      0,
    ];
  art.frames.forEach((f, i) => {
    bytes.push(33, 249, 4, 9, ...u16(f.ms / 10), 0, 0, 44, 0, 0, 0, 0, ...u16(w), ...u16(h), 0, 6);
    // Short literal blocks keep all codes seven bits wide.
    let buf = 0,
      bits = 0,
      stream = [];
    function emit(v) {
      buf |= v << bits;
      bits += 7;
      if (bits >= 8) {
        stream.push(buf & 255);
        buf >>>= 8;
        bits -= 8;
      }
    }
    Array.from(composite(art, i).join("")).forEach((c, k) => {
      if (k % 50 === 0) emit(64);
      emit(keys.indexOf(c));
    });
    emit(65);
    if (bits) stream.push(buf);
    for (let j = 0; j < stream.length; j += 255) {
      const part = stream.slice(j, j + 255);
      bytes.push(part.length, ...part);
    }
    bytes.push(0);
  });
  return new Uint8Array([...bytes, 59]);
}
function sheet(art) {
  const c = document.createElement("canvas"),
    [w, h] = art.size;
  c.width = w * art.frames.length;
  c.height = h;
  art.frames.forEach((_, i) =>
    c.getContext("2d").drawImage(paint(document.createElement("canvas"), art, i), w * i, 0),
  );
  return c;
}
function timings(art) {
  const [w, h] = art.size;
  return {
    size: art.size,
    anchor: art.anchor,
    frames: art.frames.map((f, i) => ({ rect: [i * w, 0, w, h], ms: f.ms })),
  };
}
function importPNG(image) {
  const c = document.createElement("canvas"),
    w = image.naturalWidth,
    h = image.naturalHeight;
  check(w <= 128 && h <= 128, "Choose a PNG up to 128 × 128.");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const buf = ctx.getImageData(0, 0, w, h).data,
    palette = [],
    g = grid(w, h);
  for (let i = 0; i < buf.length; i += 4) {
    if (!buf[i + 3]) continue;
    check(buf[i + 3] === 255, "The PNG has semi-transparent edges. Use binary alpha.");
    const c = Array.from(buf.slice(i, i + 3))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
    if (!palette.includes(c)) palette.push(c);
    check(palette.length <= 59, "Please reduce the palette to 59 colors.");
    g.at((i / 4) % w, Math.floor(i / 4 / w), keys[palette.indexOf(c) + 1]);
  }
  return validate({
    version: 1,
    size: [w, h],
    palette: palette.length ? palette : ["121526"],
    frames: [{ ms: 150, layers: { Imported: g.rows() } }],
    anchor: [Math.floor(w / 2), h - 1],
  });
}
