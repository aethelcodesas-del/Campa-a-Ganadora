import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Apple iOS Liquid Glass tokens & current color palette preserved in index.css', () => {
  const css = read('src/index.css');

  // Preserve current color palette tokens and landing isolation
  for (const token of ['#030712', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#080808']) {
    assert.ok(css.toLowerCase().includes(token), `Palette color ${token} must be preserved`);
  }

  // Apple SF Pro typography & iOS vibrancy / spring CSS tokens
  assert.ok(css.includes('"SF Pro Display"') || css.includes("'SF Pro Display'"), 'index.css must prioritize Apple SF Pro system font stack');
  assert.ok(css.includes('--ios-glass-bg'), 'index.css must define --ios-glass-bg Liquid Glass token');
  assert.ok(css.includes('--ios-hairline'), 'index.css must define --ios-hairline specular border token');
  assert.ok(css.includes('cubic-bezier(0.32, 0.72, 0, 1)'), 'index.css must use Apple iOS spring cubic-bezier(0.32, 0.72, 0, 1)');
  assert.ok(css.includes('saturate(180%)'), 'index.css must enable iOS saturated vibrancy backdrop-filter');
});

test('main.tsx applies global Apple iOS MotionConfig spring physics & responsive app bar', () => {
  const mainTsx = read('src/main.tsx');
  assert.match(
    mainTsx,
    /<MotionConfig[^>]*reducedMotion="user"[^>]*transition=\{IOS_SPRING\.gentle\}/,
    'main.tsx MotionConfig must configure global iOS spring transition with reducedMotion="user"'
  );
  const app = read('src/App.tsx');
  assert.ok(app.includes('backdrop-saturate-[180%]'), 'App.tsx mobile top bar must apply iOS saturated translucency');
});

test('Shell navigation & modals use Apple Liquid Glass vibrancy and 44px touch targets', () => {
  const header = read('src/components/Header.tsx');
  assert.ok(
    header.includes('backdrop-blur-2xl') && header.includes('backdrop-saturate-[180%]'),
    'Header must apply iOS Liquid Glass blur & saturation'
  );

  const bottomNav = read('src/components/BottomNavBar.tsx');
  assert.ok(
    bottomNav.includes('backdrop-blur-2xl') && (bottomNav.includes('backdrop-saturate-[190%]') || bottomNav.includes('backdrop-saturate-[185%]')),
    'BottomNavBar must apply iOS Liquid Glass tab-bar vibrancy'
  );

  const confirmModal = read('src/components/common/ConfirmModal.tsx');
  assert.ok(
    confirmModal.includes('backdrop-blur-2xl') && confirmModal.includes('min-h-[44px]'),
    'ConfirmModal must render iOS frosted glass sheet and 44px action buttons'
  );

  const modals = read('src/components/common/Modals.tsx');
  assert.ok(
    modals.includes('backdrop-saturate-[180%]'),
    'Modals container must apply iOS frosted glass vibrancy'
  );

  const loginModal = read('src/components/LoginModal.tsx');
  assert.ok(
    loginModal.includes('ios-sheet-modal') || (loginModal.includes('backdrop-blur-2xl') && loginModal.includes('backdrop-saturate-[180%]')),
    'LoginModal container must use iOS Liquid Glass vibrancy while preserving existing module colors'
  );
});
