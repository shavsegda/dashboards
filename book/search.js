(() => {
  'use strict';
  const base = new URL('/book/', location.origin);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  // При переходе к вопросу или источнику показываем вложенный текст.
  function reveal() {
    const kind = new URL(location.href).searchParams.get('show');
    if (!['questions', 'notes'].includes(kind)) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (target.closest('#approach')) {
      const holder=target.closest('details');
      if(holder)holder.open=true;
      requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
      return;
    }
    const group = kind === 'questions' ? target.closest('section')?.querySelector('details.questions')
      : target.id === 'start' ? document.querySelector('main details.notes')
      : target.closest('section')?.querySelector('details');
    let node = group;
    if (target.tagName === 'H4' && kind === 'notes') {
      node = target.nextElementSibling;
      while (node && !node.matches('details,h4')) node = node.nextElementSibling;
    }
    if (!node?.matches('details')) return;
    node.open = true;
    requestAnimationFrame(() => node.scrollIntoView({block:'start'}));
  }
  window.addEventListener('hashchange', reveal);
  window.addEventListener('load', reveal);
  const dialog = el('dialog');
  dialog.id = 'book-search';
  dialog.setAttribute('aria-labelledby','bs-title');
  const top = el('div','bs-top'), heading = el('div','bs-heading');
  const label = el('label','','Что найти?');
  label.id = 'bs-title';
  label.htmlFor = 'bs-query';
  const close = el('button','bs-close','×');
  close.type = 'button';
  close.setAttribute('aria-label','Закрыть поиск');
  const input = el('input');
  input.id = 'bs-query';
  input.type = 'search';
  input.maxLength = 128;
  input.autofocus = true;
  input.placeholder = 'Например, как выбрать цель';
  input.autocomplete = 'off';
  const info = el('div','bs-info'), items = el('div','bs-items');
  info.setAttribute('role','status');
  info.setAttribute('aria-live','polite');
  heading.append(label,close);
  top.append(heading,input,info);
  dialog.append(top,items);
  document.body.append(dialog);
  const fold = s => s.toLowerCase().replace(/ё/g,'е');
  const tokenize = s => [...new Set(fold(s).match(/[а-яa-z0-9]+/g) || [])].sort((a,b) => b.length-a.length);
  const trimWord = w => w.length<6 ? w : w.replace(/(иями|ами|ями|ого|его|ому|ему|ыми|ими|ой|ая|ые|ый|ое|ах|ях|ов|ам|ям|ом|ем|ий|ию|ия|ии|ию|ье|а|я|у|ю|ы|и|е|о|ь)$/,'');
  const match = (s,w) => w.length>2 ? s.includes(w) : new RegExp('(^|[^а-яa-z0-9])'+w+'($|[^а-яa-z0-9])').test(s);
  function paint(node, text, terms) {
    const src = fold(text);
    const re = new RegExp(terms.join('|'),'g');
    let end = 0;
    for (const m of src.matchAll(re)) {
      node.append(text.slice(end,m.index),el('mark','',text.slice(m.index,m.index+m[0].length)));
      end = m.index+m[0].length;
    }
    node.append(text.slice(end));
  }
  let index, pending, timer;
  function show() {
    const words = tokenize(input.value);
    const long = words.filter(w => !['я','мне','на','для','по','и','о','в','с','как','что','из','мой','у','а','об','или','чем','почему','бы','от','это','к'].includes(w));
    const terms = (long.length ? long : words).map(trimWord);
    items.replaceChildren();
    items.scrollTop = 0;
    if (!terms.length) {
      info.textContent = 'Поиск по введению, 40 главам и вопросам к ним.';
      return;
    }
    if (!index) { load(); return; }
    const results = [];
    const phrase = fold(input.value.trim());
    for (const row of index) {
      if (!terms.every(w=>match(row.all,w))) continue;
      const weight = terms.filter(w=>match(row.head,w)).length;
      let best = -1, sample = null;
      for (const item of row.items) {
        const score = terms.filter(w=>match(item.s,w)).length * 5 + (item.s.includes(phrase)?3:0);
        if (score>best) { best=score; sample=item; }
      }
      const onlyHead = weight===terms.length;
      results.push({row, sample: onlyHead && best<5 ? null : sample, score:weight*8+Math.max(best,0)+(row.head.includes(phrase)?15:0)+(onlyHead?8:0)});
    }
    results.sort((a,b)=>b.score-a.score);
    info.textContent = results.length ? 'Найдено разделов — '+results.length : 'Совпадений нет. Попробуй другое слово или сократи запрос.';
    let count = 0;
    const more = el('button','','Показать ещё');
    more.type = 'button';
    function next(focus) {
      let first;
      more.remove();
      for (const {row,sample} of results.slice(count,count+12)) {
        const url = new URL(row.path,base);
        if (url.origin!==base.origin || !url.pathname.startsWith('/book/')) continue;
        const kind = sample?.type;
        if (kind==='q'||kind==='n') url.searchParams.set('show',kind==='q'?'questions':'notes');
        const a = el('a');
        a.href = url.href;
        const h = el('strong');
        paint(h,row.title,terms);
        a.append(el('span','bs-label',row.label+(kind==='q'?' · Вопрос':kind==='n'?' · Источники':'')),h);
        if (sample) {
          const snippet = el('span','bs-text');
          const start = Math.max(0,Math.min(...terms.map(w=>sample.s.indexOf(w)).filter(n=>n>=0))-65);
          const cut = Number.isFinite(start)?start:0;
          paint(snippet,(cut?'…':'')+sample.text.slice(cut,cut+220)+(sample.text.length>cut+220?'…':''),terms);
          a.append(snippet);
        }
        items.append(a);
        first ||= a;
      }
      count += 12;
      if (count < results.length) items.append(more);
      if (focus) first?.focus();
    }
    more.onclick = ()=>next(true);
    next(false);
  }
  async function load() {
    if (pending || index) return;
    pending = true;
    info.textContent = 'Загружаю материалы…';
    try {
      const r = await fetch(new URL('search.json',base));
      if (!r.ok) throw Error();
      index = (await r.json()).map(row=>({...row,head:fold(row.title),all:fold([row.title,...row.items.map(i=>i[1])].join(' ')),items:row.items.map(([type,text])=>({type,text,s:fold(text)}))}));
      show();
    } catch {
      info.textContent = 'Не удалось загрузить материалы.';
      const retry=el('button','','Попробовать ещё раз');
      retry.type='button';
      retry.onclick=()=>{items.replaceChildren();load()};
      items.replaceChildren(retry);
    } finally {pending=false;}
  }
  input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(show,110)});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(timer);show();items.querySelector('a')?.focus()}});
  close.onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if (e.target.closest('a')) dialog.close();
    if (e.target===dialog) {
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
    }
  });
  document.querySelectorAll('[data-book-search]').forEach(btn=>{
    btn.setAttribute('aria-haspopup','dialog');
    btn.setAttribute('aria-controls',dialog.id);
    btn.addEventListener('click',()=>{
      dialog.showModal();
      input.focus();
      input.select();
      if (!index) load(); else show();
    });
  });
})();
