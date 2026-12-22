/* Место чтения хранится только в этом браузере. */
(() => {
  'use strict';
  const key = 'shapovalov.book.reading.v1';
  const chapter = location.pathname.match(/\/book\/(0[1-9]|[1-3][0-9]|40)\/(?:index\.html)?$/)?.[1];
  const home = !!document.getElementById('book-opening');
  if (!home && !chapter) return;
  const page = chapter || '';
  const main = document.querySelector('main');
  if (!main) return;

  // В свёрнутых примечаниях позиция меняется при раскрытии. Берём текст и заголовки.
  const blocks = Array.from(main.querySelectorAll('article :is(h2,h3,h4,p)'))
    .filter(el => !el.closest('details,nav,footer'));
  if (!blocks.length) return;
  const header = chapter && document.querySelector('body > header');
  const topLine = () => 16 + (header ? header.offsetHeight : 0);

  function read() {
    try {
      const p = JSON.parse(localStorage.getItem(key));
      if (p && typeof p.page === 'string' && /^(?:0[1-9]|[1-3][0-9]|40)?$/.test(p.page) &&
          Number.isInteger(p.block) && p.block >= 0 && p.block < 10000 &&
          Number.isInteger(p.offset) && p.offset >= 0 && p.offset < 1000 &&
          typeof p.title === 'string' && p.title.length <= 180) {
        // До новой редакции раздела 1.2 закладка хранила только номер абзаца.
        if (home && !p.page && !p.revision) {
          if (p.block >= 437) p.block += -211;
          else if (p.block >= 148) {
            const topic = [148,151,212,212,212,212,212,212,181,181,181,181,181,181,181,181,181,181,151,151,151,151,151,151,151,151,151,151,151,151,151,151,151,151,173,173,173,173,173,173,173,173,173,173,173,173,173,173,173,173,173,173,173,173,173,173,158,158,158,158,158,158,158,158,158,181,181,181,181,181,181,158,158,158,158,158,158,158,181,181,181,181,181,181,165,165,165,165,165,165,158,158,158,158,158,158,158,173,173,173,173,173,173,173,158,202,202,202,202,202,202,202,158,158,158,158,158,158,158,158,158,151,151,151,151,151,151,158,158,158,158,158,158,158,158,158,158,158,158,158,158,158,202,202,202,202,202,202,202,202,212,212,212,212,212,212,212,212,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,192,181,181,181,181,181,165,165,165,165,181,181,181,181,181,173,173,173,173,192,192,192,192,181,181,181,181,181,181,181,181,181,202,173,173,173,173,173,173,173,173,173,165,165,165,165,202,202,202,202,202,202,202,202,202,202,202,202,202,202,212,212,212,212,212,212,212,212,212,212,212,151,151,151,151,151,151,151,151,151,151,165,165,165,165,165,165,165,165,165,165,165,165,165,165];
            p.block = topic[p.block - 148];
            p.offset = 0;
            p.title = blocks[p.block]?.textContent.trim() || 'Введение';
          }
        }
        return p;
      }
    } catch { /* Хранилище недоступно или запись повреждена. */ }
    return null;
  }

  function refresh() {
    if (!home) return;
    const p = read();
    const available = !!p && (p.page !== '' || !!blocks[p.block]);
    for (const link of document.querySelectorAll('[data-continue-reading]')) {
      link.hidden = !available;
      if (available) {
        link.href = '/book/' + (p.page ? p.page + '/' : '') + '#resume-' + p.block + '-' + p.offset;
        link.title = p.title;
      } else {
        link.removeAttribute('href');
        link.removeAttribute('title');
      }
    }
    for (const label of document.querySelectorAll('[data-continue-title]')) {
      label.hidden = !available;
      label.textContent = available ? p.title : '';
    }
  }

  // Доля высоты абзаца сохраняет ориентир при смене ширины и кегля.
  function position() {
    const y = topLine();
    if (window.scrollY < 8 || main.getBoundingClientRect().top > y + 30) return null;
    let low = 0, high = blocks.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (blocks[mid].getBoundingClientRect().bottom <= y) low = mid + 1;
      else high = mid;
    }
    const block = Math.min(low, blocks.length - 1);
    const el = blocks[block];
    const rect = el.getBoundingClientRect();
    const offset = Math.max(0, Math.min(999, Math.round(1000 * (y - rect.top) / (rect.height || 1))));
    const title = chapter
      ? 'Глава ' + Number(chapter) + '. ' + document.querySelector('h1').textContent.trim()
      : el.closest('article').querySelector('h2').textContent.trim();
    return { revision: 2, page, block, offset, title: title.slice(0, 180) };
  }

  let pending = false, restoring = false, timer;
  function save() {
    clearTimeout(timer);
    if (!pending || restoring) return;
    pending = false;
    const p = position();
    if (!p) return;
    try {
      localStorage.setItem(key, JSON.stringify(p));
      refresh();
    } catch { /* Чтение работает и при запрете локальной записи. */ }
  }

  function resume() {
    const match = location.hash.match(/^#resume-(\d{1,4})-(\d{1,3})$/);
    if (!match) return;
    const target = blocks[Number(match[1])];
    if (!target) return;
    restoring = true;
    pending = false;
    Promise.resolve(document.fonts?.ready).then(() => setTimeout(() => {
      restoring = false;
      if (location.hash !== match[0]) return;
      const rect = target.getBoundingClientRect();
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll: true});
      window.scrollBy({top: rect.top + rect.height * Number(match[2]) / 1000 - topLine(), behavior: 'instant'});
      // Убираем одноразовый переход, чтобы обновление страницы не возвращало к старому месту.
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
    }));
  }

  window.addEventListener('scroll', () => {
    if (restoring || document.hidden) return;
    pending = true;
    clearTimeout(timer);
    timer = setTimeout(save, 450);
  }, {passive:true});
  // Сохраняем перед переходом к оглавлению даже при быстром нажатии.
  document.addEventListener('click', event => {
    if (event.target.closest('a[href]')) save();
  }, true);
  window.addEventListener('hashchange', resume);
  window.addEventListener('pagehide', save);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', refresh);
  document.addEventListener('visibilitychange', () => document.hidden ? save() : refresh());
  refresh();
  resume();
})();
