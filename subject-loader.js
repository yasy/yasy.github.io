(() => {
  'use strict';

  const id = new URLSearchParams(location.search).get('case');
  const cases = window.WeduSubjectCases;
  if (!cases || !Object.hasOwn(cases, id)) return;
  const details = cases[id];
  const palettes = {
    primary: { floor: '#183f43', raised: '#245357', line: '#4f7877', accent: '#bdeb9c', ink: '#254f4a', tint: '#e5efe5' },
    middle: { floor: '#1b354d', raised: '#2a4b65', line: '#587a91', accent: '#a6ddee', ink: '#315474', tint: '#e5edf5' },
    high: { floor: '#312c49', raised: '#483d63', line: '#736389', accent: '#efcb94', ink: '#59436f', tint: '#eee8f1' }
  };
  const colors = palettes[details.level] || palettes.middle;
  const font = '"Microsoft YaHei", sans-serif';
  document.title = `${details.lesson}｜交互课件案例库`;
  document.querySelector('.site-header-context').textContent = details.context || details.subject;
  document.body.style.setProperty('--accent', colors.ink);
  document.body.style.setProperty('--scene', colors.floor);
  document.body.style.setProperty('--tint', colors.tint);

  window.WeduReadingLesson = {
    ...details,
    sceneTitle: details.sceneTitle || details.lesson,
    sceneTag: details.sceneTag || '课堂任务',
    quoteSource: details.quoteSource || '课堂探究材料',
    evidence: { title: '观察并选择证据', observationLabel: '证据提示', ...details.evidence },
    draw: details.draw || drawPanels
  };

  function fontSize(ctx, size, weight = 400) {
    ctx.font = `${weight} ${size}px ${font}`;
  }

  function wrap(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const letters = Array.from(String(text || ''));
    const lines = [];
    let line = '';
    for (const letter of letters) {
      if (letter === '\n' || ctx.measureText(line + letter).width > maxWidth) {
        if (line) lines.push(line);
        line = letter === '\n' ? '' : letter;
        if (lines.length === maxLines) break;
      } else {
        line += letter;
      }
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (lines.join('').length < letters.filter(letter => letter !== '\n').length && lines.length === maxLines) {
      let last = lines[maxLines - 1];
      while (last && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
    lines.forEach((copy, index) => ctx.fillText(copy, x, y + index * lineHeight, maxWidth));
    return lines.length * lineHeight;
  }

  function roundRect(ctx, x, y, width, height, radius, color, stroke) {
    if (width <= 0 || height <= 0) return;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = color;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function drawPanels(ctx, { width, height, evidenceId, activityId }) {
    const item = details.evidence.items.find(entry => entry.id === evidenceId);
    const activity = item?.activity?.choices.find(entry => entry.id === activityId);
    const panels = activity?.visual || item?.visual || details.intro;
    const heading = activity?.text || item?.title || details.sceneTitle || details.lesson;
    const narrow = width < 525;
    const padding = narrow ? 13 : Math.max(22, width * .04);
    const gap = narrow ? 7 : Math.max(12, width * .018);
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, colors.floor);
    grad.addColorStop(1, colors.raised);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#ffffff0e';
    for (let x = padding; x < width; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    ctx.textBaseline = 'top';
    ctx.fillStyle = colors.accent;
    fontSize(ctx, narrow ? 12 : 15, 700);
    ctx.fillText(details.subject, padding, narrow ? 10 : 23);
    ctx.fillStyle = '#fffdf5';
    fontSize(ctx, narrow ? 20 : Math.min(38, width * .045), 700);
    const h = wrap(ctx, heading, padding, narrow ? 27 : 49, width - padding * 2, narrow ? 23 : 42, narrow ? 1 : 2);
    const cardY = (narrow ? 32 : 65) + h;
    const bottom = height - padding - (activity?.visual ? 0 : 8);
    const cardHeight = Math.max(40, bottom - cardY);
    const columns = Math.min(3, panels.length);
    const panelWidth = (width - padding * 2 - gap * (columns - 1)) / columns;
    const comparisonPanels = item ? [item.visual || [], ...(item.activity?.choices || []).map(choice => choice.visual || [])].flat() : panels;
    const maxAmount = Math.max(1, ...[...panels, ...comparisonPanels].map(panel => Number(panel.amount) || 0));
    panels.slice(0, columns).forEach((panel, index) => {
      const x = padding + index * (panelWidth + gap);
      const inset = narrow ? 7 : 15;
      const contentX = x + inset;
      const contentWidth = panelWidth - inset * 2;
      roundRect(ctx, x, cardY, panelWidth, cardHeight, narrow ? 9 : 15, index === 0 ? '#fffcf1' : '#f2f5f6', '#ffffff50');
      const labelSize = narrow ? 12 : Math.max(14, Math.min(23, panelWidth * .09));
      ctx.fillStyle = colors.ink;
      fontSize(ctx, labelSize, 700);
      const labelHeight = wrap(ctx, panel.label, contentX, cardY + inset, contentWidth, labelSize + 4);
      const valueY = cardY + inset + labelHeight + (narrow ? 6 : 15);
      const valueSize = narrow ? 15 : Math.max(20, Math.min(36, panelWidth * .14));
      ctx.fillStyle = '#1e2e39';
      fontSize(ctx, valueSize, 700);
      const valueHeight = wrap(ctx, panel.value, contentX, valueY, contentWidth, valueSize + 5, narrow ? 2 : 3);
      let noteY = valueY + valueHeight + (narrow ? 6 : 19);
      if (Number.isFinite(panel.amount)) {
        roundRect(ctx, contentX, noteY, contentWidth, narrow ? 6 : 10, 5, '#d0dde0');
        const fraction = Math.min(1, Math.max(0, panel.amount / maxAmount));
        roundRect(ctx, contentX, noteY, contentWidth * fraction, narrow ? 6 : 10, 5, colors.ink);
        noteY += narrow ? 12 : 21;
      }
      const noteSize = narrow ? 11 : Math.max(13, Math.min(20, panelWidth * .075));
      const possibleLines = Math.floor((bottom - noteY) / (noteSize + 5));
      if (possibleLines < 1) return;
      ctx.fillStyle = '#4a5c64';
      fontSize(ctx, noteSize);
      wrap(ctx, panel.note, contentX, noteY, contentWidth, noteSize + 5, Math.min(possibleLines, 3));
    });
  }
})();
