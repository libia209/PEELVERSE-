(() => {
  // ===== SHARED LIGHTWEIGHT WEB AUDIO SFX ENGINE =====
  class GameAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, dur = 0.12, type = 'sine', vol = 0.08, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playPop() {
      this.tone(420, 0.08, 'sine', 0.09);
      this.tone(640, 0.09, 'sine', 0.07, 0.04);
    }

    playGood() {
      this.tone(523.25, 0.1, 'triangle', 0.09);
      this.tone(659.25, 0.12, 'triangle', 0.09, 0.07);
      this.tone(783.99, 0.18, 'triangle', 0.09, 0.14);
    }

    playWrong() {
      this.tone(240, 0.13, 'sawtooth', 0.05);
      this.tone(185, 0.18, 'sawtooth', 0.05, 0.1);
    }

    playPour() {
      this.tone(360, 0.09, 'sine', 0.06);
      this.tone(460, 0.11, 'sine', 0.06, 0.06);
    }

    playSpray() {
      const ctx = this.ensure();
      if (!ctx) return;
      const len = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1800;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    }

    playFanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, 0.24, 'triangle', 0.1, i * 0.09);
      });
    }
  }

  const sfx = new GameAudio();
  const activeTimers = new Set();

  function addInterval(fn, ms) {
    const id = setInterval(fn, ms);
    activeTimers.add({ type: 'interval', id });
    return id;
  }

  function addTimeout(fn, ms) {
    const id = setTimeout(() => {
      fn();
    }, ms);
    activeTimers.add({ type: 'timeout', id });
    return id;
  }

  function clearAllTimers() {
    activeTimers.forEach((t) => {
      if (t.type === 'interval') clearInterval(t.id);
      else clearTimeout(t.id);
    });
    activeTimers.clear();
  }

  // Cute BabyBus-style PEELVERSE Orange Mascot SVG
  function mascotSvg(mood = 'happy', prop = 'leaf') {
    const mouth =
      mood === 'cheering'
        ? '<path d="M40 62 Q50 75 60 62 Z" fill="#C2410C" stroke="#7C2D12" stroke-width="2"/>'
        : mood === 'oops'
        ? '<circle cx="50" cy="65" r="5" fill="#C2410C"/>'
        : '<path d="M41 62 Q50 71 59 62" fill="none" stroke="#7C2D12" stroke-width="3" stroke-linecap="round"/>';
    const eyes =
      mood === 'cheering'
        ? '<path d="M35 50 Q40 44 45 50" fill="none" stroke="#431407" stroke-width="3" stroke-linecap="round"/><path d="M55 50 Q60 44 65 50" fill="none" stroke="#431407" stroke-width="3" stroke-linecap="round"/>'
        : '<circle cx="40" cy="50" r="4.5" fill="#431407"/><circle cx="38.6" cy="48.5" r="1.5" fill="#FFF"/><circle cx="60" cy="50" r="4.5" fill="#431407"/><circle cx="58.6" cy="48.5" r="1.5" fill="#FFF"/>';
    const propArt =
      prop === 'cape'
        ? '<path d="M22 72 Q12 90 26 96 L74 96 Q88 90 78 72 Z" fill="#2E8B57" opacity="0.92"/>'
        : prop === 'chef'
        ? '<path d="M32 28 C28 14 44 10 50 16 C56 10 72 14 68 28 Z" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2"/><rect x="33" y="25" width="34" height="7" rx="3" fill="#FFF7ED" stroke="#D1D5DB" stroke-width="1.5"/>'
        : '';

    return `
      <svg viewBox="0 0 100 104" class="pv-mascot-svg" aria-hidden="true">
        ${prop === 'cape' ? propArt : ''}
        <circle cx="50" cy="56" r="32" fill="#FB923C" stroke="#C2410C" stroke-width="3"/>
        <ellipse cx="38" cy="42" rx="9" ry="5" fill="#FDBA74" opacity="0.55" transform="rotate(-25 38 42)"/>
        <path d="M50 24 C50 14 64 10 70 18 C64 25 56 26 50 24 Z" fill="#4ADE80" stroke="#15803D" stroke-width="2.5"/>
        <path d="M50 24 C48 16 39 14 35 19 C40 24 46 25 50 24 Z" fill="#22C55E" stroke="#15803D" stroke-width="2"/>
        ${prop === 'chef' ? propArt : ''}
        ${eyes}
        <ellipse cx="31" cy="58" rx="5" ry="3" fill="#F43F5E" opacity="0.35"/>
        <ellipse cx="69" cy="58" rx="5" ry="3" fill="#F43F5E" opacity="0.35"/>
        ${mouth}
      </svg>
    `;
  }

  // =========================================================================
  // GAME 1: TRÒ CHƠI CHÍNH — NHẬP VAI BABYBUS 5 BƯỚC (PDF TRANG 12)
  // 1. Thu gom vỏ cam (phân loại dùng được / không dùng được)
  // 2. Sơ chế nguyên liệu (Bóc xơ cam -> Ngâm nước muối 10p skip nhanh -> Xay vừa không nhuyễn)
  // 3. Nấu (Nước lọc : Giấm tỉ lệ 1:1 & đun sôi)
  // 4. Lọc dung dịch (rây nhuyễn lọc sạch)
  // 5. Đóng chai & Sử dụng (đóng chai HOPE MVP & xịt lau sạch bàn ăn)
  // =========================================================================
  function mountRoleplayGame(container, callbacks = {}) {
    clearAllTimers();

    const STEPS_META = [
      { id: 1, label: '1. Thu gom vỏ cam' },
      { id: 2, label: '2. Sơ chế nguyên liệu' },
      { id: 3, label: '3. Nấu tỉ lệ 1:1' },
      { id: 4, label: '4. Lọc dung dịch' },
      { id: 5, label: '5. Đóng chai & Dùng' }
    ];

    const state = {
      step: 1, // 1..5, 6 = victory
      mood: 'happy',
      speech: 'Chào mừng bé đến Xưởng PEELVERSE! Hãy cùng mình chọn những vỏ cam sạch không mốc, không dính thức ăn thừa nhé!',
      // Step 1
      peels: [
        { id: 'p1', label: 'Vỏ cam tươi sạch', desc: 'Thơm tinh dầu, khô ráo', good: true, badge: 'Tươi sạch', tint: '#FB923C' },
        { id: 'p2', label: 'Vỏ cam dính cơm thừa', desc: 'Còn bám thức ăn thừa', good: false, badge: 'Dính thức ăn', tint: '#B45309', defect: 'food' },
        { id: 'p3', label: 'Vỏ cam vàng mọng', desc: 'Không dập, giàu tinh dầu', good: true, badge: 'Tươi sạch', tint: '#F97316' },
        { id: 'p4', label: 'Vỏ cam bị mốc xanh', desc: 'Xuất hiện đốm nấm mốc', good: false, badge: 'Bị mốc', tint: '#65A30D', defect: 'mold' },
        { id: 'p5', label: 'Vỏ cam sạch vừa bóc', desc: 'Màu cam sáng, thơm mát', good: true, badge: 'Tươi sạch', tint: '#EA580C' },
        { id: 'p6', label: 'Vỏ cam úng nước', desc: 'Mềm nhũn, thâm đen', good: false, badge: 'Úng nước', tint: '#78716C', defect: 'soggy' },
        { id: 'p7', label: 'Vỏ quýt tươi nguyên', desc: 'Sạch sẽ, không tạp chất', good: true, badge: 'Tươi sạch', tint: '#F59E0B' },
        { id: 'p8', label: 'Vỏ dính nước sốt', desc: 'Bám dầu mỡ & thức ăn', good: false, badge: 'Dính bẩn', tint: '#9A3412', defect: 'food' }
      ],
      peelIdx: 0,
      goodCollected: 0,
      badRejected: 0,
      // Step 2: subStep = 'pith' | 'soak' | 'blend'
      subStep: 'pith',
      pithStrips: [false, false, false, false, false, false],
      saltAdded: false,
      soakRunning: false,
      soakSeconds: 600, // 10 minutes
      soakDone: false,
      blendLevel: 0, // 0..100; sweet spot 45..74
      blending: false,
      blendDone: false,
      // Step 3: Cook 1:1 water:vinegar
      waterMl: 0,
      vinegarMl: 0,
      peelAddedToPot: false,
      stoveOn: false,
      tempC: 28,
      boilProgress: 0,
      cookDone: false,
      // Step 4: Filter
      filterPresses: 0,
      // Step 5: Bottle & Use
      bottled: false,
      labeled: false,
      stainsCleaned: [false, false, false, false, false]
    };

    let blendTimer = null;
    let soakTimer = null;
    let cookTimer = null;

    function stopStepTimers() {
      if (blendTimer) { clearInterval(blendTimer); blendTimer = null; }
      if (soakTimer) { clearInterval(soakTimer); soakTimer = null; }
      if (cookTimer) { clearInterval(cookTimer); cookTimer = null; }
    }

    function setSpeech(text, mood = 'happy') {
      state.speech = text;
      state.mood = mood;
    }

    function goToStep(nextStep) {
      stopStepTimers();
      state.step = nextStep;
      if (nextStep === 2) {
        state.subStep = 'pith';
        setSpeech('Tuyệt vời! Bước 2a: Nhấn vào các sợi xơ trắng trên vỏ cam để bóc sạch nhé!');
      } else if (nextStep === 3) {
        setSpeech('Bước 3: Đổ Nước lọc và Giấm trắng theo đúng tỉ lệ 1:1 (300ml : 300ml), thêm vỏ cam rồi bật bếp đun sôi!');
      } else if (nextStep === 4) {
        setSpeech('Bước 4: Rót dung dịch vừa nấu qua rây nhuyễn để lọc sạch phần bã vỏ cam nhé!');
      } else if (nextStep === 5) {
        setSpeech('Bước 5: Rót dung dịch vào chai HOPE MVP, dán nhãn và thử xịt lau sạch bàn ăn nào!');
      } else if (nextStep === 6) {
        setSpeech('Hoan hô! Bé đã hoàn thành chai dung dịch lau bàn sinh học PEELVERSE HOPE MVP!', 'cheering');
        sfx.playFanfare();
        if (callbacks.onComplete) callbacks.onComplete();
      }
      render();
    }

    function formatMMSS(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function renderStageBody() {
      // ===== STEP 1: THU GOM VỎ CAM =====
      if (state.step === 1) {
        const cur = state.peels[state.peelIdx];
        if (!cur) {
          return `
            <div class="rp-complete-step">
              <div class="rp-big-emoji">🧺✨</div>
              <h3>Đã phân loại xong toàn bộ vỏ cam!</h3>
              <p>Thu gom được <strong>${state.goodCollected} vỏ cam sạch</strong> đạt chuẩn và loại bỏ <strong>${state.badRejected} vỏ hỏng</strong>.</p>
              <button type="button" class="rp-action-btn primary" id="rpNextStepBtn">Sang Bước 2: Sơ chế nguyên liệu →</button>
            </div>
          `;
        }
        const defectVisual =
          cur.defect === 'mold'
            ? '<span class="rp-defect-dot mold">🦠 Đốm mốc</span>'
            : cur.defect === 'food'
            ? '<span class="rp-defect-dot food">🍚 Dính thức ăn</span>'
            : cur.defect === 'soggy'
            ? '<span class="rp-defect-dot soggy">💧 Bị úng nước</span>'
            : '<span class="rp-defect-dot clean">✨ Sạch thơm</span>';

        return `
          <div class="rp-step1-wrap">
            <div class="rp-progress-line">
              <span>Vỏ đang kiểm tra: <strong>${state.peelIdx + 1}/${state.peels.length}</strong></span>
              <span>Rổ vỏ sạch: <strong>${state.goodCollected}/4</strong> • Đã loại bỏ: <strong>${state.badRejected}/4</strong></span>
            </div>

            <div class="rp-peel-spotlight">
              <div class="rp-peel-card" style="--peel-tint:${cur.tint};">
                <div class="rp-peel-art">
                  <svg viewBox="0 0 120 90" width="110" height="84" aria-hidden="true">
                    <path d="M18 52 C20 18 98 18 102 52 C92 78 28 78 18 52 Z" fill="${cur.tint}" stroke="#7C2D12" stroke-width="3"/>
                    <path d="M28 50 C34 32 86 32 92 50 C84 64 36 64 28 50 Z" fill="#FEF3C7" opacity="0.85"/>
                    ${
                      cur.defect === 'mold'
                        ? '<circle cx="48" cy="40" r="8" fill="#4D7C0F" opacity="0.85"/><circle cx="72" cy="48" r="6" fill="#3F6212" opacity="0.85"/>'
                        : cur.defect === 'food'
                        ? '<ellipse cx="56" cy="46" rx="11" ry="6" fill="#FFFBEB" stroke="#D97706" stroke-width="2"/><circle cx="72" cy="52" r="4" fill="#B91C1C"/>'
                        : cur.defect === 'soggy'
                        ? '<path d="M40 38 Q56 62 76 42" stroke="#44403C" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.7"/>'
                        : '<circle cx="42" cy="34" r="2.5" fill="#FFF"/><circle cx="78" cy="36" r="2" fill="#FFF"/>'
                    }
                  </svg>
                  ${defectVisual}
                </div>
                <h3>${cur.label}</h3>
                <p>${cur.desc}</p>
              </div>
            </div>

            <div class="rp-sort-baskets">
              <button type="button" class="rp-basket-btn good" data-sort-peel="good">
                <span class="rp-basket-ico">🧺</span>
                <strong>Vỏ dùng được ✓</strong>
                <small>Sạch, không dính thức ăn, không mốc hay úng</small>
              </button>
              <button type="button" class="rp-basket-btn bad" data-sort-peel="bad">
                <span class="rp-basket-ico">🗑️</span>
                <strong>Không dùng được ✕</strong>
                <small>Dính đồ ăn thừa, bị mốc hoặc úng nước</small>
              </button>
            </div>
          </div>
        `;
      }

      // ===== STEP 2: SƠ CHẾ NGUYÊN LIỆU =====
      if (state.step === 2) {
        const subTabs = `
          <div class="rp-substeps-bar">
            <span class="${state.subStep === 'pith' ? 'active' : 'done'}">2a. Bóc xơ cam</span>
            <span class="${state.subStep === 'soak' ? 'active' : state.subStep === 'blend' ? 'done' : ''}">2b. Ngâm nước muối (10p)</span>
            <span class="${state.subStep === 'blend' ? 'active' : ''}">2c. Máy xay (xay vừa)</span>
          </div>
        `;

        if (state.subStep === 'pith') {
          const peeledCount = state.pithStrips.filter(Boolean).length;
          return `
            ${subTabs}
            <div class="rp-board-stage">
              <div class="rp-cutting-board">
                <div class="rp-board-title">Nhấn vào từng dải xơ trắng (<strong>${peeledCount}/6</strong>) để bóc sạch xơ cam</div>
                <div class="rp-pith-grid">
                  ${state.pithStrips
                    .map(
                      (done, idx) => `
                    <button type="button" class="rp-pith-peel ${done ? 'is-peeled' : ''}" data-pith="${idx}" ${done ? 'disabled' : ''}>
                      <span class="rp-pith-outer">🍊 Miếng vỏ #${idx + 1}</span>
                      <span class="rp-pith-white">${done ? '✨ Đã bóc sạch xơ!' : '〰️ Nhấn bóc xơ trắng'}</span>
                    </button>
                  `
                    )
                    .join('')}
                </div>
              </div>
            </div>
          `;
        }

        if (state.subStep === 'soak') {
          return `
            ${subTabs}
            <div class="rp-soak-stage">
              <div class="rp-bowl-scene ${state.soakRunning ? 'is-bubbling' : ''}">
                <div class="rp-bowl-timer">⏱️ ${formatMMSS(state.soakSeconds)}</div>
                <div class="rp-bowl-graphic">
                  <div class="rp-bowl-water">
                    <span class="rp-floating-peel p1">🍊</span>
                    <span class="rp-floating-peel p2">🍊</span>
                    <span class="rp-floating-peel p3">🍊</span>
                    ${state.saltAdded ? '<span class="rp-bubble b1"></span><span class="rp-bubble b2"></span><span class="rp-bubble b3"></span>' : ''}
                  </div>
                  <div class="rp-bowl-rim">Chậu nước muối sạch</div>
                </div>
                <div class="rp-soak-actions">
                  ${
                    !state.saltAdded
                      ? `<button type="button" class="rp-action-btn primary" id="rpAddSaltBtn">🧂 Cho muối &amp; Bắt đầu ngâm 10 phút</button>`
                      : !state.soakDone
                      ? `<button type="button" class="rp-action-btn accent" id="rpSkipSoakBtn">⏩ Skip nhanh (Tua qua 10 phút)</button>`
                      : `<button type="button" class="rp-action-btn primary" id="rpGoBlendBtn">Vớt ráo &amp; Bỏ vào máy xay →</button>`
                  }
                </div>
              </div>
            </div>
          `;
        }

        // 2c: Blender (Xay vừa — không nhuyễn!)
        const zoneLabel =
          state.blendLevel < 45
            ? 'Còn thô — Xay thêm chút nữa!'
            : state.blendLevel <= 74
            ? '✨ Xay vừa chuẩn! Hãy dừng máy ngay!'
            : '⚠️ Quá nhuyễn mất rồi!';
        const zoneCls =
          state.blendLevel < 45 ? 'zone-raw' : state.blendLevel <= 74 ? 'zone-perfect' : 'zone-over';

        return `
          ${subTabs}
          <div class="rp-blender-stage">
            <div class="rp-blender-machine ${state.blending ? 'is-spinning' : ''}">
              <div class="rp-blender-lid"></div>
              <div class="rp-blender-jar">
                <div class="rp-blender-fill" style="height:${Math.min(82, 34 + state.blendLevel * 0.4)}%;">
                  <span class="rp-blend-bits">${state.blendLevel < 45 ? '🍊 🍊 🍊' : state.blendLevel <= 74 ? '🔸 🟠 🔸 🟠' : '🟡🟡🟡🟡'}</span>
                </div>
                <div class="rp-blender-blade">✳️</div>
              </div>
              <div class="rp-blender-base">MÁY XAY PEELVERSE</div>
            </div>

            <div class="rp-blender-controls">
              <div class="rp-gauge-head">
                <strong>Độ mịn nguyên liệu</strong>
                <span class="rp-zone-badge ${zoneCls}">${zoneLabel}</span>
              </div>
              <div class="rp-blend-track">
                <div class="rp-blend-sweetspot" title="Vùng xay vừa lý tưởng (45% - 74%)">Vùng xay vừa</div>
                <div class="rp-blend-needle" style="left:${state.blendLevel}%;"></div>
              </div>
              <div class="rp-blend-ticks">
                <span>0% (Thô)</span>
                <span style="color:#15803D;font-weight:700;">Xay vừa ✓</span>
                <span style="color:#DC2626;">Quá nhuyễn ✕</span>
              </div>

              <div class="rp-blend-btns">
                ${
                  state.blendDone
                    ? `<button type="button" class="rp-action-btn primary" id="rpStep2DoneBtn">Tuyệt vời! Sang Bước 3: Nấu dung dịch →</button>`
                    : state.blendLevel > 74
                    ? `<button type="button" class="rp-action-btn accent" id="rpRetryBlendBtn">🔄 Xay quá nhuyễn — Thử lại mẻ mới</button>`
                    : !state.blending
                    ? `<button type="button" class="rp-action-btn primary" id="rpStartBlendBtn">⚡ Bấm bật máy xay</button>`
                    : `<button type="button" class="rp-action-btn danger" id="rpStopBlendBtn">✋ DỪNG MÁY NGAY!</button>`
                }
              </div>
            </div>
          </div>
        `;
      }

      // ===== STEP 3: NẤU (NƯỚC LỌC : GIẤM 1:1 & ĐUN SÔI) =====
      if (state.step === 3) {
        const ratioOk = state.waterMl === 300 && state.vinegarMl === 300;
        const totalLiquid = state.waterMl + state.vinegarMl;
        const fillPct = Math.min(76, Math.round((totalLiquid / 600) * 72));
        return `
          <div class="rp-cook-stage">
            <div class="rp-cook-bottles">
              <button type="button" class="rp-pour-card water" id="rpPourWaterBtn" ${state.waterMl >= 300 || state.stoveOn ? 'disabled' : ''}>
                <span class="rp-pour-ico">💧</span>
                <strong>Rót Nước lọc</strong>
                <span class="rp-pour-amt">${state.waterMl} / 300 ml</span>
                <small>+100 ml mỗi lần nhấn</small>
              </button>

              <button type="button" class="rp-pour-card vinegar" id="rpPourVinegarBtn" ${state.vinegarMl >= 300 || state.stoveOn ? 'disabled' : ''}>
                <span class="rp-pour-ico">🧪</span>
                <strong>Rót Giấm trắng</strong>
                <span class="rp-pour-amt">${state.vinegarMl} / 300 ml</span>
                <small>+100 ml mỗi lần nhấn</small>
              </button>
            </div>

            <div class="rp-pot-area">
              <div class="rp-ratio-pill ${ratioOk ? 'is-ok' : ''}">
                Tỉ lệ Nước : Giấm = <strong>${state.waterMl}ml : ${state.vinegarMl}ml</strong> ${ratioOk ? '(Chuẩn 1:1 ✓)' : '(Cần 300ml : 300ml)'}
              </div>

              <div class="rp-pot-graphic ${state.stoveOn ? 'is-boiling' : ''}">
                ${state.stoveOn ? '<div class="rp-steam">☁️ ♨️ ☁️</div>' : ''}
                <div class="rp-pot-body">
                  <div class="rp-pot-liquid ${state.peelAddedToPot ? 'has-peel' : ''}" style="height:${fillPct}%;">
                    ${state.peelAddedToPot ? '<span class="rp-pot-peels">🍊 🌿 🍊</span>' : ''}
                  </div>
                </div>
                <div class="rp-stove-plate ${state.stoveOn ? 'is-hot' : ''}">
                  <span>🌡️ ${state.tempC}°C</span>
                  <span>${state.stoveOn ? `Đang đun sôi ${state.boilProgress}%` : 'Bếp đang tắt'}</span>
                </div>
              </div>

              <div class="rp-cook-actions">
                ${
                  !ratioOk
                    ? `<span class="rp-hint-chip">Hãy rót đủ 300ml Nước lọc và 300ml Giấm trắng theo tỉ lệ 1:1</span>`
                    : !state.peelAddedToPot
                    ? `<button type="button" class="rp-action-btn primary" id="rpAddPeelPotBtn">🍊 Cho vỏ cam xay vừa &amp; quế vào nồi</button>`
                    : !state.stoveOn && !state.cookDone
                    ? `<button type="button" class="rp-action-btn accent" id="rpTurnStoveBtn">🔥 Bật bếp đun sôi dung dịch</button>`
                    : !state.cookDone
                    ? `<span class="rp-hint-chip">🔥 Đang đun sôi hỗn hợp... (${state.boilProgress}%)</span>`
                    : `<button type="button" class="rp-action-btn primary" id="rpGoFilterBtn">Tắt bếp &amp; Sang Bước 4: Lọc dung dịch →</button>`
                }
              </div>
            </div>
          </div>
        `;
      }

      // ===== STEP 4: LỌC DUNG DỊCH QUA RÂY NHUYỄN =====
      if (state.step === 4) {
        const pct = Math.min(100, state.filterPresses * 25);
        return `
          <div class="rp-filter-stage">
            <div class="rp-strainer-scene">
              <div class="rp-strainer-mesh">
                <div class="rp-pulp-pile" style="transform:scale(${1 - pct * 0.002});">🟠 Bã vỏ cam &amp; quế giữ lại trên rây</div>
                <div class="rp-mesh-bar">Rây lọc nhuyễn</div>
              </div>
              <div class="rp-drip-line ${pct > 0 && pct < 100 ? 'is-dripping' : ''}">💧 💧</div>
              <div class="rp-jug-graphic">
                <div class="rp-jug-liquid" style="height:${pct * 0.8}%;"></div>
                <span class="rp-jug-label">Dung dịch đã lọc sạch: <strong>${pct}%</strong></span>
              </div>
            </div>

            <div class="rp-filter-actions">
              ${
                pct < 100
                  ? `<button type="button" class="rp-action-btn primary" id="rpPressFilterBtn">🥣 Rót &amp; Lọc qua rây nhuyễn (${state.filterPresses}/4)</button>`
                  : `<button type="button" class="rp-action-btn primary" id="rpGoBottleBtn">Dung dịch trong vàng! Sang Bước 5: Đóng chai →</button>`
              }
            </div>
          </div>
        `;
      }

      // ===== STEP 5: ĐÓNG CHAI & SỬ DỤNG =====
      if (state.step === 5) {
        const cleanedCount = state.stainsCleaned.filter(Boolean).length;
        if (!state.labeled) {
          return `
            <div class="rp-bottle-stage">
              <div class="rp-bottle-preview ${state.bottled ? 'is-filled' : ''}">
                <div class="rp-bottle-cap">${state.labeled ? '🔴 Vòi xịt đỏ' : '⬜ Đang mở nắp'}</div>
                <div class="rp-bottle-body">
                  <div class="rp-bottle-liquid" style="height:${state.bottled ? '80%' : '8%'};"></div>
                  ${state.bottled ? '<span class="rp-bottle-glow">✨ Dung dịch PEELVERSE vàng óng</span>' : '<span class="rp-bottle-empty">Chai 500ml sạch khô</span>'}
                </div>
              </div>

              <div class="rp-bottle-controls">
                <h3>Đóng chai sản phẩm HOPE MVP</h3>
                <p>Rót dung dịch đã lọc sạch vào chai 500ml, gắn nhãn HOPE MVP và vặn vòi xịt để sử dụng ngay!</p>
                ${
                  !state.bottled
                    ? `<button type="button" class="rp-action-btn primary" id="rpFillBottleBtn">🫗 Rót dung dịch vào chai 500ml</button>`
                    : `<button type="button" class="rp-action-btn accent" id="rpLabelBottleBtn">🏷️ Gắn nhãn HOPE MVP &amp; Vặn vòi xịt</button>`
                }
              </div>
            </div>
          `;
        }

        return `
          <div class="rp-clean-test-stage">
            <div class="rp-clean-head">
              <img src="assets/images/hero-bottle.jpg" alt="Chai HOPE MVP vừa hoàn thành" class="rp-mini-bottle" />
              <div>
                <h3>Thử sử dụng HOPE MVP lau sạch bàn ăn!</h3>
                <p>Chạm vào cả <strong>5 vết bẩn &amp; mùi khó chịu</strong> trên mặt bàn ăn để xịt và lau sạch bong nhé (${cleanedCount}/5).</p>
              </div>
            </div>
            <div class="rp-dining-table">
              ${[
                { x: 16, y: 28, label: 'Vết dầu mỡ' },
                { x: 46, y: 24, label: 'Mùi thức ăn' },
                { x: 76, y: 34, label: 'Vết nước sốt' },
                { x: 30, y: 66, label: 'Vết ố nhẹ' },
                { x: 66, y: 68, label: 'Dầu chiên' }
              ]
                .map((st, idx) => {
                  const clean = state.stainsCleaned[idx];
                  return `
                  <button type="button" class="rp-stain-spot ${clean ? 'is-clean' : ''}" style="left:${st.x}%;top:${st.y}%;" data-stain="${idx}" ${clean ? 'disabled' : ''}>
                    ${clean ? '✨ Sạch thơm!' : `🫧 ${st.label}`}
                  </button>
                `;
                })
                .join('')}
            </div>
          </div>
        `;
      }

      // ===== STEP 6: VICTORY =====
      return `
        <div class="rp-victory-stage">
          <div class="rp-victory-bottle-wrap">
            <img src="assets/images/hero-bottle.jpg" alt="Chai PEELVERSE HOPE MVP hoàn chỉnh" class="rp-victory-img" />
          </div>
          <div class="rp-victory-copy">
            <span class="eyebrow-tag">NHÀ PHA CHẾ NHÍ PEELVERSE</span>
            <h2>Hoàn thành xuất sắc 5/5 bước! ⭐⭐⭐⭐⭐</h2>
            <p>
              Bạn đã tự tay phân loại vỏ cam sạch, bóc xơ, ngâm nước muối, xay vừa, nấu đúng tỉ lệ 1:1 nước và giấm, lọc qua rây nhuyễn, đóng chai <strong>HOPE MVP</strong> và lau sạch bóng bàn ăn!
            </p>
            <div class="rp-victory-actions">
              <button type="button" class="rp-action-btn primary" id="rpReplayBtn">🔄 Chơi lại từ đầu</button>
              <button type="button" class="rp-action-btn accent" id="rpGoWasteGameBtn">♻️ Chơi tiếp: Phân loại rác (3 cấp độ) →</button>
            </div>
          </div>
        </div>
      `;
    }

    function render() {
      container.innerHTML = `
        <div class="rp-shell">
          <!-- Top BabyBus-Style Header & 5-Step Progress -->
          <div class="rp-topbar">
            <div class="rp-brand-pill">🍊 Xưởng Pha Chế PEELVERSE</div>
            <div class="rp-steps-strip" role="list" aria-label="5 bước pha chế">
              ${STEPS_META.map((s) => {
                const status = state.step > s.id ? 'done' : state.step === s.id ? 'active' : '';
                return `<div class="rp-step-chip ${status}" role="listitem">${state.step > s.id ? '✓ ' : ''}${s.label}</div>`;
              }).join('')}
            </div>
            <div class="rp-top-tools">
              <button type="button" class="rp-tool-btn" id="rpToggleSfx" title="Bật/tắt âm thanh">${sfx.enabled ? '🔊' : '🔇'}</button>
              <button type="button" class="rp-tool-btn" id="rpRestartTop" title="Chơi lại">↺</button>
            </div>
          </div>

          <!-- Mascot Guidance Bar -->
          <div class="rp-mascot-bar">
            <div class="rp-mascot-avatar">${mascotSvg(state.mood, 'chef')}</div>
            <div class="rp-speech-bubble">${state.speech}</div>
          </div>

          <!-- Active Interactive Stage -->
          <div class="rp-stage-card">
            ${renderStageBody()}
          </div>
        </div>
      `;

      bindEvents();
    }

    function bindEvents() {
      const sfxBtn = container.querySelector('#rpToggleSfx');
      if (sfxBtn) {
        sfxBtn.addEventListener('click', () => {
          sfx.enabled = !sfx.enabled;
          render();
        });
      }

      const restartBtn = container.querySelector('#rpRestartTop');
      if (restartBtn) {
        restartBtn.addEventListener('click', () => mountRoleplayGame(container, callbacks));
      }

      // Step 1 handlers
      container.querySelectorAll('[data-sort-peel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cur = state.peels[state.peelIdx];
          if (!cur) return;
          const choice = btn.dataset.sortPeel;
          const isCorrect = (choice === 'good' && cur.good) || (choice === 'bad' && !cur.good);
          if (isCorrect) {
            sfx.playGood();
            if (cur.good) state.goodCollected += 1;
            else state.badRejected += 1;
            state.peelIdx += 1;
            setSpeech(
              cur.good
                ? `Chính xác! "${cur.label}" sạch thơm, rất phù hợp để chiết xuất tinh dầu!`
                : `Chuẩn luôn! Đã loại bỏ "${cur.label}" để dung dịch luôn sạch và không bị hỏng.`,
              'cheering'
            );
          } else {
            sfx.playWrong();
            setSpeech(
              cur.good
                ? `Khoan đã! "${cur.label}" hoàn toàn sạch và dùng được mà — cho vào Rổ vỏ dùng được nhé!`
                : `Ôi không! "${cur.label}" (${cur.desc}) không dùng được — hãy bỏ vào Thùng loại bỏ nhé!`,
              'oops'
            );
          }
          render();
        });
      });

      const nextStepBtn = container.querySelector('#rpNextStepBtn');
      if (nextStepBtn) nextStepBtn.addEventListener('click', () => { sfx.playPop(); goToStep(2); });

      // Step 2a: Bóc xơ cam
      container.querySelectorAll('[data-pith]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.pith);
          if (state.pithStrips[idx]) return;
          state.pithStrips[idx] = true;
          sfx.playPop();
          const left = state.pithStrips.filter((v) => !v).length;
          if (left === 0) {
            sfx.playGood();
            state.subStep = 'soak';
            setSpeech('Bóc sạch xơ rồi! Bước 2b: Cho muối vào ngâm vỏ cam 10 phút (có thể bấm Skip nhanh nhé!).', 'cheering');
          } else {
            setSpeech(`Giỏi quá! Còn ${left} miếng vỏ nữa cần bóc xơ trắng.`);
          }
          render();
        });
      });

      // Step 2b: Ngâm nước muối
      const addSaltBtn = container.querySelector('#rpAddSaltBtn');
      if (addSaltBtn) {
        addSaltBtn.addEventListener('click', () => {
          sfx.playPour();
          state.saltAdded = true;
          state.soakRunning = true;
          setSpeech('Vỏ cam đang được ngâm nước muối để làm sạch bụi bẩn! Bấm "Skip nhanh" để tua qua 10 phút nhé.');
          render();
          soakTimer = addInterval(() => {
            if (state.soakSeconds > 0) {
              state.soakSeconds = Math.max(0, state.soakSeconds - 15);
              const tEl = container.querySelector('.rp-bowl-timer');
              if (tEl) tEl.textContent = `⏱️ ${formatMMSS(state.soakSeconds)}`;
              if (state.soakSeconds === 0) {
                clearInterval(soakTimer);
                soakTimer = null;
                state.soakRunning = false;
                state.soakDone = true;
                sfx.playGood();
                setSpeech('Đã ngâm đủ 10 phút! Vớt vỏ cam ra để bỏ vào máy xay nhé.', 'cheering');
                render();
              }
            }
          }, 500);
        });
      }

      const skipSoakBtn = container.querySelector('#rpSkipSoakBtn');
      if (skipSoakBtn) {
        skipSoakBtn.addEventListener('click', () => {
          if (soakTimer) { clearInterval(soakTimer); soakTimer = null; }
          state.soakSeconds = 0;
          state.soakRunning = false;
          state.soakDone = true;
          sfx.playGood();
          setSpeech('Tua nhanh hoàn tất 10 phút ngâm nước muối! Giờ bỏ vỏ cam vào máy xay nhé.', 'cheering');
          render();
        });
      }

      const goBlendBtn = container.querySelector('#rpGoBlendBtn');
      if (goBlendBtn) {
        goBlendBtn.addEventListener('click', () => {
          sfx.playPop();
          state.subStep = 'blend';
          setSpeech('Bước 2c: Bật máy xay và bấm DỪNG ngay khi kim vào vùng xanh "Xay vừa" (đừng xay nhuyễn quá nhé!).');
          render();
        });
      }

      // Step 2c: Máy xay (xay vừa không nhuyễn)
      const startBlendBtn = container.querySelector('#rpStartBlendBtn');
      if (startBlendBtn) {
        startBlendBtn.addEventListener('click', () => {
          sfx.playPop();
          state.blending = true;
          setSpeech('Máy đang xay! Canh kim vào vùng xanh "Xay vừa" rồi bấm DỪNG MÁY NGAY nhé!');
          render();
          blendTimer = addInterval(() => {
            state.blendLevel = Math.min(100, state.blendLevel + 3);
            const needle = container.querySelector('.rp-blend-needle');
            const badge = container.querySelector('.rp-zone-badge');
            const fill = container.querySelector('.rp-blender-fill');
            if (needle) needle.style.left = `${state.blendLevel}%`;
            if (fill) fill.style.height = `${Math.min(82, 34 + state.blendLevel * 0.4)}%`;
            if (badge) {
              if (state.blendLevel < 45) {
                badge.className = 'rp-zone-badge zone-raw';
                badge.textContent = 'Còn thô — Xay thêm chút nữa!';
              } else if (state.blendLevel <= 74) {
                badge.className = 'rp-zone-badge zone-perfect';
                badge.textContent = '✨ Xay vừa chuẩn! Hãy dừng máy ngay!';
              } else {
                badge.className = 'rp-zone-badge zone-over';
                badge.textContent = '⚠️ Quá nhuyễn mất rồi!';
              }
            }
            if (state.blendLevel >= 92) {
              clearInterval(blendTimer);
              blendTimer = null;
              state.blending = false;
              sfx.playWrong();
              setSpeech('Ôi, máy xay hơi lâu nên vỏ bị quá nhuyễn mất rồi! Nhấn thử lại mẻ mới nhé.', 'oops');
              render();
            }
          }, 95);
        });
      }

      const stopBlendBtn = container.querySelector('#rpStopBlendBtn');
      if (stopBlendBtn) {
        stopBlendBtn.addEventListener('click', () => {
          if (blendTimer) { clearInterval(blendTimer); blendTimer = null; }
          state.blending = false;
          if (state.blendLevel >= 45 && state.blendLevel <= 74) {
            state.blendDone = true;
            sfx.playGood();
            setSpeech('Quá đỉnh! Vỏ cam xay vừa đúng chuẩn — không bị nhuyễn, giúp chiết xuất tinh dầu tối ưu!', 'cheering');
          } else if (state.blendLevel < 45) {
            sfx.playPop();
            setSpeech('Vỏ cam còn hơi to một chút, bấm bật máy xay thêm một xíu nữa vào vùng xanh nhé!');
          } else {
            sfx.playWrong();
            setSpeech('Hơi quá tay nên vỏ bị nhuyễn mất rồi! Thử lại để canh đúng vùng xanh "Xay vừa" nhé!', 'oops');
          }
          render();
        });
      }

      const retryBlendBtn = container.querySelector('#rpRetryBlendBtn');
      if (retryBlendBtn) {
        retryBlendBtn.addEventListener('click', () => {
          sfx.playPop();
          state.blendLevel = 0;
          state.blending = false;
          state.blendDone = false;
          setSpeech('Sẵn sàng mẻ vỏ cam mới! Canh thật khéo dừng ngay vùng xanh "Xay vừa" nhé!');
          render();
        });
      }

      const step2DoneBtn = container.querySelector('#rpStep2DoneBtn');
      if (step2DoneBtn) step2DoneBtn.addEventListener('click', () => { sfx.playPop(); goToStep(3); });

      // Step 3: Cook 1:1
      const pourWaterBtn = container.querySelector('#rpPourWaterBtn');
      if (pourWaterBtn) {
        pourWaterBtn.addEventListener('click', () => {
          state.waterMl = Math.min(300, state.waterMl + 100);
          sfx.playPour();
          if (state.waterMl === 300 && state.vinegarMl === 300) {
            sfx.playGood();
            setSpeech('Chuẩn tỉ lệ 1:1 (300ml Nước : 300ml Giấm)! Giờ cho vỏ cam đã xay vào nồi nhé.', 'cheering');
          } else {
            setSpeech(`Đã rót ${state.waterMl}ml nước lọc! Nhớ cân đối 300ml nước và 300ml giấm (1:1).`);
          }
          render();
        });
      }

      const pourVinegarBtn = container.querySelector('#rpPourVinegarBtn');
      if (pourVinegarBtn) {
        pourVinegarBtn.addEventListener('click', () => {
          state.vinegarMl = Math.min(300, state.vinegarMl + 100);
          sfx.playPour();
          if (state.waterMl === 300 && state.vinegarMl === 300) {
            sfx.playGood();
            setSpeech('Chuẩn tỉ lệ 1:1 (300ml Nước : 300ml Giấm)! Giờ cho vỏ cam đã xay vào nồi nhé.', 'cheering');
          } else {
            setSpeech(`Đã rót ${state.vinegarMl}ml giấm trắng! Nhớ rót đủ 300ml nước và 300ml giấm nhé.`);
          }
          render();
        });
      }

      const addPeelPotBtn = container.querySelector('#rpAddPeelPotBtn');
      if (addPeelPotBtn) {
        addPeelPotBtn.addEventListener('click', () => {
          sfx.playPop();
          state.peelAddedToPot = true;
          setSpeech('Đã cho vỏ cam và thanh quế vào nồi! Bấm "Bật bếp đun sôi" để chiết xuất tinh chất nhé.');
          render();
        });
      }

      const turnStoveBtn = container.querySelector('#rpTurnStoveBtn');
      if (turnStoveBtn) {
        turnStoveBtn.addEventListener('click', () => {
          sfx.playPop();
          state.stoveOn = true;
          setSpeech('Bếp đã bật! Hỗn hợp đang nóng dần lên, dậy mùi thơm cam quế dễ chịu lắm luôn...');
          render();
          cookTimer = addInterval(() => {
            state.tempC = Math.min(100, state.tempC + 6);
            state.boilProgress = Math.min(100, state.boilProgress + 10);
            if (state.boilProgress >= 100) {
              clearInterval(cookTimer);
              cookTimer = null;
              state.stoveOn = false;
              state.cookDone = true;
              sfx.playGood();
              setSpeech('Sôi đều và tỏa hương thơm rồi! Tắt bếp và đem đi lọc qua rây nhuyễn nhé!', 'cheering');
            }
            render();
          }, 260);
        });
      }

      const goFilterBtn = container.querySelector('#rpGoFilterBtn');
      if (goFilterBtn) goFilterBtn.addEventListener('click', () => { sfx.playPop(); goToStep(4); });

      // Step 4: Filter
      const pressFilterBtn = container.querySelector('#rpPressFilterBtn');
      if (pressFilterBtn) {
        pressFilterBtn.addEventListener('click', () => {
          state.filterPresses = Math.min(4, state.filterPresses + 1);
          sfx.playPour();
          if (state.filterPresses >= 4) {
            sfx.playGood();
            setSpeech('Dung dịch đã được lọc sạch hoàn toàn qua rây nhuyễn, màu vàng óng tuyệt đẹp!', 'cheering');
          } else {
            setSpeech(`Đang lọc dung dịch (${state.filterPresses * 25}%)... Nhấn tiếp để lọc sạch toàn bộ bã nhé!`);
          }
          render();
        });
      }

      const goBottleBtn = container.querySelector('#rpGoBottleBtn');
      if (goBottleBtn) goBottleBtn.addEventListener('click', () => { sfx.playPop(); goToStep(5); });

      // Step 5: Bottle & Clean Test
      const fillBottleBtn = container.querySelector('#rpFillBottleBtn');
      if (fillBottleBtn) {
        fillBottleBtn.addEventListener('click', () => {
          sfx.playPour();
          state.bottled = true;
          setSpeech('Tuyệt vời! Giờ dán nhãn HOPE MVP và vặn vòi xịt đỏ là hoàn thành sản phẩm rồi!');
          render();
        });
      }

      const labelBottleBtn = container.querySelector('#rpLabelBottleBtn');
      if (labelBottleBtn) {
        labelBottleBtn.addEventListener('click', () => {
          sfx.playGood();
          state.labeled = true;
          setSpeech('Chai HOPE MVP đã hoàn thiện! Chạm vào từng vết bẩn trên mặt bàn ăn để thử sức mạnh làm sạch ngay nào!', 'cheering');
          render();
        });
      }

      container.querySelectorAll('[data-stain]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.stain);
          if (state.stainsCleaned[idx]) return;
          state.stainsCleaned[idx] = true;
          sfx.playSpray();
          const left = state.stainsCleaned.filter((v) => !v).length;
          if (left === 0) {
            setSpeech('Mặt bàn ăn sáng bóng và thơm hương vỏ cam dễ chịu!', 'cheering');
            render();
            addTimeout(() => goToStep(6), 600);
          } else {
            setSpeech(`Xịt sạch bóng 1 vết bẩn! Còn ${left} vết nữa trên bàn ăn nhé!`);
            render();
          }
        });
      });

      const replayBtn = container.querySelector('#rpReplayBtn');
      if (replayBtn) replayBtn.addEventListener('click', () => mountRoleplayGame(container, callbacks));

      const goWasteBtn = container.querySelector('#rpGoWasteGameBtn');
      if (goWasteBtn && callbacks.onSwitchToWaste) {
        goWasteBtn.addEventListener('click', () => callbacks.onSwitchToWaste());
      }
    }

    render();
  }

  // =========================================================================
  // GAME 2: PHÂN LOẠI RÁC & TRẮC NGHIỆM KHOA HỌC (3 CẤP ĐỘ — PDF TRANG 13–15)
  // Cấp 1: Phân loại rác đơn giản (01:00)
  // Cấp 2: Khó hơn cấp 1 (01:30)
  // Cấp 3: Trắc nghiệm kiến thức khoa học (Random 3 câu từ ngân hàng 10 câu PDF)
  // =========================================================================
  function mountWasteSortingGame(container, callbacks = {}) {
    clearAllTimers();
    const wg = (window.PEELVERSE_DATA && window.PEELVERSE_DATA.wasteGame) || {
      bins: [],
      level1Items: [],
      level2Items: [],
      quizQuestions: []
    };

    function shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    const state = {
      level: 1, // 1, 2, 3, 4 = finished
      score: 0,
      timeLeft: 60,
      items: [],
      selectedItemId: null,
      feedbackMsg: 'Cùng bảo vệ môi trường nào! Kéo hoặc chạm vào từng loại rác rồi chọn đúng thùng nhé!',
      feedbackType: 'info', // 'info' | 'good' | 'bad'
      levelCleared: false,
      timedOut: false,
      // Level 3 quiz state
      quizSet: [],
      quizIdx: 0,
      quizAnswered: null, // chosen option index
      quizCorrectCount: 0
    };

    let countdownId = null;

    function stopClock() {
      if (countdownId) {
        clearInterval(countdownId);
        countdownId = null;
      }
    }

    function startLevel(lvl) {
      stopClock();
      state.level = lvl;
      state.levelCleared = false;
      state.timedOut = false;
      state.selectedItemId = null;
      state.feedbackType = 'info';

      if (lvl === 1) {
        state.timeLeft = 60;
        state.items = shuffle(wg.level1Items);
        state.feedbackMsg = 'Cấp độ 1: Hãy kéo (hoặc chạm chọn) 6 món rác vào đúng 3 thùng nhé!';
        startClock();
      } else if (lvl === 2) {
        state.timeLeft = 90;
        state.items = shuffle(wg.level2Items);
        state.feedbackMsg = 'Cấp độ 2 khó hơn rồi! Hãy quan sát kỹ gợi ý và phân loại chính xác 10 món rác nhé!';
        startClock();
      } else if (lvl === 3) {
        state.quizSet = shuffle(wg.quizQuestions).slice(0, 3);
        state.quizIdx = 0;
        state.quizAnswered = null;
        state.quizCorrectCount = 0;
        state.feedbackMsg = 'Cấp độ 3: Trả lời 3 câu hỏi trắc nghiệm khoa học ngẫu nhiên để hoàn thành trò chơi!';
      }
      render();
    }

    function startClock() {
      stopClock();
      countdownId = addInterval(() => {
        if (state.levelCleared || state.timedOut) {
          stopClock();
          return;
        }
        state.timeLeft -= 1;
        const timerEl = container.querySelector('#wsTimerVal');
        if (timerEl) timerEl.textContent = formatTime(state.timeLeft);
        if (state.timeLeft <= 0) {
          stopClock();
          state.timedOut = true;
          sfx.playWrong();
          state.feedbackType = 'bad';
          state.feedbackMsg = 'Hết giờ mất rồi! Bé hãy bấm thử lại cấp độ này nhé!';
          render();
        }
      }, 1000);
    }

    function formatTime(sec) {
      const s = Math.max(0, sec);
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    function handleDropIntoBin(itemId, binId) {
      if (state.levelCleared || state.timedOut) return;
      const idx = state.items.findIndex((it) => it.id === itemId);
      if (idx === -1) return;
      const item = state.items[idx];

      if (item.bin === binId) {
        sfx.playGood();
        state.items.splice(idx, 1);
        state.selectedItemId = null;
        state.score += state.level === 1 ? 20 : 25;
        state.feedbackType = 'good';
        state.feedbackMsg = `Chính xác! ${item.note}`;

        if (state.items.length === 0) {
          stopClock();
          state.levelCleared = true;
          state.score += Math.min(50, state.timeLeft);
          sfx.playFanfare();
          state.feedbackMsg = `Xuất sắc! Hoàn thành Cấp độ ${state.level} (+${Math.min(50, state.timeLeft)} điểm thưởng thời gian)!`;
        }
      } else {
        sfx.playWrong();
        state.score = Math.max(0, state.score - 5);
        state.feedbackType = 'bad';
        const correctBin = wg.bins.find((b) => b.id === item.bin);
        state.feedbackMsg = `Chưa đúng rồi! "${item.name}" thuộc nhóm "${correctBin ? correctBin.name : ''}" — thử lại nhé!`;
      }
      render();
    }

    function renderSortingPlayfield() {
      const mood = state.feedbackType === 'bad' ? 'oops' : state.levelCleared ? 'cheering' : 'happy';

      return `
        <div class="ws-park-scene">
          <!-- Left Sidebar: Level Progress + Mascot -->
          <div class="ws-left-col">
            <div class="ws-level-card">
              <div class="ws-lvl-row ${state.level > 1 ? 'done' : state.level === 1 ? 'active' : ''}">
                <span>Cấp độ 1</span> <strong>${state.level > 1 ? '✓' : state.level === 1 ? '●' : '🔒'}</strong>
              </div>
              <div class="ws-lvl-row ${state.level > 2 ? 'done' : state.level === 2 ? 'active' : ''}">
                <span>Cấp độ 2</span> <strong>${state.level > 2 ? '✓' : state.level === 2 ? '●' : '🔒'}</strong>
              </div>
              <div class="ws-lvl-row ${state.level > 3 ? 'done' : state.level === 3 ? 'active' : ''}">
                <span>Cấp độ 3</span> <strong>${state.level > 3 ? '✓' : state.level === 3 ? '●' : '🔒'}</strong>
              </div>
            </div>

            <div class="ws-mascot-wrap">
              <div class="ws-mascot-bubble ${state.feedbackType}">${state.feedbackMsg}</div>
              ${mascotSvg(mood, 'cape')}
            </div>
          </div>

          <!-- Center Stage: Items + 3 Bins -->
          <div class="ws-center-col">
            ${
              state.timedOut
                ? `
              <div class="ws-level-overlay">
                <h3>⏱️ Hết giờ ở Cấp độ ${state.level}!</h3>
                <p>Đừng lo, thử lại lần nữa chắc chắn bạn sẽ phân loại siêu nhanh!</p>
                <button type="button" class="rp-action-btn primary" id="wsRetryLevelBtn">🔄 Thử lại Cấp độ ${state.level}</button>
              </div>
            `
                : state.levelCleared
                ? `
              <div class="ws-level-overlay">
                <h3>🎉 Hoàn thành Cấp độ ${state.level}!</h3>
                <p>Tổng điểm hiện tại: <strong>${state.score} ⭐</strong>. Sẵn sàng cho thử thách tiếp theo chưa?</p>
                <button type="button" class="rp-action-btn primary" id="wsNextLevelBtn">
                  ${state.level === 1 ? 'Sang Cấp độ 2 (Khó hơn) →' : 'Sang Cấp độ 3: Trắc nghiệm khoa học →'}
                </button>
              </div>
            `
                : `
              <div class="ws-items-tray" aria-label="Danh sách rác cần phân loại">
                ${state.items
                  .map((it) => {
                    const isSel = state.selectedItemId === it.id;
                    return `
                    <button
                      type="button"
                      class="ws-trash-chip ${isSel ? 'is-selected' : ''}"
                      draggable="true"
                      data-trash-id="${it.id}"
                      aria-pressed="${isSel}"
                    >
                      <span class="ws-trash-ico">${it.icon}</span>
                      <span class="ws-trash-name">${it.name}</span>
                    </button>
                  `;
                  })
                  .join('')}
              </div>

              <div class="ws-bins-grid">
                ${wg.bins
                  .map(
                    (b) => `
                  <button
                    type="button"
                    class="ws-bin-btn"
                    style="--bin-color:${b.color};--bin-soft:${b.bgSoft};"
                    data-bin-id="${b.id}"
                    aria-label="Thùng ${b.name}"
                  >
                    <div class="ws-bin-lid"></div>
                    <div class="ws-bin-body">
                      <span class="ws-bin-ico">${b.icon}</span>
                      <strong class="ws-bin-name">${b.name}</strong>
                    </div>
                  </button>
                `
                  )
                  .join('')}
              </div>
            `
            }
          </div>

          <!-- Right Legend: Gợi ý -->
          <aside class="ws-hint-card">
            <div class="ws-hint-title">💡 Gợi ý</div>
            ${wg.bins
              .map(
                (b) => `
              <div class="ws-hint-row">
                <span class="ws-hint-dot" style="background:${b.color};">${b.icon}</span>
                <div>
                  <strong>${b.name}</strong>
                  <small>${b.shortHint}</small>
                </div>
              </div>
            `
              )
              .join('')}
            <p class="ws-hint-tip">Mẹo: Kéo thả hoặc chạm vào món rác rồi chạm thùng để phân loại nhanh!</p>
          </aside>
        </div>
      `;
    }

    function renderQuizPlayfield() {
      const q = state.quizSet[state.quizIdx];
      if (!q) return '';
      const hasAnswered = state.quizAnswered !== null;
      const isRight = hasAnswered && state.quizAnswered === q.correctIndex;

      return `
        <div class="ws-quiz-wrap">
          <div class="ws-quiz-top">
            <div class="ws-quiz-mascot">${mascotSvg(hasAnswered ? (isRight ? 'cheering' : 'oops') : 'happy', 'cape')}</div>
            <div>
              <span class="eyebrow-tag">CẤP ĐỘ 3 • TRẮC NGHIỆM KHOA HỌC (NGẪU NHIÊN 3/10 CÂU)</span>
              <h3 style="margin-top:6px;">Câu hỏi ${state.quizIdx + 1} / ${state.quizSet.length}</h3>
            </div>
          </div>

          <div class="ws-quiz-card">
            <h2 class="ws-quiz-question">${q.question}</h2>
            <div class="ws-quiz-options">
              ${q.options
                .map((opt, idx) => {
                  let cls = '';
                  if (hasAnswered) {
                    if (idx === q.correctIndex) cls = 'is-correct';
                    else if (idx === state.quizAnswered) cls = 'is-wrong';
                  }
                  return `
                  <button type="button" class="ws-quiz-opt ${cls}" data-quiz-opt="${idx}" ${hasAnswered ? 'disabled' : ''}>
                    ${opt}
                  </button>
                `;
                })
                .join('')}
            </div>

            ${
              hasAnswered
                ? `
              <div class="ws-quiz-explain ${isRight ? 'good' : 'bad'}">
                <strong>${isRight ? '✓ Chính xác! (+35 điểm)' : '✕ Chưa chính xác — Cùng ghi nhớ nhé!'}</strong>
                <p>${q.explanation}</p>
                <button type="button" class="rp-action-btn primary" id="wsQuizNextBtn">
                  ${state.quizIdx + 1 < state.quizSet.length ? 'Câu tiếp theo →' : 'Hoàn thành trò chơi 🎉'}
                </button>
              </div>
            `
                : ''
            }
          </div>
        </div>
      `;
    }

    function renderVictory() {
      return `
        <div class="ws-victory-wrap">
          <div class="ws-victory-mascot">${mascotSvg('cheering', 'cape')}</div>
          <span class="eyebrow-tag">CHIẾN BINH PHÂN LOẠI RÁC PEELVERSE</span>
          <h2>Chúc mừng bạn đã hoàn thành cả 3 cấp độ! 🏆</h2>
          <p>
            Tổng điểm: <strong>${state.score} ⭐</strong> • Trắc nghiệm khoa học: <strong>${state.quizCorrectCount}/3 câu đúng</strong>.
            Mỗi hành động phân loại rác đúng cách đều giúp môi trường học đường sạch đẹp hơn!
          </p>
          <div class="rp-victory-actions" style="justify-content:center;">
            <button type="button" class="rp-action-btn primary" id="wsReplayAllBtn">🔄 Chơi lại từ Cấp độ 1</button>
            <button type="button" class="rp-action-btn accent" id="wsNewQuizBtn">🎲 Làm lại 3 câu trắc nghiệm mới</button>
            <button type="button" class="btn btn-secondary" id="wsSwitchRoleplayBtn">🧪 Về Trò chơi nhập vai 5 bước</button>
          </div>
        </div>
      `;
    }

    function render() {
      const bannerText =
        state.level <= 2
          ? 'Hãy kéo rác vào đúng thùng nhé!'
          : state.level === 3
          ? 'Trắc nghiệm kiến thức khoa học (3 câu ngẫu nhiên)'
          : 'Hoàn thành xuất sắc 3/3 cấp độ!';

      container.innerHTML = `
        <div class="ws-shell">
          <div class="ws-hud">
            <div class="ws-brand-badge">
              <strong>PEELVERSE</strong>
              <span>Phân loại rác thải</span>
            </div>
            <div class="ws-banner-pill">${bannerText}</div>
            <div class="ws-stats-group">
              ${
                state.level <= 2
                  ? `<div class="ws-hud-pill timer">⏱️ <strong id="wsTimerVal">${formatTime(state.timeLeft)}</strong></div>`
                  : `<div class="ws-hud-pill timer">📘 <strong>Cấp ${Math.min(3, state.level)}/3</strong></div>`
              }
              <div class="ws-hud-pill score">⭐ <strong>${state.score}</strong></div>
              <button type="button" class="rp-tool-btn" id="wsToggleSfx" title="Bật/tắt âm thanh">${sfx.enabled ? '🔊' : '🔇'}</button>
            </div>
          </div>

          <!-- Direct Level Switcher for Easy Access -->
          <div class="ws-quick-levels">
            <button type="button" class="ws-ql-btn ${state.level === 1 ? 'active' : ''}" data-jump-lvl="1">Cấp độ 1: Cơ bản</button>
            <button type="button" class="ws-ql-btn ${state.level === 2 ? 'active' : ''}" data-jump-lvl="2">Cấp độ 2: Nâng cao</button>
            <button type="button" class="ws-ql-btn ${state.level === 3 ? 'active' : ''}" data-jump-lvl="3">Cấp độ 3: Trắc nghiệm</button>
          </div>

          <div class="ws-body">
            ${state.level <= 2 ? renderSortingPlayfield() : state.level === 3 ? renderQuizPlayfield() : renderVictory()}
          </div>
        </div>
      `;

      bindEvents();
    }

    function bindEvents() {
      const sfxBtn = container.querySelector('#wsToggleSfx');
      if (sfxBtn) {
        sfxBtn.addEventListener('click', () => {
          sfx.enabled = !sfx.enabled;
          render();
        });
      }

      container.querySelectorAll('[data-jump-lvl]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.playPop();
          startLevel(Number(btn.dataset.jumpLvl));
        });
      });

      // Trash chips: dragstart & click-select
      container.querySelectorAll('[data-trash-id]').forEach((chip) => {
        const id = chip.dataset.trashId;
        chip.addEventListener('click', () => {
          sfx.playPop();
          state.selectedItemId = state.selectedItemId === id ? null : id;
          render();
        });
        chip.addEventListener('dragstart', (e) => {
          state.selectedItemId = id;
          if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', id);
            e.dataTransfer.effectAllowed = 'move';
          }
          chip.classList.add('is-dragging');
        });
        chip.addEventListener('dragend', () => {
          chip.classList.remove('is-dragging');
        });
      });

      // Bins: dragover, drop, click
      container.querySelectorAll('[data-bin-id]').forEach((binEl) => {
        const binId = binEl.dataset.binId;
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
          const id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || state.selectedItemId;
          if (id) handleDropIntoBin(id, binId);
        });
        binEl.addEventListener('click', () => {
          if (state.selectedItemId) {
            handleDropIntoBin(state.selectedItemId, binId);
          } else {
            state.feedbackType = 'info';
            state.feedbackMsg = 'Hãy chạm chọn một món rác phía trên trước, rồi chạm vào thùng để bỏ vào nhé!';
            render();
          }
        });
      });

      const retryLvlBtn = container.querySelector('#wsRetryLevelBtn');
      if (retryLvlBtn) retryLvlBtn.addEventListener('click', () => startLevel(state.level));

      const nextLvlBtn = container.querySelector('#wsNextLevelBtn');
      if (nextLvlBtn) nextLvlBtn.addEventListener('click', () => startLevel(state.level + 1));

      // Level 3 quiz options
      container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (state.quizAnswered !== null) return;
          const chosen = Number(btn.dataset.quizOpt);
          const q = state.quizSet[state.quizIdx];
          state.quizAnswered = chosen;
          if (chosen === q.correctIndex) {
            sfx.playGood();
            state.score += 35;
            state.quizCorrectCount += 1;
          } else {
            sfx.playWrong();
          }
          render();
        });
      });

      const quizNextBtn = container.querySelector('#wsQuizNextBtn');
      if (quizNextBtn) {
        quizNextBtn.addEventListener('click', () => {
          sfx.playPop();
          if (state.quizIdx + 1 < state.quizSet.length) {
            state.quizIdx += 1;
            state.quizAnswered = null;
            render();
          } else {
            state.level = 4;
            sfx.playFanfare();
            if (callbacks.onComplete) callbacks.onComplete(state.score);
            render();
          }
        });
      }

      const replayAllBtn = container.querySelector('#wsReplayAllBtn');
      if (replayAllBtn) {
        replayAllBtn.addEventListener('click', () => {
          state.score = 0;
          startLevel(1);
        });
      }

      const newQuizBtn = container.querySelector('#wsNewQuizBtn');
      if (newQuizBtn) newQuizBtn.addEventListener('click', () => startLevel(3));

      const switchRoleplayBtn = container.querySelector('#wsSwitchRoleplayBtn');
      if (switchRoleplayBtn && callbacks.onSwitchToRoleplay) {
        switchRoleplayBtn.addEventListener('click', () => callbacks.onSwitchToRoleplay());
      }
    }

    startLevel(1);
  }

  window.PEELVERSE_GAMES = {
    stages: [],
    cleanup() {
      clearAllTimers();
    },
    mountRoleplayGame,
    mountWasteSortingGame
  };
})();
