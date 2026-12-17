import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function read(relPath: string) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function run() {
  console.log('=== TDD Suite: Responsive Design & UI/UX Pro Max Audit ===');

  // 1. Viewport meta must NOT disable pinch-to-zoom (WCAG 1.4.4 + ui-ux-pro-max #1/#5)
  const indexHtml = read('index.html');
  assert.doesNotMatch(
    indexHtml,
    /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?/i,
    'index.html viewport meta must allow user zoom (no user-scalable=no or maximum-scale=1.0)'
  );
  assert.match(indexHtml, /viewport-fit=cover/i, 'index.html viewport meta must preserve viewport-fit=cover');

  // 2. App.tsx must not render an empty blank screen on <768px when currentView === primera_interfaz
  const appTsx = read('src/App.tsx');
  assert.match(
    appTsx,
    /currentView === 'primera_interfaz'[\s\S]*?md:hidden/,
    'App.tsx must provide a mobile-visible fallback for primera_interfaz instead of a blank screen'
  );
  assert.match(
    appTsx,
    /aria-label="Abrir menú"[\s\S]*?min-h-\[44px\]/,
    'App.tsx mobile menu trigger must meet 44px minimum touch target height'
  );

  // 3. BottomNavBar active indicator must respect prefers-reduced-motion (Framer Motion MotionConfig or motion-reduce)
  const bottomNav = read('src/components/BottomNavBar.tsx');
  const mainTsx = read('src/main.tsx');
  assert.ok(
    /motion-reduce:animate-none/.test(bottomNav) ||
      (/reducedMotion="user"/.test(mainTsx) && /ios-dock-active-dot/.test(bottomNav) && !/animate-ping/.test(bottomNav)),
    'BottomNavBar active indicator must respect prefers-reduced-motion via MotionConfig reducedMotion="user" or motion-reduce:animate-none'
  );

  // 4. RedSunBeeCampaignLanding mobile drawer controls, landmarks & 44px controls
  const landing = read('src/components/RedSunBeeCampaignLanding.tsx');
  assert.ok(landing.includes('<main id="contenido-principal">'), 'Landing must wrap sections in a semantic <main> landmark');
  assert.match(
    landing,
    /aria-label="Abrir menú"[\s\S]*?min-h-\[44px\]\s+min-w-\[44px\]/,
    'Landing mobile menu toggle must have min-h-[44px] min-w-[44px]'
  );
  assert.match(
    landing,
    /aria-label="Cerrar menú"/,
    'Landing mobile drawer close button must have an accessible aria-label'
  );
  assert.match(
    landing,
    /Buscar en este pilar\.\.\.[\s\S]{0,120}min-h-\[44px\]/,
    'Landing search input must enforce >=44px touch height'
  );

  // 5. Header buttons must meet 44px touch targets and drop stray class token
  const header = read('src/components/Header.tsx');
  assert.match(
    header,
    /aria-label="Notificaciones"[\s\S]*?min-h-\[44px\]\s+min-w-\[44px\]/,
    'Header notification button must meet 44x44px touch target'
  );
  assert.doesNotMatch(header, /className="absolute 0 top-1/, 'Header notification dot must not contain stray "0" class');

  // 6. index.css must honor prefers-reduced-motion globally for Tailwind utility animations
  const indexCss = read('src/index.css');
  assert.match(
    indexCss,
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.animate-ping/,
    'src/index.css must disable utility animations (.animate-ping/.animate-pulse/.animate-bounce) under prefers-reduced-motion'
  );

  console.log('PASS - Responsive Design & UI/UX Pro Max Audit TDD Suite');
}

run();
