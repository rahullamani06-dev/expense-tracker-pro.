
from flask import Flask, render_template, request, jsonify
from pathlib import Path
from decimal import Decimal, InvalidOperation
from datetime import date, datetime
import sqlite3

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "database" / "expenses.db"

app = Flask(__name__)


def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def money_to_paise(value):
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ValueError("Enter a valid amount.")

    if not amount.is_finite() or amount <= 0:
        raise ValueError("Amount must be greater than zero.")

    if amount.as_tuple().exponent < -2:
        raise ValueError("Maximum two decimal places allowed.")

    return int(amount * 100)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/summary")
def summary():
    connection = get_db()

    result = connection.execute("""
        SELECT
            COALESCE(SUM(
                CASE WHEN transaction_type = 'income'
                THEN amount_paise ELSE 0 END
            ), 0) AS income,

            COALESCE(SUM(
                CASE WHEN transaction_type = 'expense'
                THEN amount_paise ELSE 0 END
            ), 0) AS expenses

        FROM transactions
    """).fetchone()

    connection.close()

    income = result["income"]
    expenses = result["expenses"]

    return jsonify({
        "total_income": income / 100,
        "total_expenses": expenses / 100,
        "balance": (income - expenses) / 100
    })


@app.route("/api/transactions", methods=["GET", "POST"])
def transactions():

    if request.method == "GET":
        connection = get_db()

        rows = connection.execute("""
            SELECT * FROM transactions
            ORDER BY transaction_date DESC, id DESC
        """).fetchall()

        connection.close()

        result = []

        for row in rows:
            item = dict(row)
            item["amount"] = item["amount_paise"] / 100
            result.append(item)

        return jsonify(result)

    data = request.get_json(silent=True) or {}

    title = str(data.get("title", "")).strip()
    transaction_type = str(
        data.get("transaction_type", "")
    ).strip().lower()
    category = str(data.get("category", "")).strip()
    description = str(data.get("description", "")).strip()
    transaction_date = str(
        data.get("transaction_date", date.today().isoformat())
    )

    if not title:
        return jsonify({"error": "Enter a transaction title."}), 400

    if transaction_type not in ("income", "expense"):
        return jsonify({"error": "Select income or expense."}), 400

    if not category:
        return jsonify({"error": "Select a category."}), 400

    try:
        amount_paise = money_to_paise(data.get("amount"))
        datetime.strptime(transaction_date, "%Y-%m-%d")
    except (ValueError, TypeError):
        return jsonify({"error": "Check the amount and date."}), 400

    connection = get_db()

    category_exists = connection.execute("""
        SELECT 1 FROM categories
        WHERE name = ? AND category_type = ?
    """, (category, transaction_type)).fetchone()

    if not category_exists:
        connection.close()
        return jsonify({"error": "Invalid category."}), 400

    cursor = connection.execute("""
        INSERT INTO transactions (
            title, amount_paise, transaction_type,
            category, description, transaction_date, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        title,
        amount_paise,
        transaction_type,
        category,
        description,
        transaction_date,
        datetime.now().isoformat(timespec="seconds")
    ))

    transaction_id = cursor.lastrowid
    connection.commit()
    connection.close()

    return jsonify({
        "message": "Transaction added successfully.",
        "id": transaction_id
    }), 201


@app.route("/api/transactions/<int:transaction_id>",
           methods=["DELETE"])
def delete_transaction(transaction_id):

    connection = get_db()

    cursor = connection.execute("""
        DELETE FROM transactions WHERE id = ?
    """, (transaction_id,))

    connection.commit()
    deleted = cursor.rowcount
    connection.close()

    if deleted == 0:
        return jsonify({"error": "Transaction not found."}), 404

    return jsonify({"message": "Transaction deleted successfully."})


@app.route("/api/categories")
def categories():
    connection = get_db()

    rows = connection.execute("""
        SELECT name, category_type
        FROM categories
        ORDER BY category_type, name
    """).fetchall()

    connection.close()

    return jsonify([dict(row) for row in rows])


@app.route("/api/category-summary")
def category_summary():
    connection = get_db()

    rows = connection.execute("""
        SELECT category, SUM(amount_paise) AS total_paise
        FROM transactions
        WHERE transaction_type = 'expense'
        GROUP BY category
        ORDER BY total_paise DESC
    """).fetchall()

    connection.close()

    return jsonify([
        {
            "category": row["category"],
            "total": row["total_paise"] / 100
        }
        for row in rows
    ])
