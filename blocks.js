/* iDT Практикум — движок развёрнутой теории: блоки, схемы, «скрины», графики, калькуляторы и интерактивы.
   Формат блоков описан в CONTENT_SPEC.md. Использует esc/haptic/toast из основного скрипта. */

let BLK = [];          // блоки открытого урока
const BST = {};        // состояние интерактивов: { [index]: {...} }

const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\n/g, '<br>');

function renderBlocks(blocks){
  BLK = blocks; for (const k in BST) delete BST[k];
  return '<div class="blk">' + blocks.map((b, i) => blockHTML(b, i)).join('') + '</div>';
}

function blockHTML(b, i){
  switch (b.t) {
    case 'p': return `<p class="b-p">${md(b.x)}</p>`;
    case 'h': return `<h3 class="b-h">${esc(b.x)}</h3>`;
    case 'note': return `<div class="b-note"><span class="kick">${esc(b.k || 'Важно')}</span><p>${md(b.x)}</p></div>`;
    case 'list': { const tag = b.ordered ? 'ol' : 'ul'; return `<${tag} class="b-list ${b.ordered ? 'ord' : ''}">${b.items.map(x => `<li><span>${md(x)}</span></li>`).join('')}</${tag}>`; }
    case 'term': return `<div class="b-term">${b.items.map(([t, d]) => `<details><summary>${esc(t)}<i>+</i></summary><p>${md(d)}</p></details>`).join('')}</div>`;
    case 'flow': return `<div class="b-flow" data-b="${i}"><div class="steps-row">${b.steps.map((s, k) => `<button class="fs ${k === 0 ? 'on' : ''}" data-act="flow" data-b="${i}" data-k="${k}"><em>${String(k+1).padStart(2,'0')}</em>${esc(s.n)}</button>`).join('<span class="arr">→</span>')}</div><div class="fd" id="fd${i}"><b>${esc(b.steps[0].n)}</b>${md(b.steps[0].d)}</div><p class="hint">Нажимай на шаги</p></div>`;
    case 'layers': return `<div class="b-layers">${b.items.map(([n, d], k) => `${k ? '<div class="ly-arr">↓</div>' : ''}<div class="ly"><b>${esc(n)}</b><span>${md(d)}</span></div>`).join('')}</div>`;
    case 'compare': return `<div class="b-cmp"><table><thead><tr>${b.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map((c, k) => k ? `<td>${md(c)}</td>` : `<th>${md(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    case 'chart': {
      const max = Math.max(...b.data.map(d => d[1])) || 1;
      return `<figure class="b-chart"><figcaption>${esc(b.title)}</figcaption>${b.data.map(([l, v], k) => `<div class="cr"><span class="cl">${esc(l)}</span><span class="cb"><i style="--w:${(v / max * 100).toFixed(1)}%;--d:${k * 90}ms" class="${v === max ? 'mx' : ''}"></i></span><span class="cv">${fmtNum(v)}${esc(b.unit || '')}</span></div>`).join('')}${b.note ? `<p class="cn">${esc(b.note)}</p>` : ''}</figure>`;
    }
    case 'code': return `<div class="b-code"><div class="bar3"><i></i><i></i><i></i><span>${esc(b.title || (b.lang === 'bash' ? 'Терминал' : 'Файл'))}</span><button data-act="copycode" data-b="${i}">Копировать</button></div><pre>${esc(b.x)}</pre></div>`;
    case 'chat': {
      const who = { me:'Ты', ai:'Claude Code', bot:'Бот', client:'Клиент' };
      return `<div class="b-chat">${b.msgs.map(m => `<div class="msg ${m.who === 'me' ? 'me' : ''} ${m.who}"><span>${who[m.who] || esc(m.who)}</span><p>${md(m.x)}</p></div>`).join('')}<p class="hint">Схема экрана</p></div>`;
    }
    case 'check': {
      const map = BST[i] = { map: shuffle(b.a.map((_, k) => k)) };
      return `<div class="b-check" data-b="${i}"><span class="kick">Проверь себя</span><p class="qq">${esc(b.q)}</p><div class="opts">${map.map.map(k => `<button class="opt" data-act="bcheck" data-b="${i}" data-k="${k}">${esc(b.a[k])}</button>`).join('')}</div><div class="bfb" id="bfb${i}"></div></div>`;
    }
    case 'reveal': return `<div class="b-rev"><span class="kick">Подумай, потом открой</span><p class="qq">${esc(b.q)}</p><button class="btn ghost" data-act="reveal" data-b="${i}">Показать ответ</button><div class="ra" id="ra${i}" hidden><p>${md(b.x)}</p></div></div>`;
    case 'sort': {
      BST[i] = { left: shuffle(b.items.map((_, k) => k)), placed: {}, sel: null, err: 0 };
      return `<div class="b-sort" id="bs${i}">${sortInner(b, i)}</div>`;
    }
    case 'calc': return `<div class="b-calc" id="bc${i}" data-calc="${esc(b.id)}">${calcHTML(b.id, i)}</div>`;
    default: return '';
  }
}
const fmtNum = v => (Math.abs(v) >= 10000 ? Math.round(v).toLocaleString('ru-RU') : String(v));

function sortInner(b, i){
  const st = BST[i], done = Object.keys(st.placed).length === b.items.length;
  return `<span class="kick">Разложи по корзинам</span><p class="qq">${esc(b.q)}</p>
    <div class="pool">${st.left.filter(k => !(k in st.placed)).map(k => `<button class="chip ${st.sel === k ? 'sel' : ''}" data-act="sortitem" data-b="${i}" data-k="${k}">${esc(b.items[k][0])}</button>`).join('') || (done ? `<p class="okmsg">Всё верно разложено${st.err ? ' · ошибок: ' + st.err : ' с первого раза'}</p>` : '')}</div>
    <div class="buckets" style="grid-template-columns:repeat(${Math.min(b.buckets.length, 2)},1fr)">${b.buckets.map((bk, j) => `<button class="bucket" data-act="sortbucket" data-b="${i}" data-j="${j}"><b>${esc(bk)}</b>${Object.entries(st.placed).filter(([, v]) => v === j).map(([k]) => `<span>${esc(b.items[k][0])}</span>`).join('')}</button>`).join('')}</div>
    ${!done ? `<p class="hint">${st.sel == null ? 'Выбери карточку, потом корзину' : 'Теперь нажми на корзину'}</p>` : ''}`;
}

/* ── Калькуляторы ── */
const CALCS = {
  funnel: {
    title: 'Воронка: сколько касаний в день нужно',
    inputs: [
      ['goal', 'Цель, ₽ в месяц', 100000, 1000000, 10000, 500000],
      ['check', 'Средний чек сделки, ₽', 30000, 500000, 10000, 150000],
      ['c1', 'Ответили на касание, %', 1, 40, 1, 8],
      ['c2', 'Из ответивших — созвон, %', 5, 80, 1, 35],
      ['c3', 'Из созвонов — сделка, %', 5, 60, 1, 25]
    ],
    out: v => {
      const deals = v.goal / v.check, calls = deals / (v.c3 / 100), replies = calls / (v.c2 / 100), touches = replies / (v.c1 / 100);
      return [['Сделок в месяц', deals.toFixed(1)], ['Созвонов в месяц', Math.ceil(calls)], ['Ответов в месяц', Math.ceil(replies)], ['Касаний в месяц', Math.ceil(touches)], ['Касаний в рабочий день', Math.ceil(touches / 22), true]];
    },
    note: 'Конверсии по умолчанию — пример. Подставь свои цифры через 2 недели учёта.'
  },
  apicost: {
    title: 'Сколько стоит Claude API в месяц',
    inputs: [
      ['req', 'Запросов в день', 10, 3000, 10, 100],
      ['tin', 'Токенов на входе (промпт + данные)', 500, 30000, 500, 3000],
      ['tout', 'Токенов на выходе (ответ)', 100, 5000, 100, 600],
      ['pin', 'Цена входа, $ за 1 млн токенов', 0.5, 20, 0.5, 3],
      ['pout', 'Цена выхода, $ за 1 млн токенов', 1, 80, 1, 15]
    ],
    out: v => {
      const day = v.req * (v.tin * v.pin + v.tout * v.pout) / 1e6;
      return [['В день', '$' + day.toFixed(2)], ['В месяц (30 дней)', '$' + (day * 30).toFixed(2), true], ['Один запрос', '$' + (day / v.req).toFixed(4)]];
    },
    note: 'Цены — пример. Актуальные цены по моделям смотри на странице Pricing у Anthropic: они меняются.'
  },
  roi: {
    title: 'Эффект для клиента и цена внедрения',
    inputs: [
      ['hours', 'Часов рутины экономим в неделю', 1, 60, 1, 15],
      ['rate', 'Стоимость часа сотрудника, ₸', 1000, 20000, 500, 4000],
      ['loss', 'Потери от ошибок и потерянных заявок, ₸ в месяц', 0, 3000000, 50000, 300000],
      ['share', 'Твоя доля от годового эффекта, %', 5, 50, 1, 20]
    ],
    out: v => {
      const month = v.hours * 4.3 * v.rate + v.loss, year = month * 12;
      return [['Эффект в месяц', fmtT(month)], ['Эффект за год', fmtT(year)], ['Цена внедрения', fmtT(year * v.share / 100), true], ['Окупаемость для клиента', (year * v.share / 100 / (month || 1)).toFixed(1) + ' мес.']];
    },
    note: 'Цена считается от эффекта для клиента, а не от твоих часов. Цифры по умолчанию — пример.'
  }
};
const fmtT = n => Math.round(n).toLocaleString('ru-RU') + ' ₸';
function calcHTML(id, i){
  const c = CALCS[id]; if (!c) return '';
  const v = Object.fromEntries(c.inputs.map(x => [x[0], x[5]]));
  BST[i] = { v };
  return `<span class="kick">Калькулятор · двигай ползунки</span><p class="qq">${esc(c.title)}</p>
    ${c.inputs.map(([k, l, mn, mx, st, df]) => `<label class="rng"><span>${esc(l)}<output id="o${i}${k}">${fmtNum(df)}</output></span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${df}" data-calc="${id}" data-b="${i}" data-k="${k}"></label>`).join('')}
    <div class="cout" id="co${i}">${calcOut(id, v)}</div><p class="cn">${esc(c.note)}</p>`;
}
const calcOut = (id, v) => CALCS[id].out(v).map(([l, x, big]) => `<div class="${big ? 'big' : ''}"><span>${esc(l)}</span><b>${esc(x)}</b></div>`).join('');

/* ── События блоков ── */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, i = +t.dataset.b, b = BLK[i];
  if (!b && a !== 'copycode') { if (['flow','bcheck','reveal','sortitem','sortbucket'].includes(a)) return; }
  switch (a) {
    case 'flow': {
      const k = +t.dataset.k;
      t.parentElement.querySelectorAll('.fs').forEach(x => x.classList.toggle('on', +x.dataset.k === k));
      const fd = document.getElementById('fd' + i); fd.innerHTML = `<b>${esc(b.steps[k].n)}</b>${md(b.steps[k].d)}`;
      fd.style.animation = 'none'; fd.offsetHeight; fd.style.animation = '';
      break;
    }
    case 'bcheck': {
      if (BST[i].done) return; BST[i].done = true;
      const k = +t.dataset.k, ok = k === b.c;
      t.parentElement.querySelectorAll('.opt').forEach(o => { const kk = +o.dataset.k; if (kk === b.c) o.classList.add('ok'); else if (kk === k) o.classList.add('bad'); o.disabled = true; });
      document.getElementById('bfb' + i).innerHTML = `<div class="why ${ok ? 'ok' : ''}"><b>${ok ? 'Верно' : 'Не совсем'}</b>${esc(b.why || '')}</div>`;
      haptic(ok ? 'success' : 'error'); break;
    }
    case 'reveal': { t.hidden = true; document.getElementById('ra' + i).hidden = false; break; }
    case 'sortitem': { const st = BST[i]; st.sel = +t.dataset.k; document.getElementById('bs' + i).innerHTML = sortInner(b, i); break; }
    case 'sortbucket': {
      const st = BST[i]; if (st.sel == null) return toast('Сначала выбери карточку');
      const j = +t.dataset.j;
      if (b.items[st.sel][1] === j) { st.placed[st.sel] = j; st.sel = null; haptic('success'); }
      else { st.err++; haptic('error'); toast('Не сюда. Подумай ещё'); }
      document.getElementById('bs' + i).innerHTML = sortInner(b, i); break;
    }
    case 'copycode': { copy(BLK[i].x).then(ok => toast(ok ? 'Скопировано' : 'Не удалось скопировать')); break; }
  }
});
document.addEventListener('input', e => {
  const r = e.target; if (!r.dataset || !r.dataset.calc) return;
  const i = +r.dataset.b, st = BST[i]; st.v[r.dataset.k] = +r.value;
  document.getElementById('o' + i + r.dataset.k).textContent = fmtNum(+r.value);
  document.getElementById('co' + i).innerHTML = calcOut(r.dataset.calc, st.v);
});
