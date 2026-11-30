(() => {
  "use strict";

  const widthOfScene = 960;
  const heightOfScene = 520;
  const readingViews = {
    fog: { x: 477, y: 261, zoom: 1.07, fog: 1 },
    supplies: { x: 439, y: 337, zoom: 1.29, fog: 0.51 },
    decision: { x: 686, y: 223, zoom: 1.25, fog: 0.89 },
    result: { x: 450, y: 274, zoom: 1.02, fog: 0.42 }
  };

  function polygon(ctx, points, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function gradient(ctx, line, stops) {
    const paint = ctx.createLinearGradient(...line);
    for (const [offset, color] of stops) paint.addColorStop(offset, color);
    return paint;
  }

  function sample(i) {
    const value = Math.sin(i * 127.1 + 28.7) * 43758.5453;
    return value - Math.floor(value);
  }

  function ridge(ctx, heights, bottom, fill) {
    const points = heights.map((y, i) => [i * widthOfScene / (heights.length - 1), y]);
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      const [nextX, nextY] = points[i + 1];
      ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    }
    ctx.lineTo(...points.at(-1));
    ctx.lineTo(widthOfScene, bottom);
    ctx.lineTo(0, bottom);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function softEllipse(ctx, x, y, rx, ry, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    paint.addColorStop(0, color);
    paint.addColorStop(1, "transparent");
    ctx.fillStyle = paint;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function pine(ctx, x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    polygon(ctx, [[-2, 0], [-1, -35], [1, -35], [2, 0]], color);
    polygon(ctx, [[-10, -9], [-6, -16], [-9, -15], [-3, -25], [-4, -24], [0, -34], [2, -25], [5, -25], [8, -15], [5, -17], [12, -8]], color);
    ctx.restore();
  }

  function lamp(ctx, x, y, intensity = 1) {
    ctx.save();
    ctx.globalAlpha *= intensity;
    softEllipse(ctx, x, y, 15, 13, "#fec66a81");
    ctx.fillStyle = "#ffe8a7";
    ctx.fillRect(x - 1.7, y - 2.2, 3.4, 4.4);
    ctx.restore();
  }

  function watchtower(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const timber = "#2b4146";
    ctx.fillStyle = timber;
    ctx.fillRect(-23, -44, 6, 49);
    ctx.fillRect(16, -44, 5, 47);
    polygon(ctx, [[-23, 2], [17, -36], [23, -36], [-17, 2]], timber);
    polygon(ctx, [[-19, -40], [24, 3], [17, 4], [-22, -34]], timber);
    ctx.fillStyle = "#32484b";
    ctx.fillRect(-27, -57, 54, 22);
    ctx.fillStyle = "#3b5659";
    ctx.fillRect(-33, -38, 62, 6);
    ctx.fillStyle = "#162f36";
    ctx.fillRect(-13, -54, 12, 16);
    ctx.fillRect(6, -54, 10, 16);
    polygon(ctx, [[-41, -59], [-28, -65], [-16, -80], [14, -80], [27, -65], [39, -58], [10, -60]], "#253b3e", "#72807a", 1.15);
    ctx.strokeStyle = "#87918a66";
    ctx.lineWidth = 1;
    for (let n = -3; n <= 3; n++) {
      ctx.beginPath();
      ctx.moveTo(n * 4.4, -78);
      ctx.quadraticCurveTo(n * 6, -66, n * 9, -61);
      ctx.stroke();
    }
    lamp(ctx, -6, -47);
    lamp(ctx, 11, -47, 0.75);
    ctx.restore();
  }

  function shore(ctx) {
    const coast = [[555, 235], [623, 221], [674, 223], [707, 210], [775, 204], [820, 198], [856, 201], [907, 188], [960, 181], [960, 273], [907, 265], [855, 268], [800, 254], [731, 257], [658, 247], [594, 249]];
    polygon(ctx, coast, gradient(ctx, [710, 193, 710, 273], [[0, "#34535a"], [1, "#102d35"]]));
    polygon(ctx, coast.slice(7, 10).concat([[960, 260], [899, 256], [841, 247], [814, 233]]), "#52706870");
    for (let i = 0; i < 31; i++) {
      const x = 783 + sample(i + 2) * 188;
      const y = 207 + sample(i + 300) * 28 - (x - 783) * 0.137;
      pine(ctx, x, y, 0.35 + sample(i + 70) * 0.52, i % 2 === 0 ? "#2a4a4e" : "#385958");
    }
    for (let i = 0; i < 18; i++) {
      const x = 665 + i * 8.4;
      const y = 242 - i * 0.63;
      ctx.fillStyle = "#354b43";
      ctx.fillRect(x, y - 16, 2.5, 16.5);
      ctx.strokeStyle = "#78908666";
      ctx.lineWidth = 0.55;
      ctx.strokeRect(x, y - 15, 2.5, 14);
    }
    watchtower(ctx, 742, 219, 1.14);
    watchtower(ctx, 857, 215, 0.76);
    for (let i = 0; i < 8; i++) lamp(ctx, 670 + i * 15.7, 235 - i * 0.82, 0.47);
  }

  function reeds(ctx, x, y, style, seed) {
    const [dark, light, string] = style;
    ctx.save();
    ctx.translate(x, y);
    polygon(ctx, [[-9, 24], [-8, 0], [-6, -8], [-3, -1], [-2, -14], [0, -7], [2, -12], [3, -5], [7, -11], [8, -4], [10, 21]], dark);
    for (let i = 0; i < 13; i++) {
      const dx = -9 + sample(seed + i * 3) * 19;
      ctx.beginPath();
      ctx.moveTo(dx * 0.77, 21 + sample(seed + i + 34) * 4);
      ctx.quadraticCurveTo(dx + 1, 3, dx, -2 - sample(seed + i + 4) * 11);
      ctx.strokeStyle = i % 2 === 0 ? light : dark;
      ctx.lineWidth = i % 3 === 0 ? 0.82 : 0.46;
      ctx.stroke();
    }
    ctx.fillStyle = string;
    ctx.fillRect(-9, 10, 19, 2.5);
    ctx.restore();
  }

  function vessel(ctx, x, y, scale, alpha, focus = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    softEllipse(ctx, 4, 30, 126, 15, "#091a246c");
    const reflection = gradient(ctx, [-110, 30, 120, 30], [[0, "#85acac00"], [0.38, "#85acac5c"], [0.7, "#85acac68"], [1, "#85acac00"]]);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-114 - i * 11, 25 + i * 5);
      ctx.bezierCurveTo(-36, 35 + i * 8, 73, 22 + i * 10, 116 - i * 4, 26 + i * 7);
      ctx.strokeStyle = reflection;
      ctx.lineWidth = i === 0 ? 2 : 1.1;
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      reeds(ctx, -72 + i * 12.3, -22 - i * 0.33, ["#625943", "#b9a475", "#4b493c"], i * 41);
    }
    ctx.beginPath();
    ctx.moveTo(-116, 6);
    ctx.quadraticCurveTo(-65, 0, 91, -4);
    ctx.quadraticCurveTo(107, -8, 123, -16);
    ctx.quadraticCurveTo(117, 2, 94, 18);
    ctx.quadraticCurveTo(42, 30, -79, 25);
    ctx.quadraticCurveTo(-104, 21, -116, 6);
    ctx.fillStyle = gradient(ctx, [0, -5, 0, 30], [[0, "#916753"], [0.42, "#594033"], [1, "#211f21"]]);
    ctx.fill();
    ctx.strokeStyle = "#c693655d";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-108, 11);
    ctx.quadraticCurveTo(-39, 16, 91, 7);
    ctx.quadraticCurveTo(106, 2, 115, -4);
    ctx.strokeStyle = "#ae8667";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-101, 18);
    ctx.quadraticCurveTo(-36, 26, 97, 15);
    ctx.strokeStyle = "#c4956760";
    ctx.stroke();

    polygon(ctx, [[-102, 4], [-57, -10], [95, -11], [113, -9], [82, 2], [-70, 11]], "#806d4f");
    for (let n = -3; n < 9; n++) {
      const lx = n * 16.5;
      ctx.beginPath();
      ctx.moveTo(lx - 8, 6);
      ctx.lineTo(lx + 8, -5);
      ctx.strokeStyle = "#3d38326c";
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    ctx.fillStyle = "#362d29";
    ctx.fillRect(-32, -18, 55, 17);
    polygon(ctx, [[-41, -16], [-27, -32], [17, -34], [31, -18], [21, -19]], "#41676d", "#9cafa197");
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      ctx.moveTo(-26 + i * 4.2, -30.5);
      ctx.lineTo(-37 + i * 6, -17.5);
      ctx.strokeStyle = "#91afb287";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    for (let i = 0; i < 11; i++) {
      const shade = i % 3 === 0 ? ["#7e6749", "#dcc58b", "#4c4036"] : ["#977647", "#d9b879", "#614a31"];
      reeds(ctx, -67 + i * 12.7, -17 - i * 0.18, shade, 912 + i * 29);
    }
    const rail = focus ? "#edbb6d" : "#b9956d";
    ctx.strokeStyle = rail;
    ctx.beginPath();
    ctx.moveTo(-89, 0);
    ctx.lineTo(80, -5);
    ctx.stroke();
    ctx.lineWidth = 1.05;
    for (let i = 0; i < 9; i++) {
      const px = -89 + i * 21;
      ctx.beginPath();
      ctx.moveTo(px, 8 - i * 0.68);
      ctx.lineTo(px, -7 - i * 0.68);
      ctx.stroke();
    }
    ctx.strokeStyle = "#493a30";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(74, -5);
    ctx.lineTo(74, -34);
    ctx.lineTo(82, -34);
    ctx.lineTo(82, -29);
    ctx.stroke();
    lamp(ctx, 82, -26);
    ctx.restore();
  }

  function landscape(ctx, view, focus) {
    ctx.fillStyle = gradient(ctx, [0, -40, 0, 265], [[0, "#294554"], [0.49, "#668487"], [0.78, "#9caaa2"], [1, "#70a0a4"]]);
    ctx.fillRect(-350, -400, 1660, 1200);

    const sunX = 276;
    const sunY = 141;
    softEllipse(ctx, sunX, sunY, 233, 111, focus === "result" ? "#f7d69ac5" : "#edcfad96");
    softEllipse(ctx, sunX, sunY + 3, 84, 48, "#fce2af94");
    ctx.fillStyle = "#f8ddaaa6";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 18, 0, Math.PI * 2);
    ctx.fill();

    ridge(ctx, [149, 131, 157, 129, 117, 147, 157, 152, 169, 140, 124, 154, 143, 119, 136, 169], 250, "#738e91");
    ridge(ctx, [170, 146, 139, 174, 184, 178, 192, 169, 181, 182, 166, 193, 178, 151, 171, 199], 254, "#617e82");
    ridge(ctx, [181, 162, 169, 189, 202, 198, 209, 195, 191, 197, 179, 206, 185, 173, 184, 166], 251, "#577075");
    for (let i = 0; i < 6; i++) {
      const x = 155 + i * 149;
      softEllipse(ctx, x, 197 + (i % 2) * 14, 228, 34 + (i % 3) * 7, "#c9d3cc47");
    }

    ctx.fillStyle = gradient(ctx, [0, 221, 0, 550], [[0, "#779398"], [0.45, "#3c6670"], [1, "#193b4b"]]);
    ctx.fillRect(-350, 222, 1660, 580);
    softEllipse(ctx, sunX, 284, 178, 122, "#e4c8a04f");
    for (let i = 0; i < 340; i++) {
      const distance = sample(i * 2 + 189) ** 1.65;
      const y = 223 + distance * 309;
      const x = sample(i + 60) * 986 - 13;
      const span = (10 + sample(i * 7 + 400) * 52) * (0.26 + distance);
      const warm = Math.abs(x - sunX + 50 * distance) < 58 + distance * 73;
      ctx.strokeStyle = warm ? "rgba(248,216,160,.17)" : i % 3 === 0 ? "rgba(173,214,215,.13)" : "rgba(23,55,67,.24)";
      ctx.lineWidth = 0.38 + distance * 0.75;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + span * 0.55, y - distance * 2, x + span, y - 0.5);
      ctx.stroke();
    }
    shore(ctx);
    vessel(ctx, 226, 267, 0.35, 0.47);
    vessel(ctx, 304, 298, 0.59, 0.76);
    vessel(ctx, 657, 299, 0.56, 0.79);
    vessel(ctx, 792, 319, 0.63, 0.76);
    vessel(ctx, 184, 374, 0.8, 0.82);
    vessel(ctx, 445, 362, focus === "supplies" ? 1.16 : 1.1, 1, focus === "supplies");

    ctx.save();
    ctx.globalAlpha = view.fog;
    softEllipse(ctx, 637, 257, 438, 70, "#cedad6b9");
    softEllipse(ctx, 134, 220, 265, 58, "#d4e1db93");
    softEllipse(ctx, 910, 305, 535, 73, "#b2cdd098");
    softEllipse(ctx, 225, 307, 475, 47, "#d9e3d7a8");
    softEllipse(ctx, 150, 426, 324, 49, "#a5c5c543");
    softEllipse(ctx, 681, 472, 480, 43, "#a0c6cd64");
    ctx.restore();
    if (focus === "decision") {
      lamp(ctx, 735.2, 166, 0.92);
      lamp(ctx, 754.5, 166, 0.72);
    }

    const darkEdges = ctx.createRadialGradient(457, 239, 190, 457, 239, 615);
    darkEdges.addColorStop(0, "transparent");
    darkEdges.addColorStop(1, "#091f2e98");
    ctx.fillStyle = darkEdges;
    ctx.fillRect(-260, -220, 1500, 1000);
    for (let i = 0; i < 1050; i++) {
      const x = sample(i + 2) * widthOfScene;
      const y = sample(i * 3 + 97) * heightOfScene;
      const size = 0.3 + sample(i * 5 + 63) * 0.82;
      ctx.fillStyle = i % 2 === 0 ? "#e7dfba38" : "#142e3d3b";
      ctx.fillRect(x, y, size, size);
    }
  }

  function draw(ctx, { width, height, evidenceId }) {
    const view = readingViews[evidenceId] || { x: 470, y: 260, zoom: 1, fog: 0.72 };
    const scale = Math.max(width / widthOfScene, height / heightOfScene) * view.zoom;
    const centerX = Math.min(Math.max(view.x, width / scale / 2), widthOfScene - width / scale / 2);
    const centerY = Math.min(Math.max(view.y, height / scale / 2), heightOfScene - height / scale / 2);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-centerX, -centerY);
    landscape(ctx, view, evidenceId);
    ctx.restore();
  }

  window.WeduReadingLesson = {
    lesson: "草船借箭",
    context: "小学五年级下册·语文",
    title: "雾大，就一定借得到箭吗？",
    statement: "周瑜限期要箭。诸葛亮趁着大雾借箭而归，哪些线索能解释他的成功？课文据《三国演义》改编，下面的短引出自原著。",
    theme: "boat",
    quoteSource: "《三国演义》第四十六回（简体短引）",
    sources: [
      { label: "统编教材教学要点｜人民教育出版社", url: "https://www.pep.com.cn/xw/zt/hd/zjywjytbskjc/201905/t20190516_1938274.html" },
      { label: "《三国演义》第四十六回", url: "https://zh.wikisource.org/zh-hans/三國演義/第046回" }
    ],
    prediction: {
      prompt: "小安说：“只要遇到大雾，诸葛亮就借得到箭。”你同意吗？先说说自己的理由。",
      options: [
        { id: "fog-enough", text: "同意，有大雾就够了。" },
        { id: "more-than-fog", text: "还要有别的条件。" },
        { id: "not-sure", text: "暂时拿不准，想再找证据。" }
      ],
      placeholder: "我现在这样想，因为……"
    },
    evidence: {
      prompt: "点开原著线索，把能解释借箭成功的线索留下来。注意区分事情为何发生和后来发生了什么。",
      items: [
        {
          id: "fog",
          title: "江上浓雾",
          quote: "对面不相见",
          observation: "江面雾重，彼此看不清。",
          thinking: "雾遮住了船上的情形。曹操能听到动静，但看不清虚实。",
          sceneCaption: "江面和远岸都被浓雾遮住。"
        },
        {
          id: "supplies",
          title: "鲁肃备船",
          quote: "尽皆齐备",
          observation: "鲁肃照诸葛亮的要求，提前备好了船和草束。",
          thinking: "有了船上的草束，射来的箭才有地方留住。草束的作用和大雾不同。",
          sceneCaption: "拉近看船。两边绑着成排的草束。"
        },
        {
          id: "decision",
          title: "曹操判断",
          quote: "必有埋伏",
          observation: "曹操怀疑江上有埋伏，决定让弓弩手放箭。",
          thinking: "这是曹操面对不明情况作出的决定。只有大雾，不能推出他一定会这样做。",
          sceneCaption: "把注意力转向江岸。曹操在这里听到动静、作出判断。"
        },
        {
          id: "result",
          title: "船载箭归",
          quote: "排满箭枝",
          observation: "船上草束插满箭，诸葛亮回营交箭。",
          thinking: "这条线索能说明借到了箭。解释为什么借得到，还要回头找天气、准备和人物判断。",
          sceneCaption: "天色渐亮，诸葛亮带着借来的箭回营。"
        }
      ],
      requiredGroups: [
        { ids: ["fog"], hint: "补上环境线索。曹操为什么看不清船上的情况？" },
        { ids: ["supplies"], hint: "补上事先准备。箭射来以后，什么能把它们留住？" },
        { ids: ["decision"], hint: "补上人物判断。曹操看不清时，做了什么决定？" }
      ],
      solution: "起因是周瑜限期要箭；经过中，雾遮住船、曹操疑有埋伏而下令放箭、草束接住射来的箭；结果是诸葛亮交了箭。解释成功要把经过中的三条线索连起来。"
    },
    writing: {
      prompt: "回到小安的说法。用两三句话解释，大雾、准备和曹操的判断是怎样一起让借箭成功的。",
      placeholder: "雾让……，曹操因此……；鲁肃提前……，所以……",
      model: "大雾让曹操看不清江上情况。曹操担心有埋伏，便下令放箭。鲁肃提前备妥了船和草束，射来的箭能留在草束上，诸葛亮才借到了箭。",
      criteria: [
        "指出大雾造成看不清，交代曹操据此作出的反应。",
        "说清鲁肃准备了什么，以及草束为何能帮助借箭。",
        "把几条线索连成解释，回答开头“大雾够不够”的问题。"
      ]
    },
    transfer: {
      passage: "美术课上，老师打开风扇。靠窗一组的纸风车大多转了起来，两只纸风车在同一阵风里却一直不动。小宇检查后发现，固定转轴的纸扣压得太紧。他稍稍松开纸扣，两只纸风车这才转起来。",
      question: "小宇说：“有风，纸风车就一定能转。”读完这个新故事，哪种解释更符合文中的经过？",
      options: [
        { id: "wind", text: "有风就够了，只是那两只转得稍晚。", feedback: "回看同一阵风里其他纸风车已经转动时，那两只有什么表现。" },
        { id: "wind-and-axle", text: "有风，还要转轴能活动。", feedback: "风提供动力，松开纸扣后转轴能动。你把两个条件连起来了。" },
        { id: "axle", text: "只要松开纸扣，没有风也会转。", feedback: "故事中的风扇一直开着。从这段材料还不能推断无风时怎样。" }
      ],
      correct: "wind-and-axle",
      evidence: [
        { id: "where", text: "这组纸风车摆在靠窗的位置。", feedback: "这交代了地点，但没有比较两只风车前后的变化。" },
        { id: "class", text: "美术课上，老师打开风扇。", feedback: "这里有风的信息。再找一条同时交代相同条件和变化的线索。" },
        { id: "comparison", text: "同一阵风里两只不转，松开纸扣后才转。", feedback: "风没变，纸扣松紧变了，风车也从不转变成转。这条最能支持你的解释。" }
      ],
      correctEvidence: "comparison",
      closing: "读一个故事的经过，可以先圈出环境、准备和人物行动，再问每一条怎样影响结果。"
    },
    draw
  };
})();
