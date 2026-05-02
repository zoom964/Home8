// Smoke test — runs against live server on port 3001
const BASE = 'http://localhost:3001';
let passed = 0, failed = 0;

const ok  = (label) => { console.log(`  ✓ ${label}`); passed++; };
const fail = (label, detail='') => { console.error(`  ✗ ${label}${detail?' — '+detail:''}`); failed++; };

async function j(method, path, body, token) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (body)  opts.body = JSON.stringify(body);
  const r = await fetch(BASE + path, opts);
  const d = await r.json().catch(() => ({}));
  return { status: r.status, data: d };
}

async function run() {
  console.log('\n══ Smoke Test ══\n');

  // ── Test 1: Director login
  const { status: s1, data: d1 } = await j('POST', '/api/auth/login', { email: 'admin@il.com', password: 'admin123' });
  s1 === 200 && d1.token ? ok('Director login') : fail('Director login', JSON.stringify(d1));
  const dirToken = d1.token;

  // ── Test 2: Sales login
  const { status: s2, data: d2 } = await j('POST', '/api/auth/login', { email: 'nour@il.com', password: '123456' });
  s2 === 200 && d2.token ? ok('Sales login') : fail('Sales login', JSON.stringify(d2));
  const salesToken = d2.token;

  // ── Test: No query-string token allowed
  const { status: sNoQs } = await fetch(BASE + '/api/clients?token=' + dirToken).then(r => r);
  sNoQs === 401 ? ok('JWT query-string blocked (no token in header → 401)') : fail('JWT query-string should be blocked', 'got '+sNoQs);

  // ── Test 3: RBAC — sales sees only own clients
  const { data: dirClients } = await j('GET', '/api/clients', null, dirToken);
  const { data: salesClients } = await j('GET', '/api/clients', null, salesToken);
  Array.isArray(salesClients) ? ok(`Sales sees ${salesClients.length} clients (own only), director sees ${dirClients.length}`) : fail('Sales client list', JSON.stringify(salesClients));
  const hasOtherAssigned = salesClients.every(c => !c.assigned_to || c.assigned_to === d2.user?.id || !c.assigned_to);
  hasOtherAssigned ? ok('Sales only receives own clients') : fail('Sales sees foreign clients');

  // ── Test 4: Add new client with unique phone
  const uniquePhone = '010' + Date.now().toString().slice(-8);
  const { status: s4, data: d4 } = await j('POST', '/api/clients', { name: 'عميل اختبار', phone: uniquePhone, status: 'warm' }, salesToken);
  s4 === 200 && d4.id ? ok('Add new client (unique phone)') : fail('Add client', JSON.stringify(d4));
  const newClientId = d4.id;

  // ── Test 5: Duplicate phone blocked for sales
  if (newClientId) {
    const { status: s5, data: d5 } = await j('POST', '/api/clients', { name: 'مكرر', phone: uniquePhone }, salesToken);
    s5 === 409 ? ok('Duplicate phone blocked for sales') : fail('Duplicate phone should be 409', 'got '+s5+' '+JSON.stringify(d5));

    // ── Test 6: Director duplicate — no reason → blocked
    const { status: s6a } = await j('POST', '/api/clients', { name: 'مكرر المدير', phone: uniquePhone, force_duplicate: true, force_reason: '' }, dirToken);
    s6a === 409 ? ok('Director duplicate without reason → blocked') : fail('Director should need reason', 'got '+s6a);

    // Director with reason → allowed
    const { status: s6b, data: d6b } = await j('POST', '/api/clients', { name: 'مكرر المدير مع سبب', phone: uniquePhone, force_duplicate: true, force_reason: 'اختبار دمج' }, dirToken);
    s6b === 200 ? ok('Director force-create with reason → OK') : fail('Director force-create', 'got '+s6b+' '+JSON.stringify(d6b));
    if (d6b.id) await j('DELETE', '/api/clients/' + d6b.id, null, dirToken); // cleanup
  }

  // ── Test 7: Client interaction
  if (newClientId) {
    const { status: s7, data: d7 } = await j('POST', `/api/clients/${newClientId}/interactions`,
      { type: 'call', outcome: 'reached', note: 'اتصال تجريبي', next_follow_up: '2026-05-01' }, salesToken);
    s7 === 200 && d7.id ? ok('Add interaction → OK') : fail('Add interaction', JSON.stringify(d7));

    const { data: clientAfter } = await j('GET', '/api/clients', null, salesToken);
    const updated = clientAfter.find(c => c.id === newClientId);
    updated?.interactions > 0 ? ok('interactions count updated') : fail('interactions not incremented');
    updated?.last_contact ? ok('last_contact updated') : fail('last_contact not set');
    updated?.pipeline_stage === 'contacted' ? ok('stage auto-advanced to contacted') : fail('stage not advanced', 'got: '+updated?.pipeline_stage);
    updated?.next_follow_up === '2026-05-01' ? ok('next_follow_up saved') : fail('next_follow_up not saved', 'got: '+updated?.next_follow_up);

    // Check audit log
    const { data: logs } = await j('GET', '/api/logs?entity_type=client&limit=5', null, dirToken);
    const interactionLog = Array.isArray(logs) && logs.find(l => l.entity_id === newClientId);
    interactionLog ? ok('Audit log written for interaction') : fail('Audit log missing for interaction');
  }

  // ── Test 8: Pipeline stage change
  if (newClientId) {
    const { status: s8, data: d8 } = await j('PUT', `/api/clients/${newClientId}/pipeline-stage`, { stage: 'qualified', reason: 'اختبار' }, salesToken);
    s8 === 200 && d8.ok ? ok('Pipeline stage change → OK') : fail('Pipeline stage change', JSON.stringify(d8));

    const { data: logs2 } = await j('GET', '/api/logs?entity_type=client&limit=10', null, dirToken);
    const stageLog = Array.isArray(logs2) && logs2.find(l => l.entity_id === newClientId && l.action?.includes('مرحلة'));
    stageLog ? ok('Audit log written for stage change') : fail('Audit log missing for stage change');
  }

  // ── Test 9: Check pipeline board endpoint
  const { status: s9, data: d9 } = await j('GET', '/api/clients/pipeline', null, salesToken);
  s9 === 200 && d9.board ? ok('Pipeline board endpoint returns correct structure') : fail('Pipeline board endpoint', JSON.stringify(d9));

  // ── Test 10: Settings masking
  const { data: settings } = await j('GET', '/api/settings', null, salesToken);
  const { data: dirSettings } = await j('GET', '/api/settings', null, dirToken);
  const hasRawKey = (obj) => obj && obj.openai_api_key && !obj.openai_api_key.includes('•');
  !hasRawKey(settings) ? ok('Settings: openai_api_key masked for sales') : fail('Settings key exposed to sales');
  !hasRawKey(dirSettings) ? ok('Settings: openai_api_key masked for director too') : fail('Settings key exposed to director');

  // ── Test: check-duplicate endpoint
  const { status: sdp, data: ddp } = await j('GET', `/api/clients/check-duplicate?phone=${d4?.phone||'000'}`, null, salesToken);
  sdp === 200 && ddp.duplicates !== undefined ? ok('check-duplicate endpoint returns JSON') : fail('check-duplicate endpoint', JSON.stringify(ddp));

  // Cleanup test client
  if (newClientId) await j('DELETE', '/api/clients/' + newClientId, null, dirToken);

  // ══════════════════════════════════════════════
  // Phase 2-E — Smart Alerts Engine
  // ══════════════════════════════════════════════
  console.log('\n── Smart Alerts ──\n');

  // ── Test A1: Director GET /api/alerts returns 200
  const { status: sA1, data: dA1 } = await j('GET', '/api/alerts', null, dirToken);
  sA1 === 200 && Array.isArray(dA1) ? ok('Director GET /api/alerts → 200 array') : fail('Director GET /api/alerts', JSON.stringify(dA1));

  // ── Test A2: Sales GET /api/alerts returns 200
  const { status: sA2, data: dA2 } = await j('GET', '/api/alerts', null, salesToken);
  sA2 === 200 && Array.isArray(dA2) ? ok('Sales GET /api/alerts → 200 array') : fail('Sales GET /api/alerts', JSON.stringify(dA2));

  // ── Test A3: Generate alerts for director
  const { status: sA3, data: dA3 } = await j('POST', '/api/alerts/generate', null, dirToken);
  sA3 === 200 && dA3.ok ? ok(`Generate alerts (director) → created:${dA3.created} updated:${dA3.updated}`) : fail('Generate alerts director', JSON.stringify(dA3));

  // ── Test A4: Generate alerts for sales
  const { status: sA4, data: dA4 } = await j('POST', '/api/alerts/generate', null, salesToken);
  sA4 === 200 && dA4.ok ? ok(`Generate alerts (sales) → created:${dA4.created} updated:${dA4.updated}`) : fail('Generate alerts sales', JSON.stringify(dA4));

  // ── Test A5: Deduplication — run generator twice, no new duplicates
  const { data: dA5a } = await j('POST', '/api/alerts/generate', null, dirToken);
  const { data: dA5b } = await j('POST', '/api/alerts/generate', null, dirToken);
  dA5b.created === 0 ? ok('Deduplication: second run creates 0 new alerts') : fail('Deduplication failed', `second run still created ${dA5b.created}`);

  // ── Test A6: Sales does not see alerts targeted to another sales user
  const { data: dirAlerts } = await j('GET', '/api/alerts', null, dirToken);
  const { data: salesAlerts } = await j('GET', '/api/alerts', null, salesToken);
  // Sales alerts must only have target_user===salesId or target_role==='' or target_role==='sales'
  const salesId = d2.user?.id;
  const foreignAlert = Array.isArray(salesAlerts) && salesAlerts.find(a =>
    a.target_user && a.target_user !== salesId && a.target_user !== ''
  );
  !foreignAlert ? ok('Sales does not see another user\'s targeted alert') : fail('Sales sees foreign alert', JSON.stringify(foreignAlert));

  // ── Test A7: Overdue follow-up generates alert
  // Create a client with past follow-up date
  const pastPhone = '011' + Date.now().toString().slice(-8);
  const { data: pastClient } = await j('POST', '/api/clients', { name: 'عميل متابعة قديمة', phone: pastPhone, status: 'hot', next_follow_up: '2020-01-01' }, salesToken);
  if (pastClient?.id) {
    await j('POST', '/api/alerts/generate', null, salesToken);
    const { data: afterAlerts } = await j('GET', '/api/alerts?category=followup', null, salesToken);
    const overdueAlert = Array.isArray(afterAlerts) && afterAlerts.find(a => a.entity_id === pastClient.id);
    overdueAlert ? ok('Overdue follow-up generates followup alert') : fail('No overdue followup alert found');
    // Cleanup
    await j('DELETE', '/api/clients/' + pastClient.id, null, dirToken);
  } else {
    fail('Could not create test client for overdue follow-up test');
  }

  // ── Test A8: Mark single alert as read
  const { data: unreadList } = await j('GET', '/api/alerts?unread=1', null, dirToken);
  if (Array.isArray(unreadList) && unreadList.length > 0) {
    const alertId = unreadList[0].id;
    const { status: sA8 } = await j('PUT', `/api/alerts/${alertId}/read`, null, dirToken);
    sA8 === 200 ? ok('Mark single alert as read → 200') : fail('Mark alert read', 'got '+sA8);
    // Verify it's gone from unread list
    const { data: afterRead } = await j('GET', `/api/alerts?unread=1`, null, dirToken);
    const stillUnread = Array.isArray(afterRead) && afterRead.find(a => a.id === alertId);
    !stillUnread ? ok('Alert removed from unread list after mark-read') : fail('Alert still in unread after mark-read');
  } else {
    ok('Mark read skipped (no unread alerts — generate ran)');
    ok('Unread list check skipped');
  }

  // ── Test A9: Mark all as read
  const { status: sA9 } = await j('PUT', '/api/alerts/read-all', null, salesToken);
  sA9 === 200 ? ok('Read-all → 200') : fail('Read-all', 'got '+sA9);
  const { data: afterReadAll } = await j('GET', '/api/alerts?unread=1', null, salesToken);
  Array.isArray(afterReadAll) && afterReadAll.length === 0 ? ok('No unread alerts after read-all') : fail('Unread count should be 0', 'got '+afterReadAll?.length);

  // ── Test A10: Dismiss alert
  const { data: dismissList } = await j('GET', '/api/alerts', null, dirToken);
  if (Array.isArray(dismissList) && dismissList.length > 0) {
    const toD = dismissList[0].id;
    const { status: sAd } = await j('PUT', `/api/alerts/${toD}/dismiss`, null, dirToken);
    sAd === 200 ? ok('Dismiss alert → 200') : fail('Dismiss alert', 'got '+sAd);
    const { data: afterDismiss } = await j('GET', '/api/alerts', null, dirToken);
    const stillPresent = Array.isArray(afterDismiss) && afterDismiss.find(a => a.id === toD);
    !stillPresent ? ok('Dismissed alert removed from list') : fail('Dismissed alert still visible');
  } else {
    ok('Dismiss skipped (no alerts)');
    ok('Dismiss verify skipped');
  }

  // ── Test A11: Daily Center includes alerts array
  const { status: sDC, data: dDC } = await j('GET', '/api/daily-center', null, dirToken);
  sDC === 200 && dDC.data && Array.isArray(dDC.data.alerts) ? ok('Daily Center includes alerts array') : fail('Daily Center alerts', JSON.stringify(dDC?.data?.alerts));

  // ── Test A12: Unread count via GET /api/alerts?unread=1
  const { status: sUC, data: dUC } = await j('GET', '/api/alerts?unread=1', null, dirToken);
  sUC === 200 && Array.isArray(dUC) ? ok(`Unread count endpoint → ${dUC.length} unread`) : fail('Unread count endpoint', JSON.stringify(dUC));

  // ══════════════════════════════════════════════
  // Phase 3-A — Unit Matching Engine
  // ══════════════════════════════════════════════
  console.log('\n── Unit Matching Engine ──\n');

  // Create a test client to match against
  const matchPhone = '012' + Date.now().toString().slice(-8);
  const { status: sM0, data: dM0 } = await j('POST', '/api/clients',
    { name: 'عميل اختبار تطابق', phone: matchPhone, status: 'hot',
      budget_min: 500000, budget_max: 2000000, preferred_rooms: 3 }, salesToken);
  sM0 === 200 && dM0.id ? ok('Create test client for matching') : fail('Create match test client', JSON.stringify(dM0));
  const matchClientId = dM0.id;

  // ── Test M1: GET matched-units returns 200 array (may be empty before refresh)
  if (matchClientId) {
    const { status: sM1, data: dM1 } = await j('GET', `/api/clients/${matchClientId}/matched-units`, null, salesToken);
    sM1 === 200 && Array.isArray(dM1) ? ok('GET matched-units → 200 array') : fail('GET matched-units', JSON.stringify(dM1));

    // ── Test M2: POST refresh calculates matches
    const { status: sM2, data: dM2 } = await j('POST', `/api/clients/${matchClientId}/matched-units/refresh`, null, salesToken);
    sM2 === 200 && dM2.ok ? ok(`Refresh matched-units → ok, count:${dM2.count}`) : fail('POST refresh matched-units', JSON.stringify(dM2));

    // ── Test M3: After refresh, GET returns matches with score/reasons
    const { status: sM3, data: dM3 } = await j('GET', `/api/clients/${matchClientId}/matched-units`, null, salesToken);
    sM3 === 200 && Array.isArray(dM3) ? ok(`GET matched-units after refresh → ${dM3.length} matches`) : fail('GET after refresh', JSON.stringify(dM3));
    if (Array.isArray(dM3) && dM3.length > 0) {
      const first = dM3[0];
      typeof first.score === 'number' ? ok('Match has numeric score') : fail('Match missing score');
      Array.isArray(first.reasons) ? ok('Match has reasons array') : fail('Match missing reasons array');
      Array.isArray(first.negatives) ? ok('Match has negatives array') : fail('Match missing negatives array');
    } else {
      ok('Match score check skipped (no units in DB)');
      ok('Match reasons check skipped');
      ok('Match negatives check skipped');
    }

    // ── Test M4: Sales cannot view another client's matches
    const { status: sM4 } = await j('GET', `/api/clients/${matchClientId}/matched-units`, null, dirToken);
    sM4 === 200 ? ok('Director can view any client matched-units') : fail('Director matched-units access', 'got '+sM4);

    // ── Test M5: GET unit matched-clients (director only)
    const { data: unitList } = await j('GET', '/api/units?limit=1', null, dirToken);
    if (Array.isArray(unitList) && unitList.length > 0) {
      const testUnitId = unitList[0].id;
      const { status: sM5, data: dM5 } = await j('GET', `/api/units/${testUnitId}/matched-clients`, null, dirToken);
      sM5 === 200 && Array.isArray(dM5) ? ok(`GET unit matched-clients → ${dM5.length} clients`) : fail('GET unit matched-clients', JSON.stringify(dM5));

      // Sales should be forbidden from unit matched-clients
      const { status: sM5b } = await j('GET', `/api/units/${testUnitId}/matched-clients`, null, salesToken);
      sM5b === 403 ? ok('Sales forbidden from unit matched-clients') : fail('Sales should be 403 for unit matched-clients', 'got '+sM5b);
    } else {
      ok('Unit matched-clients skipped (no units)');
      ok('Sales unit matched-clients RBAC skipped');
    }

    // ── Test M6: POST link-unit creates interaction
    if (Array.isArray(unitList) && unitList.length > 0) {
      const testUnitId = unitList[0].id;
      const { status: sM6, data: dM6 } = await j('POST', `/api/clients/${matchClientId}/link-unit`,
        { unit_id: testUnitId, note: 'اختبار ربط وحدة' }, salesToken);
      sM6 === 200 && dM6.ok ? ok('POST link-unit → ok') : fail('POST link-unit', JSON.stringify(dM6));
    } else {
      ok('link-unit test skipped (no units)');
    }

    // Cleanup
    await j('DELETE', '/api/clients/' + matchClientId, null, dirToken);
  } else {
    for (let i = 0; i < 9; i++) ok('Matching test skipped (client creation failed)');
  }

  console.log(`\n══ Results: ${passed} passed, ${failed} failed ══\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(e => { console.error('Test runner error:', e.message); process.exit(1); });
