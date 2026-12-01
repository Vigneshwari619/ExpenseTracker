
// Load purchase history
let purchaseHistory = JSON.parse(
    localStorage.getItem("purchaseHistory")
) || [];

// Load latest grocery categories
let currentDatabase = JSON.parse(
    localStorage.getItem("groceryDatabase")
) || [];

let categoryLookup = new Map();

currentDatabase.forEach(item => {
    categoryLookup.set(
        item.name.toLowerCase(),
        item.category
    );
});

// Update categories in old purchases
purchaseHistory.forEach(purchase => {
    purchase.items.forEach(item => {
        let latestCategory = categoryLookup.get(
            item.name.toLowerCase()
        );

        if (latestCategory) {
            item.category = latestCategory;
        }
    });
});

localStorage.setItem(
    "purchaseHistory",
    JSON.stringify(purchaseHistory)
);

// Format currency
function formatMoney(amount) {
    return "₹" + amount.toLocaleString("en-IN");
}

// Format date
function formatDate(date) {
    let parts = date.split("-");

    return new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    ).toLocaleDateString("en-IN");
}

// Display category chart
function displayCategoryChart(elementId, records) {
    let chart = document.getElementById(elementId);

    if (!chart) return;

    chart.innerHTML = "";

    let categories = {};

    records.forEach(purchase => {
        purchase.items.forEach(item => {
            let category = item.category || "Other Groceries";

            categories[category] =
                (categories[category] || 0) + item.total;
        });
    });

    let total = Object.values(categories).reduce(
        (sum, amount) => sum + amount,
        0
    );

    if (total === 0) {
        chart.textContent = "No expenses recorded yet.";
        return;
    }

    Object.entries(categories).forEach(([category, amount]) => {
        let percentage = (amount / total) * 100;

        let row = document.createElement("div");
        row.className = "chart-row";

        let label = document.createElement("div");
        label.className = "chart-label";

        let name = document.createElement("span");
        name.textContent = category;

        let value = document.createElement("strong");
        value.textContent = formatMoney(amount);

        label.appendChild(name);
        label.appendChild(value);

        let track = document.createElement("div");
        track.className = "chart-track";

        let fill = document.createElement("div");
        fill.className = "chart-fill";
        fill.style.width = percentage + "%";

        track.appendChild(fill);
        row.appendChild(label);
        row.appendChild(track);

        chart.appendChild(row);
    });
}

// Dashboard
function displayDashboard() {
    let totalExpenses = purchaseHistory.reduce(
        (sum, purchase) => sum + purchase.total,
        0
    );

    let totalPurchases = purchaseHistory.length;

    let totalItems = 0;
    let itemExpenses = {};

    purchaseHistory.forEach(purchase => {
        purchase.items.forEach(item => {
            totalItems += item.quantity;

            itemExpenses[item.name] =
                (itemExpenses[item.name] || 0) + item.total;
        });
    });

    let highestItem = "No purchases yet";
    let highestExpense = 0;

    Object.entries(itemExpenses).forEach(([name, amount]) => {
        if (amount > highestExpense) {
            highestExpense = amount;
            highestItem = name;
        }
    });

    document.getElementById("totalExpenses").textContent =
        formatMoney(totalExpenses);

    document.getElementById("totalPurchases").textContent =
        totalPurchases;

    document.getElementById("totalItems").textContent =
        totalItems;

    document.getElementById("highestExpense").textContent =
        formatMoney(highestExpense);

    document.getElementById("highestItem").textContent =
        highestItem;

    displayCategoryChart("categoryChart", purchaseHistory);

    let recent = document.getElementById("recentPurchases");

    recent.innerHTML = "";

    let sortedPurchases = [...purchaseHistory].sort(
        (a, b) => b.id - a.id
    );

    if (sortedPurchases.length === 0) {
        recent.textContent = "No purchases recorded yet.";
        return;
    }

    sortedPurchases.slice(0, 5).forEach(purchase => {
        let row = document.createElement("div");
        row.className = "history-item";

        let details = document.createElement("div");

        let heading = document.createElement("strong");
        heading.textContent =
            purchase.items.map(item => item.name).join(", ");

        let date = document.createElement("p");
        date.textContent = formatDate(purchase.date);

        details.appendChild(heading);
        details.appendChild(date);

        let amount = document.createElement("strong");
        amount.textContent = formatMoney(purchase.total);

        row.appendChild(details);
        row.appendChild(amount);

        recent.appendChild(row);
    });
}

// Monthly report
function displayMonthlyReport() {
    let monthInput = document.getElementById("monthSelect");

    if (!monthInput || !monthInput.value) return;

    let selectedMonth = monthInput.value;

    let monthlyPurchases = purchaseHistory.filter(purchase => {
        return purchase.date.startsWith(selectedMonth);
    });

    let monthlyTotal = monthlyPurchases.reduce(
        (sum, purchase) => sum + purchase.total,
        0
    );

    let date = new Date(selectedMonth + "-01");

    date.setMonth(date.getMonth() - 1);

    let previousMonth =
        date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0");

    let previousPurchases = purchaseHistory.filter(purchase => {
        return purchase.date.startsWith(previousMonth);
    });

    let previousTotal = previousPurchases.reduce(
        (sum, purchase) => sum + purchase.total,
        0
    );

    document.getElementById("monthlySpending").textContent =
        formatMoney(monthlyTotal);

    document.getElementById("monthlyPurchases").textContent =
        monthlyPurchases.length;

    document.getElementById("previousSpending").textContent =
        formatMoney(previousTotal);

    displayCategoryChart("monthlyChart", monthlyPurchases);

    let history = document.getElementById("purchaseHistory");

    history.innerHTML = "";

    if (monthlyPurchases.length === 0) {
        history.textContent =
            "No purchases recorded for this month.";
        return;
    }

    let sortedPurchases = [...monthlyPurchases].sort(
        (a, b) => b.id - a.id
    );

    sortedPurchases.forEach(purchase => {
        let row = document.createElement("div");
        row.className = "history-item";

        let details = document.createElement("div");

        let heading = document.createElement("strong");

        heading.textContent =
            purchase.items.map(item =>
                item.name + " (x" + item.quantity + ")"
            ).join(", ");

        let date = document.createElement("p");
        date.textContent = formatDate(purchase.date);

        details.appendChild(heading);
        details.appendChild(date);

        let amount = document.createElement("strong");
        amount.textContent = formatMoney(purchase.total);

        row.appendChild(details);
        row.appendChild(amount);

        history.appendChild(row);
    });
}

// Month selector
let monthSelect = document.getElementById("monthSelect");

if (monthSelect) {
    let now = new Date();

    monthSelect.value =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0");

    monthSelect.addEventListener(
        "change",
        displayMonthlyReport
    );
}

// Initialize page
if (document.getElementById("totalExpenses")) {
    displayDashboard();
}

if (document.getElementById("monthlySpending")) {
    displayMonthlyReport();
}
