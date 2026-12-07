
let defaultItems = [
    { name: "Tomato", price: 40, category: "Vegetables", unit: "kg" },
    { name: "Noodles", price: 80, category: "Groceries", unit: "pcs" },
    { name: "Potato", price: 35, category: "Vegetables", unit: "kg" },
    { name: "Onion", price: 50, category: "Vegetables", unit: "kg" },
    { name: "Carrot", price: 60, category: "Vegetables", unit: "kg" },
    { name: "Rice", price: 65, category: "Groceries", unit: "kg" },
    { name: "Milk", price: 33, category: "Dairy", unit: "L" },
    { name: "Curd", price: 50, category: "Dairy", unit: "kg" },
    { name: "Eggs", price: 9, category: "Eggs", unit: "pcs" },
    { name: "Apple", price: 120, category: "Fruits", unit: "kg" },
    { name: "Banana", price: 50, category: "Fruits", unit: "kg" },
    { name: "Chicken", price: 300, category: "Meat", unit: "kg" }
];

let deletedItems = JSON.parse(localStorage.getItem("deletedGroceryItems")) || [];
let savedDatabase = JSON.parse(localStorage.getItem("groceryDatabase")) || [];

function normalizeCategory(category) {
    if (!category || ["other", "other groceries"].includes(category.trim().toLowerCase())) {
        return "Miscellaneous";
    }
    return category.trim();
}

function getDefaultUnit(name, category) {
    let itemName = name.toLowerCase();
    let cat = normalizeCategory(category).toLowerCase();

    if (["eggs", "noodles"].includes(itemName)) return "pcs";

    if (["milk", "oil", "juice", "water"].some(x => itemName.includes(x))) {
        return "L";
    }

    if (["dairy"].includes(cat) && itemName.includes("milk")) return "L";

    return "kg";
}

let items = defaultItems
    .filter(item => !deletedItems.includes(item.name.toLowerCase()))
    .map(defaultItem => {
        let savedItem = savedDatabase.find(
            x => x.name.toLowerCase() === defaultItem.name.toLowerCase()
        );

        return savedItem
            ? { ...defaultItem, ...savedItem, unit: savedItem.unit || defaultItem.unit }
            : defaultItem;
    });

savedDatabase.forEach(savedItem => {
    if (
        !deletedItems.includes(savedItem.name.toLowerCase()) &&
        !items.some(x => x.name.toLowerCase() === savedItem.name.toLowerCase())
    ) {
        items.push({
            ...savedItem,
            category: normalizeCategory(savedItem.category),
            unit: savedItem.unit || getDefaultUnit(savedItem.name, savedItem.category)
        });
    }
});

items.forEach(item => {
    item.category = normalizeCategory(item.category);
    item.unit = item.unit || getDefaultUnit(item.name, item.category);
});

localStorage.setItem("groceryDatabase", JSON.stringify(items));

const groceryInput = document.getElementById("groceryInput");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const groceryList = document.getElementById("groceryList");
const clearSearch = document.getElementById("clearSearch");
const result = document.getElementById("result");
const cartTotal = document.getElementById("cartTotal");

let selectedItems = JSON.parse(localStorage.getItem("groceryCart")) || [];

selectedItems.forEach(item => {
    let databaseItem = items.find(
        x => x.name.toLowerCase() === item.name.toLowerCase()
    );

    if (databaseItem) {
        item.category = databaseItem.category;
        item.price = databaseItem.price;
        item.unit = item.unit || databaseItem.unit;
    } else {
        item.category = normalizeCategory(item.category);
        item.unit = item.unit || getDefaultUnit(item.name, item.category);
    }

    // Convert older saved cart items to the new quantity format.
    if (item.displayQuantity === undefined) {
        item.displayQuantity = item.quantity || 1;
        item.quantity = item.displayQuantity;
    }

    if (item.unit === "g") {
        item.quantity = item.displayQuantity / 1000;
    } else {
        item.quantity = item.displayQuantity;
    }
});

function saveCart() {
    localStorage.setItem("groceryCart", JSON.stringify(selectedItems));
}

// Quantity and unit helpers

function getQuantityOptions(unit) {
    if (unit === "g") {
        return [250, 500, 750, 1000, 1500, 2000, 5000];
    }

    if (unit === "pcs") {
        return [1, 2, 3, 4, 5, 10, 12, 24];
    }

    return [0.25, 0.5, 0.75, 1, 2, 3, 5];
}

function getQuantityFactor(amount, unit) {
    return unit === "g" ? amount / 1000 : amount;
}

function formatAmount(amount) {
    return Number(amount).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

function getItemTotal(item) {
    return item.price * item.quantity;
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
        span.textContent = item.name + " - ₹" + item.price + " / " + item.unit;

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
        existingItem.displayQuantity += 1;
        existingItem.unit = existingItem.unit || item.unit;
        existingItem.quantity = getQuantityFactor(
            existingItem.displayQuantity,
            existingItem.unit
        );
        existingItem.price = item.price;
        existingItem.category = normalizeCategory(item.category);
    } else {
        let unit = item.unit || getDefaultUnit(item.name, item.category);

        selectedItems.push({
            name: item.name,
            price: item.price,
            category: normalizeCategory(item.category),
            quantity: 1,
            displayQuantity: 1,
            unit: unit
        });
    }

    saveCart();
    displayGroceryList();
}

