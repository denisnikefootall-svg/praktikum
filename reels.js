/* iDT Практикум — «Рилс дня»: серия «Приложение, которое учит меня» по системе хуков @mama_mozg.
   Сюжет берётся из урока (RICH[id].reel). Статусы: 0 идея → 1 сценарий → 2 снято → 3 опубликовано. */

const REEL_STEPS = ['Идея', 'Сценарий готов', 'Снято', 'Опубликовано'];
const REEL_XP = [0, 5, 10, 20];
const SHOOT = [
  'Первый кадр — Искра или экран приложения, не лицо',
  'Текст-хук на экране ≤7 слов: его видят 85% без звука',
  'Экран, голос и подпись говорят об одном',
  'Показываю, а не рассказываю: запись экрана',
  'Цифры парой: сколько и за какой срок',
  'Лаймовая деталь в кадре, тёмный фон, свет сбоку',
  '30–40 секунд. Не влезает — режу половину',
  'В конце одно действие: кодовое слово'
];

const reelsAll = () => (S.reels = S.reels || {});
function reelFor(id){
  const l = ALL.find(a => a.id === id), r = l && l.rich && l.rich.reel;
  if (r) return r;
  return { fmt:'Личное открытие', title: l ? l.t : 'Рилс дня',
    hook:{ screen: l ? l.t.toUpperCase() : 'ДЕНЬ ПРАКТИКУМА', voice:'Показываю, чему научился сегодня в своём приложении.', caption:'День в практикуме, который я собрал сам' },
    first:'Искра на экране телефона', beats:[['0–3 с','Хук'],['3–15 с','Что изучил и что сделал'],['15–28 с','Демонстрация результата'],['28–32 с','CTA']],
    cta:'Напиши ИСКРА — пришлю, как собрать такое же приложение.', engage:'Вопрос аудитории в подписи' };
}
// Сюжет дня: урок дня (или последний открытый), можно переключить
function todayReel(){
  const t = today(), R = reelsAll();
  if (!R[t]) { const c = current(); R[t] = { id: c.lesson ? c.lesson.id : ALL[Math.max(0, ALL.findIndex(a => !status(a.id)) - 1)]?.id || 'W1D1', st: 0 }; }
  return R[t];
}
const reelDone = d => (S.reels && S.reels[d] && S.reels[d].st >= 2);
const reelEpisode = () => Object.values(reelsAll()).filter(r => r.st >= 3).length + 1;

function openReel(){
  const R = todayReel(), r = reelFor(R.id), ep = reelEpisode();
  const opened = ALL.filter((a, i) => unlocked(i)).map(a => a.id);
  openSheet(`<div class="sbar"><button class="x" data-act="close" aria-label="Закрыть">✕</button><div class="steps">${REEL_STEPS.map((_, k) => `<i class="${k <= R.st ? 'on' : ''}"></i>`).join('')}</div></div>
    <span class="kick">Рилс дня · серия «Приложение, которое учит меня» · эп. ${ep}</span>
    <div class="rhead"><span class="fmt">${esc(r.fmt)}</span><select class="field rsel" id="reelPick" aria-label="Сюжет урока">${opened.map(id => `<option value="${id}" ${id === R.id ? 'selected' : ''}>${id}</option>`).join('')}</select></div>
    <h1 class="anton" style="font-size:40px">${esc(r.title)}</h1>

    <h2 class="kick">Тройной хук · первые 3 секунды</h2>
    <div class="hook">
      <div class="hk scr"><span>Текст на экране</span><b>${esc(r.hook.screen)}</b><button data-act="rcopy" data-v="${esc(r.hook.screen)}">Копировать</button></div>
      <div class="hk"><span>Голос</span><p>«${esc(r.hook.voice)}»</p><button data-act="rcopy" data-v="${esc(r.hook.voice)}">Копировать</button></div>
      <div class="hk"><span>Подпись, первая строка</span><p>${esc(r.hook.caption)}</p><button data-act="rcopy" data-v="${esc(r.hook.caption)}">Копировать</button></div>
    </div>

    <h2 class="kick">Первый кадр</h2><div class="b-note"><p>${esc(r.first)}</p></div>
    <h2 class="kick">Раскадровка</h2>
    <div class="beats">${r.beats.map(([tm, x]) => `<div><em>${esc(tm)}</em><p>${esc(x)}</p></div>`).join('')}</div>
    <h2 class="kick">Призыв и вовлечение</h2>
    <div class="b-note"><span class="kick">CTA · кодовое слово</span><p>${esc(r.cta)}</p></div>
    <div class="b-note" style="margin-top:8px"><span class="kick">Комментарии и сторис</span><p>${esc(r.engage)}</p></div>

    <h2 class="kick">Чек-лист перед публикацией</h2>
    <div class="crit">${SHOOT.map((c, k) => `<button class="${(R.ck || [])[k] ? 'on' : ''}" data-act="rck" data-k="${k}"><span class="box"></span><span>${esc(c)}</span></button>`).join('')}</div>

    <div class="stack">
      <button class="btn ghost" data-act="rclaude">Доработать сценарий с Claude</button>
      <p class="small muted">Скопирует бриф: Claude даст 10 вариантов текст-хука и финальный сценарий под твои метрики.</p>
    </div>

    <h2 class="kick">Статус</h2>
    <div class="rsteps">${REEL_STEPS.slice(1).map((s, k) => `<button class="${R.st >= k + 1 ? 'on' : ''}" data-act="rst" data-v="${k + 1}">${s}</button>`).join('')}</div>
    ${R.st >= 3 ? `<h2 class="kick">Метрики через 48 часов</h2>
      ${metricsHTML(today(), R)}` : ''}
    <div style="height:24px"></div>`);
}

