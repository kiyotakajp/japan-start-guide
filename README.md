# Japan Start Guide

**English** · [日本語](README.ja.md) · [Русский · технические заметки](README.ru.md)

Japan Start Guide helps people plan a move to Japan and settle in after they arrive. A prospective student can compare schools and work out how much to save. Someone already living in Japan can plan a week of dinners and see what to buy. Both sides of the app are available in English, Japanese and Russian.

留学先を比較して渡日前に必要な費用を見積もり、来日後は毎日の献立や買い物を計画できます。[日本語でプロジェクトを読む](README.ja.md)

![English home page with the personal planner and guide above a view of Mount Fuji](docs/portfolio/home-en.jpg)

## From choosing a school to setting a budget

A student considering a year in Japan can start with a city or a type of school. The planner lets them compare campuses, choose a course length, then put tuition alongside rent, living expenses and moving costs. If a fee is still unknown, the estimate stays incomplete. The student can see which figure they need to ask the school for.

Choosing **Save** adds the plan to the student's account. From there, they can track the next step for each application, record a deadline with its source and keep a checklist of documents to prepare. [Study planner](docs/ROUTE_FLOW.md) · [Application tracker](docs/ADMISSIONS.md)

![English study screen comparing language schools, universities and vocational colleges](docs/portfolio/schools-en.jpg)

## After arrival

A recipe might call for one egg even when the shop sells a whole pack. The meal planner keeps the cost per serving separate from the cost of the packages on the shopping list. Choose from 18 recipes, set the number of people and mark ingredients already in the kitchen. The weekly menu and shopping list stay in the current browser. Prices are editable planning estimates. [Meal planning and shopping](docs/EVERYDAY_LIFE.md)

![English recipe catalogue with oyakodon, chicken teriyaki and Japanese curry](docs/portfolio/recipes-en.jpg)

## Inside the project

| Area | Implementation |
| --- | --- |
| Interface | React and TypeScript power the questionnaire, school catalogue and account screens. The multi-page layout gives each guide its own URL. [Frontend](frontend/) |
| Accounts | A Node.js and Express API manages sign-in and saved plans. PostgreSQL stores account data. [Server](server/) · [Database migrations](db/migrations/) |
| Maps | Leaflet displays travel routes and their stops using geography bundled with the app. [Travel map](docs/TRAVEL_MAP.md) |

## Try it locally

Use Node.js 22.x (22.12 or later) and pnpm 11.19.0. These commands start a local preview with an in-memory demo account.

```sh
pnpm install --frozen-lockfile
pnpm build
node scripts/browser-preview.js --private-access --account-fixture
```

Open [the local preview](http://127.0.0.1:4173/) and sign in with the demo credentials defined in the [preview script](scripts/browser-preview.js#L8). Choose **EN** in the header. The hosted site is currently restricted to its owner.
