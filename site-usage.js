(() => {
  'use strict';

  const catalog = document.getElementById('cases');
  const storageKey = 'wedulab.case-opens';
  const localFile = location.protocol === 'file:';
  const endpoint = new URL('api/clicks', location.href);
  const countText = new Intl.NumberFormat('zh-CN');
  const ownRoute = 'index.html';
  const badges = new Map();
  let sharedCounts = null;
  let reading = false;
  let volatileCounts = {};

  function caseId(locationOrHref) {
    const url = new URL(locationOrHref, location.href);
    if (url.origin !== location.origin) return '';
    const page = url.pathname.split('/').pop()?.replace(/\.html$/, '') || '';
    if (page === 'geography-daylight') return 'geography-motion';
    if (page === 'subject-lesson' || page === 'career-lab') {
      const key = url.searchParams.get('case') || '';
      return /^[a-z0-9-]{1,48}$/.test(key) ? page + ':' + key : '';
    }
    return /^[a-z0-9-]+$/.test(page) && page !== 'index' && page !== 'materials' ? page : '';
  }
  function loadLocal() {
    try {
      const counts = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return counts && typeof counts === 'object' ? counts : {};
    } catch {
      return volatileCounts;
    }
  }
  function countFor(counts, id) {
    return Number.isSafeInteger(counts[id]) && counts[id] >= 0 ? counts[id] : 0;
  }
  function incrementLocal(id) {
    const next = loadLocal();
    next[id] = countFor(next,id) + 1;
    volatileCounts = next;
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* Keep the number visible for the current page. */ }
    return next[id];
  }
  function label(count, shared) {
    return (shared ? '点击 ' : '本机点击 ') + countText.format(count) + ' 次';
  }
  function paintCards() {
    const counts = sharedCounts || loadLocal();
    for (const [id, badge] of badges) {
      badge.textContent = label(countFor(counts,id), Boolean(sharedCounts));
      badge.title = sharedCounts ? '网站累计作品打开次数' : localFile
        ? '当前浏览器从案例库打开该作品的次数' : '当前浏览器打开该作品的次数';
    }
    const source = document.getElementById('case-count-source');
    source.textContent = sharedCounts ? '全站累计' : '本机记录';
  }
  async function refreshShared() {
    if (localFile || reading) return;
    reading = true;
    try {
      const response = await fetch(endpoint, { cache:'no-store', mode:'same-origin' });
      const data = response.ok ? await response.json() : null;
      sharedCounts = data && data.counts && typeof data.counts === 'object' ? data.counts : null;
    } catch {
      sharedCounts = null;
    } finally {
      reading = false;
      paintCards();
    }
  }

  if (catalog) {
    for (const card of catalog.querySelectorAll('.case')) {
      const link = card.querySelector('.case-main');
      const id = link && caseId(link.href);
      if (!id) continue;
      const badge = document.createElement('span');
      badge.className = 'case-open-count';
      const row = document.createElement('div');
      row.className = 'case-actions';
      const enter = card.querySelector('.enter');
      enter.before(row);
      row.append(enter, badge);
      badges.set(id,badge);
    }
    const source = document.createElement('span');
    source.id = 'case-count-source';
    source.className = 'case-count-source';
    document.getElementById('search-result').after(source);
    paintCards();
    if (localFile) {
      function register(event) {
        if (event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
        const link = event.target.closest('a');
        if (!link?.closest('#cases,.featured')) return;
        const id = caseId(link.href);
        if (!badges.has(id)) return;
        incrementLocal(id);
        paintCards();
      }
      document.addEventListener('click', register);
      document.addEventListener('auxclick', register);
    }
    refreshShared();
    addEventListener('pageshow', event => {
      if (!event.persisted) return;
      paintCards();
      refreshShared();
    });
    addEventListener('storage', event => {
      if (event.key === storageKey && !sharedCounts) paintCards();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refreshShared();
    });
    return;
  }

  const id = caseId(location.href);
  if (!id || localFile || !/^https?:$/.test(location.protocol)) return;
  const routeKey = new URLSearchParams(location.search).get('case');
  if (id.startsWith('career-lab:') && !Object.hasOwn(window.WeduCareerCases || {},routeKey)) return;
  if (id.startsWith('subject-lesson:') && !window.WeduReadingLesson) return;
  const header = document.querySelector('.site-header-inner');
  if (!header || !document.querySelector('.site-brand[href="' + ownRoute + '"]')) return;
  const badge = document.createElement('span');
  badge.className = 'site-open-count';
  badge.textContent = label(incrementLocal(id), false);
  header.append(badge);
  fetch(endpoint, { method:'POST', cache:'no-store', mode:'same-origin', keepalive:true,
    headers:{'Content-Type':'application/json'}, body:JSON.stringify({id}) })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!Number.isSafeInteger(data?.count) || data.count < 0) return;
      badge.textContent = label(data.count,true);
      badge.title = '网站累计作品打开次数';
    })
    .catch(() => { /* Static hosting keeps the browser-local counter. */ });
})();
