import type { Language } from '../lib/i18n';

export const calculatorFields = ['tripOriginCountry','tripOriginCity','tripArrivalCity','tripStartDate','tripEndDate','tripTravelers','tripTravelStyle','tripAccommodation','tripTransportMode','tripRouteSelect','tripReserveSelect'] as const;
export type CalculatorField = typeof calculatorFields[number];
export type CalculatorValues = Record<CalculatorField, string>;
export const calculatorCopyKeys = ['tripOriginCountryLabel','tripOriginCityLabel','tripArrivalCityLabel','tripStartDateLabel','tripEndDateLabel','tripTravelersLabel',
  'tripStyleLabel','tripAccommodationLabel','tripTransportLabel','tripRouteLabel','tripReserveLabel','tripBuildOwnBtn','tripOpenRouteBtn',
  'tripRouteCustom','tripRouteReadyPrefix','tripDaysUnit','tripPeopleUnit','tripPerPersonLabel','tripPerDayLabel','tripBudgetTipText',
  'tripStyleEconomy','tripStyleStandard','tripStyleComfort','tripAccommodationHostel','tripAccommodationBusiness','tripAccommodationComfort','tripAccommodationFree',
  'tripTransportOneCity','tripTransportRegional','tripTransportWide','tripReserveNone','tripReserveSmall','tripReserveMedium','tripReserveLarge','tripReserveExtra'] as const;
export const fixedCalculatorOptions = {
  tripTravelStyle: [['economy','tripStyleEconomy'],['standard','tripStyleStandard'],['comfort','tripStyleComfort']],
  tripAccommodation: [['hostel','tripAccommodationHostel'],['business','tripAccommodationBusiness'],['comfort','tripAccommodationComfort'],['free','tripAccommodationFree']],
  tripTransportMode: [['onecity','tripTransportOneCity'],['regional','tripTransportRegional'],['wide','tripTransportWide']],
  tripReserveSelect: [['0','tripReserveNone'],['30000','tripReserveSmall'],['50000','tripReserveMedium'],['80000','tripReserveLarge'],['120000','tripReserveExtra']],
} as const;
export const calculatorDefaults: CalculatorValues = {tripOriginCountry:'russia',tripOriginCity:'moscow',tripArrivalCity:'tokyo',tripStartDate:'',tripEndDate:'',tripTravelers:'1',tripTravelStyle:'standard',tripAccommodation:'business',tripTransportMode:'regional',tripRouteSelect:'custom',tripReserveSelect:'30000'};
export const calculatorDraftKey = 'jsg-travel-budget-draft-v1';
const validationCopy = {
  ru: { dates:'Дата возвращения не может быть раньше даты вылета. Исправь даты для расчёта.', partial:'Укажи обе даты или очисти обе, чтобы посмотреть пример.', people:'Укажи целое число путешественников от 1 до 8.', example:'Даты не выбраны: пример на {days} дн.', range:'Укажи корректные даты поездки длительностью от 1 до 60 дней.', mismatch:'По датам — {actual} дн., маршрут — {days} дн. Стоимость рассчитана на все твои дни; план по дням нужно адаптировать.' },
  en: { dates:'The return date cannot be before departure. Correct the dates to calculate.', partial:'Enter both dates, or clear both to see an example.', people:'Enter a whole number of travelers from 1 to 8.', example:'No dates selected: a {days}-day example.', range:'Enter valid dates for a trip of 1–60 days.', mismatch:'Your dates span {actual} days; the route is {days} days. Costs cover all your days; adapt the itinerary.' },
  jp: { dates:'帰りの日付は出発日以降にしてください。修正後に計算されます。', partial:'両方の日付を入力するか、両方を消して計算例を表示してください。', people:'人数は1〜8の整数で入力してください。', example:'日付未選択：{days}日間の計算例です。', range:'1〜60日間の旅行となる正しい日付を入力してください。', mismatch:'滞在日程は{actual}日、ルートは{days}日です。費用は全滞在日数分です。日程を調整してください。' },
} as const;
export const calculatorValidation = (language: Language) => validationCopy[language];
