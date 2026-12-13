// Pure-JS JPEG decoder (baseline SOF0, extended SOF1, progressive SOF2) for
// host-side thumbnail fingerprinting without OS-specific image tools.

const ZIGZAG = new Uint8Array([
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40,
  48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29,
  22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54,
  47, 55, 62, 63,
])

// Precomputed 1D IDCT basis: COS[u * 8 + x] = alpha(u) * cos((2x+1)u*pi/16) / 2
const COS = new Float64Array(64)
for (let u = 0; u < 8; u++) {
  const alpha = u === 0 ? Math.SQRT1_2 : 1
  for (let x = 0; x < 8; x++)
    COS[u * 8 + x] = (alpha * Math.cos(((2 * x + 1) * u * Math.PI) / 16)) / 2
}

const clamp = (v) => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v))

function buildHuffman(counts, symbols) {
  const minCode = new Int32Array(17)
  const maxCode = new Int32Array(17).fill(-1)
  const valPtr = new Int32Array(17)
  const fastSym = new Uint8Array(256)
  const fastLen = new Uint8Array(256)
  let code = 0,
    ptr = 0
  for (let len = 1; len <= 16; len++) {
    const n = counts[len - 1]
    if (n) {
      valPtr[len] = ptr
      minCode[len] = code
      maxCode[len] = code + n - 1
      if (len <= 8) {
        const shift = 8 - len
        const span = 1 << shift
        for (let i = 0; i < n; i++) {
          const sym = symbols[ptr + i]
          const base = (code + i) << shift
          fastSym.fill(sym, base, base + span)
          fastLen.fill(len, base, base + span)
        }
      }
      ptr += n
      code += n
    }
    code <<= 1
  }
  return { minCode, maxCode, valPtr, symbols, fastSym, fastLen }
}

function idctBlock(coeff, qt, out, stride, outOffset, tmp) {
  // Dequantize + 1D horizontal IDCT into tmp
  for (let row = 0; row < 8; row++) {
    const r = row * 8
    const c0 = coeff[r] * qt[r],
      c1 = coeff[r + 1] * qt[r + 1],
      c2 = coeff[r + 2] * qt[r + 2],
      c3 = coeff[r + 3] * qt[r + 3],
      c4 = coeff[r + 4] * qt[r + 4],
      c5 = coeff[r + 5] * qt[r + 5],
      c6 = coeff[r + 6] * qt[r + 6],
      c7 = coeff[r + 7] * qt[r + 7]
    if (!(c1 | c2 | c3 | c4 | c5 | c6 | c7)) {
      const dc = c0 * COS[0]
      tmp[r] =
        tmp[r + 1] =
        tmp[r + 2] =
        tmp[r + 3] =
        tmp[r + 4] =
        tmp[r + 5] =
        tmp[r + 6] =
        tmp[r + 7] =
          dc
      continue
    }
    for (let x = 0; x < 8; x++) {
      tmp[r + x] =
        c0 * COS[x] +
        c1 * COS[8 + x] +
        c2 * COS[16 + x] +
        c3 * COS[24 + x] +
        c4 * COS[32 + x] +
        c5 * COS[40 + x] +
        c6 * COS[48 + x] +
        c7 * COS[56 + x]
    }
  }
  // 1D vertical IDCT + level shift (+128) + clamp
  for (let x = 0; x < 8; x++) {
    const t0 = tmp[x],
      t1 = tmp[8 + x],
      t2 = tmp[16 + x],
      t3 = tmp[24 + x],
      t4 = tmp[32 + x],
      t5 = tmp[40 + x],
      t6 = tmp[48 + x],
      t7 = tmp[56 + x]
    for (let y = 0; y < 8; y++) {
      const sum =
        t0 * COS[y] +
        t1 * COS[8 + y] +
        t2 * COS[16 + y] +
        t3 * COS[24 + y] +
        t4 * COS[32 + y] +
        t5 * COS[40 + y] +
        t6 * COS[48 + y] +
        t7 * COS[56 + y]
      out[outOffset + y * stride + x] = clamp(sum + 128)
    }
  }
}

