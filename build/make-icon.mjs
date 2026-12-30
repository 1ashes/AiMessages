// Generates the Windows app icon (256x256 PNG) with no external image libraries.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const S = 256

function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) {
    c ^= b
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0)
  return Buffer.concat([head, data, crc])
}

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const cx = Math.min(Math.max(x, x0 + r), x1 - r)
  const cy = Math.min(Math.max(y, y0 + r), y1 - r)
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

function inTail(x, y) {
  // Speech bubble tail at lower-left
  const ax = 84, ay = 160, bx = 66, by = 196, cx = 122, cy = 162
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  const A = [ax, ay], B = [bx, by], C = [cx, cy]
  const d1 = s(A, B, [x, y]), d2 = s(B, C, [x, y]), d3 = s(C, A, [x, y])
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))
}

const rows = []
for (let y = 0; y < S; y++) {
  const row = Buffer.alloc(1 + S * 4)
  for (let x = 0; x < S; x++) {
    const o = 1 + x * 4
    const bg = inRoundedRect(x, y, 6, 6, 250, 250, 58)
    const bubble = inRoundedRect(x, y, 54, 62, 202, 168, 38) || inTail(x, y)
    if (bubble) {
      row[o] = 255; row[o + 1] = 255; row[o + 2] = 255; row[o + 3] = 255
    } else if (bg) {
      const t = (x + y) / (2 * S)
      row[o] = Math.round(10 + t * 0)
      row[o + 1] = Math.round(132 - t * 40)
      row[o + 2] = Math.round(255 - t * 30)
      row[o + 3] = 255
    } else {
      row[o] = 0; row[o + 1] = 0; row[o + 2] = 0; row[o + 3] = 0
    }
  }
  rows.push(row)
}

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(S, 0)
ihdr.writeUInt32BE(S, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 6 // RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(Buffer.concat(rows), { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
])

const out = path.join('build', 'icon.png')
fs.mkdirSync('build', { recursive: true })
fs.writeFileSync(out, png)
console.log('Wrote', out, png.length, 'bytes')
