(() => {
  const DATA = window.PEELVERSE_DATA || { ingredients: [], processSteps: [], scienceTopics: [] };
  const GAMES = window.PEELVERSE_GAMES;
  let currentRoute = 'home';
  let labTab = 'ingredients';

  function getRouteFromUrl() {
    const route = new URLSearchParams(window.location.search).get('route');
    return ['home', 'about', 'lab', 'ingredients', 'process', 'science', 'game'].includes(route) ? route : 'home';
  }

  function syncNav(route) {
    document.querySelectorAll('[data-route]').forEach((el) => {
      const key = el.dataset.route;
      el.classList.toggle('active', key === route);
    });
  }

  function renderLab() {
    const view = document.getElementById('appView');
    if (!view) return;

    const tabs = [
      ['ingredients', 'Nguyên liệu'],
      ['process', 'Quy trình'],
      ['science', 'Khoa học & pH']
    ];

    if (labTab === 'ingredients') {
      view.innerHTML = `
        <div class="page-hero-header"><div><span class="eyebrow-tag">PHÒNG LAB</span><h1 class="page-title">Nguyên liệu nghiên cứu</h1></div></div>
        <div class="filter-bar"><div class="filter-pills">${tabs.map(([id, label]) => `<button type="button" class="filter-pill ${labTab === id ? 'active' : ''}" data-lab-tab="${id}">${label}</button>`).join('')}</div></div>
        <section class="ingredients-grid">${DATA.ingredients.map((item) => `<article class="ingredient-card"><div class="ingredient-media"><img src="${item.image}" alt="${item.name}"></div><div class="ingredient-footer"><span class="ingredient-name">${item.emoji || ''} ${item.name}</span></div><p class="ingredient-short-role">${item.shortRole || ''}</p></article>`).join('')}</section>
      `;
    } else if (labTab === 'process') {
      view.innerHTML = `
        <div class="page-hero-header"><div><span class="eyebrow-tag">PHÒNG LAB</span><h1 class="page-title">Quy trình thực hiện</h1></div></div>
        <div class="filter-bar"><div class="filter-pills">${tabs.map(([id, label]) => `<button type="button" class="filter-pill ${labTab === id ? 'active' : ''}" data-lab-tab="${id}">${label}</button>`).join('')}</div></div>
        <section class="process-timeline">${DATA.processSteps.map((step) => `<article class="process-card"><div class="process-card-body"><h3>Bước ${step.step}: ${step.title}</h3><p><strong>${step.summary}</strong></p><p>${step.details}</p></div></article>`).join('')}</section>
      `;
    } else {
      view.innerHTML = `
        <div class="page-hero-header"><div><span class="eyebrow-tag">PHÒNG LAB</span><h1 class="page-title">Khoa học &amp; pH</h1></div></div>
        <div class="filter-bar"><div class="filter-pills">${tabs.map(([id, label]) => `<button type="button" class="filter-pill ${labTab === id ? 'active' : ''}" data-lab-tab="${id}">${label}</button>`).join('')}</div></div>
        <section class="science-grid">${DATA.scienceTopics.map((topic) => `<article class="science-card"><h3>${topic.title}</h3><p>${topic.subtitle}</p><p>${topic.summary}</p></article>`).join('')}</section>
      `;
    }

    view.querySelectorAll('[data-lab-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        labTab = btn.dataset.labTab;
        renderLab();
      });
    });
  }

  function renderHome() {
    const view = document.getElementById('appView');
    if (!view) return;
    view.innerHTML = `
      <section class="editorial-hero">
        <div class="editorial-hero-copy">
          <span class="eyebrow-tag">PEELVERSE • FROM PEEL TO PURPOSE</span>
          <h1 class="editorial-hero-title">Tận dụng vỏ trái cây cho các giải pháp nghiên cứu và làm sạch hằng ngày.</h1>
          <p class="editorial-hero-desc">Khám phá nguyên liệu, quy trình, kiến thức khoa học và mô phỏng PEELVERSE.</p>
          <div class="editorial-hero-actions">
            <button type="button" class="btn btn-primary" data-route="lab">Vào Phòng Lab</button>
            <button type="button" class="btn btn-secondary" data-route="game">Mở Mô phỏng</button>
          </div>
        </div>
        <figure class="editorial-hero-figure">
          <div class="editorial-figure-frame"><img src="assets/images/hero-peel.jpg" alt="Vỏ cam PEELVERSE"></div>
        </figure>
      </section>
    `;
  }

  function renderAbout() {
    const view = document.getElementById('appView');
    if (!view) return;
    view.innerHTML = `
      <style>
        .about-peelverse-card {
          display: grid;
          grid-template-columns: minmax(0, 3fr) minmax(280px, 2fr);
          gap: clamp(24px, 3.5vw, 44px);
          align-items: center;
          margin: 0;
          padding: clamp(24px, 3vw, 38px);
          background: #f5f9f3;
          border: 1px solid #dfebdc;
          border-radius: 12px;
        }
        .about-peelverse-copy { min-width: 0; }
        .about-peelverse-kicker {
          display: block;
          margin-bottom: 8px;
          color: #7a846e;
          font-family: 'Be Vietnam Pro', sans-serif;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }
        .about-peelverse-title {
          margin: 0 0 18px;
          color: #28613d;
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-size: clamp(2rem, 4vw, 3.1rem);
          font-weight: 600;
          line-height: 1.08;
        }
        .about-peelverse-text {
          margin: 0;
          color: #35503b;
          font-family: 'Be Vietnam Pro', sans-serif;
          font-size: 0.94rem;
          line-height: 1.78;
          text-align: justify;
        }
        .about-peelverse-visual {
          position: relative;
          min-height: 420px;
          margin: 0;
          overflow: hidden;
          border: 1px solid #d9e7d6;
          border-radius: 10px;
          background: #edf4ea;
        }
        .about-peelverse-visual img {
          width: 100%;
          height: 100%;
          min-height: 420px;
          display: block;
          object-fit: cover;
          object-position: center;
        }
        .about-peelverse-visual figcaption {
          position: absolute;
          right: 12px;
          bottom: 12px;
          max-width: calc(100% - 24px);
          padding: 6px 9px;
          border: 1px solid rgba(40,97,61,0.12);
          border-radius: 4px;
          background: rgba(255,255,255,0.88);
          color: #28613d;
          font-family: 'Be Vietnam Pro', sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        @media (max-width: 900px) {
          .about-peelverse-card { grid-template-columns: 1fr; gap: 22px; }
          .about-peelverse-visual,
          .about-peelverse-visual img { min-height: 280px; }
          .about-peelverse-text { text-align: left; }
        }
        @media (max-width: 520px) {
          .about-peelverse-card { padding: 18px 14px; }
          .about-peelverse-title { font-size: 2rem; }
          .about-peelverse-text { font-size: 0.88rem; line-height: 1.68; }
          .about-peelverse-visual,
          .about-peelverse-visual img { min-height: 220px; }
        }
      </style>

      <div class="page-hero-header">
        <div>
          <span class="eyebrow-tag">KHỞI NGUỒN DỰ ÁN</span>
          <h1 class="page-title">Về PEELVERSE</h1>
        </div>
      </div>

      <section id="about-peelverse" class="about-peelverse-card" aria-labelledby="about-peelverse-title">
        <div class="about-peelverse-copy">
          <span class="about-peelverse-kicker">Câu chuyện của chúng tôi</span>
          <h2 id="about-peelverse-title" class="about-peelverse-title">Từ trải nghiệm thường ngày đến ý tưởng xanh</h2>
          <p class="about-peelverse-text">PEELVERSE được hình thành từ những trải nghiệm thực tế trong môi trường học đường nội trú của chúng tôi. Tại đây, chúng tôi cùng nhau học tập, sinh hoạt và chia sẻ những khoảnh khắc thường ngày. Trong đó, giờ ăn không chỉ là thời gian nghỉ ngơi mà còn là khoảng thời gian mọi người có thể thoải mái trò chuyện, gắn kết và chia sẻ niềm vui cùng nhau.</p>
          <p class="about-peelverse-text" style="margin-top:16px;">Tuy nhiên, qua quá trình sinh hoạt, chúng tôi nhận thấy bàn ăn thường xuất hiện những mùi khó chịu, ảnh hưởng đến trải nghiệm của mọi người. Bên cạnh đó, một lượng lớn vỏ trái cây, đặc biệt là vỏ cam, quýt sau mỗi bữa ăn thường bị bỏ đi. Nếu không được xử lý kịp thời, những loại rác hữu cơ này có thể phân hủy, phát sinh mùi hôi và gây ảnh hưởng đến môi trường xung quanh.</p>
          <p class="about-peelverse-text" style="margin-top:16px;">Từ những quan sát gần gũi ấy, chúng tôi bắt đầu đặt ra câu hỏi: Liệu những thứ tưởng chừng như bỏ đi có thể trở thành một giải pháp hữu ích cho chính vấn đề chúng ta đang gặp phải? Đó cũng chính là nguồn cảm hứng để PEELVERSE ra đời – một dự án hướng đến việc tận dụng vỏ trái cây để nghiên cứu, phát triển sản phẩm hỗ trợ làm sạch bề mặt bàn ăn, đồng thời góp phần giảm thiểu rác thải hữu cơ và lan tỏa ý thức bảo vệ môi trường từ những hành động nhỏ trong cuộc sống hằng ngày.</p>
        </div>
        <figure class="about-peelverse-visual">
          <img src="assets/images/1796389027765_7459579527107230676_7459579527107230676_4b207ef290ceeb3d43a5d63af8aa4557.jpg?v=2" alt="Học sinh trong giờ ăn tại môi trường nội trú">
          <figcaption>Hoạt động thường ngày tại trường nội trú</figcaption>
        </figure>
      </section>
    `;
  }

  function renderGame() {
    const view = document.getElementById('appView');
    if (!view) return;
    view.innerHTML = '<div id="peelLabMount" class="peel-lab-mount"></div>';
    const mount = view.querySelector('#peelLabMount');
    if (mount && GAMES && GAMES.mountLab) GAMES.mountLab(mount, () => {});
  }

  function navigate(route) {
    if (GAMES && GAMES.cleanup) GAMES.cleanup();
    if (route === 'lab' || ['ingredients', 'process', 'science'].includes(route)) {
      if (['ingredients', 'process', 'science'].includes(route)) labTab = route;
      currentRoute = 'lab';
      renderLab();
    } else if (route === 'game') {
      currentRoute = 'game';
      renderGame();
    } else if (route === 'about') {
      currentRoute = 'about';
      renderAbout();
    } else {
      currentRoute = 'home';
      renderHome();
    }
    syncNav(currentRoute);
    window.history.replaceState({}, document.title, currentRoute === 'home' ? window.location.pathname : `?route=${currentRoute}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.addEventListener('click', (event) => {
      const routeEl = event.target.closest('[data-route]');
      if (routeEl) {
        event.preventDefault();
        navigate(routeEl.dataset.route);
      }
    });

    const route = getRouteFromUrl();
    if (route === 'game') navigate('game');
    else if (route === 'about') navigate('about');
    else if (['lab', 'ingredients', 'process', 'science'].includes(route)) {
      labTab = route === 'lab' ? 'ingredients' : route;
      navigate('lab');
    } else navigate('home');
  });
})();