export function decodeJpeg(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8)
    throw Error('Not a JPEG image')

  const qtables = new Array(4)
  const dcTables = new Array(4)
  const acTables = new Array(4)
  let width = 0,
    height = 0,
    progressive = false,
    resetInterval = 0,
    adobeTransform = null
  let components = null,
    maxH = 1,
    maxV = 1,
    mcusPerLine = 0,
    mcusPerColumn = 0
  let pos = 2

  const readU16 = () => {
    if (pos + 2 > data.length) throw Error('Truncated JPEG')
    const v = (data[pos] << 8) | data[pos + 1]
    pos += 2
    return v
  }

  function decodeScan(scanComps, ss, se, ah, al) {
    let bitBuf = 0,
      bitLen = 0,
      hitMarker = false

    const fillBits = (need) => {
      while (bitLen < need && !hitMarker && pos < data.length) {
        const b = data[pos++]
        if (b === 0xff) {
          while (pos < data.length && data[pos] === 0xff) pos++
          if (pos >= data.length) {
            hitMarker = true
            break
          }
          const next = data[pos++]
          if (next === 0x00) {
            bitBuf = (bitBuf << 8) | 0xff
            bitLen += 8
          } else {
            // Rewind to marker so caller / restart handler sees it
            pos -= 2
            hitMarker = true
            break
          }
        } else {
          bitBuf = (bitBuf << 8) | b
          bitLen += 8
        }
      }
    }

    const readBit = () => {
      if (bitLen === 0) fillBits(1)
      if (bitLen === 0) return 0
      bitLen--
      return (bitBuf >>> bitLen) & 1
    }

    const readBits = (n) => {
      if (n === 0) return 0
      if (bitLen < n) fillBits(n)
      if (bitLen < n) {
        const shift = n - bitLen
        const v = (bitBuf & ((1 << bitLen) - 1)) << shift
        bitLen = 0
        return v
      }
      bitLen -= n
      return (bitBuf >>> bitLen) & ((1 << n) - 1)
    }

    const receiveExtend = (n) => {
      const v = readBits(n)
      return v < 1 << (n - 1) ? v - ((1 << n) - 1) : v
    }

    const decodeHuff = (table) => {
      if (!table) throw Error('Missing JPEG Huffman table')
      if (bitLen < 8) fillBits(8)
      if (bitLen >= 8) {
        const peek = (bitBuf >>> (bitLen - 8)) & 0xff
        const len = table.fastLen[peek]
        if (len) {
          bitLen -= len
          return table.fastSym[peek]
        }
      }
      let code = 0
      for (let len = 1; len <= 16; len++) {
        code = (code << 1) | readBit()
        if (code <= table.maxCode[len])
          return table.symbols[table.valPtr[len] + (code - table.minCode[len])]
      }
      throw Error('Invalid JPEG Huffman code')
    }

    let eobrun = 0
    for (const sc of scanComps) sc.comp.pred = 0

    const decodeBaselineBlock = (sc, block, off) => {
      const t = decodeHuff(sc.dc)
      sc.comp.pred += t ? receiveExtend(t) : 0
      block[off] = sc.comp.pred
      for (let k = 1; k < 64; ) {
        const rs = decodeHuff(sc.ac)
        const s = rs & 15,
          r = rs >> 4
        if (s === 0) {
          if (r === 15) k += 16
          else break
        } else {
          k += r
          if (k >= 64) break
          block[off + ZIGZAG[k]] = receiveExtend(s)
          k++
        }
      }
    }

    const decodeDCFirst = (sc, block, off) => {
      const t = decodeHuff(sc.dc)
      sc.comp.pred += t ? receiveExtend(t) : 0
      block[off] = sc.comp.pred << al
    }

    const decodeDCRefine = (_sc, block, off) => {
      block[off] |= readBit() << al
    }

    const decodeACFirst = (sc, block, off) => {
      if (eobrun > 0) {
        eobrun--
        return
      }
      for (let k = ss; k <= se; ) {
        const rs = decodeHuff(sc.ac)
        const s = rs & 15,
          r = rs >> 4
        if (s === 0) {
          if (r < 15) {
            eobrun = (1 << r) + readBits(r) - 1
            break
          }
          k += 16
        } else {
          k += r
          if (k > se) break
          block[off + ZIGZAG[k]] = receiveExtend(s) << al
          k++
        }
      }
    }

    const decodeACRefine = (sc, block, off) => {
      const bit = 1 << al
      let k = ss
      if (eobrun === 0) {
        for (; k <= se; k++) {
          const rs = decodeHuff(sc.ac)
          const s = rs & 15
          let r = rs >> 4
          let val = 0
          if (s === 0) {
            if (r < 15) {
              eobrun = (1 << r) + readBits(r)
              break
            }
          } else {
            val = readBit() ? bit : -bit
          }
          do {
            const idx = off + ZIGZAG[k]
            if (block[idx] !== 0) {
              if (readBit()) block[idx] += block[idx] > 0 ? bit : -bit
            } else {
              if (r === 0) {
                block[idx] = val
                break
              }
              r--
            }
            k++
          } while (k <= se)
        }
      }
      if (eobrun > 0) {
        for (; k <= se; k++) {
          const idx = off + ZIGZAG[k]
          if (block[idx] !== 0 && readBit())
            block[idx] += block[idx] > 0 ? bit : -bit
        }
        eobrun--
      }
    }

    const decodeBlock = !progressive
      ? decodeBaselineBlock
      : ss === 0
        ? ah === 0
          ? decodeDCFirst
          : decodeDCRefine
        : ah === 0
          ? decodeACFirst
          : decodeACRefine

    const handleRestart = () => {
      bitBuf = 0
      bitLen = 0
      hitMarker = false
      for (const sc of scanComps) sc.comp.pred = 0
      eobrun = 0
      while (pos < data.length && data[pos] !== 0xff) pos++
      while (pos < data.length && data[pos] === 0xff) pos++
      if (pos < data.length && data[pos] >= 0xd0 && data[pos] <= 0xd7) pos++
      else if (pos > 0) pos -= 2
    }

    let mcuCount = 0
    if (scanComps.length === 1) {
      const sc = scanComps[0]
      const c = sc.comp
      const bx = Math.ceil((width * c.h) / (maxH * 8))
      const by = Math.ceil((height * c.v) / (maxV * 8))
      for (let row = 0; row < by; row++) {
        for (let col = 0; col < bx; col++) {
          decodeBlock(sc, c.coeffs, (row * c.blocksPerLine + col) * 64)
          mcuCount++
          if (
            resetInterval &&
            mcuCount % resetInterval === 0 &&
            mcuCount < bx * by
          )
            handleRestart()
        }
      }
    } else {
      const totalMcus = mcusPerLine * mcusPerColumn
      for (let my = 0; my < mcusPerColumn; my++) {
        for (let mx = 0; mx < mcusPerLine; mx++) {
          for (const sc of scanComps) {
            const c = sc.comp
            for (let v = 0; v < c.v; v++) {
              const row = my * c.v + v
              for (let h = 0; h < c.h; h++) {
                const col = mx * c.h + h
                decodeBlock(sc, c.coeffs, (row * c.blocksPerLine + col) * 64)
              }
            }
          }
          mcuCount++
          if (
            resetInterval &&
            mcuCount % resetInterval === 0 &&
            mcuCount < totalMcus
          )
            handleRestart()
        }
      }
    }

    // Advance to next marker boundary if not already there
    if (!hitMarker) {
      while (pos < data.length) {
        if (data[pos] === 0xff) {
          let p = pos + 1
          while (p < data.length && data[p] === 0xff) p++
          if (p < data.length && data[p] !== 0x00) {
            pos = p - 1
            break
          }
          pos = p + 1
        } else {
          pos++
        }
      }
    }
  }

  while (pos < data.length) {
    if (data[pos] !== 0xff) {
      pos++
      continue
    }
    while (pos < data.length && data[pos] === 0xff) pos++
    if (pos >= data.length) break
    const marker = data[pos++]
    if (marker === 0xd9) break // EOI
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8))
      continue

    const len = readU16()
    const end = pos + len - 2
    if (end > data.length || len < 2) throw Error('Truncated JPEG segment')

    if (marker === 0xdb) {
      // DQT
      while (pos < end) {
        const info = data[pos++]
        const pq = info >> 4,
          tq = info & 15
        if (tq > 3 || (pq !== 0 && pq !== 1))
          throw Error('Invalid JPEG quantization table')
        if (pos + (pq ? 128 : 64) > end)
          throw Error('Truncated JPEG quantization table')
        const qt = new Int32Array(64)
        for (let i = 0; i < 64; i++)
          qt[ZIGZAG[i]] = pq ? readU16() : data[pos++]
        qtables[tq] = qt
      }
    } else if (marker === 0xc4) {
      // DHT
      while (pos < end) {
        const info = data[pos++]
        const tc = info >> 4,
          th = info & 15
        if (tc > 1 || th > 3) throw Error('Invalid JPEG Huffman table')
        if (pos + 16 > end) throw Error('Truncated JPEG Huffman table')
        const counts = data.subarray(pos, pos + 16)
        pos += 16
        let total = 0
        for (let i = 0; i < 16; i++) total += counts[i]
        if (pos + total > end) throw Error('Truncated JPEG Huffman table')
        const symbols = data.subarray(pos, pos + total)
        pos += total
        const table = buildHuffman(counts, symbols)
        if (tc === 0) dcTables[th] = table
        else acTables[th] = table
      }
    } else if (marker === 0xdd) {
      // DRI
      resetInterval = readU16()
    } else if (marker === 0xee) {
      // APP14 (Adobe)
      if (
        len >= 14 &&
        data[pos] === 0x41 &&
        data[pos + 1] === 0x64 &&
        data[pos + 2] === 0x6f &&
        data[pos + 3] === 0x62 &&
        data[pos + 4] === 0x65
      )
        adobeTransform = data[pos + 11]
    } else if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      // SOF0 / SOF1 / SOF2
      progressive = marker === 0xc2
      const precision = data[pos++]
      if (precision !== 8) throw Error('Unsupported JPEG precision')
      height = readU16()
      width = readU16()
      if (!width || !height || width * height > 64_000_000)
        throw Error('Unsupported JPEG dimensions')
      const numComps = data[pos++]
      if (![1, 3, 4].includes(numComps))
        throw Error('Unsupported JPEG component count')
      components = []
      maxH = 1
      maxV = 1
      for (let i = 0; i < numComps; i++) {
        const id = data[pos++]
        const sf = data[pos++]
        const h = sf >> 4,
          v = sf & 15
        const qtId = data[pos++]
        if (!h || !v || h > 4 || v > 4 || qtId > 3)
          throw Error('Invalid JPEG component')
        maxH = Math.max(maxH, h)
        maxV = Math.max(maxV, v)
        components.push({ id, h, v, qtId, pred: 0 })
      }
      mcusPerLine = Math.ceil(width / (8 * maxH))
      mcusPerColumn = Math.ceil(height / (8 * maxV))
      for (const c of components) {
        c.blocksPerLine = mcusPerLine * c.h
        c.blocksPerColumn = mcusPerColumn * c.v
        c.coeffs = new Int32Array(c.blocksPerLine * c.blocksPerColumn * 64)
      }
    } else if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      throw Error('Unsupported JPEG frame type 0x' + marker.toString(16))
    } else if (marker === 0xda) {
      // SOS
      if (!components) throw Error('JPEG SOS before SOF')
      const ns = data[pos++]
      if (pos + ns * 2 + 3 > end) throw Error('Truncated JPEG scan header')
      const scanComps = []
      for (let i = 0; i < ns; i++) {
        const cs = data[pos++]
        const tdta = data[pos++]
        const comp = components.find((c) => c.id === cs)
        if (!comp) throw Error('Unknown JPEG scan component')
        scanComps.push({
          comp,
          dc: dcTables[tdta >> 4],
          ac: acTables[tdta & 15],
        })
      }
      const ss = data[pos++]
      const se = data[pos++]
      const ahal = data[pos++]
      pos = end
      decodeScan(scanComps, ss, se, ahal >> 4, ahal & 15)
      continue
    }
    pos = end
  }

  if (!components || !width || !height) throw Error('Incomplete JPEG image')

  // Inverse DCT every component into its planar Uint8Array
  const tmp = new Float64Array(64)
  for (const c of components) {
    const qt = qtables[c.qtId]
    if (!qt) throw Error('Missing JPEG quantization table')
    c.stride = c.blocksPerLine * 8
    c.pixels = new Uint8Array(c.stride * c.blocksPerColumn * 8)
    for (let row = 0; row < c.blocksPerColumn; row++) {
      for (let col = 0; col < c.blocksPerLine; col++) {
        const block = c.coeffs.subarray((row * c.blocksPerLine + col) * 64)
        idctBlock(
          block,
          qt,
          c.pixels,
          c.stride,
          row * 8 * c.stride + col * 8,
          tmp,
        )
      }
    }
    c.coeffs = null
  }

  return { width, height, components, maxH, maxV, adobeTransform }
}

