// Cuentas del día de cada puesto: reemplaza el cuaderno (ventas, familia, desayuno, sobrantes, gastos y dinero).
// Este archivo solo arma el HTML; los toques se manejan en app.js.
import { CUENTAS } from './catalog.js';

// Fotos de referencia que vienen con la app (fondo blanco). Una foto tomada en la app las reemplaza.
const REF = new Set(['s_lechon', 's_pollo', 's_cabeza', 'quinua', 'pina', 'mara', 'j_surtido', 'j_papaya', 'j_platano', 'j_fresa', 'j_pina',
  'j_mango', 'j_guayaba', 'j_melon', 'gelatina', 'empanada', 'arabe', 'saltena', 'papa_rell', 'quinua_p', 'pina_p',
  'm_redondilla', 'm_efectivo', 'm_sencillo', 'm_yape']);
// Productos del catálogo (Sobró) que usan una de esas fotos.
const REF_ALIAS = { emp_queso: 'empanada', emp_pizza: 'empanada', emp_pollo: 'empanada', emp_mixta: 'empanada', emp_arabe: 'arabe', agua_pina: 'pina', agua_mara: 'mara', m_empanadas: 'empanada' };
const refOf = (key) => (REF.has(key) ? key : REF_ALIAS[key] || null);

// Todo lo que se cuenta, ya separado en grande / pequeño cuando corresponde.
export const CU_FLAT = [];
CUENTAS.ventas.forEach((g) => g.items.forEach((it) => {
  if (it.sizes) {
    CU_FLAT.push({ key: it.id + '_g', name: it.name + ' grande', short: 'Grande', ph: it.id, sec: g.sec, base: it });
    CU_FLAT.push({ key: it.id + '_p', name: it.name + ' pequeña', short: 'Pequeña', ph: it.id + '_p', sec: g.sec, base: it });
  } else CU_FLAT.push({ key: it.id, name: it.name, ph: it.id, sec: g.sec, base: it });
}));
export const CU_ALL = [...CU_FLAT, ...CUENTAS.extra.map((it) => ({ key: it.id, name: it.name, ph: it.id, sec: 'Otros' }))];
export const CU_BY = Object.fromEntries(CU_ALL.map((x) => [x.key, x]));

// "279.5+24+5" -> 308.5 ; "" -> null
export function parseMoney(s) {
  const parts = String(s ?? '').split('+').map((x) => parseFloat(x.trim().replace(',', '.'))).filter((n) => Number.isFinite(n));
  return parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) * 100) / 100 : null;
}
export const cleanMoney = (s) => String(s ?? '').replace(/[^\d.,+]/g, '').replace(/\++/g, '+').replace(/^\+/, '');
export const soles = (n) => 'S/ ' + (n ?? 0).toFixed(2);

export const sumMap = (m) => Object.values(m || {}).reduce((a, b) => a + (+b || 0), 0);
export const gastosOf = (d) => Object.entries(d.g || {}).filter(([, x]) => x && !x.del).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
export const gastosTotal = (d) => gastosOf(d).reduce((a, [, x]) => a + (parseMoney(x.m) || 0), 0);
export const whoList = () => [...CUENTAS.people, { id: 'desayuno', name: 'Desayuno de las trabajadoras' }];

const fechaLarga = (date) => new Date(date + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());

