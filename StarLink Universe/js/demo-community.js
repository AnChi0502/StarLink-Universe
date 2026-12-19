export const DEMO_WORKS = {
 reader: ['全知讀者視角', '全知讀者', '全知'],
 count: ['變成伯爵家的混混', '伯爵家', '伯爵家的混混'],
 debut: ['出道死', '不出道就會死', '患上不出道就會死的病'],
 stardew: ['星露谷物語', '星露谷', 'Stardew Valley'],
 haikyu: ['排球少年!!', '排球少年'],
 bluelock: ['藍色監獄', 'BLUE LOCK'],
 frieren: ['葬送的芙莉蓮', '芙莉蓮'],
 apothecary: ['藥師少女的獨語', '藥師少女'],
 spy: ['SPY×FAMILY 間諜家家酒', '間諜家家酒', 'SPY x FAMILY', 'SPYXFAMILY', 'SPY×FAMILY'],
 sakura: ['庫洛魔法使', 'カードキャプターさくら'],
 genshin: ['原神', 'Genshin Impact'],
 starrail: ['崩壞：星穹鐵道', '星穹鐵道', '星鐵'],
 bocchi: ['孤獨搖滾！', '孤獨搖滾'],
 conan: ['名偵探柯南', '柯南'],
 jujutsu: ['咒術迴戰', '咒術']
};

const world = (work, shape, color, layout, items) => ({work, shape, color, layout, items});
const item = (name, type, details = {}) => ({name, type, ...details});

