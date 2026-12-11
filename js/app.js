(() => {
  const DATA = window.PEELVERSE_DATA;
  const GAMES = window.PEELVERSE_GAMES;
  const STORAGE_KEY = 'peelverse_progress_v2';
  const SESSION_ROUTE_KEY = 'peelverse_session_route_v2';
  const REVIEWS_STORAGE_KEY = 'peelverse_reviews_v1';
  const RECENT_SEARCH_KEY = 'peelverse_recent_search_v1';

  const defaultState = {
    exploredScienceIds: ['vo-cam'],
    clearedRoleplay: false,
    clearedWasteLevels: [],
    bestWasteScore: 0
  };

  function cloneObj(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneObj(defaultState);
      return { ...cloneObj(defaultState), ...JSON.parse(raw) };
    } catch {
      return cloneObj(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }

  function loadReviews() {
    const defaults = (DATA && Array.isArray(DATA.defaultReviews) ? DATA.defaultReviews : []).map((r) => ({ ...r }));
    try {
      const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (!raw) return defaults;
      const saved = JSON.parse(raw);
      if (!Array.isArray(saved) || saved.length === 0) return defaults;
      return saved;
    } catch {
      return defaults;
    }
  }

  function saveReviews(list) {
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }
  // ===== SUPABASE REVIEW SYSTEM =====

  async function fetchReviewsFromSupabase() {
    try {
      const { data, error } = await sb
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []).map((r) => ({
        id: r.id,
        name: r.name,
        role: r.role || '',
        rating: r.rating,
        tags: Array.isArray(r.tags) ? r.tags : [],
        comment: r.comment,
        createdAt: r.created_at
          ? r.created_at.slice(0, 10)
          : '',
        isUserOwn: r.is_user_own ?? true
      }));
    } catch (error) {
      console.error('Lỗi tải Reviews từ Supabase:', error);
      return null;
    }
  }

  async function insertReviewToSupabase(review) {
    try {
      const { error } = await sb
        .from('reviews')
        .insert({
          id: review.id,
          name: review.name,
          role: review.role || '',
          rating: Number(review.rating),
          tags: review.tags || [],
          comment: review.comment,
          created_at: new Date(
            `${review.createdAt}T00:00:00`
          ).toISOString(),
          is_user_own: true
        });

      if (error) throw error;

      console.log('Đã lưu đánh giá lên Supabase!');
      return true;
    } catch (error) {
      console.error('Lỗi lưu Review:', error);
      return false;
    }
  }

  // ===== END SUPABASE REVIEW SYSTEM =====


  let state = loadState();
  let reviews = loadReviews();

  const urlParams = new URLSearchParams(window.location.search);
  const initialRouteParam = urlParams.get('route');
  const initialHash = (window.location.hash || '').toLowerCase();
  const savedRoute = (() => {
    try {
      return localStorage.getItem(SESSION_ROUTE_KEY) || '';
    } catch {
      return '';
    }
  })();

  const allowedRoutes = new Set(['home', 'about', 'science', 'process', 'game', 'feedback']);
  function normalizeRoute(r) {
    if (r === 'lab' || r === 'ingredients' || r === 'ingredient-detail' || r === 'science-detail') return 'science';
    if (r === 'game-play') return 'game';
    if (r === 'shop') return 'about';
    return allowedRoutes.has(r) ? r : 'home';
  }

  let currentRoute =
    initialHash === '#mo-phong' || initialHash === '#tro-choi'
      ? 'game'
      : initialRouteParam
      ? normalizeRoute(initialRouteParam)
      : savedRoute
      ? normalizeRoute(savedRoute)
      : 'home';

  let activeScienceIngredientId =
    (DATA && DATA.scienceIngredients && DATA.scienceIngredients[0] && DATA.scienceIngredients[0].id) || 'vo-cam';
  let activeGameMode = 'roleplay'; // 'roleplay' | 'waste'
  let reviewFilter = 'all'; // 'all' | '5' | '4' | 'low'

  const CONTACT = (DATA && DATA.contact) || {
    zalo: '0355415501',
    zaloUrl: 'https://zalo.me/0355415501',
    email: 'peelverse.official@gmail.com',
    mailto: 'mailto:peelverse.official@gmail.com'
  };

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function triggerRouteProgressBar() {
    if (prefersReducedMotion()) return;
    const bar = document.getElementById('routeProgressBar');
    if (!bar) return;
    bar.classList.remove('running');
    void bar.offsetWidth;
    bar.classList.add('running');
  }

  function triggerEcoConfetti() {
    if (prefersReducedMotion()) return;
    const layer = document.getElementById('confettiLayer');
    if (!layer) return;
    const colors = ['#F2B66D', '#78B982', '#FFF0DC', '#4C9862', '#E3F1DF', '#EA580C'];
    const cx = window.innerWidth * 0.5;
    const cy = Math.min(window.innerHeight * 0.32, 260);
    for (let i = 0; i < 28; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'confetti-dot';
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.4;
      const dist = 80 + Math.random() * 150;
      dot.style.left = `${cx}px`;
      dot.style.top = `${cy}px`;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
      dot.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist + 45)}px`);
      dot.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 540)}deg`);
      layer.appendChild(dot);
      setTimeout(() => dot.remove(), 1050);
    }
  }

  function showToast(msg, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    while (container.children.length > 3) {
      container.firstElementChild.remove();
    }
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = '0.22s ease';
      setTimeout(() => toast.remove(), 230);
    }, 2600);
  }

  window.PEELVERSE_TOAST = showToast;
  window.PEELVERSE_CONFETTI = triggerEcoConfetti;

  function openImageLightbox(src, alt) {
    let lb = document.getElementById('pvDiagramLightbox');
    if (!lb) {
      lb = document.createElement('div');
      lb.id = 'pvDiagramLightbox';
      lb.className = 'pv-lightbox-overlay';
      lb.innerHTML = `
        <button type="button" class="pv-lightbox-close" aria-label="Đóng ảnh phóng to">×</button>
        <div class="pv-lightbox-content">
          <img src="" alt="" />
        </div>
      `;
      document.body.appendChild(lb);
      lb.addEventListener('click', (e) => {
        if (e.target === lb || e.target.closest('.pv-lightbox-close')) {
          lb.classList.remove('open');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lb.classList.contains('open')) lb.classList.remove('open');
      });
    }
    const img = lb.querySelector('img');
    if (img) {
      img.src = src;
      img.alt = alt || '';
    }
    lb.classList.add('open');
  }

  function focusElementWithPulse(selector) {
    setTimeout(() => {
      const el = document.querySelector(selector);
      if (!el) return;
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
      el.classList.remove('search-highlight-pulse');
      void el.offsetWidth;
      el.classList.add('search-highlight-pulse');
      setTimeout(() => el.classList.remove('search-highlight-pulse'), 1350);
    }, 120);
  }

  function applyStagger(view) {
    if (prefersReducedMotion()) return;
    const selectors =
      '.home-highlights-grid > *, .about-values-grid > *, .sci-cards-grid > *, .process-grid > *, .feedback-list > *';
    view.querySelectorAll(selectors).forEach((el, idx) => {
      el.classList.add('stagger-item');
      el.style.setProperty('--stagger-i', String(Math.min(idx, 8)));
    });
  }

  function syncActiveNav(routeKey) {
    document.querySelectorAll('.primary-nav-link, .bottom-nav-item[data-route]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.route === routeKey);
    });
  }

  function navigate(route, param = null) {
    if (GAMES && GAMES.cleanup) GAMES.cleanup();
    const resolved = normalizeRoute(route);
    currentRoute = resolved;
    if (resolved === 'science' && param) {
      activeScienceIngredientId = param;
    }
    if (resolved === 'game' && (param === 'roleplay' || param === 'waste')) {
      activeGameMode = param;
    }

    try {
      localStorage.setItem(SESSION_ROUTE_KEY, resolved);
    } catch {
      // ignore
    }

    if (window.history && window.history.replaceState) {
      const nextHash = resolved === 'game' ? '#tro-choi' : '';
      if (window.location.hash !== nextHash) {
        window.history.replaceState({}, document.title, window.location.pathname + window.location.search + nextHash);
      }
    }

    syncActiveNav(resolved);

    const userMenu = document.getElementById('userAccountMenu');
    if (userMenu) userMenu.classList.add('hidden');
    const searchPanel = document.getElementById('searchBarPanel');
    if (searchPanel) searchPanel.classList.add('hidden');

    render();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function bindNavTriggers(root) {
    root.querySelectorAll('[data-nav]').forEach((el) => {
      if (el.dataset.navBound === '1') return;
      el.dataset.navBound = '1';
      el.addEventListener('click', () => navigate(el.dataset.nav, el.dataset.navParam || null));
    });
  }

  function triggerViewTransition(view) {
    triggerRouteProgressBar();
    view.classList.remove('view-enter');
    void view.offsetWidth;
    view.classList.add('view-enter');
    applyStagger(view);
    bindNavTriggers(view);

    if (window.PEELVERSE_MOTION) {
      window.PEELVERSE_MOTION.splitHeroWords(view.querySelector('.editorial-hero-title'));
      window.PEELVERSE_MOTION.initScrollReveal(view);
      window.PEELVERSE_MOTION.initLiquidTabs(view);
    }
  }

  function render() {
    const view = document.getElementById('appView');
    if (!view) return;
    if (currentRoute === 'home') renderHome(view);
    else if (currentRoute === 'about') renderAbout(view);
    else if (currentRoute === 'science') renderScience(view);
    else if (currentRoute === 'process') renderProcess(view);
    else if (currentRoute === 'game') renderGameHub(view);
    else if (currentRoute === 'feedback') renderFeedback(view);
    else renderHome(view);
    triggerViewTransition(view);
  }

  // ===== 01. HOME VIEW (HERO WITH NEW HOPE MVP BOTTLE PHOTO) =====
  function renderHome(view) {
    const heroBottle = (DATA.media && DATA.media.heroBottle) || 'assets/images/hero-bottle.jpg';
    const avgRating = reviews.length
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
      : '5.0';

    view.innerHTML = `
      <section class="editorial-hero">
        <div class="editorial-hero-copy">
          <span class="eyebrow-tag">PEELVERSE • FROM PEEL TO PURPOSE</span>
          <h1 class="editorial-hero-title">Tận dụng vỏ trái cây cho giải pháp làm sạch hằng ngày.</h1>
          <p class="editorial-hero-desc">
            PEELVERSE nghiên cứu và phát triển dung dịch lau bàn sinh học <strong>HOPE MVP</strong> từ vỏ cam, quýt, chanh kết hợp giấm trắng, nước và quế — dịu nhẹ, thơm tự nhiên và giảm thiểu rác thải hữu cơ trong môi trường học đường.
          </p>
          <div class="editorial-hero-actions">
            <button type="button" class="btn btn-primary" data-nav="about">Về PEELVERSE</button>
            <button type="button" class="btn btn-secondary" data-nav="science">Khám phá Phòng Lab</button>
            <button type="button" class="btn btn-secondary" data-nav="game">Chơi Mini Game →</button>
          </div>
        </div>
        <figure class="editorial-hero-figure">
          <div class="editorial-figure-frame hero-bottle-frame">
            <span class="pv-hero-aura" aria-hidden="true"></span>
            <img src="${heroBottle}" alt="Chai dung dịch lau bàn sinh học HOPE MVP 500ml của dự án PEELVERSE" />
            <span class="pv-oil-sparkle s1" aria-hidden="true"></span>
            <span class="pv-oil-sparkle s2" aria-hidden="true"></span>
            <span class="pv-oil-sparkle s3" aria-hidden="true"></span>
            <span class="pv-oil-sparkle s4" aria-hidden="true"></span>
          </div>
          <figcaption class="editorial-caption">FIG. 01 — HOPE MVP • DUNG DỊCH LAU BÀN SINH HỌC PEELVERSE (500ML)</figcaption>
        </figure>
      </section>

      <!-- Quick Exploration Hub -->
      <section class="home-highlights-section">
        <div class="section-head">
          <div>
            <span class="eyebrow-tag">KHÁM PHÁ TOÀN BỘ DỰ ÁN</span>
            <h2 class="serif-heading" style="font-size:clamp(1.6rem,2.6vw,2.1rem);margin-top:6px;">Hành trình từ vỏ trái cây đến bàn ăn sạch</h2>
          </div>
        </div>

        <div class="home-highlights-grid">
          <article class="home-hl-card" data-nav="about" role="button" tabindex="0">
            <div class="home-hl-icon">${PVIcon('sprout', 22)}</div>
            <h3>Về PEELVERSE</h3>
            <p>Câu chuyện khởi nguồn từ nhà ăn nội trú, ý tưởng tận dụng vỏ cam quýt và giá trị cộng đồng.</p>
            <span class="home-hl-cta">Đọc câu chuyện →</span>
          </article>

          <article class="home-hl-card" data-nav="science" role="button" tabindex="0">
            <div class="home-hl-icon">${PVIcon('flask', 22)}</div>
            <h3>Kiến thức khoa học</h3>
            <p>Nhấn vào từng thành phần (vỏ cam, chanh, quýt, giấm, nước, quế) để khám phá hợp chất và tác dụng.</p>
            <span class="home-hl-cta">Mở Phòng Lab →</span>
          </article>

          <article class="home-hl-card" data-nav="process" role="button" tabindex="0">
            <div class="home-hl-icon">${PVIcon('beaker', 22)}</div>
            <h3>Quy trình làm</h3>
            <p>Hướng dẫn chi tiết từng bước sản xuất dung dịch PEELVERSE kèm hình ảnh thí nghiệm thực tế.</p>
            <span class="home-hl-cta">Xem quy trình →</span>
          </article>

          <article class="home-hl-card" data-nav="game" data-nav-param="roleplay" role="button" tabindex="0">
            <div class="home-hl-icon">${PVIcon('gamepad', 22)}</div>
            <h3>Trò chơi nhập vai 5 bước</h3>
            <p>Tự tay thu gom, bóc xơ, ngâm muối, xay vừa, nấu tỉ lệ 1:1, lọc và đóng chai HOPE MVP!</p>
            <span class="home-hl-cta">Chơi ngay →</span>
          </article>

          <article class="home-hl-card" data-nav="game" data-nav-param="waste" role="button" tabindex="0">
            <div class="home-hl-icon">${PVIcon('recycle', 22)}</div>
            <h3>Phân loại rác &amp; Trắc nghiệm</h3>
            <p>Thử thách 3 cấp độ kéo thả phân loại rác đúng thùng và trả lời ngẫu nhiên 3 câu hỏi khoa học.</p>
            <span class="home-hl-cta">Thử thách 3 cấp độ →</span>
          </article>

          <article class="home-hl-card" data-nav="feedback" role="button" tabindex="0">
            <div class="home-hl-icon">${PVIcon('star', 22)}</div>
            <h3>Phản hồi &amp; Đánh giá (${avgRating} ★)</h3>
            <p>Chia sẻ cảm nhận sau khi trải nghiệm sản phẩm PEELVERSE và góp ý giúp nhóm hoàn thiện hơn.</p>
            <span class="home-hl-cta">Gửi đánh giá →</span>
          </article>
        </div>
      </section>
    `;

    view.querySelectorAll('.home-hl-card').forEach((card) => {
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(card.dataset.nav, card.dataset.navParam || null);
        }
      });
    });
  }

  // ===== 02. VỀ PEELVERSE (REPLACES SHOP — IMAGE LEFT, STORY RIGHT) =====
  function renderAbout(view) {
    const diningImg = (DATA.media && DATA.media.aboutDiningHall) || 'assets/images/about-dining-hall.jpg';

    view.innerHTML = `
      <section class="page-hero-header">
        <div>
          <span class="eyebrow-tag">VỀ PEELVERSE • Ý TƯỞNG &amp; GIÁ TRỊ CỘNG ĐỒNG</span>
          <h1 class="page-title" style="margin-top:6px;">Về PEELVERSE</h1>
          <p style="color:var(--text-muted);font-size:0.95rem;margin-top:6px;max-width:680px;">
            Khởi nguồn từ những bữa ăn gắn kết tại môi trường học đường nội trú và khát vọng biến vỏ trái cây bỏ đi thành giải pháp xanh cho cộng đồng.
          </p>
        </div>
      </section>

      <!-- Left Image, Right Story Layout (theo yêu cầu PDF trang 4) -->
      <section class="about-split-card">
        <figure class="about-split-media">
          <div class="about-split-frame" id="aboutDiningZoom" role="button" tabindex="0" aria-label="Phóng to hình ảnh nhà ăn nội trú">
            <img src="${diningImg}" alt="Không gian giờ ăn học đường nội trú — nơi khởi nguồn ý tưởng PEELVERSE" />
          </div>
          <figcaption class="editorial-caption">FIG. 02 — GIỜ ĂN HỌC ĐƯỜNG NỘI TRÚ • NƠI KHỞI NGUỒN Ý TƯỞNG PEELVERSE</figcaption>
        </figure>

        <div class="about-split-content">
          <span class="eyebrow-tag">CÂU CHUYỆN KHỞI NGUỒN</span>
          <h2 class="serif-heading" style="font-size:clamp(1.55rem,2.6vw,2.1rem);margin:8px 0 16px;">
            Từ những điều quen thuộc đến giải pháp vì môi trường
          </h2>
          <p>
            <strong>PEELVERSE</strong> được hình thành từ những trải nghiệm thực tế trong môi trường học đường nội trú của chúng tôi. Tại đây, chúng tôi cùng nhau học tập, sinh hoạt và chia sẻ những khoảnh khắc thường ngày. Trong đó, giờ ăn không chỉ là thời gian nghỉ ngơi mà còn là khoảng thời gian mọi người có thể thoải mái trò chuyện, gắn kết và chia sẻ niềm vui cùng nhau.
          </p>
          <p>
            Tuy nhiên, qua quá trình sinh hoạt, <strong>chúng tôi nhận thấy bàn ăn thường xuất hiện những mùi khó chịu, ảnh hưởng đến trải nghiệm của mọi người.</strong> Bên cạnh đó, <strong>một lượng lớn vỏ trái cây, đặc biệt là vỏ cam, quýt sau mỗi bữa ăn thường bị bỏ đi.</strong> Nếu không được xử lý kịp thời, những loại rác hữu cơ này có thể <u>phân hủy, phát sinh mùi hôi</u> và <u>gây ảnh hưởng đến môi trường xung quanh.</u>
          </p>
          <p class="about-question-box">
            Từ những quan sát gần gũi ấy, chúng tôi bắt đầu đặt ra câu hỏi: <strong>Liệu những thứ tưởng chừng như bỏ đi có thể trở thành một giải pháp hữu ích cho chính vấn đề chúng ta đang gặp phải?</strong> Đó cũng chính là nguồn cảm hứng để PEELVERSE ra đời – một dự án hướng đến việc tận dụng vỏ trái cây để nghiên cứu, phát triển sản phẩm hỗ trợ làm sạch bề mặt bàn ăn, đồng thời <strong>góp phần giảm thiểu rác thải hữu cơ</strong> và <strong>lan tỏa ý thức bảo vệ môi trường từ những hành động nhỏ trong cuộc sống hằng ngày.</strong>
          </p>
        </div>
      </section>

      <!-- Community Values Grid -->
      <section class="about-values-section">
        <div class="section-head" style="margin-bottom:16px;">
          <div>
            <span class="eyebrow-tag">GIÁ TRỊ CỘNG ĐỒNG</span>
            <h2 class="serif-heading" style="font-size:1.65rem;margin-top:4px;">Ý nghĩa mà PEELVERSE hướng tới</h2>
          </div>
        </div>
        <div class="about-values-grid">
          <article class="about-value-card">
            <div class="about-value-icon">${PVIcon('recycle', 24)}</div>
            <h3>Giảm thiểu rác thải hữu cơ</h3>
            <p>Thu gom và tái sinh lượng vỏ cam, quýt, chanh bỏ đi sau mỗi bữa ăn thành nguyên liệu hữu ích thay vì bị lãng phí.</p>
          </article>
          <article class="about-value-card">
            <div class="about-value-icon">${PVIcon('sparkles', 24)}</div>
            <h3>Hỗ trợ làm sạch bàn ăn dịu nhẹ</h3>
            <p>Mang lại dung dịch lau bề mặt bàn ăn thơm tự nhiên, giúp khử mùi khó chịu và nâng cao trải nghiệm bữa ăn tập thể.</p>
          </article>
          <article class="about-value-card">
            <div class="about-value-icon">${PVIcon('sprout', 24)}</div>
            <h3>Lan tỏa ý thức sống xanh</h3>
            <p>Khơi gợi tư duy khoa học thực tiễn và thói quen bảo vệ môi trường bắt đầu từ những hành động nhỏ mỗi ngày.</p>
          </article>
        </div>
      </section>

      <div class="about-bottom-cta">
        <button type="button" class="btn btn-primary" data-nav="science">Khám phá Kiến thức khoa học →</button>
        <button type="button" class="btn btn-secondary" data-nav="process">Xem Quy trình làm</button>
        <button type="button" class="btn btn-secondary" data-nav="feedback">Gửi đánh giá sản phẩm</button>
      </div>
    `;

    const zoomEl = view.querySelector('#aboutDiningZoom');
    if (zoomEl) {
      const open = () => openImageLightbox(diningImg, 'Không gian giờ ăn học đường nội trú PEELVERSE');
      zoomEl.addEventListener('click', open);
      zoomEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    }
  }

  // ===== 03. PHÒNG LAB — KIẾN THỨC KHOA HỌC TƯƠNG TÁC (PDF TRANG 4–6) =====
  function renderScience(view) {
    const items = DATA.scienceIngredients || [];
    const visualImg = (DATA.media && DATA.media.scienceHubVisual) || 'assets/images/science-hub-visual.jpg';
    const selected = items.find((i) => i.id === activeScienceIngredientId) || items[0];

    if (selected && !state.exploredScienceIds.includes(selected.id)) {
      state.exploredScienceIds.push(selected.id);
      saveState();
    }

    const exploredCount = state.exploredScienceIds.length;

    view.innerHTML = `
      <section class="page-hero-header sci-lab-header">
        <div>
          <span class="eyebrow-tag">PHÒNG LAB • KIẾN THỨC KHOA HỌC</span>
          <h1 class="page-title" style="margin-top:6px;">Kiến thức khoa học các thành phần</h1>
          <p style="color:var(--text-muted);font-size:0.95rem;margin-top:6px;max-width:680px;">
            Nhấn trực tiếp vào từng hình ảnh thành phần xung quanh chai <strong>HOPE MVP</strong> hoặc chọn thẻ bên dưới để khám phá các hợp chất hóa học và tác dụng của từng nguyên liệu.
          </p>
        </div>
        <div class="sci-progress-pill" aria-live="polite">
          <span>Đã khám phá</span>
          <strong>${exploredCount}/${items.length} thành phần</strong>
        </div>
      </section>

      <!-- Interactive Ingredient Visual Explorer -->
      <section class="sci-explorer-grid">
        <!-- Left: Interactive Hotspot Image Map -->
        <div class="sci-visual-card">
          <div class="sci-visual-stage" aria-label="Bản đồ tương tác 6 thành phần của PEELVERSE">
            <img src="${visualImg}" alt="Minh họa chai dung dịch PEELVERSE cùng 6 thành phần: Vỏ cam, Vỏ chanh, Vỏ quýt, Giấm trắng, Nước và Quế" class="sci-visual-img" />
            ${items
              .map((ing) => {
                const isActive = ing.id === selected.id;
                const isExplored = state.exploredScienceIds.includes(ing.id);
                return `
                <button
                  type="button"
                  class="sci-hotspot ${isActive ? 'is-active' : ''} ${isExplored ? 'is-explored' : ''}"
                  style="left:${ing.hotspot.x}%;top:${ing.hotspot.y}%;--hs-accent:${ing.accent};"
                  data-select-ing="${ing.id}"
                  aria-pressed="${isActive}"
                  aria-label="Xem hợp chất và tác dụng của ${ing.name}"
                >
                  <span class="sci-hotspot-ring" aria-hidden="true"></span>
                  <span class="sci-hotspot-tag">${ing.emoji} ${ing.name}</span>
                </button>
              `;
              })
              .join('')}
          </div>
          <p class="sci-visual-hint">Chạm vào từng vòng tròn thành phần trên hình để xem hợp chất &amp; tác dụng chi tiết</p>
        </div>

        <!-- Right: Dynamic Compound & Effect Panel -->
        <aside class="sci-detail-panel" id="sciDetailPanel" aria-live="polite">
          ${renderScienceDetailCardHtml(selected)}
        </aside>
      </section>

      <!-- 6 Clickable Ingredient Image Cards -->
      <section class="sci-cards-section">
        <div class="section-head" style="margin-bottom:14px;">
          <h2 class="serif-heading" style="font-size:1.5rem;">Chọn nhanh từng thành phần</h2>
          <span style="font-size:0.84rem;color:var(--text-muted);">Ấn vào ảnh thành phần để hiển thị hợp chất bên trong</span>
        </div>
        <div class="sci-cards-grid">
          ${items
            .map((ing) => {
              const isActive = ing.id === selected.id;
              const isExplored = state.exploredScienceIds.includes(ing.id);
              return `
              <button
                type="button"
                class="sci-ing-card ${isActive ? 'is-active' : ''}"
                data-select-ing="${ing.id}"
                aria-pressed="${isActive}"
              >
                <div class="sci-ing-thumb">
                  <img src="${ing.image}" alt="${ing.name}" loading="lazy" />
                  <span class="sci-ing-emoji" aria-hidden="true">${ing.emoji}</span>
                  ${isExplored ? '<span class="sci-ing-check" title="Đã khám phá">✓</span>' : ''}
                </div>
                <div class="sci-ing-meta">
                  <strong>${ing.name}</strong>
                  <span>${ing.compounds.map((c) => c.name).join(' • ')}</span>
                </div>
              </button>
            `;
            })
            .join('')}
        </div>
      </section>

      <!-- Complete Scientific Reference Table (PDF Trang 5–6) -->
      <section class="sci-table-section">
        <div class="section-head" style="margin-bottom:14px;">
          <div>
            <span class="eyebrow-tag">BẢNG TỔNG HỢP KHOA HỌC</span>
            <h2 class="serif-heading" style="font-size:1.5rem;margin-top:4px;">Hợp chất &amp; Tác dụng của từng thành phần</h2>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="game" data-nav-param="waste">Thử sức Trắc nghiệm →</button>
        </div>
        <div class="sci-table-wrap">
          <table class="sci-table">
            <thead>
              <tr>
                <th>Tên thành phần</th>
                <th>Hợp chất có trong thành phần</th>
                <th>Tác dụng</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map((ing) =>
                  ing.compounds
                    .map(
                      (c, idx) => `
                  <tr class="${ing.id === selected.id ? 'is-row-active' : ''}" data-select-ing="${ing.id}">
                    ${
                      idx === 0
                        ? `<td rowspan="${ing.compounds.length}" class="sci-td-name">
                            <span class="sci-td-badge">${ing.emoji} ${ing.name}</span>
                          </td>`
                        : ''
                    }
                    <td class="sci-td-compound"><strong>${c.name}</strong></td>
                    <td>${c.effect}</td>
                  </tr>
                `
                    )
                    .join('')
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    view.querySelectorAll('[data-select-ing]').forEach((el) => {
      el.addEventListener('click', () => {
        const nextId = el.dataset.selectIng;
        if (!nextId) return;
        activeScienceIngredientId = nextId;
        if (!state.exploredScienceIds.includes(nextId)) {
          state.exploredScienceIds.push(nextId);
          saveState();
          if (state.exploredScienceIds.length === items.length) {
            showToast('Tuyệt vời! Bạn đã khám phá trọn bộ 6/6 thành phần khoa học PEELVERSE!');
            triggerEcoConfetti();
          }
        }
        renderScience(view);
        bindNavTriggers(view);
        const panel = view.querySelector('#sciDetailPanel');
        if (panel && window.innerWidth <= 920) {
          panel.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
        }
      });
    });
  }

  function renderScienceDetailCardHtml(ing) {
    if (!ing) return '';
    return `
      <div class="sci-detail-top">
        <div class="sci-detail-thumb">
          <img src="${ing.image}" alt="${ing.name}" />
        </div>
        <div>
          <span class="sci-detail-cat" style="background:${ing.accentSoft};color:${ing.accent};">${ing.category}</span>
          <h2 class="sci-detail-title">${ing.emoji} ${ing.name}</h2>
          <p class="sci-detail-role">${ing.shortRole}</p>
        </div>
      </div>

      <div class="sci-compounds-wrap">
        <div class="sci-compounds-heading">Hợp chất có trong ${ing.name} &amp; Tác dụng</div>
        <div class="sci-compounds-list">
          ${ing.compounds
            .map(
              (c) => `
            <div class="sci-compound-item">
              <div class="sci-compound-head">
                <strong class="sci-compound-name">${c.name}</strong>
                <span class="sci-compound-formula">${c.formula}</span>
              </div>
              <p class="sci-compound-effect">${c.effect}</p>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="sci-detail-foot">
        <button type="button" class="btn btn-primary btn-sm" data-nav="process">Xem cách ứng dụng trong Quy trình →</button>
      </div>
    `;
  }

  // ===== 04. QUY TRÌNH LÀM (DEDICATED PAGE — PDF TRANG 6–12) =====
  function renderProcess(view) {
    const steps = DATA.processSteps || [];

    view.innerHTML = `
      <section class="page-hero-header">
        <div>
          <span class="eyebrow-tag">QUY TRÌNH SẢN XUẤT PEELVERSE</span>
          <h1 class="page-title" style="margin-top:6px;">Quy trình làm dung dịch PEELVERSE</h1>
          <p style="color:var(--text-muted);font-size:0.95rem;margin-top:6px;max-width:720px;">
            Hướng dẫn chi tiết từng bước thực hiện kèm hình ảnh thực tế tại bếp và phòng thí nghiệm: từ sơ chế, xào vỏ cam, làm ấm giấm – nước, ngâm chiết với quế, lọc hỗn hợp đến đóng chai hoàn thiện mẫu thử.
          </p>
        </div>
      </section>

      <!-- Step Quick-Jump Strip -->
      <div class="process-jump-strip" aria-label="Chuyển nhanh tới từng bước">
        ${steps
          .map(
            (s) => `
          <button type="button" class="process-jump-pill" data-jump-step="${s.step}">
            <span>B${s.step}</span> ${s.title}
          </button>
        `
          )
          .join('')}
      </div>

      <!-- Process Step Cards -->
      <section class="process-grid">
        ${steps
          .map(
            (s) => `
          <article class="process-step-card" data-step-card="${s.step}">
            <div class="process-step-media" data-zoom-src="${s.image}" data-zoom-alt="Bước ${s.step}: ${s.title}" role="button" tabindex="0" aria-label="Phóng to ảnh Bước ${s.step}">
              <img src="${s.image}" alt="Bước ${s.step}: ${s.title}" loading="lazy" />
              <span class="process-step-num">BƯỚC ${s.step}</span>
              <span class="process-zoom-hint">Phóng to ⤢</span>
            </div>
            <div class="process-step-body">
              <h2 class="process-step-title">Bước ${s.step}. ${s.title}</h2>
              <ul class="process-bullet-list">
                ${s.bullets.map((b) => `<li>${b}</li>`).join('')}
              </ul>
              <div class="process-purpose-box">
                <strong>Mục đích:</strong> ${s.purpose}
              </div>
            </div>
          </article>
        `
          )
          .join('')}
      </section>

      <div class="about-bottom-cta" style="margin-top:28px;">
        <button type="button" class="btn btn-primary" data-nav="game" data-nav-param="roleplay">Thực hành pha chế trong Trò chơi nhập vai →</button>
        <button type="button" class="btn btn-secondary" data-nav="science">Xem lại Kiến thức khoa học</button>
      </div>
    `;

    view.querySelectorAll('[data-jump-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        focusElementWithPulse(`[data-step-card="${btn.dataset.jumpStep}"]`);
      });
    });

    view.querySelectorAll('[data-zoom-src]').forEach((el) => {
      const open = () => openImageLightbox(el.dataset.zoomSrc, el.dataset.zoomAlt);
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  // ===== 05. TRÒ CHƠI (V2: BOTANICAL BIO-LAB 5 BƯỚC & TRẠM PHÂN LOẠI BĂNG CHUYỀN) =====
  function renderGameHub(view) {
    view.innerHTML = `
      <section class="pvl-hub-bar">
        <div>
          <span class="eyebrow-tag">BOTANICAL BIO-LAB • INTERACTIVE</span>
          <h1 class="page-title" style="margin-top:4px;">Phòng thí nghiệm &amp; Trò chơi PEELVERSE</h1>
        </div>

        <div class="pvl-mode-pills" role="tablist" aria-label="Chọn chế độ trò chơi PEELVERSE">
          <button type="button" class="pvl-mode-pill ${activeGameMode === 'roleplay' ? 'is-active' : ''}" data-game-mode="roleplay" role="tab" aria-selected="${activeGameMode === 'roleplay'}">
            Chiết xuất Sinh học (5 bước)
          </button>
          <button type="button" class="pvl-mode-pill ${activeGameMode === 'waste' ? 'is-active' : ''}" data-game-mode="waste" role="tab" aria-selected="${activeGameMode === 'waste'}">
            Trạm Phân loại (3 cấp độ)
          </button>
        </div>
      </section>

      <div id="peelGameMount" class="peel-game-mount"></div>
    `;

    view.querySelectorAll('[data-game-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.gameMode;
        if (mode === activeGameMode) return;
        activeGameMode = mode;
        if (GAMES && GAMES.cleanup) GAMES.cleanup();
        renderGameHub(view);
      });
    });

    const mount = view.querySelector('#peelGameMount');
    if (!mount || !GAMES) return;

    if (activeGameMode === 'roleplay' && GAMES.mountRoleplayGame) {
      GAMES.mountRoleplayGame(mount, {
        onComplete: () => {
          state.clearedRoleplay = true;
          saveState();
          showToast('Chúc mừng! Bạn đã nhận Chứng nhận Nhà Pha Chế Xanh PEELVERSE!');
        },
        onSwitchToWaste: () => {
          activeGameMode = 'waste';
          if (GAMES && GAMES.cleanup) GAMES.cleanup();
          renderGameHub(view);
        }
      });
    } else if (activeGameMode === 'waste' && GAMES.mountWasteSortingGame) {
      GAMES.mountWasteSortingGame(mount, {
        onComplete: (score) => {
          state.bestWasteScore = Math.max(state.bestWasteScore || 0, score);
          saveState();
          showToast(`Xuất sắc! Hoàn thành Phân loại rác & Trắc nghiệm với ${score} điểm!`);
        },
        onSwitchToRoleplay: () => {
          activeGameMode = 'roleplay';
          if (GAMES && GAMES.cleanup) GAMES.cleanup();
          renderGameHub(view);
        }
      });
    }
  }

  // ===== 06. GỬI Ý KIẾN PHẢN HỒI & ĐÁNH GIÁ SẢN PHẨM (PDF TRANG 1, MỤC 6) =====
  function renderFeedback(view) {
    const heroBottle = (DATA.media && DATA.media.heroBottle) || 'assets/images/hero-bottle.jpg';
    const totalCount = reviews.length;
    const avg = totalCount
      ? reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) / totalCount
      : 5;
    const starCounts = [5, 4, 3, 2, 1].map((s) => ({
      star: s,
      count: reviews.filter((r) => Number(r.rating) === s).length
    }));

    const aspectTags = [
      'Hương thơm dễ chịu',
      'Làm sạch tốt',
      'An toàn, dịu nhẹ',
      'Thân thiện môi trường',
      'Ý tưởng sáng tạo',
      'Bao bì đẹp mắt',
      'Đề xuất cải tiến'
    ];

    const authUser = window.PEELVERSE_AUTH && window.PEELVERSE_AUTH.getUser ? window.PEELVERSE_AUTH.getUser() : null;
    const defaultName = authUser
      ? (authUser.user_metadata && (authUser.user_metadata.full_name || authUser.user_metadata.name)) ||
        (authUser.email ? authUser.email.split('@')[0] : '')
      : '';

    const filteredReviews = reviews.filter((r) => {
      if (reviewFilter === '5') return Number(r.rating) === 5;
      if (reviewFilter === '4') return Number(r.rating) === 4;
      if (reviewFilter === 'low') return Number(r.rating) <= 3;
      return true;
    });

    const ratingLabels = {
      1: 'Cần cải thiện nhiều',
      2: 'Chưa hài lòng',
      3: 'Tạm ổn',
      4: 'Hài lòng',
      5: 'Rất hài lòng!'
    };

    view.innerHTML = `
      <section class="page-hero-header">
        <div>
          <span class="eyebrow-tag">PHẢN HỒI &amp; ĐÁNH GIÁ SẢN PHẨM</span>
          <h1 class="page-title" style="margin-top:6px;">Ý kiến phản hồi &amp; Đánh giá PEELVERSE</h1>
          <p style="color:var(--text-muted);font-size:0.95rem;margin-top:6px;max-width:700px;">
            Mỗi đánh giá và góp ý của bạn giúp nhóm PEELVERSE cải thiện công thức, mùi hương và hiệu quả làm sạch của dung dịch <strong>HOPE MVP</strong> tốt hơn mỗi ngày.
          </p>
        </div>
      </section>

      <section class="feedback-top-grid">
        <!-- Left: Product Rating Summary -->
        <aside class="feedback-summary-card">
          <div class="feedback-product-row">
            <img src="${heroBottle}" alt="Dung dịch lau bàn HOPE MVP PEELVERSE" class="feedback-prod-thumb" />
            <div>
              <span class="eyebrow-tag">MẪU THỬ HIỆN TẠI</span>
              <h2 class="serif-heading" style="font-size:1.45rem;margin:6px 0 4px;">HOPE MVP — 500ml</h2>
              <p style="font-size:0.84rem;color:var(--text-muted);">Dung dịch lau bàn sinh học chiết xuất từ vỏ cam, quýt, chanh, giấm trắng &amp; quế.</p>
            </div>
          </div>

          <div class="feedback-score-box">
            <div class="feedback-big-score">
              <strong>${avg.toFixed(1)}</strong>
              <div>
                <div class="feedback-stars-static" aria-label="Điểm trung bình ${avg.toFixed(1)} trên 5 sao">
                  ${renderStarsHtml(Math.round(avg))}
                </div>
                <span>Dựa trên ${totalCount} lượt đánh giá</span>
              </div>
            </div>

            <div class="feedback-bars">
              ${starCounts
                .map((row) => {
                  const pct = totalCount ? Math.round((row.count / totalCount) * 100) : 0;
                  return `
                  <div class="feedback-bar-row">
                    <span>${row.star} ★</span>
                    <div class="feedback-bar-track"><div class="feedback-bar-fill" style="width:${pct}%"></div></div>
                    <span class="feedback-bar-num">${row.count}</span>
                  </div>
                `;
                })
                .join('')}
            </div>
          </div>
        </aside>

        <!-- Right: Submit Feedback & Rating Form -->
        <form id="peelFeedbackForm" class="feedback-form-card" novalidate>
          <h2 class="serif-heading" style="font-size:1.5rem;margin-bottom:4px;">Gửi đánh giá &amp; góp ý của bạn</h2>
          <p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:16px;">Chọn số sao, điểm bạn ấn tượng và viết cảm nhận bên dưới.</p>

          <!-- Interactive Star Rating -->
          <div class="fb-field">
            <label class="fb-label">Đánh giá mức độ hài lòng *</label>
            <div class="fb-star-picker" id="fbStarPicker" role="radiogroup" aria-label="Chọn số sao đánh giá">
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) => `
                <button type="button" class="fb-star-btn is-lit" data-star="${n}" role="radio" aria-checked="${n === 5}" aria-label="${n} sao — ${ratingLabels[n]}">★</button>
              `
                )
                .join('')}
              <span class="fb-star-text" id="fbStarText">5/5 — Rất hài lòng!</span>
            </div>
          </div>

          <!-- Aspect Chips -->
          <div class="fb-field">
            <label class="fb-label">Điểm bạn ấn tượng hoặc muốn góp ý</label>
            <div class="fb-tags-wrap" id="fbTagsWrap">
              ${aspectTags
                .map(
                  (tag) => `
                <button type="button" class="fb-tag-chip" data-tag="${tag}" aria-pressed="false">${tag}</button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="fb-two-col">
            <div class="fb-field">
              <label for="fbName" class="fb-label">Tên của bạn *</label>
              <input id="fbName" type="text" required maxlength="60" placeholder="VD: Nguyễn Minh Anh" value="${escapeHtml(defaultName)}" />
            </div>
            <div class="fb-field">
              <label for="fbRole" class="fb-label">Vai trò</label>
              <select id="fbRole">
                <option value="Học sinh nội trú">Học sinh nội trú</option>
                <option value="Giáo viên">Giáo viên</option>
                <option value="Phụ huynh">Phụ huynh</option>
                <option value="Khách tham quan">Khách tham quan</option>
              </select>
            </div>
          </div>

          <div class="fb-field">
            <label for="fbComment" class="fb-label">Ý kiến phản hồi / Nhận xét sản phẩm *</label>
            <textarea id="fbComment" rows="3" required maxlength="500" placeholder="Chia sẻ cảm nhận về mùi hương, độ sạch, thiết kế chai hoặc đề xuất để PEELVERSE tốt hơn..."></textarea>
          </div>

          <div id="fbFormError" class="fb-error-msg hidden" role="alert"></div>

          <button type="submit" class="btn btn-primary" style="width:100%;">
            Gửi ý kiến phản hồi &amp; Đánh giá
          </button>
        </form>
      </section>

      <!-- Community Reviews Feed -->
      <section class="feedback-feed-section">
        <div class="feedback-feed-head">
          <h2 class="serif-heading" style="font-size:1.55rem;">Phản hồi từ cộng đồng (${filteredReviews.length})</h2>
          <div class="filter-pills" role="tablist" aria-label="Lọc đánh giá theo số sao">
            <button type="button" class="filter-pill ${reviewFilter === 'all' ? 'active' : ''}" data-rev-filter="all">Tất cả</button>
            <button type="button" class="filter-pill ${reviewFilter === '5' ? 'active' : ''}" data-rev-filter="5">5 sao</button>
            <button type="button" class="filter-pill ${reviewFilter === '4' ? 'active' : ''}" data-rev-filter="4">4 sao</button>
            <button type="button" class="filter-pill ${reviewFilter === 'low' ? 'active' : ''}" data-rev-filter="low">Góp ý (≤ 3 sao)</button>
          </div>
        </div>

        <div class="feedback-list">
          ${
            filteredReviews.length === 0
              ? `<div class="feedback-empty">Chưa có đánh giá nào thuộc bộ lọc này. Hãy là người đầu tiên gửi phản hồi nhé!</div>`
              : filteredReviews
                  .map(
                    (rev) => `
                <article class="feedback-item-card ${rev.isUserOwn ? 'is-user-own' : ''}">
                  <div class="feedback-item-top">
                    <div class="feedback-avatar" aria-hidden="true">${escapeHtml(String(rev.name || 'P').trim().charAt(0).toUpperCase())}</div>
                    <div class="feedback-author">
                      <div class="feedback-author-row">
                        <strong>${escapeHtml(rev.name)}</strong>
                        <span class="feedback-role-pill">${escapeHtml(rev.role || 'Thành viên')}</span>
                        ${rev.isUserOwn ? '<span class="feedback-own-pill">Của bạn</span>' : ''}
                      </div>
                      <div class="feedback-item-meta">
                        <span class="feedback-stars-inline">${renderStarsHtml(rev.rating)}</span>
                        <span>• ${escapeHtml(rev.createdAt || '')}</span>
                      </div>
                    </div>
                  </div>
                  <p class="feedback-item-comment">${escapeHtml(rev.comment)}</p>
                  ${
                    Array.isArray(rev.tags) && rev.tags.length > 0
                      ? `<div class="feedback-item-tags">${rev.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join('')}</div>`
                      : ''
                  }
                </article>
              `
                  )
                  .join('')
          }
        </div>
      </section>
    `;

    // Bind interactive star picker
    let selectedStar = 5;
    const starBtns = view.querySelectorAll('.fb-star-btn');
    const starText = view.querySelector('#fbStarText');

    const paintStars = (val) => {
      starBtns.forEach((b) => {
        const n = Number(b.dataset.star);
        b.classList.toggle('is-lit', n <= val);
      });
      if (starText) starText.textContent = `${val}/5 — ${ratingLabels[val] || ''}`;
    };

    starBtns.forEach((btn) => {
      const n = Number(btn.dataset.star);
      btn.addEventListener('mouseenter', () => paintStars(n));
      btn.addEventListener('click', () => {
        selectedStar = n;
        starBtns.forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.star) === selectedStar)));
        paintStars(selectedStar);
      });
    });

    const picker = view.querySelector('#fbStarPicker');
    if (picker) {
      picker.addEventListener('mouseleave', () => paintStars(selectedStar));
    }

    // Bind tag multi-select chips
    const selectedTags = new Set();
    view.querySelectorAll('.fb-tag-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const tag = chip.dataset.tag;
        if (selectedTags.has(tag)) {
          selectedTags.delete(tag);
          chip.classList.remove('is-selected');
          chip.setAttribute('aria-pressed', 'false');
        } else {
          selectedTags.add(tag);
          chip.classList.add('is-selected');
          chip.setAttribute('aria-pressed', 'true');
        }
      });
    });

    // Bind review filter pills
    view.querySelectorAll('[data-rev-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        reviewFilter = btn.dataset.revFilter;
        renderFeedback(view);
      });
    });

    // Bind submit form
    const form = view.querySelector('#peelFeedbackForm');
    const errBox = view.querySelector('#fbFormError');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (view.querySelector('#fbName').value || '').trim();
        const role = view.querySelector('#fbRole').value || 'Thành viên';
        const comment = (view.querySelector('#fbComment').value || '').trim();

        if (!name || name.length < 2) {
          errBox.textContent = 'Vui lòng nhập tên của bạn (ít nhất 2 ký tự).';
          errBox.classList.remove('hidden');
          view.querySelector('#fbName').focus();
          return;
        }
        if (!comment || comment.length < 8) {
          errBox.textContent = 'Vui lòng chia sẻ nhận xét hoặc góp ý chi tiết hơn một chút (ít nhất 8 ký tự).';
          errBox.classList.remove('hidden');
          view.querySelector('#fbComment').focus();
          return;
        }
        errBox.classList.add('hidden');

        const now = new Date();
        const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const newReview = {
          id: `rev-${Date.now()}`,
          name,
          role,
          rating: selectedStar,
          tags: Array.from(selectedTags),
          comment,
          createdAt: dateStr,
          isUserOwn: true
        };

        reviews.unshift(newReview);
        saveReviews(reviews);
        insertReviewToSupabase(newReview).then((success) => {
          if (success) {
           showToast('Cảm ơn bạn! Ý kiến phản hồi & đánh giá đã được ghi nhận.');
           } else {
           showToast('Không thể đồng bộ đánh giá lên máy chủ!');
        reviewFilter = 'all';
        triggerEcoConfetti()
        renderFeedback(view);
      });
    }
  }

  function renderStarsHtml(count) {
    const n = Math.max(1, Math.min(5, Number(count) || 5));
    return `${'★'.repeat(n)}${'☆'.repeat(5 - n)}`;
  }

  // ===== SMART LIVE SEARCH / COMMAND PALETTE =====
  function normalizeVi(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd');
  }

  function highlightMatch(text, query) {
    if (!query) return escapeHtml(text);
    const normText = normalizeVi(text);
    const normQuery = normalizeVi(query).trim();
    if (!normQuery) return escapeHtml(text);
    const idx = normText.indexOf(normQuery);
    if (idx === -1) return escapeHtml(text);
    const before = escapeHtml(text.slice(0, idx));
    const hit = escapeHtml(text.slice(idx, idx + normQuery.length));
    const after = escapeHtml(text.slice(idx + normQuery.length));
    return `${before}<mark class="search-mark">${hit}</mark>${after}`;
  }

  function loadRecentSearches() {
    try {
      const raw = localStorage.getItem(RECENT_SEARCH_KEY);
      const arr = JSON.parse(raw || '[]');
      return Array.isArray(arr) ? arr.slice(0, 4) : [];
    } catch {
      return [];
    }
  }

  function saveRecentSearch(q) {
    const clean = q.trim();
    if (!clean || clean.length < 2) return;
    const prev = loadRecentSearches().filter((x) => normalizeVi(x) !== normalizeVi(clean));
    prev.unshift(clean);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(prev.slice(0, 4)));
  }

  function setupSearch() {
    const input = document.getElementById('globalSearch');
    const dropdown = document.getElementById('searchDropdown');
    const kbdEl = document.getElementById('searchShortcutKbd');
    if (!input || !dropdown) return;

    if (kbdEl) {
      const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
      kbdEl.textContent = isMac ? '⌘K' : 'Ctrl K';
    }

    const navEntries = [
      { title: 'Khám phá (Trang chủ)', desc: 'Tổng quan dự án PEELVERSE & dung dịch HOPE MVP', group: 'Điều hướng', action: () => navigate('home') },
      { title: 'Về PEELVERSE', desc: 'Ý tưởng khởi nguồn từ nhà ăn nội trú và giá trị cộng đồng', group: 'Điều hướng', action: () => navigate('about') },
      { title: 'Phòng Lab — Kiến thức khoa học', desc: '6 thành phần tương tác: Vỏ cam, chanh, quýt, giấm, nước, quế', group: 'Điều hướng', action: () => navigate('science') },
      { title: 'Quy trình làm PEELVERSE', desc: 'Các bước sơ chế, xào vỏ cam, làm ấm, ngâm, lọc và đóng chai', group: 'Điều hướng', action: () => navigate('process') },
      { title: 'Trò chơi nhập vai 5 bước (BabyBus)', desc: 'Thu gom vỏ cam, sơ chế, nấu 1:1, lọc dung dịch & đóng chai', group: 'Trò chơi', action: () => navigate('game', 'roleplay') },
      { title: 'Trò chơi Phân loại rác (3 cấp độ)', desc: 'Kéo thả phân loại rác & trắc nghiệm ngẫu nhiên 3/10 câu hỏi', group: 'Trò chơi', action: () => navigate('game', 'waste') },
      { title: 'Phản hồi & Đánh giá sản phẩm', desc: 'Chấm sao, gửi ý kiến góp ý và xem nhận xét cộng đồng', group: 'Điều hướng', action: () => navigate('feedback') }
    ];

    const searchIndex = [
      ...navEntries.map((n) => ({
        ...n,
        searchBlob: normalizeVi(`${n.title} ${n.desc} ${n.group}`)
      })),
      ...(DATA.scienceIngredients || []).map((ing) => ({
        title: `${ing.emoji} ${ing.name}`,
        desc: ing.compounds.map((c) => `${c.name}: ${c.effect}`).join(' • '),
        group: 'Kiến thức khoa học',
        searchBlob: normalizeVi(`${ing.name} ${ing.category} ${ing.shortRole} ${ing.compounds.map((c) => `${c.name} ${c.effect}`).join(' ')}`),
        action: () => navigate('science', ing.id)
      })),
      ...(DATA.processSteps || []).map((p) => ({
        title: `Bước ${p.step}: ${p.title}`,
        desc: p.purpose,
        group: 'Quy trình làm',
        searchBlob: normalizeVi(`buoc ${p.step} ${p.title} ${p.bullets.join(' ')} ${p.purpose}`),
        action: () => {
          navigate('process');
          focusElementWithPulse(`[data-step-card="${p.step}"]`);
        }
      })),
      {
        title: `Liên hệ Zalo: ${CONTACT.zalo}`,
        desc: 'Mở hộp thoại liên hệ nhanh hoặc nhắn Zalo hỗ trợ PEELVERSE',
        group: 'Liên hệ',
        searchBlob: normalizeVi(`lien he contact zalo ${CONTACT.zalo} ho tro`),
        action: () => openContactModal()
      },
      {
        title: `Email: ${CONTACT.email}`,
        desc: 'Gửi email hoặc sao chép địa chỉ liên hệ dự án PEELVERSE',
        group: 'Liên hệ',
        searchBlob: normalizeVi(`lien he contact email ${CONTACT.email}`),
        action: () => openContactModal()
      }
    ];

    const quickChips = ['Vỏ cam', 'Limonene', 'Quy trình', 'Phân loại rác', 'Về PEELVERSE', 'Đánh giá'];
    let flatMatches = [];
    let activeIdx = -1;

    function openItem(item, queryUsed) {
      if (queryUsed) saveRecentSearch(queryUsed);
      item.action();
      input.value = '';
      dropdown.classList.add('hidden');
      const sp = document.getElementById('searchBarPanel');
      if (sp) sp.classList.add('hidden');
      input.blur();
    }

    function movePsearchSheet(listEl, rowEl) {
      if (!listEl) return;
      const sheet = listEl.querySelector('.psearch__sheet');
      if (!sheet) return;
      if (!rowEl) {
        sheet.style.opacity = '0';
        return;
      }
      sheet.style.opacity = '1';
      sheet.style.transform = `translate3d(0, ${rowEl.offsetTop}px, 0)`;
      sheet.style.height = `${rowEl.offsetHeight}px`;
    }

    function updateActiveHighlight() {
      const listEl = dropdown.querySelector('.psearch__list');
      const rows = dropdown.querySelectorAll('.psearch__row[data-midx]');
      let activeRow = null;
      rows.forEach((row, i) => {
        const isHit = i === activeIdx;
        row.classList.toggle('is-active', isHit);
        if (isHit) {
          activeRow = row;
          row.scrollIntoView({ block: 'nearest' });
        }
      });
      movePsearchSheet(listEl, activeRow);
    }

    function renderChipsHtml(count) {
      const chipColors = ['#EDE5D6', '#E4ECE5', '#F3E5DA', '#E6E9E4', '#EFE6DC', '#E2E9E5'];
      return `
        <div class="psearch__chips" aria-label="Từ khóa gợi ý">
          <button type="button" class="psearch__chip psearch__chip--lead" data-reset-search>
            <span class="psearch__count">${count}</span>
            <span>Gợi ý nhanh</span>
          </button>
          ${quickChips
            .map(
              (c, idx) => `
            <button type="button" class="psearch__chip" style="background:${chipColors[idx % chipColors.length]};" data-chip="${c}">
              <span class="psearch__chip-x" aria-hidden="true">→</span>
              <span>${c}</span>
            </button>
          `
            )
            .join('')}
        </div>
      `;
    }

    function bindListHover(listEl) {
      if (!listEl) return;
      listEl.addEventListener('pointerover', (e) => {
        const row = e.target.closest('.psearch__row');
        if (row && listEl.contains(row)) movePsearchSheet(listEl, row);
      });
      listEl.addEventListener('pointerleave', () => {
        const activeRow = listEl.querySelector('.psearch__row.is-active');
        movePsearchSheet(listEl, activeRow);
      });
    }

    function renderDropdown() {
      const rawQ = input.value.trim();
      const normQ = normalizeVi(rawQ);
      activeIdx = -1;

      if (!normQ) {
        flatMatches = [];
        const recents = loadRecentSearches();
        dropdown.innerHTML = `
          <div class="psearch__panel">
            <div class="psearch__head">
              <span class="psearch__head-label">${recents.length > 0 ? 'Tìm kiếm gần đây' : 'Khám phá nhanh PEELVERSE'}</span>
              ${
                recents.length > 0
                  ? `<button type="button" class="psearch__action" id="clearRecentSearchBtn">Xóa tất cả</button>`
                  : `<span class="psearch__head-label">${searchIndex.length} mục</span>`
              }
            </div>
            <ul class="psearch__list">
              <div class="psearch__sheet" aria-hidden="true"></div>
              ${
                recents.length > 0
                  ? recents
                      .map(
                        (r, idx) => `
                <li class="psearch__row" data-recent-row="${idx}">
                  <span class="psearch__divider" aria-hidden="true"></span>
                  <div class="psearch__row-body" data-chip="${escapeHtml(r)}">
                    <div class="psearch__tile" aria-hidden="true">
                      <div class="psearch__tile-art" style="background:#E3F1DF;display:grid;place-items:center;color:#28613D;font-family:'Cormorant Garamond',serif;font-size:28px;font-weight:600;">
                        ${escapeHtml(String(r).trim().charAt(0).toUpperCase())}
                      </div>
                    </div>
                    <div class="psearch__row-text">
                      <div class="psearch__row-title">${escapeHtml(r)}</div>
                      <div class="psearch__row-sub">Tìm kiếm gần đây</div>
                    </div>
                    <div class="psearch__remove-slot">
                      <button type="button" class="psearch__remove" data-remove-recent="${escapeHtml(r)}" aria-label="Xóa ${escapeHtml(r)}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                      </button>
                    </div>
                  </div>
                </li>
              `
                      )
                      .join('')
                  : `
                <li class="psearch__empty">
                  <div>Gõ có dấu hoặc không dấu (VD: <strong>vo cam</strong>, <strong>limonene</strong>, <strong>quy trinh</strong>, <strong>phan loai rac</strong>) hoặc chọn từ khóa bên dưới.</div>
                </li>
              `
              }
            </ul>
            ${renderChipsHtml(quickChips.length)}
          </div>
          <div class="psearch__foot"></div>
        `;

        bindListHover(dropdown.querySelector('.psearch__list'));

        dropdown.querySelectorAll('[data-chip]').forEach((el) => {
          el.addEventListener('click', (e) => {
            if (e.target.closest('[data-remove-recent]')) return;
            input.value = el.dataset.chip;
            renderDropdown();
            input.focus();
          });
        });

        dropdown.querySelectorAll('[data-remove-recent]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const term = btn.dataset.removeRecent;
            const nextRecents = loadRecentSearches().filter((x) => x !== term);
            localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(nextRecents));
            renderDropdown();
          });
        });

        const clearBtn = dropdown.querySelector('#clearRecentSearchBtn');
        if (clearBtn) {
          clearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            localStorage.removeItem(RECENT_SEARCH_KEY);
            renderDropdown();
          });
        }
        dropdown.classList.remove('hidden');
        return;
      }

      flatMatches = searchIndex.filter((item) => item.searchBlob.includes(normQ)).slice(0, 10);

      dropdown.innerHTML = `
        <div class="psearch__panel">
          <div class="psearch__head">
            <span class="psearch__head-label">Kết quả tìm kiếm</span>
            <button type="button" class="psearch__action" id="clearQueryBtn">Xóa từ khóa</button>
          </div>
          <ul class="psearch__list">
            <div class="psearch__sheet" aria-hidden="true"></div>
            ${
              flatMatches.length === 0
                ? `<li class="psearch__empty"><div>Không tìm thấy kết quả cho "<strong>${escapeHtml(rawQ)}</strong>". Thử từ khóa như <em>vỏ cam, limonene, quy trình, phân loại rác</em>.</div></li>`
                : flatMatches
                    .map((item, idx) => {
                      const badgeChar = (item.group || 'P').trim().charAt(0).toUpperCase();
                      return `
                <li class="psearch__row" role="option" data-midx="${idx}">
                  <span class="psearch__divider" aria-hidden="true"></span>
                  <div class="psearch__row-body">
                    <div class="psearch__tile" aria-hidden="true">
                      <div class="psearch__tile-art" style="background:#78B982;display:grid;place-items:center;color:#FFFFFF;font-family:'Cormorant Garamond',serif;font-size:28px;font-weight:600;">
                        ${badgeChar}
                      </div>
                    </div>
                    <div class="psearch__row-text">
                      <div class="psearch__row-title">${highlightMatch(item.title, rawQ)}</div>
                      <div class="psearch__row-sub">${escapeHtml(item.group)} • ${highlightMatch(item.desc, rawQ)}</div>
                    </div>
                  </div>
                </li>
              `;
                    })
                    .join('')
            }
          </ul>
          ${renderChipsHtml(flatMatches.length)}
        </div>
        <div class="psearch__foot"></div>
      `;

      bindListHover(dropdown.querySelector('.psearch__list'));

      const clearQueryBtn = dropdown.querySelector('#clearQueryBtn');
      if (clearQueryBtn) {
        clearQueryBtn.addEventListener('click', () => {
          input.value = '';
          renderDropdown();
          input.focus();
        });
      }

      dropdown.querySelectorAll('[data-chip]').forEach((chip) => {
        chip.addEventListener('click', () => {
          input.value = chip.dataset.chip;
          renderDropdown();
          input.focus();
        });
      });

      dropdown.querySelectorAll('.psearch__row[data-midx]').forEach((row) => {
        row.addEventListener('click', () => {
          const idx = Number(row.dataset.midx);
          openItem(flatMatches[idx], rawQ);
        });
      });

      if (flatMatches.length > 0) {
        activeIdx = 0;
        updateActiveHighlight();
      }
      dropdown.classList.remove('hidden');
    }

    input.addEventListener('focus', renderDropdown);
    input.addEventListener('input', renderDropdown);

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dropdown.classList.add('hidden');
        input.blur();
        return;
      }
      if (flatMatches.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % flatMatches.length;
        updateActiveHighlight();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + flatMatches.length) % flatMatches.length;
        updateActiveHighlight();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = flatMatches[activeIdx >= 0 ? activeIdx : 0];
        if (chosen) openItem(chosen, input.value.trim());
      }
    });

    const searchPanel = document.getElementById('searchBarPanel');
    const searchTriggerBtn = document.getElementById('searchTriggerBtn');
    const closeSearchPanelBtn = document.getElementById('closeSearchPanelBtn');

    const openSearchPanel = () => {
      if (searchPanel) searchPanel.classList.remove('hidden');
      input.focus();
      renderDropdown();
    };
    const closeSearchPanel = () => {
      if (searchPanel) searchPanel.classList.add('hidden');
      dropdown.classList.add('hidden');
      input.blur();
    };

    if (searchTriggerBtn) {
      searchTriggerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (searchPanel && !searchPanel.classList.contains('hidden')) closeSearchPanel();
        else openSearchPanel();
      });
    }
    if (closeSearchPanelBtn) closeSearchPanelBtn.addEventListener('click', closeSearchPanel);

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearchPanel();
      } else if (e.key === 'Escape' && searchPanel && !searchPanel.classList.contains('hidden')) {
        closeSearchPanel();
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#searchBarPanel') && !e.target.closest('#searchTriggerBtn')) {
        if (searchPanel) searchPanel.classList.add('hidden');
        dropdown.classList.add('hidden');
      }
    });
  }

  // ===== CONTACT MODAL & CLIPBOARD COPY =====
  function copyTextWithFallback(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  function handleCopyButtonClick(btn) {
    const text = btn.dataset.copy;
    const label = btn.dataset.copyLabel || 'nội dung';
    const isTextMode = btn.dataset.copyMode === 'text';
    if (!text) return;

    copyTextWithFallback(text).then(() => {
      if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
      btn.classList.add('copied');
      btn.innerHTML = isTextMode ? `${PVIcon('check', 15)} <span>Đã sao chép!</span>` : PVIcon('check', 15);
      showToast(`Đã sao chép ${label}: ${text}`);
      clearTimeout(Number(btn.dataset.copyTimer || 0));
      const t = setTimeout(() => {
        btn.classList.remove('copied');
        btn.innerHTML = btn.dataset.origHtml;
      }, 1800);
      btn.dataset.copyTimer = String(t);
    });
  }

  function openContactModal() {
    const overlay = document.getElementById('contactOverlay');
    if (!overlay) return;
    const userMenu = document.getElementById('userAccountMenu');
    if (userMenu) userMenu.classList.add('hidden');
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
  }

  function closeContactModal() {
    const overlay = document.getElementById('contactOverlay');
    if (!overlay) return;
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  }

  // ===== INIT =====
  document.addEventListener('DOMContentLoaded', () => {
    const topbarHeader = document.getElementById('topbar');
    const backToTopBtn = document.getElementById('backToTopBtn');
    const onScroll = () => {
      const y = window.scrollY;
      if (topbarHeader) topbarHeader.classList.toggle('scrolled', y > 8);
      if (backToTopBtn) backToTopBtn.classList.toggle('visible', y > 320);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      });
    }

    const menuContactBtn = document.getElementById('menuContactBtn');
    const closeContactBtn = document.getElementById('closeContactBtn');
    const contactOverlay = document.getElementById('contactOverlay');
    if (menuContactBtn) {
      menuContactBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openContactModal();
      });
    }
    if (closeContactBtn) closeContactBtn.addEventListener('click', closeContactModal);
    if (contactOverlay) {
      contactOverlay.addEventListener('click', (e) => {
        if (e.target === contactOverlay) closeContactModal();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeContactModal();
      }
    });

    document.addEventListener('click', (e) => {
      const copyEl = e.target.closest('[data-copy]');
      if (copyEl) {
        e.preventDefault();
        handleCopyButtonClick(copyEl);
        return;
      }
      const routeEl = e.target.closest('[data-route]');
      if (routeEl) {
        e.preventDefault();
        navigate(routeEl.dataset.route);
      }
    });

    setupSearch();
    syncActiveNav(currentRoute);
    render();
  });
})();
