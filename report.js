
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

// Display expandable category chart
function displayCategoryChart(elementId, records) {
    let chart = document.getElementById(elementId);

    if (!chart) return;

    chart.innerHTML = "";

    let categories = {};

    records.forEach(purchase => {
        purchase.items.forEach(item => {
            let category = item.category || "Other Groceries";

            if (!categories[category]) {
                categories[category] = { total: 0, items: [] };
            }

            categories[category].total += Number(item.total) || 0;

            categories[category].items.push({
                name: item.name,
                quantity: item.quantity,
                total: Number(item.total) || 0
            });
        });
    });

    let total = Object.values(categories).reduce(
        (sum, category) => sum + category.total,
        0
    );

    if (total === 0) {
        chart.textContent = "No expenses recorded yet.";
        return;
    }

    Object.entries(categories).forEach(([category, data]) => {
        let percentage = (data.total / total) * 100;

        let row = document.createElement("div");
        row.className = "chart-row";

        let toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "category-toggle";
        toggle.setAttribute("aria-expanded", "false");

        let label = document.createElement("span");
        label.className = "chart-label";

        let name = document.createElement("span");
        name.textContent = category;

        let value = document.createElement("strong");
        value.textContent = formatMoney(data.total);

        label.appendChild(name);
        label.appendChild(value);

        let arrow = document.createElement("span");
        arrow.className = "category-arrow";
        arrow.textContent = "▾";

        toggle.appendChild(label);
        toggle.appendChild(arrow);

        let track = document.createElement("div");
        track.className = "chart-track";

        let fill = document.createElement("div");
        fill.className = "chart-fill";
        fill.style.width = percentage + "%";

        track.appendChild(fill);

        let details = document.createElement("div");
        details.className = "category-details";
        details.hidden = true;

        data.items.forEach(item => {
            let itemRow = document.createElement("div");
            itemRow.className = "category-detail-item";

            let itemName = document.createElement("span");
            itemName.textContent = item.name +
                (item.quantity ? " × " + item.quantity : "");

            let itemAmount = document.createElement("strong");
            itemAmount.textContent = formatMoney(item.total);

            itemRow.appendChild(itemName);
            itemRow.appendChild(itemAmount);
            details.appendChild(itemRow);
        });

        toggle.addEventListener("click", function () {
            let isOpen = !details.hidden;
            details.hidden = isOpen;
            toggle.setAttribute("aria-expanded", String(!isOpen));
            arrow.textContent = isOpen ? "▾" : "▴";
        });

        row.appendChild(toggle);
        row.appendChild(track);
        row.appendChild(details);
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

    let now = new Date();
    let currentMonth =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0");

    let monthlyPurchases = purchaseHistory
        .filter(purchase => purchase.date.startsWith(currentMonth))
        .sort((a, b) => {
            if (a.date !== b.date) return b.date.localeCompare(a.date);
            return b.id - a.id;
        });

    if (monthlyPurchases.length === 0) {
        recent.textContent = "No purchases recorded for this month.";
        return;
    }

    let currentDate = "";

    monthlyPurchases.forEach(purchase => {
        if (purchase.date !== currentDate) {
            currentDate = purchase.date;

            let dateHeading = document.createElement("h3");
            dateHeading.className = "history-date-heading";
            dateHeading.textContent = formatDate(purchase.date);
            recent.appendChild(dateHeading);
        }

        let row = document.createElement("div");
        row.className = "history-item";

        let details = document.createElement("div");

        let heading = document.createElement("strong");
        heading.textContent =
            purchase.items.map(item => item.name).join(", ");

        details.appendChild(heading);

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

// Calculate least spent day
let dailySpending = {};

monthlyPurchases.forEach(purchase => {
    let date = purchase.date;
    let amount = Number(purchase.total) || 0;

    dailySpending[date] = (dailySpending[date] || 0) + amount;
});

let leastSpentDate = "--";
let leastSpentAmount = 0;

let dailyEntries = Object.entries(dailySpending);

if (dailyEntries.length > 0) {
    dailyEntries.sort((a, b) => {
        return a[1] - b[1] || a[0].localeCompare(b[0]);
    });

    leastSpentDate = formatDate(dailyEntries[0][0]);
    leastSpentAmount = dailyEntries[0][1];
}

document.getElementById("leastSpentDay").textContent =
    leastSpentDate;

document.getElementById("leastSpentAmount").textContent =
    dailyEntries.length > 0
        ? "Spent " + formatMoney(leastSpentAmount)
        : "No purchases yet";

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
