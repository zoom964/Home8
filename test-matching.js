'use strict';
// Isolated unit tests for calculateUnitMatch — Step 2 verification
// Does NOT import server.js; function is re-declared inline for isolation.

const calculateUnitMatch = (client, unit) => {
  let score = 0;
  const reasons = [], negatives = [];
  const clientProject = client.preferred_project || client.project || '';
  const clientType    = client.preferred_unit_type || client.type  || '';
  const hasDetailedPrefs = (client.budget_max > 0) || (client.preferred_area_min > 0) ||
    (client.preferred_area_max > 0) || (client.preferred_rooms > 0);

  if (clientProject && unit.project === clientProject) { score += 20; reasons.push('مشروع مطابق'); }
  else if (clientProject) { negatives.push('مشروع مختلف'); }

  if (clientType && unit.type === clientType) { score += 15; reasons.push('نوع الوحدة مناسب'); }

  const bMax = client.budget_max || 0, bMin = client.budget_min || 0;
  if (bMax > 0 && unit.price > 0) {
    if (unit.price <= bMax) {
      if (bMin > 0 && unit.price >= bMin) { score += 25; reasons.push('السعر ضمن الميزانية'); }
      else { score += 18; reasons.push('السعر مناسب للميزانية'); }
    } else {
      const over = (unit.price - bMax) / bMax;
      if (over > 0.3) { score -= 15; negatives.push('السعر يتجاوز الميزانية >30%'); }
      else if (over > 0.1) { score -= 8; negatives.push('السعر يتجاوز الميزانية قليلاً'); }
      else { score -= 3; negatives.push('السعر اعلى بهامش بسيط'); }
    }
  } else if (unit.price > 0) { score += 8; }

  const aMin = client.preferred_area_min || 0, aMax = client.preferred_area_max || 0;
  if ((aMin > 0 || aMax > 0) && unit.area > 0) {
    const ok = (!aMin || unit.area >= aMin) && (!aMax || unit.area <= aMax);
    if (ok) { score += 10; reasons.push('المساحة مناسبة'); }
    else negatives.push(unit.area < aMin ? 'المساحة اصغر من المطلوب' : 'المساحة اكبر من المطلوب');
  }

  const prefRooms = client.preferred_rooms || 0;
  if (prefRooms > 0 && unit.rooms > 0) {
    if (unit.rooms === prefRooms) { score += 10; reasons.push('عدد الغرف مناسب'); }
    else if (Math.abs(unit.rooms - prefRooms) === 1) { score += 5; reasons.push('عدد الغرف قريب من المطلوب'); }
  }

  if (unit.status === 'available') { score += 10; reasons.push('الوحدة متاحة'); }
  else if (unit.status === 'reserved') { score += 2; negatives.push('الوحدة محجوزة مؤقتاً'); }
  else if (unit.status === 'sold') { score -= 200; negatives.push('الوحدة مباعة'); }

  if (unit.featured || unit.important) {
    score += 5; reasons.push(unit.featured ? 'وحدة مميزة' : 'وحدة مهمة');
  }

  if (unit.assigned_to && client.assigned_to && unit.assigned_to === client.assigned_to) {
    score += 5; reasons.push('مسند لنفس المبيعات');
  }

  if (!hasDetailedPrefs && (client.quality || 0) >= 70) {
    score += 3; reasons.push('عميل ذو جودة عالية');
  }

  if (!unit.price || unit.price === 0) { score -= 3; negatives.push('السعر غير محدد'); }
  if (!unit.area  || unit.area  === 0) { negatives.push('المساحة غير محددة'); }

  return { score: Math.max(0, Math.min(100, score)), reasons, negatives };
};

// ── test runner ──────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const assert = (label, cond) => {
  if (cond) { console.log('  ✓', label); pass++; }
  else       { console.log('  ✗ FAIL:', label); fail++; }
};

// ── Case 1: perfect match ────────────────────────────────────────────────
console.log('\nCase 1: perfect match — all preferences set, all match');
const c1 = { preferred_project:'coral', preferred_unit_type:'شقة',
              budget_min:800000, budget_max:1200000,
              preferred_area_min:100, preferred_area_max:160,
              preferred_rooms:3, quality:80, assigned_to:'u1' };
const u1 = { project:'coral', type:'شقة', price:1000000, area:130,
             rooms:3, status:'available', featured:1, assigned_to:'u1' };
const r1 = calculateUnitMatch(c1, u1);
console.log('  score:', r1.score, '| reasons:', r1.reasons.join(', '));
console.log('  negatives:', r1.negatives.join(', ') || 'none');
assert('score capped at 100', r1.score === 100);
assert('no negatives', r1.negatives.length === 0);
assert('project match', r1.reasons.includes('مشروع مطابق'));
assert('type match', r1.reasons.includes('نوع الوحدة مناسب'));
assert('budget in range', r1.reasons.includes('السعر ضمن الميزانية'));
assert('area match', r1.reasons.includes('المساحة مناسبة'));
assert('rooms match', r1.reasons.includes('عدد الغرف مناسب'));
assert('availability', r1.reasons.includes('الوحدة متاحة'));
assert('featured', r1.reasons.includes('وحدة مميزة'));
assert('same sales', r1.reasons.includes('مسند لنفس المبيعات'));

// ── Case 2: sold unit — strong negative, score must be 0 ────────────────
console.log('\nCase 2: sold unit');
const r2 = calculateUnitMatch(c1, { ...u1, status:'sold' });
console.log('  score:', r2.score, '| negatives:', r2.negatives.join(', '));
assert('sold unit score = 0', r2.score === 0);
assert('sold warning in negatives', r2.negatives.includes('الوحدة مباعة'));

