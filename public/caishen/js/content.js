// Words of the game: wishes, fortune slips, throwaway jokes and ranks. All verses are original.
export const WISHES = [
  { id: 'pay', zh: '正财', sub: '升职加薪', en: 'Steady pay: raise and promotion', tip: ['宜主动谈薪，忌替人背锅。', 'Good day to ask for the raise. Bad day to take the blame for someone else.'] },
  { id: 'luck', zh: '偏财', sub: '天降横财', en: 'Windfall: money from the sky', tip: ['宜买一张图个乐，忌买一沓。', 'One ticket is fun. A stack of them is a plan to lose.'] },
  { id: 'shop', zh: '生意', sub: '客似云来', en: 'Business: customers like clouds', tip: ['宜先照顾好老客，忌急着开分店。', 'Look after the regulars first. The second branch can wait.'] },
  { id: 'fund', zh: '理财', sub: '长红不绿', en: 'Investments: charts that only go up', tip: ['宜分散，忌听群里老师的。', 'Spread it out. Ignore the guru in the group chat.'] },
];
export const LOTS = [
  { n: 1, rank: '上上', name: '潮起东方', v: ['潮起东方日满仓', '春风送宝入华堂', '从今不问愁何处', '只数金银到月光'], en: 'The tide comes in and the storehouse fills with sun. Stop counting worries and start counting gold.', m: 1.0 },
  { n: 8, rank: '上上', name: '八方来财', v: ['八方车马聚门前', '一朵祥云落稻田', '莫道此时花未放', '今宵灯下见丰年'], en: 'Carts from all eight directions stop at your gate. The flower looks closed, but tonight the lantern already shows the harvest.', m: 1.0 },
  { n: 16, rank: '上吉', name: '轻舟顺水', v: ['轻舟顺水不须篙', '两岸灯花伴夜涛', '稳把舵盘休急躁', '前头星火渐升高'], en: 'The current is already with you. Hold the rudder, do not rush, and the lights ahead keep rising.', m: 0.85 },
  { n: 23, rank: '上吉', name: '故人送金', v: ['故人踏月叩柴扉', '袖里藏金未肯归', '一盏清茶三两语', '明朝喜鹊绕梁飞'], en: 'An old friend knocks by moonlight with gold up their sleeve. Put the kettle on and hear them out.', m: 0.85 },
  { n: 36, rank: '中吉', name: '聚沙成塔', v: ['聚沙成塔莫嫌迟', '点滴归仓自有时', '少饮三杯杯外酒', '他年换得万年枝'], en: 'Sand becomes a tower. Skip three drinks tonight and they grow into an evergreen.', m: 0.7 },
  { n: 42, rank: '中吉', name: '云开见月', v: ['云开月出照前川', '旧账翻篇是旧年', '且把心头石放下', '财神已在路中间'], en: 'The clouds part and old accounts belong to last year. Put the stone down: the God of Wealth is halfway here.', m: 0.7 },
  { n: 55, rank: '中吉', name: '梅开墙角', v: ['墙角梅花耐得寒', '一层风雪一层丹', '莫看邻家红似火', '春来自有满庭欢'], en: 'The plum in the corner turns redder with every snow. Never mind the neighbours: spring will fill your own yard.', m: 0.7 },
  { n: 66, rank: '上上', name: '六六大顺', v: ['六六顺风灯火长', '一街金粉一街香', '财来不必高声唤', '自有心香引过墙'], en: 'A long street of lights and gold dust. No need to shout for money: a sincere heart guides it over the wall.', m: 1.0 },
  { n: 77, rank: '中平', name: '鱼动水纹', v: ['鱼未上钩竿莫收', '水纹已动在前头', '贪多易断丝中线', '一尾鲜肥胜满舟'], en: 'Nothing on the hook yet, but the water just moved. One good fish beats a boatful.', m: 0.55 },
  { n: 88, rank: '上上', name: '财神敲门', v: ['双八临门鼓乐喧', '财神踏浪到门前', '红包塞满双衣袖', '笑问来年几亩田'], en: 'Double eight at the door, drums and all. The God of Wealth surfs in and stuffs red envelopes up both your sleeves.', m: 1.0 },
  { n: 99, rank: '中平', name: '先睡一觉', v: ['算盘打到五更天', '不若先寻一枕眠', '醒后精神添百倍', '再来数你口袋钱'], en: 'You have been counting until dawn. Sleep first, then come back and count what is in your pocket.', m: 0.55 },
];
// Things you can bow to for no reason at all: name, where, reach in metres, line
export const GREET = [
  { id: 'god', zh: '财神爷', at: [0, 3.6, -10.6], r: 9, line: ['财神爷微微一笑。', 'The God of Wealth smiles, very slightly.'] },
  { id: 'lion', zh: '石狮子', at: [-4.75, 1.3, 1.7], r: 5, line: ['石狮：别拜我，我只看门。', 'Stone lion: "Not me. I just do the door."'] },
  { id: 'lioness', zh: '母狮子', at: [4.75, 1.3, 1.7], r: 5, line: ['母狮：拜完记得关灯。', 'Lioness: "Turn the lights off when you leave."'] },
  { id: 'cat', zh: '橘猫', at: [3.05, 0.7, 2.7], r: 4.5, line: ['橘猫：算你懂事。', 'The cat: "Finally, some respect."'] },
  { id: 'sea', zh: '大海', at: [0, 1.0, 60], r: 80, line: ['大海：财源滚滚，来了来了。', 'The sea: "Wealth in waves. Coming, coming."'] },
  { id: 'hotel', zh: '粉红酒店', at: [-22.5, 7, 7], r: 34, line: ['拜错了，那是酒店。不过它确实很会赚钱。', 'Wrong building, that is a hotel. It does make money though.'] },
  { id: 'hotel2', zh: '蓝色酒店', at: [22.5, 8, 7], r: 34, line: ['前台：先生女士，办理入住吗？', 'Front desk: "Checking in?"'] },
  { id: 'tree', zh: '金桔树', at: [6.6, 1.1, 0.7], r: 4.5, line: ['金桔树：大吉大利，不许偷摘。', 'Kumquat tree: "Good luck. No picking."'] },
  { id: 'gate', zh: '牌坊', at: [0, 4.9, 15], r: 11, line: ['牌坊：财运亨通，请进。', 'The gate: "Fortune flows freely. Come on in."'] },
  { id: 'bell', zh: '大钟', at: [-9.6, 2.0, 4.4], r: 5, line: ['大钟嗡了一声，当作回礼。', 'The bell hums back, politely.'] },
];
export const RANKS = [
  [0.9, '财神亲选', 'Hand-picked by the God of Wealth'], [0.76, '财源滚滚', 'Money in waves'], [0.58, '小富即安', 'Comfortably lucky'], [0, '心诚待发', 'Sincere, pending payout'],
];
export const HAZARDS = [['账单', 'BILL'], ['税单', 'TAX'], ['还款日', 'DUE'], ['加班', 'OVERTIME']];
