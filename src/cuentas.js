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
