import { l, type ReferenceSource } from './reference-model';
import type { Localized } from './content';

export const appsChecked = '2026-10-18';
export const appCategories = {
  all: l('Все задачи', 'All tasks', 'すべて'),
  safety: l('Безопасность', 'Safety', '防災'),
  language: l('ИИ и перевод', 'AI & translation', 'AI・翻訳'),
  transport: l('Транспорт', 'Transport', '交通'),
  communication: l('Общение', 'Communication', '連絡'),
  payments: l('Оплата', 'Payments', '支払い'),
  home: l('Быт', 'Daily life', '暮らし'),
};
export type AppCategory = keyof typeof appCategories;
export interface ArrivalApp {
  id: string; name: string; category: Exclude<AppCategory, 'all'>;
  when: Localized; purpose: Localized; steps: Localized[]; caution: Localized;
  link: ReferenceSource; sources: ReferenceSource[];
}
const source = (title: string, url: string): ReferenceSource => ({ title, url });
const s = {
  nerv: source('NERV · Download & features', 'https://nerv.app/en/about.html'),
  nervSetup: source('NERV · Notifications & setup', 'https://nerv.app/en/support.html'),
  safety: source('JNTO · Safety tips', 'https://www.jnto.go.jp/safety-tips/eng/app.html'),
  ai: source('ChatGPT · Image inputs', 'https://learn.chatgpt.com/docs/image-inputs'),
  nav: source('NAVITIME · Japan Travel', 'https://static.japan.travel.navitime.com/app-lp/en/index.html'),
  translate: source('Google Translate · Camera', 'https://support.google.com/translate/answer/6142483?hl=en'),
  offline: source('Google Translate · Offline languages', 'https://support.google.com/translate/answer/6142473?hl=en'),
  line: source('LINE · Registration', 'https://help.line.me/line/smartphone?contentId=20001192&lang=en'),
  suica: source('Apple · Suica / PASMO in Wallet', 'https://support.apple.com/ja-jp/108772'),
  android: source('JR East · Mobile Suica FAQ', 'https://www.jreast.co.jp/mobilesuica/faq/others.html'),
  paypay: source('PayPay · Requirements', 'https://paypay.ne.jp/help/c0032/'),
  paypaySetup: source('PayPay · Registration', 'https://paypay.ne.jp/help/c0009/'),
  go: source('GO · Download & how to use', 'https://go.goinc.jp/en'),
  garbage: source('ThreeR · さんあ〜る', 'https://threer.delight-system.co.jp/'),
};
const early = l('До вылета / в первый день', 'Before departure / day one', '出発前・初日');
const later = l('После обустройства', 'After settling in', '生活が整ってから');
const optional = l('По необходимости', 'As needed', '必要に応じて');

