/* ==========================================================================
   CampusOS Particle Background, Grain & Dark/Bright Theme Controller
   ========================================================================== */

(() => {
  const THEME_KEY = 'campusos_theme';
  const PALETTES = {
    dark: ['#5c4a36', '#9b7c56', '#cbb08a', '#f2e6d0'],
    light: ['#2b2118', '#8c6d4c', '#bfa27c', '#e4d5ba']
  };

  let currentTheme = localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);

  function syncThemeButtons() {
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      const isLight = currentTheme === 'light';
      btn.setAttribute('aria-pressed', String(isLight));
      btn.title = isLight ? 'Switch to Dark theme' : 'Switch to Bright theme';
      const icon = btn.querySelector('i');
      const label = btn.querySelector('[data-theme-label]');
      if (icon) {
        icon.className = isLight ? 'ph ph-moon' : 'ph ph-sun';
      }
      if (label) {
        label.textContent = isLight ? 'Dark' : 'Bright';
      }
    });
  }

  function setTheme(theme) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    try {
      localStorage.setItem(THEME_KEY, currentTheme);
    } catch {
      // Ignore storage errors
    }
    syncThemeButtons();
    if (window.burst) window.burst();
  }

  window.CampusTheme = {
    get: () => currentTheme,
    set: setTheme,
    toggle: () => setTheme(currentTheme === 'light' ? 'dark' : 'light')
  };

  document.addEventListener('DOMContentLoaded', () => {
    syncThemeButtons();
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.addEventListener('click', () => window.CampusTheme.toggle());
    });
  });

  /* ------------------------------------------------------------------------
     3D Morphing Particle Background (Ribbon, Noise Cloud, Ring)
     ------------------------------------------------------------------------ */
  const initParticles = () => {
    const cv = document.getElementById('bg');
    if (!cv) return;
    const cx = cv.getContext('2d');
    if (!cx) return;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = window.innerWidth < 721 ? 3000 : 6000;
    const F = () => new Float32Array(N * 3);
    const K = F();
    const C = F();
    const R = F();
    const SH = [K, C, R];

    const dl = new Float32Array(N);
    const ox = new Float32Array(N);
    const oy = new Float32Array(N);
    const vx = new Float32Array(N);
    const vy = new Float32Array(N);
    const sx = new Float32Array(N);
    const sy = new Float32Array(N);
    const sz = new Float32Array(N);
    const col = new Uint8Array(N);

    const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    for (let i = 0; i < N; i++) {
      const j = i * 3;
      const t = (i / N) * 6.2832;
      const d = Math.random() < 0.12 ? 0.45 : 0.1;

      // Shape 0: Trefoil ribbon
      K[j] = (Math.sin(t) + 2 * Math.sin(2 * t)) / 3.1 + g() * d;
      K[j + 1] = ((Math.cos(t) - 2 * Math.cos(2 * t)) / 3.1) * 0.8 + g() * d;
      K[j + 2] = -Math.sin(3 * t) * 0.5 + g() * d * 1.5;

      // Shape 1: Spherical noise cloud
      const a = Math.random() * 6.283;
      const b = Math.acos(2 * Math.random() - 1);
      const r = Math.cbrt(Math.random()) * 0.95;
      C[j] = r * Math.sin(b) * Math.cos(a);
      C[j + 1] = r * Math.sin(b) * Math.sin(a);
      C[j + 2] = r * Math.cos(b);

      // Shape 2: Torus ring
      const u = Math.random() * 6.283;
      const v = Math.random() * 6.283;
      const q = 0.62 + 0.3 * Math.cos(v);
      R[j] = q * Math.cos(u) + g() * 0.03;
      R[j + 1] = q * Math.sin(u) + g() * 0.03;
      R[j + 2] = 0.3 * Math.sin(v);

      dl[i] = Math.random();
      const c = Math.random();
      col[i] = c < 0.15 ? 0 : c < 0.45 ? 1 : c < 0.8 ? 2 : 3;
    }

    // Section scroll targets (works on both index.html and workspace.html)
    const MAP = {
      top: [0, 0.72, 0.44, 0.36, 0.85],
      benefits: [1, 0.5, 0.5, 0.32, 0.38],
      workspace: [1, 0.82, 0.5, 0.3, 0.28],
      'how-it-works': [2, 0.78, 0.5, 0.32, 0.75],
      faq: [2, 0.8, 0.5, 0.3, 0.42]
    };
    const secs = Object.keys(MAP)
      .map(id => document.getElementById(id))
      .filter(Boolean);

    const P = { st: 0, x: 0.72, y: 0.44, s: 0.36, o: 0 };
    let W = 0;
    let H = 0;
    let dp = 1;
    let mx = -999;
    let my = -999;
    let last = performance.now();

    const size = () => {
      dp = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * dp;
      cv.height = H * dp;
    };
    size();

    window.addEventListener(
      'pointermove',
      e => {
        mx = e.clientX;
        my = e.clientY;
      },
      { passive: true }
    );

    window.burst = () => {
      if (rm) return;
      for (let i = 0; i < N; i++) {
        vx[i] += (Math.random() - 0.5) * 42;
        vy[i] += (Math.random() - 0.5) * 42;
      }
    };

    const isWorkspacePage = () => Boolean(document.getElementById('ws-shell'));

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let m = [1, 0.78, 0.5, 0.34, 0.32];
      if (!isWorkspacePage() && secs.length) {
        const mid = H * 0.5;
        let k = 'top';
        for (const s of secs) {
          const r = s.getBoundingClientRect();
          if (r.top <= mid && r.bottom > mid) {
            k = s.id;
            break;
          }
        }
        m = MAP[k] || MAP.top;
      }

      const mob = W < 721;
      const baseOpacity = currentTheme === 'dark' ? m[4] * 0.78 : m[4];
      const tg = {
        st: m[0],
        x: mob ? 0.5 : m[1],
        y: m[2],
        s: m[3],
        o: (mob ? baseOpacity * 0.55 : baseOpacity) * (window.bgO ?? 1)
      };

      const a = rm ? 1 : 1 - Math.exp(-dt * 3);
      for (const q in tg) P[q] += (tg[q] - P[q]) * a;

      const S = Math.min(W, H * 1.5) * P.s;
      const cxp = W * P.x;
      const cyp = H * P.y;
      const ang = rm ? 0 : Math.sin(now / 4000) * 0.7 + ((mx > 0 ? mx / W : 0.5) - 0.5) * 0.4;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const cb = 0.94;
      const sb = 0.34;

      const i0 = Math.min(1, Math.floor(P.st));
      const f = P.st - i0;
      const A = SH[i0];
      const B = SH[i0 + 1];
      const e = f * f * (3 - 2 * f);

      for (let i = 0; i < N; i++) {
        const j = i * 3;
        const fi = Math.min(1, Math.max(0, e * 1.5 - dl[i] * 0.5));
        const x = A[j] + (B[j] - A[j]) * fi;
        const y = A[j + 1] + (B[j + 1] - A[j + 1]) * fi;
        const z = A[j + 2] + (B[j + 2] - A[j + 2]) * fi;

        const rx = x * ca + z * sa;
        const rz = -x * sa + z * ca;
        const ry = y * cb - rz * sb;
        const rz2 = y * sb + rz * cb;
        const pf = 1 / (1 - rz2 * 0.3);
        const px = cxp + rx * S * pf;
        const py = cyp + ry * S * pf;

        if (!rm) {
          const dx = px + ox[i] - mx;
          const dy = py + oy[i] - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < 14400) {
            const d = Math.sqrt(d2) || 1;
            const fo = ((120 - d) / 120) * 3;
            vx[i] += (dx / d) * fo;
            vy[i] += (dy / d) * fo;
          }
          vx[i] = (vx[i] - ox[i] * 0.05) * 0.88;
          vy[i] = (vy[i] - oy[i] * 0.05) * 0.88;
          ox[i] += vx[i];
          oy[i] += vy[i];
        }

        sx[i] = (px + ox[i]) * dp;
        sy[i] = (py + oy[i]) * dp;
        sz[i] = pf * 1.5 * dp;
      }

      cx.clearRect(0, 0, cv.width, cv.height);
      cx.globalAlpha = P.o;
      const pal = PALETTES[currentTheme] || PALETTES.dark;
      for (let c = 0; c < 4; c++) {
        cx.fillStyle = pal[c];
        for (let i = 0; i < N; i++) {
          if (col[i] === c) cx.fillRect(sx[i], sy[i], sz[i], sz[i]);
        }
      }
    }

    if (rm) {
      Object.assign(P, { st: 0, x: W < 721 ? 0.5 : 0.72, y: 0.44, s: 0.36, o: 0.7 });
      frame(performance.now());
      window.addEventListener('resize', () => {
        size();
        frame(performance.now());
      });
    } else {
      window.addEventListener('resize', size);
      const loop = t => {
        frame(t);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initParticles);
  } else {
    initParticles();
  }
})();
