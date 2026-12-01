
let defaultItems = [
    { name: "Tomato", price: 40, category: "Vegetables" },
    { name: "Noodles", price: 80, category: "Groceries" },
    { name: "Potato", price: 35, category: "Vegetables" },
    { name: "Onion", price: 50, category: "Vegetables" },
    { name: "Carrot", price: 60, category: "Vegetables" },
    { name: "Rice", price: 65, category: "Groceries" },
    { name: "Milk", price: 33, category: "Dairy" },
    { name: "Curd", price: 50, category: "Dairy" },
    { name: "Eggs", price: 9, category: "Eggs" },
    { name: "Apple", price: 120, category: "Fruits" },
    { name: "Banana", price: 50, category: "Fruits" },
    { name: "Chicken", price: 300, category: "Meat" }
];

// Load saved database while preserving updated prices and categories
let savedDatabase = JSON.parse(localStorage.getItem("groceryDatabase")) || [];

let items = defaultItems.map(defaultItem => {
    let savedItem = savedDatabase.find(
        x => x.name.toLowerCase() === defaultItem.name.toLowerCase()
    );

    return savedItem ? { ...defaultItem, ...savedItem } : defaultItem;
});

savedDatabase.forEach(savedItem => {
    if (!items.some(x => x.name.toLowerCase() === savedItem.name.toLowerCase())) {
        items.push(savedItem);
    }
});

// Convert old category names
function normalizeCategory(category) {
    if (!category || ["other", "other groceries"].includes(category.trim().toLowerCase())) {
        return "Miscellaneous";
    }

    return category.trim();
}

items.forEach(item => {
    item.category = normalizeCategory(item.category);
});

localStorage.setItem("groceryDatabase", JSON.stringify(items));

// HTML elements
const groceryInput = document.getElementById("groceryInput");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const groceryList = document.getElementById("groceryList");
const clearSearch = document.getElementById("clearSearch");
const result = document.getElementById("result");
const cartTotal = document.getElementById("cartTotal");

// Load saved cart
let selectedItems = JSON.parse(localStorage.getItem("groceryCart")) || [];

selectedItems.forEach(item => {
    let databaseItem = items.find(
        x => x.name.toLowerCase() === item.name.toLowerCase()
    );

    if (databaseItem) {
        item.category = databaseItem.category;
        item.price = databaseItem.price;
    } else {
        item.category = normalizeCategory(item.category);
    }
});

function saveCart() {
    localStorage.setItem("groceryCart", JSON.stringify(selectedItems));
}

// Category dropdown
function populateCategories() {
    let categories = JSON.parse(localStorage.getItem("groceryCategories")) || [];

    categories = categories.map(normalizeCategory);

    items.forEach(item => {
        item.category = normalizeCategory(item.category);

        if (!categories.some(x => x.toLowerCase() === item.category.toLowerCase())) {
            categories.push(item.category);
        }
    });

    categories = [...new Set(categories.map(x => x.trim()))];

    if (!categories.includes("Miscellaneous")) {
        categories.push("Miscellaneous");
    }

    localStorage.setItem("groceryCategories", JSON.stringify(categories));
    localStorage.setItem("groceryDatabase", JSON.stringify(items));

    let dropdown = document.getElementById("groceryCategory");

    if (!dropdown) return;

    dropdown.innerHTML = '<option value="">Select Category</option>';

    categories.forEach(category => {
        let option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        dropdown.appendChild(option);
    });
}

// Add new category
function addCategory() {
    let category = prompt("Enter new category name:");

    if (!category || category.trim() === "") return;

    category = category.trim();

    let categories = JSON.parse(localStorage.getItem("groceryCategories")) || [];

    if (categories.some(x => x.toLowerCase() === category.toLowerCase())) {
        alert("Category already exists!");
        return;
    }

    categories.push(category);

    localStorage.setItem("groceryCategories", JSON.stringify(categories));

    populateCategories();

    document.getElementById("groceryCategory").value = category;
}

// Spelling correction
function editDistance(a, b) {
    let matrix = [];

    for (let i = 0; i <= a.length; i++) {
        matrix[i] = [i];
    }

    for (let j = 0; j <= b.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            let cost = a[i - 1] === b[j - 1] ? 0 : 1;

            matrix[i][j] = Math.min(
                matrix[i - 1][j] + 1,
                matrix[i][j - 1] + 1,
                matrix[i - 1][j - 1] + cost
            );
        }
    }

    return matrix[a.length][b.length];
}

