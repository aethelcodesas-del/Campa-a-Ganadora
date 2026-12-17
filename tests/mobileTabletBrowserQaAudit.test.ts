import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('ModuloAdministrativo fixes Supabase channel reuse error, duplicate $ copy, and Jurados button height', () => {
  const src = read('src/components/views/ModuloAdministrativo.tsx');

  // Unique channel suffix + unmount cancellation guard avoids "cannot add postgres_changes callbacks ... after subscribe()"
  assert.ok(
    src.includes('administrative-dashboard-realtime-${clientId}-${'),
    'Dashboard realtime channel must include a unique instance suffix to survive StrictMode remounts'
  );
  assert.ok(
    src.includes('if (isUnmounted) return;'),
    'Dashboard realtime initializer must abort subscription if component unmounted before await resolved'
  );

  // No "$ $ 0ejecutados" concatenation
  const kpiBudgetIdx = src.indexOf('Presupuesto Ejecutado CNE:');
  const kpiSlice = src.slice(kpiBudgetIdx, kpiBudgetIdx + 950);
  assert.equal(
    kpiSlice.includes('/> ejecutados') && kpiSlice.includes('<DollarSign'),
    false,
    'Budget KPI must not render duplicate $ icon next to COP currency formatter without clear spacing'
  );

  // Postular Jurado button must meet >=44px touch target & drop duplicate "+ "
  assert.equal(src.includes("showJuradoForm ? 'Cancelar' : '+ Postular Jurado'"), false, 'Postular Jurado already has UserPlus icon');
  const juradoBtnIdx = src.indexOf("showJuradoForm ? 'Cancelar' : 'Postular Jurado'");
  const juradoBtnStart = src.lastIndexOf('<button', juradoBtnIdx);
  const juradoSlice = src.slice(juradoBtnStart, juradoBtnIdx + 60);
  assert.ok(juradoSlice.includes('min-h-[44px]'), 'Postular Jurado button must enforce min-h-[44px]');
});

test('GestionTestigos fixes collapsed search input width, duplicate + prefix, and toolbar >=44px targets', () => {
  const src = read('src/components/views/GestionTestigos.tsx');

  const searchIdx = src.indexOf('Buscar por nombre, CC o mesa...');
  const searchWrapperStart = src.lastIndexOf('{/* Search */}', searchIdx);
  const searchWrapperSlice = src.slice(searchWrapperStart, searchIdx + 420);
  assert.ok(
    searchWrapperSlice.includes('basis-full') && searchWrapperSlice.includes('min-h-[44px]'),
    'Witness search wrapper must use basis-full on mobile/tablet so filter selects cannot crush it to ~45px'
  );

  // No duplicate "+ + Inscribir Nuevo Testigo"
  assert.equal(
    src.includes('+ Inscribir Nuevo Testigo'),
    false,
    'Inscribir Nuevo Testigo button already renders a Plus icon and must not prefix "+ "'
  );

  // Toolbar buttons meet 44px touch height and must not crush text with flex-1 + 0% basis on mobile
  for (const label of ['Generar Formulario E-16 Oficial', 'Importar Masivo', 'Añadir puesto']) {
    const idx = src.indexOf(label);
    const btnStart = src.lastIndexOf('<button', idx);
    const btnSlice = src.slice(btnStart, idx + 40);
    assert.ok(btnSlice.includes('min-h-[44px]'), `${label} must enforce min-h-[44px]`);
    assert.equal(btnSlice.includes('flex-1 sm:flex-none'), false, `${label} must not use flex-1 (0% basis) in wrapped mobile row`);
  }
});

test('PresupuestoContabilidad fixes modal viewport transform trap, duplicate + prefix, and tab wrapping', () => {
  const css = read('src/index.css');
  const viewEnterIdx = css.indexOf('.view-transition-enter');
  const viewEnterBlock = css.slice(viewEnterIdx, css.indexOf('}', viewEnterIdx) + 1);
  assert.equal(
    viewEnterBlock.includes('transform: translateZ(0)'),
    false,
    '.view-transition-enter must not leave a permanent transform that traps fixed inset-0 modals relative to scrolled content height'
  );

  const presupuesto = read('src/components/views/PresupuestoContabilidad.tsx');
  assert.equal(
    presupuesto.includes('+ Registrar Movimiento / Ítem'),
    false,
    'Registrar Movimiento / Ítem already renders a Plus icon and must not prefix "+ "'
  );

  const subtabsIdx = presupuesto.indexOf('Sub-Tabs Navigation Bar');
  const subtabsSlice = presupuesto.slice(subtabsIdx, subtabsIdx + 1900);
  assert.ok(
    subtabsSlice.includes('flex-wrap') && subtabsSlice.includes('min-h-[44px]'),
    'Budget sub-tabs must wrap cleanly and enforce min-h-[44px] without clipping labels on mobile/tablet'
  );
});