export function makeCuentas(h) {
  const { esc, ico, S, hhmm } = h;

  // Foto del producto (o un recuadro con su nombre mientras no tenga foto).
  // El tamaño pequeño (quinua_p) usa su propia foto si la tiene; si no, la del producto.
  const photo = (key0, name, cls = '') => {
    const base = key0.replace(/_[gp]$/, '');
    const key = S.photos[key0] || refOf(key0) || base === key0 ? key0 : base;
    const ph = S.photos[key];
    if (ph && ph.data) return `<img class="cu-img ${cls}" src="${ph.data}" alt="">`;
    if (refOf(key)) return `<img class="cu-img ref ${cls}" src="fotos/${refOf(key)}.jpg" alt="" loading="lazy">`;
    return `<span class="cu-img none ${cls}"><span>${esc(name)}</span></span>`;
  };
  const photoBtn = (key, name, inner, act) => (act ? `<button class="cu-ph" ${act}>${inner}</button>` : `<div class="cu-ph">${inner}</div>`);

  const stepper = (attrs, n) => `<div class="cu-st"><button ${attrs} data-d="-1" aria-label="uno menos" ${n ? '' : 'disabled'}>−</button><b>${n}</b><button ${attrs} data-d="1" aria-label="uno más">+</button></div>`;

  // Cuadrícula de fotos con contador. "act" arma los atributos del botón para cada clave
  // (ventas: cu-v; lo que comió alguien: cu-c con su nombre).
  function grid(groups, vals, act, withTot = true) {
    return groups.map((g) => {
      const tot = g.items.reduce((a, it) => a + (it.sizes ? (+vals[it.id + '_g'] || 0) + (+vals[it.id + '_p'] || 0) : (+vals[it.id] || 0)), 0);
      return `<h2 class="sec">${esc(g.sec)}${withTot ? ` <span class="cu-tot">${tot}</span>` : ''}</h2><div class="cu-grid">${g.items.map((it) => {
        if (it.sizes) {
          const gk = it.id + '_g'; const pk = it.id + '_p';
          return `<div class="cu-card ${(+vals[gk] || +vals[pk]) ? 'has' : ''}"><div class="cu-ph2">
            <div><button class="cu-ph" ${act(gk)} data-d="1" aria-label="Sumar ${esc(it.name)} grande">${photo(it.id, it.name)}${+vals[gk] ? `<b class="cu-badge">${vals[gk]}</b>` : ''}</button><small>Grande</small></div>
            <div><button class="cu-ph" ${act(pk)} data-d="1" aria-label="Sumar ${esc(it.name)} pequeña">${photo(pk, it.name)}${+vals[pk] ? `<b class="cu-badge">${vals[pk]}</b>` : ''}</button><small>Pequeña</small></div></div>
            <div class="cu-nm">${esc(it.name)}</div>
            <div class="cu-sz"><span>Grande</span>${stepper(act(gk), +vals[gk] || 0)}</div>
            <div class="cu-sz"><span>Pequeña</span>${stepper(act(pk), +vals[pk] || 0)}</div></div>`;
        }
        const n = +vals[it.id] || 0;
        return `<div class="cu-card ${n ? 'has' : ''} ${S.popKey === 'cu:' + it.id ? 'pop' : ''}"><button class="cu-ph" ${act(it.id)} data-d="1" aria-label="Sumar ${esc(it.name)}">${photo(it.id, it.name)}${n ? `<b class="cu-badge">${n}</b>` : ''}</button>
          <div class="cu-nm">${esc(it.name)}</div>${stepper(act(it.id), n)}</div>`;
      }).join('')}</div>`;
    }).join('');
  }
  const CONSUMO = [...CUENTAS.ventas, { sec: 'Empanadas y otros', items: CUENTAS.extra }];

  function ventasStep(d) {
    return grid(CUENTAS.ventas, d.v || {}, (k) => `data-act="cu-v" data-k="${k}"`)
      + '<p class="hint pad-s">Toca la foto para sumar uno. Pueden anotar desde varios celulares a la vez.</p>';
  }

  function whoCard(w, d) {
    const items = Object.entries((d.c || {})[w.id] || {}).filter(([, n]) => +n > 0);
    const isFam = w.id === 'familiar'; const isDes = w.id === 'desayuno';
    const famVal = S.cuDraft.cuFam ?? d.famName ?? '';
    return `<div class="card cu-who">
      <div class="cu-wh">${isDes ? '' : `<span class="cu-av"><span class="cu-ph">${photo('p_' + w.id, w.name.slice(0, 1))}</span></span>`}
        <div class="cu-wn">${isFam ? `<input id="cuFam" data-field="cufam" placeholder="Familiar: escribe su nombre" value="${esc(famVal)}" autocomplete="off">` : `<b>${esc(w.name)}</b>`}
        <small>${isDes ? 'Lo que comen las chicas en su desayuno' : 'No paga'}</small></div>
        ${items.length ? `<span class="cu-tot">${sumMap(Object.fromEntries(items))}</span>` : ''}</div>
      ${items.length ? `<div class="cu-chips">${items.map(([k, n]) => {
        const it = CU_BY[k] || { name: k, ph: k };
        return `<div class="cu-chip"><span class="cu-mini">${photo(it.ph, it.name.slice(0, 1))}</span><span class="t">${esc(it.name)}</span>
          ${stepper(`data-act="cu-c" data-w="${w.id}" data-k="${k}"`, +n)}</div>`;
      }).join('')}</div>` : ''}
      <button class="btn small cu-add" data-act="cu-pick" data-w="${w.id}">${ico('plus', 18)} ${items.length ? 'Agregar más' : isDes ? 'Anotar el desayuno' : 'Anotar lo que comió'}</button>
    </div>`;
  }

  function familiaStep(d) {
    const ws = whoList();
    return `<h2 class="sec">Familia (no pagan)</h2>${ws.filter((w) => w.id !== 'desayuno').map((w) => whoCard(w, d)).join('')}
      <h2 class="sec">Desayuno</h2>${whoCard(ws.find((w) => w.id === 'desayuno'), d)}`;
  }

  function pickGrid(w, d) {
    return grid(CONSUMO, (d.c || {})[w] || {}, (k) => `data-act="cu-c" data-w="${w}" data-k="${k}"`, false);
  }

  function sobroStep(owner, h2) {
    const { emp, waters, countsDoc, stepperCnt, fmtQty, shortName, date } = h2;
    const doc = countsDoc(owner, date);
    return `<h2 class="sec">Empanadas que sobraron</h2>
      <div class="card cu-list">${emp.map((p) => {
        const it = (doc.items || {})[p.id] || {};
        return `<div class="cu-lrow"><span class="cu-mini big">${photoBtn(p.id, p.name, photo(p.id, shortName(p.name).slice(0, 1)))}</span><b>${esc(shortName(p.name))}</b>${stepperCnt(p.id, 'left', it.left, owner, 'orange')}</div>`;
      }).join('') || '<p class="muted small">No hay empanadas en este puesto.</p>'}</div>
      <h2 class="sec">Quinua y aguas que sobraron</h2>
      <div class="card cu-list">${waters.map((p) => {
        const it = (doc.items || {})[p.id] || {};
        const val = it.left !== null && it.left !== undefined ? fmtQty(p, { mode: it.leftMode, qty: it.left }) : '';
        const nm = p.name.replace('Desayuno de ', '').replace(/^./, (c) => c.toUpperCase());
        return `<div class="cu-lrow"><span class="cu-mini big">${photoBtn(p.id, p.name, photo(p.id, nm.slice(0, 1)))}</span><b>${esc(nm)}</b>
          <button class="sob ${val ? 'on' : ''}" data-act="left-open" data-pid="${p.id}" data-o="${owner}">${val ? esc(val) : 'Anotar'}</button></div>`;
      }).join('')}</div>
      <p class="hint pad-s">Es lo mismo que en Llegadas: lo que anotes aquí también aparece allá, y le llega a la señora Elisa al enviar las cuentas.</p>`;
  }

  function dineroStep(d) {
    const gs = gastosOf(d);
    const money = d.money || {};
    return `<h2 class="sec">Gastos del día <span class="cu-tot">${soles(gastosTotal(d))}</span></h2>
      <div class="card cu-list">${gs.map(([gid, x]) => `<div class="cu-grow">
        <input id="cuGt_${gid}" data-field="cugt" data-g="${gid}" placeholder="¿Qué se compró?" value="${esc(S.cuDraft['cuGt_' + gid] ?? x.t ?? '')}" autocomplete="off">
        <label class="cu-min sm"><span>S/</span><input id="cuGm_${gid}" data-field="cugm" data-g="${gid}" inputmode="decimal" placeholder="0.00" value="${esc(S.cuDraft['cuGm_' + gid] ?? x.m ?? '')}"></label>
        <button class="cu-del" data-act="cu-gdel" data-g="${gid}" aria-label="Borrar gasto">${ico('x', 18)}</button></div>`).join('')}
        <div class="cu-quick">${CUENTAS.gastos.map((t) => `<button class="mode alt" data-act="cu-gadd" data-t="${esc(t)}">+ ${esc(t)}</button>`).join('')}
          <button class="mode alt" data-act="cu-gadd" data-t="">+ Otro gasto</button></div></div>
      <h2 class="sec">Dinero</h2>
      ${CUENTAS.money.map((m) => {
        const raw = S.cuDraft['cuM_' + m.id] ?? money[m.id] ?? '';
        const tot = parseMoney(raw);
        return `<div class="card cu-money">
          <span class="cu-mph">${photoBtn('m_' + m.id, m.name, photo('m_' + m.id, m.name))}</span>
          <div class="cu-mb"><b>${esc(m.name)}</b><small>${esc(m.hint)}</small>
            <label class="cu-min"><span>S/</span><input id="cuM_${m.id}" data-field="cum" data-k="${m.id}" inputmode="decimal" placeholder="0.00" value="${esc(raw)}"></label>
            <div class="cu-mf">${String(raw).includes('+') && tot !== null ? `<span class="cu-sum">= ${soles(tot)}</span>` : '<span></span>'}
            <button class="cu-plus" data-act="cu-mplus" data-k="${m.id}">+ Sumar otro</button></div></div></div>`;
      }).join('')}`;
  }

  const STEPS = [['ventas', 'Ventas'], ['familia', 'Familia'], ['sobro', 'Sobró']];

  function view(owner, date, d, h2) {
    const step = S.cuStep || 'ventas';
    const i = STEPS.findIndex((s) => s[0] === step);
    const vt = sumMap(d.v);
    const cTot = Object.values(d.c || {}).reduce((a, m) => a + sumMap(m), 0);
    const counts = { ventas: vt, familia: cTot };
    const sent = d.sentAt ? `<span class="pill ok">${ico('check', 14)} Enviado ${hhmm(d.sentAt)}</span>` : '<span class="pill wait">Sin enviar</span>';
    let body = '';
    if (step === 'ventas') body = ventasStep(d);
    else if (step === 'familia') body = familiaStep(d);
    else body = sobroStep(owner, h2);
    const next = STEPS[i + 1];
    return `<div class="cu-top"><div><b>Cuentas de hoy</b><small>${esc(fechaLarga(date))}</small></div>${sent}</div>
      <div class="cu-steps">${STEPS.map(([id, label], k) => `<button class="cu-s ${id === step ? 'on' : ''} ${k < i ? 'done' : ''}" data-act="cu-step" data-s="${id}">
        <i>${k + 1}</i><span>${label}</span>${counts[id] ? `<small>${counts[id]}</small>` : ''}</button>`).join('')}</div>
      ${body}
      <div class="cu-foot">
        ${next ? `<button class="btn primary xl" data-act="cu-step" data-s="${next[0]}">Siguiente: ${next[1]} ${ico('right', 20)}</button>`
    : `<button class="btn primary xl" data-act="tab" data-tab="dinero">Siguiente: Dinero ${ico('right', 20)}</button>`}
      </div>`;
  }

  // Pestaña Dinero: gastos, montos y el envío de las cuentas del día.
  function dineroView(owner, date, d) {
    const sent = d.sentAt ? `<span class="pill ok">${ico('check', 14)} Enviado ${hhmm(d.sentAt)}</span>` : '<span class="pill wait">Sin enviar</span>';
    return `<div class="cu-top"><div><b>Dinero de hoy</b><small>${esc(fechaLarga(date))}</small></div>${sent}</div>
      ${dineroStep(d)}
      <div class="cu-foot">
        <button class="btn primary xl" data-act="cu-send">${ico('send', 20)} ${d.sentAt ? 'Volver a enviar las cuentas' : 'Enviar las cuentas a la señora Elisa'}</button>
        ${d.sentAt ? `<p class="hint">Enviadas a las ${hhmm(d.sentAt)}${d.sentByName ? ' por ' + esc(d.sentByName.split(' ')[0]) : ''}. Si cambias algo, vuelve a enviarlas.</p>` : '<p class="hint">Se envían las ventas, la familia, lo que sobró y el dinero.</p>'}
      </div>`;
  }

  // Resumen para la señora Elisa (y Producción): un día completo.
  function summary(owner, date, d, h2) {
    const { countsDoc, fmtQty, emp, waters, OWNERS, days } = h2;
    const v = d.v || {};
    const idx = days.indexOf(date);
    const nav = `<div class="cu-nav"><button data-act="cu-day" data-d="${days[idx + 1] || ''}" ${days[idx + 1] ? '' : 'disabled'} aria-label="Día anterior">${ico('left', 22)}</button>
      <div><b>${esc(fechaLarga(date))}</b><small>${esc(OWNERS[owner] || owner)}</small></div>
      <button data-act="cu-day" data-d="${idx > 0 ? days[idx - 1] : ''}" ${idx > 0 ? '' : 'disabled'} aria-label="Día siguiente">${ico('right', 22)}</button></div>`;
    if (!Object.keys(d).length) return `${nav}<p class="muted pad">Ese día no anotaron cuentas.</p>`;
    const money = d.money || {};
    const cells = CUENTAS.money.map((m) => {
      const n = parseMoney(money[m.id]);
      return `<div class="cu-cell"><small>${esc(m.name)}</small><b>${n === null ? '—' : soles(n)}</b>${String(money[m.id] || '').includes('+') ? `<em>${esc(money[m.id])}</em>` : ''}</div>`;
    }).join('') + `<div class="cu-cell g"><small>Gastos</small><b>${soles(gastosTotal(d))}</b></div>`;
    const ventas = CUENTAS.ventas.map((g) => {
      const rows = g.items.map((it) => {
        if (it.sizes) {
          const a = +v[it.id + '_g'] || 0; const b = +v[it.id + '_p'] || 0;
          return a || b ? `<div class="cu-r"><span>${esc(it.name)}</span><b>G ${a} · P ${b}</b></div>` : '';
        }
        return +v[it.id] ? `<div class="cu-r"><span>${esc(it.name)}</span><b>${v[it.id]}</b></div>` : '';
      }).join('');
      return rows ? `<div class="cu-sg">${esc(g.sec)}</div>${rows}` : '';
    }).join('') || '<p class="muted small">No anotaron ventas.</p>';
    const cons = whoList().map((w) => {
      const items = Object.entries((d.c || {})[w.id] || {}).filter(([, n]) => +n > 0);
      if (!items.length) return '';
      const name = w.id === 'familiar' && d.famName ? d.famName : w.name;
      return `<div class="cu-r"><span>${esc(name)}</span><b>${items.map(([k, n]) => `${n > 1 ? n + ' ' : ''}${esc((CU_BY[k] || { name: k }).name)}`).join(' + ')}</b></div>`;
    }).join('') || '<p class="muted small">Nadie anotado.</p>';
    const doc = countsDoc(owner, date);
    const left = [...emp, ...waters].map((p) => {
      const it = (doc.items || {})[p.id] || {};
      if (it.left === null || it.left === undefined || (!p.leftOnly && !+it.left)) return '';
      return `<div class="cu-r"><span>${esc(p.name)}</span><b>${esc(p.leftOnly ? fmtQty(p, { mode: it.leftMode, qty: it.left }) : String(it.left))}</b></div>`;
    }).join('') || '<p class="muted small">No anotaron sobrantes.</p>';
    const gs = gastosOf(d).map(([, x]) => `<div class="cu-r"><span>${esc(x.t || 'Gasto')}</span><b>${parseMoney(x.m) === null ? '—' : soles(parseMoney(x.m))}</b></div>`).join('') || '<p class="muted small">Sin gastos.</p>';
    return `${nav}
      <div class="cu-state">${d.sentAt ? `<span class="pill ok">${ico('check', 14)} Enviado a las ${hhmm(d.sentAt)}${d.sentByName ? ' por ' + esc(d.sentByName.split(' ')[0]) : ''}</span>` : '<span class="pill wait">Todavía no las envían</span>'}</div>
      <h2 class="sec">Dinero</h2><div class="cu-cells">${cells}</div>
      <h2 class="sec">Ventas</h2><div class="card cu-sum-card">${ventas}</div>
      <h2 class="sec">No pagan y desayuno</h2><div class="card cu-sum-card">${cons}</div>
      <h2 class="sec">Sobró</h2><div class="card cu-sum-card">${left}</div>
      <h2 class="sec">Gastos</h2><div class="card cu-sum-card">${gs}</div>`;
  }

  return { view, dineroView, summary, pickGrid, photo };
}