// Keep the original users' world and item positions for stable IDs.
export const DEMO_CONFIGS = [
 {
  id: 'mori',
  profile: {
   nickname: '小森', universeName: '小森的閱讀星圖', accent: '#a6bda8',
   bio: '通勤看小說，買書回家第一件事是翻有沒有附書卡。最近在戒買重複封面。',
   interests: ['小說', '書腰', '紙製周邊'], favoriteCharacters: '金獨子、凱爾。看他們說自己只想下班就很好笑。'
  },
  worlds: [
   world('reader', 'crater', '#a6bda8', 'wood', [
    item('金獨子的地鐵閱讀手帳', '書籍', {publicStory: '第一次跟朋友逛同人場挑的，到現在還沒捨得寫。', tags: ['紙製周邊', '地鐵'], badge: ['初次入坑', 'star']}),
    item('劉眾赫黑大衣書卡', '小卡'),
    item('第四面牆金屬徽章', '徽章')
   ]),
   world('count', 'ring', '#d7b786', 'arch', [
    item('亨尼圖斯宅邸折頁', '書籍'),
    item('拉昂的蘋果派明信片', '小卡', {tags: ['拉昂', '甜點']}),
    item('凱爾的銀色盾牌胸針', '徽章')
   ])
  ]
 },
 {
  id: 'sora',
  profile: {
   nickname: '空空', universeName: '空空的韓漫宇宙', accent: '#d5a3c4',
   bio: '補韓漫常常補到半夜。小卡拍完照一定要收回卡套，不然我家貓會踩。',
   interests: ['韓漫', '小卡交換', '舞台造型'], favoriteCharacters: '朴炆旲、韓秀英'
  },
  worlds: [
   world('debut', 'starlight', '#d5a3c4', 'arch', [
    item('朴炆旲安可舞台立牌', '壓克力立牌', {tags: ['安可舞台'], badge: ['場次戰利品', 'ribbon']}),
    item('TeSTAR 練習室自拍卡', '小卡', {publicStory: '跟隔壁桌換來的，對方還送我一個剛好合尺寸的卡套。'}),
    item('TeSTAR 首場見面會海報', '海報'),
    item('大狗狗應援手幅', '手幅')
   ]),
   world('reader', 'double-ring', '#a8b7d6', 'minimal', [
    item('韓秀英連帽外套立牌', '壓克力立牌'),
    item('地鐵車廂合照卡', '小卡'),
    item('金獨子黑焰剪影海報', '海報', {tags: ['黑白印刷']})
   ])
  ]
 },
 {
  id: 'yuzu',
  profile: {
   nickname: '柚子', universeName: '柚子的收藏軌道', accent: '#9fbdcf',
   bio: '下班想種田，假日想幫娃拍照。櫃子最下面那格專門放容易滾走的小東西。',
   interests: ['種田遊戲', '娃衣', '微縮擺設'], favoriteCharacters: '拉昂、塞巴斯蒂安、車宥進'
  },
  worlds: [
   world('count', 'moon', '#9fbdcf', 'minimal', [
    item('拉昂抱金幣棉花娃', '棉花娃娃', {publicStory: '金幣原本是別在手上，搬家後怎麼找都找不到，又縫了一枚。', badge: ['有自己加工', 'heart']}),
    item('溫與虹的雙貓吊飾', '吊飾'),
    item('凱爾旅行袋造型磁鐵', '磁鐵')
   ]),
   world('stardew', 'stripes', '#b6c7a1', 'wood', [
    item('春季種子包貼紙組', '貼紙'),
    item('祝尼魔果實吊飾', '吊飾', {tags: ['祝尼魔']}),
    item('塞巴斯蒂安的青蛙布偶', '棉花娃娃')
   ]),
   world('debut', 'ring', '#ceb4d9', 'arch', [
    item('車宥進練習服棉花娃', '棉花娃娃'),
    item('TeSTAR 麥克風吊飾', '吊飾'),
    item('朴炆旲生日杯套', '杯套', {tags: ['生日應援'], badge: ['朋友送的', 'heart']})
   ])
  ]
 },
 {
  id: 'mikan',
  profile: {
   nickname: '蜜柑', universeName: '蜜柑的應援日記', accent: '#dda887',
   bio: '看比賽篇會下意識喊出聲。買手幅之前都會量櫃子，還是有兩條只能摺起來。',
   interests: ['運動漫畫', '應援手幅', '場次交換'], favoriteCharacters: '日向翔陽、蜂樂迴'
  },
  worlds: [
   world('haikyu', 'starlight', '#e5ad84', 'stepped', [
    item('烏野橘黑應援毛巾', '毛巾', {publicStory: '朋友在看完電影後塞給我的，她早就知道我會哭到要找衛生紙。', badge: ['朋友送的', 'heart']}),
    item('日向翔陽快攻剪影立牌', '壓克力立牌'),
    item('音駒隊旗布章', '布章'),
    item('垃圾場的決戰票根夾', '票根夾', {tags: ['觀影紀念']})
   ]),
   world('bluelock', 'crater', '#87a6c9', 'low', [
    item('蜂樂迴盤球動作卡', '小卡'),
    item('潔世一拼圖造型吊飾', '吊飾', {tags: ['球場主題']})
   ])
  ]
 },
 {
  id: 'rin',
  profile: {
   nickname: '凜', universeName: '旅途中的房間', accent: '#a3b9b0',
   bio: '比較常收風景和道具周邊。假日去走步道，回家再補兩集動畫。',
   interests: ['散步', '動畫美術', '道具周邊'], favoriteCharacters: '費倫、貓貓'
  },
  worlds: [
   world('frieren', 'moon', '#b5c3d1', 'vault', [
    item('欣梅爾雕像風景明信片', '小卡'),
    item('費倫剪影星空書籤', '書籤', {publicStory: '第一次送給自己的動畫周邊。書翻到哪裡，它就跟到哪裡。', badge: ['第一件周邊', 'star']}),
    item('寶箱怪收納盒', '收納盒', {tags: ['寶箱怪']})
   ]),
   world('apothecary', 'stripes', '#9eaf83', 'wood', [
    item('貓貓的藥草圖鑑筆記本', '書籍', {tags: ['植物圖鑑']}),
    item('玉葉妃花窗紙膠帶', '紙膠帶')
   ])
  ]
 },
 {
  id: 'nana',
  profile: {
   nickname: '奈奈', universeName: "Nana's Room", accent: '#ce9eb1',
   bio: '粉紅色明明說好只擺一格。可魯跟安妮亞現在已經各占一層。',
   interests: ['轉蛋', '粉色系', '動畫重看'], favoriteCharacters: '安妮亞、木之本櫻'
  },
  worlds: [
   world('spy', 'double-ring', '#b2c69c', 'low', [
    item('安妮亞花生零食收納袋', '收納袋', {tags: ['花生']}),
    item('彭德打瞌睡抱枕', '棉花娃娃'),
    item('佛傑一家家庭出遊小卡', '小卡')
   ]),
   world('sakura', 'ring', '#e4b4c8', 'arch', [
    item('小櫻星之杖吊飾', '吊飾', {publicStory: '小時候的那支玩具弄丟了。看到這個迷你版就忍不住買回來。', badge: ['童年推角', 'crown']}),
    item('可魯甜點時間轉蛋', '模型'),
    item('知世的錄影帶風貼紙', '貼紙'),
    item('庫洛牌圖樣卡套', '卡套')
   ])
  ]
 },
 {
  id: 'rain',
  profile: {
   nickname: '小雨', universeName: '雨天遊樂場', accent: '#8aafc9',
   bio: '玩遊戲很少追進度，拍照跟佈置家園倒是很勤勞。最近在找能掛在包包上的小鍋巴。',
   interests: ['遊戲攝影', '家園佈置', '角色料理'], favoriteCharacters: '香菱、三月七、莉亞'
  },
  worlds: [
   world('genshin', 'moon', '#a8c6bc', 'minimal', [
    item('香菱與鍋巴出餐立牌', '壓克力立牌'),
    item('望舒客棧晴天風景掛畫', '海報', {tags: ['璃月', '遊戲攝影']}),
    item('史萊姆造型杯墊', '杯墊')
   ]),
   world('starrail', 'ring', '#a9a9d7', 'vault', [
    item('三月七相機造型卡盒', '卡盒'),
    item('星穹列車乘車紀念票', '紀念票', {publicStory: '朋友本來說只做一張給自己，交稿前偷偷加印一份給我。', badge: ['朋友送的', 'heart']}),
    item('帕姆制服刺繡章', '布章')
   ]),
   world('stardew', 'double-ring', '#c9b184', 'stepped', [
    item('星之果實木質杯墊', '杯墊'),
    item('莉亞的木雕工作桌模型', '模型', {tags: ['微縮擺設']})
   ])
  ]
 },
 {
  id: 'maimai',
  profile: {
   nickname: '麥麥', universeName: '放學後的練團室', accent: '#db98ad',
   bio: '練貝斯三個月，最熟的還是調音。喜多一出場我就會把音量調大一格。',
   interests: ['貝斯', '樂團動畫', '演出紀念'], favoriteCharacters: '山田涼、喜多郁代'
  },
  worlds: [
   world('bocchi', 'starlight', '#d6a3b7', 'stepped', [
    item('結束樂團練團曲譜冊', '書籍'),
    item('山田涼貝斯撥片組', '撥片', {publicStory: '本來打算拿去練團，結果第一片撥到桌底就改成整盒供著。', tags: ['練團'], badge: ['練團紀念', 'ribbon']}),
    item('紙箱裡的後藤一里徽章', '徽章'),
    item('STARRY 入場券仿製卡', '紀念票')
   ])
  ]
 },
 {
  id: 'cloud',
  profile: {
   nickname: '雲朵', universeName: '雲端收藏室', accent: '#8f9ec5',
   bio: '每年都找同一群人看柯南。回家收好票根，才開始看大家在猜哪集會回收伏筆。',
   interests: ['推理動畫', '票根收藏', '壓克力'], favoriteCharacters: '灰原哀、七海建人、欣梅爾'
  },
  worlds: [
   world('conan', 'crater', '#89aabe', 'minimal', [
    item('灰原哀實驗室試管吊飾', '吊飾'),
    item('少年偵探團偵探徽章', '徽章', {tags: ['道具復刻']}),
    item('毛利偵探事務所門牌立牌', '壓克力立牌', {badge: ['場次戰利品', 'ribbon']})
   ]),
   world('jujutsu', 'double-ring', '#a49cbe', 'vault', [
    item('七海建人領帶紋樣書套', '書套'),
    item('高專校章金屬徽章', '徽章')
   ]),
   world('frieren', 'stripes', '#c4b7d2', 'low', [
    item('芙莉蓮行李箱微縮模型', '模型'),
    item('勇者一行人旅途折頁地圖', '地圖', {publicStory: '攤開才發現背面有留白，拿來記動畫裡出現過的食物。', tags: ['旅途道具']})
   ])
  ]
 },
 {
  id: 'qinghe',
  profile: {
   nickname: '青禾', universeName: '青禾的書櫃', accent: '#9bac84',
   bio: '買實體書只挑會重讀的，結果還是塞滿兩層。最近在把夾在書裡的卡片整理出來。',
   interests: ['實體書', '設定資料', '同人場'], favoriteCharacters: '韓秀英、柳清佑、伏黑惠'
  },
  worlds: [
   world('reader', 'ring', '#abb588', 'wood', [
    item('韓秀英手稿風便箋', '便箋'),
    item('星座留言便條冊', '書籍', {tags: ['星座留言']}),
    item('第四面牆藏書票', '藏書票', {publicStory: '跟小森一起挑的。本來要貼在書裡，回家還是先收進卡冊。', badge: ['一起去逛場', 'ribbon']})
   ]),
   world('debut', 'moon', '#e0acac', 'stepped', [
    item('柳清佑弓箭造型金屬書籤', '書籤'),
    item('TeSTAR 後台通行證造型卡', '小卡')
   ]),
   world('jujutsu', 'starlight', '#9999b9', 'minimal', [
    item('伏黑惠與玉犬雙面立牌', '壓克力立牌', {tags: ['玉犬']}),
    item('虎杖悠仁電影訓練票套', '票套'),
    item('獄門疆摺紙模型', '模型')
   ])
  ]
 },
 {
  id: 'mochi',
  profile: {
   nickname: '麻糬', universeName: '麻糬的小屋', accent: '#d8ad91',
   bio: '小東西比大模型好收，於是每次都多買一個。球賽跟小櫻重播都是我的下飯片。',
   interests: ['迷你模型', '魔法少女', '排球'], favoriteCharacters: '大道寺知世、月島螢'
  },
  worlds: [
   world('sakura', 'crater', '#dfb5aa', 'arch', [
    item('知世手作戰鬥服迷你衣架組', '模型'),
    item('小櫻鳥頭杖原子筆', '文具', {tags: ['封印之杖'], badge: ['每天都用', 'star']})
   ]),
   world('haikyu', 'stripes', '#e2bb90', 'low', [
    item('月島螢眼鏡造型卡夾', '卡夾'),
    item('烏野排球社球袋吊飾', '吊飾'),
    item('山口忠跳飄球連拍卡', '小卡', {publicStory: '本來只收月島，這張看到最後一格的表情就決定留下。'})
   ])
  ]
 },
 {
  id: 'haru',
  profile: {
   nickname: 'Haru', universeName: '春日紀錄', accent: '#c2ad78',
   bio: '喜歡《藥師少女的獨語》裡的花、點心和瓶罐。最近也開始畫自己家的盆栽。',
   interests: ['植物手帳', '和紙', '小器物'], favoriteCharacters: '貓貓、子翠'
  },
  worlds: [
   world('apothecary', 'moon', '#b8b58b', 'vault', [
    item('貓貓藥房的陶瓷藥罐', '陶瓷擺件', {publicStory: '在小型市集買的，蓋子可以打開，裡面現在裝著三顆備用鈕扣。', badge: ['市集帶回家', 'ribbon']}),
    item('子翠的昆蟲觀察手札', '書籍', {tags: ['昆蟲手帳']}),
    item('壬氏遞髮簪場景卡', '小卡')
   ])
  ]
 }
];