export function thumbnailJpeg(bytes, outW = 64, outH = 40) {
  const { width, height, components, maxH, maxV, adobeTransform } =
    decodeJpeg(bytes)
  const out = Buffer.allocUnsafe(outW * outH * 3)
  const n = components.length
  const rgb3 =
    n === 3 &&
    (adobeTransform === 0 ||
      (adobeTransform === null &&
        components[0].id === 82 &&
        components[1].id === 71 &&
        components[2].id === 66))
  const c0 = components[0],
    c1 = components[1],
    c2 = components[2],
    c3 = components[3]
  const sx0 = c0.h / maxH,
    sy0 = c0.v / maxV
  const sx1 = c1 ? c1.h / maxH : 0,
    sy1 = c1 ? c1.v / maxV : 0
  const sx2 = c2 ? c2.h / maxH : 0,
    sy2 = c2 ? c2.v / maxV : 0
  const sx3 = c3 ? c3.h / maxH : 0,
    sy3 = c3 ? c3.v / maxV : 0

  let dst = 0
  for (let ty = 0; ty < outH; ty++) {
    const y0 = Math.floor((ty * height) / outH)
    const y1 = Math.max(y0 + 1, Math.floor(((ty + 1) * height) / outH))
    for (let tx = 0; tx < outW; tx++) {
      const x0 = Math.floor((tx * width) / outW)
      const x1 = Math.max(x0 + 1, Math.floor(((tx + 1) * width) / outW))
      let rSum = 0,
        gSum = 0,
        bSum = 0
      const count = (y1 - y0) * (x1 - x0)
      for (let y = y0; y < y1; y++) {
        const r0 = Math.floor(y * sy0) * c0.stride
        const r1 = c1 ? Math.floor(y * sy1) * c1.stride : 0
        const r2 = c2 ? Math.floor(y * sy2) * c2.stride : 0
        const r3 = c3 ? Math.floor(y * sy3) * c3.stride : 0
        for (let x = x0; x < x1; x++) {
          const v0 = c0.pixels[r0 + Math.floor(x * sx0)]
          if (n === 1) {
            rSum += v0
            gSum += v0
            bSum += v0
          } else if (n === 3) {
            const v1 = c1.pixels[r1 + Math.floor(x * sx1)]
            const v2 = c2.pixels[r2 + Math.floor(x * sx2)]
            if (rgb3) {
              rSum += v0
              gSum += v1
              bSum += v2
            } else {
              const cb = v1 - 128,
                cr = v2 - 128
              rSum += clamp(v0 + 1.402 * cr)
              gSum += clamp(v0 - 0.344136 * cb - 0.714136 * cr)
              bSum += clamp(v0 + 1.772 * cb)
            }
          } else {
            const v1 = c1.pixels[r1 + Math.floor(x * sx1)]
            const v2 = c2.pixels[r2 + Math.floor(x * sx2)]
            const k = c3.pixels[r3 + Math.floor(x * sx3)] / 255
            if (adobeTransform === 2) {
              const cb = v1 - 128,
                cr = v2 - 128
              const r = clamp(v0 + 1.402 * cr)
              const g = clamp(v0 - 0.344136 * cb - 0.714136 * cr)
              const b = clamp(v0 + 1.772 * cb)
              rSum += r * k
              gSum += g * k
              bSum += b * k
            } else {
              rSum += v0 * k
              gSum += v1 * k
              bSum += v2 * k
            }
          }
        }
      }
      out[dst++] = Math.round(rSum / count)
      out[dst++] = Math.round(gSum / count)
      out[dst++] = Math.round(bSum / count)
    }
  }
  return out
}
