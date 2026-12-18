// 128 x 128 m wear and mowing atlas. Texture coordinates stay fixed in pitch
// space while the apparent brightness of the bent blades varies with azimuth.
function Sward(blade, rough, side) {
  const state = { draw, version: Look.serial, side },
    size = 1024;
  function cell(img, n) {
    let el = document.createElement("canvas");
    el.width = el.height = n;
    const a = el.getContext("2d");
    a.drawImage(img, 0, 0, n, n);
    return a.getImageData(0, 0, n, n).data;
  }
  const leaf = cell(blade, size),
    soil = cell(rough, 512),
    detail = new Int8Array(1 << 20);
  const light = Look.light,
    wet = light.wet,
    mode = Look.cfg.stripes;
  const paint = (state.paint = document.createElement("canvas"));
  paint.width = paint.height = 128;
  const c = paint.getContext("2d"),
    paintData = c.createImageData(128, 128);
  for (let i = 0; i < detail.length; i++) {
    let t = i * 4,
      m = ((i >> 11) * 512 + ((i & 1023) >> 1)) * 4;
    const ao = (soil[m + 1] - 203) * 0.21,
      spec = (255 - soil[m]) * (wet ? 0.85 : 0.22);
    detail[i] = Math.min(
      95,
      Math.max(
        -86,
        (leaf[t] - 96) * 1.36 +
          (leaf[t + 1] - 128) * 0.72 -
          (leaf[t + 2] - 128) * 0.51 +
          ao +
          spec -
          4,
      ),
    );
    if (i < 16384) {
      let l = i * 4;
      paintData.data[l] = 251;
      paintData.data[l + 1] = 255;
      paintData.data[l + 2] = 228;
      paintData.data[l + 3] = Math.max(80, 205 + detail[i] * 2);
    }
  }
  c.putImageData(paintData, 0, 0);
  const mips = [detail];
  for (let s = size; s > 64; s >>= 1) {
    let prev = mips.at(-1),
      d = new Int8Array((s * s) / 4);
    for (let j = 0, i = 0; j < s; j += 2)
      for (let x = 0; x < s; x += 2) {
        const p = j * s + x;
        d[i++] = (prev[p] + prev[p + 1] + prev[p + s] + prev[p + s + 1]) >> 2;
      }
    mips.push(d);
  }
  const wear = new Uint8Array(512 * 512),
    mow = new Int8Array(wear.length);
  for (let y = 0, j = 0; y < 512; y++)
    for (let x = 0; x < 512; x++, j++) {
      let u = (x - 256) / 4,
        v = (y - 256) / 4,
        dx = Math.abs(u),
        dy = Math.abs(v);
      let dirt = Math.max(
        0,
        1 - ((dx - 51) ** 2 + v * v * 0.36) / 21,
        0.76 - (u * u + v * v) * 0.04,
        1 - (dy - 34.3) ** 2 * 0.26 - Math.max(0, dx - 14) * 0.27,
        0.29 - (dy - 33) ** 2 * 0.4,
      );
      wear[j] = Math.max(
        0,
        Math.min(
          255,
          16 +
            161 * dirt +
            18 * Math.sin(u * 0.9 + Math.sin(v * 2)) * Math.cos(v * 0.74) +
            detail[(j * 7) & 1048575] * 0.43,
        ),
      );
      let a = Math.sin((u * Math.PI) / 5.2),
        b = Math.cos((v * Math.PI) / 6);
      mow[j] =
        mode === "off" || dx > 52 || dy > 33
          ? 0
          : Math.sign(
              mode === "checks"
                ? a * b
                : mode === "circles"
                  ? Math.cos(Math.hypot(u, v) * 0.74)
                  : a,
            );
    }
  function draw(buf, cx, cz, cy, dist, F, W, H, h, co, si, side) {
    state.side = side;
    const w = buf.width,
      rows = buf.height,
      p = buf.data;
    const lean = 6 + 5 * Math.cos(Look.view + 0.73),
      fine = Look.cfg.detail,
      fade = light.lamps ? 0.72 : 1;
    const sg = side > 1 ? -1 : 1;
    for (let y = 0, j = 0; y < rows; y++) {
      let k = (y + 0.5) / rows,
        d = (cy * F) / (k * (H - h)),
        pixel = (d * W) / F / w;
      let x = cx + (dist - d) * si - w * 0.5 * pixel * co,
        z = cz - dist + (dist - d) * co + w * 0.5 * pixel * si;
      let u = sg * (side % 2 ? z + 53 : x),
        v = sg * (side % 2 ? -x : z + 34);
      const du = pixel * sg * (side % 2 ? -si : co),
        dv = pixel * sg * (side % 2 ? -co : -si);
      const lod = Math.max(0, Math.min(4, Math.floor(Math.log2(pixel * 106)))),
        tex = mips[lod],
        s = size >> lod,
        mask = s - 1,
        f = 130 >> lod;
      const strength = fine ? Math.min(1, Math.max(0, (22 - d) * 0.073)) : 0;
      const r = 117 - 56 * k,
        g = 162 - 39 * k,
        b = 73 - 31 * k;
      for (let i = 0; i < w; i++, j += 4, u += du, v += dv) {
        let a = ((((v + 64) * 4) & 511) << 9) + (((u + 64) * 4) & 511);
        let e = tex[((v * f) & mask) * s + ((u * f) & mask)];
        const patch = detail[(((v * 17) & 1023) << 10) + ((u * 17) & 1023)];
        const dust = wear[a] * 0.119;
        let val = mow[a] * lean + e * (0.3 + strength * 0.41) + patch * 0.22;
        if (wet) val += Math.max(0, patch - 4) * 0.56 + 8 * (1 - k);
        p[j] = (r + val + dust * 1.1) * fade;
        p[j + 1] = (g + val - dust * 0.58) * fade;
        p[j + 2] = b + val * 0.58 + dust * 0.24 + (wet ? 20 : 0);
        // Short tufts lean into their neighbours in the near field.
        if (strength > 0 && e > 35 && patch > 11 && y > 7) {
          const length = (strength * (1.85 + (patch & 3))) | 0;
          for (let t = 1; t <= length; t++) {
            let l = j - 4 * (t * w - (t >> 2));
            p[l] = (r + val) * fade;
            p[l + 1] = (g + val + 4) * fade;
            p[l + 2] = b + val * 0.54 + (wet ? 20 : 0);
          }
        }
        p[j + 3] = 255;
      }
    }
  }
  return state;
}
