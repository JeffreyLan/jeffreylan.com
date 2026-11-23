/* Yarrow-stalk casting (大衍之數五十，其用四十有九；十有八變而成卦) and the King Wen table.
   Mirrors runtime/iching.py in the JOS repo; keep the two in step. */
(function (root) {
  const NAMES = [
    "乾", "坤", "屯", "蒙", "需", "訟", "師", "比", "小畜", "履",
    "泰", "否", "同人", "大有", "謙", "豫", "隨", "蠱", "臨", "觀",
    "噬嗑", "賁", "剝", "復", "无妄", "大畜", "頤", "大過", "坎", "離",
    "咸", "恆", "遯", "大壯", "晉", "明夷", "家人", "睽", "蹇", "解",
    "損", "益", "夬", "姤", "萃", "升", "困", "井", "革", "鼎",
    "震", "艮", "漸", "歸妹", "豐", "旅", "巽", "兌", "渙", "節",
    "中孚", "小過", "既濟", "未濟",
  ];
  // Trigram lines are bottom→top, 1 = yang.
  const TRIGRAMS = {
    "111": "乾", "100": "震", "010": "坎", "001": "艮",
    "000": "坤", "011": "巽", "101": "離", "110": "兌",
  };
  const TRIGRAM_IMAGE = { 乾: "天", 震: "雷", 坎: "水", 艮: "山", 坤: "地", 巽: "風", 離: "火", 兌: "澤" };
  const ORDER = ["乾", "震", "坎", "艮", "坤", "巽", "離", "兌"];
  const KING_WEN = [ // rows: upper trigram, columns: lower trigram, both in ORDER
    [1, 25, 6, 33, 12, 44, 13, 10],
    [34, 51, 40, 62, 16, 32, 55, 54],
    [5, 3, 29, 39, 8, 48, 63, 60],
    [26, 27, 4, 52, 23, 18, 22, 41],
    [11, 24, 7, 15, 2, 46, 36, 19],
    [9, 42, 59, 53, 20, 57, 37, 61],
    [14, 21, 64, 56, 35, 50, 30, 38],
    [43, 17, 47, 31, 45, 28, 49, 58],
  ];
  const POSITIONS = ["初", "二", "三", "四", "五", "上"];

  // Uniform integer in [lo, hi] from the platform CSPRNG, without modulo bias.
  function randInt(lo, hi) {
    const span = hi - lo + 1;
    const limit = Math.floor(0x100000000 / span) * span;
    const buf = new Uint32Array(1);
    do { root.crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return lo + (buf[0] % span);
  }

  // One 變: divide, hang one, count off by fours, set aside the remainders.
  // A hand divides near the middle; a 16-wide window keeps residues mod 4 uniform,
  // which yields the classical 1/16, 5/16, 7/16, 3/16 line probabilities.
  function change(stalks, rand) {
    const half = Math.floor(stalks / 2);
    const left = rand(half - 8, half + 7);
    const right = stalks - left - 1; // 掛一
    const removed = 1 + (left % 4 || 4) + (right % 4 || 4);
    return { from: stalks, left, right, removed, to: stalks - removed };
  }

  function castLine(rand) {
    const changes = [];
    let stalks = 49;
    for (let i = 0; i < 3; i++) {
      const c = change(stalks, rand);
      changes.push(c);
      stalks = c.to;
    }
    return { value: stalks / 4, changes }; // 6 老陰, 7 少陽, 8 少陰, 9 老陽
  }

  // Eighteen changes → six lines, bottom to top.
  function cast(rand = randInt) {
    return Array.from({ length: 6 }, () => castLine(rand));
  }

  function hexagram(bits) {
    const lower = TRIGRAMS[bits.slice(0, 3).join("")];
    const upper = TRIGRAMS[bits.slice(3).join("")];
    const number = KING_WEN[ORDER.indexOf(upper)][ORDER.indexOf(lower)];
    const name = NAMES[number - 1];
    const image = upper === lower
      ? `${name}為${TRIGRAM_IMAGE[upper]}`
      : `${TRIGRAM_IMAGE[upper]}${TRIGRAM_IMAGE[lower]}${name}`;
    return { number, name, image, upper, lower, symbol: String.fromCodePoint(0x4dc0 + number - 1) };
  }

  // Primary hexagram, changing lines (1-based), and the hexagram they change into.
  function read(values) {
    const bits = values.map((v) => (v === 7 || v === 9 ? 1 : 0));
    const changing = values.flatMap((v, i) => (v === 6 || v === 9 ? [i + 1] : []));
    const changed = changing.length
      ? hexagram(bits.map((b, i) => (values[i] === 6 || values[i] === 9 ? 1 - b : b)))
      : null;
    return { values, primary: hexagram(bits), changingLines: changing, changed };
  }

  // Fixed rule v1 (same as runtime/casts.py): which line carries the reading.
  function selectLine(changing) {
    const n = changing.length;
    if (n === 0) return { basis: "primary-judgement", line: null };
    if (n === 1) return { basis: "changing-line", line: changing[0] };
    if (n === 2 || n === 3) return { basis: "changing-line", line: changing[1] };
    if (n === 6) return { basis: "changed-judgement", line: null };
    const unchanged = [1, 2, 3, 4, 5, 6].filter((i) => !changing.includes(i));
    return { basis: "changed-unchanged-line", line: unchanged[0] };
  }

  // 初九, 六二, … 上六: the classical name of a line from its position and value.
  function lineName(position, value) {
    const kind = value === 7 || value === 9 ? "九" : "六";
    if (position === 1) return `初${kind}`;
    if (position === 6) return `上${kind}`;
    return `${kind}${POSITIONS[position - 1]}`;
  }

  const api = { NAMES, POSITIONS, randInt, change, castLine, cast, hexagram, read, selectLine, lineName };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.JOSIChing = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