test('GestionEncuestasSondeos & GestionConfiguracionCampana fix wrapping labels, clipped tabs, and 44px targets', () => {
  const encuestas = read('src/components/views/GestionEncuestasSondeos.tsx');
  const tabsIdx = encuestas.indexOf('encuestas-subtabs-nav');
  const tabsSlice = encuestas.slice(Math.max(0, tabsIdx - 100), tabsIdx + 900);
  assert.ok(
    tabsSlice.includes('flex-wrap') && tabsSlice.includes('min-h-[44px]') && tabsSlice.includes('w-full sm:w-auto'),
    'Encuestas sub-tabs must wrap cleanly as full-width rows on mobile and pill rows on tablet without squishing'
  );
  assert.equal(
    tabsSlice.includes('flex-1 sm:flex-initial'),
    false,
    'Encuestas sub-tabs must not use flex-1 (0% basis) which squishes 6 tabs to ~47px on mobile'
  );

  const estadoIdx = encuestas.indexOf('Estado:</span>');
  assert.ok(estadoIdx > 0, 'Estado label must exist');
  const estadoStart = encuestas.lastIndexOf('<div', estadoIdx);
  const estadoSlice = encuestas.slice(estadoStart, estadoIdx + 40);
  assert.ok(
    estadoSlice.includes('whitespace-nowrap') && estadoSlice.includes('min-h-[44px]'),
    'Encuestas status filter must keep Estado: on one line with 44px touch height'
  );

  const config = read('src/components/views/GestionConfiguracionCampana.tsx');
  for (const label of ['Auditoría CNE', 'Expediente PDF', 'Guardar Expediente']) {
    const marker = label === 'Guardar Expediente' ? "<span>{campaignSaving ? 'Sincronizando...' : 'Guardar Expediente'}</span>" : `<span>${label}</span>`;
    const idx = config.indexOf(marker);
    assert.ok(idx > 0, `${label} button span must exist`);
    const btnStart = config.lastIndexOf('<button', idx);
    const slice = config.slice(btnStart, idx + marker.length);
    assert.ok(slice.includes('min-h-[44px]'), `${label} button must enforce min-h-[44px]`);
  }
  const configTabsIdx = config.indexOf('Section Navigation Tabs');
  const configTabsSlice = config.slice(configTabsIdx, configTabsIdx + 1250);
  assert.ok(
    configTabsSlice.includes('flex-wrap') && configTabsSlice.includes('min-h-[44px]') && configTabsSlice.includes('w-full sm:w-auto'),
    'Campaign config section tabs must stack/wrap cleanly with w-full sm:w-auto min-h-[44px]'
  );
  assert.equal(
    configTabsSlice.includes('flex-1 sm:flex-initial'),
    false,
    'Campaign config section tabs must not use flex-1 (0% basis) on mobile'
  );
});

