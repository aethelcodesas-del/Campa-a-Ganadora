import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Landing navbar keeps full "Campaña Ganadora" brand visible without ellipsis truncation', () => {
  const landing = read('src/components/RedSunBeeCampaignLanding.tsx');
  const headerStart = landing.indexOf('{/* SECTION 1: NAVBAR');
  const headerEnd = landing.indexOf('</header>', headerStart);
  assert.ok(headerStart !== -1 && headerEnd !== -1, 'Navbar header block must exist');
  const headerBlock = landing.slice(headerStart, headerEnd);

  assert.equal(
    headerBlock.includes('text-white truncate'),
    false,
    'Navbar brand title must not truncate "Campaña Ganadora" into "Campaña ..."'
  );
  assert.ok(
    headerBlock.includes('whitespace-nowrap') && headerBlock.includes('shrink-0'),
    'Navbar brand title must enforce whitespace-nowrap and shrink-0'
  );
});

test('LoginModal Step 1 & Step 2 share cohesive Apple Sapphire Blue Liquid Glass styling and accessible controls', () => {
  const loginModal = read('src/components/LoginModal.tsx');
  const step1Start = loginModal.indexOf('export const ACCESS_ENVIRONMENTS');
  const step1End = loginModal.indexOf('interface LoginModalProps');
  const themeSection = loginModal.slice(step1Start, step1End);

  // Eliminate mismatched violet/emerald card & theme blocks
  for (const legacyToken of [
    'border-violet-500/30',
    'from-violet-950/40',
    'border-emerald-500/30',
    'from-emerald-950/40',
    'from-purple-500',
    'from-emerald-600'
  ]) {
    assert.equal(
      themeSection.includes(legacyToken),
      false,
      `LoginModal ACCESS_ENVIRONMENTS/MODULE_LOGIN_THEMES must not retain mismatched ${legacyToken} styles`
    );
  }

  assert.ok(
    loginModal.includes('<motion.button') && loginModal.includes('focus-visible:ring-2'),
    'LoginModal Step 1 environment cards must be keyboard-accessible <motion.button> controls with focus-visible rings'
  );

  // Close button in both steps enforces 44x44px minimum touch target
  const closeButtonMatches = loginModal.match(/aria-label="Cerrar modal"/g) || [];
  assert.equal(closeButtonMatches.length, 2, 'Both modal steps must expose accessible close buttons');
  const minTargetCount = (loginModal.match(/min-h-\[44px\] min-w-\[44px\]/g) || []).length;
  assert.ok(minTargetCount >= 2, 'Both close buttons must satisfy 44x44px touch target');

  // Redesigned Step 1 & Step 2 UX assertions
  assert.ok(
    loginModal.includes('highlights:') && loginModal.includes('selectedEnv.highlights.map'),
    'LoginModal Step 2 left panel must dynamically display the selected module highlights for rich module context'
  );
  assert.ok(
    loginModal.includes('md:grid-cols-12') && loginModal.includes('md:col-span-5') && loginModal.includes('md:col-span-7'),
    'LoginModal Step 2 must use balanced 5/7 responsive split layout'
  );
  assert.ok(
    loginModal.includes('<Mail className=') && loginModal.includes('<Lock className='),
    'LoginModal credential inputs must use Lucide Mail and Lock icons'
  );
  assert.equal(
    loginModal.includes('ACCESO AL SISTEMA'),
    false,
    'LoginModal Step 2 must replace the empty ACCESO AL SISTEMA divider block with the contextual module panel'
  );
});