/* ---------- Análisis de varios días (para la señora Elisa) ---------- */
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DIAS_L = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
const dow = (date) => new Date(date + 'T12:00:00').getDay();
const corta = (date) => `${DIAS[dow(date)]} ${+date.slice(8)}`;
const larga = (date) => new Date(date + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
const solesC = (n) => 'S/ ' + Math.round(n).toLocaleString('es-PE');

// Números de un día: lo que entró (efectivo + yape), gastos, ventas por producto, sobrantes.
export function dayStats(d, sobroEmp) {
  const m = d.money || {};
  const ef = parseMoney(m.efectivo); const yp = parseMoney(m.yape);
  const v = d.v || {};
  const units = sumMap(v);
  const hasMoney = ef !== null || yp !== null;
  return {
    has: hasMoney || units > 0, hasMoney, ef: ef || 0, yp: yp || 0, dinero: (ef || 0) + (yp || 0),
    gastos: gastosTotal(d), units, v, sobroEmp: sobroEmp || 0,
    familia: Object.entries(d.c || {}).filter(([w]) => w !== 'desayuno').reduce((a, [, x]) => a + sumMap(x), 0),
  };
}

export function makeAnalisis(h) {
  const { esc, S } = h;

  function calendar(dataDays, sel, month, today) {
    const [y, mo] = month.split('-').map(Number);
    const first = new Date(Date.UTC(y, mo - 1, 1)); const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const lead = (first.getUTCDay() + 6) % 7; // semana empieza en lunes
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span></span>');
    for (let dd = 1; dd <= days; dd++) {
      const date = `${month}-${String(dd).padStart(2, '0')}`;
      cells.push(`<button class="cd ${sel.has(date) ? 'sel' : ''} ${date === today ? 'today' : ''} ${date > today ? 'fut' : ''} ${dataDays.has(date) ? 'has' : ''}" data-act="ana-day" data-date="${date}" ${date > today ? 'disabled' : ''}>${dd}</button>`);
    }
    const title = new Date(Date.UTC(y, mo - 1, 15)).toLocaleDateString('es-PE', { month: 'long', timeZone: 'UTC' }).replace(/^./, (c) => c.toUpperCase()) + ' ' + y;
    return `<div class="cal"><div class="calh"><button class="calnav" data-act="ana-nav" data-d="-1" aria-label="Mes anterior">‹</button><b>${esc(title)}</b>
      <button class="calnav" data-act="ana-nav" data-d="1" aria-label="Mes siguiente">›</button></div>
      <div class="calw">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span>${x}</span>`).join('')}</div>
      <div class="calg">${cells.join('')}</div>
      <div class="calk"><span><i class="dot"></i> día con cuentas</span><span><i class="dot sel"></i> elegido</span></div>
      <div class="ana-q">${[['7', 'Últimos 7 días'], ['week', 'Esta semana'], ['month', 'Este mes'], ['30', 'Últimos 30 días'], ['clear', 'Borrar']].map(([q, l]) =>
      `<button class="mode alt" data-act="ana-q" data-q="${q}">${l}</button>`).join('')}</div></div>`;
  }

  // Barras verticales simples (una sola serie). Tocar una barra muestra su valor arriba.
  function bars(id, items, fmt, avg) {
    if (!items.length) return '';
    const W = 340; const H = 170; const pl = 4; const pt = 18; const pb = 26;
    const max = Math.max(...items.map((x) => x.value), avg || 0, 1);
    const n = items.length; const slot = (W - pl * 2) / n; const bw = Math.max(4, Math.min(34, slot - 4));
    const yv = (v) => pt + (H - pt - pb) * (1 - v / max);
    const tip = S.anaTip && S.anaTip.startsWith(id + ':') ? +S.anaTip.split(':')[1] : (n <= 12 ? -1 : -2);
    const best = items.reduce((a, x, i) => (x.value > items[a].value ? i : a), 0);
    const every = Math.ceil(n / 10);
    const g = items.map((x, i) => {
      const cx = pl + slot * i + slot / 2; const y = yv(x.value); const hgt = Math.max(0, H - pb - y);
      const r = Math.min(4, bw / 2, hgt);
      const path = hgt > 0 ? `M${cx - bw / 2},${H - pb}V${y + r}Q${cx - bw / 2},${y} ${cx - bw / 2 + r},${y}H${cx + bw / 2 - r}Q${cx + bw / 2},${y} ${cx + bw / 2},${y + r}V${H - pb}Z` : '';
      const showVal = tip === i || (tip === -1 && x.value > 0) || (tip === -2 && i === best);
      return `<g data-act="ana-bar" data-k="${id}:${i}" class="${tip === i ? 'on' : ''}"><rect x="${cx - slot / 2}" y="0" width="${slot}" height="${H}" fill="transparent"/>
        ${path ? `<path d="${path}" class="bar ${x.value === items[best].value && x.value > 0 ? 'top' : ''}"/>` : ''}
        ${showVal ? `<text x="${cx}" y="${y - 5}" text-anchor="middle" class="val">${esc(fmt(x.value, true))}</text>` : ''}
        ${i % every === 0 || tip === i ? `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="lab">${esc(x.label)}</text>` : ''}</g>`;
    }).join('');
    const avgLine = avg ? `<line x1="${pl}" x2="${W - pl}" y1="${yv(avg)}" y2="${yv(avg)}" class="avg"/>` : '';
    const sel = tip >= 0 ? items[tip] : null;
    return `<div class="ana-tipline">${sel ? `<b>${esc(sel.full || sel.label)}:</b> ${esc(fmt(sel.value))}` : '<span class="muted">Toca una barra para ver el detalle</span>'}</div>
      <svg class="ana-svg" viewBox="0 0 ${W} ${H}" role="img"><line x1="${pl}" x2="${W - pl}" y1="${H - pb}" y2="${H - pb}" class="base"/>${avgLine}${g}</svg>
      ${avg ? `<div class="ana-leg"><i class="avgk"></i> Línea punteada: promedio (${esc(fmt(avg))})</div>` : ''}`;
  }

  // Barras horizontales para el ranking de productos (con su número al final).
  function hbars(items, unit) {
    const max = Math.max(...items.map((x) => x.value), 1);
    return `<div class="ana-h">${items.map((x, i) => `<div class="ana-hr"><span class="ana-hn">${esc(x.label)}</span>
      <div class="ana-ht"><i style="width:${(x.value / max) * 100}%" class="${i === 0 ? 'top' : ''}"></i></div><b>${x.value}${unit ? ' ' + unit : ''}</b></div>`).join('')}</div>`;
  }

  function view(owner, ctx) {
    const { today, docOf, sobroOf, dataDays } = ctx;
    if (!S.anaM) S.anaM = today.slice(0, 7);
    const sel = new Set(Object.keys(S.anaSel || {}).filter((k) => S.anaSel[k]));
    const days = [...sel].sort();
    const stats = days.map((date) => ({ date, ...dayStats(docOf(date), sobroOf(date)) }));
    const withData = stats.filter((x) => x.has);
    const money = stats.filter((x) => x.hasMoney);
    const cal = calendar(dataDays, sel, S.anaM, today);
    if (!days.length) return `${cal}<p class="muted pad">Elige en el calendario los días que quieres ver. Los días con un punto tienen cuentas anotadas.</p>`;
    if (!withData.length) return `${cal}<p class="muted pad">En los días elegidos no se anotaron cuentas.</p>`;

    const total = money.reduce((a, x) => a + x.dinero, 0);
    const prom = money.length ? total / money.length : 0;
    const best = money.reduce((a, x) => (!a || x.dinero > a.dinero ? x : a), null);
    const gastos = stats.reduce((a, x) => a + x.gastos, 0);
    const units = stats.reduce((a, x) => a + x.units, 0);
    const ef = money.reduce((a, x) => a + x.ef, 0); const yp = money.reduce((a, x) => a + x.yp, 0);
    const sob = stats.reduce((a, x) => a + x.sobroEmp, 0);
    const fam = stats.reduce((a, x) => a + x.familia, 0);
    // Ranking de productos
    const tot = {};
    stats.forEach((x) => Object.entries(x.v).forEach(([k, n]) => { tot[k] = (tot[k] || 0) + (+n || 0); }));
    const rank = CU_FLAT.map((it) => ({ label: it.name, value: tot[it.key] || 0, sec: it.sec })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
    const secTot = {};
    rank.forEach((x) => { secTot[x.sec] = (secTot[x.sec] || 0) + x.value; });
    // Por día de la semana (promedio de lo que entró)
    const byDow = {};
    money.forEach((x) => { const k = dow(x.date); (byDow[k] = byDow[k] || []).push(x.dinero); });
    const dowItems = [1, 2, 3, 4, 5, 6, 0].filter((k) => byDow[k]).map((k) => ({ label: DIAS[k], full: 'Promedio de los ' + DIAS_L[k], value: byDow[k].reduce((a, b) => a + b, 0) / byDow[k].length, k }));
    const bestDow = dowItems.reduce((a, x) => (!a || x.value > a.value ? x : a), null);
    const pctY = ef + yp ? Math.round((yp / (ef + yp)) * 100) : 0;

    const frases = [];
    if (best) frases.push(`El mejor día fue el <b>${esc(larga(best.date))}</b>, con <b>${solesC(best.dinero)}</b>.`);
    if (money.length > 1) frases.push(`En promedio entraron <b>${solesC(prom)}</b> por día.`);
    if (rank.length) frases.push(`Lo que más se vendió fue <b>${esc(rank[0].label)}</b> (${rank[0].value}).`);
    if (dowItems.length >= 3 && bestDow) frases.push(`Los <b>${DIAS_L[bestDow.k]}</b> son los días que más dinero entra.`);
    if (ef + yp) frases.push(`De cada S/ 100, <b>S/ ${pctY}</b> llegaron por Yape y <b>S/ ${100 - pctY}</b> en efectivo.`);

    const tile = (label, val, sub, cls = '') => `<div class="ana-tile ${cls}"><small>${label}</small><b>${val}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
    return `${cal}
      <div class="ana-range">${days.length === 1 ? esc(larga(days[0])) : `${esc(larga(days[0]))} al ${esc(larga(days[days.length - 1]))}`} · ${withData.length} ${withData.length === 1 ? 'día con cuentas' : 'días con cuentas'}</div>
      <div class="ana-tiles">
        ${tile('Dinero que entró', solesC(total), 'efectivo + yape', 'big')}
        ${tile('Promedio por día', money.length ? solesC(prom) : '—', `${money.length} ${money.length === 1 ? 'día' : 'días'}`)}
        ${tile('Gastos del puesto', solesC(gastos), total ? `${Math.round((gastos / total) * 100)} de cada 100 soles` : '')}
        ${tile('Productos vendidos', units.toLocaleString('es-PE'), money.length ? `unos ${Math.round(units / Math.max(1, withData.length))} por día` : '')}
        ${tile('Empanadas que sobraron', sob, sob ? `unas ${Math.round(sob / Math.max(1, withData.length))} por día` : 'ninguna')}
        ${tile('Mejor día', best ? solesC(best.dinero) : '—', best ? esc(larga(best.date)) : '')}
        ${tile('Comió la familia', fam, 'productos que no se cobraron')}
      </div>
      ${frases.length ? `<div class="card ana-frases"><b class="ana-ft">En pocas palabras</b><ul>${frases.map((f) => `<li>${f}</li>`).join('')}</ul></div>` : ''}
      ${money.length ? `<h2 class="sec">Dinero que entró cada día</h2><div class="card ana-chart">${bars('din', money.map((x) => ({ label: corta(x.date), full: larga(x.date), value: x.dinero })), (v, s) => (s ? solesC(v) : 'S/ ' + v.toFixed(2)), money.length > 1 ? prom : 0)}</div>` : ''}
      ${ef + yp ? `<h2 class="sec">Cómo pagaron</h2><div class="card ana-split"><div class="ana-sbar"><i class="ef" style="width:${100 - pctY}%"></i><i class="yp" style="width:${pctY}%"></i></div>
        <div class="ana-sleg"><span><i class="ef"></i> Efectivo <b>${solesC(ef)}</b> (${100 - pctY}%)</span><span><i class="yp"></i> Yape <b>${solesC(yp)}</b> (${pctY}%)</span></div></div>` : ''}
      ${rank.length ? `<h2 class="sec">Lo que más se vendió</h2><div class="card">${hbars(rank.slice(0, 10))}
        <div class="ana-secs">${Object.entries(secTot).map(([k, n]) => `<span>${esc(k)}: <b>${n}</b></span>`).join('')}</div></div>` : ''}
      ${withData.length > 1 ? `<h2 class="sec">Productos vendidos cada día</h2><div class="card ana-chart">${bars('uni', withData.map((x) => ({ label: corta(x.date), full: larga(x.date), value: x.units })), (v) => `${Math.round(v)} productos`, 0)}</div>` : ''}
      ${dowItems.length >= 2 ? `<h2 class="sec">¿Qué día de la semana entra más dinero?</h2><div class="card ana-chart">${bars('dow', dowItems, (v, s) => (s ? solesC(v) : 'S/ ' + v.toFixed(2) + ' en promedio'), 0)}</div>` : ''}
      <p class="hint pad-s">"Dinero que entró" es la suma de Efectivo y Yape que anotó el puesto. La redondilla, el pago de empanadas y el sencillo se ven en cada día.</p>`;
  }
  return { view };
}