function similarity(a, b) {
    return 1 - editDistance(a, b) / Math.max(a.length, b.length, 1);
}

// Search grocery items
searchInput.addEventListener("input", function () {
    let query = searchInput.value.toLowerCase().trim();

    searchResults.innerHTML = "";
    document.getElementById("manualAddSection").style.display = "none";

    if (query === "") return;

    let matchedItems = items.map(item => {
        let name = item.name.toLowerCase();
        let words = name.split(" ");

        let score = Math.max(
            similarity(query, name),
            ...words.map(word => similarity(query, word))
        );

        return { ...item, score };
    }).filter(item => {
        return item.name.toLowerCase().includes(query) || item.score >= 0.45;
    }).sort((a, b) => b.score - a.score);

    matchedItems.forEach(item => {
        let div = document.createElement("div");
        div.className = "result-item";

        let img = document.createElement("img");
        img.src = "https://placehold.co/60x60?text=" + encodeURIComponent(item.name);

        let span = document.createElement("span");
        span.textContent = item.name + " - ₹" + item.price;

        div.appendChild(img);
        div.appendChild(span);

        div.addEventListener("click", function () {
            addToGroceryList(item);

            searchInput.value = "";
            searchResults.innerHTML = "";
            document.getElementById("manualAddSection").style.display = "none";
        });

        searchResults.appendChild(div);
    });

    if (matchedItems.length === 0) {
        document.getElementById("manualAddSection").style.display = "block";
    }
});

// Add item to grocery list
function addToGroceryList(item) {
    let existingItem = selectedItems.find(
        x => x.name.toLowerCase() === item.name.toLowerCase()
    );

    if (existingItem) {
        existingItem.quantity++;
        existingItem.price = item.price;
        existingItem.category = normalizeCategory(item.category);
    } else {
        selectedItems.push({
            name: item.name,
            price: item.price,
            category: normalizeCategory(item.category),
            quantity: 1
        });
    }

    saveCart();
    displayGroceryList();
}

// Display grocery list
function displayGroceryList() {
    groceryList.innerHTML = "";

    if (selectedItems.length === 0) {
        groceryList.innerHTML = '<p class="empty-message">Your grocery list is empty.</p>';
    }

    selectedItems.forEach((item, index) => {
        let div = document.createElement("div");
        div.className = "grocery-item";

        let details = document.createElement("div");
        details.className = "item-details";

        let heading = document.createElement("h3");
        heading.textContent = item.name;

        let price = document.createElement("p");
        price.textContent = "₹" + item.price + " × " + item.quantity +
            " = ₹" + (item.price * item.quantity);

        details.appendChild(heading);
        details.appendChild(price);

        let controls = document.createElement("div");
        controls.className = "quantity-controls";

        let minus = document.createElement("button");
        minus.textContent = "−";
        minus.onclick = () => changeQuantity(index, -1);

        let quantity = document.createElement("span");
        quantity.className = "quantity";
        quantity.textContent = item.quantity;

        let plus = document.createElement("button");
        plus.textContent = "+";
        plus.onclick = () => changeQuantity(index, 1);

        controls.appendChild(minus);
        controls.appendChild(quantity);
        controls.appendChild(plus);

        div.appendChild(details);
        div.appendChild(controls);

        groceryList.appendChild(div);
    });

    let total = selectedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    cartTotal.textContent = "₹" + total;
}

// Change quantity
function changeQuantity(index, amount) {
    selectedItems[index].quantity += amount;

    if (selectedItems[index].quantity <= 0) {
        selectedItems.splice(index, 1);
    }

    saveCart();
    displayGroceryList();
}

// Add new grocery item
function addItem() {
    let input = groceryInput.value.trim();

    let price = Number(document.getElementById("groceryPrice").value);

    let category = document.getElementById("groceryCategory").value || "Miscellaneous";

    if (input === "") {
        result.textContent = "Please enter an item!";
        return;
    }

    if (!Number.isFinite(price) || price <= 0) {
        result.textContent = "Please enter a valid price!";
        return;
    }

    let existingItem = items.find(
        x => x.name.toLowerCase() === input.toLowerCase()
    );

    let newItem;

    if (existingItem) {
        existingItem.price = price;
        existingItem.category = category;
        newItem = existingItem;
    } else {
        newItem = {
            name: input,
            price: price,
            category: category
        };

        items.push(newItem);
    }

    localStorage.setItem("groceryDatabase", JSON.stringify(items));

    let categories = JSON.parse(localStorage.getItem("groceryCategories")) || [];

    if (!categories.some(x => x.toLowerCase() === category.toLowerCase())) {
        categories.push(category);
        localStorage.setItem("groceryCategories", JSON.stringify(categories));
    }

    addToGroceryList(newItem);

    groceryInput.value = "";
    document.getElementById("groceryPrice").value = "";
    document.getElementById("groceryCategory").value = "";

    result.textContent = input + " added successfully!";
}

