/* iDT Практикум — расписание на сегодня из Google Календаря.
   Работает через личный скрипт Google Apps Script. Адрес и секрет хранятся только на этом устройстве
   и не попадают ни в репозиторий, ни в «Копию данных». */
(function(){
  const K_URL = 'idt-praktikum-cal', K_EV = 'idt-praktikum-cal-ev', K_TOKEN = 'idt-praktikum-cal-token';
  const RE = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec(\?[^\s]*)?$/;
  const get = k => { try { return localStorage.getItem(k) || ''; } catch(e) { return ''; } };
  const put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch(e) {} };

  let url = get(K_URL), ev = null, state = '';   // state: '' | 'load' | 'fail'
  // адрес, который уже был подключён в «Моём дне» (тот же домен), подхватываем сам
  if (!url && RE.test(get('idt-me-cal'))) { url = get('idt-me-cal'); put(K_URL, url); }
  try { ev = JSON.parse(get(K_EV) || 'null'); } catch(e) {}

  function token(){
    let t = get(K_TOKEN);
    if (!t) { t = [...crypto.getRandomValues(new Uint8Array(20))].map(b => b.toString(16).padStart(2, '0')).join(''); put(K_TOKEN, t); }
    return t;
  }
  const script = () => `/* iDT Практикум: отдаёт приложению события календаря на сегодня. Адрес с секретом — как пароль. */
const TOKEN = '${token()}';

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.t !== TOKEN) return out({ ok: false });
  const from = new Date(Number(p.from)), to = new Date(Number(p.to));
  if (!(to > from) || to - from > 2 * 86400000) return out({ ok: false });
  const events = CalendarApp.getDefaultCalendar().getEvents(from, to).map(function (ev) {
    return { title: ev.getTitle(), start: ev.getStartTime().getTime(), end: ev.getEndTime().getTime(), allDay: ev.isAllDayEvent() };
  });
  return out({ ok: true, events: events });
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
`;
  const bounds = () => { const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(a); b.setDate(b.getDate() + 1); return [a.getTime(), b.getTime()]; };
  const hm = ms => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  async function pull(manual){
    if (!url || state === 'load') return;
    const [from, to] = bounds(), d = today(), asked = url;
    state = 'load'; draw();
    try {
      const u = new URL(url); u.searchParams.set('from', from); u.searchParams.set('to', to); u.searchParams.set('_', Date.now());
      const j = await (await fetch(u, { cache: 'no-store' })).json();
      if (!j || !j.ok || !Array.isArray(j.events)) throw 0;
      if (asked !== url) { state = ''; return; }
      ev = { d, ts: Date.now(), list: j.events.filter(x => x && x.start < to && (x.end > from || x.start >= from)) };
      put(K_EV, JSON.stringify(ev)); state = '';
      if (manual) toast('Расписание обновлено');
    } catch(e) {
      if (asked !== url) { state = ''; return; }
      state = 'fail'; if (manual) toast('Не удалось получить расписание');
    }
    draw();
  }

  window.schedHTML = function(){
    if (!url) return `<button class="card calcta" data-cal="setup"><span><b>Подключить Google Календарь</b><span>Встречи на сегодня появятся здесь сами</span></span><span class="go">→</span></button>`;
    const fresh = ev && ev.d === today(), now = Date.now();
    const status = state === 'load' ? 'Обновляю…' : state === 'fail' ? (fresh ? 'Нет связи · данные на ' + hm(ev.ts) : 'Нет связи с календарём') : fresh ? 'Обновлено в ' + hm(ev.ts) : '';
    const rows = !fresh ? '' : !ev.list.length ? '<div class="empty">На сегодня встреч нет</div>'
      : ev.list.slice().sort((a, b) => (b.allDay ? 1 : 0) - (a.allDay ? 1 : 0) || a.start - b.start).map(x => {
        const cls = x.allDay ? '' : x.end <= now ? 'past' : x.start <= now ? 'now' : '';
        return `<div class="cev ${cls}"><time>${x.allDay ? 'день' : hm(x.start)}</time><b>${esc(x.title || 'Без названия')}</b>${cls === 'now' ? '<i>сейчас</i>' : ''}</div>`;
      }).join('');
    return `<div class="card calcard">${rows}<div class="calfoot"><span>${status}</span><button data-cal="pull">Обновить</button><button data-cal="setup">Настроить</button></div></div>`;
  };
  function draw(){ const el = document.getElementById('sched'); if (el) el.innerHTML = schedHTML(); }

  function setup(){
    openSheet(`<div class="sbar"><button class="x" data-act="close" aria-label="Закрыть">✕</button></div>
      <span class="kick">${url ? 'Подключён' : 'Один раз · около 10 минут'}</span><h1 class="anton">Google<br><span class="lime">Календарь</span></h1>
      <ol class="theory">
        <li><span>Скопируй код. Секрет в нём уже стоит, менять ничего не нужно.<button class="btn ghost" data-cal="code" style="margin-top:10px">Скопировать код</button></span></li>
        <li><span>Открой <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com</a> под своим аккаунтом Google. Удали всё, что есть в проекте, вставь код и сохрани.</span></li>
        <li><span>Нажми «Начать развёртывание» → «Новое развёртывание» → тип «Веб-приложение». Выполнять от имени: <b>меня</b>. Доступ: <b>все</b>.</span></li>
        <li><span>Разреши доступ к календарю и скопируй адрес веб-приложения. Он заканчивается на /exec.</span></li>
        <li><span>Вставь адрес сюда.</span></li>
      </ol>
      <div class="stack"><input class="field" id="calUrl" type="url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" autocapitalize="off" spellcheck="false">
        <button class="btn lime" data-cal="save">${url ? 'Заменить адрес' : 'Подключить'}</button>
        ${url ? '<button class="btn ghost" data-cal="off">Отключить календарь</button>' : ''}</div>
      <p class="small muted" style="margin-top:16px">Код с секретом и адрес храни как пароль: по ним видны названия твоих встреч. Приложение держит их только на этом устройстве.</p>`);
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-cal]'); if (!b) return;
    switch (b.dataset.cal) {
      case 'setup': setup(); break;
      case 'pull': pull(true); break;
      case 'code': toast(await copy(script()) ? 'Код скопирован' : 'Не удалось скопировать'); break;
      case 'save': {
        const v = document.getElementById('calUrl').value.trim();
        if (!RE.test(v)) return toast('Нужен адрес script.google.com, который заканчивается на /exec');
        const u = new URL(v); if (!u.searchParams.get('t')) u.searchParams.set('t', token());
        url = u.href; ev = null; state = ''; put(K_URL, url); put(K_EV, ''); closeSheet(); pull(true); break;
      }
      case 'off': url = ''; ev = null; state = ''; [K_URL, K_EV, K_TOKEN, 'idt-me-cal', 'idt-me-ev'].forEach(k => put(k, '')); closeSheet(); toast('Календарь отключён'); break;
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(false); });
  window.addEventListener('load', () => pull(false));
})();