// IDs and dates also identify messages already saved in the browser.
export const DEMO_MESSAGE_VERSION = 3;
export const DEMO_MESSAGES = {
 own: [
  ['own-mori', 'mori', '2026-12-02T08:24:00+08:00', '來串門子。我平常逛場最容易被書卡攔住，明明出門前還說只看看。',
   (work, collectible) => collectible ? `《${work}》的${collectible}我有被燒到。是場次挖到的嗎？` : `原來你也喜歡《${work}》。我每次以為退坑了，看到周邊又會停下來看。`],
  ['own-rain', 'rain', '2026-12-05T21:13:00+08:00', '嗨嗨，先留個腳印～',
   (work, collectible) => collectible ? `欸，${collectible}擺在房間裡滿有感覺的！` : `是《${work}》同好！這顆先記下來，下次再來逛～`],
  ['own-mikan', 'mikan', '2026-12-09T17:42:00+08:00', '路過打個招呼！最近逛場又在想，到底還能挪哪一格出來放周邊哈哈',
   (work, collectible) => collectible ? `《${work}》同好報到！${collectible}有燒到我，剛剛又回去看了一眼哈哈` : `居然有《${work}》同好！！好奇這邊都推誰👀`],
  ['own-nana', 'nana', '2026-12-12T11:06:00+08:00', '來踩踩～有在收轉蛋的話可以找我聊，我每次都說只轉一次。',
   (work, collectible) => collectible ? `${collectible}好想收🥹 我有時候光是想要擺哪裡，就已經先把自己說服了` : `同坑！《${work}》這顆來留個腳印～`],
  ['own-haru', 'haru', '2026-12-16T22:48:00+08:00', '串個門子。我滿愛聽大家聊人生第一件周邊是怎麼買到的。',
   (work, collectible) => collectible ? `我也喜歡《${work}》。看你展示${collectible}，有點想回去翻我的收藏了。` : `《${work}》我也喜歡。每次看大家的收藏清單，都會發現自己還漏看過哪種周邊。`]
 ],
 mori: [
  ['mori-qinghe', 'qinghe', '2026-12-03T19:32:00+08:00', '第四面牆做成金屬徽章滿對味的。我收的是藏書票，到現在還捨不得貼進書裡。'],
  ['mori-sora', 'sora', '2026-12-11T22:27:00+08:00', '劉眾赫黑大衣那張好想收🥹 跟一般小卡一樣大嗎？我又在想手邊的卡套能不能裝了哈哈']
 ],
 sora: [
  ['sora-yuzu', 'yuzu', '2026-12-04T12:18:00+08:00', '出道死同好來踩踩～TeSTAR 練習室自拍那張有宥進嗎？我看到他的練習服造型就很容易手滑'],
  ['sora-qinghe', 'qinghe', '2026-12-08T20:51:00+08:00', '秀英那件帽 T 一眼就認得。平常幾乎只收紙片，這個立牌有被燒到。'],
  ['sora-mori', 'mori', '2026-12-15T07:53:00+08:00', '地鐵合照卡看得我想回去重翻開頭。我那本地鐵手帳到現在還是空白的。']
 ],
 yuzu: [
  ['yuzu-rain', 'rain', '2026-12-06T16:21:00+08:00', '種子包貼紙也太適合貼種田手帳了吧🌱 每次開新檔我都在春天排田排最久'],
  ['yuzu-mori', 'mori', '2026-12-14T09:47:00+08:00', '拉昂抱著金幣好可愛。看到是你自己補縫的，又回去看了一眼。']
 ],
 mikan: [
  ['mikan-mochi', 'mochi', '2026-12-07T23:01:00+08:00', '垃圾場那個票根夾好想收一個……我的票根還躺在書裡哈哈']
 ],
 rin: [
  ['rin-cloud', 'cloud', '2026-12-05T14:14:00+08:00', '欣梅爾雕像那張好喜歡。很想跟我的旅途地圖擺在一起。'],
  ['rin-haru', 'haru', '2026-12-13T18:37:00+08:00', '貓貓那本圖鑑有畫薄荷嗎？我最近在畫陽台那盆，葉子畫了好幾次還是不太像。']
 ],
 nana: [
  ['nana-mochi', 'mochi', '2026-12-04T20:24:00+08:00', '知世錄影帶風的貼紙！！好懂知世粉喔，這張我買到一定捨不得貼'],
  ['nana-yuzu', 'yuzu', '2026-12-08T09:11:00+08:00', '彭德抱枕看起來好適合拿來給娃當床，這個有出迷你款嗎'],
  ['nana-rin', 'rin', '2026-12-16T15:03:00+08:00', '小櫻那間的星夜窗跟粉紫櫃很搭。路過留個腳印。']
 ],
 rain: [
  ['rain-yuzu', 'yuzu', '2026-12-10T22:09:00+08:00', '莉亞的工作桌居然有模型欸，我會想把它擺在娃旁邊拍種田日常']
 ],
 cloud: [
  ['cloud-rin', 'rin', '2026-12-06T10:16:00+08:00', '拿旅途地圖記吃的，這個用法我喜歡。寶箱怪出現的地方大概還要畫個禁止靠近。'],
  ['cloud-qinghe', 'qinghe', '2026-12-14T20:45:00+08:00', '七海那個書套滿好看的。條紋夠低調，通勤看書剛剛好。']
 ]
};
