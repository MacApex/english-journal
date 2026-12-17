// Seed data and static learning bank for Justin · 英语探索手记
// Preserves all original journal entries, grammar rules, vocabulary, lessons, and 600 Pronoun Island A1 prompts.

window.JOURNAL_DATA = {
  updated: "2026-12-17",
  entries: [
    { id: "seed-0", date: "2026-12-10", original: "During my gap year，I want to learn English.", corrected: "During my gap year, I want to learn English.", note: "语法正确；把中文逗号换成英文逗号。", topic: "英语学习", grammarErrors: [] },
    { id: "seed-1", date: "2026-12-10", original: "I want to use English to learn English.", corrected: "I want to use English to learn English.", note: "语法正确：用英语来学习英语。use … to … 表示“用……来做……”。", topic: "英语学习", grammarErrors: [] },
    { id: "seed-2", date: "2026-12-10", original: "I want to use English to learn English.", corrected: "I want to use English to learn English.", note: "这是再次练习同一句，保留这次记录。语法正确，不需要改写。", topic: "英语学习", grammarErrors: [] },
    { id: "seed-3", date: "2026-12-10", original: "I want to use English to learn class.", corrected: "I want to study in English.", note: "结合你下一次的表达，意思是“用英语学习”。learn class 不自然；上课可以说 take a class。", topic: "英语学习", grammarErrors: [] },
    { id: "seed-4", date: "2026-12-10", original: "I want to study inEnglish.", corrected: "I want to study in English.", note: "在 in 和 English 之间加一个空格。in English 表示“用英语”。", topic: "英语学习", grammarErrors: [] },
    { id: "seed-5", date: "2026-12-10", original: "l want to learn about business in English.", corrected: "I want to learn about business in English.", note: "把开头的小写 l 换成大写 I（我）。learn about + 主题，表示了解某方面的知识。", topic: "商业兴趣", grammarErrors: [] },
    { id: "chat-2026-12-11-business-earn-money", date: "2026-12-11", original: "I want to learn about business because I want to earn money", corrected: "I want to learn about business because I want to earn money.", note: "语法正确。书面句子末尾加句号。because + 原因，表示“因为……”；earn money 表示“挣钱”。", topic: "商业兴趣", grammarErrors: [] },
    { id: "practice-2026-12-11-business-earn-money", date: "2026-12-11", original: "I want to learn about business because I want to earn money.", corrected: "I want to learn about business because I want to earn money.", note: "语法正确，无需修改。because 后接一个完整的句子，解释原因；earn money 表示“挣钱”。", topic: "商业兴趣", grammarErrors: [] },
    { id: "practice-2026-12-11-earn-money-by-working", date: "2026-12-11", original: "I want to earn money by working.", corrected: "I want to earn money by working.", note: "语法正确，无需修改。by + 动词-ing 表示“通过做某事”；by working 表示“通过工作”。", topic: "商业兴趣", grammarErrors: [] },
    { id: "practice-2026-12-11-hangzhou-annoyed", date: "2026-12-11", original: "Today, I felt annoyed because I don't want go to HangZhou.", corrected: "Today, I felt annoyed because I didn't want to go to Hangzhou.", note: "want to + 动词原形：want to go。这里按过去的感受统一用过去式 didn’t want；如果现在仍不想去，也可以用 don’t want to go。杭州写作 Hangzhou。", topic: "自我认识", grammarErrors: ["want-to"] },
    { id: "practice-2026-12-11-money-anxious", date: "2026-12-11", original: "I felt anxious about my money.", corrected: "I felt anxious about my money.", note: "语法正确，无需修改。feel anxious about … 表示“对……感到担心”。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-11-hangzhou-unfortunately", date: "2026-12-11", original: "Unfortunately, tomorrow I must go to HangZhou.", corrected: "Unfortunately, tomorrow I must go to Hangzhou.", note: "原句语法正确，must 可以表达明天必须做的事；杭州写作 Hangzhou。也可以说 Unfortunately, I have to go to Hangzhou tomorrow.，表达因安排或情况而不得不去，是可选表达。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-13-pleasant-play-games", date: "2026-12-13", original: "Today, I am very pleasant because I can play games.", corrected: "Today, I am very happy because I can play games.", note: "表达自己感到开心，用 happy；pleasant 通常表示某事令人愉快，或某个人友善、随和，不直接表示自己的开心感受。想保留 pleasant，可以另写 Playing games is pleasant.（玩游戏是令人愉快的。）", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-13-fps-game", date: "2026-12-13", original: "I want to play FPS game.", corrected: "I want to play an FPS game.", note: "game 是可数名词，单数时这里需要冠词。FPS 按字母读，F 的发音以元音音素开头，所以用 an FPS game。泛指这类游戏也可以用复数：I want to play FPS games.", topic: "旅行与生活", grammarErrors: ["countable-singular"] },
    { id: "practice-2026-12-13-fps-friend-pleasant", date: "2026-12-13", original: "I like FPS games because I can play with my friend, it is pleasent.", corrected: "I like FPS games because I can play with my friend. It is pleasant.", note: "pleasant 的正确拼写是 pleasant，不是 pleasent。这次 pleasant 可以表达一起玩这件事令人愉快。两个完整句子这里用句号分开。my friend 表示一位朋友，原句正确；如果指多位朋友才改为 my friends。", topic: "旅行与生活", grammarErrors: ["comma-splice"] },
    { id: "practice-2026-12-13-happy-chat-friend", date: "2026-12-13", original: "I feel happy when can chatwith my friend.", corrected: "I feel happy when I can chat with my friend.", note: "when 后面这里需要主语 I：when I can …。chat with 要分成两个词，表示“和……聊天”。可复用句型：I feel happy when …（当……时，我感到开心）。", topic: "自我认识", grammarErrors: ["clause-subject"] },
    { id: "practice-2026-12-13-chat-games-everyday-life", date: "2026-12-13", original: "We like chat game and everyday.", corrected: "We like chatting about games and everyday life.", note: "按上下文将 everyday 理解为“日常生活”。like 后可用动词-ing：like chatting。chat about + 话题表示“聊……”，如 chat about games。everyday life 是“日常生活”；如果想说“每天聊天”，则用两个词 every day。", topic: "旅行与生活", grammarErrors: ["like-verb", "chat-about"] },
    { id: "practice-2026-12-14-amazed-by-game", date: "2026-12-14", original: "I was amazed by game.", corrected: "I was amazed by the game.", note: "was amazed by 用得正确，表示“对……感到惊讶”。game 是可数名词，单数时这里需要限定词；如果指你体验的那款游戏，可以说 the game。", topic: "自我认识", grammarErrors: ["countable-singular"] },
    { id: "practice-2026-12-14-amazed-like-gameplay", date: "2026-12-14", original: "I was amazed by the game because I like this gameplay.", corrected: "I was amazed by the game because I like its gameplay.", note: "because 后接完整句子，用对了。如果指那款游戏的玩法，its gameplay（它的玩法）更自然；this gameplay 在特定语境下也能成立，并非必然的语法错误。was 描述当时惊讶，like 表达现在仍喜欢，时态可以这样搭配。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-14-gameplay-taste", date: "2026-12-14", original: "I was amazed by the game because this gameplay taste.", corrected: "I was amazed by the game because its gameplay is interesting.", note: "用户后续练习确认要表达“玩法有趣”。用 its gameplay is interesting 表达“它的玩法很有趣”；taste 不能在原句中表达这个意思。原句保留以对照学习。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-14-gameplay-interesting", date: "2026-12-14", original: "I was amazed by the game because its gameplay is interesting.", corrected: "I was amazed by the game because its gameplay is interesting.", note: "语法正确，无需修改。its gameplay 表示“它的玩法”；interesting 表示“有趣的”，描述玩法。was 描述当时的惊讶，is 表达对玩法现在仍成立的看法，可以这样搭配。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-14-good-mood-watch-tv", date: "2026-12-14", original: "I am in a good mood when I watch TV.", corrected: "I am in a good mood when I watch TV.", note: "语法正确，无需修改。in a good mood 表示“心情好”；when I watch TV 表示“当我看电视时”。一般现在时可以描述经常出现的情况。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-15-relaxed-after-games", date: "2026-12-15", original: "After playing games I am relaxed.", corrected: "After playing games, I am relaxed.", note: "语法正确，relaxed 用来表达自己放松的状态。开头的短语 After playing games 后加逗号可以让句子更清楚，这里是标点优化；用 I feel relaxed 也很自然，属于可选表达。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-15-relaxed-after-sleep", date: "2026-12-15", original: "After sleep, I am relaxed.", corrected: "After sleeping, I am relaxed.", note: "表达“睡觉之后”，用 After sleeping 更自然，与 After playing games 的结构相同：after + 动词-ing。sleep 也能作名词，所以 After sleep 并非在所有语境下都不成立；本句采用更自然的动作表达。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-15-confident-swim", date: "2026-12-15", original: "I feel confident when I swim.", corrected: "I feel confident when I swim.", note: "语法正确，无需修改。feel confident 表示“感到自信”；when I swim 表示“当我游泳时”，when 后的主语 I 使用正确。可复用句型：I feel confident when …。", topic: "自我认识", grammarErrors: [] },
    { id: "practice-2026-12-15-confident-good-at-swim", date: "2026-12-15", original: "I feel confident when I swim because I am good at swim.", corrected: "I feel confident when I swim because I am good at swimming.", note: "good at 后接动作时用动词-ing，所以 good at swim 改为 good at swimming（擅长游泳）。swim 变为 swimming 时要双写 m 再加 ing。when I swim 中的 swim 不需要改。", topic: "自我认识", grammarErrors: ["good-at-verb"] },
    { id: "practice-2026-12-15-confident-badminton", date: "2026-12-15", original: "I feel confident when I badminton because I am good at badminton.", corrected: "I feel confident when I play badminton because I am good at badminton.", note: "badminton（羽毛球）是名词，表达“打羽毛球”需要 play badminton，所以 when I badminton 改为 when I play badminton。good at badminton 已经正确：good at 后既可以接名词，也可以接动词-ing。", topic: "自我认识", grammarErrors: ["play-sport"] },
    { id: "practice-2026-12-17-mind-window", date: "2026-12-17", original: "Can You mind I open the window", corrected: "Do you mind if I open the window?", note: "问“你介意吗”用 Do you mind …? 在 I open the window 前加 if，表示“如果我打开窗户”。", topic: "日常交流", grammarErrors: ["mind-if"] }
  ],
  grammarTracker: {
    threshold: 3,
    rules: {
      "want-to": "want to + 动词原形",
      "countable-singular": "单数可数名词需要限定词（如 a / an / the）",
      "clause-subject": "从句需要主语（如 when I …）",
      "like-verb": "like 后的动作：like doing / like to do",
      "chat-about": "chat about + 话题",
      "good-at-verb": "good at + 名词 / 动词-ing",
      "play-sport": "表达打球需要动词：play badminton",
      "comma-splice": "两个完整句子不能只用逗号连接",
      "mind-if": "征求同意：Do you mind if I + 动词原形 …?",
      "pronoun-subject": "代词岛 · 主格",
      "pronoun-object": "代词岛 · 宾格",
      "possessive-adjective": "代词岛 · 形容词性物主代词",
      "possessive-pronoun": "代词岛 · 名词性物主代词"
    },
    archive: {},
    reviews: [],
    counts: {
      "want-to": ["practice-2026-12-11-hangzhou-annoyed"],
      "countable-singular": ["practice-2026-12-13-fps-game", "practice-2026-12-14-amazed-by-game"],
      "comma-splice": ["practice-2026-12-13-fps-friend-pleasant"],
      "clause-subject": ["practice-2026-12-13-happy-chat-friend"],
      "chat-about": ["practice-2026-12-13-chat-games-everyday-life"],
      "like-verb": ["practice-2026-12-13-chat-games-everyday-life"],
      "good-at-verb": ["practice-2026-12-15-confident-good-at-swim"],
      "play-sport": ["practice-2026-12-15-confident-badminton"],
      "mind-if": ["practice-2026-12-17-mind-window"],
      "possessive-pronoun": ["island-1-5-5"],
      "possessive-adjective": ["island-1-7-7", "island-1-8-8"]
    },
    islandEvidence: [
      { id: "island-1-5-5", date: "2026-12-17", questionId: 5, topic: "代词岛", original: "The boat is us.", corrected: "The boat is ours.", answer: "us", question: "The boat is _.", cn: "小船是我们的。", note: "小船是我们的。谁的？物品已经说过，空格里的词要能单独用。", grammarErrors: ["possessive-pronoun"] },
      { id: "island-1-7-7", date: "2026-12-17", questionId: 7, topic: "代词岛", original: "Is this yours bag?", corrected: "Is this your bag?", answer: "yours", question: "Is this _ bag?", cn: "这是你的包吗？", note: "这是你的包吗？谁的东西？空格后紧跟物品名称。", grammarErrors: ["possessive-adjective"] },
      { id: "island-1-8-8", date: "2026-12-17", questionId: 8, topic: "代词岛", original: "I like them game.", corrected: "I like their game.", answer: "them", question: "I like _ game.", cn: "我喜欢他们的游戏。", note: "我喜欢他们的游戏。谁的东西？空格后紧跟物品名称。", grammarErrors: ["possessive-adjective"] }
    ]
  },
  vocab: {
    "2026-12-11": ["attitude", "terrible", "unfortunately", "annoyed", "silly", "like, wow", "pleasant", "excitement", "disappointing", "alarm", "anxious"],
    "2026-12-14": ["seem", "emotion", "shy", "mood", "amazed"],
    "2026-12-15": ["confident", "disappointed", "annoy", "lonely", "calm", "relaxed", "badly"],
    "2026-12-17": ["mind", "if", "open", "window", "Do you mind if I …?", "S + V + O", "I / he / she / we / they", "me / him / her / us / them", "my / your / their + 名词", "mine / yours / ours"]
  },
  words: [
    ["attitude", "态度"], ["terrible", "糟糕的"], ["unfortunately", "遗憾的是"], ["annoyed", "烦恼的"],
    ["silly", "傻乎乎的"], ["like, wow", "哇（口语）"], ["pleasant", "令人愉快的"], ["excitement", "兴奋"],
    ["disappointing", "令人失望的"], ["alarm", "闹钟"], ["anxious", "担心的"], ["seem", "似乎"],
    ["emotion", "情绪"], ["shy", "害羞的"], ["mood", "心情"], ["amazed", "惊讶的"],
    ["confident", "自信的"], ["disappointed", "失望的"], ["annoy", "使烦恼"], ["lonely", "孤独的"],
    ["calm", "平静的"], ["relaxed", "放松的"], ["badly", "差劲地"], ["mind", "介意"],
    ["if", "如果"], ["open", "打开"], ["window", "窗户"], ["Do you mind if I …?", "你介意我……吗？"],
    ["S + V + O", "主语 + 谓语动词 + 宾语"], ["I / he / she / we / they", "主格，谁做动作"],
    ["me / him / her / us / them", "宾格，动作指向谁"], ["my / your / their + 名词", "物主代词后接名词，如 your bag"],
    ["mine / yours / ours", "可单独使用，如 The boat is ours."]
  ],
  weeks: {
    "2026-12-07": {
      end: "2026-12-13",
      entries: ["seed-0", "seed-1", "seed-2", "seed-3", "seed-4", "seed-5", "chat-2026-12-11-business-earn-money", "practice-2026-12-11-business-earn-money", "practice-2026-12-11-earn-money-by-working", "practice-2026-12-11-hangzhou-annoyed", "practice-2026-12-11-money-anxious", "practice-2026-12-11-hangzhou-unfortunately", "practice-2026-12-13-pleasant-play-games", "practice-2026-12-13-fps-game", "practice-2026-12-13-fps-friend-pleasant", "practice-2026-12-13-happy-chat-friend", "practice-2026-12-13-chat-games-everyday-life"],
      reviews: [],
      words: ["attitude", "terrible", "unfortunately", "annoyed", "silly", "like, wow", "pleasant", "excitement", "disappointing", "alarm", "anxious"],
      days: 3,
      tips: ["这周从“我想学什么”写到了“为什么想学”和“和谁一起玩”。你已经能用 because 解释原因，也会用 by working 说出方式。下一步，把原句中的 FPS game 换成一本书或一部电影，独立写一次，再检查单数名词前有没有限定词。聊天时用 chat with 表示和谁聊，用 chat about 表示聊什么。下次试着把两者放在同一句里。"]
    },
    "2026-12-14": {
      end: "2026-12-20",
      entries: ["practice-2026-12-14-amazed-by-game", "practice-2026-12-14-amazed-like-gameplay", "practice-2026-12-14-gameplay-taste", "practice-2026-12-14-gameplay-interesting", "practice-2026-12-14-good-mood-watch-tv", "practice-2026-12-15-relaxed-after-games", "practice-2026-12-15-relaxed-after-sleep", "practice-2026-12-15-confident-swim", "practice-2026-12-15-confident-good-at-swim", "practice-2026-12-15-confident-badminton", "practice-2026-12-17-mind-window"],
      reviews: [],
      words: ["seem", "emotion", "shy", "mood", "amazed", "confident", "disappointed", "annoy", "lonely", "calm", "relaxed", "badly", "mind", "if", "open", "window", "Do you mind if I …?", "S + V + O", "I / he / she / we / they", "me / him / her / us / them", "my / your / their + 名词", "mine / yours / ours"],
      days: 3,
      tips: [
        "这周有 1 条练习涉及「单数可数名词需要限定词（如 a / an / the）」。先遮住修改版重写，再换一个生活场景造句。可回看 12-14 的 “I was amazed by game.”",
        "这周有 1 条练习涉及「good at + 名词 / 动词-ing」。先遮住修改版重写，再换一个生活场景造句。可回看 12-15 的 “I feel confident when I swim because I am good at swim.”",
        "下次试着用 seem、emotion、shy 中的两个词描述同一件事，检查词义是否合适。"
      ]
    }
  },
  quiz: [
    ["I bought ___ umbrella yesterday.", "an", "umbrella 以元音音素开头，第一次提到一把伞用 an。"],
    ["I’m good at ___ (draw) maps.", "drawing", "at 后接动作时用动词的 -ing 形式。"],
    ["We want ___ visit the museum.", "to", "want to 后面接动词原形。"],
    ["I often chat ___ my weekend plans.", "about", "用 chat about 表达聊某个话题。"]
  ],
  lessons: [
    ["countable-singular", "给名词选个搭档", "第一次提到一款游戏，怎么说？", "I tried ___ new game yesterday.", ["an", "a", "不填"], 1, "game 是单数可数名词。new 以辅音音素开头，第一次提到时用 a。", "I saw ___ interesting film.", "an", "interesting 开头是元音音素。", "介绍一件你最近第一次尝试的事。", "try 尝试 · activity 活动 · a / an", "我检查了单数名词前的限定词，也听了后面单词的第一个音。"],
    ["good-at-verb", "说说你擅长什么", "表示擅长某个动作时，选哪种形式？", "I’m good at ___ puzzles.", ["solve", "solving", "to solve"], 1, "at 是介词，后面接动作时用 -ing。名词可以直接放在 at 后面，如 good at chess。", "She is good at ___ stories. (write)", "writing", "write 去掉末尾的 e，再加 ing。", "写一件你擅长的事，再说说你为什么喜欢它。", "good at 擅长 · draw 画画 · because 因为", "我在 good at 后用了名词或动词的 -ing 形式。"],
    ["clause-subject", "说清是谁的感受", "哪一个词能让后半句说清楚是谁在说话？", "I feel shy when ___ talk to new people.", ["my", "me", "I"], 2, "when 后面这部分需要主语。I 可以作主语，me 和 my 在这里不合适。", "My friend feels calm when ___ listens to music.（她）", "she", "这里要填作主语的“她”，注意与 listens 搭配。", "写一次你感到轻松或紧张的经历。", "relaxed 放松的 · nervous 紧张的 · when 当……时", "我检查了 when 后面是谁在做什么。"],
    ["want-to", "表达下一个目标", "want 后面怎样接一个动作？", "I want ___ build a small app.", ["to", "for", "不填"], 0, "想做某事用 want to + 动词原形。想要某个东西则可直接接名词。", "We want ___ visit a museum.", "to", "visit 是动作，想去参观用 want to visit。", "如果明天能自己安排两小时，你想做什么？", "learn 学习 · make 制作 · visit 参观", "我检查了 want 后面接动作时有没有 to。"],
    ["chat-about", "和谁聊，聊什么", "下面的空格引出聊天的话题。", "I chat with my friend ___ music.", ["with", "about", "to"], 1, "with 引出聊天对象，about 引出内容。两个短语可以放在同一句里。", "I often chat ___ my brother about films.（和）", "with", "my brother 是聊天对象，这里用 with。", "写下你最近和谁聊了什么。", "chat 聊天 · music 音乐 · weekend 周末", "我用 with 引出人物，用 about 引出话题。"],
    ["play-sport", "把运动写成动作", "badminton 是运动名称，需要搭配哪个动词？", "We ___ badminton after school.", ["do", "go", "play"], 2, "常见的球类运动用 play，如 play tennis。swim 本身就可以作动词。", "They ___ basketball on Saturdays.", "play", "basketball 是球类运动名词。", "写一项你和朋友常做的运动，再说说你的心情。", "basketball 篮球 · swim 游泳 · confident 自信的", "我检查了句子里有没有表示运动的动词。"],
    ["like-verb", "写出你的爱好", "哪种写法可以直接接在 like 后面？", "I like ___ photos.", ["take", "taking", "took"], 1, "喜欢做某事可以说 like doing，也可以说 like to do。", "We like ___ music. (make，用 -ing 形式)", "making", "make 去掉末尾的 e，再加 ing。", "除了玩游戏，你还喜欢做什么？", "read 阅读 · cook 做饭 · take photos 拍照", "我用 like doing 或 like to do 描述了爱好。"],
    ["comma-splice", "把两个想法连起来", "哪一个连接词能表达转折？", "I was tired, ___ I wanted to finish.", ["but", "because", "so"], 0, "累了却还想完成，这是转折。两个完整句子也能用句号分开。", "It was raining, ___ we stayed home.（所以）", "so", "后半句是结果，so 表示“所以”。", "写两个有关联的想法，用一个连接词把它们连起来。", "but 但是 · so 所以 · and 而且", "我检查了两个完整句子之间有没有连接词或句号。"]
  ]
};

// Build Pronoun Island 600 A1 prompts (append-only order matching original numeric IDs)
window.ISLAND_BANK = (function buildIslandBank() {
  const types = ["主格", "宾格", "形容词性物主代词", "名词性物主代词"];
  const hints = [
    "谁在做动作？找做事的人。",
    "动作指向谁？动词或 with 后面的人用宾格。",
    "谁的东西？空格后紧跟物品名称。",
    "谁的？物品已经说过，空格里的词要能单独用。"
  ];
  const words = [
    "I me my mine",
    "he him his his",
    "she her her hers",
    "we us our ours",
    "they them their theirs",
    "you you your yours"
  ].map(x => x.split(" "));
  const rules = ["pronoun-subject", "pronoun-object", "possessive-adjective", "possessive-pronoun"];

  const quests = [
    [0, 0, "_ like games.", "我喜欢游戏。"],
    [1, 1, "I play with _.", "我和他一起玩。"],
    [2, 2, "This is _ phone.", "这是她的手机。"],
    [3, 2, "The phone is _.", "手机是她的。"],
    [1, 0, "My friends help _.", "朋友们帮助我。"],
    [3, 3, "The boat is _.", "小船是我们的。"],
    [0, 4, "_ swim every day.", "他们每天游泳。"],
    [2, 5, "Is this _ bag?", "这是你的包吗？"],
    [2, 4, "I like _ game.", "我喜欢他们的游戏。"],
    [0, 1, "_ plays badminton.", "他打羽毛球。"],
    [3, 0, "This racket is _.", "这把球拍是我的。"],
    [1, 3, "Lina plays with _.", "Lina 和我们一起玩。"],
    [0, 3, "_ make games.", "我们制作游戏。"],
    [1, 4, "I know _.", "我认识他们。"],
    [2, 0, "Where is _ book?", "我的书在哪里？"],
    [3, 5, "This seat is _.", "这个座位是你的。"],
    [3, 4, "These bikes are _.", "这些自行车是他们的。"],
    [2, 1, "I like _ bike.", "我喜欢他的自行车。"],
    [1, 2, "I can see _.", "我能看见她。"],
    [0, 2, "_ loves music.", "她喜欢音乐。"],
    [1, 1, "We help _.", "我们帮助他。"],
    [3, 2, "That hat is _.", "那顶帽子是她的。"],
    [0, 0, "_ play tennis.", "我打网球。"],
    [2, 3, "This is _ team.", "这是我们的队伍。"]
  ];

  const people = ["我", "他", "她", "我们", "他们", "你"];
  const scenes = [
    [
      "_ can swim.|会游泳", "_ like~ music.|喜欢音乐", "_ can sing.|会唱歌", "_ want~ some water.|想喝点水",
      "_ can jump.|会跳", "_ play~ football.|踢足球", "_ read~ every day.|每天读书", "_ live~ here.|住在这里",
      "_ can cook.|会做饭", "_ need~ a pen.|需要一支笔", "_ walk~ to school.|走路上学", "_ can dance.|会跳舞",
      "_ ride~ a bike.|骑自行车", "_ like~ cats.|喜欢猫", "_ can run fast.|跑得快", "_ speak~ English.|说英语",
      "_ play~ chess.|下国际象棋", "_ eat~ rice.|吃米饭", "_ love~ this song.|喜欢这首歌", "_ can draw a boat.|会画小船",
      "_ sit~ here.|坐在这里", "_ like~ this film.|喜欢这部电影", "_ get~ up early.|起得早", "_ can help Dad.|能帮爸爸"
    ],
    [
      "Tom helps _.|汤姆帮助", "Lily knows _.|莉莉认识", "Dad calls _.|爸爸给@打电话", "Sam sits with _.|萨姆和@坐在一起",
      "Ben can see _.|小本能看见", "Mum is with _.|妈妈和@在一起", "The dog likes _.|小狗喜欢", "This gift is for _.|这个礼物是给@的",
      "May runs with _.|梅和@一起跑步", "Dad waits for _.|爸爸等", "Anna plays with _.|安娜和@一起玩", "The cat is near _.|猫在@旁边",
      "Jack can hear _.|杰克能听见", "Mum loves _.|妈妈爱", "The teacher asks _.|老师问", "Tom walks with _.|汤姆和@一起走",
      "The ball is behind _.|球在@后面", "Lily smiles at _.|莉莉对@微笑", "Sam talks to _.|萨姆和@说话", "Grandpa reads to _.|爷爷读书给@听",
      "Dad looks at _.|爸爸看着", "The baby sees _.|宝宝看见", "This cake is for _.|这块蛋糕是给@的", "Ben swims with _.|小本和@一起游泳"
    ]
  ];

  for (const [k, rows] of scenes.entries()) {
    for (const row of rows) {
      const [en, zh] = row.split("|");
      people.forEach((who, p) => {
        quests.push([
          k,
          p,
          en.replace("~", p === 1 || p === 2 ? "s" : ""),
          (k ? (zh.includes("@") ? zh.replace("@", who) : zh + who) : who + zh) + "。"
        ]);
      });
    }
  }

  const things = "bag书包 pen钢笔 bike自行车 desk书桌 coat外套 cup杯子 kite风筝 ball球 watch手表 ticket票 chair椅子 key钥匙 camera相机 map地图 pencil铅笔 box盒子 ruler尺子 guitar吉他 toy玩具 shirt衬衫 shoe鞋子 phone手机 book书 hat帽子".split(" ");
  const units = "个 支 辆 张 件 个 只 个 块 张 把 把 台 张 支 个 把 把 个 件 只 部 本 顶".split(" ");
  things.forEach((item, j) => {
    const [, noun, zh] = item.match(/^([a-z]+)(.+)$/);
    people.forEach((who, p) => {
      const unit = units[j];
      const a = who + "的" + zh;
      const b = who + "的";
      const pair = [
        ["This is _ " + noun + ".", "这是" + a + "。"],
        ["Where is _ " + noun + "?", a + "在哪里？"],
        ["Is that _ " + noun + "?", "那是" + a + "吗？"],
        ["_ " + noun + " is here.", a + "在这里。"]
      ][j % 4];
      quests.push([2, p, ...pair]);
      const pair2 = [
        ["That " + noun + " is _.", "那" + unit + zh + "是" + b + "。"],
        ["Is this " + noun + " _?", "这" + unit + zh + "是" + b + "吗？"],
        ["The " + noun + " is _.", zh + "是" + b + "。"],
        ["This " + noun + " is _.", "这" + unit + zh + "是" + b + "。"]
      ][j % 4];
      quests.push([3, p, ...pair2]);
    });
  });

  return { types, hints, words, rules, quests };
})();
