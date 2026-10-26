/* Public campus addresses, reviewed against the linked official pages on 2026-10-26.
 * City keys match the catalogue, not necessarily the municipality (ISI Nagano is in Ueda).
 * A listed campus does not establish admission, a classroom or a programme assignment.
 * Multiple campuses deliberately have no default. Never replace a missing address with a city centre.
 */
(() => {
    "use strict";
    const checked = "2026-10-26";
    const isi = "https://www.isi-education.com/school/access/";
    const isiTravel = "https://sm.isi-education.com/en/long/";
    const minsai = "https://kyotominsai.co.jp/campus-information";
    const kcg = "https://www.kcg.ac.jp/access.html";
    const kyoto = "https://www.iup.kyoto-u.ac.jp/academics/campuses.html";
    const station = (name, query, minutes, source) => ({name,query,minutes,source});
    const campus = (id, city, name, address, source, stations = []) => ({id,city,name,address,source,checked,stations});
    const directory = [
        {schoolId:"language-0", schoolName:"ISI Japanese Language School", campuses:[
            campus("isi-shinjuku-main","Tokyo","Shinjuku Main","8-15-1 Nishi-Shinjuku, Shinjuku-ku, Tokyo 160-0023, Japan",isi,[station("Nishi-Shinjuku / 西新宿","Nishi-Shinjuku Station, Tokyo, Japan",3,isiTravel),station("Tochomae / 都庁前","Tochomae Station, Tokyo, Japan",10,isiTravel)]),
            campus("isi-shinjuku-prime","Tokyo","Shinjuku Prime","7-5-25 Nishi-Shinjuku, Shinjuku-ku, Tokyo 160-0023, Japan",isi,[station("Seibu-Shinjuku / 西武新宿","Seibu-Shinjuku Station, Tokyo, Japan",4,isiTravel),station("Okubo / 大久保","Okubo Station, Shinjuku, Tokyo, Japan",5,isiTravel)]),
            campus("isi-ikebukuro","Tokyo","Ikebukuro","1-13-13 Minami-Ikebukuro, Toshima-ku, Tokyo 171-0022, Japan",isi,[station("Ikebukuro / 池袋","Ikebukuro Station East Exit, Tokyo, Japan",6,isiTravel)]),
            campus("isi-takadanobaba-academic","Tokyo","Takadanobaba — Academic","2-14-19 Takadanobaba, Shinjuku-ku, Tokyo 169-0075, Japan",isi),
            campus("isi-takadanobaba-career","Tokyo","Takadanobaba — Career","4-23-32 Takadanobaba, Shinjuku-ku, Tokyo 169-0075, Japan",isi),
            campus("isi-shibuya","Tokyo","Shibuya","1-3-9 Shibuya, Shibuya-ku, Tokyo 150-0002, Japan",isi,[station("Shibuya / 渋谷","Shibuya Station, Tokyo, Japan",7,isiTravel)]),
            campus("isi-harajuku","Tokyo","Harajuku","6-25-14 Jingumae, Shibuya-ku, Tokyo 150-0001, Japan",isi,[station("Meiji-jingumae / 明治神宮前","Meiji-jingumae Station Exit 7, Tokyo, Japan",5,isiTravel),station("Harajuku / 原宿","Harajuku Station Omotesando Exit, Tokyo, Japan",9,isiTravel)]),
            campus("isi-osaka","Osaka","Osaka — Oak Shinsaibashi Building","3-5-8 Minamisenba, Chuo-ku, Osaka 542-0081, Japan",isi,[station("Shinsaibashi / 心斎橋","Shinsaibashi Station, Osaka, Japan",2,isiTravel),station("Nagahoribashi / 長堀橋","Nagahoribashi Station, Osaka, Japan",4,isiTravel)]),
            campus("isi-kyoto","Kyoto","Kyoto","6-6 Nishinokyo Ryomachi, Nakagyo-ku, Kyoto 604-8497, Japan",isi,[station("Enmachi / 円町","Enmachi Station, Kyoto, Japan",7,isiTravel)]),
            campus("isi-nagano-ueda","Nagano","Nagano — Ueda / 上田","3-5-18 Chuo, Ueda-shi, Nagano 386-0012, Japan",isi,[station("Ueda / 上田","Ueda Station, Nagano, Japan",12,isiTravel)])
        ]},
        {schoolId:"language-5", schoolName:"Kyoto Minsai Japanese Language School", campuses:[
            campus("minsai-tenjingawa","Kyoto","Tenjingawa / 天神川","69 Nishikyogoku Kitaooiri-cho, Ukyo-ku, Kyoto 615-0881, Japan",minsai),
            campus("minsai-saiin","Kyoto","Saiin / 西院","88 Saiin Yasuzuka-cho, Ukyo-ku, Kyoto 615-0051, Japan",minsai),
            campus("minsai-nishikyogoku","Kyoto","Nishikyogoku / 西京極","120 Nishikyogoku Kitaooiri-cho, Ukyo-ku, Kyoto 615-0881, Japan",minsai)
        ]},
        {schoolId:"college-0", schoolName:"Kyoto Computer Gakuin — KCG", campuses:[
            campus("kcg-ekimae","Kyoto","Kyoto Ekimae / 京都駅前校","10-5 Nishikujo Teranomae-cho, Minami-ku, Kyoto 601-8407, Japan",kcg,[station("Kyoto / 京都","Kyoto Station Hachijo Exit, Kyoto, Japan",7,"https://www.kcg.ac.jp/event/opencampus/")]),
            campus("kcg-kamogawa","Kyoto","Kamogawa / 鴨川校","11 Tanaka Shimoyanagi-cho, Sakyo-ku, Kyoto 606-8204, Japan",kcg),
            campus("kcg-rakuhoku","Kyoto","Rakuhoku / 洛北校","17 Shimogamo Honmachi, Sakyo-ku, Kyoto 606-0862, Japan",kcg)
        ]},
        {schoolId:"college-1", schoolName:"HAL Tokyo", campuses:[campus("hal-tokyo","Tokyo","Cocoon Tower","1-7-3 Nishi-Shinjuku, Shinjuku-ku, Tokyo 160-0023, Japan","https://www.hal.ac.jp/tokyo/access",[station("Shinjuku / 新宿","Shinjuku Station West Exit, Tokyo, Japan",2,"https://www.hal.ac.jp/tokyo/access")])]},
        {schoolId:"college-2", schoolName:"HAL Osaka", campuses:[campus("hal-osaka","Osaka","HAL Osaka","3-3-1 Umeda, Kita-ku, Osaka 530-0001, Japan","https://www.hal.ac.jp/osaka/access",[station("Osaka / 大阪","Osaka Station West Exit, Osaka, Japan",1.5,"https://www.hal.ac.jp/osaka/access")])]},
        {schoolId:"college-17", schoolName:"HAL Nagoya", campuses:[campus("hal-nagoya","Nagoya","Spiral Towers","4-27-1 Meieki, Nakamura-ku, Nagoya 450-0002, Japan","https://www.hal.ac.jp/nagoya/access",[station("Nagoya / 名古屋","Nagoya Station, Nagoya, Japan",3,"https://www.hal.ac.jp/nagoya/access")])]},
        {schoolId:"college-7", schoolName:"OCA Osaka Design & Technology College", campuses:[campus("oca-osaka","Osaka","OCA / Osaka TECH","2-4-6 Kitahorie, Nishi-ku, Osaka 550-0014, Japan","https://www.oca.ac.jp/school/access/")]},
        {schoolId:"university-0", schoolName:"Kyoto University", campuses:[
            campus("kyoto-yoshida","Kyoto","Yoshida / 吉田","Yoshida-Honmachi, Sakyo-ku, Kyoto 606-8501, Japan",kyoto),
            campus("kyoto-uji","Kyoto","Uji / 宇治","Gokasho, Uji, Kyoto 611-0011, Japan",kyoto),
            campus("kyoto-katsura","Kyoto","Katsura / 桂","Katsura, Nishikyo-ku, Kyoto 615-8510, Japan",kyoto)
        ]}
    ];
    const freeze = value => { if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
    window.JSGCampusAccess = freeze(directory);
})();