export const arrivalApps: ArrivalApp[] = [
  {
    id: 'nerv', name: 'NERV', category: 'safety', when: early,
    purpose: l('Чтобы получать предупреждения о землетрясениях, цунами и опасной погоде, а не узнавать о них случайно. Есть японский и английский.', 'Earthquake, tsunami and severe-weather information, with Japanese and English support.', '地震・津波・危険な気象の情報を確認。日本語・英語に対応。'),
    steps: [
      l('Открой официальный сайт → магазин своего телефона. Установи приложение, выбери язык и добавь место проживания.', 'Open the official website and your phone’s store. Install, choose a language and register your home area.', '公式サイトから端末のストアへ。インストール後、言語と居住地域を設定。'),
      l('Разреши уведомления. Для критических оповещений настрой постоянный доступ к местоположению; на iPhone также включи фоновое обновление.', 'Allow notifications. Critical alerts require always-on location access; on iPhone also enable Background App Refresh.', '通知を許可。緊急通知用に位置情報を常に許可し、iPhoneはバックグラウンド更新も有効に。'),
      l('Menu → Settings → Push Notifications → Test Notifications: проверь оповещение заранее, в подходящем месте — звук может быть громким.', 'Use Menu → Settings → Push Notifications → Test Notifications beforehand, somewhere suitable for a loud alert.', 'Menu → Settings → Push Notifications → Test Notificationsで事前確認。大きな音が出てもよい場所で行います。'),
    ],
    caution: l('Оповещение может опоздать или не прийти. Не жди приложения, если уже ощущаешь опасность; следуй местным указаниям. Основные функции бесплатны, есть платные дополнения.', 'Alerts may arrive late or not at all. Do not wait for the app when danger is apparent; follow local instructions. Core features are free; optional extras are paid.', '通知は遅れたり届かなかったりします。危険を感じたら通知を待たず、地域の指示に従ってください。基本無料、一部有料。'),
    link: s.nerv, sources: [s.nervSetup],
  },
  {
    id: 'ai', name: 'ChatGPT / AI', category: 'language', when: early,
    purpose: l('Рекомендация автора: для перевода и объяснений рекомендую ИИ-помощника, например ChatGPT. Можно попросить объяснить смысл письма, разобрать непонятные слова и подготовить вежливый ответ, а не только перевести фразу.', 'Author’s recommendation: use an AI assistant such as ChatGPT for translation and explanations. Ask about a letter’s meaning, unfamiliar wording and a polite reply, rather than only translating a sentence.', '筆者のおすすめ：翻訳と説明にはChatGPTなどのAIも活用。文章の意味、分からない表現、丁寧な返事を相談できます。'),
    steps: [
      l('Открой официальный сервис и проверь доступность для своей страны и аккаунта. Начни с короткого текста без личных данных.', 'Open the official service and check availability for your country and account. Start with a short text without personal data.', '公式サービスで国・アカウントの利用条件を確認。個人情報を含まない短文から始めます。'),
      l('Вставь текст или, если функция доступна, чёткую фотографию. Заранее закрой имя, адрес, номера документов, банковские данные и QR-коды.', 'Paste text or, if available, attach a clear photo. First remove names, addresses, document numbers, bank details and QR codes.', '文章を貼り付けるか、機能が使える場合は鮮明な写真を添付。氏名・住所・書類番号・口座情報・QRコードは先に隠します。'),
      l('Укажи ситуацию и цель: «письмо от школы; нужен перевод на русский и что от меня требуется». Сверь суммы, даты, отрицания и имена с оригиналом; готовые запросы — ниже.', 'State the context and goal: “a school letter; translate and explain what I need to do”. Check amounts, dates, negatives and names against the original; prompt templates are below.', '「学校からの手紙。翻訳と必要な行動を説明して」など状況と目的を指定。金額・日付・否定表現・固有名詞は原文と照合。下に依頼文の例があります。'),
    ],
    caution: l('ИИ может ошибиться или додумать отсутствующее. Это рекомендация по удобству, не обещание более точного перевода. Договоры, диагнозы, визовые и налоговые решения проверяй у специалиста; в экстренной ситуации не трать время на ИИ. Доступ, лимиты и функции зависят от сервиса.', 'AI may make mistakes or invent missing information. This is a convenience recommendation, not a claim of greater accuracy. Verify legal, medical, immigration and tax matters with a professional; do not delay emergency action for AI. Access, limits and features vary.', 'AIは誤訳や補完をすることがあります。便利さのおすすめで、精度の保証ではありません。契約・医療・在留・税務は専門家に確認し、緊急対応を遅らせないでください。利用条件・上限・機能はサービス次第です。'),
    link: source('ChatGPT · Official service', 'https://chatgpt.com/'), sources: [s.ai],
  },
  {
    id: 'navitime', name: 'Japan Travel by NAVITIME', category: 'transport', when: early,
    purpose: l('Чтобы разобраться с поездами, пересадками и дорогой от аэропорта до жилья. Полезен и для поездок между городами.', 'Plan trains, transfers and the journey from the airport to your accommodation, as well as trips between cities.', '空港から住まいへの移動、電車の乗り換え、都市間の旅行を計画します。'),
    steps: [
      l('Установи приложение по ссылке разработчика. Введи точку отправления и точный адрес или станцию назначения.', 'Install through the developer’s page. Enter your starting point and the exact address or destination station.', '開発元のページから導入。出発地と正確な住所・到着駅を入力。'),
      l('Задай дату и время поездки. Сравни пересадки, длительность и стоимость, а не только первую строку выдачи.', 'Set the travel date and time. Compare transfers, duration and cost instead of choosing the first result blindly.', '移動日時を設定し、乗換回数・所要時間・費用を比較。最初の候補だけで決めないようにします。'),
      l('Сохрани название станции и маршрут. На месте сверь направление поезда с табло; при задержке пересчитай путь.', 'Save the station name and route. Check the train direction on station displays and reroute after disruptions.', '駅名と経路を保存。現地の案内で行先を確認し、遅延時は再検索。'),
    ],
    caution: l('Не считай все функции бесплатными: проверь условия в магазине. Поисковый маршрут не является билетом и не гарантирует отсутствие изменений в движении.', 'Check store terms for paid features. A route result is not a ticket or a guarantee against service changes.', '有料機能はストアで確認。検索結果は乗車券ではなく、運行変更がない保証でもありません。'),
    link: s.nav, sources: [s.nav],
  },
  {
    id: 'line', name: 'LINE', category: 'communication', when: early,
    purpose: l('Чтобы переписываться с людьми и организациями, которые используют LINE. Это отдельный канал связи, а не замена официальным письмам.', 'Message people and organisations that use LINE. It is another communication channel, not a substitute for formal correspondence.', 'LINEを使う相手・団体との連絡に。正式な書面の代わりにはしません。'),
    steps: [
      l('Установи официальное приложение. Если аккаунт уже есть, выбери перенос / вход, а не создание нового.', 'Install the official app. If you already have an account, transfer or sign in rather than creating another.', '公式アプリを導入。既存アカウントがあれば新規作成せず引き継ぎ・ログイン。'),
      l('При регистрации в Японии подтверди мобильный номер через SMS или поддерживаемый голосовой звонок. Номера 050 и виртуальные номера не подходят.', 'For registration in Japan, verify a mobile number by SMS or a supported voice call. 050 and virtual numbers are not supported.', '日本での新規登録は携帯番号をSMSまたは対応する音声通話で認証。050・仮想番号は使えません。'),
      l('Добавь нужный контакт, проверь имя получателя и отправь короткое сообщение. Настрой уведомления и резервное копирование по инструкции приложения.', 'Add the intended contact, check who it is and send a short message. Configure notifications and backups using the app’s instructions.', '相手を確認して連絡先を追加し、短いメッセージを送信。通知とバックアップをアプリの案内で設定。'),
    ],
    caution: l('Повторная регистрация номера, уже связанного с аккаунтом, может удалить старый аккаунт. Не передавай коды подтверждения другим людям.', 'Registering a number already linked to an account can delete the old account. Never share verification codes.', '登録済み番号で新規登録すると以前のアカウントが削除される場合があります。認証コードは他人に渡さないでください。'),
    link: s.line, sources: [s.line],
  },
  {
    id: 'suica', name: 'Suica / PASMO', category: 'transport', when: early,
    purpose: l('Чтобы оплачивать проезд и покупки в поддерживаемых местах касанием телефона. Это электронная транспортная карта, не приложение поиска маршрута.', 'Tap your phone for transit and purchases at supported locations. This is a transport card, not a route planner.', '対応する交通機関・店舗でスマートフォンをかざして支払い。経路検索ではなく交通系ICです。'),
    steps: [
      l('Сначала проверь совместимость телефона. iPhone и Android требуют разных действий; для Android проверь список Mobile Suica и поддержку おサイフケータイ.', 'Check device compatibility first. iPhone and Android differ; for Android check the Mobile Suica list and Osaifu-Keitai support.', 'まず端末の対応を確認。iPhoneとAndroidは手順が異なり、Androidは対応機種一覧とおサイフケータイを確認。'),
      l('На совместимом iPhone: Wallet → «+» → транспортная карта → Suica / PASMO, затем следуй инструкции. На Android используй инструкцию JR East для своей модели.', 'On a compatible iPhone: Wallet → + → Transit Card → Suica / PASMO, then follow the prompts. On Android follow JR East’s instructions for your model.', '対応iPhoneはWalletの「＋」→交通系ICカード→Suica・PASMO。Androidは機種に合うJR東日本の手順へ。'),
      l('Пополни небольшую сумму доступным способом, проверь баланс и настройку карты для проезда. Если телефон не подходит, выбери физическую IC-карту.', 'Add a small balance using a supported method and check the transit-card setting. Use a physical IC card if your phone is incompatible.', '対応方法で少額をチャージし、残高と交通カード設定を確認。非対応端末なら物理ICカードを検討。'),
    ],
    caution: l('NFC сам по себе не гарантирует поддержку. Не все банковские карты подходят для пополнения; междугородние экспрессы и синкансэн могут требовать отдельных билетов.', 'NFC alone is not enough. Not every bank card can top up; intercity express trains and Shinkansen may need separate tickets.', 'NFCだけでは対応を保証しません。チャージできない銀行カードもあり、特急・新幹線は別のきっぷが必要な場合があります。'),
    link: s.suica, sources: [s.android],
  },
  {
    id: 'paypay', name: 'PayPay', category: 'payments', when: later,
    purpose: l('Для оплаты в магазинах, где принимают PayPay. Подключать удобнее после получения японского номера, а не делать обязательным условием первого дня.', 'Pay at merchants accepting PayPay. Set it up after getting a Japanese number; it is not a day-one requirement.', 'PayPay対応店舗で支払い。日本の電話番号を用意してからでよく、来日初日の必須条件ではありません。'),
    steps: [
      l('Проверь, что на смартфоне можно принимать SMS на японский мобильный номер. Иностранный номер не подходит.', 'Check that your smartphone receives SMS on a Japanese mobile number. Overseas numbers are not accepted.', 'スマートフォンで日本の携帯番号宛のSMSを受け取れるか確認。海外番号は使えません。'),
      l('Установи PayPay и пройди регистрацию по официальной инструкции. Выбери доступный тебе способ оплаты / пополнения, не привязывай чужие реквизиты.', 'Install and register following the official instructions. Choose a payment or top-up method available to you; do not link someone else’s credentials.', '公式手順で導入・登録。自分が使える支払い・チャージ方法を選び、他人の情報は登録しません。'),
      l('Перед оплатой проверь магазин и сумму. Покажи штрихкод или отсканируй код магазина по его инструкции; дождись подтверждения операции.', 'Check the merchant and amount. Present your barcode or scan the merchant code as instructed, then wait for payment confirmation.', '店名・金額を確認。案内に従ってバーコード提示または店のコード読取りを行い、完了を確認。'),
    ],
    caution: l('Доступные способы пополнения и необходимость проверки личности зависят от функции. Не считай PayPay заменой банковскому счёту или гарантированным способом перевода денег из-за границы.', 'Funding options and identity checks depend on the feature. PayPay is not a replacement for a bank account or a guaranteed overseas remittance method.', '入金方法・本人確認は機能ごとに異なります。銀行口座や海外送金手段の代わりと考えないでください。'),
    link: s.paypaySetup, sources: [s.paypay],
  },
  {
    id: 'garbage', name: 'さんあ〜る / ThreeR', category: 'home', when: later,
    purpose: l('Чтобы понимать, какой мусор и в какой день выносить. Особенно полезно после заселения: правила привязаны к конкретному адресу.', 'Check what waste to put out and on which day after moving in. Rules depend on your address.', '入居後、ごみの分別方法と収集日を確認。住所ごとのルールに従います。'),
    steps: [
      l('Найди на сайте своего города раздел ごみ и проверь, рекомендует ли он さんあ〜る или другое приложение.', 'Find the ごみ section on your municipality’s website and check whether it supports ThreeR or another app.', '自治体サイトの「ごみ」で、さんあ〜る等の対応アプリを確認。'),
      l('Установи приложение и выбери муниципалитет, район и нужный календарь. Сверь его с памяткой для дома.', 'Install, select your municipality, district and collection calendar. Compare it with your building’s instructions.', '自治体・地区・収集カレンダーを設定し、建物の案内と照合。'),
      l('Включи напоминание на удобное время. Перед выбросом незнакомого предмета найди его в справочнике сортировки.', 'Enable a convenient reminder. Look up unfamiliar items in the sorting guide before disposing of them.', '都合のよい時刻に通知を設定。分別が不明な物は辞典で確認してから出します。'),
    ],
    caution: l('Поддерживаются не все города. Языки, функции, крупногабаритный мусор и правила вывоза проверяются отдельно по муниципалитету.', 'Not every municipality is supported. Languages, features, bulky-waste procedures and collection rules vary locally.', '全自治体には対応していません。言語・機能・粗大ごみ・収集ルールは自治体ごとに確認。'),
    link: s.garbage, sources: [s.garbage],
  },
  {
    id: 'go', name: 'GO', category: 'transport', when: optional,
    purpose: l('Чтобы вызвать такси и заранее указать место посадки и адрес. Полезно с багажом или когда общественный транспорт неудобен.', 'Request a taxi with a pickup point and destination, useful with luggage or when public transport is inconvenient.', '乗車場所と目的地を指定してタクシーを依頼。荷物が多い時などに便利。'),
    steps: [
      l('Установи GO с официальной страницы и проверь район обслуживания. Зарегистрируйся, подтвердив поддерживаемый номер.', 'Install from the official page and check service coverage. Register and verify a supported phone number.', '公式ページから導入し、対応エリアを確認。対応する電話番号で認証・登録。'),
      l('Выбери доступный способ оплаты. Укажи точку посадки на нужной стороне улицы и точный адрес назначения.', 'Choose an available payment method. Set the pickup on the correct side of the street and enter the exact destination.', '使える支払方法を設定。道路の正しい側に乗車地点を置き、目的地を正確に入力。'),
      l('До заказа проверь показанные условия и сборы. При посадке сверь номер назначенной машины; после поездки сохрани квитанцию.', 'Review the displayed terms and fees before ordering. Match the assigned vehicle before boarding and keep the receipt.', '注文前に表示された条件・料金を確認。指定車両と照合して乗り、領収書を保存。'),
    ],
    caution: l('Такси и доступность машин не гарантированы в любом месте и в любое время. Не заказывай машину ради проверки приложения: заказ и отмена могут повлечь расходы.', 'Vehicles are not guaranteed everywhere or at all times. Do not request a ride just to test the app; orders and cancellations can incur charges.', 'いつでもどこでも配車できる保証はありません。テスト注文はせず、注文・取消に費用が発生し得る点に注意。'),
    link: s.go, sources: [s.go],
  },
  {
    id: 'google-translate', name: 'Google Translate', category: 'language', when: optional,
    purpose: l('Запасной вариант к ИИ: быстро прочитать вывеску или упаковку через камеру. Полезен, когда не нужен подробный разбор ситуации.', 'A backup to AI for quickly reading signs or packaging through the camera, without a detailed explanation.', 'AIの補助として、看板・包装をカメラで素早く読む時に。詳しい説明が不要な場面向け。'),
    steps: [
      l('Установи официальное приложение и выбери японский → русский или другую нужную пару.', 'Install the official app and choose Japanese → your language.', '公式アプリを導入し、日本語と必要な言語を選択。'),
      l('Для надписи открой камеру, разреши доступ и наведи на чёткий текст. Для сообщения вставь сам текст.', 'For a sign, open the camera, allow access and frame readable text. For a message, paste the text itself.', '看板はカメラを許可して鮮明に写し、メッセージならテキストを貼り付けます。'),
      l('Если язык доступен для скачивания, загрузи его заранее. Проверь нужный режим без сети до того, как он понадобится.', 'Download languages offered for offline use beforehand. Test the needed mode without a connection before relying on it.', 'オフライン用言語が提供されていれば事前取得。必要な機能が通信なしで動くか先に確認。'),
    ],
    caution: l('Офлайн доступны не все функции и языки. Распознавание мелкого текста и перевод могут ошибаться; важные суммы и условия проверяй отдельно.', 'Not all features and languages work offline. Small-text recognition and translation can be wrong; verify important amounts and conditions.', '全機能・言語がオフライン対応ではありません。小さい文字や翻訳は誤ることがあるため、重要な金額・条件は別途確認。'),
    link: source('Google Translate · Official service', 'https://translate.google.com/'), sources: [s.translate, s.offline],
  },
  {
    id: 'safety-tips', name: 'Safety tips', category: 'safety', when: optional,
    purpose: l('Многоязычная альтернатива для предупреждений о бедствиях и инструкций для иностранцев. Сравни с NERV и выбери понятный тебе вариант.', 'A multilingual alternative for disaster alerts and instructions for foreign residents and visitors. Compare with NERV and choose what you understand best.', '外国人向けの災害通知と案内。NERVと比べ、自分に分かりやすいものを選べます。'),
    steps: [
      l('Перейди со страницы JNTO в официальный магазин и установи Safety tips.', 'Use JNTO’s links to install Safety tips from an official store.', 'JNTOのリンクから公式ストアでSafety tipsを導入。'),
      l('Выбери поддерживаемый язык, настрой места получения информации и разреши уведомления.', 'Choose a supported language, configure locations and allow notifications.', '対応言語と情報を受け取る地点を設定し、通知を許可。'),
      l('Заранее открой инструкции действий и фразы для обращения за помощью. Проверь, что понимаешь обозначения предупреждений.', 'Read the action guides and help-seeking phrases beforehand. Check that you understand alert terminology.', '行動フロー・助けを求める表現を事前確認。警報の意味を把握しておきます。'),
    ],
    caution: l('Русского нет в текущем списке языков JNTO. Приложение не заменяет указаний местных властей; установка двух приложений не гарантирует получение предупреждений.', 'Russian is not on JNTO’s current language list. The app does not replace local instructions; installing two apps does not guarantee alerts.', 'JNTOの現行言語一覧にロシア語はありません。自治体の指示を優先。2つのアプリを入れても通知の到着は保証されません。'),
    link: s.safety, sources: [s.safety],
  },
];

