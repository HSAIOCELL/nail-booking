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
    weights: { natal: 5, dayun: 3, year: 3, month: 2 },       // 本命：大運：流年：流月
    natalScore: { yong: 1, xi: 0.6, ji: -0.8 },               // 用神、喜神、忌神的基本分
    strength: { method: "ziping", stem: 10, branch: 10, monthMul: 3, hide: [1, 0.5, 0.3] }, // method：ziping＝子平（得令、得地、得勢）／score＝五行比例分數；其餘是五行分布的計分
    thresholds: { congStrong: 0.8, congWeak: 0.15, neutral: 0.04, strictRoot: 1 }, // 從強、從弱、中和範圍（日主力量比例）；strictRoot=1：地支本氣有根就不算從格
    tiaohou: { need: 0.12, bonus: 1, warmAlt: "土", coolAlt: "金" },       // 調候：寒（燥）局裡火（水）低於這個比例就要補
    calendar: { ziHour: 1, dst: 1, trueSolar: 0, longitude: 121 },          // 子平曆法：ziHour 1＝23點換日（子平傳統）、0＝0點換日；dst 1＝台灣舊夏令時間自動減1小時；trueSolar 1＝用真太陽時（經度）
    fees: { color: 200, reading: 200 },                                    // 解鎖後：選到幸運色系 color、沒選到 reading
    gift: "一指小飾品",                                                     // 選幸運色系送的小造型
    seasonStyles: { 春: ["暈染", "小飾品/貼紙"], 夏: ["漸層", "鏡面銀"], 秋: ["貓眼", "格紋"], 冬: ["貓眼", "小飾品/貼紙"] },
    report: {                                                              // 五行報告的白話說明（後台可改）
      why: {                                                               // 為什麼用這個五行：{me}＝日主五行、{yong}＝用神
        weakYin: "你的{me}力量比較不足，就像一棵需要照顧的小苗。最直接的方法是補「生你」的{yong}：因為{yong}生{me}，就像媽媽照顧孩子，能給你源源不絕的支持。",
        weakCai: "你的{me}力量不足，命盤裡要你去處理的事情（財）又特別多，就像一個人要扛很多東西。這時候補和你同類的{yong}最有用，有夥伴一起分擔，就扛得動了。",
        strongCai: "你的{me}力量很充足，生你的力量也很多，就像被照顧得太好、能量滿出來。這時候需要一個發揮的地方：{me}剋{yong}，{yong}就是你可以掌握、收成的對象，把多的力量用在這裡，命盤就平衡了。",
        strongGuan: "你的{me}力量很強，需要一點規範把它收好。{yong}剋{me}，就像河堤讓河水不氾濫，讓你的力量用在對的地方。",
        strongShi: "你的{me}力量很滿，需要一個出口。{me}生{yong}，就像把多的能量流出去，變成才華和表現。",
        congStrong: "你命盤裡和你同類、幫你的力量多到形成一股氣勢，與其壓住它，不如順著走，所以用和你同類的{yong}。",
        cong: "你命盤裡{yong}的力量非常強，你選擇順著它走，跟著最強的那股力量，就是最順的方向。"
      },
      sheng: "木生火：木頭燒起來變成火。火生土：火燒完變成灰土。土生金：金礦藏在土裡。金生水：金屬遇冷會凝出水珠。水生木：水灌溉樹木長大。",
      ke: "木剋土：樹根緊緊抓住泥土。土剋水：堤防擋住大水。水剋火：水能澆熄火。火剋金：火能融化金屬。金剋木：斧頭能砍倒樹木。",
      dayunIntro: "大運就像人生的季節，每 10 年換一次。八字是你天生的「種子」，不會改變；大運則是那十年的「天氣」。遇到喜用神的大運，就像好天氣，做事比較順；遇到忌神的大運，就多照顧自己、穩穩來。",
      godsIntro: "用神：你最需要的五行，幫命盤回到平衡。喜神：幫助用神的五行。忌神：太多會讓你失衡，先少用一點。",
      note: "八字有很多流派，同一張命盤在不同流派可能會有不同的看法，這裡使用的是子平八字。這份報告只解析五行幸運色，如果想更深入了解自己的命盤，建議找專業的命理老師解盤喔。",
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
      traits: {                                                            // 性格與特長：取八字裡最明顯的兩種十神（文字後台可改）
        比肩: { name: "自己的力量", trait: "你很有自己的想法，決定好的事不太會被別人左右。比起依賴別人，你更習慣自己把事情搞定，遇到困難常常是咬著牙自己撐過去。", talent: "自我管理能力強，能長時間專注在一件事上；給人穩定、靠得住的感覺，朋友有事也會第一個想到你。", tip: "太習慣自己扛的時候，記得累了也可以開口請別人幫忙。" },
        劫財: { name: "同伴的力量", trait: "你個性直爽、重感情也重義氣，對朋友很大方，喜歡熱鬧、有人一起的感覺；遇到競爭時，好勝心會被點燃。", talent: "行動力和衝勁很強，說做就做；很會帶動氣氛，在團體裡常是把大家凝聚起來的人。", tip: "對人太大方時，記得也要照顧好自己的荷包和體力。" },
        食神: { name: "享受的力量", trait: "你個性溫和隨和、懂得享受生活，喜歡美食、好看的東西和舒服的節奏，和你相處的人常會覺得很放鬆。", talent: "品味好、生活美感強，做事有自己的步調和細膩度；很會把簡單的東西做得精緻又有溫度。", tip: "太追求舒服時容易拖延，給自己一點小目標會更有成就感。" },
        傷官: { name: "才華的力量", trait: "你腦筋轉得快、想法多，對美和細節很敏感，不喜歡照本宣科，總想用自己的方式做出不一樣的東西。", talent: "創意和表達力很強，擅長搭配、設計，把抽象的感覺變成具體的作品；說話有感染力，很能打動人。", tip: "對自己和別人的要求都偏高，偶爾放過自己，會更快樂。" },
        偏財: { name: "機會的力量", trait: "你大方、反應快、人緣好，喜歡認識新朋友、嘗試新事物，對生活充滿好奇心。", talent: "很會抓住機會、靈活變通，人脈經營得好，常常能在對的時間遇到對的人。", tip: "興趣和機會一多，記得挑最重要的先做。" },
        正財: { name: "踏實的力量", trait: "你務實、踏實又細心，做事一步一腳印，重視安全感和穩定的生活。", talent: "很會規劃時間和金錢，對數字有概念；交代給你的事情，通常都會被處理得妥妥當當。", tip: "太求穩時容易錯過新機會，偶爾給自己一點冒險的空間。" },
        七殺: { name: "魄力的力量", trait: "你有魄力、敢衝，面對挑戰不容易退縮，壓力越大反而越能激發鬥志。", talent: "決斷力和執行力強，遇到突發狀況也能很快做出判斷，是關鍵時刻靠得住的人。", tip: "習慣緊繃的時候，記得適時放鬆，別讓壓力一直累積。" },
        正官: { name: "責任的力量", trait: "你有責任感、守規矩、重承諾，做事有分寸，在別人眼中是正直可靠的人。", talent: "組織力和條理很好，能把複雜的事情安排得井井有條；值得信任，很容易得到別人的託付。", tip: "太在意別人的眼光時會綁手綁腳，記得你自己的感受也很重要。" },
        偏印: { name: "直覺的力量", trait: "你直覺敏銳、想法獨特，喜歡研究自己有興趣的事物，有時候需要一點獨處的時間來充電。", talent: "觀察力和領悟力很強，常能看到別人忽略的細節；對特別的領域很容易鑽研出自己的心得。", tip: "想太多時容易鑽牛角尖，找信任的人聊聊會輕鬆很多。" },
        正印: { name: "溫柔的力量", trait: "你溫和、善良、有包容心，很會體諒別人，身邊的人常會覺得被你照顧到。", talent: "學習能力好、理解力強，很會傾聽和安撫情緒；也常得到長輩和貴人的幫忙。", tip: "太為別人著想的時候，別忘了也要好好照顧自己的需要。" }
      },
      actions: {                                                           // 生活小開運：用行動補用神、喜神（後台可改）
        木: { do: "早晨散步、伸展或瑜伽；種盆栽、插花；安排時間閱讀、學點新東西。", travel: "往東邊走走，或來一趟森林、山林小旅行，例如溪頭、阿里山、太平山。", life: "家裡多放綠色植物，用木頭材質的小物，穿戴一點綠色。" },
        火: { do: "多曬曬太陽、運動流流汗；參加熱鬧的聚會、看展覽或演唱會。", travel: "往南邊走走，或去陽光充足的地方，例如墾丁、台南、高雄。", life: "點蠟燭或香氛，讓房間明亮溫暖；穿戴一點紅色、粉色。" },
        土: { do: "爬山、園藝、陶藝，或做菜、烘焙這類踏實的手作。", travel: "在家附近或中部走走，去山城、田園、農場，例如清境、南投、苗栗。", life: "規律作息、好好吃飯；整理居家環境，多用陶瓷、大地色的物品。" },
        金: { do: "整理收納、斷捨離；聽音樂、唱歌；練習有規律的運動，例如重訓、皮拉提斯。", travel: "往西邊走走，或去有質感的城市逛美術館，到海邊看夕陽。", life: "戴一點金屬或珍珠飾品；讓環境保持簡潔明亮。" },
        水: { do: "泡溫泉、游泳、泡澡；到海邊、河邊或湖邊走走。", travel: "往北邊走走，或去有溫泉、海、湖的地方，例如北投、礁溪、日月潭。", life: "多喝水；聽聽雨聲或流水聲，給自己一段安靜的時間。" }
      },
      geju: {
        正官格: "正官格的人重視規矩和責任感，做事穩重有分寸，很容易讓人信任。",
        七殺格: "七殺格的人有魄力、不怕挑戰，壓力越大越能激發潛力，是很有行動力的類型。",
        正財格: "正財格的人踏實務實，重視穩定，用心經營生活，對身邊的人很負責。",
        偏財格: "偏財格的人大方、人緣好、反應靈活，很會把握機會，也很懂得享受生活。",
        正印格: "正印格的人溫和善良，喜歡學習，常常得到長輩和貴人的照顧。",
        偏印格: "偏印格的人想法獨特、直覺敏銳，喜歡研究和自己有興趣的事物，有自己的步調。",
        食神格: "食神格的人溫和隨和、懂得生活，很有品味，也很會讓身邊的人放鬆。",
        傷官格: "傷官格的人聰明、有才華、表達力強，很有自己的想法和美感，不喜歡被框住，創意是你最大的魅力。",
        建祿格: "建祿格的人獨立自主、靠自己的力量站穩腳步，個性踏實又有韌性。",
        月刃格: "月刃格的人個性鮮明、意志堅定，做事果斷，有一股不服輸的力量。"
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

  // 台灣歷年夏令時間（日光節約，時鐘撥快 1 小時）：[年, 起月, 起日, 迄月, 迄日]（迄日當天 0 點結束）
  const TW_DST = [[1946,5,15,10,1],[1947,4,15,11,1],[1948,5,1,10,1],[1949,5,1,10,1],[1950,5,1,10,1],[1951,5,1,10,1],[1952,3,1,11,1],[1953,4,1,11,1],[1954,4,1,11,1],
    [1955,4,1,10,1],[1956,4,1,10,1],[1957,4,1,10,1],[1958,4,1,10,1],[1959,4,1,10,1],[1960,6,1,10,1],[1961,6,1,10,1],[1974,4,1,10,1],[1975,4,1,10,1],[1979,7,1,10,1]];
  function inTwDst(y, m, d) {
    const r = TW_DST.find(x => x[0] === y); if (!r) return false;
    const v = m * 100 + d; return v >= r[1] * 100 + r[2] && v < r[3] * 100 + r[4];
  }
  function eqTime(y, m, d) { // 均時差（分鐘）
    const N = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5), B = 2 * Math.PI * (N - 81) / 364;
    return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  }
  // 子平排盤用的出生時間：先扣夏令時間，再換算真太陽時
  function birthTime(input, cal) {
    const y = +input.y, m = +input.m, d = +input.d, h = +input.hour, mi = +(input.minute || 0);
    let off = 0; const notes = [];
    if (+cal.dst === 1 && inTwDst(y, m, d)) { off -= 60; notes.push("夏令時間 −1 小時"); }
    if (+cal.trueSolar === 1) {
      const s = Math.round((+cal.longitude - 120) * 4 + eqTime(y, m, d));
      if (s) { off += s; notes.push(`真太陽時 ${s > 0 ? "+" : "−"}${Math.abs(s)} 分`); }
    }
    const t = new Date(Date.UTC(y, m - 1, d, h, mi) + off * 60e3);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes(), notes };
  }
  const YANG = "甲丙戊庚壬";
  function tenGod(dm, g) { // 十神
    const a = GAN_EL[dm], b = GAN_EL[g], same = YANG.includes(dm) === YANG.includes(g);
    if (a === b) return same ? "比肩" : "劫財";
    if (gen(a) === b) return same ? "食神" : "傷官";
    if (ctrl(a) === b) return same ? "偏財" : "正財";
    if (killer(a) === b) return same ? "七殺" : "正官";
    return same ? "偏印" : "正印";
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
    const bt = hasTime ? birthTime(input, cfg.calendar) : { y: +input.y, m: +input.m, d: +input.d, h: 12, mi: 0, notes: [] };
    const ec = L.fromYmdHms(bt.y, bt.m, bt.d, bt.h, bt.mi, 0).getLunar().getEightChar();
    ec.setSect(+cfg.calendar.ziHour === 0 ? 2 : 1); // 1：23 點起算隔天（子平傳統）
    const P = { year: ec.getYear(), month: ec.getMonth(), day: ec.getDay(), time: hasTime ? ec.getTime() : "" };
    const dm = P.day[0], D = GAN_EL[dm];
    const gods = {};
    ["year", "month", "day", "time"].forEach(k => { if (P[k]) gods[k] = { stem: k === "day" ? "日主" : tenGod(dm, P[k][0]), branch: tenGod(dm, HIDE[P[k][1]][0]) }; });
    const pad2 = n => String(n).padStart(2, "0");
    const timeFix = hasTime && bt.notes.length ? { notes: bt.notes, used: `${bt.m}/${bt.d} ${pad2(bt.h)}:${pad2(bt.mi)}` } : null;
    // ---- 大運（需要性別：1 男、0 女）----
    let dayun = null;
    if (input.gender === 0 || input.gender === 1) {
      const yun = ec.getYun(input.gender), cy = taipeiNow(now).y;
      const list = yun.getDaYun().filter(x => x.getGanZhi()).slice(0, 9).map(x => ({ gz: x.getGanZhi(), from: x.getStartYear(), to: x.getEndYear(), age: x.getStartYear() - +input.y }));
      dayun = { start: { y: yun.getStartYear(), m: yun.getStartMonth(), d: yun.getStartDay() }, forward: yun.isForward(), list, current: list.find(x => cy >= x.from && cy <= x.to) || null };
    }
    const monthGod = gods.month.branch, geju = monthGod === "比肩" ? "建祿格" : monthGod === "劫財" ? (YANG.includes(dm) ? "月刃格" : "建祿格") : monthGod + "格";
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
    const tgw = {}; // 十神力量（性格與特長用）：天干 + 地支藏干，月令加倍
    stems.forEach(g => { const t = tenGod(dm, g); tgw[t] = (tgw[t] || 0) + st.stem; });
    branches.forEach(([k, z]) => HIDE[z].forEach((g, i) => { const t = tenGod(dm, g); tgw[t] = (tgw[t] || 0) + st.branch * (st.hide[i] || 0) * (k === "month" ? st.monthMul : 1); }));
    const support = grp.比劫 + grp.印, oppose = grp.食傷 + grp.財 + grp.官殺, ratio = support / Math.max(1e-9, support + oppose);

    // ---- 子平：得令、得地、得勢 ----
    const isHelp = g => { const x = group(GAN_EL[g]); return x === "比劫" || x === "印"; };
    const sEl = { 春: "木", 夏: "火", 秋: "金", 冬: "水" }[SEASON[P.month[1]]];
    const deLing = D === "土" ? ("辰戌丑未".includes(P.month[1]) || sEl === "火") : (sEl === D || sEl === mother(D));
    const others = branches.filter(([k]) => k !== "month").map(([, z]) => z);
    const mainRoots = others.filter(z => isHelp(HIDE[z][0])).length, subRoots = others.filter(z => HIDE[z].slice(1).some(isHelp)).length;
    const deDi = mainRoots >= 1 ? 1 : subRoots >= 2 ? 1 : subRoots === 1 ? 0.5 : 0;
    const helpStems = stems.filter(isHelp).length, deShi = helpStems >= 2 ? 1 : helpStems === 1 ? 0.5 : 0;
    const zp = { deLing, deDi, deShi, score: (deLing ? 1 : 0) + deDi + deShi, season: SEASON[P.month[1]] };
    const useZp = cfg.strength.method !== "score";

    // ---- 格局與喜用神 ----
    const th = cfg.thresholds, strict = +th.strictRoot === 1;
    // 子平從格的條件：從弱＝天干沒有比劫、印幫身，地支本氣、中氣也沒有比劫或印的根；從強＝天干地支本氣都沒有官殺
    const bodyRoot = branches.some(([, z]) => HIDE[z].slice(0, 2).some(g => { const x = group(GAN_EL[g]); return x === "比劫" || x === "印"; }))
      || stems.some(g => { const x = group(GAN_EL[g]); return x === "比劫" || x === "印"; });
    const killRoot = stems.some(g => group(GAN_EL[g]) === "官殺") || branches.some(([, z]) => group(GAN_EL[HIDE[z][0]]) === "官殺");
    let pattern, yong, xi, ji, rule;
    if (ratio >= th.congStrong && !(strict && killRoot)) { pattern = "從強"; rule = "congStrong"; yong = G.比劫; xi = G.印; ji = [G.官殺, G.財]; }
    else if (ratio <= th.congWeak && !(strict && bodyRoot)) {
      const s = ["財", "官殺", "食傷"].sort((a, b) => grp[b] - grp[a])[0];
      pattern = { 財: "從財", 官殺: "從殺", 食傷: "從兒" }[s];
      rule = "cong"; yong = G[s]; xi = s === "食傷" ? G.財 : mother(G[s]); ji = [G.印, G.比劫];
    } else if (useZp ? zp.score < 2 : ratio < 0.5) {
      pattern = useZp ? (zp.score === 1.5 ? "中和偏弱" : "身弱") : Math.abs(ratio - 0.5) <= th.neutral ? "中和偏弱" : "身弱";
      const big = ["財", "官殺", "食傷"].sort((a, b) => grp[b] - grp[a])[0];
      if (big === "財") { rule = "weakCai"; yong = G.比劫; xi = G.印; } else { rule = "weakYin"; yong = G.印; xi = G.比劫; }
      ji = [G.官殺, G.財, G.食傷].filter(e => e !== yong && e !== xi);
    } else {
      pattern = useZp ? (zp.score === 2 && !zp.deLing ? "中和偏強" : "身強") : Math.abs(ratio - 0.5) <= th.neutral ? "中和偏強" : "身強";
      if (grp.印 > grp.比劫) { rule = "strongCai"; yong = G.財; xi = G.食傷; }
      else if (grp.官殺 > st.stem * 0.3) { rule = "strongGuan"; yong = G.官殺; xi = G.財; }
      else { rule = "strongShi"; yong = G.食傷; xi = G.財; }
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
    [].concat(dayun && dayun.current ? [["大運", dayun.current.gz, W.dayun]] : [], [["流年", yGZ, W.year], ["流月", mGZ, W.month]]).forEach(([name, gz, w]) => layer(gz).forEach(x => {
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
      { key: "color", title: "五行色系", fee, desc: `${c1.name}當主色，${c2.name}跳色${cfg.gift ? "，送" + cfg.gift : ""}`, main: c1.booking, jump: c2.booking !== c1.booking ? c2.booking : "", styles: [], colors: [c1, c2] }
    ];
    designs.forEach(x => { x.price = 780 + (x.jump ? 50 : 0) + x.styles.length * 50 + x.fee; });

    return {
      pillars: P, gods, tgw, rule, timeFix, geju, dayun, zp, method: useZp ? "ziping" : "score", hasTime, dayMaster: dm + D, dmEl: D, totals: tot, groups: grp, ratio, pattern, yong, xi, ji, tiao, climate,
      year: yGZ, month: mGZ, season, scores: S, log, primary, accent, avoid,
      colors: { main: c1, accent: c2, avoid: cAvoid },
      text: { main: cfg.elements[primary].main, accent: cfg.elements[accent].accent, avoid: cfg.elements[avoid].avoid, season: cfg.seasonText[season] || "" },
      designs, cfg
    };
  }

  root.WX = { DEFAULT, merge, analyze, EL, GAN_EL, ZHI_EL, tenGod, inTwDst };
  if (typeof module !== "undefined" && module.exports) module.exports = root.WX;
})(typeof window !== "undefined" ? window : globalThis);
