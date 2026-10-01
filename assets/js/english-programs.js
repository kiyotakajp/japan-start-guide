(function (root) {
    "use strict";
    // Curated undergraduate examples, not a claim about every faculty at a university.
    // Campus + field must match on the SAME programme. Never infer English teaching
    // from a university name, an English website, JLPT text or an exchange course.
    const checked = "2026-09-26";
    const text = (ru, en, jp) => ({ ru, en, jp });
    const programmes = [];
    function add(schoolId, id, name, cities, fields, summary, source, admissions = source, additionalSources = [], checkedDate = checked) {
        programmes.push({ schoolId, id, name, cities, fields, summary, source, admissions, additionalSources, checked: checkedDate, degree: "bachelor", teaching: "english" });
    }
    const ritsu = "https://en.ritsumei.ac.jp/e-ug/";
    const ritsuApply = "https://en.ritsumei.ac.jp/e-ug/apply/howto.html/";
    const ritsuCities = "https://en.ritsumei.ac.jp/e-ug/why_rueug/great_locations.html/";
    add("university-11", "ritsu-gs", "Global Studies (GS)", ["Kyoto"], ["international"],
        text("Международные отношения. Кампус Kinugasa в Киото.", "International relations at Kinugasa Campus, Kyoto.", "国際関係。京都・衣笠キャンパス。"), ritsu, ritsuApply, [ritsuCities]);
    add("university-11", "ritsu-isse", "Information Systems Science and Engineering (ISSE)", ["Osaka"], ["it", "engineering"],
        text("Информационные системы и инженерия. Osaka Ibaraki Campus, не Киото.", "Information systems and engineering at Osaka Ibaraki Campus, not Kyoto.", "情報システム・工学。京都ではなく大阪いばらきキャンパス。"), "https://en.ritsumei.ac.jp/ise/isse/", ritsuApply, [ritsuCities]);
    add("university-11", "ritsu-crps", "Community and Regional Policy Studies (CRPS)", ["Osaka"], ["business", "international"],
        text("Региональная экономика и общественная политика. Osaka Ibaraki Campus.", "Regional economics and public policy at Osaka Ibaraki Campus.", "地域経済・公共政策。大阪いばらきキャンパス。"), ritsu, ritsuApply, [ritsuCities]);
    add("university-12", "doshisha-ila", "Institute for the Liberal Arts (ILA)", ["Kyoto"], ["international", "business"],
        text("Культура и общество, бизнес и экономика либо политика. Бакалавриат в Киото на английском.", "Culture and society, business and economics, or politics. English-taught bachelor's degree in Kyoto.", "文化・社会、経営経済、または政治。京都で英語による学士課程。"), "https://ila.doshisha.ac.jp/ila/en/overview/welcome.html", "https://ila.doshisha.ac.jp/ila/en/admissions/faq.html", ["https://ila.doshisha.ac.jp/ila/en/academics/outline.html"]);
    add("university-8", "waseda-sils", "School of International Liberal Studies (SILS)", ["Tokyo"], ["international"],
        text("Междисциплинарное образование и международные исследования. Условия зависят от способа поступления.", "Interdisciplinary liberal arts and international studies. Requirements depend on the admission route.", "学際的なリベラルアーツ・国際研究。出願方式により条件が異なります。"), "https://www.waseda.jp/fire/sils/en/about/overview/", "https://www.waseda.jp/fire/sils/en/applicants/admission/");
    add("university-10", "sophia-fla", "Faculty of Liberal Arts (FLA)", ["Tokyo"], ["business", "international"],
        text("Культура, социальные науки, международный бизнес и экономика. Бакалавриат на английском.", "Culture, social studies, international business and economics. English-taught bachelor's degree.", "比較文化・社会・国際経営経済。英語で学ぶ学士課程。"), "https://www.sophia.ac.jp/eng/academics/ug/ug_la/ug_la_liberalarts/", "https://adm.sophia.ac.jp/eng/admissions/ug_p/en_ug/fla/");
    const g30 = "https://admissions.g30.nagoya-u.ac.jp/";
    add("university-4", "nagoya-engineering", "G30 · Automotive Engineering", ["Nagoya"], ["engineering", "it"],
        text("Механика либо электротехника, электроника и информационная инженерия. Это конкретные треки G30.", "Mechanical engineering or electrical, electronic and information engineering. Specific G30 tracks.", "機械工学、または電気電子・情報工学。G30の対象課程。"), g30);
    add("university-4", "nagoya-economics", "G30 · Social Science — Economics", ["Nagoya"], ["business"],
        text("Экономика в англоязычном бакалавриате G30. Не все факультеты Nagoya учат на английском.", "Economics in the English-taught G30 undergraduate programme. Not all Nagoya faculties teach in English.", "英語によるG30学部課程の経済学。全学部が英語課程ではありません。"), g30);
    add("university-4", "nagoya-physics", "G30 · Physics", ["Nagoya"], ["science"],
        text("Физика в School of Science. Англоязычная программа бакалавриата G30.", "Physics at the School of Science. English-taught G30 undergraduate programme.", "理学部物理学。英語によるG30学部課程。"), g30);
    const apu = "https://admissions.apu.ac.jp/course/";
    const apuEnglish = "https://admissions.apu.ac.jp/course/language/";
    add("university-15", "apu-apm", "International Management (APM) · English basis", ["Beppu"], ["business"],
        text("Менеджмент, маркетинг, финансы. Можно начать без японского, но японский изучают после поступления.", "Management, marketing and finance. Prior Japanese is not required; Japanese classes follow enrolment.", "経営・マーケティング・金融。入学前の日本語は不要ですが、入学後に日本語を学びます。"), apu, "https://admissions.apu.ac.jp/campaign/study_in_japan/", [apuEnglish]);
    add("university-15", "apu-aps", "Asia Pacific Studies (APS) · English basis", ["Beppu"], ["international", "business"],
        text("Международные отношения, глобальная экономика и общество. Обучение на английском с занятиями японским.", "International relations, global economy and society. English-basis studies with Japanese language classes.", "国際関係・グローバル経済・社会。英語基準で学び、日本語授業も履修。"), apu, "https://admissions.apu.ac.jp/campaign/study_in_japan/", [apuEnglish]);
    add("university-2", "osaka-hus", "Human Sciences International Undergraduate Degree Program", ["Osaka"], ["international"],
        text("Общество, глобальное гражданство и современная Япония. Четырёхлетний бакалавриат на английском.", "Society, global citizenship and contemporary Japan. Four-year English-taught bachelor's programme.", "社会・グローバル市民・現代日本。英語による4年間の学士課程。"), "https://www.hus.osaka-u.ac.jp/en/applicants_for_undergraduate/");
    add("university-6", "hokkaido-isp", "Integrated Science Program (ISP)", ["Sapporo"], ["science"],
        text("Естественные науки на английском. Здесь показан бакалаврский этап ISP, не смешанная программа MJSP.", "Natural sciences in English. This listing covers the undergraduate ISP stage, not the bilingual MJSP.", "英語で学ぶ自然科学。ISPの学部段階であり、日英併用のMJSPではありません。"), "https://www.oia.hokudai.ac.jp/isp/");
    add("university-17", "hiroshima-igs", "Integrated Global Studies (IGS)", ["Higashihiroshima"], ["international", "science"],
        text("Общество, культура и окружающая среда. Четырёхлетний бакалавриат; кампус в Хигасихиросиме.", "Society, culture and the environment. Four-year bachelor's degree at Higashihiroshima Campus.", "社会・文化・環境。東広島キャンパスで学ぶ4年制学士課程。"), "https://www.hiroshima-u.ac.jp/en/igs", "https://www.hiroshima-u.ac.jp/en/igs/admissions");
    add("university-20", "kuas-engineering", "Bachelor of Engineering", ["Kyoto"], ["engineering", "it"],
        text("Механические и электрические системы. Английский, 4 года, Uzumasa; сентябрьский набор.", "Mechanical and electrical systems. English, four years, Uzumasa; September intake.", "機械・電気システム。英語・4年制、太秦、9月入学。"),
        "https://www.kuas.ac.jp/en/academics/eng/", "https://www.kuas.ac.jp/en/admission/ug/", [], "2026-10-01");
    const tiu = "https://www.tiu.ac.jp/etrack/academics/";
    const tiuAdmissions = "https://www.tiu.ac.jp/etrack/admissions/faq/";
    const tiuCampus = "https://www.tiu.ac.jp/etrack/life/facilities/";
    add("university-21", "tiu-be", "E-Track · Business Economics", ["Tokyo"], ["business"],
        text("Бизнес и экономика на английском. E-Track, Токио.", "Business and economics in English. E-Track, Tokyo.", "英語で学ぶ経営・経済。東京のE-Track。"), tiu, tiuAdmissions, [tiuCampus], "2026-10-01");
    add("university-21", "tiu-ir", "E-Track · International Relations", ["Tokyo"], ["international"],
        text("Международные отношения на английском. E-Track, Токио.", "International relations in English. E-Track, Tokyo.", "英語で学ぶ国際関係。東京のE-Track。"), tiu, tiuAdmissions, [tiuCampus], "2026-10-01");
    add("university-21", "tiu-dbi", "E-Track · Digital Business & Innovation", ["Tokyo"], ["business", "it"],
        text("Цифровой бизнес и инновации на английском. E-Track, Токио.", "Digital business and innovation in English. E-Track, Tokyo.", "英語で学ぶデジタルビジネス。東京のE-Track。"), tiu, tiuAdmissions, [tiuCampus], "2026-10-01");
    add("university-21", "tiu-dsai", "E-Track · Data Science & AI", ["Tokyo"], ["it", "science"],
        text("Анализ данных и искусственный интеллект на английском. Проверь набор 2027.", "Data science and artificial intelligence in English. Check the 2027 intake.", "英語で学ぶデータサイエンス・AI。2027年募集を確認。"), "https://www.tiu.ac.jp/etrack/academics/dsai/", tiuAdmissions, [tiuCampus], "2026-10-01");
    const forSchool = id => programmes.filter(programme => programme.schoolId === id);
    root.JSGEnglishPrograms = Object.freeze({ programmes, forSchool, checked });
})(globalThis);