export const aiPrompts = [
  {
    id: 'letter', title: l('Перевести письмо', 'Translate a letter', '手紙を翻訳'),
    text: l('Это письмо от [школы / города / арендодателя]. Переведи с японского на русский, сохрани суммы, даты, отрицания и условия. Затем отдельно объясни: кто пишет, что от меня требуется, какой срок прямо указан. Не додумывай пропуски: если текст неразборчив или информации нет, скажи об этом. Текст без личных данных: […]', 'This is a letter from [school / municipality / landlord]. Translate Japanese into English, preserving amounts, dates, negatives and conditions. Separately explain who is writing, what they request and any explicitly stated deadline. Do not fill gaps: flag unreadable or missing information. Text with personal data removed: […]', 'これは［学校・自治体・貸主］からの手紙です。日本語を［希望言語］に翻訳し、金額・日付・否定・条件を保持してください。送信者、求められる行動、明記された期限を別に説明。不明・判読不能な箇所は補わず指摘してください。個人情報を除いた本文：[…]'),
  },
  {
    id: 'reply', title: l('Написать ответ', 'Write a reply', '返事を作成'),
    text: l('Помоги написать короткий вежливый ответ на японском для [школы / арендодателя]. Хочу сообщить: […]. Не добавляй обещаний, согласия с условиями или фактов, которых я не указал. После японского текста дай русский перевод и чтение сложных слов. Если не хватает важной информации, сначала спроси.', 'Write a short polite reply in Japanese to [school / landlord]. I want to say: […]. Do not add promises, acceptance of terms or facts I did not provide. Follow it with an English translation and readings of difficult words. Ask first if key information is missing.', '［学校・貸主］へ短く丁寧な日本語の返事を作ってください。伝えたい内容：[…]。指定していない約束・条件への同意・事実を加えないでください。［希望言語］への訳と難しい語の読みも付け、重要な情報が足りなければ先に質問してください。'),
  },
  {
    id: 'notice', title: l('Разобрать уведомление', 'Explain a notice', '通知を理解'),
    text: l('Объясни простыми словами это японское уведомление. Отдельно выпиши указанные в нём суммы, даты, необходимые действия и контакты. Отличай текст документа от своих пояснений. Не делай вывод о том, обязан ли я платить или имею ли право на льготу: укажи, какие вопросы нужно задать отправителю. Личные данные убраны: […]', 'Explain this Japanese notice in plain language. List the amounts, dates, requested actions and contacts actually stated. Separate the document’s wording from your explanation. Do not decide whether I owe money or qualify for support; list questions to ask the sender. Personal data removed: […]', 'この日本語の通知をやさしく説明し、記載された金額・日付・必要な行動・連絡先を整理してください。原文と解説を区別。支払義務や支援の対象かは判断せず、発行元に尋ねる質問を挙げてください。個人情報削除済み：[…]'),
  },
];
