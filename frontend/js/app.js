const { apiRequest, getUser, setSession, clearSession } = window.EcommerceAPI;

const state = {
  products: [],
  categories: [],
  cart: { items: [], total: 0 },
  orders: [],
  selectedProduct: null,
};

const views = ["home", "cart", "orders", "login", "register", "product"];

function formatPrice(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

function showView(viewName) {
  views.forEach((name) => {
    document.getElementById(`${name}-view`).classList.toggle("hidden", name !== viewName);
  });
}

function updateNav() {
  const user = getUser();
  document.getElementById("user-label").textContent = user ? `Hi, ${user.name}` : "Guest";
  document.getElementById("logout-btn").classList.toggle("hidden", !user);
  document.getElementById("login-btn").classList.toggle("hidden", !!user);
}

async function loadCategories() {
  state.categories = await apiRequest("/products/categories");
  const select = document.getElementById("category-filter");
  select.innerHTML = `<option value="">All Categories</option>`;
  state.categories.forEach((category) => {
    select.innerHTML += `<option value="${category.id}">${category.name}</option>`;
  });
}

async function loadProducts() {
  const categoryId = document.getElementById("category-filter").value;
  const search = document.getElementById("search-input").value.trim();
  const params = new URLSearchParams();
  if (categoryId) params.append("categoryId", categoryId);
  if (search) params.append("search", search);

  const query = params.toString() ? `?${params.toString()}` : "";
  state.products = await apiRequest(`/products/products${query}`);
  renderProducts();
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  grid.innerHTML = state.products
    .map(
      (product) => `
      <article class="product-card">
        <img src="${product.image_url}" alt="${product.name}" />
        <div class="product-body">
          <span class="badge">${product.category_name}</span>
          <h3>${product.name}</h3>
          <p>${product.description}</p>
          <div class="product-footer">
            <strong>${formatPrice(product.price)}</strong>
            <span class="stock">Stock: ${product.stock || 0}</span>
          </div>
          <div class="card-actions">
            <button class="btn secondary" data-action="view" data-id="${product.id}">View</button>
            <button class="btn primary" data-action="add" data-id="${product.id}">Add to Cart</button>
          </div>
        </div>
      </article>`
    )
    .join("");
}

async function openProduct(productId) {
  state.selectedProduct = await apiRequest(`/products/products/${productId}`);
  const reviews = await apiRequest(`/reviews/reviews/${productId}`);
  const product = state.selectedProduct;

  document.getElementById("product-detail").innerHTML = `
    <img src="${product.image_url}" alt="${product.name}" />
    <div>
      <span class="badge">${product.category_name}</span>
      <h2>${product.name}</h2>
      <p>${product.description}</p>
      <p><strong>${formatPrice(product.price)}</strong></p>
      <p>Available stock: ${product.stock || 0}</p>
      <button class="btn primary" id="detail-add-btn">Add to Cart</button>
      <div class="reviews">
        <h3>Customer Reviews</h3>
        ${
          reviews.length
            ? reviews
                .map(
                  (review) => `
              <div class="review-item">
                <strong>${review.user_name}</strong> - ${"★".repeat(review.rating)}
                <p>${review.comment || "No comment"}</p>
              </div>`
                )
                .join("")
            : "<p>No reviews yet.</p>"
        }
      </div>
    </div>
  `;

  document.getElementById("detail-add-btn").onclick = () => addToCart(product.id);
  showView("product");
}

async function addToCart(productId) {
  const user = getUser();
  if (!user) {
    showView("login");
    return;
  }

  await apiRequest("/cart/cart/add", {
    method: "POST",
    body: JSON.stringify({ productId, quantity: 1 }),
  });

  await loadCart();
  alert("Product added to cart");
}

async function loadCart() {
  const user = getUser();
  if (!user) {
    state.cart = { items: [], total: 0 };
    renderCart();
    return;
  }

  state.cart = await apiRequest(`/cart/cart/${user.id}`);
  renderCart();
}

function renderCart() {
  document.getElementById("cart-count").textContent = state.cart.items.length;
  const container = document.getElementById("cart-items");

  if (!state.cart.items.length) {
    container.innerHTML = "<p>Your cart is empty.</p>";
    document.getElementById("cart-total").textContent = formatPrice(0);
    return;
  }

  container.innerHTML = state.cart.items
    .map(
      (item) => `
      <div class="cart-row">
        <img src="${item.image_url}" alt="${item.name}" />
        <div>
          <h4>${item.name}</h4>
          <p>Qty: ${item.quantity} x ${formatPrice(item.price)}</p>
        </div>
        <strong>${formatPrice(item.line_total)}</strong>
        <button class="btn danger" data-remove="${item.id}">Remove</button>
      </div>`
    )
    .join("");

  document.getElementById("cart-total").textContent = formatPrice(state.cart.total);
}

async function checkout() {
  const user = getUser();
  if (!user) {
    showView("login");
    return;
  }

  const address = document.getElementById("shipping-address").value.trim();
  if (!address) {
    alert("Please enter shipping address");
    return;
  }

  await apiRequest("/orders/orders", {
    method: "POST",
    body: JSON.stringify({ shippingAddress: address }),
  });

  await loadCart();
  await loadOrders();
  alert("Order placed successfully");
  showView("orders");
}

async function loadOrders() {
  const user = getUser();
  if (!user) {
    state.orders = [];
    renderOrders();
    return;
  }

  state.orders = await apiRequest(`/orders/orders/${user.id}`);
  renderOrders();
}

function renderOrders() {
  const container = document.getElementById("orders-list");
  if (!state.orders.length) {
    container.innerHTML = "<p>No orders yet.</p>";
    return;
  }

  container.innerHTML = state.orders
    .map(
      (order) => `
      <div class="order-card">
        <div>
          <h4>Order #${order.id}</h4>
          <p>Status: <span class="badge">${order.status}</span></p>
          <p>${new Date(order.created_at).toLocaleString()}</p>
        </div>
        <strong>${formatPrice(order.total_amount)}</strong>
      </div>`
    )
    .join("");
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  setSession(result.token, result.user);
  updateNav();
  await loadCart();
  await loadOrders();
  showView("home");
}

async function handleRegister(event) {
  event.preventDefault();
  const name = document.getElementById("register-name").value.trim();
  const email = document.getElementById("register-email").value.trim();
  const password = document.getElementById("register-password").value;

  const result = await apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });

  setSession(result.token, result.user);
  updateNav();
  showView("home");
}

