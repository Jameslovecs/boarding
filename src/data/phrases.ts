export const LANGUAGES = {
  en: { name: 'English', native: 'English', locale: 'en-US', short: 'EN', greeting: 'Hello', country: 'United States' },
  zh: { name: 'Chinese', native: '中文', locale: 'zh-CN', short: 'ZH', greeting: '你好', country: 'China' },
  ja: { name: 'Japanese', native: '日本語', locale: 'ja-JP', short: 'JA', greeting: 'こんにちは', country: 'Japan' },
  ko: { name: 'Korean', native: '한국어', locale: 'ko-KR', short: 'KO', greeting: '안녕하세요', country: 'South Korea' },
} as const;
export type Lang = keyof typeof LANGUAGES;
export const LANG_CODES = Object.keys(LANGUAGES) as Lang[];
export const CATEGORIES = ['Essentials', 'In flight', 'Airport', 'Food & drink', 'Getting around', 'At the hotel', 'Help'] as const;
export type Category = typeof CATEGORIES[number];
export type Phrase = { id: string; category: Category; text: Record<Lang, string>; pronunciation?: Partial<Record<Lang, string>> };
const rows: [Category, string, string, string, string][] = [
  ['Essentials', 'Hello.', '你好。', 'こんにちは。', '안녕하세요.'],
  ['Essentials', 'Thank you.', '谢谢。', 'ありがとうございます。', '감사합니다.'],
  ['Essentials', 'Excuse me.', '不好意思。', 'すみません。', '실례합니다.'],
  ['Essentials', 'Yes, please.', '好的，谢谢。', 'はい、お願いします。', '네, 부탁합니다.'],
  ['Essentials', 'No, thank you.', '不用了，谢谢。', 'いいえ、結構です。', '아니요, 괜찮습니다.'],
  ['Essentials', 'I do not understand.', '我不明白。', 'わかりません。', '이해하지 못했습니다.'],
  ['Essentials', 'Could you speak more slowly?', '可以说慢一点吗？', 'もう少しゆっくり話していただけますか？', '조금 더 천천히 말씀해 주시겠어요?'],
  ['Essentials', 'Could you say that again?', '可以再说一遍吗？', 'もう一度言っていただけますか？', '다시 한번 말씀해 주시겠어요?'],
  ['Essentials', 'Could you write it down?', '可以写下来吗？', '書いていただけますか？', '적어 주시겠어요?'],
  ['Essentials', 'Do you speak English?', '你会说英语吗？', '英語を話せますか？', '영어를 하실 수 있나요?'],
  ['Essentials', 'I am using a translation app.', '我正在使用翻译软件。', '翻訳アプリを使っています。', '번역 앱을 사용하고 있습니다.'],
  ['Essentials', 'Please type your reply here.', '请在这里输入您的回复。', 'ここにお返事を入力してください。', '여기에 답변을 입력해 주세요.'],
  ['In flight', 'Could I have some water, please?', '请给我一些水，好吗？', 'お水をいただけますか？', '물 좀 주시겠어요?'],
  ['In flight', 'Could I have a blanket, please?', '请给我一条毯子，好吗？', '毛布をいただけますか？', '담요 좀 주시겠어요?'],
  ['In flight', 'Could I have a pillow, please?', '请给我一个枕头，好吗？', '枕をいただけますか？', '베개 좀 주시겠어요?'],
  ['In flight', 'Where is my seat?', '我的座位在哪里？', '私の座席はどこですか？', '제 좌석은 어디인가요?'],
  ['In flight', 'I think this is my seat.', '我想这是我的座位。', 'ここは私の席だと思います。', '여기가 제 좌석인 것 같습니다.'],
  ['In flight', 'Could you help me with my bag?', '可以帮我放一下行李吗？', '荷物を手伝っていただけますか？', '짐을 도와주시겠어요?'],
  ['In flight', 'Do you have a vegetarian meal?', '有素食餐吗？', 'ベジタリアン用の食事はありますか？', '채식 기내식이 있나요?'],
  ['In flight', 'When will we land?', '我们什么时候降落？', 'いつ着陸しますか？', '언제 착륙하나요?'],
  ['In flight', 'May I get past, please?', '可以让我过去一下吗？', '通していただけますか？', '잠시 지나가도 될까요?'],
  ['In flight', 'Could you help me fill out this form?', '可以帮我填写这张表格吗？', 'この用紙の記入を手伝っていただけますか？', '이 서류 작성을 도와주시겠어요?'],
  ['Airport', 'Where is the departure gate?', '登机口在哪里？', '搭乗口はどこですか？', '탑승구는 어디인가요?'],
  ['Airport', 'Where is baggage claim?', '行李提取处在哪里？', '手荷物受取所はどこですか？', '수하물 찾는 곳은 어디인가요?'],
  ['Airport', 'I have a connecting flight.', '我需要转机。', '乗り継ぎ便があります。', '환승 항공편이 있습니다.'],
  ['Airport', 'Where do I check in?', '在哪里办理值机？', 'チェックインはどこでできますか？', '체크인은 어디서 하나요?'],
  ['Airport', 'My luggage has not arrived.', '我的行李还没有到。', '荷物が出てきません。', '제 수하물이 도착하지 않았습니다.'],
  ['Airport', 'Is this the line for security?', '这是安检的队伍吗？', 'これは保安検査の列ですか？', '이 줄이 보안 검색 줄인가요?'],
  ['Airport', 'Has the gate changed?', '登机口变了吗？', '搭乗口は変更になりましたか？', '탑승구가 변경되었나요?'],
  ['Airport', 'Where can I get a taxi?', '在哪里可以打车？', 'タクシー乗り場はどこですか？', '택시는 어디서 탈 수 있나요?'],
  ['Airport', 'I am here on vacation.', '我是来旅游的。', '観光で来ました。', '관광하러 왔습니다.'],
  ['Airport', 'I am visiting my family.', '我是来探亲的。', '家族に会いに来ました。', '가족을 만나러 왔습니다.'],
  ['Food & drink', 'Could I see the menu, please?', '可以看一下菜单吗？', 'メニューを見せていただけますか？', '메뉴 좀 보여 주시겠어요?'],
  ['Food & drink', 'I would like this one, please.', '我想要这个，谢谢。', 'これをお願いします。', '이걸로 주세요.'],
  ['Food & drink', 'Do you have vegetarian options?', '有素食选择吗？', 'ベジタリアン向けの料理はありますか？', '채식 메뉴가 있나요?'],
  ['Food & drink', 'Does this contain meat?', '这个含肉吗？', 'これには肉が入っていますか？', '이 음식에 고기가 들어 있나요?'],
  ['Food & drink', 'Not spicy, please.', '请不要放辣。', '辛くしないでください。', '맵지 않게 해 주세요.'],
  ['Food & drink', 'Could we have the bill, please?', '请结账。', 'お会計をお願いします。', '계산서 주세요.'],
  ['Food & drink', 'Can I pay by card?', '可以刷卡吗？', 'カードで払えますか？', '카드로 결제할 수 있나요?'],
  ['Food & drink', 'A table for two, please.', '请安排两个人的座位。', '二人です。席をお願いします。', '두 명 자리 부탁합니다.'],
  ['Food & drink', 'Takeaway, please.', '请打包带走。', '持ち帰りでお願いします。', '포장해 주세요.'],
  ['Food & drink', 'That was delicious. Thank you!', '很好吃，谢谢！', 'とてもおいしかったです。ありがとうございます！', '정말 맛있었습니다. 감사합니다!'],
  ['Getting around', 'Where is the nearest train station?', '最近的火车站在哪里？', '一番近い駅はどこですか？', '가장 가까운 기차역은 어디인가요?'],
  ['Getting around', 'Where is the subway station?', '地铁站在哪里？', '地下鉄の駅はどこですか？', '지하철역은 어디인가요?'],
  ['Getting around', 'How much does it cost?', '多少钱？', 'いくらですか？', '얼마인가요?'],
  ['Getting around', 'Please take me to this address.', '请带我去这个地址。', 'この住所までお願いします。', '이 주소로 가 주세요.'],
  ['Getting around', 'Does this train go to the airport?', '这趟列车去机场吗？', 'この電車は空港に行きますか？', '이 열차는 공항으로 가나요?'],
  ['Getting around', 'Which platform should I go to?', '我应该去哪个站台？', '何番ホームに行けばいいですか？', '몇 번 승강장으로 가야 하나요?'],
  ['Getting around', 'Where can I buy a ticket?', '在哪里可以买票？', '切符はどこで買えますか？', '표는 어디서 살 수 있나요?'],
  ['Getting around', 'Please stop here.', '请在这里停车。', 'ここで止めてください。', '여기서 세워 주세요.'],
  ['Getting around', 'How long does it take to walk there?', '走到那里要多久？', 'そこまで歩いてどのくらいかかりますか？', '거기까지 걸어서 얼마나 걸리나요?'],
  ['Getting around', 'Could you show me on the map?', '可以在地图上指给我看吗？', '地図で教えていただけますか？', '지도에서 보여 주시겠어요?'],
  ['At the hotel', 'I have a reservation.', '我有预订。', '予約しています。', '예약했습니다.'],
  ['At the hotel', 'What time is check-out?', '几点退房？', 'チェックアウトは何時ですか？', '체크아웃은 몇 시인가요?'],
  ['At the hotel', 'Could I leave my luggage here?', '可以把行李寄存在这里吗？', '荷物をここに預けてもいいですか？', '여기에 짐을 맡겨도 될까요?'],
  ['At the hotel', 'What is the Wi-Fi password?', '无线网络密码是什么？', 'Wi-Fiのパスワードは何ですか？', '와이파이 비밀번호가 무엇인가요?'],
  ['At the hotel', 'My room key is not working.', '我的房卡不能用了。', '部屋の鍵が使えません。', '객실 열쇠가 작동하지 않습니다.'],
  ['At the hotel', 'Could I have another towel?', '可以再给我一条毛巾吗？', 'タオルをもう一枚いただけますか？', '수건 한 장 더 주시겠어요?'],
  ['At the hotel', 'Is breakfast included?', '包含早餐吗？', '朝食は含まれていますか？', '조식이 포함되어 있나요?'],
  ['At the hotel', 'Could you call a taxi for me?', '可以帮我叫辆出租车吗？', 'タクシーを呼んでいただけますか？', '택시를 불러 주시겠어요?'],
  ['Help', 'Could you help me, please?', '请帮帮我，好吗？', '助けていただけますか？', '도와주시겠어요?'],
  ['Help', 'I am lost.', '我迷路了。', '道に迷いました。', '길을 잃었습니다.'],
  ['Help', 'I have lost my phone.', '我的手机丢了。', '携帯電話をなくしました。', '휴대전화를 잃어버렸습니다.'],
  ['Help', 'Where is the nearest restroom?', '最近的洗手间在哪里？', '一番近いトイレはどこですか？', '가장 가까운 화장실은 어디인가요?'],
  ['Help', 'I need a doctor.', '我需要医生。', '医師の診察が必要です。', '의사의 진료가 필요합니다.'],
  ['Help', 'Please call an ambulance.', '请叫救护车。', '救急車を呼んでください。', '구급차를 불러 주세요.'],
  ['Help', 'I do not feel well.', '我感觉不舒服。', '気分が悪いです。', '몸이 좋지 않습니다.'],
  ['Help', 'I have a food allergy.', '我有食物过敏。', '食物アレルギーがあります。', '음식 알레르기가 있습니다.'],
  ['Help', 'I have lost my passport.', '我的护照丢了。', 'パスポートをなくしました。', '여권을 잃어버렸습니다.'],
  ['Help', 'Please contact my family.', '请联系我的家人。', '家族に連絡してください。', '제 가족에게 연락해 주세요.'],
];
const pronunciations: Record<string, Partial<Record<Lang, string>>> = {
  'Hello.': { ja: 'Konnichiwa', zh: 'Nǐ hǎo', ko: 'Annyeonghaseyo' },
  'Thank you.': { ja: 'Arigatō gozaimasu', zh: 'Xièxie', ko: 'Gamsahamnida' },
  'Excuse me.': { ja: 'Sumimasen', zh: 'Bù hǎoyìsi', ko: 'Sillyehamnida' },
  'Could I have some water, please?': { ja: 'Omizu o itadakemasu ka?', zh: 'Qǐng gěi wǒ yìxiē shuǐ, hǎo ma?', ko: 'Mul jom jusigesseoyo?' },
  'Where is the departure gate?': { ja: 'Tōjōguchi wa doko desu ka?', zh: 'Dēngjīkǒu zài nǎlǐ?', ko: 'Tapseunggu-neun eodiingayo?' },
  'How much does it cost?': { ja: 'Ikura desu ka?', zh: 'Duōshao qián?', ko: 'Eolmaingayo?' },
  'I have a reservation.': { ja: 'Yoyaku shite imasu', zh: 'Wǒ yǒu yùdìng', ko: 'Yeyakhaetseumnida' },
  'Do you have vegetarian options?': { ja: 'Bejitarian-muke no ryōri wa arimasu ka?', zh: 'Yǒu sùshí xuǎnzé ma?', ko: 'Chaesik menyuga innayo?' },
};
export const PHRASES: Phrase[] = rows.map(([category, en, zh, ja, ko], i) => ({
  id: `phrase-${i + 1}`, category, text: { en, zh, ja, ko }, pronunciation: pronunciations[en],
}));
export function normalizeText(text: string) {
  return text.normalize('NFKC').toLowerCase().trim().replace(/[.!?。！？]+$/u, '').replace(/\s+/g, ' ');
}
export function findPhrase(text: string, from: Lang) {
  const key = normalizeText(text);
  return PHRASES.find(p => normalizeText(p.text[from]) === key);
}