// ── Case 3: reserved unit — warning present, score > 0 ──────────────────
console.log('\nCase 3: reserved unit');
const r3 = calculateUnitMatch(c1, { ...u1, status:'reserved', featured:0, assigned_to:null });
console.log('  score:', r3.score, '| negatives:', r3.negatives.join(', '));
assert('reserved still has score > 0', r3.score > 0);
assert('reserved warning in negatives', r3.negatives.includes('الوحدة محجوزة مؤقتاً'));

// ── Case 4: budget exceeded >30% ────────────────────────────────────────
console.log('\nCase 4: price exceeds budget by >30%');
const r4 = calculateUnitMatch(c1, { ...u1, price:1700000 });
console.log('  score:', r4.score, '| negatives:', r4.negatives.join(', '));
assert('budget-over >30% negative present', r4.negatives.includes('السعر يتجاوز الميزانية >30%'));

// ── Case 5: missing unit price ───────────────────────────────────────────
console.log('\nCase 5: unit with no price');
const r5 = calculateUnitMatch(c1, { ...u1, price:0 });
console.log('  score:', r5.score, '| negatives:', r5.negatives.join(', '));
assert('missing price negative', r5.negatives.includes('السعر غير محدد'));

// ── Case 6: missing unit area ────────────────────────────────────────────
console.log('\nCase 6: unit with no area');
const r6 = calculateUnitMatch(c1, { ...u1, area:0 });
console.log('  score:', r6.score, '| negatives:', r6.negatives.join(', '));
assert('missing area negative', r6.negatives.includes('المساحة غير محددة'));

// ── Case 7: preferred_project takes precedence over legacy project ────────
console.log('\nCase 7: preferred_project (coral) overrides legacy project (nour)');
const c7 = { preferred_project:'coral', project:'nour', quality:50 };
const u7 = { project:'coral', type:'', price:900000, area:100, rooms:2, status:'available' };
const r7 = calculateUnitMatch(c7, u7);
console.log('  score:', r7.score, '| reasons:', r7.reasons.join(', '));
assert('preferred_project wins', r7.reasons.includes('مشروع مطابق'));

// ── Case 8: preferred_unit_type takes precedence over legacy type ─────────
console.log('\nCase 8: preferred_unit_type (شقة) overrides legacy type (فيلا)');
const c8 = { preferred_unit_type:'شقة', type:'فيلا' };
const u8 = { project:'', type:'شقة', price:500000, area:0, rooms:0, status:'available' };
const r8 = calculateUnitMatch(c8, u8);
console.log('  score:', r8.score, '| reasons:', r8.reasons.join(', '));
assert('preferred_unit_type wins', r8.reasons.includes('نوع الوحدة مناسب'));

// ── Case 9: sparse client + quality >= 70 gets boost ─────────────────────
console.log('\nCase 9: sparse client, quality=75, no prefs — quality boost fires');
const c9 = { quality:75 };
const u9 = { project:'coral', type:'شقة', price:800000, area:120, rooms:3, status:'available', featured:0 };
const r9 = calculateUnitMatch(c9, u9);
console.log('  score:', r9.score, '| reasons:', r9.reasons.join(', '));
assert('quality boost reason present', r9.reasons.includes('عميل ذو جودة عالية'));
assert('quality boost does NOT fire when client has prefs', (() => {
  const cWithPrefs = { quality:75, budget_max:1000000 };
  const rp = calculateUnitMatch(cWithPrefs, u9);
  return !rp.reasons.includes('عميل ذو جودة عالية');
})());

// ── Case 10: score floor = 0 (worst possible unit) ───────────────────────
console.log('\nCase 10: worst-case unit — score must not go below 0');
const cW = { preferred_project:'nour', budget_max:100000 };
const uW = { project:'coral', type:'فيلا', price:5000000, area:0, rooms:0, status:'sold' };
const rW = calculateUnitMatch(cW, uW);
console.log('  score:', rW.score, '| negatives:', rW.negatives.join(', '));
assert('score >= 0', rW.score >= 0);
assert('sold in negatives', rW.negatives.includes('الوحدة مباعة'));

// ── Case 11: area too small ───────────────────────────────────────────────
console.log('\nCase 11: unit area smaller than client minimum');
const c11 = { preferred_area_min:150, preferred_area_max:250 };
const u11 = { project:'', type:'', price:900000, area:80, rooms:0, status:'available' };
const r11 = calculateUnitMatch(c11, u11);
console.log('  score:', r11.score, '| negatives:', r11.negatives.join(', '));
assert('area too small negative', r11.negatives.includes('المساحة اصغر من المطلوب'));

// ── Case 12: rooms off by 1 = partial credit ─────────────────────────────
console.log('\nCase 12: rooms off by 1 — partial rooms credit (+5)');
const c12 = { preferred_rooms:3, budget_max:1200000 };
const u12 = { project:'', type:'', price:1000000, area:0, rooms:2, status:'available' };
const r12 = calculateUnitMatch(c12, u12);
console.log('  score:', r12.score, '| reasons:', r12.reasons.join(', '));
assert('partial rooms reason present', r12.reasons.includes('عدد الغرف قريب من المطلوب'));

console.log('\n══ Results:', pass, 'passed,', fail, 'failed ══');
process.exit(fail > 0 ? 1 : 0);
