(() => {
  const HS_BREW_KEY = 'peelverse_hs_brew_v1';
  const HS_WASTE_KEY = 'peelverse_hs_waste_v1';

  // ===== MODULE: SoundFX (Web Audio API — zero external MP3 needed) =====
  const SoundFX = (() => {
    let ctx = null;
    let enabled = true;

    function ensure() {
      if (!enabled) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, dur = 0.12, type = 'sine', vol = 0.09, delay = 0) {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    return {
      isEnabled: () => enabled,
      toggle() {
        enabled = !enabled;
        if (enabled) this.playTap();
        return enabled;
      },
      playTap() {
        tone(520, 0.06, 'sine', 0.07);
      },
      playCorrect() {
        tone(587.33, 0.1, 'triangle', 0.1);
        tone(880, 0.16, 'triangle', 0.1, 0.07);
      },
      playWrong() {
        tone(220, 0.14, 'sawtooth', 0.06);
        tone(165, 0.18, 'sawtooth', 0.055, 0.1);
      },
      playChop() {
        tone(340, 0.05, 'square', 0.05);
        tone(520, 0.06, 'triangle', 0.07, 0.03);
      },
      playBoilBubble() {
        const f = 320 + Math.random() * 220;
        tone(f, 0.09, 'sine', 0.06);
        tone(f * 1.45, 0.07, 'sine', 0.04, 0.04);
      },
      playPourTick() {
        tone(420 + Math.random() * 140, 0.07, 'sine', 0.045);
      },
      playWin() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          tone(f, 0.24, 'triangle', 0.1, idx * 0.09);
        });
      }
    };
  })();

  function getHighScore(key) {
    try {
      return Math.max(0, Number(localStorage.getItem(key) || 0));
    } catch {
      return 0;
    }
  }

  function saveHighScore(key, score) {
    const prev = getHighScore(key);
    const best = Math.max(prev, Number(score || 0));
    try {
      localStorage.setItem(key, String(best));
    } catch {
      // ignore
    }
    return best;
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // ===== SHARED TIMER REGISTRY (GUARANTEES ZERO OVERLAPPING TIMERS ON SWITCH) =====
  const managedIntervals = new Set();
  const managedTimeouts = new Set();

  function trackInterval(fn, ms) {
    const id = setInterval(fn, ms);
    managedIntervals.add(id);
    return id;
  }

  function dropInterval(id) {
    if (id) {
      clearInterval(id);
      managedIntervals.delete(id);
    }
  }

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      managedTimeouts.delete(id);
      fn();
    }, ms);
    managedTimeouts.add(id);
    return id;
  }

  function cleanupAll() {
    managedIntervals.forEach((id) => clearInterval(id));
    managedIntervals.clear();
    managedTimeouts.forEach((id) => clearTimeout(id));
    managedTimeouts.clear();
  }

  // ===== MASCOT ORANGE AVATAR WITH EXPRESSIONS (happy / cheer / oops / think) =====
  function renderMascotSvg(mood = 'happy') {
    const eyes =
      mood === 'cheer'
        ? '<path d="M33 49 Q39 42 45 49" fill="none" stroke="#431407" stroke-width="3.5" stroke-linecap="round"/><path d="M55 49 Q61 42 67 49" fill="none" stroke="#431407" stroke-width="3.5" stroke-linecap="round"/>'
        : mood === 'oops'
        ? '<path d="M34 45 L44 53 M44 45 L34 53" stroke="#431407" stroke-width="3" stroke-linecap="round"/><path d="M56 45 L66 53 M66 45 L56 53" stroke="#431407" stroke-width="3" stroke-linecap="round"/>'
        : '<circle cx="39" cy="49" r="4.8" fill="#431407"/><circle cx="37.4" cy="47.2" r="1.7" fill="#ffffff"/><circle cx="61" cy="49" r="4.8" fill="#431407"/><circle cx="59.4" cy="47.2" r="1.7" fill="#ffffff"/>';

    const mouth =
      mood === 'cheer'
        ? '<path d="M39 61 Q50 75 61 61 Z" fill="#c96400" stroke="#7c2d12" stroke-width="2.2"/>'
        : mood === 'oops'
        ? '<circle cx="50" cy="65" r="5.5" fill="#c96400"/>'
        : mood === 'think'
        ? '<path d="M43 64 Q50 61 57 64" fill="none" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/>'
        : '<path d="M40 61 Q50 70 60 61" fill="none" stroke="#7c2d12" stroke-width="3.2" stroke-linecap="round"/>';

    return `
      <svg viewBox="0 0 100 100" aria-hidden="true" style="width:100%;height:100%;display:block;">
        <circle cx="50" cy="55" r="34" fill="#ff8a00" stroke="#c96400" stroke-width="3.5"/>
        <ellipse cx="36" cy="39" rx="10" ry="5" fill="#ffd29d" opacity="0.55" transform="rotate(-24 36 39)"/>
        <path d="M50 22 C50 11 66 7 73 16 C65 24 56 25 50 22 Z" fill="#22c55e" stroke="#15803d" stroke-width="2.5"/>
        <path d="M50 22 C47 13 38 11 33 17 C39 22 45 23 50 22 Z" fill="#4ade80" stroke="#15803d" stroke-width="2"/>
        ${eyes}
        <ellipse cx="29" cy="57" rx="5.5" ry="3.2" fill="#f43f5e" opacity="0.34"/>
        <ellipse cx="71" cy="57" rx="5.5" ry="3.2" fill="#f43f5e" opacity="0.34"/>
        ${mouth}
      </svg>
    `;
  }

  function renderPeelArtSvg(item) {
    const tint = item.good ? '#ff8a00' : item.defect === 'mold' ? '#84cc16' : item.defect === 'soggy' ? '#a8a29e' : '#b45309';
    const overlay =
      item.defect === 'mold'
        ? '<circle cx="34" cy="28" r="7" fill="#3f6212" opacity="0.9"/><circle cx="54" cy="34" r="5.5" fill="#4d7c0f" opacity="0.85"/>'
        : item.defect === 'oil'
        ? '<ellipse cx="44" cy="32" rx="11" ry="6" fill="#7c2d12" opacity="0.65"/><circle cx="56" cy="24" r="4" fill="#dc2626" opacity="0.8"/>'
        : item.defect === 'soggy'
        ? '<path d="M26 28 Q44 46 62 28" stroke="#57534e" stroke-width="5" fill="none" stroke-linecap="round"/>'
        : '<circle cx="32" cy="24" r="2.2" fill="#fff7ed"/><circle cx="56" cy="22" r="2" fill="#fff7ed"/><path d="M58 14 C64 8 72 10 70 17 C65 20 60 18 58 14 Z" fill="#22c55e"/>';

    return `
      <svg viewBox="0 0 88 64" class="pvg-peel-svg" aria-hidden="true">
        <path d="M12 36 C16 12 72 12 76 36 C68 54 20 54 12 36 Z" fill="${tint}" stroke="#9a3412" stroke-width="3"/>
        <path d="M22 36 C26 22 62 22 66 36 C60 46 28 46 22 36 Z" fill="#fff7ed" opacity="0.86"/>
        ${overlay}
      </svg>
    `;
  }

  function spawnFloatPoints(stageEl, text) {
    if (!stageEl) return;
    const tag = document.createElement('div');
    tag.className = 'pv-float-score';
    tag.textContent = text;
    stageEl.appendChild(tag);
    trackTimeout(() => tag.remove(), 920);
  }

  function triggerFullscreen(shellEl) {
    if (!shellEl) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (shellEl.requestFullscreen) {
      shellEl.requestFullscreen().catch(() => {});
    }
  }

  // =========================================================================
  // GAME 1: NHẬP VAI PHA CHẾ (5 BƯỚC) — GIAI ĐOẠN 2
  // =========================================================================
  function mountBrewGame(container, callbacks = {}) {
    cleanupAll();

    const PEEL_SAMPLES = [
      { id: 'g1', name: 'Vỏ cam tươi sạch', tag: 'Sạch thơm', tagCls: 'fresh', good: true },
      { id: 'g2', name: 'Vỏ cam vàng óng', tag: 'Giàu tinh dầu', tagCls: 'fresh', good: true },
      { id: 'g3', name: 'Vỏ cam mới bóc', tag: 'Khô ráo', tagCls: 'fresh', good: true },
      { id: 'g4', name: 'Vỏ quýt tươi nguyên', tag: 'Sạch thơm', tagCls: 'fresh', good: true },
      { id: 'b1', name: 'Vỏ cam bị mốc xanh', tag: 'Bị mốc', tagCls: 'mold', good: false, defect: 'mold', reason: 'Vỏ bị mốc có nấm hại, không dùng để chiết xuất!' },
      { id: 'b2', name: 'Vỏ dính dầu mỡ bẩn', tag: 'Dính dầu mỡ', tagCls: 'oil', good: false, defect: 'oil', reason: 'Vỏ dính dầu mỡ thức ăn làm đục và hỏng dung dịch!' },
      { id: 'b3', name: 'Vỏ cam úng nước', tag: 'Úng nước', tagCls: 'soggy', good: false, defect: 'soggy', reason: 'Vỏ úng mềm nhũn đã phân hủy, cần bỏ đi nhé!' },
      { id: 'b4', name: 'Vỏ dính nước sốt thừa', tag: 'Dính thức ăn', tagCls: 'oil', good: false, defect: 'oil', reason: 'Chỉ chọn vỏ sạch không bám thức ăn thừa!' }
    ];

    const STEP_HINTS = {
      1: 'Chọn đủ 4 mẫu vỏ cam sạch thơm (không mốc, không úng nước, không dính dầu mỡ). Mỗi vỏ đúng cộng +15 ⭐.',
      2: 'Chạm liên tục 6 lần lên thớt gỗ để cắt nhỏ vỏ cam giúp tăng diện tích tiếp xúc khi chiết xuất.',
      3: 'Bấm thêm đủ 1 phần vỏ cam + 1 phần nước & giấm (tỉ lệ 1:1) để mở khóa nút Bật bếp đun sôi.',
      4: 'Nhấn và GIỮ nút "Rót qua phễu lọc" cho đến khi bình hứng đầy 100% nước cốt vàng trong.',
      5: 'Chúc mừng bạn đã hoàn thành sản phẩm PEELVERSE BIO-CLEANER và nhận Chứng nhận Nhà Pha Chế Xanh!'
    };

    const state = {
      step: 1, // 1..5
      score: 0,
      highScore: getHighScore(HS_BREW_KEY),
      elapsedSec: 0,
      hintOpen: false,
      mood: 'happy',
      speechType: 'normal',
      speech: 'Chào Nhà Pha Chế nhí! Bước 1: Chọn 4 thẻ vỏ cam SẠCH THƠM trong 8 mẫu bên dưới nhé!',
      // Step 1
      samples: shuffle(PEEL_SAMPLES),
      pickedGood: [],
      wrongClicks: 0,
      // Step 2
      chopCount: 0,
      // Step 3
      hasPeelPart: false,
      hasLiquidPart: false,
      boiling: false,
      boilPct: 0,
      // Step 4
      filterPct: 0,
      pouring: false
    };

    let pourIntervalId = null;
    let boilIntervalId = null;
    let elapsedIntervalId = null;

    function startElapsedClock() {
      dropInterval(elapsedIntervalId);
      elapsedIntervalId = trackInterval(() => {
        if (state.step >= 5) {
          dropInterval(elapsedIntervalId);
          return;
        }
        state.elapsedSec += 1;
        const tEl = container.querySelector('#pvgHudTimerText');
        if (tEl) tEl.textContent = formatMMSS(state.elapsedSec);
      }, 1000);
    }

    function addScore(pts, label) {
      state.score += pts;
      if (state.score > state.highScore) {
        state.highScore = saveHighScore(HS_BREW_KEY, state.score);
      }
      const pill = container.querySelector('#pvgScorePill');
      const val = container.querySelector('#pvgScoreVal');
      const hs = container.querySelector('#pvgHsVal');
      if (val) val.textContent = String(state.score);
      if (hs) hs.textContent = String(state.highScore);
      if (pill) {
        pill.classList.remove('is-pop');
        void pill.offsetWidth;
        pill.classList.add('is-pop');
      }
      spawnFloatPoints(container.querySelector('#game-stage'), label || `+${pts} ⭐`);
    }

    function setMascot(text, mood = 'happy', speechType = 'normal') {
      state.speech = text;
      state.mood = mood;
      state.speechType = speechType;
      const face = container.querySelector('#pvgMascotFace');
      const bubble = container.querySelector('#pvMascotSpeech');
      if (face) {
        face.innerHTML = renderMascotSvg(mood);
        face.className = `pv-mascot-face ${mood === 'cheer' ? 'is-cheer' : mood === 'oops' ? 'is-oops' : ''}`;
      }
      if (bubble) {
        bubble.textContent = text;
        bubble.className = `pv-mascot-bubble ${speechType === 'good' ? 'is-good' : speechType === 'bad' ? 'is-bad' : ''}`;
      }
    }

    function advanceStep(next) {
      dropInterval(pourIntervalId);
      dropInterval(boilIntervalId);
      state.step = next;
      state.hintOpen = false;
      if (next === 2) {
        setMascot('Xuất sắc! Bước 2: Chạm liên tục 6 lần lên thớt gỗ để cắt nhỏ vỏ cam nhé!', 'cheer', 'good');
      } else if (next === 3) {
        setMascot('Bước 3: Thêm đủ 1 phần vỏ cam và 1 phần nước & giấm (tỉ lệ 1:1), sau đó bật bếp đun sôi!', 'happy', 'normal');
      } else if (next === 4) {
        setMascot('Bước 4: Nhấn GIỮ nút "Rót qua phễu lọc" để nước cốt vàng dâng đầy bình từ 0% đến 100%!', 'happy', 'normal');
      } else if (next === 5) {
        dropInterval(elapsedIntervalId);
        state.highScore = saveHighScore(HS_BREW_KEY, state.score);
        setMascot('Hoan hô! Bạn đã hoàn thành chai PEELVERSE BIO-CLEANER và nhận Chứng nhận Nhà Pha Chế Xanh!', 'cheer', 'good');
        SoundFX.playWin();
        if (window.PEELVERSE_CONFETTI) window.PEELVERSE_CONFETTI();
        if (callbacks.onComplete) callbacks.onComplete(state.score);
      }
      render();
    }

    function renderStageHtml() {
      // STEP 1: 8-CARD PEEL COLLECTION
      if (state.step === 1) {
        return `
          <div class="pvg-s1-head">
            <h3>🧺 Bước 1: Chọn 4 mẫu vỏ cam sạch thơm</h3>
            <span class="pvg-counter-badge">Đã chọn: ${state.pickedGood.length} / 4 vỏ sạch</span>
          </div>
          <div class="pvg-peel-grid">
            ${state.samples
              .map((item) => {
                const picked = state.pickedGood.includes(item.id);
                return `
                <button type="button" class="pvg-peel-tile ${picked ? 'is-good-picked' : ''}" data-sample-id="${item.id}" ${picked ? 'disabled' : ''}>
                  ${picked ? '<span class="pvg-check-stamp">✓</span>' : ''}
                  ${renderPeelArtSvg(item)}
                  <span class="pvg-peel-name">${item.name}</span>
                  <span class="pvg-peel-tag ${item.tagCls}">${item.tag}</span>
                </button>
              `;
              })
              .join('')}
          </div>
        `;
      }

      // STEP 2: WOODEN CUTTING BOARD (6 TAPS)
      if (state.step === 2) {
        const pct = Math.round((state.chopCount / 6) * 100);
        const piecesCount = 4 + state.chopCount * 3;
        const chunkSize = Math.max(12, 30 - state.chopCount * 3);
        return `
          <div class="pvg-s2-wrap">
            <button type="button" class="pvg-chop-board" id="pvgChopBoardBtn" aria-label="Chạm để cắt nhỏ vỏ cam">
              <div class="pvg-knife-anim" aria-hidden="true">🔪</div>
              <div class="pvg-peel-pile">
                ${Array.from({ length: piecesCount })
                  .map(
                    (_, i) =>
                      `<span class="pvg-peel-chunk" style="width:${chunkSize + (i % 3) * 3}px;height:${Math.max(10, chunkSize - 6)}px;transform:rotate(${((i * 37) % 50) - 25}deg);"></span>`
                  )
                  .join('')}
              </div>
              <span class="pvg-chop-cta-hint">👆 Chạm vào thớt để cắt nhỏ vỏ cam (${state.chopCount}/6)</span>
            </button>

            <div class="pvg-prog-block">
              <div class="pvg-prog-label">
                <span>Tiến độ sơ chế &amp; cắt nhỏ vỏ cam</span>
                <strong>${state.chopCount} / 6 lần (${pct}%)</strong>
              </div>
              <div class="pvg-prog-bar">
                <div class="pvg-prog-fill" style="width:${pct}%;"></div>
              </div>
            </div>
          </div>
        `;
      }

      // STEP 3: COOKING 1:1 RATIO + BOIL BUBBLES
      if (state.step === 3) {
        const levelPct = (state.hasPeelPart ? 36 : 0) + (state.hasLiquidPart ? 38 : 0);
        const bothAdded = state.hasPeelPart && state.hasLiquidPart;
        const liquidCls = bothAdded ? 'has-both' : state.hasPeelPart ? 'has-peel-only' : '';
        return `
          <div class="pvg-s3-wrap">
            <div class="pvg-pot-visual">
              <div class="pvg-steam-row ${state.boiling ? 'is-on' : ''}" aria-hidden="true">
                <span class="pvg-steam-puff"></span>
                <span class="pvg-steam-puff"></span>
                <span class="pvg-steam-puff"></span>
              </div>
              <div class="pvg-pot-handles">
                <div class="pvg-pot-vessel">
                  ${levelPct === 0 ? '<span class="pvg-pot-empty-lbl">🍲 Nồi chiết xuất</span>' : ''}
                  <div class="pvg-pot-liquid ${liquidCls}" style="height:${levelPct}%;">
                    ${
                      state.boiling
                        ? '<span class="pvg-boil-bubble b1"></span><span class="pvg-boil-bubble b2"></span><span class="pvg-boil-bubble b3"></span><span class="pvg-boil-bubble b4"></span>'
                        : ''
                    }
                  </div>
                </div>
              </div>
              <div class="pvg-stove-base ${state.boiling ? 'is-hot' : ''}">
                <span>${state.boiling ? '🔥 Đang đun sôi...' : 'Bếp chiết xuất'}</span>
                <strong>${state.boiling ? `${state.boilPct}%` : bothAdded ? 'Sẵn sàng!' : 'Chờ nguyên liệu'}</strong>
              </div>
            </div>

            <div class="pvg-s3-controls">
              <div class="pvg-ratio-tag ${bothAdded ? 'is-ready' : ''}">
                ⚖️ Công thức tỉ lệ 1:1 — ${bothAdded ? 'Đã đủ 2 phần ✓' : 'Cần thêm đủ vỏ cam & nước'}
              </div>

              <button type="button" class="pv-btn-3d pv-btn-3d--orange" id="pvgAddPeelBtn" ${state.hasPeelPart || state.boiling ? 'disabled' : ''}>
                🍊 ${state.hasPeelPart ? 'Đã thêm vỏ cam (1 phần) ✓' : 'Thêm vỏ cam (1 phần)'}
              </button>

              <button type="button" class="pv-btn-3d pv-btn-3d--green" id="pvgAddWaterBtn" ${state.hasLiquidPart || state.boiling ? 'disabled' : ''}>
                💧 ${state.hasLiquidPart ? 'Đã thêm nước & giấm (1 phần) ✓' : 'Thêm nước (1 phần)'}
              </button>

              <button type="button" class="pv-btn-3d pv-btn-3d--orange" id="pvgBoilBtn" ${!bothAdded || state.boiling ? 'disabled' : ''}>
                🔥 ${state.boiling ? `Đang đun sôi (${state.boilPct}%)...` : 'Bật bếp đun sôi'}
              </button>
            </div>
          </div>
        `;
      }

      // STEP 4: HOLD-TO-POUR FILTRATION (0% -> 100%)
      if (state.step === 4) {
        return `
          <div class="pvg-s4-wrap">
            <div class="pvg-filter-rig">
              <div class="pvg-funnel-top">
                🥣 Phễu lọc nhuyễn<br/>
                <small>Tách sạch bã vỏ cam &amp; quế</small>
              </div>
              <div class="pvg-pour-stream ${state.pouring ? 'is-flowing' : ''}" id="pvgPourStream"></div>
              <div class="pvg-pitcher">
                <div class="pvg-pitcher-liquid" id="pvgPitcherLiquid" style="height:${state.filterPct}%;"></div>
                <span class="pvg-pitcher-pct" id="pvgPitcherPct">${state.filterPct}%</span>
              </div>
            </div>

            <button type="button" class="pv-btn-3d pv-btn-3d--orange" id="pvgHoldPourBtn">
              🫗 Nhấn &amp; GIỮ: Rót qua phễu lọc
            </button>
            <span class="pvg-hold-tip">Giữ chuột hoặc giữ tay trên nút để nước cốt vàng chảy đầy bình 100%</span>
          </div>
        `;
      }

      // STEP 5: BOTTLED PEELVERSE BIO-CLEANER & GREEN CHEMIST CERTIFICATE
      const isNewRecord = state.score > 0 && state.score >= state.highScore;
      return `
        <div class="pvg-s5-wrap">
          <div class="pvg-bottle-hero">
            <img src="assets/game/bottle-bio-cleaner.jpg" alt="Thành phẩm PEELVERSE BIO-CLEANER" onerror="this.onerror=null;this.src='assets/images/hero-bottle.jpg';" />
          </div>
          <div>
            <span class="pvg-cert-badge">🏅 CHỨNG NHẬN NHÀ PHA CHẾ XANH ${isNewRecord ? '• KỶ LỤC MỚI!' : ''}</span>
            <h2 class="pvg-cert-title">PEELVERSE BIO-CLEANER</h2>
            <p style="font-size:0.9rem;color:var(--pvg-muted);line-height:1.55;">
              Tuyệt vời! Bạn đã tự tay hoàn thành đầy đủ 5 bước sản xuất dung dịch lau bàn sinh học từ vỏ cam tươi thơm mát và thân thiện môi trường.
            </p>
            <div class="pvg-cert-stats">
              <div class="pvg-stat-chip">⭐ Tổng điểm: <strong>${state.score}</strong></div>
              <div class="pvg-stat-chip">🏆 Kỷ lục: <strong>${state.highScore}</strong></div>
              <div class="pvg-stat-chip">⏱️ Thời gian: <strong>${formatMMSS(state.elapsedSec)}</strong></div>
            </div>
            <div class="pvg-cert-actions">
              <button type="button" class="pv-btn-3d pv-btn-3d--green" id="pvgBrewReplayBtn">↺ Pha chế lại</button>
              <button type="button" class="pv-btn-3d pv-btn-3d--orange" id="pvgJumpWasteBtn">♻️ Chơi Phân loại rác →</button>
            </div>
          </div>
        </div>
      `;
    }

    function render() {
      const progressPct = Math.round(((state.step - 1) / 4) * 100);
      container.innerHTML = `
        <div class="pv-game-shell" id="pvGameShell">
          <!-- TOP HUD (3 GROUPS) -->
          <div class="pv-hud">
            <div class="pv-hud-left">
              <span class="pv-step-pill">Bước ${state.step} / 5</span>
              <div class="pv-dots" aria-label="Tiến độ 5 bước">
                ${[1, 2, 3, 4, 5]
                  .map((n) => `<span class="pv-dot ${n < state.step ? 'is-done' : n === state.step ? 'is-active' : ''}"></span>`)
                  .join('')}
              </div>
            </div>

            <div class="pv-hud-center">
              <div class="pv-timer-wrap" title="Tiến độ pha chế & thời gian">
                <div class="pv-timer-track">
                  <div class="pv-timer-fill" style="width:${Math.max(12, progressPct)}%;"></div>
                </div>
                <span class="pv-timer-text" id="pvgHudTimerText">${formatMMSS(state.elapsedSec)}</span>
              </div>
              <div class="pv-score-pill" id="pvgScorePill">⭐ <strong id="pvgScoreVal">${state.score}</strong></div>
              <div class="pv-hs-pill">🏆 Kỷ lục: <strong id="pvgHsVal">${state.highScore}</strong></div>
            </div>

            <div class="pv-hud-right">
              <button type="button" class="pv-btn-3d pv-btn-3d--icon ${state.hintOpen ? 'is-active' : ''}" id="pvgHintBtn" title="Gợi ý bước hiện tại" aria-label="Gợi ý">💡</button>
              <button type="button" class="pv-btn-3d pv-btn-3d--icon" id="pvgSoundBtn" title="Bật/tắt âm thanh" aria-label="Âm thanh">${SoundFX.isEnabled() ? '🔊' : '🔇'}</button>
              <button type="button" class="pv-btn-3d pv-btn-3d--icon" id="pvgResetBtn" title="Chơi lại từ đầu" aria-label="Chơi lại">↺</button>
              <button type="button" class="pv-btn-3d pv-btn-3d--icon" id="pvgFsBtn" title="Phóng to toàn màn hình" aria-label="Toàn màn hình">⛶</button>
            </div>
          </div>

          <!-- HINT POPOVER -->
          <div class="pv-hint-popover ${state.hintOpen ? '' : 'hidden'}" id="pvgHintPopover" role="dialog" aria-label="Gợi ý">
            <div class="pv-hint-pop-head">
              <span>💡 Gợi ý Bước ${state.step}</span>
              <button type="button" class="pv-hint-pop-close" id="pvgHintClose" aria-label="Đóng gợi ý">×</button>
            </div>
            <p>${STEP_HINTS[state.step]}</p>
          </div>

          <!-- COMPACT MASCOT STRIP -->
          <div class="pv-mascot-strip">
            <div class="pv-mascot-face ${state.mood === 'cheer' ? 'is-cheer' : state.mood === 'oops' ? 'is-oops' : ''}" id="pvgMascotFace">
              ${renderMascotSvg(state.mood)}
            </div>
            <div class="pv-mascot-bubble ${state.speechType === 'good' ? 'is-good' : state.speechType === 'bad' ? 'is-bad' : ''}" id="pvMascotSpeech">
              ${state.speech}
            </div>
          </div>

          <!-- MAIN STAGE (80-85% AREA) -->
          <div id="game-stage" class="pv-game-stage pv-game-stage--kitchen">
            ${renderStageHtml()}
          </div>
        </div>
      `;

      bindEvents();
    }

    function bindEvents() {
      const shell = container.querySelector('#pvGameShell');
      const hintBtn = container.querySelector('#pvgHintBtn');
      const hintClose = container.querySelector('#pvgHintClose');
      const soundBtn = container.querySelector('#pvgSoundBtn');
      const resetBtn = container.querySelector('#pvgResetBtn');
      const fsBtn = container.querySelector('#pvgFsBtn');

      if (hintBtn) {
        hintBtn.addEventListener('click', () => {
          SoundFX.playTap();
          state.hintOpen = !state.hintOpen;
          const pop = container.querySelector('#pvgHintPopover');
          if (pop) pop.classList.toggle('hidden', !state.hintOpen);
          hintBtn.classList.toggle('is-active', state.hintOpen);
        });
      }
      if (hintClose) {
        hintClose.addEventListener('click', () => {
          state.hintOpen = false;
          const pop = container.querySelector('#pvgHintPopover');
          if (pop) pop.classList.add('hidden');
          if (hintBtn) hintBtn.classList.remove('is-active');
        });
      }
      if (soundBtn) {
        soundBtn.addEventListener('click', () => {
          const on = SoundFX.toggle();
          soundBtn.textContent = on ? '🔊' : '🔇';
        });
      }
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          SoundFX.playTap();
          mountBrewGame(container, callbacks);
        });
      }
      if (fsBtn) {
        fsBtn.addEventListener('click', () => {
          SoundFX.playTap();
          triggerFullscreen(shell);
        });
      }

      // Step 1 events
      container.querySelectorAll('[data-sample-id]').forEach((tile) => {
        tile.addEventListener('click', () => {
          const id = tile.dataset.sampleId;
          const item = state.samples.find((s) => s.id === id);
          if (!item || state.pickedGood.includes(id)) return;

          if (item.good) {
            state.pickedGood.push(id);
            SoundFX.playCorrect();
            addScore(15, '+15 ⭐');
            setMascot(`Tuyệt lắm! "${item.name}" rất sạch thơm (${state.pickedGood.length}/4)!`, 'cheer', 'good');
            if (state.pickedGood.length >= 4) {
              render();
              trackTimeout(() => advanceStep(2), 550);
            } else {
              render();
            }
          } else {
            state.wrongClicks += 1;
            SoundFX.playWrong();
            tile.classList.remove('is-shake', 'is-bad-picked');
            void tile.offsetWidth;
            tile.classList.add('is-shake', 'is-bad-picked');
            setMascot(`Ôi không! ${item.reason}`, 'oops', 'bad');
            trackTimeout(() => tile.classList.remove('is-bad-picked'), 600);
          }
        });
      });

      // Step 2 events: 6 taps on wooden board
      const chopBtn = container.querySelector('#pvgChopBoardBtn');
      if (chopBtn) {
        chopBtn.addEventListener('click', () => {
          if (state.chopCount >= 6) return;
          state.chopCount += 1;
          SoundFX.playChop();
          chopBtn.classList.add('is-slashing');
          addScore(10, '+10 ⭐');
          if (state.chopCount >= 6) {
            setMascot('Cắt nhỏ vỏ cam đều tăm tắp rồi! Chuyển sang Bước 3 nấu tỉ lệ 1:1 nhé!', 'cheer', 'good');
            render();
            trackTimeout(() => advanceStep(3), 500);
          } else {
            setMascot(`Cắt rất đều tay! Còn ${6 - state.chopCount} lần chạm nữa!`, 'happy', 'good');
            render();
            const b = container.querySelector('#pvgChopBoardBtn');
            if (b) {
              b.classList.add('is-slashing');
              trackTimeout(() => b.classList.remove('is-slashing'), 140);
            }
          }
        });
      }

      // Step 3 events: 1:1 ratio + boil
      const addPeelBtn = container.querySelector('#pvgAddPeelBtn');
      if (addPeelBtn) {
        addPeelBtn.addEventListener('click', () => {
          if (state.hasPeelPart) return;
          state.hasPeelPart = true;
          SoundFX.playCorrect();
          addScore(15, '+15 ⭐');
          setMascot(
            state.hasLiquidPart
              ? 'Đủ tỉ lệ 1:1 rồi! Bấm "🔥 Bật bếp đun sôi" ngay nào!'
              : 'Đã thêm 1 phần vỏ cam! Giờ bấm "Thêm nước (1 phần)" cho đúng tỉ lệ 1:1 nhé.',
            'cheer',
            'good'
          );
          render();
        });
      }

      const addWaterBtn = container.querySelector('#pvgAddWaterBtn');
      if (addWaterBtn) {
        addWaterBtn.addEventListener('click', () => {
          if (state.hasLiquidPart) return;
          state.hasLiquidPart = true;
          SoundFX.playCorrect();
          addScore(15, '+15 ⭐');
          setMascot(
            state.hasPeelPart
              ? 'Đủ tỉ lệ 1:1 rồi! Bấm "🔥 Bật bếp đun sôi" ngay nào!'
              : 'Đã thêm 1 phần nước & giấm! Giờ bấm "Thêm vỏ cam (1 phần)" nhé.',
            'cheer',
            'good'
          );
          render();
        });
      }

      const boilBtn = container.querySelector('#pvgBoilBtn');
      if (boilBtn) {
        boilBtn.addEventListener('click', () => {
          if (!state.hasPeelPart || !state.hasLiquidPart || state.boiling) return;
          state.boiling = true;
          state.boilPct = 10;
          SoundFX.playBoilBubble();
          setMascot('Bếp đã bật! Hỗn hợp đang sủi bọt thơm lừng mùi vỏ cam...', 'cheer', 'good');
          render();

          boilIntervalId = trackInterval(() => {
            state.boilPct = Math.min(100, state.boilPct + 15);
            SoundFX.playBoilBubble();
            if (state.boilPct >= 100) {
              dropInterval(boilIntervalId);
              state.boiling = false;
              addScore(25, '+25 ⭐');
              advanceStep(4);
            } else {
              render();
            }
          }, 280);
        });
      }

      // Step 4 events: Hold-to-pour (mousedown / touchstart / pointerdown)
      const holdBtn = container.querySelector('#pvgHoldPourBtn');
      if (holdBtn) {
        const startPour = (e) => {
          if (e) e.preventDefault();
          if (state.pouring || state.filterPct >= 100) return;
          state.pouring = true;
          holdBtn.classList.add('is-pressed');
          const stream = container.querySelector('#pvgPourStream');
          if (stream) stream.classList.add('is-flowing');

          pourIntervalId = trackInterval(() => {
            state.filterPct = Math.min(100, state.filterPct + 5);
            SoundFX.playPourTick();
            const liq = container.querySelector('#pvgPitcherLiquid');
            const pctEl = container.querySelector('#pvgPitcherPct');
            if (liq) liq.style.height = `${state.filterPct}%`;
            if (pctEl) pctEl.textContent = `${state.filterPct}%`;
            if (state.filterPct >= 100) {
              stopPour();
              SoundFX.playCorrect();
              addScore(30, '+30 ⭐');
              trackTimeout(() => advanceStep(5), 360);
            }
          }, 75);
        };

        const stopPour = () => {
          state.pouring = false;
          dropInterval(pourIntervalId);
          holdBtn.classList.remove('is-pressed');
          const stream = container.querySelector('#pvgPourStream');
          if (stream) stream.classList.remove('is-flowing');
        };

        holdBtn.addEventListener('pointerdown', startPour);
        holdBtn.addEventListener('pointerup', stopPour);
        holdBtn.addEventListener('pointerleave', stopPour);
        holdBtn.addEventListener('pointercancel', stopPour);
        holdBtn.addEventListener('keydown', (e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startPour(e);
        });
        holdBtn.addEventListener('keyup', (e) => {
          if (e.key === ' ' || e.key === 'Enter') stopPour();
        });
      }

      // Step 5 events
      const replayBtn = container.querySelector('#pvgBrewReplayBtn');
      if (replayBtn) {
        replayBtn.addEventListener('click', () => {
          SoundFX.playTap();
          mountBrewGame(container, callbacks);
        });
      }
      const jumpWasteBtn = container.querySelector('#pvgJumpWasteBtn');
      if (jumpWasteBtn && callbacks.onSwitchToWaste) {
        jumpWasteBtn.addEventListener('click', () => {
          SoundFX.playTap();
          callbacks.onSwitchToWaste();
        });
      }
    }

    startElapsedClock();
    render();
  }

  // =========================================================================
  // GAME 2: PHÂN LOẠI RÁC (3 CẤP ĐỘ — 75s TIMER, COMBO, LID -28deg, KAHOOT QUIZ)
  // =========================================================================
  function mountWasteGame(container, callbacks = {}) {
    cleanupAll();

    const TOTAL_TIME = 75;

    const BINS = [
      { id: 'organic', name: 'Hữu cơ', desc: 'Vỏ trái cây, thức ăn', icon: '🌿', cls: 'pvg-bin--organic' },
      { id: 'recycle', name: 'Tái chế', desc: 'Nhựa sạch, giấy, lon', icon: '♻️', cls: 'pvg-bin--recycle' },
      { id: 'other', name: 'Rác khác', desc: 'Pin, xốp bẩn, khó tái chế', icon: '🗑️', cls: 'pvg-bin--other' }
    ];

    const LEVEL1_ITEMS = [
      { id: 'w1', name: 'Vỏ cam tươi', icon: '🍊', bin: 'organic', note: 'Vỏ cam là rác hữu cơ — nguyên liệu vàng để chiết xuất PEELVERSE!' },
      { id: 'w2', name: 'Chai nhựa PET sạch', icon: '🧴', bin: 'recycle', note: 'Chai nhựa sạch khô thuộc nhóm rác tái chế!' },
      { id: 'w3', name: 'Vỏ chuối', icon: '🍌', bin: 'organic', note: 'Vỏ chuối là rác thực phẩm hữu cơ dễ phân hủy.' },
      { id: 'w4', name: 'Lon nước ngọt nhôm', icon: '🥫', bin: 'recycle', note: 'Lon nhôm có thể thu gom để tái chế nhiều lần!' }
    ];

    const LEVEL2_ITEMS = [
      { id: 'w5', name: 'Hộp pizza thấm dầu', icon: '🍕', bin: 'other', note: 'Carton thấm dầu mỡ không thể tái chế như giấy sạch → Rác khác.' },
      { id: 'w6', name: 'Vỏ quýt sau bữa ăn', icon: '🍊', bin: 'organic', note: 'Vỏ quýt thuộc nhóm hữu cơ giàu tinh dầu Limonene!' },
      { id: 'w7', name: 'Vỏ hộp sữa gấp gọn', icon: '🥛', bin: 'recycle', note: 'Vỏ hộp sữa sạch, gấp gọn có thể đưa đi tái chế.' },
      { id: 'w8', name: 'Pin đã qua sử dụng', icon: '🔋', bin: 'other', note: 'Pin chứa hóa chất nặng, tuyệt đối không bỏ vào hữu cơ hay tái chế.' },
      { id: 'w9', name: 'Hộp xốp đựng cơm bẩn', icon: '🥡', bin: 'other', note: 'Hộp xốp dùng một lần dính thức ăn xếp vào nhóm Rác khác.' }
    ];

    const QUIZ_BANK =
      (window.PEELVERSE_DATA &&
        window.PEELVERSE_DATA.wasteGame &&
        Array.isArray(window.PEELVERSE_DATA.wasteGame.quizQuestions) &&
        window.PEELVERSE_DATA.wasteGame.quizQuestions.length >= 3
        ? window.PEELVERSE_DATA.wasteGame.quizQuestions
        : [
            {
              question: 'Hợp chất nào trong vỏ cam có khả năng hỗ trợ hòa tan các vết bẩn dầu mỡ?',
              options: ['A. Pectin', 'B. Limonene', 'C. Hesperidin', 'D. Cinnamaldehyde'],
              correctIndex: 1,
              explanation: 'Limonene trong tinh dầu vỏ cam tạo mùi thơm và hòa tan dầu mỡ nhẹ.'
            },
            {
              question: 'Trước khi ngâm chiết, vì sao cần rửa sạch và loại bỏ vỏ cam bị mốc?',
              options: [
                'A. Để vỏ nặng hơn',
                'B. Đảm bảo vệ sinh nguyên liệu, tránh vi sinh vật làm hỏng dung dịch',
                'C. Để đổi màu sang xanh',
                'D. Không cần thiết'
              ],
              correctIndex: 1,
              explanation: 'Loại bỏ vỏ mốc và rửa sạch giúp dung dịch tinh khiết và bảo quản tốt hơn.'
            },
            {
              question: 'Phần bã vỏ cam sau khi lọc dung dịch PEELVERSE có thể xử lý thế nào cho xanh?',
              options: [
                'A. Vứt chung với pin cũ',
                'B. Đốt cháy ngay',
                'C. Ủ làm phân bón hữu cơ cho cây xanh',
                'D. Đổ xuống cống thoát nước'
              ],
              correctIndex: 2,
              explanation: 'Bã vỏ cam là chất hữu cơ tự nhiên, có thể ủ thành phân bón rất tốt cho cây!'
            }
          ]);

    const KAHOOT_SHAPES = ['▲', '◆', '●', '■'];

    const state = {
      level: 1, // 1, 2, 3
      timeLeft: TOTAL_TIME,
      score: 0,
      highScore: getHighScore(HS_WASTE_KEY),
      combo: 0,
      attempts: 0,
      correctCount: 0,
      items: shuffle(LEVEL1_ITEMS),
      itemIdx: 0,
      quizSet: shuffle(QUIZ_BANK).slice(0, 3),
      quizIdx: 0,
      quizAnswered: null,
      hintOpen: false,
      modalOpen: false,
      modalReason: 'complete', // 'complete' | 'timeout'
      mood: 'happy',
      speechType: 'normal',
      speech: 'Cấp 1 (4 vật phẩm): Kéo thẻ rác vào thùng hoặc chạm trực tiếp vào thùng tương ứng phía dưới nhé!'
    };

    let timerId = null;

    function updateTimerUi() {
      const pct = Math.max(0, Math.round((state.timeLeft / TOTAL_TIME) * 100));
      const fill = container.querySelector('#pvgTimerFill');
      const txt = container.querySelector('#pvgHudTimerText');
      if (fill) {
        fill.style.width = `${pct}%`;
        fill.classList.toggle('is-warn', pct <= 40 && pct > 15);
        fill.classList.toggle('is-danger', pct <= 15);
      }
      if (txt) {
        txt.textContent = formatMMSS(state.timeLeft);
        txt.classList.toggle('is-danger', pct <= 15);
      }
    }

    function startCountdown() {
      dropInterval(timerId);
      timerId = trackInterval(() => {
        if (state.modalOpen) {
          dropInterval(timerId);
          return;
        }
        state.timeLeft -= 1;
        updateTimerUi();
        if (state.timeLeft <= 0) {
          dropInterval(timerId);
          state.timeLeft = 0;
          state.modalOpen = true;
          state.modalReason = 'timeout';
          state.highScore = saveHighScore(HS_WASTE_KEY, state.score);
          SoundFX.playWrong();
          render();
        }
      }, 1000);
    }

    function addScore(pts, label) {
      state.score += pts;
      if (state.score > state.highScore) {
        state.highScore = saveHighScore(HS_WASTE_KEY, state.score);
      }
      const pill = container.querySelector('#pvgScorePill');
      const val = container.querySelector('#pvgScoreVal');
      const hs = container.querySelector('#pvgHsVal');
      if (val) val.textContent = String(state.score);
      if (hs) hs.textContent = String(state.highScore);
      if (pill) {
        pill.classList.remove('is-pop');
        void pill.offsetWidth;
        pill.classList.add('is-pop');
      }
      spawnFloatPoints(container.querySelector('#game-stage'), label || `+${pts} ⭐`);
    }

    function handleSortInto(binId, binBtnEl) {
      if (state.modalOpen || state.level > 2) return;
      const cur = state.items[state.itemIdx];
      if (!cur) return;

      state.attempts += 1;

      if (cur.bin === binId) {
        state.correctCount += 1;
        state.combo += 1;
        const comboBonus = state.combo >= 2 ? 10 : 0;
        const gained = 15 + comboBonus;
        SoundFX.playCorrect();
        if (binBtnEl) {
          binBtnEl.classList.add('is-bounce');
        }
        addScore(gained, comboBonus ? `+15 ⭐ (+10 Combo x${state.combo}!)` : '+15 ⭐');
        state.mood = 'cheer';
        state.speechType = 'good';
        state.speech = `Chính xác! ${cur.note}`;

        state.itemIdx += 1;
        if (state.itemIdx >= state.items.length) {
          if (state.level === 1) {
            state.level = 2;
            state.items = shuffle(LEVEL2_ITEMS);
            state.itemIdx = 0;
            state.speech = 'Tuyệt vời qua Cấp 1! Cấp 2 (5 vật phẩm khó hơn): Chú ý pin, hộp xốp và hộp pizza dính dầu nhé!';
          } else {
            state.level = 3;
            state.quizIdx = 0;
            state.quizAnswered = null;
            state.speech = 'Đỉnh quá! Cấp 3: Trả lời 3 câu hỏi trắc nghiệm khoa học kiểu Kahoot (+30 ⭐/câu đúng)!';
          }
        }
        trackTimeout(() => render(), 240);
      } else {
        state.combo = 0;
        SoundFX.playWrong();
        state.mood = 'oops';
        state.speechType = 'bad';
        const rightBin = BINS.find((b) => b.id === cur.bin);
        state.speech = `Chưa đúng rồi! Gợi ý: "${cur.name}" thuộc thùng "${rightBin ? rightBin.name : ''}" — thử lại nhé!`;
        if (binBtnEl) {
          binBtnEl.classList.remove('is-shake');
          void binBtnEl.offsetWidth;
          binBtnEl.classList.add('is-shake');
        }
        const face = container.querySelector('#pvgMascotFace');
        const bubble = container.querySelector('#pvMascotSpeech');
        if (face) {
          face.innerHTML = renderMascotSvg('oops');
          face.className = 'pv-mascot-face is-oops';
        }
        if (bubble) {
          bubble.textContent = state.speech;
          bubble.className = 'pv-mascot-bubble is-bad';
        }
        const comboEl = container.querySelector('#pvgComboWrap');
        if (comboEl) comboEl.innerHTML = '';
      }
    }

    function renderStageHtml() {
      if (state.level <= 2) {
        const cur = state.items[state.itemIdx];
        const totalInLvl = state.items.length;
        return `
          <div class="pvg-w-stage">
            <div class="pvg-w-toprow">
              <span class="pvg-counter-badge">Cấp ${state.level}: Vật phẩm ${Math.min(state.itemIdx + 1, totalInLvl)} / ${totalInLvl}</span>
              <div id="pvgComboWrap">
                ${state.combo >= 2 ? `<span class="pvg-combo-badge">🔥 Combo x${state.combo} (+10 ⭐)</span>` : ''}
              </div>
            </div>

            <div class="pvg-trash-center">
              ${
                cur
                  ? `
                <div class="pvg-trash-card" id="pvgTrashCard" draggable="true" data-trash-id="${cur.id}">
                  <span class="pvg-trash-emoji" aria-hidden="true">${cur.icon}</span>
                  <span class="pvg-trash-label">${cur.name}</span>
                  <span class="pvg-trash-sub">Kéo thả hoặc chạm vào thùng đúng bên dưới</span>
                </div>
              `
                  : ''
              }
            </div>

            <div class="pvg-bins-row">
              ${BINS.map(
                (b) => `
                <button type="button" class="pvg-bin ${b.cls}" data-bin="${b.id}" aria-label="Thùng ${b.name}">
                  <div class="bin-lid" aria-hidden="true"></div>
                  <div class="bin-body">
                    <span class="bin-ico" aria-hidden="true">${b.icon}</span>
                    <span class="bin-title">${b.name}</span>
                    <span class="bin-desc">${b.desc}</span>
                  </div>
                </button>
              `
              ).join('')}
            </div>
          </div>
        `;
      }

      // LEVEL 3: KAHOOT-STYLE 4-COLOR SCIENCE QUIZ (3 QUESTIONS)
      const q = state.quizSet[state.quizIdx];
      if (!q) return '';
      const answered = state.quizAnswered !== null;
      const isRight = answered && state.quizAnswered === q.correctIndex;

      return `
        <div class="pvg-quiz-box">
          <div class="pvg-quiz-card">
            <span class="pvg-quiz-qnum">Cấp 3 • Câu hỏi ${state.quizIdx + 1} / ${state.quizSet.length} (+30 ⭐)</span>
            <h3 class="pvg-quiz-qtext">${q.question}</h3>
          </div>

          <div class="pvg-kahoot-grid">
            ${q.options
              .map((opt, idx) => {
                let cls = `k-${idx}`;
                if (answered) {
                  if (idx === q.correctIndex) cls += ' is-correct';
                  else if (idx === state.quizAnswered) cls += ' is-wrong';
                  else cls += ' is-dim';
                }
                return `
                <button type="button" class="pvg-kahoot-btn ${cls}" data-q-opt="${idx}" ${answered ? 'disabled' : ''}>
                  <span class="pvg-kahoot-shape" aria-hidden="true">${KAHOOT_SHAPES[idx % 4]}</span>
                  <span>${opt}</span>
                </button>
              `;
              })
              .join('')}
          </div>

          ${
            answered
              ? `
            <div class="pvg-quiz-feedback ${isRight ? '' : 'is-wrong'}">
              <div style="flex:1;min-width:200px;">
                <strong style="display:block;margin-bottom:3px;color:${isRight ? '#15803d' : '#b91c1c'};">
                  ${isRight ? '✓ Chính xác! (+30 ⭐)' : '✕ Chưa chính xác — Cùng ghi nhớ nhé!'}
                </strong>
                <span style="font-size:0.86rem;color:var(--pvg-text);">${q.explanation}</span>
              </div>
              <button type="button" class="pv-btn-3d pv-btn-3d--green" id="pvgQuizNextBtn">
                ${state.quizIdx + 1 < state.quizSet.length ? 'Câu tiếp theo →' : 'Xem kết quả 🏆'}
              </button>
            </div>
          `
              : ''
          }
        </div>
      `;
    }

    function renderResultModalHtml() {
      if (!state.modalOpen) return '';
      const acc = state.attempts > 0 ? Math.round((state.correctCount / state.attempts) * 100) : 0;
      const stars = acc >= 85 ? 3 : acc >= 55 ? 2 : 1;
      const title =
        state.modalReason === 'timeout'
          ? '⏱️ Hết giờ rồi!'
          : stars === 3
          ? '🎉 Xuất sắc! Chiến binh Xanh!'
          : '👏 Hoàn thành 3 cấp độ!';

      return `
        <div class="pv-result-overlay" role="dialog" aria-modal="true" aria-label="Kết quả trò chơi">
          <div class="pv-result-modal">
            <div class="pv-result-stars" aria-label="${stars} trên 3 sao">
              ${[1, 2, 3].map((n) => `<span class="${n <= stars ? 'lit' : 'dim'}">★</span>`).join('')}
            </div>
            <h2 style="font-size:1.45rem;color:var(--pvg-text);">${title}</h2>
            <p style="font-size:0.88rem;color:var(--pvg-muted);">
              ${
                state.modalReason === 'timeout'
                  ? 'Thời gian 75 giây đã kết thúc. Thử lại để lập kỷ lục cao hơn nhé!'
                  : 'Bạn đã hoàn thành phân loại rác 2 cấp độ và thử thách trắc nghiệm khoa học PEELVERSE!'
              }
            </p>
            <div class="pv-result-grid">
              <div class="pv-res-cell"><span>Tổng điểm</span><strong>⭐ ${state.score}</strong></div>
              <div class="pv-res-cell"><span>Chính xác</span><strong>${acc}%</strong></div>
              <div class="pv-res-cell"><span>Kỷ lục</span><strong>🏆 ${state.highScore}</strong></div>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;width:100%;margin-top:4px;">
              <button type="button" class="pv-btn-3d pv-btn-3d--green" id="pvgModalReplayBtn">↺ Chơi lại từ đầu</button>
              <button type="button" class="pv-btn-3d pv-btn-3d--orange" id="pvgModalBrewBtn">🧪 Sang Pha chế 5 bước</button>
            </div>
          </div>
        </div>
      `;
    }

    function render() {
      const pct = Math.max(0, Math.round((state.timeLeft / TOTAL_TIME) * 100));
      const timerCls = pct <= 15 ? 'is-danger' : pct <= 40 ? 'is-warn' : '';

      container.innerHTML = `
        <div class="pv-game-shell" id="pvGameShell">
          <!-- TOP HUD (3 GROUPS) -->
          <div class="pv-hud">
            <div class="pv-hud-left">
              <span class="pv-step-pill">Cấp ${state.level} / 3</span>
              <div class="pv-dots" aria-label="Tiến độ 3 cấp độ">
                ${[1, 2, 3]
                  .map((n) => `<span class="pv-dot ${n < state.level ? 'is-done' : n === state.level ? 'is-active' : ''}"></span>`)
                  .join('')}
              </div>
            </div>

            <div class="pv-hud-center">
              <div class="pv-timer-wrap" title="Thời gian còn lại (75 giây)">
                <div class="pv-timer-track">
                  <div class="pv-timer-fill ${timerCls}" id="pvgTimerFill" style="width:${pct}%;"></div>
                </div>
                <span class="pv-timer-text ${pct <= 15 ? 'is-danger' : ''}" id="pvgHudTimerText">${formatMMSS(state.timeLeft)}</span>
              </div>
              <div class="pv-score-pill" id="pvgScorePill">⭐ <strong id="pvgScoreVal">${state.score}</strong></div>
              <div class="pv-hs-pill">🏆 Kỷ lục: <strong id="pvgHsVal">${state.highScore}</strong></div>
            </div>

            <div class="pv-hud-right">
              <button type="button" class="pv-btn-3d pv-btn-3d--icon ${state.hintOpen ? 'is-active' : ''}" id="pvgHintBtn" title="Gợi ý phân loại rác" aria-label="Gợi ý">💡</button>
              <button type="button" class="pv-btn-3d pv-btn-3d--icon" id="pvgSoundBtn" title="Bật/tắt âm thanh" aria-label="Âm thanh">${SoundFX.isEnabled() ? '🔊' : '🔇'}</button>
              <button type="button" class="pv-btn-3d pv-btn-3d--icon" id="pvgResetBtn" title="Chơi lại từ đầu" aria-label="Chơi lại">↺</button>
              <button type="button" class="pv-btn-3d pv-btn-3d--icon" id="pvgFsBtn" title="Phóng to toàn màn hình" aria-label="Toàn màn hình">⛶</button>
            </div>
          </div>

          <!-- HINT POPOVER -->
          <div class="pv-hint-popover ${state.hintOpen ? '' : 'hidden'}" id="pvgHintPopover" role="dialog" aria-label="Gợi ý phân loại">
            <div class="pv-hint-pop-head">
              <span>💡 Quy tắc 3 thùng rác</span>
              <button type="button" class="pv-hint-pop-close" id="pvgHintClose" aria-label="Đóng gợi ý">×</button>
            </div>
            <ul>
              <li><strong>🌿 Hữu cơ (Xanh lá):</strong> Vỏ cam, vỏ quýt, vỏ chuối, rác thực phẩm.</li>
              <li><strong>♻️ Tái chế (Xanh dương):</strong> Chai nhựa sạch, lon nhôm, hộp sữa sạch.</li>
              <li><strong>🗑️ Rác khác (Xám):</strong> Pin cũ, hộp xốp bẩn, bìa carton dính dầu mỡ.</li>
            </ul>
          </div>

          <!-- COMPACT MASCOT STRIP -->
          <div class="pv-mascot-strip">
            <div class="pv-mascot-face ${state.mood === 'cheer' ? 'is-cheer' : state.mood === 'oops' ? 'is-oops' : ''}" id="pvgMascotFace">
              ${renderMascotSvg(state.mood)}
            </div>
            <div class="pv-mascot-bubble ${state.speechType === 'good' ? 'is-good' : state.speechType === 'bad' ? 'is-bad' : ''}" id="pvMascotSpeech">
              ${state.speech}
            </div>
          </div>

          <!-- MAIN STAGE (80-85% AREA) -->
          <div id="game-stage" class="pv-game-stage pv-game-stage--park">
            ${renderStageHtml()}
          </div>

          ${renderResultModalHtml()}
        </div>
      `;

      bindEvents();
    }

    function bindEvents() {
      const shell = container.querySelector('#pvGameShell');
      const hintBtn = container.querySelector('#pvgHintBtn');
      const hintClose = container.querySelector('#pvgHintClose');
      const soundBtn = container.querySelector('#pvgSoundBtn');
      const resetBtn = container.querySelector('#pvgResetBtn');
      const fsBtn = container.querySelector('#pvgFsBtn');

      if (hintBtn) {
        hintBtn.addEventListener('click', () => {
          SoundFX.playTap();
          state.hintOpen = !state.hintOpen;
          const pop = container.querySelector('#pvgHintPopover');
          if (pop) pop.classList.toggle('hidden', !state.hintOpen);
          hintBtn.classList.toggle('is-active', state.hintOpen);
        });
      }
      if (hintClose) {
        hintClose.addEventListener('click', () => {
          state.hintOpen = false;
          const pop = container.querySelector('#pvgHintPopover');
          if (pop) pop.classList.add('hidden');
          if (hintBtn) hintBtn.classList.remove('is-active');
        });
      }
      if (soundBtn) {
        soundBtn.addEventListener('click', () => {
          const on = SoundFX.toggle();
          soundBtn.textContent = on ? '🔊' : '🔇';
        });
      }
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          SoundFX.playTap();
          mountWasteGame(container, callbacks);
        });
      }
      if (fsBtn) {
        fsBtn.addEventListener('click', () => {
          SoundFX.playTap();
          triggerFullscreen(shell);
        });
      }

      // Drag & Drop for trash card (HTML5 desktop + Pointer Events mobile touch) + Click/Tap on bins
      const trashCard = container.querySelector('#pvgTrashCard');
      if (trashCard) {
        trashCard.addEventListener('dragstart', (e) => {
          if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', trashCard.dataset.trashId || 'item');
            e.dataTransfer.effectAllowed = 'move';
          }
          trashCard.classList.add('is-dragging');
        });
        trashCard.addEventListener('dragend', () => {
          trashCard.classList.remove('is-dragging');
        });

        // Smooth touch drag for mobile devices
        let touchDragging = false;
        let startX = 0;
        let startY = 0;
        let hoveredBin = null;

        trashCard.addEventListener('pointerdown', (e) => {
          if (e.pointerType !== 'touch') return;
          touchDragging = true;
          startX = e.clientX;
          startY = e.clientY;
          trashCard.setPointerCapture(e.pointerId);
          trashCard.classList.add('is-dragging');
        });

        trashCard.addEventListener('pointermove', (e) => {
          if (!touchDragging) return;
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          trashCard.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(0.92)`;
          trashCard.style.pointerEvents = 'none';
          const under = document.elementFromPoint(e.clientX, e.clientY);
          trashCard.style.pointerEvents = '';
          const binEl = under ? under.closest('[data-bin]') : null;
          if (hoveredBin && hoveredBin !== binEl) hoveredBin.classList.remove('is-over');
          hoveredBin = binEl;
          if (hoveredBin) hoveredBin.classList.add('is-over');
        });

        const endTouchDrag = () => {
          if (!touchDragging) return;
          touchDragging = false;
          trashCard.style.transform = '';
          trashCard.classList.remove('is-dragging');
          if (hoveredBin) {
            const target = hoveredBin;
            target.classList.remove('is-over');
            hoveredBin = null;
            handleSortInto(target.dataset.bin, target);
          }
        };

        trashCard.addEventListener('pointerup', endTouchDrag);
        trashCard.addEventListener('pointercancel', endTouchDrag);
      }

      container.querySelectorAll('[data-bin]').forEach((binEl) => {
        const binId = binEl.dataset.bin;
        binEl.addEventListener('dragover', (e) => {
          e.preventDefault();
          binEl.classList.add('is-over');
        });
        binEl.addEventListener('dragleave', () => {
          binEl.classList.remove('is-over');
        });
        binEl.addEventListener('drop', (e) => {
          e.preventDefault();
          binEl.classList.remove('is-over');
          handleSortInto(binId, binEl);
        });
        binEl.addEventListener('click', () => {
          handleSortInto(binId, binEl);
        });
      });

      // Level 3 Kahoot quiz handlers
      container.querySelectorAll('[data-q-opt]').forEach((optBtn) => {
        optBtn.addEventListener('click', () => {
          if (state.quizAnswered !== null) return;
          const idx = Number(optBtn.dataset.qOpt);
          const q = state.quizSet[state.quizIdx];
          state.quizAnswered = idx;
          state.attempts += 1;

          if (idx === q.correctIndex) {
            state.correctCount += 1;
            SoundFX.playCorrect();
            addScore(30, '+30 ⭐');
            state.mood = 'cheer';
            state.speechType = 'good';
            state.speech = 'Tuyệt vời! Bạn nắm vững kiến thức khoa học PEELVERSE lắm luôn!';
          } else {
            SoundFX.playWrong();
            state.mood = 'oops';
            state.speechType = 'bad';
            state.speech = 'Hơi tiếc một chút! Xem giải thích ngay bên dưới để ghi nhớ nhé.';
          }
          render();
        });
      });

      const quizNextBtn = container.querySelector('#pvgQuizNextBtn');
      if (quizNextBtn) {
        quizNextBtn.addEventListener('click', () => {
          SoundFX.playTap();
          if (state.quizIdx + 1 < state.quizSet.length) {
            state.quizIdx += 1;
            state.quizAnswered = null;
            state.mood = 'happy';
            state.speechType = 'normal';
            state.speech = `Câu hỏi ${state.quizIdx + 1} / ${state.quizSet.length} — Chọn nhanh đáp án đúng nhé!`;
            render();
          } else {
            dropInterval(timerId);
            state.modalOpen = true;
            state.modalReason = 'complete';
            state.highScore = saveHighScore(HS_WASTE_KEY, state.score);
            SoundFX.playWin();
            if (window.PEELVERSE_CONFETTI) window.PEELVERSE_CONFETTI();
            if (callbacks.onComplete) callbacks.onComplete(state.score);
            render();
          }
        });
      }

      // Result modal buttons
      const modalReplayBtn = container.querySelector('#pvgModalReplayBtn');
      if (modalReplayBtn) {
        modalReplayBtn.addEventListener('click', () => {
          SoundFX.playTap();
          mountWasteGame(container, callbacks);
        });
      }
      const modalBrewBtn = container.querySelector('#pvgModalBrewBtn');
      if (modalBrewBtn && callbacks.onSwitchToRoleplay) {
        modalBrewBtn.addEventListener('click', () => {
          SoundFX.playTap();
          callbacks.onSwitchToRoleplay();
        });
      }
    }

    startCountdown();
    render();
  }

  window.PEELVERSE_GAMES = {
    stages: [],
    SoundFX,
    cleanup: cleanupAll,
    mountRoleplayGame: mountBrewGame,
    mountWasteSortingGame: mountWasteGame
  };
})();