// Change selected quantity

function updateItemQuantity(index, value) {
    let item = selectedItems[index];

    item.displayQuantity = Number(value);
    item.quantity = getQuantityFactor(item.displayQuantity, item.unit);

    saveCart();
    displayGroceryList();
}

// Change measurement unit

function updateItemUnit(index, newUnit) {
    let item = selectedItems[index];
    let oldUnit = item.unit;
    let oldAmount = item.displayQuantity;

    let baseAmount = getQuantityFactor(oldAmount, oldUnit);

    item.unit = newUnit;

    item.displayQuantity = newUnit === "g"
        ? baseAmount * 1000
        : baseAmount;

    if (newUnit === "pcs") {
        item.displayQuantity = Math.max(1, Math.round(item.displayQuantity));
    }

    item.quantity = getQuantityFactor(item.displayQuantity, newUnit);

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
        price.textContent =
            "₹" + item.price + " × " +
            formatAmount(item.displayQuantity) + " " +
            item.unit + " = ₹" + getItemTotal(item).toFixed(2);

        details.appendChild(heading);
        details.appendChild(price);

        let controls = document.createElement("div");
        controls.className = "quantity-controls";

        let quantitySelect = document.createElement("select");
        quantitySelect.className = "grocery-quantity-select";

        let options = getQuantityOptions(item.unit);

        if (!options.includes(item.displayQuantity)) {
            options.push(item.displayQuantity);
            options.sort((a, b) => a - b);
        }

        options.forEach(amount => {
            let option = document.createElement("option");
            option.value = amount;
            option.textContent = formatAmount(amount);
            option.selected = Number(item.displayQuantity) === amount;
            quantitySelect.appendChild(option);
        });

        quantitySelect.onchange = () => {
            updateItemQuantity(index, quantitySelect.value);
        };

        let unitSelect = document.createElement("select");
        unitSelect.className = "grocery-unit-select";

        ["kg", "g", "L", "pcs"].forEach(unit => {
            let option = document.createElement("option");
            option.value = unit;
            option.textContent = unit;
            option.selected = item.unit === unit;
            unitSelect.appendChild(option);
        });

        unitSelect.onchange = () => {
            updateItemUnit(index, unitSelect.value);
        };

        let removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.textContent = "✕";
        removeBtn.className = "remove-grocery-btn";
        removeBtn.onclick = () => {
            selectedItems.splice(index, 1);
            saveCart();
            displayGroceryList();
        };

        controls.appendChild(quantitySelect);
        controls.appendChild(unitSelect);
        controls.appendChild(removeBtn);

        div.appendChild(details);
        div.appendChild(controls);

        groceryList.appendChild(div);
    });

    let total = selectedItems.reduce(
        (sum, item) => sum + getItemTotal(item),
        0
    );

    cartTotal.textContent = "₹" + total.toFixed(2);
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
        existingItem.category = normalizeCategory(category);
        newItem = existingItem;
    } else {
        newItem = {
            name: input,
            price: price,
            category: normalizeCategory(category),
            unit: getDefaultUnit(input, category)
        };

        items.push(newItem);
    }

    deletedItems = deletedItems.filter(
        name => name !== input.toLowerCase()
    );

    localStorage.setItem("deletedGroceryItems", JSON.stringify(deletedItems));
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
    document.getElementById("manualAddSection").style.display = "none";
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
        total: getItemTotal(item)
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

function displayPriceEditor() {
    let priceItems = document.getElementById("priceItems");

    priceItems.innerHTML = "";

    items.forEach((item, index) => {
        let row = document.createElement("div");
        row.className = "price-edit-row";

        let name = document.createElement("strong");
        name.textContent = item.name + " (₹/" + item.unit + ")";

        let priceInput = document.createElement("input");
        priceInput.type = "number";
        priceInput.min = "0.01";
        priceInput.step = "0.01";
        priceInput.value = item.price;
        priceInput.className = "updated-price";
        priceInput.dataset.index = index;

        let deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-grocery-btn";
        deleteBtn.textContent = "🗑";
        deleteBtn.title = "Delete " + item.name;
        deleteBtn.onclick = () => deleteGroceryItem(index);

        row.appendChild(name);
        row.appendChild(priceInput);
        row.appendChild(deleteBtn);

        priceItems.appendChild(row);
    });
}

function deleteGroceryItem(index) {
    let item = items[index];

    if (!confirm("Delete " + item.name + " from the grocery database?")) {
        return;
    }

    deletedItems.push(item.name.toLowerCase());

    localStorage.setItem(
        "deletedGroceryItems",
        JSON.stringify(deletedItems)
    );

    items.splice(index, 1);

    selectedItems = selectedItems.filter(
        x => x.name.toLowerCase() !== item.name.toLowerCase()
    );

    localStorage.setItem("groceryDatabase", JSON.stringify(items));

    saveCart();
    displayGroceryList();
    displayPriceEditor();

    searchResults.innerHTML = "";
    searchInput.value = "";

    alert(item.name + " deleted successfully!");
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
