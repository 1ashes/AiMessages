// Normalize Windows backslash entry names in a zip to standard forward slashes.
// Filenames keep identical byte lengths, so offsets/CRCs stay valid.
import fs from 'node:fs'

const file = process.argv[2]
if (!file) throw new Error('Pass zip path')
const buf = fs.readFileSync(file)
let patched = 0

// Local file headers: 0x04034b50, name length at +26, extra length at +28
for (let i = 0; i < buf.length - 30; i++) {
  if (buf.readUInt32LE(i) !== 0x04034b50) continue
  const nameLen = buf.readUInt16LE(i + 26)
  const extraLen = buf.readUInt16LE(i + 28)
  for (let j = i + 30; j < i + 30 + nameLen; j++) {
    if (buf[j] === 0x5c) { buf[j] = 0x2f; patched++ }
  }
  const dataSize = buf.readUInt32LE(i + 18)
  i += 30 + nameLen + extraLen + dataSize - 1
}

// Central directory headers: 0x02014b50, name length at +28, extra at +30, comment at +32
for (let i = 0; i < buf.length - 46; i++) {
  if (buf.readUInt32LE(i) !== 0x02014b50) continue
  const nameLen = buf.readUInt16LE(i + 28)
  const extraLen = buf.readUInt16LE(i + 30)
  const commentLen = buf.readUInt16LE(i + 32)
  for (let j = i + 46; j < i + 46 + nameLen; j++) {
    if (buf[j] === 0x5c) { buf[j] = 0x2f; patched++ }
  }
  i += 46 + nameLen + extraLen + commentLen - 1
}

fs.writeFileSync(file, buf)
console.log('Normalized separators:', patched)
