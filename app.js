
const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
});

const modal = document.getElementById("transaction-modal");
const form = document.getElementById("transaction-form");
const typeSelect = document.getElementById("transaction-type");
const categorySelect = document.getElementById("category");
const transactionList = document.getElementById("transaction-list");
const categoryList = document.getElementById("category-list");
const filterSelect = document.getElementById("transaction-filter");

let allTransactions = [];
let allCategories = [];


function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2600);
}


async function apiRequest(url, options = {}) {
    const response = await fetch(url, options);

    let data;
    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}


function setCurrentDate() {
    const today = new Date();

    document.getElementById("current-date").textContent =
        today.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    // Use local date rather than UTC date.
    const localDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    document.getElementById("transaction-date").value = localDate;
}


async function loadSummary() {
    const data = await apiRequest("/api/summary");

    document.getElementById("balance").textContent =
        currency.format(data.balance);

    document.getElementById("income").textContent =
        currency.format(data.total_income);

    document.getElementById("expenses").textContent =
        currency.format(data.total_expenses);
}


async function loadCategories() {
    allCategories = await apiRequest("/api/categories");
    updateCategoryOptions();
}


function updateCategoryOptions() {
    const selectedType = typeSelect.value;

    categorySelect.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose category";
    categorySelect.appendChild(placeholder);

    allCategories
        .filter(item => item.category_type === selectedType)
        .forEach(item => {
            const option = document.createElement("option");
            option.value = item.name;
            option.textContent = item.name;
            categorySelect.appendChild(option);
        });
}


async function loadTransactions() {
    allTransactions = await apiRequest("/api/transactions");
    renderTransactions();
}


function renderTransactions() {
    transactionList.replaceChildren();

    const selectedFilter = filterSelect.value;

    const filtered = allTransactions.filter(item => {
        return selectedFilter === "all" ||
            item.transaction_type === selectedFilter;
    });

    if (filtered.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.className = "empty-state";
        cell.textContent =
            "No transactions found. Add your first transaction.";

        row.appendChild(cell);
        transactionList.appendChild(row);
        return;
    }

    filtered.forEach(item => {
        const row = document.createElement("tr");

        const titleCell = document.createElement("td");

        const title = document.createElement("div");
        title.className = "transaction-title";
        title.textContent = item.title;

        const description = document.createElement("div");
        description.className = "transaction-description";
        description.textContent = item.description || "";

        titleCell.append(title, description);

        const categoryCell = document.createElement("td");
        const pill = document.createElement("span");
        pill.className = "category-pill";
        pill.textContent = item.category;
        categoryCell.appendChild(pill);

        const dateCell = document.createElement("td");
        dateCell.textContent = item.transaction_date;

        const amountCell = document.createElement("td");
        const isIncome = item.transaction_type === "income";

        amountCell.className =
            isIncome ? "amount-income" : "amount-expense";

        amountCell.textContent =
            (isIncome ? "+ " : "- ") + currency.format(item.amount);

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(item.id);
        });

        actionCell.appendChild(deleteButton);

        row.append(
            titleCell,
            categoryCell,
            dateCell,
            amountCell,
            actionCell
        );

        transactionList.appendChild(row);
    });
}


async function loadCategorySummary() {
    const data = await apiRequest("/api/category-summary");

    categoryList.replaceChildren();

    if (data.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-state";
        message.textContent = "No expense data available yet.";
        categoryList.appendChild(message);
        return;
    }

    const maxValue = Math.max(
        ...data.map(item => Number(item.total)),
        1
    );

    data.forEach(item => {
        const row = document.createElement("div");
        row.className = "category-row";

        const info = document.createElement("div");
        info.className = "category-info";

        const name = document.createElement("span");
        name.textContent = item.category;

        const amount = document.createElement("span");
        amount.textContent = currency.format(item.total);

        info.append(name, amount);

        const track = document.createElement("div");
        track.className = "progress-track";

        const fill = document.createElement("div");
        fill.className = "progress-fill";

        fill.style.width =
            Math.max(2, (item.total / maxValue) * 100) + "%";

        track.appendChild(fill);
        row.append(info, track);
        categoryList.appendChild(row);
    });
}


async function refreshDashboard() {
    await Promise.all([
        loadSummary(),
        loadTransactions(),
        loadCategorySummary()
    ]);
}


// Delete a transaction

async function deleteTransaction(id) {
    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }

    try {
        await apiRequest(`/api/transactions/${id}`, {
            method: "DELETE"
        });

        showToast("Transaction deleted.");
        await refreshDashboard();

    } catch (error) {
        showToast(error.message);
    }
}


// Open and close the transaction form

document.getElementById("open-form").addEventListener("click", () => {
    modal.classList.add("show");
});

document.getElementById("close-form").addEventListener("click", () => {
    modal.classList.remove("show");
});

modal.addEventListener("click", event => {
    if (event.target === modal) {
        modal.classList.remove("show");
    }
});


// Update available categories when transaction type changes

typeSelect.addEventListener("change", updateCategoryOptions);


// Filter transactions

filterSelect.addEventListener("change", renderTransactions);


// Add a new transaction

form.addEventListener("submit", async event => {
    event.preventDefault();

    const message = document.getElementById("form-message");
    message.textContent = "";

    const payload = {
        title: document.getElementById("title").value,
        amount: document.getElementById("amount").value,
        transaction_type: typeSelect.value,
        category: categorySelect.value,
        transaction_date:
            document.getElementById("transaction-date").value,
        description:
            document.getElementById("description").value
    };

    try {
        await apiRequest("/api/transactions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        form.reset();
        setCurrentDate();
        updateCategoryOptions();

        modal.classList.remove("show");
        showToast("Transaction added successfully!");

        await refreshDashboard();

    } catch (error) {
        message.textContent = error.message;
    }
});


// Initialize dashboard

async function initializeDashboard() {
    setCurrentDate();

    try {
        await loadCategories();
        await refreshDashboard();

    } catch (error) {
        showToast("Could not load dashboard: " + error.message);
        console.error(error);
    }
}

initializeDashboard();
