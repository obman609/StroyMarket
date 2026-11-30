const KEYS = {
    users: "ten_users_v1",
    materials: "ten_materials_v1",
    orders: "ten_orders_v1",
    session: "ten_session_v1",
    cart: "ten_cart_v1"
  };
  
  const DEFAULT_MATERIALS = [
    {
      id: 1,
      category: "Кирпич и блоки",
      name_ru: "Кирпич красный одинарный М-150",
      price: 2200,
      price_qty: 1,
      stock: 5000,
      unit: "шт",
      image_url: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=60",
      admin_username: "seller1"
    },
    {
      id: 2,
      category: "Цемент и сухие смеси",
      name_ru: "Портландцемент М500 50кг",
      price: 85000,
      price_qty: 1,
      stock: 120,
      unit: "50 кг",
      image_url: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=60",
      admin_username: "seller1"
    },
    {
      id: 3,
      category: "Пиломатериалы",
      name_ru: "Доска обрезная хвойная 50×150×6000мм",
      price: 140000,
      price_qty: 1,
      stock: 45,
      unit: "шт",
      image_url: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=800&q=60",
      admin_username: "seller1"
    },
    {
      id: 4,
      category: "Краски и химия",
      name_ru: "Краска интерьерная белая моющаяся 10л",
      price: 250000,
      price_qty: 1,
      stock: 30,
      unit: "10 л",
      image_url: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=800&q=60",
      admin_username: "seller1"
    }
  ];
  
  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  
  function saveJson(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }
  
  let users = loadJson(KEYS.users, []);
  let materials = loadJson(KEYS.materials, DEFAULT_MATERIALS);
  let orders = loadJson(KEYS.orders, []);
  let currentUser = loadJson(KEYS.session, null);
  let cart = loadJson(KEYS.cart, []);
  let selectedCategory = "Все";
  let searchQuery = "";
  
  function persist() {
    saveJson(KEYS.users, users);
    saveJson(KEYS.materials, materials);
    saveJson(KEYS.orders, orders);
    saveJson(KEYS.session, currentUser);
    saveJson(KEYS.cart, cart);
  }
  
  function nextId(list) {
    return list.length ? Math.max(...list.map((x) => Number(x.id) || 0)) + 1 : 1;
  }
  
  function esc(v) {
    return String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }
  
  function formatSum(n) {
    return Number(n || 0).toLocaleString("ru-RU");
  }
  
  function readPhotoFile(input, targetId) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const el = document.getElementById(targetId);
      if (el) el.value = reader.result;
    };
    reader.readAsDataURL(file);
  }
  
  // --- Шапка и модалки ---
  document.getElementById("brand-home").addEventListener("click", () => {
    showCatalogMode();
  });
  
  document.getElementById("global-search").addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    drawCatalog();
  });
  
  document.getElementById("categories-bar").addEventListener("click", (e) => {
    const btn = e.target.closest(".cat-pill");
    if (!btn) return;
    selectedCategory = btn.dataset.cat;
    document.querySelectorAll(".cat-pill").forEach((p) => p.classList.toggle("active", p === btn));
    drawCatalog();
  });
  
  document.getElementById("open-login-btn").addEventListener("click", () => openAuthModal("login"));
  document.getElementById("close-auth-modal").addEventListener("click", () => {
    document.getElementById("auth-modal").classList.add("hidden");
  });
  document.getElementById("tab-login").addEventListener("click", () => openAuthModal("login"));
  document.getElementById("tab-register").addEventListener("click", () => openAuthModal("register"));
  
  document.getElementById("logout-btn").addEventListener("click", () => {
    currentUser = null;
    persist();
    renderHeaderAndSections();
  });
  
  document.getElementById("cart-open-btn").addEventListener("click", openCartModal);
  document.getElementById("close-cart-modal").addEventListener("click", () => {
    document.getElementById("cart-modal").classList.add("hidden");
  });
  
  document.getElementById("open-db-btn").addEventListener("click", () => {
    if (!currentUser || currentUser.role !== "superadmin") return;
    drawDbModal();
    document.getElementById("db-modal").classList.remove("hidden");
  });
  document.getElementById("close-db-modal").addEventListener("click", () => {
    document.getElementById("db-modal").classList.add("hidden");
  });
  
  function updateCartBadge() {
    const count = cart.reduce((acc, item) => acc + (Number(item.quantity) || 0), 0);
    document.getElementById("cart-count").textContent = count;
  }
  
  function showCatalogMode() {
    document.getElementById("catalog-section").classList.remove("hidden");
    document.getElementById("workspace-section").classList.add("hidden");
    drawCatalog();
  }
  
  function renderHeaderAndSections() {
    const guestBox = document.getElementById("auth-guest-actions");
    const userBox = document.getElementById("auth-user-actions");
    const chip = document.getElementById("user-chip-label");
    const dbBar = document.getElementById("superadmin-db-bar");
    const catalogSec = document.getElementById("catalog-section");
    const workSec = document.getElementById("workspace-section");
  
    updateCartBadge();
  
    if (!currentUser) {
      guestBox.classList.remove("hidden");
      userBox.classList.add("hidden");
      dbBar.classList.add("hidden");
      catalogSec.classList.remove("hidden");
      workSec.classList.add("hidden");
      drawCatalog();
      return;
    }
  
    guestBox.classList.add("hidden");
    userBox.classList.remove("hidden");
    const roleLabel =
      currentUser.role === "superadmin"
        ? "Супер-Админ"
        : currentUser.role === "admin"
        ? "Продавец"
        : "Покупатель";
    chip.textContent = `${currentUser.fullname || currentUser.username} · ${roleLabel}`;
    dbBar.classList.toggle("hidden", currentUser.role !== "superadmin");
  
    if (currentUser.role === "buyer") {
      catalogSec.classList.remove("hidden");
      workSec.classList.remove("hidden");
      drawCatalog();
      renderBuyerWorkspace(workSec);
    } else if (currentUser.role === "admin") {
      catalogSec.classList.add("hidden");
      workSec.classList.remove("hidden");
      renderAdminWorkspace(workSec);
    } else {
      catalogSec.classList.add("hidden");
      workSec.classList.remove("hidden");
      renderSuperAdminWorkspace(workSec);
    }
  }
  
  // --- Авторизация и регистрация ---
  function openAuthModal(mode) {
    document.getElementById("auth-modal").classList.remove("hidden");
    document.getElementById("tab-login").classList.toggle("active", mode === "login");
    document.getElementById("tab-register").classList.toggle("active", mode === "register");
    document.getElementById("auth-modal-title").textContent =
      mode === "login" ? "Вход в аккаунт" : "Регистрация";
  
    const body = document.getElementById("auth-modal-body");
    if (mode === "login") {
      body.innerHTML = `
        <div id="m-login-err" class="err-text"></div>
        <div class="form-grid">
          <input type="text" id="m-login-user" placeholder="Логин" />
          <input type="password" id="m-login-pass" placeholder="Пароль" />
        </div>
        <button class="btn-primary-sm" id="m-login-btn" style="width:100%;">Войти</button>
      `;
      document.getElementById("m-login-btn").addEventListener("click", doLogin);
    } else {
      body.innerHTML = `
        <div id="m-reg-err" class="err-text"></div>
        <div id="m-reg-ok" class="ok-text"></div>
        <div class="form-grid">
          <input type="text" id="m-reg-user" placeholder="Логин" />
          <input type="password" id="m-reg-pass" placeholder="Пароль" />
        </div>
        <div class="form-grid">
          <select id="m-reg-role">
            <option value="buyer">Покупатель</option>
            <option value="admin">Продавец (Администратор)</option>
          </select>
          <input type="text" id="m-reg-name" placeholder="ФИО / Название магазина" />
        </div>
        <div class="form-grid">
          <input type="text" id="m-reg-phone" placeholder="Телефон" />
          <input type="text" id="m-reg-addr" placeholder="Адрес доставки (покупателя)" />
        </div>
        <button class="btn-primary-sm" id="m-reg-btn" style="width:100%;">Зарегистрироваться</button>
      `;
      document.getElementById("m-reg-role").addEventListener("change", (e) => {
        document.getElementById("m-reg-addr").placeholder =
          e.target.value === "admin"
            ? "Адрес вашего магазина / склада"
            : "Адрес доставки на дом";
      });
      document.getElementById("m-reg-btn").addEventListener("click", doRegister);
    }
  }
  
  function doLogin() {
    const err = document.getElementById("m-login-err");
    err.textContent = "";
    const username = document.getElementById("m-login-user").value.trim();
    const password = document.getElementById("m-login-pass").value;
  
    if (username === "23" && password === "09") {
      currentUser = {
        id: 0,
        username: "23",
        password: "09",
        role: "superadmin",
        fullname: "Супер Администратор",
        address: ""
      };
      persist();
      document.getElementById("auth-modal").classList.add("hidden");
      renderHeaderAndSections();
      return;
    }
  
    const found = users.find((u) => u.username === username && u.password === password);
    if (!found) {
      err.textContent = "Неверный логин или пароль";
      return;
    }
  
    currentUser = { ...found };
    persist();
    document.getElementById("auth-modal").classList.add("hidden");
    renderHeaderAndSections();
  }
  
  function doRegister() {
    const err = document.getElementById("m-reg-err");
    const ok = document.getElementById("m-reg-ok");
    err.textContent = "";
    ok.textContent = "";
  
    const username = document.getElementById("m-reg-user").value.trim();
    const password = document.getElementById("m-reg-pass").value;
    const role = document.getElementById("m-reg-role").value;
    const fullname = document.getElementById("m-reg-name").value.trim();
    const phone = document.getElementById("m-reg-phone").value.trim();
    const address = document.getElementById("m-reg-addr").value.trim();
  
    if (!username || !password) {
      err.textContent = "Введите логин и пароль";
      return;
    }
    if (username === "23") {
      err.textContent = "Этот логин зарезервирован системой";
      return;
    }
    if (users.some((u) => u.username === username)) {
      err.textContent = "Пользователь с таким логином уже существует";
      return;
    }
  
    users.push({
      id: nextId(users),
      username,
      password,
      role,
      fullname: fullname || username,
      phone,
      address
    });
    persist();
    ok.textContent = "Регистрация успешна! Переключитесь на вкладку «Вход».";
  }
  
  // --- Каталог ---
  function drawCatalog() {
    const grid = document.getElementById("materials-grid");
    const filtered = materials.filter((m) => {
      const matchCat = selectedCategory === "Все" || (m.category || "Кирпич и блоки") === selectedCategory;
      const matchSearch = !searchQuery || String(m.name_ru || "").toLowerCase().includes(searchQuery);
      return matchCat && matchSearch;
    });
  
    if (!filtered.length) {
      grid.innerHTML = '<p class="muted">По вашему запросу товары не найдены.</p>';
      return;
    }
  
    grid.innerHTML = filtered
      .map((m) => {
        const pqty = Number(m.price_qty) || 1;
        const priceNote = pqty > 1 ? ` / ${pqty} ${esc(m.unit)}` : ` / ${esc(m.unit)}`;
        const imgHtml = m.image_url
          ? `<img src="${esc(m.image_url)}" alt="${esc(m.name_ru)}" />`
          : `<span class="muted">Нет фото</span>`;
  
        return `
          <article class="product-card">
            <div class="product-img-wrap">
              ${imgHtml}
              <span class="product-cat-badge">${esc(m.category || "Стройматериалы")}</span>
            </div>
            <div class="product-body">
              <div>
                <div class="product-title">${esc(m.name_ru)}</div>
                <div class="product-stock">В наличии: ${m.stock} ${esc(m.unit)}</div>
                <div class="product-price">${formatSum(m.price)} сум <span>${priceNote}</span></div>
              </div>
              <div class="product-actions">
                <input type="number" class="qty-input-sm" id="cat-qty-${m.id}" value="1" min="1" max="${m.stock}" />
                <button class="btn-cart-add" onclick="addFromCatalog(${m.id})" ${m.stock < 1 ? "disabled" : ""}>
                  🛒 В корзину
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }
  
  function addFromCatalog(materialId) {
    const mat = materials.find((m) => m.id === materialId);
    if (!mat) return;
  
    const input = document.getElementById(`cat-qty-${materialId}`);
    const qty = parseInt(input ? input.value : "1", 10);
  
    if (!qty || qty < 1) {
      alert("Введите количество не менее 1");
      return;
    }
    if (qty > mat.stock) {
      alert(`Недостаточно товара на складе. Доступно: ${mat.stock}`);
      return;
    }
  
    const existing = cart.find((c) => c.material_id === materialId);
    if (existing) {
      existing.quantity = Math.min(mat.stock, existing.quantity + qty);
    } else {
      cart.push({ material_id: materialId, quantity: qty });
    }
  
    if (input) input.value = 1;
    persist();
    updateCartBadge();
  }
  
  // --- Корзина и оформление заказа ---
  function openCartModal() {
    document.getElementById("cart-modal").classList.remove("hidden");
    drawCartModal();
  }
  
  function removeCartItem(materialId) {
    cart = cart.filter((c) => c.material_id !== materialId);
    persist();
    updateCartBadge();
    drawCartModal();
  }
  
  function drawCartModal() {
    const body = document.getElementById("cart-modal-body");
    if (!cart.length) {
      body.innerHTML = '<p class="muted">Корзина пуста. Выберите товары в каталоге.</p>';
      return;
    }
  
    let total = 0;
    let rowsHtml = "";
  
    cart.forEach((item) => {
      const m = materials.find((x) => x.id === item.material_id);
      if (!m) return;
      const pqty = Number(m.price_qty) || 1;
      const sum = Math.round((Number(m.price) / pqty) * Number(item.quantity));
      total += sum;
  
      rowsHtml += `
        <tr>
          <td>${esc(m.name_ru)}</td>
          <td>${item.quantity} ${esc(m.unit)}</td>
          <td>${formatSum(sum)} сум</td>
          <td><button class="btn-danger-sm" onclick="removeCartItem(${m.id})">Удалить</button></td>
        </tr>
      `;
    });
  
    const defaultAddr = currentUser && currentUser.role === "buyer" ? currentUser.address || "" : "";
  
    body.innerHTML = `
      <div id="cart-err" class="err-text"></div>
      <div id="cart-ok" class="ok-text"></div>
      <table>
        <thead><tr><th>Товар</th><th>Количество</th><th>Сумма</th><th></th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p style="margin:12px 0;font-weight:700;">Итого: ${formatSum(total)} сум</p>
  
      <div class="form-grid">
        <div>
          <label class="muted">Способ получения</label>
          <select id="order-delivery-type" onchange="toggleCartDelivery()">
            <option value="delivery">Доставка на дом</option>
            <option value="pickup">Самовывоз из магазина</option>
          </select>
        </div>
        <div id="order-addr-wrap">
          <label class="muted">Адрес доставки</label>
          <input type="text" id="order-delivery-addr" value="${esc(defaultAddr)}" placeholder="Введите адрес доставки" />
        </div>
      </div>
      <div id="order-pickup-info" class="muted hidden" style="margin-bottom:12px;"></div>
  
      <button class="btn-primary-sm" id="submit-order-btn">Оформить заказ</button>
    `;
  
    document.getElementById("submit-order-btn").addEventListener("click", placeOrder);
    toggleCartDelivery();
  }
  
  function toggleCartDelivery() {
    const sel = document.getElementById("order-delivery-type");
    if (!sel) return;
    const isPickup = sel.value === "pickup";
    document.getElementById("order-addr-wrap").classList.toggle("hidden", isPickup);
    const info = document.getElementById("order-pickup-info");
    info.classList.toggle("hidden", !isPickup);
  
    if (isPickup) {
      const shops = [
        ...new Set(
          cart
            .map((item) => {
              const m = materials.find((x) => x.id === item.material_id);
              if (!m) return null;
              const seller = users.find((u) => u.username === m.admin_username);
              return `${m.admin_username}: ${seller && seller.address ? seller.address : "адрес магазина не указан"}`;
            })
            .filter(Boolean)
        )
      ];
      info.textContent = "Адрес магазина для самовывоза: " + (shops.join(" | ") || "не указан");
    }
  }
  
  function placeOrder() {
    const err = document.getElementById("cart-err");
    const ok = document.getElementById("cart-ok");
    err.textContent = "";
    ok.textContent = "";
  
    if (!currentUser || currentUser.role !== "buyer") {
      err.textContent = "Войдите в аккаунт покупателя, чтобы оформить заказ";
      return;
    }
  
    const delivery_type = document.getElementById("order-delivery-type").value;
    const delivery_address =
      delivery_type === "delivery" ? document.getElementById("order-delivery-addr").value.trim() : "";
  
    if (delivery_type === "delivery" && !delivery_address) {
      err.textContent = "Укажите адрес доставки на дом";
      return;
    }
  
    for (const item of cart) {
      const m = materials.find((x) => x.id === item.material_id);
      if (!m || m.stock < item.quantity) {
        err.textContent = `Недостаточно товара '${m ? m.name_ru : ""}' на складе`;
        return;
      }
    }
  
    for (const item of cart) {
      const m = materials.find((x) => x.id === item.material_id);
      const seller = users.find((u) => u.username === m.admin_username);
      const shopAddr = seller ? seller.address || "" : "";
      const pqty = Number(m.price_qty) || 1;
      const sum = Math.round((Number(m.price) / pqty) * Number(item.quantity));
  
      m.stock -= item.quantity;
      orders.push({
        id: nextId(orders),
        material_name: m.name_ru,
        quantity: item.quantity,
        total_price: sum,
        buyer_username: currentUser.username,
        admin_username: m.admin_username,
        delivery_type,
        delivery_address,
        shop_address: shopAddr,
        status: "В обработке"
      });
    }
  
    cart = [];
    persist();
    updateCartBadge();
    drawCatalog();
    ok.textContent = "Заказ успешно оформлен!";
  }
  
  // --- Синхронизация логина и обновление профиля ---
  function syncUsernameAcrossData(oldU, newU) {
    if (oldU === newU) return;
    materials.forEach((m) => {
      if (m.admin_username === oldU) m.admin_username = newU;
    });
    orders.forEach((o) => {
      if (o.admin_username === oldU) o.admin_username = newU;
      if (o.buyer_username === oldU) o.buyer_username = newU;
    });
  }
  
  function saveOwnProfile(includeAddress) {
    const err = document.getElementById("prof-err");
    const ok = document.getElementById("prof-ok");
    err.textContent = "";
    ok.textContent = "";
  
    const newUsername = document.getElementById("prof-user").value.trim();
    const newPassword = document.getElementById("prof-pass").value;
    const newAddress = includeAddress ? document.getElementById("prof-addr").value.trim() : currentUser.address;
  
    if (!newUsername || !newPassword) {
      err.textContent = "Логин и пароль не могут быть пустыми";
      return;
    }
    if (newUsername === "23") {
      err.textContent = "Этот логин зарезервирован системой";
      return;
    }
    if (users.some((u) => u.username === newUsername && u.id !== currentUser.id)) {
      err.textContent = "Пользователь с таким логином уже существует";
      return;
    }
  
    const oldU = currentUser.username;
    const u = users.find((x) => x.id === currentUser.id);
    if (u) {
      u.username = newUsername;
      u.password = newPassword;
      u.address = newAddress;
    }
  
    syncUsernameAcrossData(oldU, newUsername);
    currentUser.username = newUsername;
    currentUser.password = newPassword;
    currentUser.address = newAddress;
  
    persist();
    ok.textContent = "Профиль обновлён";
    renderHeaderAndSections();
  }
  
  // --- Кабинет покупателя ---
  function renderBuyerWorkspace(container) {
    container.innerHTML = `
      <div class="panel-card">
        <h2>Мой профиль (логин, пароль и адрес доставки)</h2>
        <div id="prof-err" class="err-text"></div>
        <div id="prof-ok" class="ok-text"></div>
        <div class="form-grid">
          <input type="text" id="prof-user" value="${esc(currentUser.username)}" placeholder="Логин" />
          <input type="text" id="prof-pass" value="${esc(currentUser.password || "")}" placeholder="Пароль" />
          <input type="text" id="prof-addr" value="${esc(currentUser.address || "")}" placeholder="Адрес доставки" />
        </div>
        <button class="btn-primary-sm" onclick="saveOwnProfile(true)">Сохранить</button>
      </div>
    `;
  }
  
  // --- Кабинет продавца ---
  function renderAdminWorkspace(container) {
    container.innerHTML = `
      <div class="panel-card">
        <h2>Профиль продавца (логин, пароль и адрес магазина)</h2>
        <div id="prof-err" class="err-text"></div>
        <div id="prof-ok" class="ok-text"></div>
        <div class="form-grid">
          <input type="text" id="prof-user" value="${esc(currentUser.username)}" placeholder="Логин" />
          <input type="text" id="prof-pass" value="${esc(currentUser.password || "")}" placeholder="Пароль" />
          <input type="text" id="prof-addr" value="${esc(currentUser.address || "")}" placeholder="Адрес магазина" />
        </div>
        <button class="btn-primary-sm" onclick="saveOwnProfile(true)">Сохранить профиль</button>
      </div>
  
      <div class="panel-card">
        <h2>Добавить товар</h2>
        <div id="mat-err" class="err-text"></div>
        <div class="form-grid">
          <input type="text" id="new-mat-name" placeholder="Название товара" />
          <select id="new-mat-cat">
            <option value="Кирпич и блоки">Кирпич и блоки</option>
            <option value="Цемент и сухие смеси">Цемент и сухие смеси</option>
            <option value="Пиломатериалы">Пиломатериалы</option>
            <option value="Краски и химия">Краски и химия</option>
            <option value="Инструменты">Инструменты</option>
          </select>
          <input type="text" id="new-mat-unit" placeholder="Ед. (шт, кг, мешок, м3)" />
        </div>
        <div class="form-grid">
          <input type="number" id="new-mat-price" placeholder="Цена (сум)" />
          <input type="number" min="1" id="new-mat-pqty" value="1" placeholder="Кол-во за эту цену" />
          <input type="number" min="0" id="new-mat-stock" placeholder="Остаток на складе" />
        </div>
        <div class="form-grid">
          <input type="text" id="new-mat-img" placeholder="URL фото или выберите файл" />
          <input type="file" accept="image/*" onchange="readPhotoFile(this, 'new-mat-img')" />
        </div>
        <button class="btn-primary-sm" onclick="addSellerMaterial()">Добавить товар</button>
      </div>
  
      <div class="panel-card">
        <h2>Мои товары (редактирование)</h2>
        <div id="mat-edit-ok" class="ok-text"></div>
        <div id="seller-materials-box"></div>
      </div>
  
      <div class="panel-card">
        <h2>Заказы покупателей (адреса доставки / самовывоз)</h2>
        <div id="seller-orders-box"></div>
      </div>
    `;
  
    drawSellerMaterials();
    drawSellerOrders();
  }
  
  function addSellerMaterial() {
    const err = document.getElementById("mat-err");
    err.textContent = "";
  
    const name_ru = document.getElementById("new-mat-name").value.trim();
    const category = document.getElementById("new-mat-cat").value;
    const unit = document.getElementById("new-mat-unit").value.trim() || "шт";
    const price = parseFloat(document.getElementById("new-mat-price").value);
    const price_qty = parseInt(document.getElementById("new-mat-pqty").value, 10) || 1;
    const stock = parseInt(document.getElementById("new-mat-stock").value, 10);
    const image_url = document.getElementById("new-mat-img").value.trim();
  
    if (!name_ru || Number.isNaN(price) || price <= 0 || price_qty <= 0 || Number.isNaN(stock) || stock < 0) {
      err.textContent = "Заполните название, цену, количество за цену и остаток";
      return;
    }
  
    materials.push({
      id: nextId(materials),
      category,
      name_ru,
      price,
      price_qty,
      stock,
      unit,
      image_url,
      admin_username: currentUser.username
    });
    persist();
    renderHeaderAndSections();
  }
  
  function drawSellerMaterials() {
    const box = document.getElementById("seller-materials-box");
    const mine = materials.filter((m) => m.admin_username === currentUser.username);
    if (!mine.length) {
      box.innerHTML = '<p class="muted">У вас пока нет добавленных товаров.</p>';
      return;
    }
  
    let html = `<table>
      <thead><tr><th>Фото</th><th>Название</th><th>Цена</th><th>За кол-во</th><th>Остаток</th><th>Фото URL</th><th></th></tr></thead>
      <tbody>`;
  
    mine.forEach((m) => {
      html += `
        <tr>
          <td>${m.image_url ? `<img src="${esc(m.image_url)}" class="thumb-mini" />` : "—"}</td>
          <td><input type="text" id="sm-name-${m.id}" value="${esc(m.name_ru)}" /></td>
          <td><input type="number" id="sm-price-${m.id}" value="${m.price}" style="width:95px;" /></td>
          <td><input type="number" min="1" id="sm-pqty-${m.id}" value="${m.price_qty || 1}" style="width:75px;" /></td>
          <td><input type="number" min="0" id="sm-stock-${m.id}" value="${m.stock}" style="width:85px;" /></td>
          <td><input type="text" id="sm-img-${m.id}" value="${esc(m.image_url || "")}" /></td>
          <td><button class="btn-primary-sm" onclick="saveSellerMaterial(${m.id})">Сохранить</button></td>
        </tr>
      `;
    });
  
    html += "</tbody></table>";
    box.innerHTML = html;
  }
  
  function saveSellerMaterial(id) {
    const m = materials.find((x) => x.id === id && x.admin_username === currentUser.username);
    if (!m) return;
  
    m.name_ru = document.getElementById(`sm-name-${id}`).value.trim() || m.name_ru;
    m.price = parseFloat(document.getElementById(`sm-price-${id}`).value) || m.price;
    m.price_qty = parseInt(document.getElementById(`sm-pqty-${id}`).value, 10) || 1;
    m.stock = Math.max(0, parseInt(document.getElementById(`sm-stock-${id}`).value, 10) || 0);
    m.image_url = document.getElementById(`sm-img-${id}`).value.trim();
  
    persist();
    const ok = document.getElementById("mat-edit-ok");
    if (ok) ok.textContent = "Товар сохранён";
    drawSellerMaterials();
  }
  
  function drawSellerOrders() {
    const box = document.getElementById("seller-orders-box");
    const list = orders.filter((o) => o.admin_username === currentUser.username);
    if (!list.length) {
      box.innerHTML = '<p class="muted">Заказов пока нет.</p>';
      return;
    }
  
    let html = `<table>
      <thead><tr><th>ID</th><th>Товар</th><th>Кол-во</th><th>Сумма</th><th>Покупатель</th><th>Доставка / Самовывоз</th><th>Статус</th></tr></thead>
      <tbody>`;
  
    list.forEach((o) => {
      const dest =
        o.delivery_type === "pickup"
          ? `Самовывоз (${o.shop_address || "адрес магазина не указан"})`
          : `Доставка: ${o.delivery_address || "не указан"}`;
  
      html += `
        <tr>
          <td>#${o.id}</td>
          <td>${esc(o.material_name)}</td>
          <td>${o.quantity}</td>
          <td>${formatSum(o.total_price)} сум</td>
          <td>${esc(o.buyer_username)}</td>
          <td>${esc(dest)}</td>
          <td>
            <select onchange="setOrderStatus(${o.id}, this.value)">
              <option value="В обработке" ${o.status === "В обработке" ? "selected" : ""}>В обработке</option>
              <option value="Подтвержден" ${o.status === "Подтвержден" ? "selected" : ""}>Подтвержден</option>
              <option value="Отменен" ${o.status === "Отменен" ? "selected" : ""}>Отменен</option>
            </select>
          </td>
        </tr>
      `;
    });
  
    html += "</tbody></table>";
    box.innerHTML = html;
  }
  
  function setOrderStatus(orderId, status) {
    const o = orders.find((x) => x.id === orderId);
    if (!o) return;
    o.status = status;
    persist();
    drawSellerOrders();
  }
  
  // --- Супер-админ ---
  function renderSuperAdminWorkspace(container) {
    container.innerHTML = `
      <div class="panel-card">
        <h2>Редактирование логинов и паролей пользователей</h2>
        <div id="sa-err" class="err-text"></div>
        <div id="sa-ok" class="ok-text"></div>
        <div id="sa-users-box"></div>
      </div>
    `;
    drawSuperAdminUsers();
  }
  
  function drawSuperAdminUsers() {
    const box = document.getElementById("sa-users-box");
    if (!users.length) {
      box.innerHTML = '<p class="muted">Пользователей пока нет.</p>';
      return;
    }
  
    let html = `<table>
      <thead><tr><th>ID</th><th>Роль</th><th>Имя / Магазин</th><th>Логин</th><th>Пароль</th><th></th></tr></thead>
      <tbody>`;
  
    users.forEach((u) => {
      html += `
        <tr>
          <td>#${u.id}</td>
          <td>${esc(u.role)}</td>
          <td>${esc(u.fullname)}</td>
          <td><input type="text" id="sau-${u.id}" value="${esc(u.username)}" /></td>
          <td><input type="text" id="sap-${u.id}" value="${esc(u.password)}" /></td>
          <td><button class="btn-primary-sm" onclick="saveSuperAdminUser(${u.id})">Сохранить</button></td>
        </tr>
      `;
    });
  
    html += "</tbody></table>";
    box.innerHTML = html;
  }
  
  function saveSuperAdminUser(userId) {
    const err = document.getElementById("sa-err");
    const ok = document.getElementById("sa-ok");
    err.textContent = "";
    ok.textContent = "";
  
    const newUsername = document.getElementById(`sau-${userId}`).value.trim();
    const newPassword = document.getElementById(`sap-${userId}`).value;
  
    if (!newUsername || !newPassword) {
      err.textContent = "Логин и пароль не могут быть пустыми";
      return;
    }
    if (newUsername === "23") {
      err.textContent = "Этот логин зарезервирован системой";
      return;
    }
    if (users.some((u) => u.username === newUsername && u.id !== userId)) {
      err.textContent = "Пользователь с таким логином уже существует";
      return;
    }
  
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const oldU = target.username;
    target.username = newUsername;
    target.password = newPassword;
    syncUsernameAcrossData(oldU, newUsername);
    persist();
    ok.textContent = `Пользователь #${userId} обновлён`;
    drawSuperAdminUsers();
  }
  
  // --- Инспектор БД ---
  function drawDbModal() {
    const body = document.getElementById("db-modal-body");
    function block(title, rows, cols) {
      if (!rows.length) return `<h3>${title}</h3><p class="muted" style="margin-bottom:12px;">Пусто</p>`;
      let h = `<h3>${title}</h3><table><thead><tr>`;
      cols.forEach((c) => (h += `<th>${esc(c)}</th>`));
      h += "</tr></thead><tbody>";
      rows.forEach((r) => {
        h += "<tr>";
        cols.forEach((c) => (h += `<td>${esc(r[c])}</td>`));
        h += "</tr>";
      });
      h += "</tbody></table><br/>";
      return h;
    }
  
    body.innerHTML =
      block("users", users, ["id", "username", "password", "role", "fullname", "phone", "address"]) +
      block("materials", materials, ["id", "category", "name_ru", "price", "price_qty", "stock", "unit", "admin_username"]) +
      block("orders", orders, ["id", "material_name", "quantity", "total_price", "buyer_username", "admin_username", "delivery_type", "delivery_address", "status"]);
  }
  
  renderHeaderAndSections();