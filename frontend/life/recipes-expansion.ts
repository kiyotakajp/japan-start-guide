import {text as t} from './types';
import type {Recipe} from './types';

/** Original simplified adaptations. Prices come from editable catalogue inputs;
 * timings are estimates, not results of kitchen testing. Stable IDs are append-only. */
export const additionalRecipes:readonly Recipe[]=[
 {
  id:'shogayaki',image:'shogayaki-v1.webp',name:t('Свинина с имбирём и рисом','Ginger pork with rice','豚のしょうが焼きとご飯'),japanese:'豚のしょうが焼き',minutes:20,difficulty:'easy',equipment:'pan',
  ingredients:[{product:'rice',amount:75},{product:'pork',amount:120},{product:'onion',amount:60},{product:'cabbage',amount:100},{product:'ginger',amount:8},{product:'soy',amount:12},{product:'sugar',amount:5},{product:'oil',amount:5}],allergens:['pork','soy','wheat'],
  steps:[
   t('Приготовь рис отдельно. Нарежь лук и капусту. Натри имбирь и смешай с соевым соусом, сахаром и 20 мл воды.','Cook rice separately. Slice onion and cabbage. Grate ginger and mix with soy sauce, sugar and 20 ml water.','米を別に炊き、玉ねぎとキャベツを切ります。しょうがをすりおろし、しょうゆ、砂糖、水20mlと混ぜます。'),
   t('На половине масла потуши капусту до мягкости и переложи на чистую тарелку.','Cook cabbage in half the oil until tender and transfer to a clean plate.','油の半量でキャベツを柔らかく炒め、清潔な皿に取り出します。'),
   t('Добавь оставшееся масло. Обжарь лук, затем свинину, разделяя ломтики. Не переполняй сковороду: несколько порций готовь партиями.','Add the remaining oil. Fry onion, then pork, separating the slices. Cook several servings in batches rather than crowding the pan.','残りの油で玉ねぎ、豚肉の順に炒め、肉を広げます。多い場合は詰め込まず、数回に分けます。'),
   t('Влей имбирный соус и полностью приготовь мясо, не ориентируясь только на цвет. Слегка выпари соус. Чистой посудой подай с капустой и рисом.','Add the ginger sauce and cook pork thoroughly, not judging by colour alone. Reduce the sauce slightly and serve with cabbage and rice using clean utensils.','たれを加え、色だけで判断せず肉の中まで十分加熱。軽く煮詰め、清潔な器具でキャベツ、ご飯と盛ります。'),
  ],
  tip:t('Свинину прогрей в центре до 75 °C минимум на 1 минуту. Рис учтён сухим весом: 75 г на порцию; время — без его варки. Это упрощённая версия без саке и мирина.','Heat pork at its centre to 75°C for at least one minute. Rice is included as 75 g dry per serving; cooking time excludes rice. This simplified version omits sake and mirin.','豚肉の中心を75℃で1分以上加熱。米は1人分75gの乾燥重量で、時間に炊飯は含みません。酒・みりんを使わない簡単アレンジです。'),
 },
 {
  id:'mushroom-udon',image:'mushroom-udon-v1.webp',name:t('Удон с грибами и тофу','Mushroom and tofu udon soup','きのこと豆腐のうどん'),japanese:'きのこと豆腐のうどん',minutes:20,difficulty:'easy',equipment:'pot',
  ingredients:[{product:'udon',amount:200},{product:'mushrooms',amount:80},{product:'tofu',amount:100},{product:'cabbage',amount:60},{product:'soy',amount:10},{product:'dashi',amount:1.5}],allergens:['soy','wheat','fish'],
  steps:[
   t('Срежь основание симэдзи и раздели грибы. Капусту нарежь, тофу отцеди и нарежь кубиками.','Trim the shimeji base and separate the mushrooms. Chop cabbage, drain tofu and cut into cubes.','しめじの石づきを取ってほぐし、キャベツを切り、豆腐は水を切って角切りにします。'),
   t('Налей в кастрюлю 300 мл воды. Добавь даси по инструкции; 1,5 г на одну порцию — расчётный ориентир, концентрация зависит от марки. Добавь соевый соус.','Put 300 ml water in a pot. Add dashi following its packet; 1.5 g per serving is a planning amount and strength varies by brand. Add soy sauce.','鍋に水300mlを入れ、だしは袋の表示に合わせて加え、しょうゆを入れます。1人分1.5gは計算用の目安で、濃さは商品により異なります。'),
   t('Положи грибы и капусту, провари до мягкости и полной готовности грибов. Добавь тофу и прогрей.','Add mushrooms and cabbage, simmer until tender and mushrooms are fully cooked, then add tofu and heat through.','しめじとキャベツを入れ、柔らかくきのこに十分火が通るまで煮て、豆腐を加えて温めます。'),
   t('Добавь готовый удон и провари по его упаковке. Если лапше нужна отдельная подготовка, сначала выполни её. Подавай горячим.','Add pre-cooked udon and heat as directed on its packet. If the noodles need separate preparation, do that first. Serve hot.','ゆでうどんを加え、袋の表示どおり加熱します。別の下準備が必要な商品は先に準備し、温かいうちに盛ります。'),
  ],
  tip:t('Грибы используй только покупные съедобные и полностью готовь. Это не вегетарианский рецепт по умолчанию: даси может содержать рыбу. Рис в это блюдо не входит.','Use shop-bought edible mushrooms and cook fully. This is not vegetarian by default: dashi may contain fish. No rice is included in this dish.','市販の食用きのこを使い、十分加熱。だしは魚を含む場合があるため、標準ではベジタリアン向けではありません。米は含みません。'),
 },
 {
  id:'tomato-egg',image:'tomato-egg-v1.webp',name:t('Рис с помидорами и яйцом','Tomato and egg rice bowl','トマトと卵の丼'),japanese:'トマトと卵の丼',minutes:15,difficulty:'easy',equipment:'pan',
  ingredients:[{product:'rice',amount:75},{product:'tomato',amount:180},{product:'egg',amount:2},{product:'soy',amount:8},{product:'sugar',amount:2},{product:'oil',amount:5}],allergens:['egg','soy','wheat'],
  steps:[
   t('Рис приготовь отдельно. Вымой помидоры, убери плодоножку и нарежь дольками. В чистой миске взбей яйца.','Cook rice separately. Wash tomatoes, remove stems and cut into wedges. Beat eggs in a clean bowl.','米を別に炊き、トマトを洗ってへたを取り、くし形に切ります。清潔な器で卵を溶きます。'),
   t('На половине масла приготовь яйца до полного схватывания. Переложи на чистую тарелку.','Use half the oil to scramble the eggs until fully set. Transfer to a clean plate.','油の半量で卵を完全に固まるまで炒め、清潔な皿に取り出します。'),
   t('Добавь оставшееся масло и обжарь помидоры до мягкости. Добавь соевый соус и сахар, прогрей.','Add remaining oil and cook tomatoes until soft. Add soy sauce and sugar and heat through.','残りの油でトマトを柔らかく炒め、しょうゆと砂糖を加えて加熱します。'),
   t('Верни яйца, аккуратно перемешай и равномерно прогрей. Выложи на свежеприготовленный рис.','Return the eggs, fold gently and heat evenly throughout. Serve over freshly cooked rice.','卵を戻して優しく混ぜ、全体を十分温め、炊きたてのご飯にのせます。'),
  ],
  tip:t('Яйца в этой версии полностью приготовлены, без жидкой середины. В покупке учтено 75 г сухого риса; время не включает его варку.','Eggs are fully cooked in this version, with no runny centre. Shopping includes 75 g dry rice; timing excludes rice cooking.','このアレンジでは卵を半熟にせず完全に加熱します。米は75gの乾燥重量で、時間に炊飯は含みません。'),
 },
 {
  id:'tuna-pasta',image:'tuna-pasta-v1.webp',name:t('Паста с тунцом и помидорами','Tuna and tomato pasta','ツナとトマトのパスタ'),japanese:'ツナとトマトのパスタ',minutes:25,difficulty:'easy',equipment:'pot',
  ingredients:[{product:'pasta',amount:100},{product:'tuna',amount:70},{product:'tomato',amount:200},{product:'onion',amount:50},{product:'soy',amount:8},{product:'oil',amount:5}],allergens:['fish','soy','wheat'],
  steps:[
   t('Вымой и нарежь помидоры, мелко нарежь лук. Открой тунец. В расчёте — 70 г тунца на одну порцию; сверь используемую массу после слива жидкости.','Wash and chop tomatoes and finely chop onion. Open tuna. The model uses 70 g tuna per serving; check the amount actually added after draining.','トマトを洗って切り、玉ねぎをみじん切りにします。ツナを開け、汁を切った後に使う量を確認。計算は1人分70gです。'),
   t('Свари спагетти в воде по инструкции упаковки. На одну порцию учтено 100 г сухих спагетти. Сохрани немного воды от варки и слей остальную, берегись пара.','Cook spaghetti in water following its packet. The model uses 100 g dry spaghetti per serving. Reserve a little cooking water and drain carefully, avoiding steam.','スパゲッティを袋の表示どおりゆでます。1人分は乾燥重量100gです。ゆで汁を少し取り分け、蒸気に注意して湯を切ります。'),
   t('В той же пустой кастрюле на небольшом огне разогрей масло. Приготовь лук до мягкости, добавь помидоры и туши, пока они не дадут соус. При необходимости подлей немного сохранённой воды.','In the same empty pot, heat oil over low heat. Soften onion, add tomatoes and simmer into a sauce. Add a little reserved cooking water if needed.','同じ空の鍋に油を入れて弱火にし、玉ねぎを柔らかく炒めます。トマトを加えてソース状に煮て、必要ならゆで汁を少量加えます。'),
   t('Добавь тунец, соевый соус и пасту. Перемешай и хорошо прогрей. При нескольких порциях используй достаточно большую кастрюлю.','Add tuna, soy sauce and pasta. Toss and heat through. Use a pot large enough when making several servings.','ツナ、しょうゆ、パスタを加えて混ぜ、十分温めます。人数分に合う大きさの鍋を使ってください。'),
  ],
  tip:t('Упрощённая домашняя паста в японском стиле: без готового соуса и сыра. Время зависит от спагетти; не считай 25 минут гарантией. Рис не входит в состав.','A simple Japanese-style home pasta without ready-made sauce or cheese. Timing depends on your spaghetti; 25 minutes is an estimate, not a guarantee. No rice is included.','市販ソースやチーズを使わない和風の簡単パスタです。25分は目安で、麺により異なります。米は含みません。'),
 },
 {
  id:'chicken-miso',image:'chicken-miso-v1.webp',name:t('Курица с мисо и овощами','Miso chicken and vegetable rice bowl','鶏と野菜のみそ炒め丼'),japanese:'鶏と野菜のみそ炒め丼',minutes:25,difficulty:'easy',equipment:'pan',
  ingredients:[{product:'rice',amount:75},{product:'chicken',amount:120},{product:'cabbage',amount:100},{product:'carrot',amount:40},{product:'miso',amount:15},{product:'soy',amount:5},{product:'sugar',amount:4},{product:'oil',amount:5}],allergens:['chicken','soy','wheat','fish'],
  steps:[
   t('Рис приготовь отдельно. Нарежь капусту и тонко морковь. Курицу нарежь небольшими ровными кусочками, используя отдельные доску и посуду.','Cook rice separately. Chop cabbage and thinly slice carrot. Cut chicken into small even pieces using separate utensils.','米を別に炊き、キャベツとにんじんを切ります。鶏肉は専用の器具で小さく同じ大きさに切ります。'),
   t('Смешай мисо, соевый соус, сахар и 30 мл воды в чистой миске. Если мисо уже с даси, проверь рыбные ингредиенты.','Mix miso, soy sauce, sugar and 30 ml water in a clean bowl. If using dashi-added miso, check for fish ingredients.','清潔な器でみそ、しょうゆ、砂糖、水30mlを混ぜます。だし入りみそは魚由来の原材料も確認。'),
   t('Разогрей масло и обжарь курицу. Добавь овощи и 30 мл воды, накрой и готовь до полной готовности курицы и мягкости овощей.','Heat oil and brown chicken. Add vegetables and 30 ml water, cover and cook until chicken is fully cooked and vegetables are tender.','油で鶏肉を焼き、野菜と水30mlを加えてふたをし、肉の中まで火が通り、野菜が柔らかくなるまで加熱。'),
   t('Добавь мисо-соус и прогрей на небольшом огне, помешивая, чтобы не подгорел. Подай на рисе, используя чистую посуду.','Add the miso sauce and heat over low heat, stirring to prevent burning. Serve over rice with clean utensils.','みそだれを加え、焦げないよう弱火で混ぜながら温め、清潔な器具でご飯にのせます。'),
  ],
  tip:t('Центр курицы должен быть 75 °C минимум 1 минуту. Для нескольких порций готовь партиями. Рис — 75 г сухого на порцию; время без варки риса.','Heat the centre of chicken to 75°C for at least one minute. Cook several servings in batches. Rice is 75 g dry per serving; timing excludes rice cooking.','鶏肉の中心を75℃で1分以上加熱。多い場合は数回に分けて調理。米は1人分75gの乾燥重量で、時間に炊飯は含みません。'),
 },
 {
  id:'potato-egg',image:'potato-egg-v1.webp',name:t('Картофель с яйцом и рисом','Potato and egg with rice','じゃがいもと卵の炒め物とご飯'),japanese:'じゃがいもと卵の炒め物',minutes:25,difficulty:'easy',equipment:'pan',
  ingredients:[{product:'rice',amount:75},{product:'potato',amount:150},{product:'onion',amount:50},{product:'egg',amount:2},{product:'soy',amount:8},{product:'oil',amount:5}],allergens:['egg','soy','wheat'],
  steps:[
   t('Рис приготовь отдельно. Картофель вымой, очисти и нарежь тонкими небольшими ломтиками. Лук нарежь тонко. Яйца взбей отдельно.','Cook rice separately. Wash, peel and thinly slice potatoes into small pieces. Thinly slice onion and beat eggs separately.','米を別に炊き、じゃがいもを洗って皮をむき、小さく薄切りに。玉ねぎも薄切りにし、卵は別に溶きます。'),
   t('В сковороде разогрей масло и слегка обжарь лук с картофелем. Добавь 50 мл воды, накрой и готовь на небольшом огне до мягкости картофеля. При необходимости добавь воду.','Heat oil and lightly fry onion and potato. Add 50 ml water, cover and cook over low heat until potato is tender, adding water if needed.','油で玉ねぎとじゃがいもを軽く炒め、水50mlを加えてふたをし、弱火で柔らかくなるまで加熱。必要なら水を足します。'),
   t('Проверь, что картофель легко прокалывается вилкой. Сними крышку, выпари лишнюю воду, добавь соевый соус.','Check that a fork goes easily through the potato. Uncover, evaporate excess water and add soy sauce.','じゃがいもにフォークがすっと通ることを確認。ふたを外して余分な水分を飛ばし、しょうゆを加えます。'),
   t('Добавь яйца и перемешивай до полного схватывания без жидких участков. Подай с отдельной порцией риса.','Add eggs and stir until fully set with no liquid patches. Serve with rice on the side.','卵を加え、液状の部分がなくなるまで混ぜて完全に加熱し、ご飯を添えます。'),
  ],
  tip:t('Не используй зелёный или сильно проросший картофель; сомнительные клубни выброси. Это сытная идея блюда, не готовый сбалансированный рацион. Рис — 75 г сухого, варка отдельно.','Do not use green or heavily sprouted potatoes; discard any doubtful ones. This is a filling meal idea, not a complete balanced diet. Rice is 75 g dry, cooked separately.','緑色や芽が多いじゃがいも、判断に迷うものは使わないでください。1食のアイデアで栄養バランスを保証しません。米は75gの乾燥重量で別に炊きます。'),
 },
];
