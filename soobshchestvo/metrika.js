(() => {
  const loader = document.currentScript;
  const counterId = Number(loader.dataset.counterId);
  if (!Number.isSafeInteger(counterId) || counterId <= 0 ||
      location.hostname !== 'shapovalov-aleksey.ru') return;

  const box = document.getElementById('consent');
  const key = 'smysl-analytics-v1';
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  let active = false;
  if (box) {
    box.hidden = ['yes', 'no'].includes(choice);
    document.getElementById('settings').onclick = () => {
      box.hidden = false;
      document.getElementById('allow').focus();
    };
    function choose(value) {
      try { localStorage.setItem(key, value); } catch {}
      box.hidden = true;
      if (value === 'yes' && !active) start();
      if (value === 'no' && active) location.reload();
    }
    document.getElementById('allow').onclick = () => choose('yes');
    document.getElementById('deny').onclick = () => choose('no');
    if (choice !== 'yes') return;
  } else if (choice === 'no') return;
  start();

  function start() {
  active = true;
  window.ym ||= function () {
    (window.ym.a ||= []).push(arguments);
  };
  window.ym.l ||= Date.now();

  const integration = document.createElement('script');
  integration.async = true;
  integration.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + counterId;
  document.head.append(integration);

  window.ym(counterId, 'init', {
    ssr: true,
    referrer: document.referrer,
    url: location.href,
    clickmap: false,
    trackLinks: false,
    webvisor: false,
    disableYtm: true,
  });

  const tracked = new Set();
  function track(action) {
    if (tracked.has(action)) return;
    tracked.add(action);
    window.ym(counterId, 'reachGoal', action);
    if (document.querySelector('.hero')) {
      window.ym(counterId, 'params', { 'Смысл': { [action]: 'Да' } });
    }
  }

  if (document.querySelector('.hero')) {
    // Учитываем приход со статьи только после согласия, без данных из упражнения.
    if (document.referrer && new URL(document.referrer).origin === location.origin && new URL(document.referrer).pathname === '/blog/a-esli-sgoryacha-ty-kak-raz-prav.html') track('smysl_from_article_02');
    document.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link) return;
      if (link.hash === '#vstrecha-25-dekabrya') track('smysl_meeting');
      if (link.hash === '#programma') track('smysl_program');
      if (link.dataset.action === 'article') track('smysl_article');
      if (link.hostname === 't.me') {
        track('smysl_telegram_open');
        track('smysl_telegram_' + link.dataset.action);
      }
    });
    document.querySelectorAll('details').forEach(item => {
      item.addEventListener('toggle', () => {
        if (!item.open) return;
        if (item.closest('.topics')) track('smysl_topic');
        if (item.dataset.review === '02') track('smysl_review_02');
        else if (item.matches('.demo')) track('smysl_example');
      });
    });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          track(entry.target.id === 'club-next-title' ? 'smysl_meeting_view' : 'smysl_price_view');
          observer.unobserve(entry.target);
        }
      });
      document.querySelectorAll('#club-next-title, .choices h3').forEach(el => observer.observe(el));
    }
  }

  const participation = document.querySelector('#participation-steps-title');
  if (participation && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.6) return;
      track('smysl_participation_view');
      observer.disconnect();
    }, { threshold: 0.6 });
    observer.observe(participation);
  }

  if (document.querySelector('#community-intake')) {
    track('smysl_intake_open');
    document.addEventListener('smysl:intake-ready', () => track('smysl_intake_ready'));
    document.querySelector('#intake-telegram')?.addEventListener('click', () => {
      track('smysl_telegram_open');
    });
  }
  }
})();
