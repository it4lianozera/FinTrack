# FinTrack

A responsive, client-side personal finance dashboard built with HTML, CSS and vanilla JavaScript.

FinTrack helps users record income and expenses, review cash flow, understand spending categories and monitor monthly budgets. It includes dark and light themes and supports BRL, USD, EUR and GBP display formatting.

## Features

- Dashboard summary: balance, income, expenses and transaction count
- Add and delete transactions
- Search transaction descriptions, categories and types
- Six-month income/expense chart
- Expense category breakdown
- Monthly category budgets and progress indicators
- Dark and light themes
- Currency display selector
- Browser-local persistence using `localStorage`
- Responsive layout for desktop, tablet and mobile

## Run locally

No build tools or package installation are required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

For a local development server, run one of these commands from the project folder:

```bash
# Python 3
python -m http.server 8000
```

Then open http://localhost:8000.

## Data and privacy

FinTrack stores transaction and budget data in the browser's `localStorage`. The data is not sent to a FinTrack server because this project has no backend. Clearing browser site data will remove locally stored information. Do not use this demo as a substitute for a secure financial record system.

The dashboard loads Chart.js from jsDelivr and web fonts from Google Fonts. An internet connection is needed for those external assets; the rest of the app runs locally.

## Project structure

```text
fintrack/
├── index.html
├── styles.css
├── app.js
├── README.md
├── LICENSE
└── .gitignore
```

## Customization

- Categories and chart colors are defined near the top of `app.js`.
- Default monthly budgets are initialized in `app.js`.
- Theme variables are defined in `:root` and `:root[data-theme="light"]` in `styles.css`.

## Roadmap ideas

- Import transactions from CSV
- Export and restore a local backup
- Recurring transactions
- Custom date ranges and monthly comparisons
- Optional authentication and encrypted cloud sync

## License

MIT. See [LICENSE](LICENSE).
