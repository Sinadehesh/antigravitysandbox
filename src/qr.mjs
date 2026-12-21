// Zero-dependency ISO/IEC 18004 QR Code SVG generator (Versions 1–9, Error Correction M).
// Encodes UTF-8 URLs up to 180 bytes into crisp, print-ready vector SVGs at build time.

const VERSIONS = [
  null,
  { size: 21, total: 26, data: 16, ec: 10, g1: [1, 16], g2: [0, 0], align: [] },
  { size: 25, total: 44, data: 28, ec: 16, g1: [1, 28], g2: [0, 0], align: [6, 18] },
  { size: 29, total: 70, data: 44, ec: 26, g1: [1, 44], g2: [0, 0], align: [6, 22] },
  { size: 33, total: 100, data: 64, ec: 18, g1: [2, 32], g2: [0, 0], align: [6, 26] },
  { size: 37, total: 134, data: 86, ec: 24, g1: [2, 43], g2: [0, 0], align: [6, 30] },
  { size: 41, total: 172, data: 108, ec: 16, g1: [4, 27], g2: [0, 0], align: [6, 34] },
  { size: 45, total: 196, data: 124, ec: 18, g1: [4, 31], g2: [0, 0], align: [6, 22, 38] },
  { size: 49, total: 242, data: 154, ec: 22, g1: [2, 38], g2: [2, 39], align: [6, 24, 42] },
  { size: 53, total: 292, data: 182, ec: 22, g1: [3, 36], g2: [2, 37], align: [6, 26, 46] },
];

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecLen) {
  const gen = rsGenerator(ecLen);
  const res = new Uint8Array(ecLen);
  for (const byte of data) {
    const factor = byte ^ res[0];
    res.copyWithin(0, 1);
    res[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let i = 0; i < ecLen; i++) res[i] ^= gfMul(gen[i + 1], factor);
    }
  }
  return res;
}

function encodeCodewords(text) {
  const bytes = new TextEncoder().encode(text);
  let ver = 0;
  for (let v = 1; v < VERSIONS.length; v++) {
    if (bytes.length + 2 <= VERSIONS[v].data) {
      ver = v;
      break;
    }
  }
  if (!ver) throw new Error(`QR payload too long (${bytes.length} bytes, max 180).`);
  const spec = VERSIONS[ver];

  // Byte mode: 0100 + 8-bit length + bytes + terminator + pad bytes
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = spec.data * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataBytes.push(b);
  }
  const pad = [0xec, 0x11];
  for (let i = 0; dataBytes.length < spec.data; i++) dataBytes.push(pad[i % 2]);

  // Split into RS blocks & interleave
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  const groups = [spec.g1, spec.g2];
  for (const [count, len] of groups) {
    for (let i = 0; i < count; i++) {
      const slice = dataBytes.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsRemainder(slice, spec.ec));
    }
  }

  const out = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
  }
  for (let i = 0; i < spec.ec; i++) {
    for (const blk of ecBlocks) out.push(blk[i]);
  }
  return { ver, spec, codewords: out };
}

function formatBits(mask) {
  // EC Level M = 00, combined with 3-bit mask -> 5-bit data, BCH(15,5) with 0x537, XOR 0x5412
  const data = (0b00 << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

function versionBits(ver) {
  let rem = ver;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (ver << 12) | rem;
}

function penaltyScore(m, n) {
  let score = 0;
  // Rule 1: adjacent runs >= 5
  for (let r = 0; r < n; r++) {
    let run = 1;
    for (let c = 1; c < n; c++) {
      if (m[r][c] === m[r][c - 1]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < n; c++) {
    let run = 1;
    for (let r = 1; r < n; r++) {
      if (m[r][c] === m[r - 1][c]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  // Rule 2: 2x2 same-color blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
    }
  }
  // Rule 4: dark/light ratio balance
  let dark = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) dark++;
  const pct = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

export function qrMatrix(text) {
  const { ver, spec, codewords } = encodeCodewords(text);
  const n = spec.size;
  const grid = Array.from({ length: n }, () => new Uint8Array(n));
  const isFn = Array.from({ length: n }, () => new Uint8Array(n));

  const setFn = (r, c, dark) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    grid[r][c] = dark ? 1 : 0;
    isFn[r][c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        const dark = dist !== 2 && dist !== 4;
        setFn(r0 + dr, c0 + dc, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Alignment patterns
  for (const r of spec.align) {
    for (const c of spec.align) {
      if (isFn[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFn(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Reserve format info areas & dark module
  for (let i = 0; i < 9; i++) {
    if (!isFn[8][i]) setFn(8, i, false);
    if (!isFn[i][8]) setFn(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, n - 1 - i, false);
    setFn(n - 1 - i, 8, false);
  }
  setFn(n - 8, 8, true);

  // Version info for V7+
  if (ver >= 7) {
    const vBits = versionBits(ver);
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = n - 11 + (i % 3);
      setFn(a, b, dark);
      setFn(b, a, dark);
    }
  }

  // Place data bits in zigzag columns right-to-left
  const dataBits = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) dataBits.push((cw >>> i) & 1);
  }
  let bitIdx = 0;
  let upward = true;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < n; vert++) {
      const r = upward ? n - 1 - vert : vert;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!isFn[r][c]) {
          grid[r][c] = bitIdx < dataBits.length ? dataBits[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  // Choose lowest-penalty mask
  let bestGrid = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const cand = grid.map((row) => new Uint8Array(row));
    const fn = MASKS[mask];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!isFn[r][c] && fn(r, c)) cand[r][c] ^= 1;
      }
    }
    const fmt = formatBits(mask);
    // Top-left format bits
    for (let i = 0; i <= 5; i++) cand[8][i] = (fmt >>> (14 - i)) & 1;
    cand[8][7] = (fmt >>> 8) & 1;
    cand[8][8] = (fmt >>> 7) & 1;
    cand[7][8] = (fmt >>> 6) & 1;
    for (let i = 9; i < 15; i++) cand[14 - i][8] = (fmt >>> (14 - i)) & 1;
    // Bottom-left & top-right format bits
    for (let i = 0; i < 7; i++) cand[n - 1 - i][8] = (fmt >>> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) cand[8][n - 8 + i] = (fmt >>> (7 - i)) & 1;

    const sc = penaltyScore(cand, n);
    if (sc < bestScore) {
      bestScore = sc;
      bestGrid = cand;
    }
  }
  return bestGrid;
}

export function qrSvg(text, { size = 160, fg = "#141816", bg = "#ffffff", label = "QR code" } = {}) {
  const m = qrMatrix(text);
  const n = m.length;
  const quiet = 3;
  const view = n + quiet * 2;
  const parts = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (m[r][c]) parts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
    }
  }
  const safeLabel = String(label).replace(/"/g, "&quot;");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view} ${view}" width="${size}" height="${size}" role="img" aria-label="${safeLabel}" shape-rendering="crispEdges"><rect width="${view}" height="${view}" fill="${bg}"/><path d="${parts.join("")}" fill="${fg}"/></svg>`;
}
