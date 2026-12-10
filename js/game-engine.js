(() => {
  const ASSETS = window.PEELVERSE_GAME_ASSETS || {};
  const HS_BREW_KEY = 'peelverse_v2_hs_brew';
  const HS_SORT_KEY = 'peelverse_v2_hs_sort';

  // ===== WEB AUDIO API SOUNDFX =====
  const SoundFX = (() => {
    let ctx = null;
    let enabled = true;
    function ensure() {
      if (!enabled) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    function tone(freq, dur = 0.12, type = 'sine', vol = 0.08, delay = 0) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
    return {
      isEnabled: () => enabled,
      toggle() {
        enabled = !enabled;
        if (enabled) this.playTap();
        return enabled;
      },
      playTap: () => tone(480, 0.055, 'sine', 0.06),
      playCorrect: () => {
        tone(587.33, 0.1, 'triangle', 0.085);
        tone(880, 0.16, 'triangle', 0.085, 0.07);
      },
      playWrong: () => {
        tone(210, 0.14, 'sawtooth', 0.05);
        tone(160, 0.18, 'sawtooth', 0.045, 0.09);
      },
      playSlice: () => {
        const c = ensure();
        if (!c) return;
        const len = Math.floor(c.sampleRate * 0.07);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = c.createBufferSource();
        src.buffer = buf;
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2200;
        const g = c.createGain();
        g.gain.setValueAtTime(0.09, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.065);
        src.connect(hp);
        hp.connect(g);
        g.connect(c.destination);
        src.start();
      },
      playBubble: () => tone(340 + Math.random() * 240, 0.08, 'sine', 0.045),
      playDrop: () => tone(740 + Math.random() * 140, 0.06, 'sine', 0.04),
      playWin: () => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.26, 'triangle', 0.09, i * 0.09));
      }
    };
  })();

  function getHS(key) {
    try { return Math.max(0, Number(localStorage.getItem(key) || 0)); } catch { return 0; }
  }
  function saveHS(key, val) {
    const best = Math.max(getHS(key), Number(val || 0));
    try { localStorage.setItem(key, String(best)); } catch { /* ignore */ }
    return best;
  }
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  // ===== LIFECYCLE REGISTRY (ZERO LEAKED TIMERS / RAF LOOPS) =====
  const intervals = new Set();
  const timeouts = new Set();
  const rafs = new Set();
  const cleanups = new Set();

  function addInterval(fn, ms) {
    const id = setInterval(fn, ms);
    intervals.add(id);
    return id;
  }
  function delInterval(id) {
    if (id) { clearInterval(id); intervals.delete(id); }
  }
  function addTimeout(fn, ms) {
    const id = setTimeout(() => { timeouts.delete(id); fn(); }, ms);
    timeouts.add(id);
    return id;
  }
  function addRaf(fn) {
    const id = requestAnimationFrame((ts) => { rafs.delete(id); fn(ts); });
    rafs.add(id);
    return id;
  }
  function cleanupAll() {
    intervals.forEach((id) => clearInterval(id));
    intervals.clear();
    timeouts.forEach((id) => clearTimeout(id));
    timeouts.clear();
    rafs.forEach((id) => cancelAnimationFrame(id));
    rafs.clear();
    cleanups.forEach((fn) => { try { fn(); } catch { /* ignore */ } });
    cleanups.clear();
  }

  // ===== 60FPS HTML5 CANVAS FX ENGINE (OIL DROPLETS, SLICE BLADE, BUBBLES, FILTRATION DROPS) =====
  function createFxEngine(canvas) {
    if (!canvas) {
      return {
        burstOil() {},
        burstSmoke() {},
        addSlicePoint() {},
        spawnBubble() {},
        spawnAmberDrop() {},
        clear() {},
        destroy() {}
      };
    }
    const ctx = canvas.getContext('2d');
    const particles = [];
    const sliceTrail = [];
    let running = true;
    let w = 0;
    let h = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas);

    function step() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.g;
        p.life -= p.decay;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (p.grow ? 1 + (1 - p.life) * 0.9 : 1), 0, Math.PI * 2);
        ctx.fill();
        if (p.stroke) {
          ctx.strokeStyle = p.stroke;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Update & draw luminous blade slice trail
      const now = performance.now();
      while (sliceTrail.length > 0 && now - sliceTrail[0].t > 200) {
        sliceTrail.shift();
      }
      if (sliceTrail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < sliceTrail.length; i++) {
          const a = sliceTrail[i - 1];
          const b = sliceTrail[i];
          const age = 1 - (now - b.t) / 200;
          ctx.strokeStyle = `rgba(255, 250, 224, ${Math.max(0, age * 0.95)})`;
          ctx.lineWidth = Math.max(1.5, age * 6);
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      addRaf(step);
    }
    addRaf(step);

    const api = {
      burstOil(x, y, count = 16) {
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.4 + Math.random() * 4.2;
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 1.5,
            g: 0.11,
            r: 2 + Math.random() * 3.2,
            life: 1,
            decay: 0.025 + Math.random() * 0.02,
            color: i % 2 === 0 ? '#fde047' : '#fb923c'
          });
        }
      },
      burstSmoke(x, y) {
        for (let i = 0; i < 10; i++) {
          particles.push({
            x: x + (Math.random() - 0.5) * 26,
            y: y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -0.9 - Math.random() * 1.4,
            g: -0.015,
            r: 7 + Math.random() * 6,
            life: 0.72,
            decay: 0.022,
            grow: true,
            color: 'rgba(132, 204, 22, 0.45)'
          });
        }
      },
      addSlicePoint(x, y) {
        sliceTrail.push({ x, y, t: performance.now() });
      },
      spawnBubble(x, y) {
        particles.push({
          x: x + (Math.random() - 0.5) * 80,
          y,
          vx: (Math.random() - 0.5) * 0.4,
          vy: -1.2 - Math.random() * 1.4,
          g: -0.01,
          r: 3 + Math.random() * 4,
          life: 0.9,
          decay: 0.016,
          color: 'rgba(255, 255, 255, 0.35)',
          stroke: 'rgba(255, 251, 235, 0.8)'
        });
      },
      spawnAmberDrop(x, y) {
        particles.push({
          x: x + (Math.random() - 0.5) * 4,
          y,
          vx: 0,
          vy: 2.2 + Math.random() * 1.5,
          g: 0.18,
          r: 3.4,
          life: 0.95,
          decay: 0.028,
          color: '#f59e0b'
        });
      },
      clear() {
        particles.length = 0;
        sliceTrail.length = 0;
        ctx.clearRect(0, 0, w, h);
      },
      destroy() {
        running = false;
        if (ro) ro.disconnect();
      }
    };
    cleanups.add(() => api.destroy());
    return api;
  }

  function svgIcon(kind) {
    const icons = {
      hint: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.8c.5.4.8 1 .8 1.7V16h5.4v-.5c0-.7.3-1.3.8-1.7A6 6 0 0 0 12 3Z"/></svg>',
      soundOn: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>',
      soundOff: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
      reset: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
      fs: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>',
      organic: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
      recycle: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 19H4.8a1.8 1.8 0 0 1-1.5-2.7L7.2 9.5"/><path d="M11 19h8.2a1.8 1.8 0 0 0 1.5-2.7l-1.2-2.1"/><path d="m14 16-3 3 3 3"/><path d="m9.3 5.8 1.1-1.9a1.8 1.8 0 0 1 3.1 0l3.9 6.8"/></svg>',
      other: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    };
    return icons[kind] || '';
  }

  function toggleFullscreen(el) {
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  }

  // =========================================================================
  // GAME 1: PHÒNG LAB CHIẾT XUẤT SINH HỌC (5 BƯỚC — MODERN APOTHECARY)
  // =========================================================================
  function mountBioLabGame(container, callbacks = {}) {
    cleanupAll();

    // Scattered natural positions on the lab tray (non-grid, rotated -25deg..+25deg)
    const TRAY_SLOTS = [
      { left: 10, top: 18, rot: -19 },
      { left: 37, top: 14, rot: 14 },
      { left: 66, top: 19, rot: -11 },
      { left: 16, top: 47, rot: 22 },
      { left: 45, top: 44, rot: -24 },
      { left: 70, top: 49, rot: 16 },
      { left: 24, top: 73, rot: -13 },
      { left: 56, top: 72, rot: 21 }
    ];

    const RAW_SPECIMENS = [
      { id: 'c1', type: 'clean', shapeIdx: 0, good: true, code: 'Mẫu #01' },
      { id: 'c2', type: 'clean', shapeIdx: 1, good: true, code: 'Mẫu #02' },
      { id: 'c3', type: 'clean', shapeIdx: 2, good: true, code: 'Mẫu #03' },
      { id: 'c4', type: 'clean', shapeIdx: 3, good: true, code: 'Mẫu #04' },
      { id: 'm1', type: 'mold', shapeIdx: 1, good: false, code: 'Mẫu #05', flaw: 'Bề mặt có mảng nấm mốc xanh rêu — không đạt chuẩn chiết xuất.' },
      { id: 'm2', type: 'mold', shapeIdx: 3, good: false, code: 'Mẫu #06', flaw: 'Phát hiện bào tử nấm mốc trắng loang lổ trên vỏ.' },
      { id: 's1', type: 'soggy', shapeIdx: 2, good: false, code: 'Mẫu #07', flaw: 'Vỏ bị úng nước, viền thâm sẫm và mềm nhũn.' },
      { id: 'g1', type: 'grease', shapeIdx: 0, good: false, code: 'Mẫu #08', flaw: 'Vỏ dính vệt dầu mỡ bóng nhờn và sốt thức ăn.' }
    ];

    const STEP_HINTS = {
      1: 'Quan sát kỹ bề mặt 8 miếng vỏ trên khay inox: kéo-thả (hoặc bấm) 4 vỏ cam tươi sáng có lỗ tinh dầu vào bát thủy tinh. Tránh vỏ có đốm mốc, thâm úng hay vết dầu mỡ.',
      2: 'Giữ chuột hoặc ngón tay và VUỐT ngang qua các mảnh vỏ cam trên thớt gỗ óc chó (6 nhát cắt) để cắt hạt lựu giải phóng tinh dầu Limonene.',
      3: 'Pha 1: Nhấn giữ để rót dung môi từ cốc đong vào bình cầu đến đúng vạch xanh 1:1. Pha 2: Giữ/nhả nút Gia nhiệt để duy trì nhiệt độ trong vùng tối ưu 70°C–85°C.',
      4: 'Nhấn giữ van rót (hoặc kéo thanh điều tốc) để giữ tốc độ chảy trong vùng xanh — rót quá nhanh sẽ sắp tràn giấy lọc!',
      5: 'Xem Phiếu kết quả Phòng Lab với độ tinh khiết và hàm lượng tinh dầu Limonene ước tính từ quá trình thí nghiệm của bạn.'
    };

    const shuffled = shuffle(RAW_SPECIMENS).map((item, idx) => ({
      ...item,
      slot: TRAY_SLOTS[idx]
    }));

    const state = {
      step: 1, // 1..5
      score: 0,
      highScore: getHS(HS_BREW_KEY),
      elapsedSec: 0,
      hintOpen: false,
      guideMood: 'calm',
      guideText: 'Bước 1: Quan sát kỹ bề mặt vỏ trên khay — kéo thả hoặc chạm 4 vỏ cam tươi sạch vào bát thủy tinh.',
      guideVisible: true,
      // Quality metrics for Lab Report
      wrongPicks: 0,
      overheatCount: 0,
      overflowCount: 0,
      // Step 1
      specimens: shuffled,
      collected: [],
      // Step 2
      slices: 0,
      dicedBits: [],
      // Step 3
      s3Phase: 'pour', // 'pour' | 'heat'
      pourMl: 0, // target 275..325 (ideal 300)
      pouringBeaker: false,
      tempC: 26,
      heating: false,
      extractPct: 0,
      // Step 4
      flowRate: 0, // 0..100, green 25..76, >78 overflow warning
      holdingValve: false,
      filteredPct: 0
    };

    let fx = null;
    let guideFadeTimer = null;
    let clockId = null;
    let stepLoopId = null;

    function showGuide(text, mood = 'calm') {
      state.guideText = text;
      state.guideMood = mood;
      state.guideVisible = true;
      const b = container.querySelector('#pvlGuideBubble');
      const a = container.querySelector('#pvlGuideAvatar');
      if (b) {
        b.textContent = text;
        b.className = `pvl-guide-bubble ${mood === 'good' ? 'is-good' : mood === 'warn' ? 'is-warn' : ''}`;
      }
      if (a && ASSETS.guideAvatarSvg) a.innerHTML = ASSETS.guideAvatarSvg(mood);
      if (guideFadeTimer) clearTimeout(guideFadeTimer);
      guideFadeTimer = addTimeout(() => {
        state.guideVisible = false;
        const bub = container.querySelector('#pvlGuideBubble');
        if (bub) bub.classList.add('is-faded');
      }, 5200);
    }

    function awardScore(pts) {
      state.score += pts;
      if (state.score > state.highScore) state.highScore = saveHS(HS_BREW_KEY, state.score);
      const el = container.querySelector('#pvlScoreNum');
      const hs = container.querySelector('#pvlHsNum');
      if (el) {
        el.textContent = String(state.score);
        el.parentElement.classList.remove('is-pop');
        void el.parentElement.offsetWidth;
        el.parentElement.classList.add('is-pop');
      }
      if (hs) hs.textContent = String(state.highScore);
    }

    function stopStepLoop() {
      delInterval(stepLoopId);
      stepLoopId = null;
    }

    function goStep(next) {
      stopStepLoop();
      if (fx && fx.clear) fx.clear();
      state.step = next;
      state.hintOpen = false;
      if (next === 2) {
        showGuide('Bước 2: Kéo chuột hoặc vuốt ngón tay ngang qua thớt gỗ óc chó để thái hạt lựu vỏ cam (6 nhát).', 'good');
      } else if (next === 3) {
        state.s3Phase = 'pour';
        showGuide('Bước 3 (Định lượng): Nhấn giữ rót dung môi từ cốc đong đến đúng vùng vạch xanh tỉ lệ 1:1.', 'calm');
      } else if (next === 4) {
        showGuide('Bước 4 (Lọc thủy tinh): Nhấn giữ van hoặc kéo thanh tốc độ trong vùng xanh để dịch vàng chảy đều, tránh tràn giấy lọc.', 'calm');
      } else if (next === 5) {
        delInterval(clockId);
        state.highScore = saveHS(HS_BREW_KEY, state.score);
        SoundFX.playWin();
        if (window.PEELVERSE_CONFETTI) window.PEELVERSE_CONFETTI();
        showGuide('Hoàn tất chiết xuất! Chai PEELVERSE Botanical Bio-Cleaner và Phiếu kết quả Phòng Lab đã sẵn sàng.', 'good');
        if (callbacks.onComplete) callbacks.onComplete(state.score);
      }
      renderStageOnly();
      updateHudOnly();
    }

    function updateHudOnly() {
      const tag = container.querySelector('#pvlHudStepTag');
      if (tag) tag.textContent = `Bước ${state.step} / 5`;
      container.querySelectorAll('.pvl-pip').forEach((pip, idx) => {
        const n = idx + 1;
        pip.className = `pvl-pip ${n < state.step ? 'is-done' : n === state.step ? 'is-active' : ''}`;
      });
      const bar = container.querySelector('#pvlHudProgBar');
      if (bar) bar.style.width = `${Math.max(15, Math.round((state.step / 5) * 100))}%`;
      const hintBody = container.querySelector('#pvlHintBody');
      if (hintBody) hintBody.textContent = STEP_HINTS[state.step];
    }

    function renderStageOnly() {
      const stage = container.querySelector('#game-stage');
      if (!stage) return;

      // ===== STEP 1: TRAY & GLASS BOWL =====
      if (state.step === 1) {
        stage.innerHTML = `
          <div class="pvl-s1-bench">
            <div class="pvl-tray" id="pvlTray" aria-label="Khay mẫu vỏ cam phòng thí nghiệm">
              <span class="pvl-tray-etch">SPECIMEN TRAY • OBSERVE SURFACE</span>
              ${state.specimens
                .map((sp) => {
                  const done = state.collected.includes(sp.id);
                  return `
                  <button
                    type="button"
                    class="pvl-peel-specimen ${done ? 'is-collected' : ''}"
                    data-spec-id="${sp.id}"
                    style="left:${sp.slot.left}%;top:${sp.slot.top}%;transform:rotate(${sp.slot.rot}deg);"
                    aria-label="Kiểm tra ${sp.code}"
                  >
                    ${ASSETS.peelSvg ? ASSETS.peelSvg({ type: sp.type, shapeIdx: sp.shapeIdx, uid: sp.id }) : ''}
                    <span class="pvl-specimen-tip">${sp.code}</span>
                  </button>
                `;
                })
                .join('')}
            </div>

            <div class="pvl-bowl-zone">
              <div class="pvl-glass-bowl" id="pvlGlassBowl">
                ${state.collected
                  .map((cid) => {
                    const sp = state.specimens.find((x) => x.id === cid);
                    return sp
                      ? `<div class="pvl-bowl-peel-mini">${ASSETS.peelSvg({ type: 'clean', shapeIdx: sp.shapeIdx, uid: `b_${sp.id}` })}</div>`
                      : '';
                  })
                  .join('')}
              </div>
              <div class="pvl-bowl-label">Nguyên liệu đạt chuẩn (${state.collected.length}/4)</div>
            </div>
          </div>
        `;
        bindStep1(stage);
        return;
      }

      // ===== STEP 2: TACTILE SLICING ON WALNUT BOARD =====
      if (state.step === 2) {
        const pct = Math.round((state.slices / 6) * 100);
        const remainingWhole = Math.max(0, 3 - Math.floor(state.slices / 2));
        stage.innerHTML = `
          <div class="pvl-s2-bench">
            <div class="pvl-walnut-board" id="pvlWalnutBoard" aria-label="Thớt gỗ óc chó cắt nhỏ vỏ cam">
              <div class="pvl-slice-cluster" id="pvlSliceCluster">
                ${[0, 1, 2]
                  .map((i) => {
                    const spread = state.slices * 8;
                    const hide = i >= remainingWhole;
                    const left = 14 + i * 26;
                    const top = 26 + (i % 2) * 16;
                    return `
                    <div class="pvl-cut-peel-piece" style="left:${left}%;top:${top}%;width:142px;height:86px;opacity:${hide ? 0 : 1};transform:translateX(${(i - 1) * spread}px) rotate(${(i - 1) * 14}deg);">
                      ${ASSETS.peelSvg ? ASSETS.peelSvg({ type: 'clean', shapeIdx: i, uid: `cut_${i}` }) : ''}
                    </div>
                  `;
                  })
                  .join('')}
                ${state.dicedBits
                  .map(
                    (b) =>
                      `<span class="pvl-diced-bit" style="left:${b.x}%;top:${b.y}%;width:${b.w}px;height:${b.h}px;transform:rotate(${b.r}deg);"></span>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="pvl-slice-hud-pill">
              <span>Vuốt ngang thớt để cắt hạt lựu: <strong>${state.slices}/6</strong></span>
              <div class="pvl-slice-bar"><div class="pvl-slice-fill" style="width:${pct}%;"></div></div>
            </div>
          </div>
        `;
        bindStep2(stage);
        return;
      }

      // ===== STEP 3: 1:1 POURING & 70-85°C THERMAL CONTROL =====
      if (state.step === 3) {
        const flaskPct = Math.min(84, Math.round((state.pourMl / 380) * 82));
        const beakerPct = Math.max(8, 86 - Math.round((state.pourMl / 380) * 78));
        const ratioOk = state.pourMl >= 275 && state.pourMl <= 325;
        const overPour = state.pourMl > 325;
        const amberMix = Math.min(1, state.extractPct / 100);
        const liqColor =
          state.s3Phase === 'pour'
            ? 'linear-gradient(180deg, rgba(186,230,253,0.72), rgba(125,211,252,0.58))'
            : `linear-gradient(180deg, rgba(${Math.round(200 + 53 * amberMix)}, ${Math.round(230 - 30 * amberMix)}, ${Math.round(240 - 190 * amberMix)}, 0.85), rgba(${Math.round(140 + 77 * amberMix)}, ${Math.round(200 - 81 * amberMix)}, ${Math.round(220 - 214 * amberMix)}, 0.92))`;
        const thermoLeft = Math.max(0, Math.min(100, ((state.tempC - 25) / 85) * 100));
        const inOptZone = state.tempC >= 70 && state.tempC <= 85;
        const isOverheat = state.tempC > 88;

        stage.innerHTML = `
          <div class="pvl-s3-bench">
            <div class="pvl-lab-apparatus" id="pvlApparatus">
              <div class="pvl-beaker-wrap ${state.pouringBeaker ? 'is-tilting' : ''}" id="pvlBeakerWrap">
                <div class="pvl-beaker">
                  <div class="pvl-beaker-water" id="pvlBeakerWater" style="height:${beakerPct}%;"></div>
                  <div class="pvl-beaker-ticks"><span>300</span><span>200</span><span>100</span></div>
                </div>
              </div>

              <div class="pvl-flask-rig" id="pvlFlaskRig">
                <div class="pvl-flask-neck"></div>
                <div class="pvl-flask-bulb" id="pvlFlaskBulb">
                  <div class="pvl-flask-target-band">1:1 (300ml)</div>
                  <div class="pvl-flask-liquid" id="pvlFlaskLiquid" style="height:${flaskPct}%;background:${liqColor};"></div>
                  <div class="pvl-flask-peels-bed">
                    ${Array.from({ length: 12 }).map(() => '<span class="pvl-mini-zest"></span>').join('')}
                  </div>
                </div>
                <div class="pvl-hotplate">
                  <div class="pvl-coil ${state.heating ? 'is-heating' : ''}" id="pvlCoil"></div>
                  <div class="pvl-hotplate-readout">
                    <span>TEMP</span>
                    <strong id="pvlTempReadout" style="color:${isOverheat ? '#f87171' : inOptZone ? '#4ade80' : '#fde68a'};">${Math.round(state.tempC)}°C</strong>
                  </div>
                </div>
              </div>
            </div>

            <div class="pvl-console-card">
              ${
                state.s3Phase === 'pour'
                  ? `
                <div class="pvl-console-title">Pha 1: Định lượng tỉ lệ 1:1</div>
                <p style="font-size:0.83rem;color:rgba(250,246,238,0.85);">
                  Nhấn giữ để rót dung môi từ cốc đong vào bình cầu sao cho mực nước dừng trong <strong>vùng xanh 1:1 (275–325 ml)</strong>.
                </p>
                <div style="display:flex;justify-content:space-between;font-size:0.86rem;">
                  <span>Thể tích đã rót:</span>
                  <strong id="pvlPourMlVal" style="color:${ratioOk ? '#4ade80' : overPour ? '#f87171' : '#fde68a'};">${state.pourMl} ml</strong>
                </div>
                ${
                  overPour
                    ? `<button type="button" class="pvl-action-btn pvl-action-btn--glass" id="pvlResetPourBtn">Quá vạch — Điều chỉnh lại cốc đong</button>`
                    : `<button type="button" class="pvl-action-btn pvl-action-btn--amber" id="pvlPourHoldBtn">Nhấn &amp; Giữ để rót (Tỉ lệ 1:1)</button>`
                }
              `
                  : `
                <div class="pvl-console-title">Pha 2: Kiểm soát nhiệt độ</div>
                <p style="font-size:0.83rem;color:rgba(250,246,238,0.85);">
                  Giữ / nhả nút Gia nhiệt để kim nhiệt nằm trong <strong>vùng tối ưu 70°C – 85°C</strong> giúp chiết trọn tinh dầu Limonene.
                </p>
                <div class="pvl-thermo-track">
                  <div class="pvl-thermo-marker" id="pvlThermoMarker" style="left:${thermoLeft}%;"></div>
                </div>
                <div class="pvl-thermo-ticks">
                  <span>25°C</span>
                  <span style="color:#4ade80;font-weight:800;">70°C – 85°C ✓</span>
                  <span style="color:#f87171;">>90°C Cháy</span>
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:5px;">
                    <span>Tiến độ chiết xuất tinh dầu</span>
                    <strong id="pvlExtractPctVal">${Math.round(state.extractPct)}%</strong>
                  </div>
                  <div class="pvl-slice-bar" style="width:100%;"><div class="pvl-slice-fill" id="pvlExtractFill" style="width:${state.extractPct}%;"></div></div>
                </div>
                <button type="button" class="pvl-action-btn pvl-action-btn--amber" id="pvlHeatHoldBtn">Giữ để Gia nhiệt (Nhả để hạ nhiệt)</button>
              `
              }
            </div>
          </div>
        `;
        bindStep3(stage);
        return;
      }

      // ===== STEP 4: GLASS FUNNEL FILTRATION =====
      if (state.step === 4) {
        const isFast = state.flowRate > 78;
        const isSweet = state.flowRate >= 25 && state.flowRate <= 78;
        stage.innerHTML = `
          <div class="pvl-s4-bench">
            <div class="pvl-filtration-rig" id="pvlFilterRig">
              <div class="pvl-glass-funnel">
                <div class="pvl-filter-paper">
                  <div class="pvl-funnel-pool" id="pvlFunnelPool" style="height:${Math.min(88, Math.round(state.flowRate * 0.9))}%;"></div>
                </div>
              </div>
              <div class="pvl-funnel-stem" id="pvlFunnelStem"></div>
              <div class="pvl-receiver-beaker">
                <div class="pvl-receiver-gold" id="pvlReceiverGold" style="height:${state.filteredPct}%;"></div>
                <div class="pvl-receiver-readout" id="pvlReceiverPct">${Math.round(state.filteredPct)}%</div>
              </div>
            </div>

            <div class="pvl-console-card">
              <div class="pvl-console-title">Lọc qua Phễu Thủy Tinh</div>
              <p style="font-size:0.83rem;color:rgba(250,246,238,0.85);">
                Điều tiết dòng rót nằm trong <strong>vùng xanh ổn định</strong> để bã cam giữ lại trên giấy lọc và dung dịch vàng nhỏ giọt đầy bình hứng.
              </p>
              <div class="pvl-flow-meter">
                <div class="pvl-flow-needle" id="pvlFlowNeedle" style="left:${state.flowRate}%;"></div>
              </div>
              <div class="pvl-thermo-ticks">
                <span>Đóng van</span>
                <span style="color:#4ade80;font-weight:800;">Dòng chảy chuẩn ✓</span>
                <span style="color:#f87171;">Tràn phễu!</span>
              </div>
              <div id="pvlFlowStatus" style="font-size:0.82rem;font-weight:700;color:${isFast ? '#f87171' : isSweet ? '#4ade80' : '#fde68a'};">
                ${isFast ? 'Cảnh báo: Rót quá nhanh — nhả nhẹ tay để tránh tràn!' : isSweet ? 'Tốc độ lý tưởng — Dịch vàng đang lọc trong...' : 'Nhấn giữ nút bên dưới để mở dòng rót'}
              </div>
              <button type="button" class="pvl-action-btn pvl-action-btn--amber" id="pvlValveHoldBtn">Nhấn giữ rót đều (Nhả để giảm tốc)</button>
            </div>
          </div>
        `;
        bindStep4(stage);
        return;
      }

      // ===== STEP 5: AMBER BOTTLE & LAB REPORT =====
      const purity = Math.max(82, Math.min(99.6, Number((99.2 - state.wrongPicks * 2.4 - state.overflowCount * 1.8).toFixed(1))));
      const limoneneMg = Math.max(62, Math.min(94.5, Number((91.8 - state.overheatCount * 4.2).toFixed(1))));
      const rank = state.score >= 165 && purity >= 94 ? 'S+' : state.score >= 135 ? 'A' : 'B';

      stage.innerHTML = `
        <div class="pvl-s5-bench">
          <div class="pvl-bottle-showcase">
            ${ASSETS.amberBottleSvg ? ASSETS.amberBottleSvg() : ''}
          </div>
          <div class="pvl-lab-report">
            <div class="pvl-report-header">
              <div>
                <div class="pvl-report-kicker">PHIẾU KẾT QUẢ PHÒNG LAB • PEELVERSE</div>
                <h2 class="pvl-report-title">Botanical Bio-Cleaner (500 ml)</h2>
              </div>
              <div class="pvl-rank-seal" title="Xếp hạng thí nghiệm">${rank}</div>
            </div>

            <div class="pvl-metrics-grid">
              <div class="pvl-metric-box">
                <span>Độ tinh khiết</span>
                <strong>${purity}%</strong>
              </div>
              <div class="pvl-metric-box">
                <span>Limonene ước tính</span>
                <strong>${limoneneMg} mg</strong>
              </div>
              <div class="pvl-metric-box">
                <span>Tổng điểm / Kỷ lục</span>
                <strong>${state.score} / ${state.highScore}</strong>
              </div>
            </div>

            <p style="font-size:0.86rem;color:#355842;line-height:1.55;margin-bottom:18px;">
              Dung dịch chiết xuất từ vỏ cam tươi đạt màu hổ phách trong suốt, pH dịu nhẹ (~4.2), an toàn cho bề mặt bàn ăn và thân thiện môi trường học đường.
            </p>

            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button type="button" class="pvl-action-btn pvl-action-btn--forest" id="pvlBrewAgainBtn">Pha chế mẻ mới</button>
              <button type="button" class="pvl-action-btn pvl-action-btn--amber" id="pvlSwitchSortBtn">Sang Trạm Phân loại (Game 2) →</button>
            </div>
          </div>
        </div>
      `;
      bindStep5(stage);
    }

    function bindStep1(stage) {
      const bowl = stage.querySelector('#pvlGlassBowl');
      const vp = container.querySelector('#pvlViewport');

      function collectSpecimen(sp, btnEl) {
        if (state.collected.includes(sp.id)) return;
        const vpRect = vp.getBoundingClientRect();
        const bRect = btnEl.getBoundingClientRect();
        const cx = bRect.left - vpRect.left + bRect.width / 2;
        const cy = bRect.top - vpRect.top + bRect.height / 2;

        if (!sp.good) {
          state.wrongPicks += 1;
          SoundFX.playWrong();
          fx.burstSmoke(cx, cy);
          btnEl.classList.remove('is-rejected');
          void btnEl.offsetWidth;
          btnEl.classList.add('is-rejected');
          showGuide(sp.flaw, 'warn');
          return;
        }

        // Parabolic flight clone into glass bowl
        state.collected.push(sp.id);
        SoundFX.playCorrect();
        awardScore(25);
        btnEl.classList.add('is-collected');

        const bowlRect = bowl.getBoundingClientRect();
        const fly = document.createElement('div');
        fly.className = 'pvl-fly-peel';
        fly.style.left = `${bRect.left}px`;
        fly.style.top = `${bRect.top}px`;
        fly.innerHTML = ASSETS.peelSvg({ type: 'clean', shapeIdx: sp.shapeIdx, uid: `fly_${sp.id}` });
        document.body.appendChild(fly);

        const sx = bRect.left;
        const sy = bRect.top;
        const tx = bowlRect.left + bowlRect.width / 2 - 56;
        const ty = bowlRect.top + bowlRect.height / 2 - 34;
        const t0 = performance.now();
        let startTs = null;
        let finished = false;
        const dur = 380;

        const finishFly = () => {
          if (finished) return;
          finished = true;
          fly.remove();
          fx.burstOil(bowlRect.left - vpRect.left + bowlRect.width / 2, bowlRect.top - vpRect.top + bowlRect.height / 2, 18);
          if (state.step === 1) {
            if (state.collected.length >= 4) {
              goStep(2);
            } else {
              renderStageOnly();
            }
          }
        };

        const animFly = (now) => {
          if (finished) return;
          if (startTs === null) startTs = now;
          const elapsed = Math.max(now - startTs, performance.now() - t0);
          const p = Math.min(1, elapsed / dur);
          const x = sx + (tx - sx) * p;
          const y = sy + (ty - sy) * p - Math.sin(p * Math.PI) * 90;
          fly.style.left = `${x}px`;
          fly.style.top = `${y}px`;
          fly.style.transform = `scale(${1 - p * 0.35}) rotate(${p * 30}deg)`;
          if (p < 1) addRaf(animFly);
          else finishFly();
        };
        addRaf(animFly);
        addTimeout(finishFly, dur + 60);
        showGuide(`Đạt chuẩn! Đã thu gom ${state.collected.length}/4 mẫu vỏ tươi sạch giàu tinh dầu.`, 'good');
      }

      stage.querySelectorAll('[data-spec-id]').forEach((btnEl) => {
        const sp = state.specimens.find((x) => x.id === btnEl.dataset.specId);
        if (!sp) return;

        let dragging = false;
        let moved = false;
        let sx = 0;
        let sy = 0;
        const origTransform = btnEl.style.transform;

        btnEl.addEventListener('pointerdown', (e) => {
          if (state.collected.includes(sp.id)) return;
          dragging = true;
          moved = false;
          sx = e.clientX;
          sy = e.clientY;
          try { btnEl.setPointerCapture(e.pointerId); } catch { /* synthetic or unsupported */ }
          btnEl.classList.add('is-dragging');
        });

        btnEl.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          const dx = e.clientX - sx;
          const dy = e.clientY - sy;
          if (Math.hypot(dx, dy) > 8) moved = true;
          btnEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;
          const br = bowl.getBoundingClientRect();
          const over = e.clientX >= br.left - 18 && e.clientX <= br.right + 18 && e.clientY >= br.top - 18 && e.clientY <= br.bottom + 18;
          bowl.classList.toggle('is-over', over);
        });

        const endDrag = (e) => {
          if (!dragging) return;
          dragging = false;
          btnEl.classList.remove('is-dragging');
          const br = bowl.getBoundingClientRect();
          const over = e && e.clientX >= br.left - 18 && e.clientX <= br.right + 18 && e.clientY >= br.top - 18 && e.clientY <= br.bottom + 18;
          bowl.classList.remove('is-over');
          btnEl.style.transform = origTransform;
          if (!moved || over) {
            collectSpecimen(sp, btnEl);
          }
        };
        btnEl.addEventListener('pointerup', endDrag);
        btnEl.addEventListener('pointercancel', () => {
          dragging = false;
          btnEl.classList.remove('is-dragging');
          btnEl.style.transform = origTransform;
          bowl.classList.remove('is-over');
        });
        btnEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            collectSpecimen(sp, btnEl);
          }
        });
      });
    }

    function bindStep2(stage) {
      const board = stage.querySelector('#pvlWalnutBoard');
      const vp = container.querySelector('#pvlViewport');
      if (!board) return;

      let slicing = false;
      let distAcc = 0;
      let lastX = 0;
      let lastY = 0;
      let lastSliceTime = 0;

      function triggerOneSlice(clientX, clientY) {
        if (state.slices >= 6) return;
        const now = performance.now();
        if (now - lastSliceTime < 140) return;
        lastSliceTime = now;

        state.slices += 1;
        SoundFX.playSlice();
        awardScore(10);

        const vpRect = vp.getBoundingClientRect();
        fx.burstOil(clientX - vpRect.left, clientY - vpRect.top, 20);

        // Spawn realistic diced citrus peel bits onto cutting board
        for (let k = 0; k < 5; k++) {
          state.dicedBits.push({
            x: 16 + Math.random() * 68,
            y: 20 + Math.random() * 60,
            w: 11 + Math.round(Math.random() * 8),
            h: 7 + Math.round(Math.random() * 5),
            r: Math.round(Math.random() * 360)
          });
        }

        if (state.slices >= 6) {
          renderStageOnly();
          addTimeout(() => goStep(3), 480);
        } else {
          showGuide(`Nhát cắt sắc bén (${state.slices}/6)! Tinh dầu Limonene đang được giải phóng.`, 'good');
          renderStageOnly();
        }
      }

      board.addEventListener('pointerdown', (e) => {
        slicing = true;
        distAcc = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        const vpRect = vp.getBoundingClientRect();
        fx.addSlicePoint(e.clientX - vpRect.left, e.clientY - vpRect.top);
      });

      board.addEventListener('pointermove', (e) => {
        if (!slicing) return;
        const vpRect = vp.getBoundingClientRect();
        fx.addSlicePoint(e.clientX - vpRect.left, e.clientY - vpRect.top);
        const stepDist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
        distAcc += stepDist;
        lastX = e.clientX;
        lastY = e.clientY;
        if (distAcc >= 56) {
          distAcc = 0;
          triggerOneSlice(e.clientX, e.clientY);
        }
      });

      const stopSlice = (e) => {
        if (!slicing) return;
        slicing = false;
        // Tap fallback if user tapped without dragging
        if (distAcc < 12 && e) {
          triggerOneSlice(e.clientX, e.clientY);
        }
      };
      board.addEventListener('pointerup', stopSlice);
      board.addEventListener('pointerleave', () => { slicing = false; });
    }

    function bindStep3(stage) {
      const vp = container.querySelector('#pvlViewport');

      if (state.s3Phase === 'pour') {
        const pourBtn = stage.querySelector('#pvlPourHoldBtn');
        const resetBtn = stage.querySelector('#pvlResetPourBtn');

        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            SoundFX.playTap();
            state.pourMl = 0;
            renderStageOnly();
          });
        }

        if (pourBtn) {
          const startPour = (e) => {
            if (e) e.preventDefault();
            if (state.pouringBeaker) return;
            state.pouringBeaker = true;
            const bw = stage.querySelector('#pvlBeakerWrap');
            if (bw) bw.classList.add('is-tilting');

            stopStepLoop();
            stepLoopId = addInterval(() => {
              state.pourMl = Math.min(370, state.pourMl + 8);
              SoundFX.playDrop();
              const liq = stage.querySelector('#pvlFlaskLiquid');
              const bWater = stage.querySelector('#pvlBeakerWater');
              const mlEl = stage.querySelector('#pvlPourMlVal');
              if (liq) liq.style.height = `${Math.min(84, Math.round((state.pourMl / 380) * 82))}%`;
              if (bWater) bWater.style.height = `${Math.max(8, 86 - Math.round((state.pourMl / 380) * 78))}%`;
              if (mlEl) {
                mlEl.textContent = `${state.pourMl} ml`;
                mlEl.style.color = state.pourMl >= 275 && state.pourMl <= 325 ? '#4ade80' : state.pourMl > 325 ? '#f87171' : '#fde68a';
              }
              if (state.pourMl >= 365) {
                endPour();
              }
            }, 65);
          };

          const endPour = () => {
            if (!state.pouringBeaker) return;
            state.pouringBeaker = false;
            stopStepLoop();
            const bw = stage.querySelector('#pvlBeakerWrap');
            if (bw) bw.classList.remove('is-tilting');

            if (state.pourMl >= 275 && state.pourMl <= 325) {
              SoundFX.playCorrect();
              awardScore(30);
              state.s3Phase = 'heat';
              showGuide('Chuẩn xác tỉ lệ 1:1! Giờ giữ/nhả nút Gia nhiệt để ổn định nhiệt độ trong vùng 70°C – 85°C.', 'good');
              renderStageOnly();
            } else if (state.pourMl > 325) {
              SoundFX.playWrong();
              showGuide('Vượt quá vạch tỉ lệ 1:1! Hãy bấm "Điều chỉnh lại cốc đong" và rót chuẩn 300 ml nhé.', 'warn');
              renderStageOnly();
            } else {
              showGuide(`Đã rót ${state.pourMl} ml — giữ rót thêm đến vùng xanh 275–325 ml nhé!`, 'calm');
            }
          };

          pourBtn.addEventListener('pointerdown', startPour);
          pourBtn.addEventListener('pointerup', endPour);
          pourBtn.addEventListener('pointerleave', endPour);
          pourBtn.addEventListener('pointercancel', endPour);
        }
        return;
      }

      // Phase B: Thermal Control 70°C – 85°C Mini-game
      const heatBtn = stage.querySelector('#pvlHeatHoldBtn');
      const setHeat = (on) => {
        state.heating = on;
        const coil = stage.querySelector('#pvlCoil');
        if (coil) coil.classList.toggle('is-heating', on);
      };

      if (heatBtn) {
        heatBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); setHeat(true); });
        heatBtn.addEventListener('pointerup', () => setHeat(false));
        heatBtn.addEventListener('pointerleave', () => setHeat(false));
        heatBtn.addEventListener('pointercancel', () => setHeat(false));
      }

      stopStepLoop();
      let overheatNotified = false;
      stepLoopId = addInterval(() => {
        const dt = 0.08;
        state.tempC = state.heating
          ? Math.min(106, state.tempC + 24 * dt)
          : Math.max(26, state.tempC - 13 * dt);

        const inZone = state.tempC >= 70 && state.tempC <= 85;
        const over = state.tempC > 89;

        if (inZone) {
          state.extractPct = Math.min(100, state.extractPct + 3.2);
          overheatNotified = false;
          if (Math.random() < 0.45) {
            SoundFX.playBubble();
            const bulb = stage.querySelector('#pvlFlaskBulb');
            if (bulb && vp) {
              const br = bulb.getBoundingClientRect();
              const vr = vp.getBoundingClientRect();
              fx.spawnBubble(br.left - vr.left + br.width / 2, br.top - vr.top + br.height * 0.72);
            }
          }
        } else if (over && !overheatNotified) {
          overheatNotified = true;
          state.overheatCount += 1;
          SoundFX.playWrong();
          showGuide('Quá nhiệt (>90°C)! Nhả tay ngay để tránh bay hơi và cháy tinh dầu Limonene!', 'warn');
        }

        // Smooth DOM updates (60fps-friendly, no full innerHTML thrashing)
        const marker = stage.querySelector('#pvlThermoMarker');
        const tempEl = stage.querySelector('#pvlTempReadout');
        const pctEl = stage.querySelector('#pvlExtractPctVal');
        const fillEl = stage.querySelector('#pvlExtractFill');
        const liqEl = stage.querySelector('#pvlFlaskLiquid');

        if (marker) marker.style.left = `${Math.max(0, Math.min(100, ((state.tempC - 25) / 85) * 100))}%`;
        if (tempEl) {
          tempEl.textContent = `${Math.round(state.tempC)}°C`;
          tempEl.style.color = over ? '#f87171' : inZone ? '#4ade80' : '#fde68a';
        }
        if (pctEl) pctEl.textContent = `${Math.round(state.extractPct)}%`;
        if (fillEl) fillEl.style.width = `${state.extractPct}%`;
        if (liqEl) {
          const m = Math.min(1, state.extractPct / 100);
          liqEl.style.background = `linear-gradient(180deg, rgba(${Math.round(200 + 53 * m)}, ${Math.round(230 - 30 * m)}, ${Math.round(240 - 190 * m)}, 0.85), rgba(${Math.round(140 + 77 * m)}, ${Math.round(200 - 81 * m)}, ${Math.round(220 - 214 * m)}, 0.92))`;
        }

        if (state.extractPct >= 100) {
          stopStepLoop();
          SoundFX.playCorrect();
          awardScore(40);
          goStep(4);
        }
      }, 80);
    }

    function bindStep4(stage) {
      const vp = container.querySelector('#pvlViewport');
      const valveBtn = stage.querySelector('#pvlValveHoldBtn');
      const setHolding = (v) => { state.holdingValve = v; };

      if (valveBtn) {
        valveBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); setHolding(true); });
        valveBtn.addEventListener('pointerup', () => setHolding(false));
        valveBtn.addEventListener('pointerleave', () => setHolding(false));
        valveBtn.addEventListener('pointercancel', () => setHolding(false));
      }

      stopStepLoop();
      let overflowWarned = false;
      stepLoopId = addInterval(() => {
        state.flowRate = state.holdingValve
          ? Math.min(98, state.flowRate + 4.8)
          : Math.max(0, state.flowRate - 4.2);

        const isSweet = state.flowRate >= 25 && state.flowRate <= 78;
        const isFast = state.flowRate > 78;

        if (isSweet) {
          overflowWarned = false;
          state.filteredPct = Math.min(100, state.filteredPct + 2.4);
          if (Math.random() < 0.55) {
            SoundFX.playDrop();
            const stem = stage.querySelector('#pvlFunnelStem');
            if (stem && vp) {
              const sr = stem.getBoundingClientRect();
              const vr = vp.getBoundingClientRect();
              fx.spawnAmberDrop(sr.left - vr.left + sr.width / 2, sr.bottom - vr.top - 4);
            }
          }
        } else if (isFast && !overflowWarned) {
          overflowWarned = true;
          state.overflowCount += 1;
          SoundFX.playWrong();
          showGuide('Rót quá nhanh! Nhả nhẹ tay để dòng dịch rút qua giấy lọc không bị tràn.', 'warn');
        }

        const needle = stage.querySelector('#pvlFlowNeedle');
        const pool = stage.querySelector('#pvlFunnelPool');
        const gold = stage.querySelector('#pvlReceiverGold');
        const pct = stage.querySelector('#pvlReceiverPct');
        const status = stage.querySelector('#pvlFlowStatus');

        if (needle) needle.style.left = `${state.flowRate}%`;
        if (pool) pool.style.height = `${Math.min(88, Math.round(state.flowRate * 0.9))}%`;
        if (gold) gold.style.height = `${state.filteredPct}%`;
        if (pct) pct.textContent = `${Math.round(state.filteredPct)}%`;
        if (status) {
          status.style.color = isFast ? '#f87171' : isSweet ? '#4ade80' : '#fde68a';
          status.textContent = isFast
            ? 'Cảnh báo: Rót quá nhanh — nhả nhẹ tay để tránh tràn!'
            : isSweet
            ? 'Tốc độ lý tưởng — Từng giọt dịch vàng đang lọc trong...'
            : 'Nhấn giữ nút bên dưới để mở dòng rót';
        }

        if (state.filteredPct >= 100) {
          stopStepLoop();
          SoundFX.playCorrect();
          awardScore(35);
          goStep(5);
        }
      }, 75);
    }

    function bindStep5(stage) {
      const again = stage.querySelector('#pvlBrewAgainBtn');
      const sw = stage.querySelector('#pvlSwitchSortBtn');
      if (again) again.addEventListener('click', () => { SoundFX.playTap(); mountBioLabGame(container, callbacks); });
      if (sw && callbacks.onSwitchToWaste) sw.addEventListener('click', () => { SoundFX.playTap(); callbacks.onSwitchToWaste(); });
    }

    // Mount Full-Bleed Shell ONCE (stage updates smoothly inside without destroying Canvas FX)
    container.innerHTML = `
      <div class="pvl-viewport pvl-viewport--lab" id="pvlViewport">
        <canvas class="pvl-fx-canvas" id="pvFxCanvas"></canvas>

        <!-- FLOATING GLASSMORPHISM HUD -->
        <div class="pvl-hud">
          <div class="pvl-hud-cluster">
            <span class="pvl-step-tag" id="pvlHudStepTag">Bước 1 / 5</span>
            <div class="pvl-pips">
              ${[1, 2, 3, 4, 5].map((n) => `<span class="pvl-pip ${n === 1 ? 'is-active' : ''}"></span>`).join('')}
            </div>
          </div>

          <div class="pvl-hud-cluster">
            <div class="pvl-timer-inline">
              <div class="pvl-timer-rail"><div class="pvl-timer-bar" id="pvlHudProgBar" style="width:20%;"></div></div>
              <span class="pvl-mono" id="pvlHudClock">00:00</span>
            </div>
            <span class="pvl-stat-sep"></span>
            <span class="pvl-score-val">★ <span id="pvlScoreNum">0</span></span>
            <span class="pvl-hs-val">Kỷ lục: <span id="pvlHsNum">${state.highScore}</span></span>
          </div>

          <div class="pvl-hud-cluster">
            <button type="button" class="pvl-icon-btn" id="pvlBtnHint" title="Gợi ý phòng lab" aria-label="Gợi ý">${svgIcon('hint')}</button>
            <button type="button" class="pvl-icon-btn" id="pvlBtnSound" title="Âm thanh" aria-label="Âm thanh">${svgIcon(SoundFX.isEnabled() ? 'soundOn' : 'soundOff')}</button>
            <button type="button" class="pvl-icon-btn" id="pvlBtnReset" title="Làm lại từ đầu" aria-label="Chơi lại">${svgIcon('reset')}</button>
            <button type="button" class="pvl-icon-btn" id="pvlBtnFs" title="Toàn màn hình" aria-label="Toàn màn hình">${svgIcon('fs')}</button>
          </div>
        </div>

        <div class="pvl-hint-card hidden" id="pvlHintCard">
          <h4><span>Hướng dẫn Phòng Lab</span><button type="button" class="pvl-icon-btn" id="pvlHintClose" style="width:22px;height:22px;">×</button></h4>
          <p id="pvlHintBody">${STEP_HINTS[1]}</p>
        </div>

        <div id="game-stage" class="pvl-stage"></div>

        <!-- COMPACT BOTTOM-LEFT FLOATING GUIDE -->
        <div class="pvl-corner-guide">
          <button type="button" class="pvl-guide-btn" id="pvlGuideAvatar" title="Xem/ẩn hướng dẫn" aria-label="Hướng dẫn">
            ${ASSETS.guideAvatarSvg ? ASSETS.guideAvatarSvg('calm') : ''}
          </button>
          <div class="pvl-guide-bubble" id="pvlGuideBubble">${state.guideText}</div>
        </div>
      </div>
    `;

    fx = createFxEngine(container.querySelector('#pvFxCanvas'));

    // Bind HUD controls
    const vp = container.querySelector('#pvlViewport');
    const hintBtn = container.querySelector('#pvlBtnHint');
    const hintCard = container.querySelector('#pvlHintCard');
    const hintClose = container.querySelector('#pvlHintClose');
    const soundBtn = container.querySelector('#pvlBtnSound');
    const resetBtn = container.querySelector('#pvlBtnReset');
    const fsBtn = container.querySelector('#pvlBtnFs');
    const guideAvatar = container.querySelector('#pvlGuideAvatar');

    if (hintBtn && hintCard) {
      hintBtn.addEventListener('click', () => {
        SoundFX.playTap();
        state.hintOpen = !state.hintOpen;
        hintCard.classList.toggle('hidden', !state.hintOpen);
        hintBtn.classList.toggle('is-on', state.hintOpen);
      });
    }
    if (hintClose && hintCard) {
      hintClose.addEventListener('click', () => {
        state.hintOpen = false;
        hintCard.classList.add('hidden');
        if (hintBtn) hintBtn.classList.remove('is-on');
      });
    }
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        const on = SoundFX.toggle();
        soundBtn.innerHTML = svgIcon(on ? 'soundOn' : 'soundOff');
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', () => { SoundFX.playTap(); mountBioLabGame(container, callbacks); });
    }
    if (fsBtn) {
      fsBtn.addEventListener('click', () => { SoundFX.playTap(); toggleFullscreen(vp); });
    }
    if (guideAvatar) {
      guideAvatar.addEventListener('click', () => {
        const bub = container.querySelector('#pvlGuideBubble');
        if (bub) bub.classList.toggle('is-faded');
      });
    }

    clockId = addInterval(() => {
      if (state.step >= 5) return;
      state.elapsedSec += 1;
      const el = container.querySelector('#pvlHudClock');
      if (el) el.textContent = fmtTime(state.elapsedSec);
    }, 1000);

    showGuide(state.guideText, 'calm');
    renderStageOnly();
  }

  // =========================================================================
  // GAME 2: TRẠM PHÂN LOẠI RÁC TƯƠNG TÁC (BĂNG CHUYỀN 60FPS + ĐÈN LED + QUIZ)
  // =========================================================================
  function mountConveyorSortGame(container, callbacks = {}) {
    cleanupAll();

    const TOTAL_TIME = 75;
    const STATIONS = [
      { id: 'organic', name: 'Hữu cơ', sub: 'Vỏ trái cây, sinh học', accent: '#22c55e', icon: 'organic' },
      { id: 'recycle', name: 'Tái chế', sub: 'Nhựa sạch, lon, hộp sữa', accent: '#38bdf8', icon: 'recycle' },
      { id: 'other', name: 'Rác khác', sub: 'Pin, xốp bẩn, dính dầu', accent: '#94a3b8', icon: 'other' }
    ];

    const L1_POOL = [
      { id: 's1', kind: 'orange-peel', name: 'Vỏ cam tươi', bin: 'organic', note: 'Vỏ cam là nguyên liệu hữu cơ giàu tinh dầu Limonene.' },
      { id: 's2', kind: 'pet-bottle', name: 'Chai nhựa PET', bin: 'recycle', note: 'Chai nhựa sạch khô thuộc trạm tái chế.' },
      { id: 's3', kind: 'banana-peel', name: 'Vỏ chuối', bin: 'organic', note: 'Vỏ chuối phân hủy hữu cơ tự nhiên.' },
      { id: 's4', kind: 'alu-can', name: 'Lon nhôm sạch', bin: 'recycle', note: 'Kim loại nhôm có tỷ lệ tái chế rất cao.' },
      { id: 's5', kind: 'tangerine-peel', name: 'Vỏ quýt tươi', bin: 'organic', note: 'Vỏ quýt chứa Limonene và Hesperidin hữu ích.' }
    ];

    const L2_POOL = [
      { id: 's6', kind: 'greasy-pizza', name: 'Hộp pizza dính dầu', bin: 'other', note: 'Carton thấm dầu mỡ không thể tái chế → Rác khác.' },
      { id: 's7', kind: 'battery', name: 'Pin đã qua sử dụng', bin: 'other', note: 'Pin chứa kim loại nặng, cần phân loại vào Rác khác.' },
      { id: 's8', kind: 'milk-carton', name: 'Vỏ hộp sữa sạch', bin: 'recycle', note: 'Hộp sữa làm sạch gấp gọn được thu gom tái chế.' },
      { id: 's9', kind: 'foam-box', name: 'Hộp xốp dính bẩn', bin: 'other', note: 'Hộp xốp EPS bám thức ăn không tái chế được.' },
      { id: 's10', kind: 'orange-peel', name: 'Vỏ cam nội trú', bin: 'organic', note: 'Thu gom riêng để chiết xuất dung dịch PEELVERSE.' },
      { id: 's11', kind: 'pet-bottle', name: 'Chai nhựa khô', bin: 'recycle', note: 'Chai nhựa sạch bỏ vào trạm Tái chế.' }
    ];

    const QUIZ_BANK =
      (window.PEELVERSE_DATA && window.PEELVERSE_DATA.wasteGame && window.PEELVERSE_DATA.wasteGame.quizQuestions) || [];

    const state = {
      level: 1, // 1, 2, 3
      timeLeft: TOTAL_TIME,
      score: 0,
      highScore: getHS(HS_SORT_KEY),
      combo: 0,
      attempts: 0,
      correct: 0,
      beltItems: [], // { ...item, xPct: 12..88 }
      selectedId: null,
      quizSet: shuffle(QUIZ_BANK).slice(0, 3),
      quizIdx: 0,
      quizPicked: null,
      modalOpen: false,
      modalReason: 'complete',
      hintOpen: false
    };

    let fx = null;
    let clockId = null;
    let beltRunning = false;
    let draggingId = null;
    let guideFadeTimer = null;

    let beltWrapMax = 116;

    function initBeltForLevel(lvl) {
      const pool = shuffle(lvl === 1 ? L1_POOL : L2_POOL);
      const isNarrow = window.innerWidth <= 640;
      const stepPct = isNarrow ? 34 : 24;
      beltWrapMax = Math.max(110, pool.length * stepPct - 6);
      state.beltItems = pool.map((it, idx) => ({
        ...it,
        xPct: 16 + idx * stepPct
      }));
      state.selectedId = state.beltItems[0] ? state.beltItems[0].id : null;
    }

    function showGuide(text, mood = 'calm') {
      const b = container.querySelector('#pvlGuideBubble');
      const a = container.querySelector('#pvlGuideAvatar');
      if (b) {
        b.textContent = text;
        b.className = `pvl-guide-bubble ${mood === 'good' ? 'is-good' : mood === 'warn' ? 'is-warn' : ''}`;
      }
      if (a && ASSETS.guideAvatarSvg) a.innerHTML = ASSETS.guideAvatarSvg(mood);
      if (guideFadeTimer) clearTimeout(guideFadeTimer);
      guideFadeTimer = addTimeout(() => {
        const bub = container.querySelector('#pvlGuideBubble');
        if (bub) bub.classList.add('is-faded');
      }, 4800);
    }

    function awardScore(pts) {
      state.score += pts;
      if (state.score > state.highScore) state.highScore = saveHS(HS_SORT_KEY, state.score);
      const s = container.querySelector('#pvlScoreNum');
      const h = container.querySelector('#pvlHsNum');
      if (s) {
        s.textContent = String(state.score);
        s.parentElement.classList.remove('is-pop');
        void s.parentElement.offsetWidth;
        s.parentElement.classList.add('is-pop');
      }
      if (h) h.textContent = String(state.highScore);
    }

    function updateHud() {
      const tag = container.querySelector('#pvlHudStepTag');
      if (tag) tag.textContent = `Cấp ${state.level} / 3`;
      container.querySelectorAll('.pvl-pip').forEach((pip, idx) => {
        const n = idx + 1;
        pip.className = `pvl-pip ${n < state.level ? 'is-done' : n === state.level ? 'is-active' : ''}`;
      });
      const pct = Math.max(0, Math.round((state.timeLeft / TOTAL_TIME) * 100));
      const bar = container.querySelector('#pvlHudTimerBar');
      const txt = container.querySelector('#pvlHudClock');
      if (bar) {
        bar.style.width = `${pct}%`;
        bar.className = `pvl-timer-bar ${pct <= 15 ? 'is-danger' : pct <= 40 ? 'is-warn' : ''}`;
      }
      if (txt) txt.textContent = fmtTime(state.timeLeft);
    }

    function flashStationLed(stationBtn, isGood) {
      if (!stationBtn) return;
      const cls = isGood ? 'is-led-good' : 'is-led-bad';
      stationBtn.classList.remove('is-led-good', 'is-led-bad');
      void stationBtn.offsetWidth;
      stationBtn.classList.add(cls);
      addTimeout(() => stationBtn.classList.remove(cls), 520);
    }

    function sortItemIntoStation(itemId, stationId, stationBtn) {
      if (state.modalOpen || state.level > 2) return;
      const idx = state.beltItems.findIndex((x) => x.id === itemId);
      if (idx === -1) return;
      const item = state.beltItems[idx];
      state.attempts += 1;

      if (item.bin === stationId) {
        state.correct += 1;
        state.combo += 1;
        const bonus = state.combo >= 2 ? 10 : 0;
        SoundFX.playCorrect();
        flashStationLed(stationBtn, true);
        awardScore(15 + bonus);

        if (stationBtn && fx) {
          const vp = container.querySelector('#pvlViewport').getBoundingClientRect();
          const sr = stationBtn.getBoundingClientRect();
          fx.burstOil(sr.left - vp.left + sr.width / 2, sr.top - vp.top + 24, 14);
        }

        state.beltItems.splice(idx, 1);
        state.selectedId = state.beltItems[0] ? state.beltItems[0].id : null;
        showGuide(`Chính xác! ${item.note}`, 'good');

        if (state.beltItems.length === 0) {
          if (state.level === 1) {
            state.level = 2;
            initBeltForLevel(2);
            showGuide('Qua Cấp 1! Băng chuyền Cấp 2 chạy nhanh hơn — lưu ý pin, hộp xốp và bìa dính dầu.', 'good');
            updateHud();
            renderStage();
          } else {
            state.level = 3;
            beltRunning = false;
            if (fx && fx.clear) fx.clear();
            state.quizIdx = 0;
            state.quizPicked = null;
            showGuide('Cấp 3: Vòng Trắc nghiệm Khoa học PEELVERSE (3 câu hỏi ngẫu nhiên, +30 điểm/câu).', 'good');
            updateHud();
            renderStage();
          }
        } else {
          renderStage();
        }
      } else {
        state.combo = 0;
        SoundFX.playWrong();
        flashStationLed(stationBtn, false);
        const rightSt = STATIONS.find((s) => s.id === item.bin);
        showGuide(`Chưa đúng! "${item.name}" thuộc trạm "${rightSt ? rightSt.name : ''}" — thử lại nhé.`, 'warn');
        const cLabel = container.querySelector('#pvlComboLabel');
        const cFill = container.querySelector('#pvlEnergyFill');
        if (cLabel) cLabel.textContent = 'Combo x1';
        if (cFill) cFill.style.width = '0%';
      }
    }

    function startBeltAnimation() {
      beltRunning = true;
      let lastTs = null;
      const tick = (now) => {
        if (!beltRunning || state.level > 2 || state.modalOpen) return;
        if (lastTs === null) lastTs = now;
        const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
        lastTs = now;
        const speed = state.level === 1 ? 6.5 : 9.8; // % per second
        state.beltItems.forEach((it) => {
          if (it.id === draggingId) return;
          it.xPct += speed * dt;
          if (it.xPct > beltWrapMax) it.xPct = -14;
          const el = container.querySelector(`[data-belt-id="${it.id}"]`);
          if (el) el.style.left = `${it.xPct}%`;
        });
        addRaf(tick);
      };
      addRaf(tick);
    }

    function renderModal() {
      const wrap = container.querySelector('#pvlModalHost');
      if (!wrap) return;
      if (!state.modalOpen) {
        wrap.innerHTML = '';
        return;
      }
      const acc = state.attempts > 0 ? Math.round((state.correct / state.attempts) * 100) : 0;
      const stars = acc >= 85 ? 3 : acc >= 55 ? 2 : 1;
      wrap.innerHTML = `
        <div class="pvl-modal-backdrop" role="dialog" aria-modal="true" aria-label="Kết quả Trạm Phân loại">
          <div class="pvl-modal-card">
            <div class="pvl-modal-stars">
              ${[1, 2, 3].map((n) => `<span class="${n <= stars ? 'lit' : 'dim'}">★</span>`).join('')}
            </div>
            <h2 class="pvl-report-title" style="margin:0;">
              ${state.modalReason === 'timeout' ? 'Hết thời gian (75s)' : 'Hoàn thành Trạm Phân loại'}
            </h2>
            <div class="pvl-metrics-grid" style="width:100%;margin:8px 0;">
              <div class="pvl-metric-box"><span>Tổng điểm</span><strong>${state.score}</strong></div>
              <div class="pvl-metric-box"><span>Độ chính xác</span><strong>${acc}%</strong></div>
              <div class="pvl-metric-box"><span>Kỷ lục</span><strong>${state.highScore}</strong></div>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="pvl-action-btn pvl-action-btn--forest" id="pvlSortReplayBtn">Chơi lại từ đầu</button>
              <button type="button" class="pvl-action-btn pvl-action-btn--amber" id="pvlSortToLabBtn">Về Phòng Chiết xuất</button>
            </div>
          </div>
        </div>
      `;
      const rp = wrap.querySelector('#pvlSortReplayBtn');
      const tl = wrap.querySelector('#pvlSortToLabBtn');
      if (rp) rp.addEventListener('click', () => { SoundFX.playTap(); mountConveyorSortGame(container, callbacks); });
      if (tl && callbacks.onSwitchToRoleplay) tl.addEventListener('click', () => { SoundFX.playTap(); callbacks.onSwitchToRoleplay(); });
    }

    function renderStage() {
      const stage = container.querySelector('#game-stage');
      if (!stage) return;

      if (state.level <= 2) {
        const energyPct = Math.min(100, state.combo * 25);
        stage.innerHTML = `
          <div class="pvl-sort-arena">
            <div class="pvl-combo-strip">
              <div class="pvl-energy-wrap">
                <span>Băng chuyền Cấp ${state.level} • Còn <strong>${state.beltItems.length}</strong> vật phẩm</span>
              </div>
              <div class="pvl-energy-wrap">
                <span id="pvlComboLabel" style="color:#fde68a;">Combo x${Math.max(1, state.combo)}</span>
                <div class="pvl-energy-bar"><div class="pvl-energy-fill" id="pvlEnergyFill" style="width:${energyPct}%;"></div></div>
              </div>
            </div>

            <div class="pvl-conveyor" id="pvlConveyor" aria-label="Băng chuyền phân loại rác">
              ${state.beltItems
                .map(
                  (it) => `
                <div
                  class="pvl-belt-item ${state.selectedId === it.id ? 'is-selected' : ''}"
                  data-belt-id="${it.id}"
                  style="left:${it.xPct}%;"
                  role="button"
                  tabindex="0"
                >
                  ${ASSETS.wasteSvg ? ASSETS.wasteSvg(it.kind) : ''}
                  <span class="pvl-belt-name">${it.name}</span>
                </div>
              `
                )
                .join('')}
            </div>

            <div class="pvl-stations-row">
              ${STATIONS.map(
                (st) => `
                <button type="button" class="pvl-station" style="--st-accent:${st.accent};" data-station="${st.id}" aria-label="Trạm ${st.name}">
                  <div class="pvl-station-lid" aria-hidden="true"></div>
                  <div class="pvl-station-body">
                    <span class="pvl-led-bar" aria-hidden="true"></span>
                    <span class="pvl-st-icon">${svgIcon(st.icon)}</span>
                    <span class="pvl-st-name">${st.name}</span>
                    <span class="pvl-st-sub">${st.sub}</span>
                  </div>
                </button>
              `
              ).join('')}
            </div>
          </div>
        `;
        bindConveyorEvents(stage);
        return;
      }

      // LEVEL 3: MINIMALIST CRISP SCIENCE QUIZ
      const q = state.quizSet[state.quizIdx];
      if (!q) return;
      const answered = state.quizPicked !== null;
      const isRight = answered && state.quizPicked === q.correctIndex;

      stage.innerHTML = `
        <div class="pvl-quiz-panel">
          <div class="pvl-quiz-meta">
            <span>Cấp 3 • Trắc nghiệm Khoa học PEELVERSE</span>
            <span>Câu ${state.quizIdx + 1} / ${state.quizSet.length} (+30 điểm)</span>
          </div>
          <h3 class="pvl-quiz-q">${q.question}</h3>
          <div class="pvl-quiz-grid">
            ${q.options
              .map((opt, idx) => {
                let cls = '';
                if (answered) {
                  if (idx === q.correctIndex) cls = 'is-correct';
                  else if (idx === state.quizPicked) cls = 'is-wrong';
                }
                return `
                <button type="button" class="pvl-quiz-choice ${cls}" data-quiz-idx="${idx}" ${answered ? 'disabled' : ''}>
                  <span>${opt}</span>
                </button>
              `;
              })
              .join('')}
          </div>
          ${
            answered
              ? `
            <div class="pvl-quiz-explain ${isRight ? '' : 'is-wrong'}">
              <div style="flex:1;min-width:200px;">
                <strong style="display:block;margin-bottom:2px;color:${isRight ? '#15803d' : '#dc2626'};">
                  ${isRight ? 'Chính xác (+30 điểm)' : 'Chưa chính xác'}
                </strong>
                <span>${q.explanation}</span>
              </div>
              <button type="button" class="pvl-action-btn pvl-action-btn--forest" id="pvlQuizNextBtn">
                ${state.quizIdx + 1 < state.quizSet.length ? 'Câu tiếp theo →' : 'Xem kết quả'}
              </button>
            </div>
          `
              : ''
          }
        </div>
      `;
      bindQuizEvents(stage);
    }

    function bindConveyorEvents(stage) {
      const stations = Array.from(stage.querySelectorAll('[data-station]'));

      stage.querySelectorAll('[data-belt-id]').forEach((itemEl) => {
        const id = itemEl.dataset.beltId;
        let active = false;
        let moved = false;
        let sx = 0;
        let sy = 0;
        let overStation = null;

        itemEl.addEventListener('pointerdown', (e) => {
          active = true;
          moved = false;
          sx = e.clientX;
          sy = e.clientY;
          draggingId = id;
          state.selectedId = id;
          stage.querySelectorAll('.pvl-belt-item').forEach((el) => el.classList.toggle('is-selected', el.dataset.beltId === id));
          try { itemEl.setPointerCapture(e.pointerId); } catch { /* synthetic or unsupported */ }
          itemEl.classList.add('is-dragging');
        });

        itemEl.addEventListener('pointermove', (e) => {
          if (!active) return;
          const dx = e.clientX - sx;
          const dy = e.clientY - sy;
          if (Math.hypot(dx, dy) > 8) moved = true;
          itemEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.95)`;

          let hit = null;
          for (const st of stations) {
            const r = st.getBoundingClientRect();
            if (e.clientX >= r.left - 10 && e.clientX <= r.right + 10 && e.clientY >= r.top - 24 && e.clientY <= r.bottom + 10) {
              hit = st;
              break;
            }
          }
          if (overStation && overStation !== hit) overStation.classList.remove('is-over');
          overStation = hit;
          if (overStation) overStation.classList.add('is-over');
        });

        const end = () => {
          if (!active) return;
          active = false;
          draggingId = null;
          itemEl.classList.remove('is-dragging');
          itemEl.style.transform = 'translate(-50%, -50%)';
          if (overStation) {
            const st = overStation;
            st.classList.remove('is-over');
            overStation = null;
            sortItemIntoStation(id, st.dataset.station, st);
          } else if (!moved) {
            SoundFX.playTap();
          }
        };
        itemEl.addEventListener('pointerup', end);
        itemEl.addEventListener('pointercancel', end);
      });

      stations.forEach((stBtn) => {
        stBtn.addEventListener('click', () => {
          const targetId = state.selectedId || (state.beltItems[0] && state.beltItems[0].id);
          if (targetId) sortItemIntoStation(targetId, stBtn.dataset.station, stBtn);
        });
      });
    }

    function bindQuizEvents(stage) {
      stage.querySelectorAll('[data-quiz-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (state.quizPicked !== null) return;
          const idx = Number(btn.dataset.quizIdx);
          const q = state.quizSet[state.quizIdx];
          state.quizPicked = idx;
          state.attempts += 1;
          if (idx === q.correctIndex) {
            state.correct += 1;
            SoundFX.playCorrect();
            awardScore(30);
            showGuide('Chính xác! Kiến thức hóa học PEELVERSE rất vững.', 'good');
          } else {
            SoundFX.playWrong();
            showGuide('Xem giải thích ngắn bên dưới để ghi nhớ hợp chất nhé.', 'warn');
          }
          renderStage();
        });
      });

      const nxt = stage.querySelector('#pvlQuizNextBtn');
      if (nxt) {
        nxt.addEventListener('click', () => {
          SoundFX.playTap();
          if (state.quizIdx + 1 < state.quizSet.length) {
            state.quizIdx += 1;
            state.quizPicked = null;
            renderStage();
          } else {
            delInterval(clockId);
            state.modalOpen = true;
            state.modalReason = 'complete';
            state.highScore = saveHS(HS_SORT_KEY, state.score);
            SoundFX.playWin();
            if (window.PEELVERSE_CONFETTI) window.PEELVERSE_CONFETTI();
            if (callbacks.onComplete) callbacks.onComplete(state.score);
            renderModal();
          }
        });
      }
    }

    initBeltForLevel(1);

    container.innerHTML = `
      <div class="pvl-viewport pvl-viewport--sort" id="pvlViewport">
        <canvas class="pvl-fx-canvas" id="pvFxCanvas"></canvas>

        <!-- FLOATING GLASSMORPHISM HUD -->
        <div class="pvl-hud">
          <div class="pvl-hud-cluster">
            <span class="pvl-step-tag" id="pvlHudStepTag">Cấp 1 / 3</span>
            <div class="pvl-pips">
              ${[1, 2, 3].map((n) => `<span class="pvl-pip ${n === 1 ? 'is-active' : ''}"></span>`).join('')}
            </div>
          </div>

          <div class="pvl-hud-cluster">
            <div class="pvl-timer-inline">
              <div class="pvl-timer-rail"><div class="pvl-timer-bar" id="pvlHudTimerBar" style="width:100%;"></div></div>
              <span class="pvl-mono" id="pvlHudClock">${fmtTime(TOTAL_TIME)}</span>
            </div>
            <span class="pvl-stat-sep"></span>
            <span class="pvl-score-val">★ <span id="pvlScoreNum">0</span></span>
            <span class="pvl-hs-val">Kỷ lục: <span id="pvlHsNum">${state.highScore}</span></span>
          </div>

          <div class="pvl-hud-cluster">
            <button type="button" class="pvl-icon-btn" id="pvlBtnHint" title="Quy tắc phân loại" aria-label="Gợi ý">${svgIcon('hint')}</button>
            <button type="button" class="pvl-icon-btn" id="pvlBtnSound" title="Âm thanh" aria-label="Âm thanh">${svgIcon(SoundFX.isEnabled() ? 'soundOn' : 'soundOff')}</button>
            <button type="button" class="pvl-icon-btn" id="pvlBtnReset" title="Chơi lại" aria-label="Chơi lại">${svgIcon('reset')}</button>
            <button type="button" class="pvl-icon-btn" id="pvlBtnFs" title="Toàn màn hình" aria-label="Toàn màn hình">${svgIcon('fs')}</button>
          </div>
        </div>

        <div class="pvl-hint-card hidden" id="pvlHintCard">
          <h4><span>Trạm phân loại chuẩn</span><button type="button" class="pvl-icon-btn" id="pvlHintClose" style="width:22px;height:22px;">×</button></h4>
          <ul>
            <li><strong>Hữu cơ:</strong> Vỏ cam, vỏ quýt, vỏ chuối.</li>
            <li><strong>Tái chế:</strong> Chai nhựa sạch, lon nhôm, hộp sữa sạch.</li>
            <li><strong>Rác khác:</strong> Pin cũ, hộp xốp bẩn, bìa dính dầu mỡ.</li>
          </ul>
        </div>

        <div id="game-stage" class="pvl-stage"></div>
        <div id="pvlModalHost"></div>

        <div class="pvl-corner-guide">
          <button type="button" class="pvl-guide-btn" id="pvlGuideAvatar" title="Xem/ẩn hướng dẫn" aria-label="Hướng dẫn">
            ${ASSETS.guideAvatarSvg ? ASSETS.guideAvatarSvg('calm') : ''}
          </button>
          <div class="pvl-guide-bubble" id="pvlGuideBubble">Kéo thả vật phẩm từ băng chuyền vào đúng trạm bên dưới, hoặc chạm trực tiếp vào trạm để phân loại nhanh.</div>
        </div>
      </div>
    `;

    fx = createFxEngine(container.querySelector('#pvFxCanvas'));

    const vp = container.querySelector('#pvlViewport');
    const hintBtn = container.querySelector('#pvlBtnHint');
    const hintCard = container.querySelector('#pvlHintCard');
    const hintClose = container.querySelector('#pvlHintClose');
    const soundBtn = container.querySelector('#pvlBtnSound');
    const resetBtn = container.querySelector('#pvlBtnReset');
    const fsBtn = container.querySelector('#pvlBtnFs');
    const guideAvatar = container.querySelector('#pvlGuideAvatar');

    if (hintBtn && hintCard) {
      hintBtn.addEventListener('click', () => {
        SoundFX.playTap();
        state.hintOpen = !state.hintOpen;
        hintCard.classList.toggle('hidden', !state.hintOpen);
        hintBtn.classList.toggle('is-on', state.hintOpen);
      });
    }
    if (hintClose && hintCard) {
      hintClose.addEventListener('click', () => {
        state.hintOpen = false;
        hintCard.classList.add('hidden');
        if (hintBtn) hintBtn.classList.remove('is-on');
      });
    }
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        const on = SoundFX.toggle();
        soundBtn.innerHTML = svgIcon(on ? 'soundOn' : 'soundOff');
      });
    }
    if (resetBtn) resetBtn.addEventListener('click', () => { SoundFX.playTap(); mountConveyorSortGame(container, callbacks); });
    if (fsBtn) fsBtn.addEventListener('click', () => { SoundFX.playTap(); toggleFullscreen(vp); });
    if (guideAvatar) {
      guideAvatar.addEventListener('click', () => {
        const bub = container.querySelector('#pvlGuideBubble');
        if (bub) bub.classList.toggle('is-faded');
      });
    }

    clockId = addInterval(() => {
      if (state.modalOpen) return;
      state.timeLeft -= 1;
      updateHud();
      if (state.timeLeft <= 0) {
        delInterval(clockId);
        beltRunning = false;
        state.timeLeft = 0;
        state.modalOpen = true;
        state.modalReason = 'timeout';
        state.highScore = saveHS(HS_SORT_KEY, state.score);
        SoundFX.playWrong();
        renderModal();
      }
    }, 1000);

    renderStage();
    startBeltAnimation();
    showGuide('Kéo thả vật phẩm từ băng chuyền vào đúng trạm bên dưới, hoặc bấm trực tiếp vào trạm để phân loại nhanh.', 'calm');
  }

  window.PEELVERSE_GAMES = {
    stages: [],
    SoundFX,
    cleanup: cleanupAll,
    mountRoleplayGame: mountBioLabGame,
    mountWasteSortingGame: mountConveyorSortGame
  };
})();