// Clear search
clearSearch.addEventListener("click", function () {
    searchInput.value = "";
    searchResults.innerHTML = "";
});

// Confirm purchase
function confirmPurchase() {
    if (selectedItems.length === 0) {
        alert("Your grocery list is empty!");
        return;
    }

    let confirmation = confirm("Do you want to confirm this purchase?");

    if (!confirmation) return;

    let purchases = JSON.parse(localStorage.getItem("purchaseHistory")) || [];

    let now = new Date();

    let purchaseDate =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

    let purchasedItems = selectedItems.map(item => ({
        ...item,
        total: item.price * item.quantity
    }));

    let total = purchasedItems.reduce(
        (sum, item) => sum + item.total,
        0
    );

    purchases.push({
        id: Date.now(),
        date: purchaseDate,
        items: purchasedItems,
        total: total
    });

    localStorage.setItem("purchaseHistory", JSON.stringify(purchases));

    selectedItems = [];

    saveCart();
    displayGroceryList();

    alert("Purchase recorded successfully!");

    window.location.href = "dashboard.html";
}

// Reset testing data
function resetTestingData() {
    let confirmReset = confirm(
        "Are you sure? This will delete all test purchases, cart items and custom groceries."
    );

    if (!confirmReset) return;

    localStorage.removeItem("groceryDatabase");
    localStorage.removeItem("groceryCart");
    localStorage.removeItem("purchaseHistory");
    localStorage.removeItem("groceryCategories");

    alert("Testing data has been reset!");

    location.reload();
}

// Initial display
populateCategories();
saveCart();
displayGroceryList();

// Price editor
function togglePriceEditor() {
    let editor = document.getElementById("priceEditor");

    if (editor.style.display === "none") {
        editor.style.display = "block";
        displayPriceEditor();
    } else {
        editor.style.display = "none";
    }
}

// Display grocery prices
function displayPriceEditor() {
    let priceItems = document.getElementById("priceItems");

    priceItems.innerHTML = "";

    items.forEach((item, index) => {
        let row = document.createElement("div");
        row.className = "price-edit-row";

        let name = document.createElement("strong");
        name.textContent = item.name;

        let priceInput = document.createElement("input");
        priceInput.type = "number";
        priceInput.min = "0.01";
        priceInput.step = "0.01";
        priceInput.value = item.price;
        priceInput.className = "updated-price";
        priceInput.dataset.index = index;

        row.appendChild(name);
        row.appendChild(priceInput);

        priceItems.appendChild(row);
    });
}

// Save updated prices
function saveUpdatedPrices() {
    let priceInputs = document.querySelectorAll(".updated-price");

    for (let input of priceInputs) {
        if (
            input.value.trim() === "" ||
            !Number.isFinite(Number(input.value)) ||
            Number(input.value) <= 0
        ) {
            alert("Please enter valid prices for all items!");
            return;
        }
    }

    priceInputs.forEach(input => {
        let index = Number(input.dataset.index);
        items[index].price = Number(input.value);
    });

    localStorage.setItem("groceryDatabase", JSON.stringify(items));

    selectedItems.forEach(cartItem => {
        let updatedItem = items.find(
            item => item.name.toLowerCase() === cartItem.name.toLowerCase()
        );

        if (updatedItem) {
            cartItem.price = updatedItem.price;
        }
    });

    saveCart();
    displayGroceryList();

    alert("Grocery prices updated successfully!");

    document.getElementById("priceEditor").style.display = "none";
}
function resetTestingData() {
    let confirmReset = confirm(
        "Are you sure? This will delete all test purchases, cart items and custom groceries."
    );

    if (!confirmReset) return;

    localStorage.removeItem("groceryDatabase");
    localStorage.removeItem("groceryCart");
    localStorage.removeItem("purchaseHistory");

    alert("Testing data has been reset!");

    location.reload();
}