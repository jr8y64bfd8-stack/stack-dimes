// Records stay on this device. Never count a demo or a pass on a demo part.
export function logbook(store, joints, plans, best) {
  const $ = id => document.getElementById(id);
  const dialog = $('book'), body = $('entries');
  const scores = store.get('records', {});
  const pct = v => Math.round(100 * Math.min(1, Math.max(0, v))) + '%';
  const row = (name, value, level) => {
    const line = document.createElement('div'), label = document.createElement('span');
    label.textContent = name;
    if (Number.isFinite(level)) {
      const meter = document.createElement('meter');
      meter.value = level;
      meter.setAttribute('aria-label', name);
      line.append(label, meter, String(value));
    } else line.append(label, String(value));
    body.append(line);
  };
  const open = (title, note) => {
    $('bookTitle').textContent = title;
    $('bookNote').textContent = note;
    body.replaceChildren();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  $('bookClose').onclick = () => dialog.close();
  $('records').onclick = () => {
    const count = joints.filter(k => scores[k] >= 80).length;
    open('Weld log', count + '/6 joints at 80 or better. Finish a first pass to set a best. Demos and extra passes are practice.');
    for (const k of joints) row(TIG.JOINTS[k].name, scores[k] ?? '—', (scores[k] || 0) / 100);
    row('Exhaust · passed', best.exhaust ?? '—', (best.exhaust || 0) / 100);
    for (const [k, name] of Object.entries(plans)) if (k !== 'blank') row(name, scores[k] ?? '—', (scores[k] || 0) / 100);
  };
  return (r, key, demo, repeat, previous, rhythm) => {
    const free = r.free, blank = key === 'blank';
    const eligible = !rhythm && !demo && !repeat && !blank && (r.tube ? r.pass :
      free ? !r.holes && r.cov >= .9 : !r.hole && r.part >= .94);
    const old = r.tube ? previous : scores[key];
    const record = eligible && Number.isFinite(r.total) && (old == null || r.total > old);
    if (record && !r.tube) {
      scores[key] = r.total;
      store.set('records', scores);
    }
    const status = demo ? 'Demo' : rhythm ? 'Steady hand' : repeat || blank ? 'Practice' : record ? 'New best ' + r.total :
      old != null ? 'Best ' + old : r.tube ? 'Pass to set a best' : 'Finish clean to set a best';
    $('report').textContent = status + '   ·   Weld details  ›';
    $('report').onclick = () => {
      open('Weld details', status);
      if (rhythm) {
        row('Best chain', '×' + rhythm.longest);
        row('Steady travel', rhythm.hold + '%', rhythm.hold / 100);
      }
      if (free) {
        row('Travel', r.inches.toFixed(2) + ' in');
        if (!blank) { row('Chalk covered', pct(r.cov), r.cov); row('Off the line', pct(r.off)); }
        row('Burn-throughs', r.holes);
        row('Crater cracks', r.cracks);
      } else {
        row('Coverage', pct(r.part), r.part);
        row('Root fusion', pct(r.root), r.root);
        if (r.tube) row('Tie-in', r.tied ? 'Yes' : 'No');
        for (const [label, score] of [['Size',r.sSize],['Profile',r.sProf],['Crater',r.crater]])
          row(label, pct(score), score);
      }
      if (!free || r.dabs) row(r.bare ? 'Travel consistency' : 'Rhythm', pct(r.sDimes), r.sDimes);
      row('Color', pct(r.sColor), r.sColor);
      row('Tungsten dips', r.dips);
    };
  };
}