test('Tablet navigation shell, 44px touch rules, and Supabase schema queries avoid dead endpoints', () => {
  const bottomNav = read('src/components/BottomNavBar.tsx');
  assert.ok(
    bottomNav.includes('ios-dock-active-pill') && bottomNav.includes('min-w-[44px]'),
    'BottomNavBar floating capsule dock must remain visible on tablets with 44px targets'
  );
  assert.equal(bottomNav.includes('ios-bottom-dock md:hidden'), false, 'BottomNavBar must not hide at 768px while Sidebar drawer only shows permanently at lg:');

  const sidebar = read('src/components/Sidebar.tsx');
  assert.ok(
    sidebar.includes('aria-label="Cambiar módulo"') && sidebar.includes('Estrategia') && sidebar.includes('Territorio') && sidebar.includes('Admin'),
    'Sidebar drawer must expose module switcher for mobile/tablet users'
  );

  const appTsx = read('src/App.tsx');
  assert.ok(appTsx.includes('pb-28 sm:pb-32'), 'Main container must reserve BottomNavBar clearance on mobile/tablet/desktop');

  const css = read('src/index.css');
  const tabletMediaIdx = css.indexOf('@media (max-width: 1023px)');
  const tabletSlice = css.slice(tabletMediaIdx);
  assert.ok(
    tabletSlice.includes('.responsive-view :where(button, a[role="button"]):not(.chip-compact)'),
    'Buttons inside .responsive-view must enforce >=44px touch targets on both mobile and tablet (<= 1023px)'
  );

  const comms = read('src/components/views/ComunicacionRedesView.tsx');
  assert.equal(comms.includes("from('campana_publicaciones_redes')"), false, 'ComunicacionRedesView must not query missing campana_publicaciones_redes table');
  assert.ok(comms.includes('search-clean-input w-full min-h-[44px]'), 'ComunicacionRedesView search input must enforce 44px hit height');
  assert.ok(comms.includes('min-h-[44px] bg-transparent border-none p-0 text-white font-bold outline-none cursor-pointer comms-filter-select'), 'ComunicacionRedesView filter selects must enforce 44px hit height');

  const agenda = read('src/components/views/AgendaCalendarioView.tsx');
  assert.equal(agenda.includes('fecha_elecciones,descripcion'), false, 'AgendaCalendarioView must not select non-existent fecha_elecciones column on campaigns');
  assert.equal(agenda.includes("from('campana_config')"), false, 'AgendaCalendarioView must not query missing campana_config table');
  assert.equal(agenda.includes("from('campana_datos')"), false, 'AgendaCalendarioView must not query missing campana_datos table');
  assert.equal(agenda.includes('+ Nuevo Hito / Evento'), false, 'Nuevo Hito / Evento already renders Plus icon');
  assert.equal(agenda.includes('+ Crear Primer Hito Electoral'), false, 'Crear Primer Hito Electoral already renders Plus icon');
  assert.ok(agenda.includes('createPortal(') && agenda.includes('z-[1200]'), 'AgendaCalendarioView modals must portal cleanly at z-[1200]');
  assert.equal(agenda.includes('<div className="grid grid-cols-2 gap-3">'), false, 'Agenda modal field grids must stack to 1 column on narrow phones (grid-cols-1 sm:grid-cols-2)');
});

test('Territorial, Campo (Testigo/Jurado), Encuestas, Programa and DOFA fix mobile/tablet layout and portals', () => {
  const terr = read('src/components/views/GestionTerritorial.tsx');
  assert.ok(terr.includes('createPortal(') && terr.includes('z-[1200]'), 'GestionTerritorial modals must portal above Leaflet z-index panes');
  assert.ok(terr.includes('w-11 h-11 min-w-[44px] min-h-[44px]'), 'CustomZoomControls must satisfy 44x44px touch sizing');

  const testigo = read('src/components/views/TestigoCampoView.tsx');
  assert.equal(testigo.includes('overflow-x-auto no-scrollbar scrollbar-none shadow-lg scroll-smooth'), false, 'Testigo 6-step tabs must wrap/stack without overflowing viewport');
  assert.ok(testigo.includes('testigo-tabs-nav') && testigo.includes('grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap'), 'Testigo 6-step tabs must adapt cleanly across mobile and tablet');
  assert.ok(testigo.includes('w-full sm:w-auto min-w-0 min-h-[44px]'), 'Testigo Puesto select must take full row width on narrow phones');

  const jurado = read('src/components/views/JuradoCampoView.tsx');
  assert.equal(jurado.includes('overflow-x-auto no-scrollbar scrollbar-none shadow-xl scroll-smooth'), false, 'Jurado 5-step tabs must wrap/stack without overflowing viewport');
  assert.ok(jurado.includes('jurado-tabs-bar') && jurado.includes('grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap'), 'Jurado 5-step tabs must adapt cleanly across mobile and tablet');

  const encuestas = read('src/components/views/EncuestasView.tsx');
  assert.ok(encuestas.includes('flex-1 min-h-[44px] py-2.5 rounded-xl'), 'Encuestas rating buttons must meet 44px touch height on tablet');

  const prog = read('src/components/views/ProgramaGobiernoView.tsx');
  assert.ok(prog.includes('btn-cta-eje min-h-[44px]'), 'ProgramaGobiernoView CTA buttons must meet 44px touch height');

  const est = read('src/components/views/GestionEstrategica.tsx');
  const dofaIdx = est.indexOf('TAB 3: MATRIZ DOFA');
  const dofaSlice = est.slice(dofaIdx, dofaIdx + 20000);
  assert.ok(
    dofaSlice.includes('lg:col-span-5') && dofaSlice.includes('lg:col-span-7') && dofaSlice.includes('xl:grid-cols-4'),
    'DOFA scorecard + 4 mini-cards must avoid squishing into 4 narrow columns on 768px tablet'
  );
  assert.ok(
    dofaSlice.includes('min-h-[44px] min-w-[100px]') && dofaSlice.includes('whitespace-nowrap'),
    'DOFA archetype preset pills must be >=100px wide and >=44px tall'
  );
});
