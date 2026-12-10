(() => {
  // =========================================================================
  // PEELVERSE BIO-LAB CUSTOM SVG ASSET LIBRARY (ZERO EMOJIS, POTION-CRAFT DEPTH)
  // =========================================================================

  // 4 distinct asymmetric organic peeled citrus silhouettes (curved rind + white albedo inner rim)
  const PEEL_SHAPES = [
    {
      // Crescent curl peel
      outer: 'M14 58 C10 34, 28 14, 62 12 C86 11, 108 24, 114 42 C104 52, 84 46, 66 50 C46 54, 30 72, 14 58 Z',
      albedo: 'M19 55 C24 44, 44 38, 68 38 C86 38, 100 44, 110 42 C100 51, 82 47, 65 50 C46 54, 30 69, 19 55 Z',
      pores: [[28,36],[38,27],[50,23],[64,21],[79,23],[92,29],[45,35],[59,31],[74,31],[88,35],[33,44]],
      sparkle: [[30,22],[84,18]]
    },
    {
      // S-ribbon twisted peel
      outer: 'M10 44 C18 20, 44 12, 66 24 C82 32, 98 20, 116 32 C114 54, 92 66, 70 58 C52 52, 34 68, 10 44 Z',
      albedo: 'M16 44 C26 52, 46 46, 66 49 C84 52, 100 48, 112 37 C107 53, 89 63, 70 57 C52 51, 34 64, 16 44 Z',
      pores: [[24,33],[36,24],[50,24],[62,31],[78,34],[94,31],[104,36],[44,38],[58,41],[82,44],[30,42]],
      sparkle: [[42,16],[98,22]]
    },
    {
      // Broad cupped peel wedge
      outer: 'M16 52 C14 26, 40 10, 72 14 C98 18, 116 36, 108 58 C94 68, 72 58, 52 60 C34 62, 20 66, 16 52 Z',
      albedo: 'M21 53 C30 43, 52 40, 74 43 C90 45, 100 50, 106 56 C92 65, 72 57, 52 59 C36 61, 24 63, 21 53 Z',
      pores: [[30,36],[42,24],[58,21],[74,22],[88,28],[98,38],[46,35],[62,32],[78,34],[90,41],[35,44]],
      sparkle: [[52,14],[95,24]]
    },
    {
      // Torn aromatic citrus ribbon
      outer: 'M12 40 C24 14, 58 12, 84 22 C102 29, 114 44, 106 60 C92 56, 80 64, 62 56 C42 47, 26 62, 12 40 Z',
      albedo: 'M17 42 C30 48, 46 39, 64 46 C79 52, 92 48, 104 57 C91 55, 80 63, 62 55 C42 47, 27 59, 17 42 Z',
      pores: [[28,29],[42,22],[58,22],[74,26],[88,33],[97,44],[40,34],[56,33],[72,37],[84,42],[24,38]],
      sparkle: [[24,18],[78,16]]
    }
  ];

  function peelSvg(opts = {}) {
    const { type = 'clean', shapeIdx = 0, uid = 'p0' } = opts;
    const shape = PEEL_SHAPES[shapeIdx % PEEL_SHAPES.length];

    let gradStops = '';
    let albedoStops = '';
    let poreColor = '#b45309';
    let defectLayer = '';
    let puddleLayer = '';
    let sparkleLayer = '';

    if (type === 'clean') {
      gradStops = `
        <stop offset="0%" stop-color="#ffb347"/>
        <stop offset="48%" stop-color="#f97316"/>
        <stop offset="100%" stop-color="#c2410c"/>
      `;
      albedoStops = `
        <stop offset="0%" stop-color="#fffdf8"/>
        <stop offset="100%" stop-color="#f3dfc0"/>
      `;
      poreColor = '#9a3412';
      sparkleLayer = shape.sparkle
        .map(
          ([x, y]) =>
            `<path d="M${x} ${y - 4.5} L${x + 1.2} ${y - 1.2} L${x + 4.5} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4.5} L${x - 1.2} ${y + 1.2} L${x - 4.5} ${y} L${x - 1.2} ${y - 1.2} Z" fill="#fef3c7" opacity="0.92"/>`
        )
        .join('');
    } else if (type === 'mold') {
      gradStops = `
        <stop offset="0%" stop-color="#c89b54"/>
        <stop offset="55%" stop-color="#9a6c34"/>
        <stop offset="100%" stop-color="#6b4b22"/>
      `;
      albedoStops = `
        <stop offset="0%" stop-color="#e7e2cf"/>
        <stop offset="100%" stop-color="#c9c2a8"/>
      `;
      poreColor = '#5c3f1c';
      defectLayer = `
        <g opacity="0.94">
          <path d="M36 28 C44 19, 60 22, 62 32 C64 41, 48 45, 38 39 C32 35, 32 31, 36 28 Z" fill="#4d7c0f"/>
          <path d="M40 30 C45 25, 54 26, 56 32 C57 37, 48 39, 42 36 Z" fill="#a3b18a" opacity="0.82"/>
          <path d="M74 26 C82 22, 95 27, 94 36 C93 43, 81 45, 74 39 C70 35, 70 29, 74 26 Z" fill="#3f6212"/>
          <circle cx="83" cy="34" r="5" fill="#d9e5cf" opacity="0.72"/>
          <circle cx="48" cy="33" r="2.2" fill="#ecfccb"/>
          <circle cx="53" cy="29" r="1.6" fill="#ecfccb"/>
          <circle cx="79" cy="31" r="1.8" fill="#ecfccb"/>
          <circle cx="44" cy="14" r="2" fill="#84cc16" opacity="0.45" class="pv-spore"/>
          <circle cx="56" cy="10" r="1.6" fill="#bef264" opacity="0.4" class="pv-spore"/>
          <circle cx="85" cy="16" r="2.2" fill="#84cc16" opacity="0.4" class="pv-spore"/>
        </g>
      `;
    } else if (type === 'soggy') {
      gradStops = `
        <stop offset="0%" stop-color="#8b6239"/>
        <stop offset="50%" stop-color="#5c3d22"/>
        <stop offset="100%" stop-color="#362213"/>
      `;
      albedoStops = `
        <stop offset="0%" stop-color="#b8a58e"/>
        <stop offset="100%" stop-color="#7c6954"/>
      `;
      poreColor = '#29180c';
      puddleLayer = `
        <ellipse cx="64" cy="59" rx="52" ry="11" fill="#64748b" opacity="0.24"/>
        <ellipse cx="72" cy="61" rx="34" ry="6.5" fill="#94a3b8" opacity="0.28"/>
      `;
      defectLayer = `
        <path d="M22 44 C34 26, 62 24, 96 36" stroke="#231409" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.45"/>
        <ellipse cx="54" cy="34" rx="16" ry="7" fill="#1c120a" opacity="0.34"/>
        <ellipse cx="86" cy="40" rx="12" ry="5" fill="#1c120a" opacity="0.32"/>
      `;
    } else {
      // grease / food stain
      gradStops = `
        <stop offset="0%" stop-color="#f39c38"/>
        <stop offset="55%" stop-color="#d97706"/>
        <stop offset="100%" stop-color="#9a3412"/>
      `;
      albedoStops = `
        <stop offset="0%" stop-color="#f6e3c2"/>
        <stop offset="100%" stop-color="#d9b482"/>
      `;
      poreColor = '#7c2d12';
      defectLayer = `
        <defs>
          <linearGradient id="gr_${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fde047" stop-opacity="0.72"/>
            <stop offset="45%" stop-color="#a855f7" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#78350f" stop-opacity="0.58"/>
          </linearGradient>
        </defs>
        <path d="M34 24 C50 18, 76 22, 86 35 C80 46, 52 48, 36 39 Z" fill="url(#gr_${uid})"/>
        <path d="M44 33 C52 27, 68 29, 72 36 C68 44, 52 44, 44 38 Z" fill="#991b1b" opacity="0.85"/>
        <circle cx="62" cy="34" r="2.2" fill="#fef3c7" opacity="0.9"/>
        <circle cx="54" cy="39" r="1.8" fill="#fef3c7" opacity="0.85"/>
        <circle cx="76" cy="30" r="2" fill="#7f1d1d" opacity="0.8"/>
      `;
    }

    const poresSvg = shape.pores
      .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 1.45 : 1.05}" fill="${poreColor}" opacity="0.45"/>`)
      .join('');

    return `
      <svg viewBox="0 0 128 76" class="pv-peel-svg" aria-hidden="true">
        <defs>
          <linearGradient id="fl_${uid}" x1="0.1" y1="0" x2="0.9" y2="1">${gradStops}</linearGradient>
          <linearGradient id="al_${uid}" x1="0" y1="0" x2="0" y2="1">${albedoStops}</linearGradient>
          <filter id="sh_${uid}" x="-15%" y="-15%" width="130%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="3.2" flood-color="#1c140d" flood-opacity="0.28"/>
          </filter>
        </defs>
        ${puddleLayer}
        <g filter="url(#sh_${uid})">
          <path d="${shape.outer}" fill="url(#fl_${uid})" stroke="#7c2d12" stroke-opacity="0.45" stroke-width="1.4"/>
          <path d="${shape.albedo}" fill="url(#al_${uid})"/>
          ${poresSvg}
          ${defectLayer}
          ${sparkleLayer}
        </g>
      </svg>
    `;
  }

  // Realistic Amber Apothecary Spray Bottle SVG for Step 5
  function amberBottleSvg() {
    return `
      <svg viewBox="0 0 220 310" class="pv-amber-bottle-svg" aria-label="Chai thủy tinh hổ phách PEELVERSE Botanical Bio-Cleaner">
        <defs>
          <linearGradient id="pvAmbGlass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#6b2e0a"/>
            <stop offset="18%" stop-color="#c86b1a"/>
            <stop offset="48%" stop-color="#ea922b"/>
            <stop offset="78%" stop-color="#9e4710"/>
            <stop offset="100%" stop-color="#4e1f06"/>
          </linearGradient>
          <linearGradient id="pvAmbLiquid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fcd34d" stop-opacity="0.65"/>
            <stop offset="100%" stop-color="#b45309" stop-opacity="0.92"/>
          </linearGradient>
          <linearGradient id="pvNozzle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2d3b32"/>
            <stop offset="100%" stop-color="#141e18"/>
          </linearGradient>
          <linearGradient id="pvLabelPaper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fcf9f2"/>
            <stop offset="100%" stop-color="#efe8d8"/>
          </linearGradient>
          <filter id="pvBotShadow" x="-20%" y="-10%" width="140%" height="130%">
            <feDropShadow dx="0" dy="14" stdDeviation="10" flood-color="#141e18" flood-opacity="0.28"/>
          </filter>
        </defs>

        <!-- Ground shadow -->
        <ellipse cx="110" cy="292" rx="58" ry="9" fill="#141e18" opacity="0.22"/>

        <g filter="url(#pvBotShadow)">
          <!-- Spray Trigger Head -->
          <path d="M90 36 C92 22, 134 20, 150 32 C156 38, 152 54, 134 56 L92 56 Z" fill="url(#pvNozzle)"/>
          <!-- Nozzle tip -->
          <rect x="66" y="33" width="26" height="16" rx="3" fill="#1e2a23"/>
          <rect x="62" y="36" width="6" height="10" rx="1.5" fill="#d97706"/>
          <!-- Trigger lever -->
          <path d="M90 50 C76 56, 70 72, 68 88 L78 88 C81 74, 86 64, 96 58 Z" fill="#1f2d24"/>
          <!-- Neck collar -->
          <rect x="92" y="56" width="36" height="24" rx="4" fill="#1a261f"/>
          <line x1="94" y1="64" x2="126" y2="64" stroke="#394d40" stroke-width="1.5"/>
          <line x1="94" y1="71" x2="126" y2="71" stroke="#394d40" stroke-width="1.5"/>

          <!-- Dip tube inside bottle -->
          <line x1="110" y1="80" x2="104" y2="276" stroke="#fff7ed" stroke-opacity="0.34" stroke-width="4" stroke-linecap="round"/>

          <!-- Amber Glass Bottle Shoulders & Body -->
          <path d="M94 80 L126 80 L126 94 C150 102, 166 122, 166 146 L166 266 C166 278, 156 286, 142 286 L78 286 C64 286, 54 278, 54 266 L54 146 C54 122, 70 102, 94 94 Z" fill="url(#pvAmbGlass)"/>

          <!-- Liquid Level inside amber glass -->
          <path d="M58 144 C78 139, 142 139, 162 144 L162 266 C162 275, 154 282, 142 282 L78 282 C66 282, 58 275, 58 266 Z" fill="url(#pvAmbLiquid)"/>

          <!-- Left Glass Specular Highlight -->
          <path d="M64 134 C66 118, 76 108, 88 103 L84 272 C70 270, 64 264, 64 256 Z" fill="#ffffff" opacity="0.22"/>
          <rect x="150" y="138" width="5" height="126" rx="2.5" fill="#fde68a" opacity="0.2"/>

          <!-- Minimalist Apothecary Label -->
          <rect x="64" y="148" width="92" height="106" rx="4" fill="url(#pvLabelPaper)" stroke="#d6cbb4" stroke-width="1"/>
          <rect x="68" y="152" width="84" height="98" rx="2" fill="none" stroke="#c8b99c" stroke-width="0.7"/>

          <!-- Fine botanical citrus engraving on label -->
          <circle cx="110" cy="172" r="10" fill="none" stroke="#1b4332" stroke-width="1.2"/>
          <path d="M110 162 L110 182 M100 172 L120 172 M103 165 L117 179 M117 165 L103 179" stroke="#d97706" stroke-width="0.9"/>
          <path d="M118 161 C123 156, 128 158, 126 163 C123 165, 119 164, 118 161 Z" fill="#2d6a4f"/>

          <text x="110" y="198" text-anchor="middle" fill="#1b4332" font-family="Georgia, serif" font-size="12.5" font-weight="700" letter-spacing="1.6">PEELVERSE</text>
          <line x1="78" y1="205" x2="142" y2="205" stroke="#c8b99c" stroke-width="0.8"/>
          <text x="110" y="218" text-anchor="middle" fill="#3a5243" font-family="sans-serif" font-size="6.8" font-weight="700" letter-spacing="0.4">BOTANICAL BIO-CLEANER</text>
          <text x="110" y="230" text-anchor="middle" fill="#7c6348" font-family="sans-serif" font-size="5.6">D-LIMONENE • CITRUS EXTRACT</text>
          <text x="110" y="242" text-anchor="middle" fill="#1b4332" font-family="monospace" font-size="6.4" font-weight="700">500 ML • pH 4.2</text>
        </g>

        <!-- Fine golden oil sparkles around nozzle -->
        <circle cx="48" cy="36" r="2.2" fill="#f59e0b" opacity="0.8"/>
        <circle cx="40" cy="44" r="1.6" fill="#fcd34d" opacity="0.85"/>
        <circle cx="46" cy="51" r="1.8" fill="#f59e0b" opacity="0.7"/>
      </svg>
    `;
  }

  // Cohesive Botanical Bio-Lab Custom SVG Waste Items (for Game 2 Conveyor Belt — NO EMOJIS)
  function wasteSvg(kind) {
    switch (kind) {
      case 'orange-peel':
        return peelSvg({ type: 'clean', shapeIdx: 0, uid: 'w_or' });
      case 'tangerine-peel':
        return peelSvg({ type: 'clean', shapeIdx: 2, uid: 'w_tg' });
      case 'banana-peel':
        return `
          <svg viewBox="0 0 110 80" class="pv-waste-svg" aria-hidden="true">
            <path d="M52 14 C56 14, 58 20, 56 26 C64 42, 82 54, 96 50 C88 64, 68 64, 54 48 C46 62, 26 66, 14 54 C28 50, 42 40, 46 26 C46 18, 48 14, 52 14 Z" fill="#eab308" stroke="#854d0e" stroke-width="2" stroke-linejoin="round"/>
            <path d="M51 28 C54 44, 60 60, 56 70 C48 64, 46 48, 51 28 Z" fill="#fef08a" stroke="#a16207" stroke-width="1.6"/>
            <rect x="49" y="10" width="6" height="8" rx="2" fill="#713f12"/>
          </svg>
        `;
      case 'pet-bottle':
        return `
          <svg viewBox="0 0 110 80" class="pv-waste-svg" aria-hidden="true">
            <rect x="45" y="7" width="20" height="8" rx="2.5" fill="#2563eb"/>
            <path d="M47 15 L63 15 L66 25 C73 29, 76 36, 76 44 L76 66 C76 71, 72 74, 66 74 L44 74 C38 74, 34 71, 34 66 L34 44 C34 36, 37 29, 44 25 Z" fill="#dbeafe" fill-opacity="0.82" stroke="#3b82f6" stroke-width="2.2"/>
            <rect x="36" y="42" width="38" height="15" rx="2" fill="#60a5fa" opacity="0.55"/>
            <line x1="41" y1="30" x2="41" y2="66" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.75"/>
          </svg>
        `;
      case 'alu-can':
        return `
          <svg viewBox="0 0 110 80" class="pv-waste-svg" aria-hidden="true">
            <ellipse cx="55" cy="14" rx="18" ry="5" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>
            <path d="M37 14 L37 64 C37 70, 73 70, 73 64 L73 14 Z" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>
            <rect x="38" y="28" width="34" height="24" fill="#22c55e" opacity="0.82"/>
            <circle cx="55" cy="40" r="7" fill="#ffffff" opacity="0.88"/>
            <line x1="43" y1="18" x2="43" y2="62" stroke="#ffffff" stroke-width="3" opacity="0.6"/>
          </svg>
        `;
      case 'milk-carton':
        return `
          <svg viewBox="0 0 110 80" class="pv-waste-svg" aria-hidden="true">
            <polygon points="34,26 55,10 76,26" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
            <rect x="34" y="26" width="42" height="44" rx="3" fill="#ffffff" stroke="#1d4ed8" stroke-width="2"/>
            <rect x="34" y="42" width="42" height="16" fill="#3b82f6" opacity="0.85"/>
            <circle cx="55" cy="34" r="4" fill="#93c5fd"/>
          </svg>
        `;
      case 'greasy-pizza':
        return `
          <svg viewBox="0 0 110 80" class="pv-waste-svg" aria-hidden="true">
            <polygon points="18,46 54,22 92,40 56,64" fill="#d6b07c" stroke="#78350f" stroke-width="2" stroke-linejoin="round"/>
            <polygon points="18,46 56,64 56,72 18,54" fill="#b78952" stroke="#78350f" stroke-width="2"/>
            <polygon points="56,64 92,40 92,48 56,72" fill="#9a6e3a" stroke="#78350f" stroke-width="2"/>
            <ellipse cx="55" cy="43" rx="18" ry="9" fill="#7c2d12" opacity="0.52"/>
            <circle cx="62" cy="41" r="4.5" fill="#b91c1c" opacity="0.72"/>
          </svg>
        `;
      case 'battery':
        return `
          <svg viewBox="0 0 110 80" class="pv-waste-svg" aria-hidden="true">
            <rect x="46" y="10" width="18" height="7" rx="2" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/>
            <rect x="37" y="17" width="36" height="54" rx="5" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
            <rect x="38" y="18" width="34" height="18" rx="3" fill="#d97706"/>
            <path d="M57 38 L47 52 L54 52 L52 63 L63 48 L56 48 Z" fill="#facc15"/>
          </svg>
        `;
      default:
        // soiled foam box
        return `
          <svg viewBox="0 0 110 80" class="pv-waste-svg" aria-hidden="true">
            <path d="M22 36 L40 20 L88 26 L74 44 Z" fill="#f8fafc" stroke="#64748b" stroke-width="2" stroke-linejoin="round"/>
            <path d="M22 36 L74 44 L70 64 L26 56 Z" fill="#e2e8f0" stroke="#64748b" stroke-width="2" stroke-linejoin="round"/>
            <ellipse cx="52" cy="33" rx="14" ry="5.5" fill="#b45309" opacity="0.55"/>
            <circle cx="48" cy="33" r="3" fill="#dc2626" opacity="0.65"/>
          </svg>
        `;
    }
  }

  // Refined Modern Botanical Guide Emblem (compact corner guide — NOT cartoon mascot)
  function guideAvatarSvg(mood = 'calm') {
    const ringColor = mood === 'good' ? '#22c55e' : mood === 'warn' ? '#ef4444' : '#d97706';
    return `
      <svg viewBox="0 0 64 64" aria-hidden="true" style="width:100%;height:100%;display:block;">
        <circle cx="32" cy="32" r="29" fill="#162e22" stroke="${ringColor}" stroke-width="2.5"/>
        <circle cx="32" cy="32" r="22" fill="none" stroke="#86efac" stroke-opacity="0.3" stroke-width="1" stroke-dasharray="3 3"/>
        <!-- Minimalist citrus + botanical leaf emblem -->
        <path d="M24 44 L24 28 C24 22, 40 22, 40 28 L40 44 Z" fill="none" stroke="#fde68a" stroke-width="1.8"/>
        <path d="M26 36 C30 33, 34 38, 38 35 L38 42 L26 42 Z" fill="#f59e0b" opacity="0.9"/>
        <path d="M32 23 C32 15, 42 13, 45 18 C41 22, 36 23, 32 23 Z" fill="#4ade80"/>
        <path d="M32 23 C31 17, 24 16, 21 20 C25 23, 29 24, 32 23 Z" fill="#22c55e"/>
      </svg>
    `;
  }

  window.PEELVERSE_GAME_ASSETS = {
    peelSvg,
    amberBottleSvg,
    wasteSvg,
    guideAvatarSvg
  };
})();
