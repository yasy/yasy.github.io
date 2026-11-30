(() => {
  'use strict';

  const filters = [...document.querySelectorAll('[data-filter]')];
  const items = [...document.querySelectorAll('#cases .case')];
  const search = document.getElementById('case-search');
  const subject = document.getElementById('case-subject');
  const result = document.getElementById('search-result');
  const empty = document.getElementById('no-case');
  const reset = document.getElementById('reset-filters');
  const levels = new Set(filters.map(button => button.dataset.filter));
  const subjects = new Set(items.map(item => item.dataset.subject).filter(Boolean));
  const artSubjects = new Set(['音乐', '美术', '影视']);
  const catalogStateKey = 'wedulab.catalog.filters';
  const textForSearch = text => text.normalize('NFKC').toLowerCase();
  const keywords = items.map(item => textForSearch([item.dataset.subject, item.dataset.tags, item.textContent].join(' ')));
  let level = 'all';

  if ([...artSubjects].some(name => subjects.has(name))) {
    subjects.add('艺术');
    subject.add(new Option('艺术（全部）', '艺术'));
  }
  const subjectNames = [...subjects].filter(name => name !== '艺术');
  subjectNames.sort(new Intl.Collator('zh-CN').compare);
  for (const name of subjectNames) subject.add(new Option(name, name));

  function applyFilters(serialized) {
    const values = new URLSearchParams(serialized);
    const grade = values.get('level');
    const discipline = values.get('subject');
    level = levels.has(grade) ? grade : 'all';
    subject.value = subjects.has(discipline) ? discipline : '';
    search.value = (values.get('q') || '').slice(0, 100);
  }

  function storedFilters() {
    try { return sessionStorage.getItem(catalogStateKey) || ''; }
    catch { return ''; }
  }

  function rememberFilters(updateUrl = true) {
    const values = new URLSearchParams();
    if (level !== 'all') values.set('level', level);
    if (subject.value) values.set('subject', subject.value);
    if (search.value.trim()) values.set('q', search.value.trim());
    const serialized = values.toString();
    try { sessionStorage.setItem(catalogStateKey, serialized); } catch { /* Private browsing can block storage. */ }
    if (!updateUrl) return;
    const fragment = serialized ? '#catalog?' + serialized : '#catalog';
    try { history.replaceState(history.state, '', fragment); } catch { /* Some browsers restrict file URL updates. */ }
  }

  function updateCases(persist = false) {
    const query = textForSearch(search.value).trim().split(/\s+/).filter(Boolean);
    const selectedSubject = subject.value;
    const active = level !== 'all' || selectedSubject || query.length > 0;
    let visible = 0;
    for (const [index, item] of items.entries()) {
      const gradeOK = level === 'all' || item.dataset.level === level || item.dataset.method === level;
      const subjectOK = !selectedSubject || item.dataset.subject === selectedSubject ||
        (selectedSubject === '艺术' && artSubjects.has(item.dataset.subject));
      item.hidden = !(gradeOK && subjectOK && query.every(word => keywords[index].includes(word)));
      if (!item.hidden) visible++;
    }
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === level));
    result.textContent = active ? `显示 ${visible} / ${items.length} 个课件` : `共 ${items.length} 个课件`;
    empty.hidden = visible > 0;
    reset.hidden = !active;
    if (persist) rememberFilters();
  }

  function readLocation() {
    if (location.hash.startsWith('#catalog?')) return location.hash.slice('#catalog?'.length);
    return null;
  }

  const initialFilter = readLocation();
  applyFilters(initialFilter ?? storedFilters());
  updateCases();
  if (initialFilter !== null) rememberFilters(false);
  for (const button of filters) button.addEventListener('click', () => {
    level = button.dataset.filter;
    updateCases(true);
  });
  search.addEventListener('input', event => { if (!event.isComposing) updateCases(true); });
  search.addEventListener('compositionend', () => updateCases(true));
  subject.addEventListener('change', () => updateCases(true));
  reset.addEventListener('click', () => {
    applyFilters('');
    updateCases(true);
    filters.find(button => button.dataset.filter === 'all').focus();
  });
  window.addEventListener('hashchange', () => {
    const serialized = readLocation();
    if (serialized === null) return;
    applyFilters(serialized);
    updateCases();
    rememberFilters(false);
  });
})();
