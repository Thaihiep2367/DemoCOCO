// ============================================================================
// WORD FARM 2.5D — V15 MINI-GAMES ENGINE (GAME LAB 5 PUZZLES + PUMPKIN BOSS 10S)
// Integrates all mini-games from Word_Farm_mockup_v15.html directly into world25d
// ============================================================================

(function () {
  const WORDLE_POOL = [
    { w: 'APPLE', m: 'Quả Táo Đỏ', hint: 'Quả giòn ngọt màu đỏ hoặc xanh, rất giàu vitamin' },
    { w: 'MELON', m: 'Quả Dưa Lưới / Dưa Hấu', hint: 'Quả tròn mọng nước giải nhiệt mùa hè' },
    { w: 'ONION', m: 'Củ Hành Tây', hint: 'Củ nhiều lớp vỏ mỏng, thái ra dễ cay mắt' },
    { w: 'BERRY', m: 'Quả Mọng (Dâu)', hint: 'Nhóm quả nhỏ mọng nước mọc thành bụi trên đồi' },
    { w: 'LEMON', m: 'Quả Chanh Vàng', hint: 'Quả vỏ vàng vị chua thanh giàu vitamin C' },
    { w: 'PEACH', m: 'Quả Đào Tiên', hint: 'Quả vỏ hồng mịn thơm dịu mùa xuân' },
    { w: 'MANGO', m: 'Quả Xoài Chín', hint: 'Trái vàng nhiệt đới thơm ngọt, hạt dẹt' },
    { w: 'GRAPE', m: 'Chùm Nho Tím', hint: 'Quả mọc thành từng chùm trên giàn leo, dùng ủ rượu vang' },
    { w: 'WHEAT', m: 'Cây Lúa Mì', hint: 'Ngũ cốc chín vàng trên cánh đồng, xay làm bột bánh mì' },
    { w: 'GUAVA', m: 'Quả Ổi Giòn', hint: 'Quả vỏ xanh ruột hồng hoặc trắng rất quen thuộc ở quê Việt' },
    { w: 'CHILI', m: 'Quả Ớt Cay', hint: 'Quả nhỏ màu đỏ rực có vị cay nồng' },
    { w: 'OLIVE', m: 'Quả Ô-liu', hint: 'Quả nhỏ màu xanh hoặc đen dùng ép dầu thượng hạng' },
    { w: 'HERBS', m: 'Rau Thảo Mộc', hint: 'Các loại lá thơm gia vị trồng trong vườn thuốc' },
    { w: 'LOTUS', m: 'Hoa Sen Hồ Quê', hint: 'Loài hoa thanh khiết nở hồng trên mặt hồ nông trại' }
  ];

  const CLOZE_POOL = [
    {
      s: 'Rabbits really love eating crunchy [ _____ ] from the garden.',
      vi: 'Loài thỏ rất thích ăn những củ [ ... ] giòn ngọt từ khu vườn.',
      opts: ['CARROTS', 'STONES', 'BRICKS', 'TIRES'],
      ans: 0,
      word: 'CARROT',
      meaning: 'Củ Cà Rốt'
    },
    {
      s: 'The chef sliced fresh red [ _____ ] to make homemade pasta sauce.',
      vi: 'Đầu bếp thái những quả [ ... ] đỏ tươi để nấu sốt mì ống.',
      opts: ['TILES', 'TOMATOES', 'SHOES', 'WOOD'],
      ans: 1,
      word: 'TOMATO',
      meaning: 'Quả Cà Chua'
    },
    {
      s: 'Farmers harvest big round [ _____ ] for Halloween Jack-o-lanterns.',
      vi: 'Nông dân thu hoạch những quả [ ... ] tròn lớn để làm lồng đèn Halloween.',
      opts: ['PENCILS', 'GLASS', 'PUMPKINS', 'CABLES'],
      ans: 2,
      word: 'PUMPKIN',
      meaning: 'Quả Bí Ngô'
    },
    {
      s: 'Sweet juicy [ _____ ] with green skin and red flesh cools us in summer.',
      vi: 'Những quả [ ... ] vỏ xanh ruột đỏ mọng nước giúp giải nhiệt mùa hè.',
      opts: ['WATERMELONS', 'HAMMERS', 'PILLOWS', 'JACKETS'],
      ans: 0,
      word: 'MELON',
      meaning: 'Quả Dưa Hấu'
    },
    {
      s: 'Golden [ _____ ] dug from rich soil are fried into crispy French fries.',
      vi: 'Những củ [ ... ] vàng bùi đào từ đất tơi xốp dùng chiên giòn rất ngon.',
      opts: ['CLOUDS', 'BOTTLES', 'POTATOES', 'MIRRORS'],
      ans: 2,
      word: 'POTATO',
      meaning: 'Củ Khoai Tây'
    },
    {
      s: 'Adding roasted [ _____ ] cloves gives stir-fried vegetables a rich aroma.',
      vi: 'Phi thơm vài tép [ ... ] giúp món rau xào dậy mùi hấp dẫn.',
      opts: ['GARLIC', 'PLASTIC', 'SILVER', 'CEMENT'],
      ans: 0,
      word: 'GARLIC',
      meaning: 'Củ Tỏi'
    },
    {
      s: 'Monkeys climb tall tropical trees to pick ripe yellow [ _____ ].',
      vi: 'Những chú khỉ trèo lên cây cao hái những quả [ ... ] chín vàng.',
      opts: ['ROCKETS', 'BANANAS', 'BUCKETS', 'LANTERNS'],
      ans: 1,
      word: 'BANANA',
      meaning: 'Quả Chuối'
    },
    {
      s: 'In autumn, villagers gather in the field to celebrate a bountiful [ _____ ].',
      vi: 'Vào mùa thu, dân làng tụ họp ngoài đồng mừng vụ [ ... ] bội thu.',
      opts: ['BLIZZARD', 'SHADOW', 'HARVEST', 'TRAFFIC'],
      ans: 2,
      word: 'HARVEST',
      meaning: 'Vụ Thu Hoạch'
    }
  ];

  const SPEED_POOL = [
    { w: 'APPLE', hint: 'Quả màu đỏ giòn ngọt' },
    { w: 'BANANA', hint: 'Quả màu vàng khỉ thích ăn' },
    { w: 'POTATO', hint: 'Củ vàng bùi làm khoai tây chiên' },
    { w: 'CARROT', hint: 'Củ màu cam giàu vitamin A' },
    { w: 'TOMATO', hint: 'Quả mọng đỏ nấu canh trứng' },
    { w: 'PUMPKIN', hint: 'Quả bí khổng lồ mùa lễ hội' },
    { w: 'MELON', hint: 'Quả dưa ngọt mát mùa hè' },
    { w: 'GARLIC', hint: 'Củ gia vị thơm nồng xua sâu bọ' },
    { w: 'MANGO', hint: 'Quả xoài chín vàng miền nhiệt đới' },
    { w: 'ONION', hint: 'Củ hành tây nhiều lớp vỏ' },
    { w: 'LEMON', hint: 'Quả chanh vàng chua thanh' },
    { w: 'CORN', hint: 'Bắp ngô hạt vàng đều tăm tắp' },
    { w: 'GRAPE', hint: 'Chùm nho tím mọng trên giàn' },
    { w: 'PEACH', hint: 'Quả đào hồng thơm dịu' }
  ];

  const MEMORY_PAIRS_POOL = [
    { id: 'carrot', en: 'CARROT', vi: '🥕 Cà Rốt' },
    { id: 'potato', en: 'POTATO', vi: '🥔 Khoai Tây' },
    { id: 'tomato', en: 'TOMATO', vi: '🍅 Cà Chua' },
    { id: 'melon', en: 'MELON', vi: '🍉 Dưa Hấu' },
    { id: 'pumpkin', en: 'PUMPKIN', vi: '🎃 Bí Ngô' },
    { id: 'apple', en: 'APPLE', vi: '🍎 Quả Táo' },
    { id: 'banana', en: 'BANANA', vi: '🍌 Quả Chuối' },
    { id: 'corn', en: 'CORN', vi: '🌽 Bắp Ngô' },
    { id: 'garlic', en: 'GARLIC', vi: '🧄 Củ Tỏi' },
    { id: 'mango', en: 'MANGO', vi: '🥭 Quả Xoài' },
    { id: 'grape', en: 'GRAPE', vi: '🍇 Chùm Nho' },
    { id: 'lemon', en: 'LEMON', vi: '🍋 Quả Chanh' },
    { id: 'chili', en: 'CHILI', vi: '🌶️ Quả Ớt' },
    { id: 'peach', en: 'PEACH', vi: '🍑 Quả Đào' }
  ];

  // 6x6 Mini Word Search Puzzles (every word is guaranteed in straight line!)
  const MINI_WS_PUZZLES = [
    {
      grid: [
        'CORNPL',
        'BXPEAQ',
        'MINTZR',
        'LIMEKW',
        'VGHJDS',
        'TYUIOA'
      ],
      words: [
        ['CORN', '🌽 Bắp Ngô'],
        ['PEA', '🫛 Đậu Hà Lan'],
        ['MINT', '🌿 Bạc Hà'],
        ['LIME', '🍋 Chanh Xanh']
      ]
    },
    {
      grid: [
        'PLUMXK',
        'RICEQZ',
        'BEANWT',
        'PEARLS',
        'NDFGHJ',
        'VBCXZM'
      ],
      words: [
        ['PLUM', '🍑 Quả Mận'],
        ['RICE', '🌾 Hạt Gạo'],
        ['BEAN', '🫘 Hạt Đậu'],
        ['PEAR', '🍐 Quả Lê']
      ]
    },
    {
      grid: [
        'KALEZX',
        'OATSQM',
        'FIGWPL',
        'YAMRTN',
        'BCVDHJ',
        'SDFGHK'
      ],
      words: [
        ['KALE', '🥬 Cải Xoăn'],
        ['OATS', '🌾 Yến Mạch'],
        ['FIG', '🍈 Quả Sung'],
        ['YAM', '🍠 Khoai Mỡ']
      ]
    }
  ];

  // 8x8 Boss Pumpkin Word Search Matrices (v15 Classic + Rotating Sets)
  const BOSS_WS_PUZZLES = [
    {
      grid: [
        'PUMPKINM',
        'WAPPLERX',
        'NYBZHFOA',
        'TLSDKQVP',
        'MCARROTE',
        'ZCDMTNWH',
        'MELONOYK',
        'BFHSZNTD'
      ],
      words: [
        ['PUMPKIN', '🎃 Bí Ngô'],
        ['CARROT', '🥕 Cà Rốt'],
        ['APPLE', '🍎 Quả Táo'],
        ['MELON', '🍉 Dưa Lưới']
      ]
    },
    {
      grid: [
        'HARVESTQ',
        'XTOMATOZ',
        'GARLICPW',
        'MANGOLKR',
        'BNVCXZSD',
        'QWERTYUI',
        'ASDFGHJK',
        'POIUYTRE'
      ],
      words: [
        ['HARVEST', '🌾 Thu Hoạch'],
        ['TOMATO', '🍅 Cà Chua'],
        ['GARLIC', '🧄 Củ Tỏi'],
        ['MANGO', '🥭 Quả Xoài']
      ]
    },
    {
      grid: [
        'ORCHARDM',
        'KPOTATOX',
        'ZLEMONQW',
        'VLOTUSNR',
        'BCDFGHJK',
        'MNBVCXZL',
        'QWERTIOP',
        'ASDFGHKL'
      ],
      words: [
        ['ORCHARD', '🌳 Vườn Quả'],
        ['POTATO', '🥔 Khoai Tây'],
        ['LEMON', '🍋 Quả Chanh'],
        ['LOTUS', '🪷 Hoa Sen']
      ]
    }
  ];

  const CAPSULE_COLORS = ['#e67e22', '#e74c3c', '#2ecc71', '#f1c40f'];

  let host = null; // Injected by game-25d.js
  let activeTab = 'wordle';
  let combatTargetMonster = null; // Optional monster linked when Cloze/Boss opened from 3D world

  // 1. Wordle State
  let wordleEntry = WORDLE_POOL[0];
  let wordleGuesses = [];
  let wordleCurrent = '';
  let wordleOver = false;
  let wordleShowHint = false;

  // 2. Cloze State
  let clozeIdx = 0;
  let clozeStreak = 0;
  let clozeAnswered = false;

  // 3. Speed Scramble State
  let speedTimer = 30;
  let speedScore = 0;
  let speedBest = 0;
  let speedRunning = false;
  let speedInterval = null;
  let speedCurrent = SPEED_POOL[0];
  let speedScrambled = '';

  // 4. Memory Flip State
  let memCards = [];
  let memFlipped = [];
  let memMoves = 0;
  let memMatches = 0;
  let memLock = false;

  // 5. Mini Word Search 6x6 State
  let miniPuzzleIdx = 0;
  let miniWsInstance = null;

  // 6. Boss Word Search 8x8 + 10s Rage State
  let bossPuzzleIdx = 0;
  let bossWsInstance = null;
  let boss10s = 10.0;
  let boss10sInterval = null;
  let bossActive = false;
  let bossOver = false;
  let bossScarecrowHp = 2;
  let bossScarecrowMax = 2;
  let bossFoodSlots = []; // [{ icon, name, cur, max }]

  function scrambleWord(w) {
    const arr = w.split('');
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.join('') === w) arr.reverse();
    return arr.join(' - ');
  }

  function updateHeaderWallet() {
    if (!host) return;
    const st = host.getState();
    const gEl = document.getElementById('mg-hud-gold');
    const lEl = document.getElementById('mg-hud-lv');
    const wEl = document.getElementById('mg-hud-words');
    if (gEl) gEl.textContent = st.gold;
    if (lEl) lEl.textContent = `Lv.${st.level} (${st.exp}/${st.expMax} EXP)`;
    if (wEl) wEl.textContent = st.wordsLearned;
  }

  function rewardWin(goldAmt, expAmt, wordsCount, wordSpoken, customToast) {
    if (!host) return;
    host.grantReward({ gold: goldAmt, exp: expAmt, words: wordsCount, wordSpoken, toast: customToast });
    updateHeaderWallet();
  }

  function recordMistake(word, meaning) {
    if (host && host.recordMistake) {
      host.recordMistake(word, meaning);
    }
  }

  // ==========================================================================
  // REUSABLE POINTER-DRAG WORD SEARCH BOARD (Used for both 6x6 Lab & 8x8 Boss)
  // ==========================================================================
  function createWordSearchController(opts) {
    const {
      boardEl,
      listEl,
      grid,
      words,
      cellSize,
      canInteract,
      onBlockedInteract,
      onWordHit,
      onWordMiss
    } = opts;

    const N = grid.length;
    const found = new Array(words.length).fill(false);
    const pillNodes = [];
    let dragStart = null;
    let dragEnd = null;
    let previewCap = null;

    boardEl.innerHTML = '';
    boardEl.style.width = `${N * cellSize}px`;
    boardEl.style.height = `${N * cellSize}px`;

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const d = document.createElement('div');
        d.className = 'mg-ws-cell';
        d.style.width = `${cellSize}px`;
        d.style.height = `${cellSize}px`;
        d.style.left = `${c * cellSize}px`;
        d.style.top = `${r * cellSize}px`;
        d.textContent = grid[r].charAt(c);
        boardEl.appendChild(d);
      }
    }

    listEl.innerHTML = '';
    words.forEach((w, idx) => {
      const span = document.createElement('div');
      span.className = 'mg-ws-word-pill';
      span.textContent = `${idx + 1}. ${w[1]} (${w[0].length} chữ)`;
      listEl.appendChild(span);
      pillNodes.push(span);
    });

    function makeCapsule(a, b, color) {
      const x1 = (a[1] + 0.5) * cellSize;
      const y1 = (a[0] + 0.5) * cellSize;
      const x2 = (b[1] + 0.5) * cellSize;
      const y2 = (b[0] + 0.5) * cellSize;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const h = cellSize * 0.82;
      const len = Math.hypot(dx, dy) + h;
      const el = document.createElement('div');
      el.className = 'mg-ws-cap';
      el.style.left = `${x1 - h / 2}px`;
      el.style.top = `${y1 - h / 2}px`;
      el.style.width = `${len}px`;
      el.style.height = `${h}px`;
      el.style.background = color;
      el.style.transformOrigin = `${h / 2}px 50%`;
      el.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      boardEl.appendChild(el);
      return el;
    }

    function cellOf(e) {
      const rect = boardEl.getBoundingClientRect();
      const c = Math.floor((e.clientX - rect.left) / cellSize);
      const r = Math.floor((e.clientY - rect.top) / cellSize);
      return [Math.min(N - 1, Math.max(0, r)), Math.min(N - 1, Math.max(0, c))];
    }

    function snapLine(a, p) {
      const dr = p[0] - a[0];
      const dc = p[1] - a[1];
      const ar = Math.abs(dr);
      const ac = Math.abs(dc);
      let sr = Math.sign(dr);
      let sc = Math.sign(dc);
      let n;
      if (ar > 2 * ac) {
        sc = 0;
        n = ar;
      } else if (ac > 2 * ar) {
        sr = 0;
        n = ac;
      } else {
        n = Math.max(ar, ac);
      }
      while (
        n > 0 &&
        (a[0] + n * sr < 0 || a[0] + n * sr >= N || a[1] + n * sc < 0 || a[1] + n * sc >= N)
      ) {
        n--;
      }
      return [a[0] + n * sr, a[1] + n * sc, n, sr, sc];
    }

    function clearPreview() {
      if (previewCap) {
        previewCap.remove();
        previewCap = null;
      }
      dragStart = null;
      dragEnd = null;
    }

    boardEl.onpointerdown = (e) => {
      if (canInteract && !canInteract()) {
        if (onBlockedInteract) onBlockedInteract();
        return;
      }
      e.preventDefault();
      try {
        boardEl.setPointerCapture(e.pointerId);
      } catch (_) {}
      host?.playSound('step');
      dragStart = cellOf(e);
      dragEnd = snapLine(dragStart, dragStart);
      if (previewCap) previewCap.remove();
      previewCap = makeCapsule(dragStart, dragEnd, 'rgba(243, 156, 18, 0.85)');
    };

    boardEl.onpointermove = (e) => {
      if (!dragStart) return;
      dragEnd = snapLine(dragStart, cellOf(e));
      if (previewCap) previewCap.remove();
      previewCap = makeCapsule(dragStart, dragEnd, 'rgba(243, 156, 18, 0.85)');
    };

    boardEl.onpointercancel = clearPreview;

    boardEl.onpointerup = () => {
      if (!dragStart) return;
      const a = dragStart;
      const z = dragEnd;
      clearPreview();
      if (!z || z[2] < 1) return;

      let str = '';
      for (let i = 0; i <= z[2]; i++) {
        str += grid[a[0] + i * z[3]].charAt(a[1] + i * z[4]);
      }
      const rev = str.split('').reverse().join('');
      let hitIdx = -1;
      for (let i = 0; i < words.length; i++) {
        if (!found[i] && (words[i][0] === str || words[i][0] === rev)) {
          hitIdx = i;
          break;
        }
      }

      if (hitIdx >= 0) {
        found[hitIdx] = true;
        const col = CAPSULE_COLORS[hitIdx % CAPSULE_COLORS.length];
        makeCapsule(a, z, col);
        pillNodes[hitIdx].textContent = `✔ ${words[hitIdx][0]} (${words[hitIdx][1]})`;
        pillNodes[hitIdx].classList.add('done');
        pillNodes[hitIdx].style.background = col;
        const remaining = words.length - found.filter(Boolean).length;
        if (onWordHit) onWordHit(words[hitIdx][0], words[hitIdx][1], remaining, words.length);
      } else if (onWordMiss) {
        onWordMiss(str);
      }
    };

    return {
      getRemaining: () => words.length - found.filter(Boolean).length
    };
  }

  // ==========================================================================
  // 1. WORDLE FARM (5x5)
  // ==========================================================================
  function evaluateWordleGuess(guess, secret) {
    const res = new Array(5).fill('absent');
    const secretCounts = {};
    for (let i = 0; i < 5; i++) {
      const s = secret[i];
      if (guess[i] === s) {
        res[i] = 'correct';
      } else {
        secretCounts[s] = (secretCounts[s] || 0) + 1;
      }
    }
    for (let i = 0; i < 5; i++) {
      if (res[i] === 'correct') continue;
      const g = guess[i];
      if (secretCounts[g] > 0) {
        res[i] = 'present';
        secretCounts[g] -= 1;
      }
    }
    return res;
  }

  function initWordle() {
    wordleEntry = WORDLE_POOL[Math.floor(Math.random() * WORDLE_POOL.length)];
    wordleGuesses = [];
    wordleCurrent = '';
    wordleOver = false;
    wordleShowHint = false;
    renderWordle();
    const msg = document.getElementById('mg-wordle-msg');
    if (msg) {
      msg.style.color = '#f1c40f';
      msg.textContent = 'Nhập 5 chữ cái (bàn phím thật hoặc phím ảo bên dưới) rồi bấm Enter!';
    }
  }

  function renderWordle() {
    const board = document.getElementById('mg-wordle-board');
    const kb = document.getElementById('mg-wordle-kb');
    const hintEl = document.getElementById('mg-wordle-hint');
    if (!board || !kb) return;

    if (hintEl) {
      hintEl.textContent = wordleShowHint
        ? `💡 Gợi ý: ${wordleEntry.hint}`
        : '💡 Bấm "Xem Gợi Ý" nếu bạn cần manh mối tiếng Việt!';
    }

    const keyStates = {};
    board.innerHTML = '';

    for (let r = 0; r < 5; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'mg-wordle-row';
      const submitted = wordleGuesses[r];
      const evalColors = submitted ? evaluateWordleGuess(submitted, wordleEntry.w) : null;

      for (let c = 0; c < 5; c++) {
        const cell = document.createElement('div');
        cell.className = 'mg-wordle-cell';
        if (submitted) {
          const ch = submitted[c];
          const st = evalColors[c];
          cell.textContent = ch;
          cell.classList.add(st);
          const prev = keyStates[ch];
          if (st === 'correct' || (st === 'present' && prev !== 'correct') || (!prev && st === 'absent')) {
            keyStates[ch] = st;
          }
        } else if (r === wordleGuesses.length) {
          const ch = wordleCurrent[c] || '';
          cell.textContent = ch;
          if (ch) cell.classList.add('filled');
        }
        rowEl.appendChild(cell);
      }
      board.appendChild(rowEl);
    }

    const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    kb.innerHTML = '';
    rows.forEach((rStr, rIdx) => {
      const rDiv = document.createElement('div');
      rDiv.className = 'mg-wordle-kb-row';
      if (rIdx === 2) {
        const enterBtn = document.createElement('button');
        enterBtn.className = 'mg-kb-key';
        enterBtn.textContent = 'ENTER';
        enterBtn.onclick = submitWordle;
        rDiv.appendChild(enterBtn);
      }
      rStr.split('').forEach((ch) => {
        const b = document.createElement('button');
        b.className = 'mg-kb-key ' + (keyStates[ch] || '');
        b.textContent = ch;
        b.onclick = () => pressWordleKey(ch);
        rDiv.appendChild(b);
      });
      if (rIdx === 2) {
        const backBtn = document.createElement('button');
        backBtn.className = 'mg-kb-key';
        backBtn.textContent = '⌫';
        backBtn.onclick = () => pressWordleKey('BACKSPACE');
        rDiv.appendChild(backBtn);
      }
      kb.appendChild(rDiv);
    });
  }

  function pressWordleKey(key) {
    if (wordleOver) return;
    if (key === 'BACKSPACE') {
      if (wordleCurrent.length > 0) {
        wordleCurrent = wordleCurrent.slice(0, -1);
        host?.playSound('step');
        renderWordle();
      }
      return;
    }
    if (key === 'ENTER') {
      submitWordle();
      return;
    }
    if (/^[A-Z]$/.test(key) && wordleCurrent.length < 5) {
      wordleCurrent += key;
      host?.playSound('step');
      renderWordle();
    }
  }

  function submitWordle() {
    if (wordleOver) return;
    const msg = document.getElementById('mg-wordle-msg');
    if (wordleCurrent.length !== 5) {
      host?.playSound('error');
      if (msg) {
        msg.style.color = '#ff7675';
        msg.textContent = '⚠️ Vui lòng nhập đủ 5 chữ cái tiếng Anh!';
      }
      return;
    }

    const guess = wordleCurrent;
    wordleGuesses.push(guess);
    wordleCurrent = '';
    renderWordle();

    if (guess === wordleEntry.w) {
      wordleOver = true;
      if (msg) {
        msg.style.color = '#55efc4';
        msg.textContent = `🎉 XUẤT SẮC! Từ đúng là ${wordleEntry.w} (${wordleEntry.m})! Nhận +45 Vàng & +35 EXP!`;
      }
      rewardWin(45, 35, 1, wordleEntry.w, `🍏 Thắng Wordle "${wordleEntry.w}"! +45 Vàng, +35 EXP`);
    } else if (wordleGuesses.length >= 5) {
      wordleOver = true;
      host?.playSound('error');
      recordMistake(wordleEntry.w, wordleEntry.m);
      if (msg) {
        msg.style.color = '#ff7675';
        msg.textContent = `💀 Hết 5 lượt! Đáp án là: ${wordleEntry.w} (${wordleEntry.m}). Đã lưu vào sổ ôn tập sâu bệnh!`;
      }
    } else {
      host?.playSound('plant');
      if (msg) {
        msg.style.color = '#f1c40f';
        msg.textContent = `Còn ${5 - wordleGuesses.length} lượt đoán! Xanh = đúng chỗ, Vàng = sai chỗ.`;
      }
    }
  }

  // ==========================================================================
  // 2. SENTENCE CLOZE (Điền Khuyết Ngữ Cảnh — Quái Vừa)
  // ==========================================================================
  function renderCloze() {
    const q = CLOZE_POOL[clozeIdx % CLOZE_POOL.length];
    clozeAnswered = false;

    const sEl = document.getElementById('mg-cloze-sentence');
    const vEl = document.getElementById('mg-cloze-vi');
    const oEl = document.getElementById('mg-cloze-opts');
    const fEl = document.getElementById('mg-cloze-feedback');
    const nBtn = document.getElementById('mg-cloze-next');
    const stEl = document.getElementById('mg-cloze-streak');

    if (stEl) stEl.textContent = `🔥 Chuỗi đúng liên tiếp: x${clozeStreak}`;
    if (sEl) {
      sEl.innerHTML = q.s.replace('[ _____ ]', '<span class="mg-cloze-blank">[ _____ ]</span>');
    }
    if (vEl) vEl.textContent = `(${q.vi})`;
    if (fEl) fEl.textContent = '';
    if (nBtn) nBtn.style.display = 'none';

    if (oEl) {
      oEl.innerHTML = '';
      q.opts.forEach((opt, idx) => {
        const b = document.createElement('button');
        b.className = 'mg-cloze-opt';
        b.textContent = `${String.fromCharCode(65 + idx)}. ${opt}`;
        b.onclick = () => answerCloze(idx, b);
        oEl.appendChild(b);
      });
    }
  }

  function answerCloze(optIdx, btnEl) {
    if (clozeAnswered) return;
    const q = CLOZE_POOL[clozeIdx % CLOZE_POOL.length];
    const fEl = document.getElementById('mg-cloze-feedback');
    const nBtn = document.getElementById('mg-cloze-next');
    const sEl = document.getElementById('mg-cloze-sentence');

    if (optIdx === q.ans) {
      clozeAnswered = true;
      clozeStreak += 1;
      btnEl.classList.add('right');
      if (sEl) {
        sEl.innerHTML = q.s.replace(
          '[ _____ ]',
          `<span style="color:#55efc4;border-bottom:2px solid #55efc4;padding:0 6px">${q.opts[q.ans]}</span>`
        );
      }
      if (fEl) {
        fEl.style.color = '#55efc4';
        fEl.textContent = `🎉 CHÍNH XÁC! "${q.opts[q.ans]}" (${q.meaning}) hoàn toàn khớp ngữ cảnh! +30 Vàng & +25 EXP`;
      }
      if (nBtn) nBtn.style.display = 'inline-block';
      rewardWin(30, 25, 1, q.opts[q.ans], `🥕 Chuẩn ngữ cảnh "${q.opts[q.ans]}"! +30 Vàng`);

      if (combatTargetMonster && host?.damageMonsterFromMiniGame) {
        host.damageMonsterFromMiniGame(combatTargetMonster, q.opts[q.ans]);
        combatTargetMonster = null;
      }
    } else {
      clozeStreak = 0;
      btnEl.classList.add('wrong');
      btnEl.disabled = true;
      host?.playSound('error');
      recordMistake(q.word, q.meaning);
      if (fEl) {
        fEl.style.color = '#ff7675';
        fEl.textContent = '❌ Chưa hợp ngữ cảnh câu! Hãy đọc kỹ gợi ý và chọn lại.';
      }
    }
    const stEl = document.getElementById('mg-cloze-streak');
    if (stEl) stEl.textContent = `🔥 Chuỗi đúng liên tiếp: x${clozeStreak}`;
  }

  function nextCloze() {
    clozeIdx = (clozeIdx + 1) % CLOZE_POOL.length;
    renderCloze();
  }

  // ==========================================================================
  // 3. SPEED SCRAMBLE 30S
  // ==========================================================================
  function stopSpeedTimer() {
    speedRunning = false;
    if (speedInterval) {
      clearInterval(speedInterval);
      speedInterval = null;
    }
  }

  function pickNextSpeedWord() {
    speedCurrent = SPEED_POOL[Math.floor(Math.random() * SPEED_POOL.length)];
    speedScrambled = scrambleWord(speedCurrent.w);
    const scrEl = document.getElementById('mg-speed-scrambled');
    const hEl = document.getElementById('mg-speed-hint');
    const inp = document.getElementById('mg-speed-input');
    if (scrEl) scrEl.textContent = speedScrambled;
    if (hEl) hEl.textContent = `💡 Gợi ý: ${speedCurrent.hint} (${speedCurrent.w.length} chữ cái)`;
    if (inp) {
      inp.value = '';
      inp.focus();
    }
  }

  function initSpeedView() {
    stopSpeedTimer();
    speedTimer = 30;
    speedScore = 0;
    const tEl = document.getElementById('mg-speed-timer');
    const sEl = document.getElementById('mg-speed-score');
    const bEl = document.getElementById('mg-speed-best');
    const msg = document.getElementById('mg-speed-msg');
    const startBtn = document.getElementById('mg-speed-start-btn');
    if (tEl) tEl.textContent = '30s';
    if (sEl) sEl.textContent = '0';
    if (bEl) bEl.textContent = speedBest;
    if (startBtn) startBtn.textContent = '⏱️ Bắt Đầu Đếm Ngược 30 Giây';
    if (msg) {
      msg.style.color = '#cbd5e1';
      msg.textContent = 'Bấm nút Bắt Đầu bên dưới để đua giải từ đảo chữ trong 30 giây!';
    }
    pickNextSpeedWord();
  }

  function startSpeedRound() {
    stopSpeedTimer();
    speedRunning = true;
    speedTimer = 30;
    speedScore = 0;
    host?.playSound('jump');
    const sEl = document.getElementById('mg-speed-score');
    const tEl = document.getElementById('mg-speed-timer');
    const msg = document.getElementById('mg-speed-msg');
    const startBtn = document.getElementById('mg-speed-start-btn');
    if (sEl) sEl.textContent = '0';
    if (tEl) tEl.textContent = '30s';
    if (startBtn) startBtn.textContent = '↻ Chơi Lại Ván 30s Mới';
    if (msg) {
      msg.style.color = '#f1c40f';
      msg.textContent = '⚡ ĐANG ĐẾM NGƯỢC! Gõ từ tiếng Anh rồi nhấn Enter (+3s mỗi từ đúng)!';
    }
    pickNextSpeedWord();

    speedInterval = setInterval(() => {
      speedTimer -= 1;
      if (tEl) tEl.textContent = `${Math.max(0, speedTimer)}s`;
      if (speedTimer <= 0) {
        stopSpeedTimer();
        if (speedScore > speedBest) speedBest = speedScore;
        const bEl = document.getElementById('mg-speed-best');
        if (bEl) bEl.textContent = speedBest;

        if (speedScore > 0) {
          const goldWon = Math.max(20, Math.round(speedScore * 0.35));
          const expWon = Math.max(15, Math.round(speedScore * 0.25));
          const wordsCnt = Math.round(speedScore / 100);
          if (msg) {
            msg.style.color = '#55efc4';
            msg.textContent = `🏁 HẾT GIỜ! Tổng điểm: ${speedScore} (${wordsCnt} từ) → Thưởng +${goldWon} Vàng & +${expWon} EXP!`;
          }
          rewardWin(goldWon, expWon, wordsCnt, null, `⚡ Speed Scramble ${speedScore} điểm! +${goldWon} Vàng`);
        } else {
          host?.playSound('error');
          if (msg) {
            msg.style.color = '#ff7675';
            msg.textContent = `⏱️ Hết giờ! Đáp án vừa rồi là "${speedCurrent.w}". Bấm Chơi Lại để phục thù nhé!`;
          }
        }
      }
    }, 1000);
  }

  function submitSpeed() {
    if (!speedRunning) {
      startSpeedRound();
      return;
    }
    const inp = document.getElementById('mg-speed-input');
    const msg = document.getElementById('mg-speed-msg');
    if (!inp) return;
    const val = inp.value.trim().toUpperCase();
    if (!val) return;

    if (val === speedCurrent.w) {
      speedScore += 100;
      speedTimer += 3;
      host?.playSound('harvest');
      host?.speakWord(speedCurrent.w);
      const sEl = document.getElementById('mg-speed-score');
      const tEl = document.getElementById('mg-speed-timer');
      if (sEl) sEl.textContent = speedScore;
      if (tEl) tEl.textContent = `${speedTimer}s`;
      if (msg) {
        msg.style.color = '#55efc4';
        msg.textContent = `✅ Chuẩn "${speedCurrent.w}"! +100 Điểm & +3 Giây!`;
      }
      pickNextSpeedWord();
    } else {
      host?.playSound('error');
      recordMistake(speedCurrent.w, speedCurrent.hint);
      if (msg) {
        msg.style.color = '#ff7675';
        msg.textContent = '❌ Chưa đúng thứ tự chữ cái! Thử lại hoặc bấm Đổi Từ.';
      }
    }
  }

  // ==========================================================================
  // 4. MEMORY CARD FLIP (4x4 = 8 Pairs)
  // ==========================================================================
  function initMemory() {
    const chosen = MEMORY_PAIRS_POOL.slice()
      .sort(() => Math.random() - 0.5)
      .slice(0, 8);

    const deck = [];
    chosen.forEach((p) => {
      deck.push({ pairId: p.id, label: p.en, wordEn: p.en, type: 'en' });
      deck.push({ pairId: p.id, label: p.vi, wordEn: p.en, type: 'vi' });
    });
    memCards = deck.sort(() => Math.random() - 0.5);
    memFlipped = [];
    memMoves = 0;
    memMatches = 0;
    memLock = false;

    const grid = document.getElementById('mg-mem-grid');
    const mvEl = document.getElementById('mg-mem-moves');
    const prEl = document.getElementById('mg-mem-pairs');
    const msg = document.getElementById('mg-mem-msg');
    if (mvEl) mvEl.textContent = '0';
    if (prEl) prEl.textContent = '0/8';
    if (msg) {
      msg.style.color = '#cbd5e1';
      msg.textContent = 'Lật 2 thẻ bất kỳ để ghép Từ Tiếng Anh với Nghĩa Tiếng Việt tương ứng!';
    }
    if (!grid) return;

    grid.innerHTML = '';
    memCards.forEach((card) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mg-mem-card';
      btn.textContent = '❓';
      btn.onclick = () => flipMemCard(btn, card);
      grid.appendChild(btn);
    });
  }

  function flipMemCard(el, card) {
    if (memLock || el.classList.contains('flipped') || el.classList.contains('matched')) return;
    host?.playSound('step');
    el.classList.add('flipped');
    el.textContent = card.label;
    memFlipped.push({ el, card });

    if (memFlipped.length === 2) {
      memMoves += 1;
      const mvEl = document.getElementById('mg-mem-moves');
      if (mvEl) mvEl.textContent = memMoves;

      const [a, b] = memFlipped;
      if (a.card.pairId === b.card.pairId) {
        a.el.classList.remove('flipped');
        b.el.classList.remove('flipped');
        a.el.classList.add('matched');
        b.el.classList.add('matched');
        memFlipped = [];
        memMatches += 1;
        host?.playSound('plant');
        host?.speakWord(a.card.wordEn);

        const prEl = document.getElementById('mg-mem-pairs');
        if (prEl) prEl.textContent = `${memMatches}/8`;

        if (memMatches === 8) {
          const msg = document.getElementById('mg-mem-msg');
          if (msg) {
            msg.style.color = '#55efc4';
            msg.textContent = `🎉 HOÀN HẢO sau ${memMoves} lượt lật! Nhận +60 Vàng & +50 EXP!`;
          }
          rewardWin(60, 50, 2, null, `🎴 Ghép đủ 8/8 cặp Memory Flip! +60 Vàng`);
        }
      } else {
        memLock = true;
        host?.playSound('error');
        setTimeout(() => {
          a.el.classList.remove('flipped');
          b.el.classList.remove('flipped');
          a.el.textContent = '❓';
          b.el.textContent = '❓';
          memFlipped = [];
          memLock = false;
        }, 650);
      }
    }
  }

  // ==========================================================================
  // 5. MINI WORD SEARCH MATRIX (6x6 Pointer Drag)
  // ==========================================================================
  function initMiniSearch(nextSet = false) {
    if (nextSet) miniPuzzleIdx = (miniPuzzleIdx + 1) % MINI_WS_PUZZLES.length;
    const puz = MINI_WS_PUZZLES[miniPuzzleIdx];
    const boardEl = document.getElementById('mg-mini-ws-board');
    const listEl = document.getElementById('mg-mini-ws-list');
    const msgEl = document.getElementById('mg-mini-ws-msg');
    if (!boardEl || !listEl) return;

    if (msgEl) {
      msgEl.style.color = '#f1c40f';
      msgEl.textContent = 'Nhấn giữ chuột kéo từ chữ đầu đến chữ cuối để nối 4 từ nông sản ẩn!';
    }

    miniWsInstance = createWordSearchController({
      boardEl,
      listEl,
      grid: puz.grid,
      words: puz.words,
      cellSize: 40,
      canInteract: () => true,
      onWordHit(word, meaning, remaining) {
        host?.playSound('harvest');
        host?.speakWord(word);
        if (remaining === 0) {
          if (msgEl) {
            msgEl.style.color = '#55efc4';
            msgEl.textContent = '🏆 Đã tìm sạch cả 4 từ trong ma trận 6×6! Nhận +50 Vàng & +40 EXP!';
          }
          rewardWin(50, 40, 2, null, '🔍 Phá đảo Săn Chữ Ma Trận 6×6! +50 Vàng');
        } else if (msgEl) {
          msgEl.style.color = '#55efc4';
          msgEl.textContent = `✨ Tuyệt vời! Đã tìm ra "${word}" (${meaning}). Còn ${remaining} từ nữa!`;
        }
      },
      onWordMiss() {
        host?.playSound('error');
        if (msgEl) {
          msgEl.style.color = '#ff7675';
          msgEl.textContent = '❌ Dải chữ vừa kéo chưa khớp từ nào trong danh sách!';
        }
      }
    });
  }

  // ==========================================================================
  // 6. BOSS PUMPKIN KING WORD SEARCH (8x8 + 10s RAGE TIMER + CROP HP HEARTS)
  // ==========================================================================
  function stopBossTimer() {
    bossActive = false;
    if (boss10sInterval) {
      clearInterval(boss10sInterval);
      boss10sInterval = null;
    }
  }

  function buildBossLoadoutFromWorld() {
    const st = host ? host.getState() : null;
    const isRanger = st ? st.controllingRanger : false;
    const extraScarecrow = st && st.scarecrowCharges > 0 ? st.scarecrowCharges : 0;
    bossScarecrowMax = (!isRanger ? 2 : 0) + extraScarecrow;
    bossScarecrowHp = bossScarecrowMax;

    // Pick 3 food slots from harvested cropsBag if available, else default Carrot/Potato/Melon
    const cropDefs = window.CROP_DEFS || {
      carrot: { icon: '🥕', name: 'Cà Rốt', hp: 1 },
      tomato: { icon: '🍅', name: 'Cà Chua', hp: 2 },
      potato: { icon: '🥔', name: 'Khoai Tây', hp: 3 },
      watermelon: { icon: '🍉', name: 'Dưa Hấu', hp: 4 },
      pumpkin: { icon: '🎃', name: 'Bí Ngô', hp: 5 }
    };

    const chosenKeys = [];
    if (st && st.cropsBag) {
      ['pumpkin', 'watermelon', 'potato', 'tomato', 'carrot'].forEach((k) => {
        const cnt = st.cropsBag[k] || 0;
        for (let i = 0; i < cnt && chosenKeys.length < 3; i++) {
          chosenKeys.push(k);
        }
      });
    }
    const defaults = ['carrot', 'potato', 'watermelon'];
    while (chosenKeys.length < 3) {
      chosenKeys.push(defaults[chosenKeys.length]);
    }

    bossFoodSlots = chosenKeys.map((k) => {
      const d = cropDefs[k] || { icon: '🥕', name: 'Cà Rốt', hp: 2 };
      return { icon: d.icon, name: d.name, cur: d.hp, max: d.hp };
    });
  }

  function getBossPlayerTotals() {
    let cur = bossScarecrowHp;
    let max = bossScarecrowMax;
    bossFoodSlots.forEach((s) => {
      cur += s.cur;
      max += s.max;
    });
    return { cur, max };
  }

  function renderBossFighterHUD(bossPct) {
    const { cur, max } = getBossPlayerTotals();
    const heroFill = document.getElementById('mg-boss-hero-hp');
    const heroTxt = document.getElementById('mg-boss-hero-hp-txt');
    const heartsWrap = document.getElementById('mg-boss-hearts');
    const bossFill = document.getElementById('mg-boss-mon-hp');
    const bossTxt = document.getElementById('mg-boss-mon-hp-txt');
    const heroImg = document.getElementById('mg-boss-hero-img');

    if (heroImg && host) {
      heroImg.src = host.getHeroAvatarSrc();
    }
    const heroPct = max > 0 ? Math.round((cur / max) * 100) : 0;
    if (heroFill) heroFill.style.width = `${heroPct}%`;
    if (heroTxt) heroTxt.textContent = `${cur}/${max} HP`;

    if (heartsWrap) {
      let html = '';
      if (bossScarecrowMax > 0) {
        html += `<span class="mg-heart-chip scarecrow ${bossScarecrowHp <= 0 ? 'lost' : ''}">🌾 Bù Nhìn ${bossScarecrowHp}/${bossScarecrowMax}</span>`;
      }
      bossFoodSlots.forEach((s) => {
        html += `<span class="mg-heart-chip ${s.cur <= 0 ? 'lost' : ''}">${s.icon} ${s.cur}/${s.max}</span>`;
      });
      heartsWrap.innerHTML = html;
    }

    if (typeof bossPct === 'number') {
      if (bossFill) bossFill.style.width = `${bossPct}%`;
      if (bossTxt) bossTxt.textContent = `${bossPct}%`;
    }
  }

  function updateBoss10sBar() {
    const disp = document.getElementById('mg-boss-10s-num');
    const bar = document.getElementById('mg-boss-10s-bar');
    if (disp) disp.textContent = `${boss10s.toFixed(1)}s`;
    if (bar) bar.style.width = `${Math.max(0, (boss10s / 10.0) * 100)}%`;
  }

  function bossStrikePlayer(reasonPrefix) {
    if (bossOver) return;
    host?.playSound('error');
    const msgEl = document.getElementById('mg-boss-msg');

    if (bossScarecrowHp > 0) {
      bossScarecrowHp -= 1;
      renderBossFighterHUD();
      if (msgEl) {
        msgEl.style.color = '#ffbe76';
        msgEl.textContent = `${reasonPrefix} 🌾 Bù Nhìn Rơm đỡ đòn thay bạn! (Còn ${bossScarecrowHp}/${bossScarecrowMax} HP)`;
      }
    } else {
      const slot = bossFoodSlots.find((s) => s.cur > 0);
      if (slot) {
        slot.cur -= 1;
        renderBossFighterHUD();
        if (msgEl) {
          msgEl.style.color = '#ff7675';
          msgEl.textContent = `${reasonPrefix} 💥 Boss cắn mất 1 HP của ${slot.icon} ${slot.name}!`;
        }
      }
    }

    const { cur } = getBossPlayerTotals();
    if (cur <= 0) {
      bossOver = true;
      stopBossTimer();
      const startBtn = document.getElementById('mg-boss-start-btn');
      if (startBtn) startBtn.textContent = '⚔️ KHIÊU CHIẾN LẠI';
      if (msgEl) {
        msgEl.style.color = '#ff4757';
        msgEl.textContent = '💀 THẤT BẠI! Bạn đã cạn sạch nông sản hộ mệnh. Hãy thu hoạch thêm hoặc bấm Chơi Lại!';
      }
    }
  }

  function startBossChallenge() {
    if (bossOver) {
      initBossSearch(true);
    }
    if (bossActive) {
      // Pause
      stopBossTimer();
      const startBtn = document.getElementById('mg-boss-start-btn');
      const rageSt = document.getElementById('mg-boss-rage-status');
      if (startBtn) startBtn.textContent = '▶️ TIẾP TỤC KHIÊU CHIẾN';
      if (rageSt) rageSt.textContent = '⏸️ Đang tạm dừng đồng hồ Nộ Kích';
      return;
    }

    bossActive = true;
    host?.playSound('jump');
    const startBtn = document.getElementById('mg-boss-start-btn');
    const rageSt = document.getElementById('mg-boss-rage-status');
    const msgEl = document.getElementById('mg-boss-msg');
    if (startBtn) startBtn.textContent = '⏸️ TẠM DỪNG';
    if (rageSt) rageSt.textContent = '🔥 Boss đang tích tụ nộ khí 10s... Mau kéo nối từ!';
    if (msgEl) {
      msgEl.style.color = '#f1c40f';
      msgEl.textContent = '🔥 TRẬN ĐẤU BẮT ĐẦU! Kéo chuột nối 4 từ nông sản ẩn trong lưới 8×8!';
    }

    if (boss10sInterval) clearInterval(boss10sInterval);
    boss10sInterval = setInterval(() => {
      if (!bossActive || bossOver) return;
      boss10s -= 0.1;
      if (boss10s <= 0) {
        boss10s = 10.0;
        bossStrikePlayer('⚡ QUÁ 10 GIÂY BOSS TUNG NỘ KÍCH!');
      }
      updateBoss10sBar();
    }, 100);
  }

  function initBossSearch(rotateSet = false) {
    stopBossTimer();
    if (rotateSet) bossPuzzleIdx = (bossPuzzleIdx + 1) % BOSS_WS_PUZZLES.length;
    const puz = BOSS_WS_PUZZLES[bossPuzzleIdx];
    bossOver = false;
    boss10s = 10.0;
    buildBossLoadoutFromWorld();
    renderBossFighterHUD(100);
    updateBoss10sBar();

    const startBtn = document.getElementById('mg-boss-start-btn');
    const rageSt = document.getElementById('mg-boss-rage-status');
    const msgEl = document.getElementById('mg-boss-msg');
    const boardEl = document.getElementById('mg-boss-ws-board');
    const listEl = document.getElementById('mg-boss-ws-list');
    if (startBtn) startBtn.textContent = '⚔️ BẮT ĐẦU KHIÊU CHIẾN';
    if (rageSt) rageSt.textContent = '⏸️ Nhấn "Bắt Đầu Khiêu Chiến" để mở khóa kéo nối từ!';
    if (msgEl) {
      msgEl.style.color = '#f1c40f';
      msgEl.textContent = 'Nhấn "⚔️ BẮT ĐẦU KHIÊU CHIẾN" để đấu Thiên Vương Bí Ngô!';
    }
    if (!boardEl || !listEl) return;

    bossWsInstance = createWordSearchController({
      boardEl,
      listEl,
      grid: puz.grid,
      words: puz.words,
      cellSize: 36,
      canInteract: () => bossActive && !bossOver,
      onBlockedInteract() {
        host?.playSound('error');
        if (msgEl) {
          msgEl.style.color = '#ffbe76';
          msgEl.textContent = '👉 Hãy bấm nút "⚔️ BẮT ĐẦU KHIÊU CHIẾN" trước khi kéo nối từ!';
        }
      },
      onWordHit(word, meaning, remaining, total) {
        boss10s = 10.0;
        updateBoss10sBar();
        const bossPct = Math.round((remaining / total) * 100);
        renderBossFighterHUD(bossPct);
        host?.playSound('hit');
        host?.speakWord(word);

        if (remaining === 0) {
          bossOver = true;
          stopBossTimer();
          if (startBtn) startBtn.textContent = '🏆 CHƠI MÀN BOSS MỚI';
          if (rageSt) rageSt.textContent = '👑 Thiên Vương Bí Ngô đã bị phong ấn!';
          if (msgEl) {
            msgEl.style.color = '#55efc4';
            msgEl.textContent = '👑 ĐẠI THẮNG THIÊN VƯƠNG BÍ NGÔ! Rớt Rương Báu +120 Vàng & +80 EXP!';
          }
          rewardWin(120, 80, 4, null, '👑 Hạ gục Thiên Vương Bí Ngô (Word Search 10s)! +120 Vàng');
          if (host?.onBossSearchVictory) host.onBossSearchVictory();
        } else if (msgEl) {
          msgEl.style.color = '#55efc4';
          msgEl.textContent = `💥 CHÉM TRÚNG "${word}" (${meaning})! Boss mất 25% HP & đặt lại 10s Nộ Kích!`;
        }
      },
      onWordMiss() {
        bossStrikePlayer('❌ NỐI SAI TỪ — BOSS PHẢN ĐÒN!');
      }
    });
  }

  // ==========================================================================
  // MODAL SWITCHING & KEYBOARD SHORTCUTS
  // ==========================================================================
  function switchTab(tabKey, monsterRef = null) {
    combatTargetMonster = monsterRef || null;
    if (tabKey !== 'speed') stopSpeedTimer();
    if (tabKey !== 'boss-search') stopBossTimer();

    activeTab = tabKey;
    document.querySelectorAll('.mg-tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mgTab === tabKey);
    });
    document.querySelectorAll('.mg-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `mg-pane-${tabKey}`);
    });

    updateHeaderWallet();
    if (tabKey === 'wordle' && wordleGuesses.length === 0 && !wordleCurrent) initWordle();
    else if (tabKey === 'cloze') renderCloze();
    else if (tabKey === 'speed' && !speedRunning) initSpeedView();
    else if (tabKey === 'memory' && memCards.length === 0) initMemory();
    else if (tabKey === 'search' && !miniWsInstance) initMiniSearch(false);
    else if (tabKey === 'boss-search') initBossSearch(false);
  }

  function open(tabKey = 'wordle', monsterRef = null) {
    const modal = document.getElementById('modal-minigames');
    if (!modal) return;
    document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
    modal.classList.add('open');
    switchTab(tabKey, monsterRef);
  }

  function close() {
    stopSpeedTimer();
    stopBossTimer();
    combatTargetMonster = null;
    const modal = document.getElementById('modal-minigames');
    if (modal) modal.classList.remove('open');
  }

  function handleKeyDown(e) {
    const modal = document.getElementById('modal-minigames');
    if (!modal || !modal.classList.contains('open')) return false;

    if (e.code === 'Escape') {
      close();
      return true;
    }

    if (activeTab === 'wordle') {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT') return true;
      if (e.code === 'Backspace') {
        e.preventDefault();
        pressWordleKey('BACKSPACE');
        return true;
      }
      if (e.code === 'Enter') {
        e.preventDefault();
        submitWordle();
        return true;
      }
      if (/^Key[A-Z]$/.test(e.code)) {
        e.preventDefault();
        pressWordleKey(e.code.slice(3));
        return true;
      }
    } else if (activeTab === 'speed') {
      if (e.code === 'Enter') {
        e.preventDefault();
        submitSpeed();
        return true;
      }
    }
    return true;
  }

  window.WordFarmMiniGames = {
    bindHost(h) {
      host = h;
      initWordle();
      renderCloze();
      initMemory();
    },
    open,
    close,
    switchTab,
    handleKeyDown,
    // Wordle actions
    resetWordle: initWordle,
    toggleWordleHint() {
      wordleShowHint = !wordleShowHint;
      renderWordle();
    },
    speakWordle() {
      host?.speakWord(wordleEntry.w);
    },
    // Cloze actions
    nextCloze,
    speakCloze() {
      const q = CLOZE_POOL[clozeIdx % CLOZE_POOL.length];
      host?.speakWord(q.opts[q.ans]);
    },
    // Speed Scramble actions
    startSpeedRound,
    submitSpeed,
    skipSpeedWord() {
      if (!speedRunning) return;
      host?.playSound('step');
      pickNextSpeedWord();
    },
    speakSpeedWord() {
      host?.speakWord(speedCurrent.w);
    },
    // Memory actions
    resetMemory: initMemory,
    // Mini Word Search actions
    nextMiniSearch() {
      initMiniSearch(true);
    },
    // Boss 10s Word Search actions
    toggleBossStart: startBossChallenge,
    resetBoss() {
      initBossSearch(true);
    }
  };
})();