function bindEvents() {
  document.getElementById("home-link").onclick = () => showView("home");
  document.getElementById("cart-link").onclick = () => {
    loadCart();
    showView("cart");
  };
  document.getElementById("orders-link").onclick = () => {
    loadOrders();
    showView("orders");
  };
  document.getElementById("login-btn").onclick = () => showView("login");
  document.getElementById("logout-btn").onclick = () => {
    clearSession();
    updateNav();
    loadCart();
    showView("home");
  };

  document.getElementById("search-btn").onclick = loadProducts;
  document.getElementById("category-filter").onchange = loadProducts;
  document.getElementById("checkout-btn").onclick = checkout;
  document.getElementById("login-form").onsubmit = handleLogin;
  document.getElementById("register-form").onsubmit = handleRegister;

  document.getElementById("product-grid").onclick = async (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    const productId = button.dataset.id;
    if (button.dataset.action === "view") {
      await openProduct(productId);
    }
    if (button.dataset.action === "add") {
      await addToCart(productId);
    }
  };

  document.getElementById("cart-items").onclick = async (event) => {
    const button = event.target.closest("button[data-remove]");
    if (!button) return;
    await apiRequest(`/cart/cart/remove/${button.dataset.remove}`, { method: "DELETE" });
    await loadCart();
  };
}

async function init() {
  bindEvents();
  updateNav();
  await loadCategories();
  await loadProducts();
  await loadCart();
  showView("home");
}

init().catch((error) => {
  console.error(error);
  alert(error.message);
});
