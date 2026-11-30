(() => {
  'use strict';

  const catalog = document.getElementById('cases');
  const gradeNames = { primary: '小学', middle: '初中', high: '高中' };
  const before = { primary: 'middle', middle: 'high', high: 'secondary-voc' };
  const entries = Object.entries(window.WeduSubjectCases || {});
  const order = ['science', 'morals', 'history', 'info', 'music', 'music-arrangement', 'art', 'art-depth', 'film-framing', 'pe', 'labor', 'practice', 'politics', 'computing', 'design'];
  const position = new Map(order.map((id, index) => [id, index]));
  entries.sort(([a], [b]) => (position.get(a) ?? order.length) - (position.get(b) ?? order.length));

  function text(tag, copy, className) {
    const node = document.createElement(tag);
    node.textContent = copy;
    if (className) node.className = className;
    return node;
  }

  for (const [id, lesson] of entries) {
    const card = document.createElement('article');
    card.className = 'case';
    card.dataset.level = lesson.level;
    card.dataset.subject = lesson.subject;
    card.dataset.method = 'evidence';
    card.dataset.tags = ['证据推理', lesson.subject, lesson.context, lesson.lesson, lesson.title, lesson.description, lesson.tags].filter(Boolean).join(' ');
    const link = document.createElement('a');
    link.className = 'case-main';
    link.href = 'subject-lesson.html?case=' + encodeURIComponent(id);
    const image = document.createElement('img');
    image.src = 'case-previews/subject-' + id + '.webp';
    image.width = 720;
    image.height = 330;
    image.loading = 'lazy';
    image.alt = '';
    const body = document.createElement('div');
    body.className = 'case-body';
    body.append(
      text('p', gradeNames[lesson.level] + ' · ' + lesson.subject, 'grade'),
      text('h2', lesson.title),
      text('p', lesson.description, 'case-description'),
      text('span', '打开课件 →', 'enter')
    );
    link.append(image, body);
    card.append(link);
    catalog.insertBefore(card, catalog.querySelector('[data-level="' + before[lesson.level] + '"]'));
  }
})();
