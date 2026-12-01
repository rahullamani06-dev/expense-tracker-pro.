# Expense Tracker Pro

A personal finance management application built with Python,
Flask, SQLite, HTML, CSS, and JavaScript.

## Project Overview

Expense Tracker Pro helps users record income and expenses,
monitor their financial balance, and understand spending
patterns through a dashboard.

## Features

- Financial summary: income, expenses, and current balance
- Add income and expense transactions
- Categorize financial transactions
- View recent transaction history
- Filter transactions by income or expense
- Delete transactions
- Expense category breakdown
- SQLite database storage
- Responsive dark-themed dashboard

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | Web framework and API |
| SQLite | Database |
| SQL | Database queries |
| HTML | Website structure |
| CSS | Dashboard styling |
| JavaScript | Frontend interactions |

## Project Structure

```text
ExpenseTracker-Pro/
|
|-- app.py
|-- run.py
|-- requirements.txt
|-- README.md
|-- .gitignore
|
|-- database/
|   |-- expenses.db
|
|-- templates/
|   |-- index.html
|
|-- static/
    |-- css/
    |   |-- style.css
    |
    |-- js/
        |-- app.js
```

## Installation

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd ExpenseTracker-Pro
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Start the application

```bash
python run.py
```

### 5. Open the application

Visit:

```text
http://127.0.0.1:5000
```

## Database

The application uses SQLite for storing financial transactions.
The included database contains sample demonstration records
marked with `[DEMO]`.

These records can be deleted from the dashboard.

## API Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/` | GET | Dashboard |
| `/api/summary` | GET | Financial summary |
| `/api/transactions` | GET | List transactions |
| `/api/transactions` | POST | Add transaction |
| `/api/transactions/<id>` | DELETE | Delete transaction |
| `/api/categories` | GET | List categories |
| `/api/category-summary` | GET | Expense breakdown |

## Future Improvements

- Monthly financial reports
- Interactive charts
- Budget limits and alerts
- Export transactions to CSV
- User authentication
- Advanced spending analytics

## Author

Rahul I Lamani

## Project Status

Core dashboard and transaction management implemented.
The project is prepared for local execution and GitHub sharing.
