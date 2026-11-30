(() => {
  'use strict';

  const font = '"Microsoft YaHei", sans-serif';
  const pale = '#edf8fb';
  const muted = '#95b8cb';
  const cyan = '#88e4f2';
  const gold = '#ffd083';
  const cyanInk = 'rgba(131, 234, 243, ';
  const zero = .0001;

  function round(ctx, x, y, w, h, radius, fill, edge) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
  }

  function label(ctx, word, x, y, { size = 12, weight = 400, color = pale, align = 'left' } = {}) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(word, x, y);
  }

  function line(ctx, stroke, beginX, beginY, endX, endY, thickness = 1) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(beginX, beginY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }

  function arrow(ctx, stroke, start, end, y, tip = 5) {
    line(ctx, stroke, start, y, end, y, 1.25);
    const sign = Math.sign(end - start);
    ctx.fillStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(end, y);
    ctx.lineTo(end - sign * tip, y - tip * .66);
    ctx.lineTo(end - sign * tip, y + tip * .66);
    ctx.closePath();
    ctx.fill();
  }

  function ellipse(ctx, color, x, y, rx, ry) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function backdrop(ctx, width, height, y) {
    const dark = ctx.createLinearGradient(0, 0, 0, height);
    dark.addColorStop(0, '#0d1c2b');
    dark.addColorStop(.55, '#142e43');
    dark.addColorStop(1, '#081522');
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, width, height);

    const halo = ctx.createRadialGradient(width * .61, y, 3, width * .61, y, width * .62);
    halo.addColorStop(0, '#22506971');
    halo.addColorStop(1, '#15233700');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    ctx.lineWidth = 1;
    ctx.strokeStyle = '#74b3cc11';
    ctx.beginPath();
    const step = width < 520 ? 20 : 25;
    for (let i = 0; i < width; i += step) {
      ctx.moveTo(i + .5, 0);
      ctx.lineTo(i + .5, height);
    }
    for (let i = 0; i < height; i += step) {
      ctx.moveTo(0, i + .5);
      ctx.lineTo(width, i + .5);
    }
    ctx.stroke();
  }

  function speaker(ctx, frame, offset) {
    const { left, right, top, bottom, reverse, compact } = frame;
    const edge = reverse ? right : left;
    const sign = reverse ? -1 : 1;
    const y = (top + bottom) / 2;
    const height = (bottom - top) * .83;
    const w = compact ? 26 : Math.min(57, left - 12);
    const localOffset = offset * sign * (right - left);
    const movement = Math.max(-w * .24, Math.min(w * .24, localOffset));
    const aperture = height * .34;
    ctx.save();
    ctx.translate(edge - sign * 2, y);
    ctx.scale(sign, 1);

    const body = ctx.createLinearGradient(-w - 9, 0, 5, 0);
    body.addColorStop(0, '#15283f');
    body.addColorStop(.48, '#354e65');
    body.addColorStop(1, '#203244');
    round(ctx, -w - 5, -height / 2, w + 2, height, 6, body, '#4f7a9a');
    round(ctx, -w + 1, -height * .36, Math.max(7, w - 11), height * .72, 5, '#0d2032', '#3d607b');
    const ribs = compact ? 3 : 5;
    for (let i = 0; i < ribs; i++) {
      const ax = -w + 5 + i * (w - 15) / Math.max(1, ribs - 1);
      line(ctx, '#3e6580', ax, -height * .28, ax, height * .28);
    }
    const cone = ctx.createLinearGradient(-w * .64, 0, movement + 4, 0);
    cone.addColorStop(0, '#8e552b');
    cone.addColorStop(.6, '#d4914d');
    cone.addColorStop(1, '#f3b968');
    ctx.beginPath();
    ctx.moveTo(-w * .64, -aperture * .45);
    ctx.lineTo(movement - 1.5, -aperture);
    ctx.lineTo(movement - 1.5, aperture);
    ctx.lineTo(-w * .64, aperture * .45);
    ctx.closePath();
    ctx.fillStyle = cone;
    ctx.fill();
    ellipse(ctx, '#553e37', movement, 0, 5, aperture);
    ellipse(ctx, '#f3ba72', movement + 1, 0, 3.5, aperture * .95);
    ellipse(ctx, '#ffe0a34a', movement + 2.8, -4, 2.1, aperture * .76);
    ellipse(ctx, '#9bdaee', -w + 5, -height / 2 + 8, 1.9, 1.9);
    ctx.restore();
  }

  function drawChamber(ctx, frame) {
    const { left, right, top, bottom, depth } = frame;
    const w = right - left;
    const h = bottom - top;
    ctx.fillStyle = '#09121d58';
    ctx.beginPath();
    ctx.ellipse((left + right) / 2, bottom + depth * .7, w * .578, depth, 0, 0, Math.PI * 2);
    ctx.fill();
    const ceiling = ctx.createLinearGradient(0, top - depth, 0, top);
    ceiling.addColorStop(0, '#669aba69');
    ceiling.addColorStop(1, '#344f674a');
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left - depth * .58, top - depth);
    ctx.lineTo(right - depth * .58, top - depth);
    ctx.lineTo(right, top);
    ctx.closePath();
    ctx.fillStyle = ceiling;
    ctx.fill();
    ctx.strokeStyle = '#82b2cc72';
    ctx.stroke();

    const inside = ctx.createLinearGradient(0, top, 0, bottom);
    inside.addColorStop(0, '#385c747c');
    inside.addColorStop(.46, '#0a242fda');
    inside.addColorStop(1, '#183c54cb');
    round(ctx, left, top, w, h, 6, inside);
    for (const t of [.23, .47, .71]) {
      const y = top + h * t;
      line(ctx, '#7ad0e418', left + 4, y, right - 4, y);
    }
  }

  function chamberTrim(ctx, frame) {
    const { left, right, top, bottom, depth } = frame;
    const frameShine = ctx.createLinearGradient(0, top, 0, bottom);
    frameShine.addColorStop(0, '#b0dcf7a8');
    frameShine.addColorStop(.45, '#acdbe52a');
    frameShine.addColorStop(1, '#9fd8ee86');
    ctx.lineWidth = 1.35;
    round(ctx, left, top, right - left, bottom - top, 6, null, frameShine);
    line(ctx, '#bce5f757', left - depth * .58, top - depth, left - depth * .58, bottom - depth * .18);
    line(ctx, '#83c5e981', left - depth * .58, bottom - depth * .18, left, bottom);
    line(ctx, '#82b7cd64', right - depth * .58, top - depth, right - depth * .58, top);
    line(ctx, '#c9f5fb2f', left + 5, top + 3.5, right - 5, top + 3.5);
  }

  function drawWave(ctx, frame, time, direction, model, showWave) {
    if (!showWave) return;
    const { left, right, top, bottom, reverse, compact } = frame;
    const w = right - left;
    const h = bottom - top;
    const samples = 180;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left + 1, top + 1, w - 2, h - 2, 5);
    ctx.clip();
    for (let i = 0; i < samples; i++) {
      const x = (i + .5) / samples;
      const pressure = model.compression(x, time, direction);
      if (pressure > zero) {
        ctx.fillStyle = cyanInk + Math.min(.25, pressure * .19) + ')';
      } else if (pressure < -zero) {
        ctx.fillStyle = `rgba(9, 31, 69, ${Math.min(.38, -pressure * .3)})`;
      } else {
        continue;
      }
      ctx.fillRect(left + w * (i / samples), top, w / samples + .5, h);
    }
    const front = model.wavefront(time, direction);
    const x = left + front * w;
    const pastOrigin = reverse ? front < 1 - zero : front > zero;
    if (Number.isFinite(front) && pastOrigin && x > left + 1 && x < right - 1) {
      ctx.setLineDash([4, 4]);
      line(ctx, cyan, x, top + 4, x, bottom - 4, 1.3);
      ctx.setLineDash([]);
      const spread = compact ? 19 : 34;
      arrow(ctx, '#9df0fc', x - (reverse ? 0 : spread), x + (reverse ? -spread : 0), top + 12);
      const tagX = Math.max(left + 3, Math.min(x + 5 - (reverse ? 30 : 0), right - 34));
      round(ctx, tagX, top + 18, 29, 17, 4, '#102739e8');
      label(ctx, '波前', tagX + 14.5, top + 26.5, { size: 10, color: cyan, align: 'center', weight: 700 });
    }
    ctx.restore();
  }

  function particles(ctx, frame, time, stage, marker, direction, model) {
    const { left, right, top, bottom, compact } = frame;
    const w = right - left;
    const h = bottom - top;
    const tracked = stage !== 0;
    const columns = compact ? 29 : 47;
    const rows = compact ? 5 : 7;
    const markerRow = Math.floor(rows / 2);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left + 1, top + 1, w - 2, h - 2, 5);
    ctx.clip();
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const stagger = row % 2 === 0 ? .49 : .85;
        const x = (col + stagger) / (columns + .25);
        if (tracked && row === markerRow && Math.abs(x - marker) < .65 / columns) continue;
        const rest = top + (row + 1) * (h / (rows + 1));
        const rowOffset = tracked && row === markerRow ? 0 : Math.sin(col * 2.17 + row * 1.39) * h * .015;
        const airPressure = Math.max(0, model.compression(x, time, direction));
        const size = (compact ? 1.25 : 1.75) + airPressure * (compact ? .24 : .30);
        ellipse(ctx, cyanInk + (.58 + airPressure * .37) + ')',
          left + (x + model.displacement(x, time, direction)) * w, rest + rowOffset, size, size);
      }
    }
    ctx.restore();

    if (!tracked) return;
    const rest = left + marker * w;
    const point = left + (marker + model.displacement(marker, time, direction)) * w;
    const y = (top + bottom) / 2;
    ctx.setLineDash([3, 5]);
    line(ctx, '#fbd69c8a', rest, top + 4, rest, bottom - 4);
    ctx.setLineDash([]);
    ellipse(ctx, '#ffcb6840', point, y, 9, 9);
    ellipse(ctx, gold, point, y, 4.4, 4.4);
    const boxX = Math.max(left + 3, Math.min(right - 66, rest - 32));
    round(ctx, boxX, bottom + 6, 64, 20, 5, '#382c29', '#986a43');
    label(ctx, '标记微粒', boxX + 32, bottom + 16, { size: 10.5, color: gold, align: 'center', weight: 700 });
  }

  function sensors(ctx, frame, time, direction, model, stage) {
    const { left, right, top, compact, depth } = frame;
    const w = right - left;
    const statusWidth = compact ? 52 : 69;
    const y = top - depth - 25;
    const useIconsOnly = stage === 0 && compact;
    for (const [name, value] of Object.entries(model.sensors)) {
      const x = left + value * w;
      const arrived = time + .0000001 >= model.arrival(value, direction);
      const color = arrived ? gold : '#a2bdcd';
      line(ctx, arrived ? '#f1b46a9d' : '#90c3df70', x, y + 13, x, top + 13);
      ellipse(ctx, arrived ? '#ffbc6860' : '#578aab3a', x, top + 3, 7, 7);
      ellipse(ctx, color, x, top + 3, 3.2, 3.2);
      const tag = useIconsOnly ? name : `${name} ${arrived ? '已到' : '未到'}`;
      round(ctx, x - statusWidth / 2, y - 10, statusWidth, 22, 6, arrived ? '#473641' : '#162b3c', arrived ? '#c28c52' : '#52748d');
      label(ctx, tag, x, y + .5, { size: compact ? 10 : 12, weight: 700, color, align: 'center' });
    }
  }

  function series(ctx, width, height, time, stage, direction, marker, model, showWave, compact) {
    const left = compact ? 13 : 26;
    const w = width - left * 2;
    const y = Math.max(height * .80, height * .70 + 30);
    const h = height - y - (compact ? 10 : 16);
    if (h < 35) return;
    const interval = compact ? 103 : 123;
    const tracked = stage !== 0;
    const title = tracked ? '标记微粒的位移记录' : showWave ? '此刻沿管的疏密分布' : '沿管的空气层';
    round(ctx, left, y, w, h, 8, '#101f30d3', '#406681');

    const titleY = y + (h < 43 ? 10 : 15);
    const captionY = y + h - (h < 43 ? 8 : 12);
    label(ctx, title, left + 12, titleY, { size: compact ? 10 : 12, weight: 700, color: tracked ? gold : cyan });
    if (!tracked && !showWave) {
      label(ctx, '打开疏密提示后，可对照这一刻的记录。', left + 12, captionY, { size: compact ? 9 : 11, color: muted });
      return;
    }

    const caption = tracked ? '位移放大 · 时间 →' : '压缩为正 · 位置 →';
    label(ctx, caption, left + 12, captionY, { size: compact ? 9 : 10, color: muted });
    const graphLeft = left + interval + 12;
    const graphRight = left + w - 11;
    const graphY = y + h * .57;
    const graphSpan = Math.max(6, h * .29);
    line(ctx, '#88b3ce58', graphLeft, graphY, graphRight, graphY);

    const domainEnd = tracked ? time / model.duration : 1;
    const maxDisplacement = .010;
    ctx.strokeStyle = tracked ? gold : cyan;
    ctx.lineWidth = compact ? 1.3 : 1.7;
    ctx.beginPath();
    for (let i = 0; i <= 135; i++) {
      const x = i / 135 * domainEnd;
      const val = tracked ? model.displacement(marker, x * model.duration, direction) / maxDisplacement :
        model.compression(x, time, direction);
      const py = graphY - val * graphSpan;
      const px = graphLeft + (graphRight - graphLeft) * x;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    if (tracked) {
      const cursorX = graphLeft + (graphRight - graphLeft) * domainEnd;
      const cursorY = graphY - model.displacement(marker, time, direction) / maxDisplacement * graphSpan;
      ellipse(ctx, gold, cursorX, cursorY, 2.8, 2.8);
    }
  }

  window.drawWeduSoundScene = function drawWeduSoundScene(ctx, { width, height, time, stage, direction, marker, showWave, model }) {
    if (!model || width < 1 || height < 1) return;
    const compact = width < 520;
    const reverse = direction === 'reverse';
    const margin = compact ? Math.max(35, width * .115) : Math.min(87, width * .118);
    const frame = {
      left: margin, right: width - margin, top: height * .29, bottom: height * .7,
      depth: compact ? 9 : 15, reverse, compact
    };
    ctx.save();
    backdrop(ctx, width, height, (frame.top + frame.bottom) / 2);
    const topMargin = compact ? 13 : 22;
    label(ctx, '空气层剖面', topMargin, 22, { size: compact ? 12 : 16, weight: 700, color: pale });
    label(ctx, `动画时刻 ${time.toFixed(2)} s`, width - topMargin, 22, {
      size: compact ? 10 : 13, color: cyan, align: 'right', weight: 700
    });
    if (!compact) {
      const directionWidth = 54;
      const directionX = (width - directionWidth) / 2;
      arrow(ctx, muted, reverse ? directionX + directionWidth : directionX, reverse ? directionX : directionX + directionWidth, 23, 6);
    }

    drawChamber(ctx, frame);
    drawWave(ctx, frame, time, direction, model, showWave);
    particles(ctx, frame, time, stage, marker, direction, model);
    chamberTrim(ctx, frame);
    speaker(ctx, frame, model.sourceDisplacement(time, direction));
    sensors(ctx, frame, time, direction, model, stage);
    label(ctx, '振膜', reverse ? frame.right + 11 : frame.left - 11, frame.bottom + 14, {
      size: compact ? 10 : 12, color: gold, align: 'center'
    });
    series(ctx, width, height, time, stage, direction, marker, model, showWave, compact);
    ctx.restore();
  };
})();
