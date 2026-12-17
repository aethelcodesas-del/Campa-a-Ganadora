import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('index.css eliminates GPU-thrashing filter:blur, border-radius morphs, section pop, and blink loops', () => {
  const css = read('src/index.css');

  assert.equal(
    /filter:\s*blur\((80|95)px\)/.test(css),
    false,
    'src/index.css must not animate expensive Gaussian filter: blur() inside keyframes'
  );
  assert.equal(
    css.includes('border-radius: 48% 52% 58% 42%'),
    false,
    'src/index.css must not animate border-radius every frame in lusionSculptureMorph'
  );
  assert.equal(
    css.includes('.lusion-landing section:not(:first-of-type)'),
    false,
    'src/index.css must not apply content-visibility: auto on landing sections that causes scroll flash'
  );
  assert.equal(
    css.includes('animation: secondBreath'),
    false,
    'Countdown segments must not pulse every 1 second via secondBreath'
  );
  assert.equal(
    css.includes('animation: activeEmeraldGlow'),
    false,
    'Sidebar active items must not run infinite filter drop-shadow animation'
  );
  assert.equal(
    css.includes('animation: userLivePulse'),
    false,
    'Sidebar status dot must not run infinite box-shadow pulse loop'
  );
});

test('Landing page avoids root CSS variable scroll thrashing and double blur filters', () => {
  const landing = read('src/components/RedSunBeeCampaignLanding.tsx');
  assert.equal(
    landing.includes("root.style.setProperty('--landing-scroll-progress'"),
    false,
    'Landing scroll handler must update progress bar element directly via ref instead of invalidating root styles'
  );
  assert.equal(
    landing.includes('blur-[110px]') || landing.includes('blur-[115px]'),
    false,
    'Landing radial gradients must not stack redundant blur-[110px/115px] CSS filters'
  );
  assert.equal(
    landing.includes('animate-bounce'),
    false,
    'Landing must not contain bouncing icons'
  );
});

test('ModuleSelectPage and PrimeraInterfaz do not re-render React state on every mousemove', () => {
  for (const file of ['src/components/ModuleSelectPage.tsx', 'src/components/views/PrimeraInterfaz.tsx']) {
    const src = read(file);
    assert.equal(
      src.includes('setMousePosMap'),
      false,
      `${file} must update spotlight coordinates via CSS custom properties/rAF without setMousePosMap React re-renders`
    );
    assert.equal(
      src.includes('@keyframes colorCycleBorder'),
      false,
      `${file} must not run continuous colorCycleBorder box-shadow loop`
    );
  }
});

test('Countdown timers stop intervals when target is missing/expired and KPI badges do not ping/blink', () => {
  const countdown = read('src/components/common/CountdownWidget.tsx');
  assert.equal(countdown.includes('animate-bounce'), false, 'CountdownWidget must not bounce');
  assert.equal(countdown.includes('animate-pulse'), false, 'CountdownWidget must not pulse');
  assert.match(countdown, /if\s*\(!targetDateStr/, 'CountdownWidget must skip 1s interval when targetDateStr is empty');

  const agenda = read('src/components/views/AgendaCalendarioView.tsx');
  assert.match(agenda, /if\s*\(!targetDateStr\)\s*return;/, 'DiaECountdownWidget must skip 1s interval when targetDateStr is empty');

  const liveBadge = read('src/components/common/LiveMetricsBadge.tsx');
  assert.equal(liveBadge.includes('animate-ping'), false, 'LiveMetricsBadge must not render continuous animate-ping dots');

  const adminView = read('src/components/views/ModuloAdministrativo.tsx');
  assert.equal(adminView.includes('animate-ping'), false, 'ModuloAdministrativo KPIs must not spam animate-ping');

  const configView = read('src/components/views/ConfiguracionView.tsx');
  assert.equal(configView.includes('animate-ping'), false, 'ConfiguracionView status dot must not animate-ping');
  assert.equal(configView.includes('animate-bounce'), false, 'ConfiguracionView save icon must not animate-bounce');
});

test('LandingParticleNetwork avoids per-frame Math.sqrt in inner O(N^2) loop', () => {
  const particles = read('src/components/landing/LandingParticleNetwork.tsx');
  assert.equal(
    particles.includes('Math.sqrt(distanceSquared)'),
    false,
    'LandingParticleNetwork inner particle loop should compute opacity from squared distance without Math.sqrt'
  );
});

test('Initial load renders landing Hero and all sections immediately without opacity:0 delays or bloated eager imports', () => {
  const landing = read('src/components/RedSunBeeCampaignLanding.tsx');
  assert.equal(
    landing.includes('whileInView='),
    false,
    'RedSunBeeCampaignLanding must not hide sections behind whileInView opacity:0 intersection delays'
  );
  assert.equal(
    landing.includes('showCinematicIntro'),
    false,
    'RedSunBeeCampaignLanding must remove dead cinematic intro overlay state'
  );
  assert.ok(
    landing.includes("lazy(() => import('./common/CampanaGanadoraDetailModal')"),
    'RedSunBeeCampaignLanding must lazy-load CampanaGanadoraDetailModal on demand'
  );

  const commercialConfigSvc = read('src/services/landingCommercialConfigService.ts');
  assert.equal(
    commercialConfigSvc.includes('globalAdminService'),
    false,
    'LandingCommercialConfigService must not pull GlobalAdminService into the public landing bundle'
  );

  const appTsx = read('src/App.tsx');
  assert.match(
    appTsx,
    /lazy\(\s*\(\)\s*=>\s*import\(['"]\.\/components\/LoginModal['"]\)/,
    'App.tsx must lazy-load LoginModal so initial landing paint stays lightweight'
  );
  assert.match(
    appTsx,
    /lazy\(\s*\(\)\s*=>\s*import\(['"]\.\/components\/ModuleSelectPage['"]\)/,
    'App.tsx must lazy-load ModuleSelectPage so / landing does not preload selector views'
  );

  const css = read('src/index.css');
  assert.equal(
    css.includes('0.24s forwards'),
    false,
    'src/index.css stagger classes must not block module cards with 0.24s opacity:0 delays'
  );
});
