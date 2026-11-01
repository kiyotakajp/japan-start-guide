// Frozen pre-migration per-stage housing model; test-only, not application code.
(function(root) {
    const month = value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value || "");
    const duration = school => String(school?.id || school).startsWith("college-") ? 24 : String(school?.id || school).startsWith("university-") ? 48 : null;
    const source = "https://hikkoshi.suumo.jp/soba/type_tanshin/";
    const groups = { Tokyo:1,Yokohama:1,Chiba:1,Saitama:1,Kyoto:2,Osaka:2,Kobe:2,Nara:2,Shiga:2,Hyogo:2,Nagoya:3,Aichi:3,Okazaki:3,Nagano:3,Fukuoka:4,Kumamoto:4 };
    // An editorial planning proxy, not a measured Osaka dormitory average or an
    // ISI quote. JASSO's 2023 Kinki student-housing reference is 40,000 JPY.
    const osakaDorm = {
        rent:40000, checked:"2026-10-22",
        label:{ru:"Общежитие в Осаке: плановый ориентир, не тариф выбранной школы.",en:"Osaka dormitory: planning estimate, not your school's accommodation quote.",jp:"大阪の学生寮：計画用の目安で、選択した学校の寮費ではありません。"},
        basis:{ru:"40 000 ¥/мес. — плановый ориентир на основе JASSO 2023 для жилья студентов в регионе Кинки. Это не статистическая средняя именно по общежитиям Осаки. Коммуналка, связь и въезд рассчитаны отдельно по общему сценарию. Доступность общежития и фактические платежи уточни у школы.",en:"40,000 JPY/month is a planning proxy based on JASSO's 2023 Kinki student-housing reference, not a measured average of Osaka dormitories. Utilities, communications and move-in costs use separate generic allowances. Confirm availability and actual charges with the school.",jp:"月40,000円はJASSO 2023の近畿の留学生住居費を基にした計画値で、大阪の学生寮だけの統計平均ではありません。光熱・通信・入居費は別の一般的な想定です。空室と実際の料金は学校に確認してください。"}
    };
    function moving(from, to, start) {
        if (!from || !to) return null;
        if (from === to) return { total:0, shipment:0, ticket:0, peak:false, source };
        const near = groups[from] && groups[from] === groups[to];
        const peak = !month(start) || [2,3,4].includes(Number(start.slice(5)));
        // Rounded planning allowances, not quotations or guaranteed maxima. A long-distance
        // allowance is intentionally used for unclassified routes. Passenger travel is separate.
        const shipment = near ? (peak ? 60000 : 50000) : (peak ? 115000 : 100000);
        const ticket = near ? 5000 : 30000;
        return { total:shipment+ticket, shipment, ticket, peak, source };
    }
    function stage({ key, city, type, months, start, school, previousCity }) {
        const data = root.JSGHousingData.get(city, school?.name);
        type = ["dorm","share","apartment"].includes(type) ? type : "apartment";
        const cityDormPlan = city === "Osaka" && type === "dorm";
        const example = cityDormPlan ? null : data.examples.find(item => item.type === type && item.applicable);
        const baseline = data.statistic?.amount ?? 41000;
        // Operator examples are labelled as examples, never as the selected school's offer.
        // Otherwise use an explicit editorial scenario around the student regional reference.
        const rent = cityDormPlan ? osakaDorm.rent : example && type !== "apartment" ? example.low : Math.ceil(baseline * ({dorm:1,share:1.2,apartment:1.6}[type]) / 1000) * 1000;
        const costs = root.JSGHousingData.planning({type,rent,city,school:school?.name}).costs;
        const utilities = costs.utilities.value, management = costs.management.value;
        const fees = costs.fees.value, deposit = costs.deposit.value, setup = fees+deposit;
        const monthly = rent+utilities+management;
        const renewals = type === "apartment" ? Math.max(0, Math.ceil(months/24)-1) : 0;
        const renewal = renewals * (rent+15000);
        const move = previousCity ? moving(previousCity,city,start) : null;
        return {key,city,type,months,start:month(start)?start:"",end:root.JSGJourneyPlan.addMonths(start,months),rent,utilities,management,fees,deposit,setup,monthly,renewal,upfront:setup+monthly,total:setup+monthly*months+renewal,moving:move,source:example&&type!=="apartment"?example.url:root.JSGHousingData.statisticsUrl,example:Boolean(example&&type!=="apartment"),regional:Boolean(data.statistic),rentBasis:cityDormPlan?"osaka-dorm-plan":"",checked:cityDormPlan?osakaDorm.checked:example?.checked||root.JSGHousingData.checked};
    }
    return { month, duration, moving, stage, groups, source, osakaDorm };
})
