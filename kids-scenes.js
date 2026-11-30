(() => {
  'use strict';

  const ink = '#533a4a';
  const smooth = (from, to, value) => {
    const progress = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return progress * progress * (3 - 2 * progress);
  };

  function shape(ctx, path, color, border, width = 2) {
    const figure = new Path2D(path);
    if (color) {
      ctx.fillStyle = color;
      ctx.fill(figure);
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = width;
      ctx.stroke(figure);
    }
  }

  function ellipse(ctx, x, y, xRadius, yRadius, color, border) {
    ctx.beginPath();
    ctx.ellipse(x, y, xRadius, yRadius, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function box(ctx, x, y, width, height, radius, color, border) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = color;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function ray(ctx, x, y, toX, toY, color, width = 2) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(toX, toY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function backdrop(ctx, nursery = false) {
    const wall = ctx.createLinearGradient(0, 0, 900, 500);
    wall.addColorStop(0, nursery ? '#eff6d8' : '#fde5b8');
    wall.addColorStop(1, nursery ? '#c1e4dd' : '#edbad9');
    box(ctx, 0, 0, 900, 500, 0, wall);
    box(ctx, 0, 338, 900, 162, 0, nursery ? '#ded2a8' : '#e7af86');
    ray(ctx, 0, 338, 900, 338, nursery ? '#95baa3' : '#b77b72', 7);
    for (let i = -2; i < 6; i += 1) {
      ray(ctx, 235 + i * 130, 342, 295 + i * 275, 500, nursery ? '#d1bd91' : '#d79877');
    }
    for (let i = 0; i < 4; i += 1) ray(ctx, 0, 355 + i * i * 14, 900, 355 + i * i * 14, nursery ? '#d1bd91' : '#d79877');
    for (let i = 0; i < 290; i += 1) {
      ellipse(ctx, i * 61.93 % 900, i * 113.22 % 500, 1, .65, i % 2 ? '#5c415a13' : '#ffffff44');
    }
  }

  function windowScene(ctx, x, y, width, height) {
    box(ctx, x + 7, y + 9, width, height, 20, '#5f506537');
    box(ctx, x, y, width, height, 20, '#fff2d5');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 10, y + 10, width - 20, height - 20, 13);
    ctx.clip();
    box(ctx, x + 10, y + 10, width - 20, height - 20, 0, '#a8dcda');
    ellipse(ctx, x + width * .78, y + 46, 22, 22, '#ffe58a');
    ellipse(ctx, x + width * .24, y + height * .96, width * .62, height * .43, '#b8ce92');
    ellipse(ctx, x + width * .75, y + height, width * .55, height * .42, '#8abb93');
    ellipse(ctx, x + width * .34, y + 39, 28, 8, '#f8fcf0');
    ellipse(ctx, x + width * .43, y + 34, 17, 9, '#f8fcf0');
    ctx.restore();
    ray(ctx, x + width / 2, y + 10, x + width / 2, y + height - 9, '#fff2d5', 6);
    ray(ctx, x + 10, y + height * .54, x + width - 10, y + height * .54, '#fff2d5', 6);
    box(ctx, x - 8, y + height - 8, width + 16, 13, 5, '#fff2d5');
  }

  function plant(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ellipse(ctx, 0, 0, 49, 10, '#7b54552b');
    shape(ctx, 'M-30 -52H30L22 -4Q0 6 -21 -4Z', '#cd796a', '#9f5b62');
    box(ctx, -34, -54, 68, 11, 5, '#e99a77');
    shape(ctx, 'M0 -55Q1 -85 -10 -119M0 -59Q-12 -82 -42 -89M2 -57Q18 -83 35 -108', null, '#567653', 4);
    shape(ctx, 'M-3 -80Q-43 -81 -53 -103Q-16 -108 -3 -80Z', '#73a880');
    shape(ctx, 'M-7 -100Q-36 -108 -18 -141Q5 -131 -7 -100Z', '#608d67');
    shape(ctx, 'M3 -82Q10 -120 48 -119Q39 -89 3 -82Z', '#98bb75');
    ctx.restore();
  }

  function wallFlags(ctx) {
    shape(ctx, 'M448 47Q642 137 827 51', null, '#9f6270', 3);
    const colors = ['#df777e', '#e2a448', '#8094b9', '#85ab82', '#a580ac'];
    for (let index = 0; index < colors.length; index += 1) {
      const x = 493 + index * 68;
      const y = 68 + Math.sin(index / 4 * Math.PI) * 15;
      shape(ctx, 'M' + x + ' ' + y + ' l48 2 -28 38Z', colors[index]);
    }
  }

  function rug(ctx, x, y, color) {
    ellipse(ctx, x, y + 7, 317, 66, '#724a572a');
    ellipse(ctx, x, y, 317, 66, color);
    ellipse(ctx, x, y, 293, 53, '#ffffff28', '#ffffff4d');
  }

  function toyBlock(ctx, x, y, rotation, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    shape(ctx, 'M-27 -17 -8 -33 43 -33 25 -17Z', color, '#7f59645a');
    box(ctx, -27, -17, 52, 45, 4, color, '#7f59645a');
    shape(ctx, 'M25 -16 43 -33 43 9 25 28Z', '#4c325230');
    box(ctx, -22, -12, 42, 5, 2, '#fff1d747');
    ctx.restore();
  }

  function ball(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ellipse(ctx, 0, 28, 34, 8, '#644e6139');
    ellipse(ctx, 0, 0, 35, 35, '#e78d67', '#a65c62');
    shape(ctx, 'M-33 2Q-2 -33 28 -19Q42 3 24 25Q9 2 -33 2Z', '#fde08e');
    shape(ctx, 'M-24 25Q0 -6 29 -19', null, '#ad6772', 3);
    ellipse(ctx, -11, -20, 9, 4, '#ffffff77');
    ctx.restore();
  }

  function childFace(ctx, feeling, skin, hair, taller = false) {
    if (taller) {
      ellipse(ctx, -58, -1, 28, 46, hair);
      ellipse(ctx, 58, -1, 28, 46, hair);
      ellipse(ctx, -58, 6, 12, 13, '#ecac77');
      ellipse(ctx, 58, 6, 12, 13, '#ecac77');
    }
    ellipse(ctx, -53, 8, 14, 17, skin, '#ac7569');
    ellipse(ctx, 53, 8, 14, 17, skin, '#ac7569');
    ellipse(ctx, 0, -4, 56, 62, hair);
    ellipse(ctx, 0, 3, 51, 53, skin, '#b47e6e');
    shape(ctx, 'M-52 3Q-61 -46 -18 -63Q20 -78 49 -47Q63 -31 49 -6Q43 -22 35 -36Q17 -17 -10 -14Q-4 -20 2 -31Q-20 -17 -45 -16L-49 5Z', hair);
    shape(ctx, 'M-37 -33Q-17 -56 16 -55', null, '#fff5df2b', 4);
    ellipse(ctx, -34, 25, 10, 6, '#e8807d88');
    ellipse(ctx, 34, 25, 10, 6, '#e8807d88');
    if (feeling === 'happy') {
      shape(ctx, 'M-33 7Q-24 -3 -15 7M14 7Q24 -3 33 7', null, ink, 4);
      shape(ctx, 'M-13 25Q0 31 13 25Q9 43 0 43Q-9 43 -13 25Z', '#aa5263', ink);
      shape(ctx, 'M-31 -4Q-22 -12 -14 -8M14 -8Q22 -12 31 -4', null, ink, 2);
    } else if (feeling === 'sad') {
      ellipse(ctx, -23, 10, 4.4, 5.8, ink);
      ellipse(ctx, 23, 10, 4.4, 5.8, ink);
      shape(ctx, 'M-33 0Q-25 -1 -16 -12M16 -12Q26 -1 33 0M-12 35Q0 24 12 35', null, ink, 3.4);
    } else if (feeling === 'worried') {
      ellipse(ctx, -23, 8, 5, 7, ink);
      ellipse(ctx, 23, 8, 5, 7, ink);
      shape(ctx, 'M-32 -5Q-26 -11 -17 -8M17 -8Q26 -11 32 -5', null, ink, 3);
      ellipse(ctx, 0, 33, 6, 7, '#b65b65', ink);
    } else {
      ellipse(ctx, -23, 9, 4.4, 5.5, ink);
      ellipse(ctx, 23, 9, 4.4, 5.5, ink);
      shape(ctx, 'M-10 28Q0 35 10 28', null, ink, 3);
    }
    shape(ctx, 'M-4 19Q0 22 4 19', null, '#b97b65', 2);
  }

  function child(ctx, x, ground, size, feeling, { friend = false, sway = 0, pose = 'rest' } = {}) {
    const skin = friend ? '#ba7f62' : '#f5bc91';
    const hair = friend ? '#523325' : '#53313e';
    const top = friend ? '#7aa58b' : '#d8806f';
    const lower = friend ? '#596889' : '#6f6596';
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(size, size);
    ellipse(ctx, 0, -2, 65, 11, '#7048552f');
    box(ctx, -34, -58, 27, 50, 7, lower, '#634b6a');
    box(ctx, 7, -58, 27, 50, 7, lower, '#634b6a');
    box(ctx, -45, -15, 39, 14, 7, '#fbebc8', '#957486');
    box(ctx, 6, -15, 39, 14, 7, '#fbebc8', '#957486');
    box(ctx, -14, -148, 28, 31, 9, skin, '#b47e6e');
    shape(ctx, 'M-27 -133Q0 -117 27 -133Q42 -121 46 -105L47 -63Q1 -48 -47 -63L-46 -105Q-42 -121 -27 -133Z', top, '#996579');
    box(ctx, 4, -99, 21, 20, 5, friend ? '#bbd1a0' : '#f0a88b');
    ctx.save();
    ctx.translate(-37, -113);
    ctx.rotate((pose === 'up' ? .95 : pose === 'together' ? -.43 : .24) + sway * .09);
    box(ctx, -11, -2, 22, 52, 11, top, '#996579');
    ellipse(ctx, 0, 49, 11, 14, skin, '#b47e6e');
    ctx.restore();
    ctx.save();
    ctx.translate(37, -108);
    ctx.rotate((pose === 'up' ? -2.05 : pose === 'together' ? .55 : -.31) + sway * .12);
    box(ctx, -11, -2, 22, 48, 11, top, '#996579');
    ellipse(ctx, 0, 47, 11, 14, skin, '#b47e6e');
    ctx.restore();
    ctx.translate(0, -185 + sway);
    ctx.rotate(pose === 'together' ? .085 : sway * .012);
    childFace(ctx, feeling, skin, hair, friend);
    ctx.restore();
  }

  function clue(ctx, x, y, radius) {
    const accent = '#925a95';
    ctx.save();
    ctx.setLineDash([8, 5]);
    ellipse(ctx, x, y, radius, radius * .82, '#ffe6ad26', accent);
    ctx.restore();
  }

  function emotions(ctx, setting, state, progress) {
    backdrop(ctx);
    windowScene(ctx, 59, 44, 235, 171);
    wallFlags(ctx);
    plant(ctx, 101, 361);
    rug(ctx, 516, 425, '#bd8cb2');
    if (setting === 0) {
      const drop = smooth(.04, .74, progress);
      toyBlock(ctx, 552, 414, -.04, '#df926b');
      toyBlock(ctx, 550 + 84 * drop, 376 + 58 * drop, .04 + .56 * drop, '#82ab9b');
      toyBlock(ctx, 550 + 169 * drop, 336 + 70 * drop, -.02 + .18 * drop, '#f2cd7c');
      toyBlock(ctx, 550 - 65 * drop, 297 + 144 * drop, .02 - .32 * drop, '#a081b4');
      if (state.done) child(ctx, 705, 418, .94, 'happy', { friend: true, pose: 'up' });
      child(ctx, 370, 437, 1.17, state.done ? 'neutral' : 'sad', { pose: state.done ? 'rest' : 'together', sway: Math.sin(Math.PI * progress) });
    } else if (setting === 1) {
      child(ctx, 632, 438, 1.07, 'happy', { friend: true, pose: 'up', sway: -4 * Math.sin(Math.PI * progress) });
      ball(ctx, 496 + 59 * Math.cos(Math.PI * progress), 408 - 44 * Math.sin(Math.PI * progress), 1.05);
      child(ctx, 370, 437, 1.17, 'happy', { pose: 'up', sway: -5 * Math.sin(Math.PI * progress) });
    } else {
      box(ctx, 524, 348, 19, 72, 6, '#8f6c86');
      box(ctx, 755, 348, 19, 72, 6, '#8f6c86');
      if (!state.done) ball(ctx, 546 + 154 * progress, 418, .88);
      box(ctx, 499, 333, 300, 27, 10, '#bc8c9a', '#906b82');
      box(ctx, 520, 284, 158, 51, 12, '#a0779f', '#795e86');
      child(ctx, 370, 437, 1.17, state.done ? 'neutral' : 'worried', { pose: 'together', sway: Math.sin(Math.PI * progress) });
      if (state.done) {
        child(ctx, 725, 420, .89, 'neutral', { friend: true, pose: 'up' });
        ball(ctx, 699 - 94 * progress, 424, .88);
      }
    }
    if (state.clue === 'face') clue(ctx, 370, 223, 63);
    if (state.clue === 'hands') {
      clue(ctx, 344, 359, 42);
      if (setting === 1) clue(ctx, 451, 341, 49);
    }
  }

  function snack(ctx, time) {
    backdrop(ctx, true);
    windowScene(ctx, 58, 52, 251, 167);
    plant(ctx, 104, 365);
    rug(ctx, 523, 427, '#a4c3aa');
    child(ctx, 365, 434, 1.17, 'neutral', { pose: 'up', sway: Math.sin(Math.PI * time) * 3 });
    box(ctx, 565, 309, 22, 112, 6, '#926558');
    box(ctx, 781, 309, 22, 112, 6, '#926558');
    box(ctx, 525, 289, 313, 43, 13, '#c68561', '#976b57');
    ellipse(ctx, 644, 289, 73, 19, '#fcf7de', '#c6987b');
    for (let index = 0; index < 3; index += 1) {
      ellipse(ctx, 599 + index * 36, 279, 21, 12, '#dea55d', '#a87155');
      ellipse(ctx, 603 + index * 36, 275, 8, 2.5, '#f7ce7c');
    }
    box(ctx, 748, 227, 49, 60, 8, '#77a4a3', '#548589');
    ellipse(ctx, 772, 226, 24, 8, '#a8cac0', '#548589');
    ellipse(ctx, 772, 226, 17, 4, '#648d8d');
    shape(ctx, 'M583 254Q668 205 726 260', null, '#fff6d5ab', 4);
  }

  function restroom(ctx) {
    backdrop(ctx, true);
    windowScene(ctx, 54, 48, 228, 166);
    box(ctx, 549, 96, 239, 285, 14, '#86adad', '#537e83');
    box(ctx, 571, 118, 196, 245, 8, '#a8cebf', '#719f9d');
    ellipse(ctx, 732, 250, 10, 10, '#dcc685', '#8b936b');
    shape(ctx, 'M459 340Q447 362 470 387L498 388Q512 372 523 345Z', '#fff9e8', '#7e9694');
    ellipse(ctx, 487, 340, 42, 14, '#f4fbeb', '#7e9694');
    ellipse(ctx, 487, 340, 28, 6, '#a8c5ba');
    box(ctx, 427, 282, 46, 61, 12, '#fcfff0', '#7e9694');
    child(ctx, 359, 431, 1.14, 'neutral', { pose: 'rest' });
    plant(ctx, 120, 399);
  }

  function sandpit(ctx, time) {
    box(ctx, 0, 0, 900, 500, 0, '#bde2d9');
    ellipse(ctx, 704, 83, 52, 52, '#f5d28a');
    ellipse(ctx, 135, 274, 420, 152, '#a6c282');
    ellipse(ctx, 637, 284, 516, 163, '#84af8a');
    box(ctx, 0, 280, 900, 220, 0, '#b8ca79');
    ellipse(ctx, 530, 412, 302, 64, '#977b67');
    ellipse(ctx, 530, 397, 302, 63, '#f0cc80', '#a58b6d');
    ellipse(ctx, 530, 394, 272, 48, '#efdc9c');
    for (let i = 0; i < 71; i += 1) {
      const x = 280 + (i * 47 % 490);
      const y = 366 + (i * 61 % 58);
      if ((x - 530) ** 2 / 272 ** 2 + (y - 394) ** 2 / 48 ** 2 < 1) ellipse(ctx, x, y, 2, 1, '#d3ab6f');
    }
    shape(ctx, 'M533 347H609L595 406Q575 421 547 407Z', '#d88760', '#ac6b55');
    ellipse(ctx, 571, 347, 38, 13, '#efaa77', '#ac6b55');
    shape(ctx, 'M539 354Q571 401 603 354', null, '#a26464', 4);
    ctx.save();
    ctx.translate(671, 398);
    ctx.rotate(-.49 + time * .07);
    box(ctx, -14, -57, 17, 78, 8, '#599682');
    box(ctx, -27, 3, 44, 31, 12, '#73b19c', '#599682');
    ctx.restore();
    child(ctx, 366, 417, 1.05, 'neutral', { pose: 'together' });
    for (let i = 0; i < 7; i += 1) ellipse(ctx, 351 + (i * 17 % 62), 338 + (i * 11 % 18), 2.5, 2.1, '#a17358');
  }

  function hand(ctx, x, y, rotation, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    shape(ctx, 'M-33 82V46Q-47 37 -57 21L-70 0Q-76 -13 -66 -19Q-57 -25 -45 -9L-38 4V-44Q-38 -57 -27 -58Q-17 -58 -16 -43V-20L-14 -64Q-13 -78 -2 -78Q9 -77 9 -64V-20L12 -55Q13 -66 23 -64Q34 -63 33 -51L31 -13L37 -34Q40 -46 49 -44Q58 -40 55 -27L48 20Q45 38 31 46V82Z', '#f6bc91', '#b37865', 3);
    shape(ctx, 'M-31 11Q-10 6 4 29M-15 0Q0 -5 24 -2', null, '#d69571', 2.3);
    ctx.restore();
  }

  function droplets(ctx, x, y, phase, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    for (let i = 0; i < 8; i += 1) {
      const at = (phase * 46 + i * 17) % 106;
      const side = (i * 13) % 34 - 17;
      ray(ctx, side, at, side + 1, at + 10, i % 3 ? '#74cbdf' : '#e2fffe', 3.7);
    }
    ctx.restore();
  }

  function bubbles(ctx, x, y, phase, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    for (let i = 0; i < 15; i += 1) {
      const x = i * 29 % 127 - 62;
      const y = (i * 17 + phase * 18) % 123 - 60;
      const size = 7 + i * 7 % 14;
      ellipse(ctx, x, y, size, size, i % 2 ? '#e4fff0c7' : '#e9efffdb', '#82bbb6');
      ellipse(ctx, x - size * .24, y - size * .31, size * .23, size * .19, '#ffffff');
    }
    ctx.restore();
  }

  function soap(ctx, x, y) {
    box(ctx, x - 36, y - 30, 72, 25, 10, '#ebaa94', '#bc796e');
    ellipse(ctx, x, y - 27, 35, 9, '#f3b9a2', '#bc796e');
    box(ctx, x - 13, y - 32, 24, 3, 1.5, '#ffe5ca');
  }

  function sink(ctx, step, phase) {
    backdrop(ctx, true);
    windowScene(ctx, 46, 55, 218, 162);
    for (let i = 0; i < 8; i += 1) {
      for (let j = 0; j < 3; j += 1) box(ctx, 332 + i * 67, 61 + j * 63, 63, 59, 7, (i + j) % 3 ? '#cce3ce' : '#b6d7cc');
    }
    box(ctx, 302, 322, 478, 142, 22, '#91c1ab', '#608f82');
    box(ctx, 332, 365, 189, 75, 12, '#a9cead', '#669b89');
    box(ctx, 561, 365, 189, 75, 12, '#a9cead', '#669b89');
    box(ctx, 481, 393, 20, 6, 3, '#719c8f');
    box(ctx, 578, 393, 20, 6, 3, '#719c8f');
    ellipse(ctx, 542, 323, 251, 58, '#e6ead3', '#638e86');
    ellipse(ctx, 534, 317, 175, 40, '#8db6ad', '#698d86');
    ellipse(ctx, 534, 320, 157, 33, '#a8cec3');
    ellipse(ctx, 533, 341, 22, 7, '#719b8f');
    shape(ctx, 'M552 291V177Q552 139 510 139Q471 139 471 177V205', null, '#789e9d', 27);
    shape(ctx, 'M549 286V175Q549 139 508 139Q472 139 472 174V205', null, '#cae2d4', 17);
    box(ctx, 456, 199, 28, 13, 5, '#8aad9f', '#5c857b');
    box(ctx, 580, 268, 48, 17, 7, '#8bab9f', '#6b8f85');
    box(ctx, 683, 271, 101, 33, 10, '#c5d9b8', '#9fbb97');
    soap(ctx, 731, 296);
    if (step === 'wet' || step === 'rinse') droplets(ctx, 471, 218, phase);
    if (step === 'ready') {
      plant(ctx, 154, 400);
      return;
    }
    const scrub = step === 'scrub' ? Math.sin(phase * 6.5) * 10 : 0;
    hand(ctx, 431 + scrub, 348, -.57, 1.17);
    hand(ctx, 552 - scrub, 345, .65, 1.15);
    if (step === 'scrub' || step === 'wet') bubbles(ctx, 492, 305, phase, .81);
    if (step === 'dry') {
      shape(ctx, 'M443 312Q507 289 594 317L582 402Q530 389 459 402Z', '#f3e2ac', '#bea477', 3);
      shape(ctx, 'M459 330Q533 318 579 334M465 343Q520 329 575 346', null, '#dbc594', 3);
    }
    plant(ctx, 146, 400);
  }

  function paint(canvas, lesson, scene, state, progress, clock = 0) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(canvas.width / 900, 0, 0, canvas.height / 500, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (lesson === 'emotions') emotions(ctx, scene, state, progress);
    else if (scene === 0) snack(ctx, progress);
    else if (scene === 1) restroom(ctx);
    else if (scene === 2) sandpit(ctx, progress);
    else sink(ctx, scene === 3 ? 'dry' : state.step, clock);
  }

  function icon(canvas, style) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ellipse(ctx, 28, 28, 26, 26, '#f5eedc');
    if (['happy', 'sad', 'worried'].includes(style)) {
      ctx.translate(28, 28);
      ctx.scale(.39, .39);
      childFace(ctx, style, '#f5bc91', '#53313e');
    } else if (style === 'wet') {
      ctx.translate(28, 39);
      ctx.scale(.56, .64);
      soap(ctx, 0, 0);
    } else if (style === 'scrub') {
      bubbles(ctx, 29, 28, 0, .32);
    } else if (style === 'rinse') {
      droplets(ctx, 28, 7, 0, .39);
    } else {
      box(ctx, 9, 16, 38, 27, 5, '#ebd8a3', '#a78e70');
      shape(ctx, 'M15 23H41M15 31H38', null, '#c5a787', 2);
    }
  }

  window.WeduKidsScenes = Object.freeze({ paint, icon });
})();
