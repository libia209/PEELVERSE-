(() => {
  const DATA = window.PEELVERSE_DATA || { ingredients: [], processSteps: [], scienceTopics: [] };
  const GAMES = window.PEELVERSE_GAMES;
  let currentRoute = 'home';
  let labTab = 'ingredients';

  function getRouteFromUrl() {
    const route = new URLSearchParams(window.location.search).get('route');
    return ['home', 'lab', 'ingredients', 'process', 'science', 'game'].includes(route) ? route : 'home';
  }

  function syncNav(route) {
    document.querySelectorAll('[data-route]').forEach((el) => {
      const key = el.dataset.route;
      el.classList.toggle('active', key === route || (route === 'lab' && key === 'lab') || (['ingredients', 'process', 'science'].includes(route) && key === 'lab'));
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
    else if (['lab', 'ingredients', 'process', 'science'].includes(route)) {
      labTab = route === 'lab' ? 'ingredients' : route;
      navigate('lab');
    } else navigate('home');
  });
})();
