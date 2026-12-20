/* 五行幸運色判斷引擎
   － 全部在瀏覽器計算，生日與時辰不會上傳
   － 所有數值都在 DEFAULT 裡，後台「五行設定」存的值會覆蓋這裡
   需要先載入 lib/lunar.js（節氣曆法） */
(function (root) {
  "use strict";
  const EL = ["木", "火", "土", "金", "水"];
  const GAN_EL = { 甲: "木", 乙: "木", 丙: "火", 丁: "火", 戊: "土", 己: "土", 庚: "金", 辛: "金", 壬: "水", 癸: "水" };
  const ZHI_EL = { 寅: "木", 卯: "木", 巳: "火", 午: "火", 辰: "土", 丑: "土", 戌: "土", 未: "土", 申: "金", 酉: "金", 亥: "水", 子: "水" };
  const HIDE = { 子: ["癸"], 丑: ["己", "癸", "辛"], 寅: ["甲", "丙", "戊"], 卯: ["乙"], 辰: ["戊", "乙", "癸"], 巳: ["丙", "庚", "戊"], 午: ["丁", "己"], 未: ["己", "丁", "乙"], 申: ["庚", "壬", "戊"], 酉: ["辛"], 戌: ["戊", "辛", "丁"], 亥: ["壬", "甲"] };
  const SEASON = { 寅: "春", 卯: "春", 辰: "春", 巳: "夏", 午: "夏", 未: "夏", 申: "秋", 酉: "秋", 戌: "秋", 亥: "冬", 子: "冬", 丑: "冬" };
  const gen = e => EL[(EL.indexOf(e) + 1) % 5];      // 我生
  const ctrl = e => EL[(EL.indexOf(e) + 2) % 5];     // 我剋
  const mother = e => EL[(EL.indexOf(e) + 4) % 5];   // 生我
  const killer = e => EL[(EL.indexOf(e) + 3) % 5];   // 剋我

  const DEFAULT = {
    weights: { natal: 5, year: 3, month: 2 },                 // 本命：流年：流月
    natalScore: { yong: 1, xi: 0.6, ji: -0.8 },               // 用神、喜神、忌神的基本分
    strength: { stem: 10, branch: 10, monthMul: 3, hide: [1, 0.5, 0.3] }, // 天干分、地支分、月令倍數、藏干本氣/中氣/餘氣
    thresholds: { congStrong: 0.8, congWeak: 0.15, neutral: 0.04, strictRoot: 1 }, // 從強、從弱、中和範圍（日主力量比例）；strictRoot=1：地支本氣有根就不算從格
    tiaohou: { need: 0.12, bonus: 1, warmAlt: "土", coolAlt: "金" },       // 調候：寒（燥）局裡火（水）低於這個比例就要補
    fees: { color: 200 },                                                  // 五行色系設計費（一律同價）
    seasonStyles: { 春: ["暈染", "小飾品/貼紙"], 夏: ["漸層", "鏡面銀"], 秋: ["貓眼", "格紋"], 冬: ["貓眼", "小飾品/貼紙"] },
    report: {                                                              // 五行報告的白話說明（後台可改）
      stems: {
        甲: "甲木像一棵挺拔的大樹，正直、有原則，喜歡一步一步往上長。",
        乙: "乙木像花草和藤蔓，柔軟又有韌性，很會適應環境。",
        丙: "丙火像太陽，熱情大方，走到哪裡都帶來光。",
        丁: "丁火像溫暖的燭光，細膩體貼，很會照顧身邊的人。",
        戊: "戊土像一座高山，穩重可靠，讓人很有安全感。",
        己: "己土像田園，包容溫和，默默孕育身邊的一切。",
        庚: "庚金像一把寶劍，果斷有魄力，做事乾脆俐落。",
        辛: "辛金像精緻的珠寶，敏感細膩，對美很有自己的品味。",
        壬: "壬水像大海，聰明開闊，思路靈活又大器。",
        癸: "癸水像雨露，溫柔細膩，直覺特別準。"
      },
      patterns: {
        身強: "你的力量比較充足，像根扎得很深的大樹，有主見、行動力強。能量太滿的時候，需要找地方發揮、讓它流動出去，運勢才會順。",
        中和偏強: "你的五行很接近平衡，只是自己的力量稍微多一點。整體很穩定，適度把能量發揮出去就很好。",
        中和偏弱: "你的五行很接近平衡，只是自己的力量稍微少一點。多給自己一點支持，就會很穩。",
        身弱: "你的力量比較細膩，像需要陽光和水分照顧的花。你很會體貼別人、感受力強，但也比較容易累，所以要多補充支持自己的能量。",
        從強: "你命盤裡幫你的力量非常多，形成一股很強的氣勢。這種格局不用壓制，順著這股力量走反而最好。",
        從財: "你命盤裡「財」的力量特別強，日主選擇順著它走。不用硬補自己，跟著這股務實、會經營的力量走，就是最順的方向。",
        從殺: "你命盤裡「壓力與規範」的力量特別強，日主選擇順著它走。不用硬補自己，接受挑戰、順勢而為，反而會越走越好。",
        從兒: "你命盤裡「才華與表達」的力量特別強，日主選擇順著它走。不用硬補自己，盡情發揮創意和表達，就是最順的方向。"
      },
      nature: {
        木: "成長、溫柔、有計畫，像樹一樣慢慢往上長",
        火: "熱情、表達、行動力，像陽光一樣溫暖",
        土: "穩定、包容、值得信任，像大地一樣讓人安心",
        金: "果斷、有條理、精緻，像金屬一樣清晰有光",
        水: "智慧、靈活、沉靜，像水一樣柔軟又有力量"
      },
      climate: {
        寒: "你出生在寒冷的季節，命盤偏冷，需要一點{el}來暖一暖、調和一下。",
        燥: "你出生在炎熱的季節，命盤偏燥，需要一點{el}來滋潤、讓它平衡。"
      }
    },
    seasonText: {
      春: "春天的指尖，適合一點輕盈的花開感。",
      夏: "夏天的指尖，適合清透又閃閃發亮的光。",
      秋: "秋天的指尖，適合溫柔沉穩的光澤。",
      冬: "冬天的指尖，適合一點微光和溫度。"
    },
    elements: {
      木: {
        colors: [
          { name: "森林綠光", hex: "#2f5a46", material: "C049 墨綠金閃貓眼", booking: "綠色" },
          { name: "橄欖晨光", hex: "#7c7a3c", material: "CN04 橄欖綠黃閃", booking: "綠色" },
          { name: "湖水青綠", hex: "#2f6e72", material: "M21 藍綠貓眼", booking: "綠色" }
        ],
        main: "這個月很適合森林般的綠色，像新芽慢慢長大，讓你多一點向前走的力量。",
        accent: "再帶一點綠意點綴，讓好運像小樹苗一樣悄悄長出來。",
        avoid: "這個月先讓綠色休息一下，指尖留給其他顏色吧。"
      },
      火: {
        colors: [
          { name: "莓果酒紅", hex: "#6e1f2e", material: "C034 酒紅貓眼", booking: "紅色" },
          { name: "玫瑰紅光", hex: "#a8283a", material: "C033 紅色貓眼", booking: "紅色" },
          { name: "薰衣草紫", hex: "#a99ad0", material: "04 紫仙喵喵", booking: "紫色" },
          { name: "甜心芭比粉", hex: "#e58fb0", material: "芭比粉", booking: "粉色" }
        ],
        main: "這個月很適合溫暖的紅粉色調，像小小的火光，幫你點亮好心情。",
        accent: "再加一點暖暖的紅粉點綴，讓整體多一份溫度和自信。",
        avoid: "這個月先把熱烈的大紅放一旁，下次再讓它登場吧。"
      },
      土: {
        colors: [
          { name: "香檳奶茶", hex: "#cdb39a", material: "C029 裸香檳貓眼", booking: "淺咖色" },
          { name: "琥珀暖陽", hex: "#a8662e", material: "C019 琥珀棕貓眼", booking: "紅咖色" },
          { name: "古銅微光", hex: "#7a5537", material: "C054 古銅閃貓眼", booking: "深咖/可可色" }
        ],
        main: "這個月很適合溫柔的大地色，像午後的奶茶，讓你穩穩的、很安心。",
        accent: "再帶一點奶茶色點綴，讓整體更溫柔耐看。",
        avoid: "這個月先少用厚重的大地色，讓指尖輕盈一點。"
      },
      金: {
        colors: [
          { name: "珍珠白光", hex: "#f1ede6", material: "白貓眼／珍珠膠", booking: "銀色/白色" },
          { name: "月光銀", hex: "#c7c9cf", material: "銀鱗／CN01 灰銀", booking: "銀色/白色" },
          { name: "香檳金光", hex: "#d8c08a", material: "花校長香檳系", booking: "金色/香檳色" }
        ],
        main: "這個月很適合珍珠般的白與月光銀，乾淨又有光，幫你把思緒整理得清清楚楚。",
        accent: "再點綴一點銀白微光，讓指尖多一份精緻感。",
        avoid: "這個月先少一點銀白金屬感，換個溫柔的顏色陪你。"
      },
      水: {
        colors: [
          { name: "深夜海藍", hex: "#1f2b4d", material: "C047 深藍貓眼", booking: "藍色" },
          { name: "霧光灰藍", hex: "#8a9bb0", material: "C048 霧灰藍貓眼", booking: "藍色" },
          { name: "星夜黑", hex: "#23252b", material: "C20 黑貓眼", booking: "黑色" }
        ],
        main: "這個月很適合沉靜的藍色調，像深夜的海，幫你把心慢慢安定下來。",
        accent: "再帶一點藍色微光，像水波一樣，讓整體更有靈氣。",
        avoid: "這個月先讓深藍和黑色休息一下，換點明亮的顏色。"
      }
    }
  };

  // 深層合併：後台存的設定蓋過預設，沒設定到的維持預設
  function merge(base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? over.slice() : base.slice();
    if (base && typeof base === "object") {
      const o = {};
      for (const k of Object.keys(base)) o[k] = merge(base[k], over && typeof over === "object" ? over[k] : undefined);
      if (over && typeof over === "object") for (const k of Object.keys(over)) if (!(k in o)) o[k] = over[k];
      return o;
    }
    return over === undefined || over === null || over === "" || (typeof base === "number" && !isFinite(+over)) ? base : (typeof base === "number" ? +over : over);
  }

  function taipeiNow(now) {
    const t = new Date((now ? now.getTime() : Date.now()) + 8 * 3600e3);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() };
  }

  /** input: { y, m, d, hour (0-23 或 null), minute } */
  function analyze(input, cfgIn, now) {
    const cfg = merge(DEFAULT, cfgIn || {});
    const L = root.Solar || (typeof require === "function" ? require("./lib/lunar.js").Solar : null);
    const hasTime = input.hour !== null && input.hour !== undefined && input.hour !== "";
    const ec = L.fromYmdHms(+input.y, +input.m, +input.d, hasTime ? +input.hour : 12, hasTime ? +(input.minute || 0) : 0, 0).getLunar().getEightChar();
    const P = { year: ec.getYear(), month: ec.getMonth(), day: ec.getDay(), time: hasTime ? ec.getTime() : "" };
    const dm = P.day[0], D = GAN_EL[dm];
    const group = e => e === D ? "比劫" : e === mother(D) ? "印" : e === gen(D) ? "食傷" : e === ctrl(D) ? "財" : "官殺";
    const G = { 比劫: D, 印: mother(D), 食傷: gen(D), 財: ctrl(D), 官殺: killer(D) };

    // ---- 日主強弱 ----
    const st = cfg.strength, tot = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }, grp = { 比劫: 0, 印: 0, 食傷: 0, 財: 0, 官殺: 0 };
    const add = (e, v) => { tot[e] += v; grp[group(e)] += v; };
    tot[D] += st.stem; // 日主本身（只算進五行分布，不算進幫扶）
    const stems = [P.year[0], P.month[0]].concat(hasTime ? [P.time[0]] : []);
    stems.forEach(g => add(GAN_EL[g], st.stem));
    const branches = [["year", P.year[1]], ["month", P.month[1]], ["day", P.day[1]]].concat(hasTime ? [["time", P.time[1]]] : []);
    branches.forEach(([k, z]) => (HIDE[z] || []).forEach((g, i) => add(GAN_EL[g], st.branch * (st.hide[i] || 0) * (k === "month" ? st.monthMul : 1))));
    const support = grp.比劫 + grp.印, oppose = grp.食傷 + grp.財 + grp.官殺, ratio = support / Math.max(1e-9, support + oppose);

    // ---- 格局與喜用神 ----
    const th = cfg.thresholds, strict = +th.strictRoot === 1;
    const bodyRoot = branches.some(([, z]) => { const g = group(GAN_EL[HIDE[z][0]]); return g === "比劫" || g === "印"; }); // 地支本氣有比劫或印
    const killRoot = stems.some(g => group(GAN_EL[g]) === "官殺") || branches.some(([, z]) => group(GAN_EL[HIDE[z][0]]) === "官殺");
    let pattern, yong, xi, ji;
    if (ratio >= th.congStrong && !(strict && killRoot)) { pattern = "從強"; yong = G.比劫; xi = G.印; ji = [G.官殺, G.財]; }
    else if (ratio <= th.congWeak && !(strict && bodyRoot)) {
      const s = ["財", "官殺", "食傷"].sort((a, b) => grp[b] - grp[a])[0];
      pattern = { 財: "從財", 官殺: "從殺", 食傷: "從兒" }[s];
      yong = G[s]; xi = s === "食傷" ? G.財 : mother(G[s]); ji = [G.印, G.比劫];
    } else if (ratio < 0.5) {
      pattern = Math.abs(ratio - 0.5) <= th.neutral ? "中和偏弱" : "身弱";
      const big = ["財", "官殺", "食傷"].sort((a, b) => grp[b] - grp[a])[0];
      if (big === "財") { yong = G.比劫; xi = G.印; } else { yong = G.印; xi = G.比劫; }
      ji = [G.官殺, G.財, G.食傷].filter(e => e !== yong && e !== xi);
    } else {
      pattern = Math.abs(ratio - 0.5) <= th.neutral ? "中和偏強" : "身強";
      if (grp.印 > grp.比劫) { yong = G.財; xi = G.食傷; }
      else if (grp.官殺 > st.stem * 0.3) { yong = G.官殺; xi = G.財; }
      else { yong = G.食傷; xi = G.財; }
      ji = [G.印, G.比劫];
    }

    // ---- 調候（看出生月） ----
    const sum = EL.reduce((a, e) => a + tot[e], 0), bz = P.month[1];
    let tiao = "", climate = "";
    if ("亥子丑".includes(bz) && tot.火 / sum < cfg.tiaohou.need) { tiao = "火"; climate = "寒"; }
    else if ("巳午未".includes(bz) && tot.水 / sum < cfg.tiaohou.need) { tiao = "水"; climate = "燥"; }
    if (tiao && ji.includes(tiao)) { const alt = tiao === "火" ? cfg.tiaohou.warmAlt : cfg.tiaohou.coolAlt; tiao = ji.includes(alt) ? "" : alt; }

    // ---- 流年、流月 ----
    const n = taipeiNow(now), cur = L.fromYmdHms(n.y, n.m, n.d, n.h, n.mi, 0).getLunar();
    const yGZ = cur.getYearInGanZhiExact(), mGZ = cur.getMonthInGanZhiExact();
    const season = SEASON[mGZ[1]];
    const layer = gz => [GAN_EL[gz[0]], ZHI_EL[gz[1]]];

    // ---- 綜合計分 ----
    const W = cfg.weights, NS = cfg.natalScore, S = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }, log = [];
    S[yong] += W.natal * NS.yong; S[xi] += W.natal * NS.xi; ji.forEach(e => { S[e] += W.natal * NS.ji; });
    const cong = pattern.startsWith("從");
    [["流年", yGZ, W.year], ["流月", mGZ, W.month]].forEach(([name, gz, w]) => layer(gz).forEach(x => {
      if (ji.includes(x)) { S[yong] += w * 0.5; S[x] -= w * (cong ? 1 : 0.5); log.push(`${name}${gz}帶來${x}（忌）→ 加強${yong}`); }
      else if (x === yong) { S[yong] -= w * 0.25; S[xi] += w * 0.25; log.push(`${name}${gz}帶來${x}（用神已到）→ ${xi}多一點`); }
    }));
    const curCold = season === "冬", curHot = season === "夏";
    if (tiao) { const b = W.month * cfg.tiaohou.bonus * (((climate === "寒" && curCold) || (climate === "燥" && curHot)) ? 1 : 0.5); S[tiao] += b; log.push(`命局偏${climate} → ${tiao}加分`); }
    const pri = e => (e === yong ? 0.002 : e === xi ? 0.001 : 0);
    const order = EL.slice().sort((a, b) => (S[b] + pri(b)) - (S[a] + pri(a)));
    const primary = order[0], accent = order[1], avoid = order[4];

    // ---- 幸運色與款式 ----
    const pickColor = (e, off) => { const c = cfg.elements[e].colors; return c[(mGZ.charCodeAt(1) + off) % c.length] || c[0]; };
    const c1 = pickColor(primary, 0), c2 = pickColor(accent, 1), cAvoid = cfg.elements[avoid].colors[0];
    const sStyles = (cfg.seasonStyles[season] || []).slice(0, 2);
    const fee = Number.isFinite(+cfg.fees.color) ? +cfg.fees.color : 200;
    const designs = [
      { key: "color", title: "五行色系", fee, desc: `${c1.name}當主色，${c2.name}跳色`, main: c1.booking, jump: c2.booking !== c1.booking ? c2.booking : "", styles: [], colors: [c1, c2] }
    ];
    designs.forEach(x => { x.price = 700 + (x.jump ? 50 : 0) + x.styles.length * 50 + x.fee; });

    return {
      pillars: P, hasTime, dayMaster: dm + D, dmEl: D, totals: tot, groups: grp, ratio, pattern, yong, xi, ji, tiao, climate,
      year: yGZ, month: mGZ, season, scores: S, log, primary, accent, avoid,
      colors: { main: c1, accent: c2, avoid: cAvoid },
      text: { main: cfg.elements[primary].main, accent: cfg.elements[accent].accent, avoid: cfg.elements[avoid].avoid, season: cfg.seasonText[season] || "" },
      designs, cfg
    };
  }

  root.WX = { DEFAULT, merge, analyze, EL, GAN_EL, ZHI_EL };
  if (typeof module !== "undefined" && module.exports) module.exports = root.WX;
})(typeof window !== "undefined" ? window : globalThis);