const RM = [['views','Просмотры'],['ret','Досмотры, %'],['saves','Сохранения'],['comm','Комментарии'],['words','Кодовых слов']];
function metricsHTML(d, R){
  return `<div class="metrics">${RM.map(([k, l]) => `<label><span>${l}</span><input class="field" inputmode="numeric" data-rm="${k}" data-rd="${d}" value="${R.m && R.m[k] != null ? R.m[k] : ''}"></label>`).join('')}</div>
    <input class="field" data-rm="link" data-rd="${d}" placeholder="Ссылка на рилс" value="${esc(R.m && R.m.link || '')}" style="margin-top:8px">`;
}

function reelBrief(){
  const R = todayReel(), r = reelFor(R.id), l = ALL.find(a => a.id === R.id);
  const past = Object.entries(reelsAll()).filter(([, x]) => x.m && x.m.views).slice(-5)
    .map(([d, x]) => `${d} ${x.id}: ${x.m.views} просм., досмотры ${x.m.ret || '?'}%, сохр. ${x.m.saves || 0}, комм. ${x.m.comm || 0}, кодовых слов ${x.m.words || 0}`);
  return `РИЛС ДНЯ · серия «Приложение, которое учит меня» · эп. ${reelEpisode()}
Урок: ${l ? l.id + ' ' + l.t : R.id}
Формат: ${r.fmt}
Черновик хука — экран: ${r.hook.screen} / голос: ${r.hook.voice} / подпись: ${r.hook.caption}
Первый кадр: ${r.first}
Раскадровка:
${r.beats.map(b => b[0] + ' — ' + b[1]).join('\n')}
CTA: ${r.cta}
${past.length ? '\nМои прошлые рилсы:\n' + past.join('\n') + '\n' : ''}
Ты мой продюсер Reels. Работай по системе @mama_mozg: иллюзия новизны, контрастная рамка, тройной хук (экран ≤7 слов, голос ≤15, подпись ≤12), формула 4С, первый кадр не говорящая голова, без эдуслопа. Дай 10 вариантов текст-хука, выбери лучший и напиши финальный сценарий на 30–40 секунд с раскадровкой, подпись с вопросом для комментариев и сторис-прогрев на 3 кадра.`;
}

document.addEventListener('click', async e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act;
  if (!['reel','rcopy','rck','rclaude','rst'].includes(a)) return;
  if (a === 'reel') return openReel();
  const R = todayReel();
  if (a === 'rcopy') { const ok = await copy(t.dataset.v); toast(ok ? 'Скопировано' : 'Не удалось скопировать'); }
  if (a === 'rck') { R.ck = R.ck || []; R.ck[+t.dataset.k] = !R.ck[+t.dataset.k]; t.classList.toggle('on'); save(); }
  if (a === 'rclaude') { const ok = await copy(reelBrief()); toast(ok ? 'Бриф скопирован. Вставь его в чат с Claude' : 'Не удалось скопировать'); }
  if (a === 'rst') {
    const v = +t.dataset.v, nv = R.st === v ? v - 1 : v;
    for (let k = R.st + 1; k <= nv; k++) S.xp += REEL_XP[k];
    for (let k = nv + 1; k <= R.st; k++) S.xp -= REEL_XP[k];
    R.st = nv; if (nv >= 2) checkBonus(); save(); const y = $sheet.scrollTop; openReel(); $sheet.scrollTop = y;
    if (nv === 3 && v === 3) toast('Опубликовано · +20 XP. Через 48 часов внеси метрики');
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'reelPick') { const R = todayReel(); R.id = e.target.value; R.st = Math.min(R.st, 1); save(); openReel(); }
});
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.rm; if (!k) return;
  const R = reelsAll()[e.target.dataset.rd]; if (!R) return; R.m = R.m || {}; R.m[k] = k === 'link' ? e.target.value.trim() : (e.target.value === '' ? null : +e.target.value.replace(/\D/g, '')); save();
});
