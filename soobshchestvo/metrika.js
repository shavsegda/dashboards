(() => {
  const loader = document.currentScript;
  const counterId = Number(loader.dataset.counterId);
  if (!Number.isSafeInteger(counterId) || counterId <= 0 ||
      location.hostname !== 'shapovalov-aleksey.ru') return;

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
})();
