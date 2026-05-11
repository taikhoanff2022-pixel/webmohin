const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const PRODUCTS = [
  {
    id: "goku-ssj",
    name: "Mô hình Goku Super Saiyan",
    price: 329000,
    rating: 4.9,
    inStock: true,
    img: "./goku-super-saiyan.jpg",
    fallbackImg: "https://images.unsplash.com/photo-1626111255200-7e5ae049631b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "kid-goku-pole",
    name: "Mô hình Kid Goku Gậy Như Ý",
    price: 229000,
    rating: 4.8,
    inStock: true,
    img: "./kid-goku-gay-nhu-y.png",
    fallbackImg: "https://images.unsplash.com/photo-1526401485004-2aa7b75d32d9?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "mini-goku-set",
    name: "Bộ sưu tập Mini Goku",
    price: 149000,
    rating: 4.7,
    inStock: false,
    img: "./bo-mini-goku.png",
    fallbackImg: "https://images.unsplash.com/photo-1612197527762-0f6b9a07f66f?auto=format&fit=crop&w=1200&q=80",
  },
];

const PAYMENT = {
  bankCode: "MB",
  bankName: "MB Bank",
  accountNumber: "0904956291",
  accountName: "LE VAN MANH",
};

const SHOP_NAME = "Mô hình in 3D — Mô Hình in 3D Cao Cấp";
const SELLER_EMAIL = "taikhoanff2022@gmail.com";

const STORAGE_KEY = "saiyan_figure_cart_v1";
const AUTH_USERS_KEY = "saiyan_figure_users_v1";
const AUTH_SESSION_KEY = "saiyan_figure_session_v1";

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Map();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Map();
    return new Map(
      parsed
        .filter((x) => x && typeof x.id === "string" && Number.isFinite(x.qty))
        .map((x) => [x.id, Math.max(0, Math.floor(x.qty))])
        .filter(([, qty]) => qty > 0),
    );
  } catch {
    return new Map();
  }
}

function saveCart(cart) {
  const payload = Array.from(cart.entries()).map(([id, qty]) => ({ id, qty }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function cartCount(cart) {
  let count = 0;
  for (const qty of cart.values()) count += qty;
  return count;
}

function cartTotal(cart) {
  let total = 0;
  for (const [id, qty] of cart.entries()) {
    const p = PRODUCTS.find((x) => x.id === id);
    if (p) total += p.price * qty;
  }
  return total;
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(AUTH_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (u) =>
          u &&
          typeof u.email === "string" &&
          typeof u.name === "string" &&
          typeof u.salt === "string" &&
          typeof u.hash === "string",
      )
      .map((u) => ({
        email: String(u.email).toLowerCase(),
        name: String(u.name),
        salt: String(u.salt),
        hash: String(u.hash),
        createdAt: typeof u.createdAt === "number" ? u.createdAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

function loadSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.email !== "string") return null;
    return { email: String(parsed.email).toLowerCase() };
  } catch {
    return null;
  }
}

function saveSession(email) {
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ email: String(email).toLowerCase() }));
}

function clearSession() {
  localStorage.removeItem(AUTH_SESSION_KEY);
}

function randomSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, salt) {
  return sha256Hex(`${salt}:${password}`);
}

async function registerUser({ name, email, password }) {
  const users = loadUsers();
  const key = String(email).trim().toLowerCase();
  if (users.some((u) => u.email === key)) {
    return { ok: false, reason: "EMAIL_TAKEN" };
  }
  const salt = randomSalt();
  const hash = await hashPassword(password, salt);
  const user = { email: key, name: String(name).trim(), salt, hash, createdAt: Date.now() };
  saveUsers([user, ...users]);
  saveSession(user.email);
  return { ok: true, user };
}

async function loginUser({ email, password }) {
  const users = loadUsers();
  const key = String(email).trim().toLowerCase();
  const user = users.find((u) => u.email === key);
  if (!user) return { ok: false };
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.hash) return { ok: false };
  saveSession(user.email);
  return { ok: true, user };
}

function ensureMobileMenu() {
  let el = $("#mobileMenu");
  if (el) return el;

  el = document.createElement("div");
  el.id = "mobileMenu";
  el.className = "mobile-menu";
  el.innerHTML = `
    <a href="#home">Trang chủ <i class="fa-solid fa-angle-right"></i></a>
    <a href="#figures">Mô hình <i class="fa-solid fa-angle-right"></i></a>
    <a href="#contact">Liên hệ <i class="fa-solid fa-angle-right"></i></a>
    <div class="mobile-menu__sep"></div>
    <button type="button" data-open-cart>Giỏ hàng <i class="fa-solid fa-bag-shopping"></i></button>
    <button type="button" data-login>Đăng nhập <i class="fa-solid fa-user"></i></button>
    <button type="button" data-register>Đăng ký <i class="fa-solid fa-user-plus"></i></button>
  `;
  document.body.appendChild(el);
  return el;
}

function scrollToHash(hash) {
  const id = hash?.replace("#", "");
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  const nav = $(".nav");
  const navH = nav ? nav.getBoundingClientRect().height : 0;
  const top = window.scrollY + target.getBoundingClientRect().top - navH - 14;
  window.scrollTo({ top, behavior: "smooth" });
}

function createStars(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.45;
  const stars = [];
  for (let i = 0; i < 5; i += 1) {
    if (i < full) stars.push(`<i class="fa-solid fa-star"></i>`);
    else if (i === full && half) stars.push(`<i class="fa-solid fa-star-half-stroke"></i>`);
    else stars.push(`<i class="fa-regular fa-star"></i>`);
  }
  return stars.join("");
}

const catalogState = {
  view: "grid",
  stock: "all",
  sort: "default",
  perPage: 3,
};

function applyCatalogView() {
  const grid = $("#productGrid");
  if (!grid) return;
  grid.classList.toggle("is-list", catalogState.view === "list");
  $$("[data-view]").forEach((btn) => {
    const v = btn.getAttribute("data-view");
    btn.classList.toggle("is-active", v === catalogState.view);
  });
}

function applyCatalog() {
  let items = [...PRODUCTS];

  if (catalogState.stock === "in") items = items.filter((p) => p.inStock);

  if (catalogState.sort === "price_asc") items.sort((a, b) => a.price - b.price);
  if (catalogState.sort === "price_desc") items.sort((a, b) => b.price - a.price);
  if (catalogState.sort === "rating_desc") items.sort((a, b) => b.rating - a.rating);

  const total = items.length;
  const countEl = $("[data-catalog-count]");
  if (countEl) countEl.textContent = String(total);

  const per = Number(catalogState.perPage);
  if (Number.isFinite(per) && per > 0) items = items.slice(0, per);

  renderProducts(items);
  applyCatalogView();
  setupReveal();
}

function renderProducts(list) {
  const grid = $("#productGrid");
  if (!grid) return;

  grid.innerHTML = list.map(
    (p) => `
      <article class="card product" data-reveal>
        <div class="product__media">
          <button class="product__mediaBtn" type="button" data-view-image="${p.id}" aria-label="Xem ảnh ${p.name}">
            <img class="product__img" src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${p.fallbackImg}'" />
          </button>
        </div>
        <div class="product__body">
          <h3 class="product__name">${p.name}</h3>
          <div class="product__meta">
            <div class="price">${currency.format(p.price)}</div>
            <div class="rating" aria-label="Đánh giá ${p.rating} trên 5">
              <span class="rating__stars">${createStars(p.rating)}</span>
              <span>${p.rating.toFixed(1)}</span>
            </div>
          </div>
          <div class="product__actions">
            <button class="btn btn--primary btn--mini" type="button" data-add-to-cart="${p.id}">
              Thêm vào giỏ
              <i class="fa-solid fa-plus"></i>
            </button>
            <button class="btn btn--outline btn--mini" type="button" data-buy-now="${p.id}">
              Mua ngay
              <i class="fa-solid fa-bolt"></i>
            </button>
          </div>
        </div>
      </article>
    `,
  ).join("");
}

function setCartOpen(open) {
  const cartEl = $("#cart");
  if (!cartEl) return;
  cartEl.classList.toggle("is-open", open);
  cartEl.setAttribute("aria-hidden", open ? "false" : "true");
  syncBodyLock();
}

function setAuthOpen(open) {
  const authEl = $("#auth");
  if (!authEl) return;
  authEl.classList.toggle("is-open", open);
  authEl.setAttribute("aria-hidden", open ? "false" : "true");
  syncBodyLock();
}

function setLightboxOpen(open) {
  const el = $("#lightbox");
  if (!el) return;
  el.classList.toggle("is-open", open);
  el.setAttribute("aria-hidden", open ? "false" : "true");
  syncBodyLock();
}

function setPaymentOpen(open) {
  const el = $("#payment");
  if (!el) return;
  el.classList.toggle("is-open", open);
  el.setAttribute("aria-hidden", open ? "false" : "true");
  syncBodyLock();
}

function syncBodyLock() {
  const locked = ["#cart", "#auth", "#lightbox", "#payment"].some((sel) => {
    const el = $(sel);
    return el?.classList.contains("is-open");
  });
  document.body.style.overflow = locked ? "hidden" : "";
}

function getCartItems(cart) {
  return Array.from(cart.entries())
    .map(([id, qty]) => {
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) return null;
      return { p, qty };
    })
    .filter(Boolean);
}

function calcCartTotal(cart) {
  let total = 0;
  for (const [id, qty] of cart.entries()) {
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p) continue;
    total += p.price * qty;
  }
  return total;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function createOrderCode() {
  const d = new Date();
  const y = String(d.getFullYear()).slice(-2);
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SF-${y}${m}${day}-${rnd}`;
}

function buildTransferNote(items) {
  const names = items.map((x) => x.p.name).filter(Boolean);
  if (names.length === 0) return "THANH TOAN";
  if (names.length === 1) return names[0];
  return `${names[0]} +${names.length - 1}`;
}

function orderItemsText(items) {
  return items
    .map(({ p, qty }) => `${p.name} × ${qty} = ${currency.format(p.price * qty)}`)
    .join("\n");
}

function ensureOrderIframe() {
  let f = document.querySelector('iframe[name="order_iframe"]');
  if (f instanceof HTMLIFrameElement) return f;
  f = document.createElement("iframe");
  f.name = "order_iframe";
  f.title = "Đơn hàng";
  f.style.display = "none";
  document.body.appendChild(f);
  return f;
}

function sendOrderToSeller(payload) {
  if (location.protocol === "file:") {
    toast({
      title: "Chưa gửi được cho shop",
      text: "Website đang mở dạng file (offline). Hãy mở bằng web server/hosting để gửi đơn tự động.",
      icon: "fa-triangle-exclamation",
    });
    return false;
  }

  ensureOrderIframe();
  const form = document.createElement("form");
  form.action = `https://formsubmit.co/${encodeURIComponent(SELLER_EMAIL)}`;
  form.method = "POST";
  form.target = "order_iframe";
  form.style.display = "none";

  const add = (name, value) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = String(value ?? "");
    form.appendChild(input);
  };

  add("_subject", `${SHOP_NAME} • Đơn hàng mới • ${payload.method === "cash" ? "COD" : "Chuyển khoản"}`);
  add("_captcha", "false");
  add("_template", "table");
  add("_url", location.href);
  if (payload.customerEmail) add("_replyto", payload.customerEmail);

  add("Phương thức", payload.method === "cash" ? "Tiền mặt (COD)" : "Chuyển khoản (QR)");
  add("Khách hàng", payload.customerName);
  add("Email", payload.customerEmail);
  add("Số điện thoại", payload.customerPhone);
  add("Địa chỉ", payload.customerAddress);
  add("Nội dung chuyển khoản", payload.transferNote);
  add("Tổng tiền", currency.format(payload.total));
  add("Sản phẩm", payload.itemsText);
  add("Ghi chú", payload.customerNote);
  add("Thời gian", new Date().toLocaleString("vi-VN"));

  document.body.appendChild(form);
  form.submit();
  window.setTimeout(() => form.remove(), 400);
  return true;
}

function setPaymentMethod(method) {
  const payEl = $("#payment");
  if (!payEl) return;
  payEl.dataset.method = method;

  const methodBtns = $$("[data-pay-method]");
  methodBtns.forEach((b) => {
    const m = b.getAttribute("data-pay-method");
    const isActive = m === method;
    b.classList.toggle("is-active", isActive);
    b.setAttribute("aria-selected", isActive ? "true" : "false");
  });

  $("#paymentTransferBox")?.classList.toggle("is-hidden", method !== "transfer");
  $("#paymentCashBox")?.classList.toggle("is-hidden", method !== "cash");
  $("#paymentTransferInfo")?.classList.toggle("is-hidden", method !== "transfer");
  $("#paymentCashInfo")?.classList.toggle("is-hidden", method !== "cash");

  const titleEl = $("#paymentInfoTitle");
  if (titleEl) titleEl.textContent = method === "cash" ? "Thanh toán tiền mặt (COD)" : "Thông tin chuyển khoản";

  const fineEl = $("#paymentFineprint");
  if (fineEl) {
    fineEl.textContent =
      method === "cash"
        ? "Thanh toán khi nhận hàng. Shop sẽ gọi xác nhận trước khi giao."
        : "Sau khi chuyển khoản, vui lòng liên hệ để xác nhận đơn.";
  }

  const paidBtn = document.querySelector("[data-paid]");
  if (paidBtn) paidBtn.classList.toggle("is-hidden", method !== "transfer");
  const codBtn = document.querySelector("[data-cod-place]");
  if (codBtn) codBtn.classList.toggle("is-hidden", method !== "cash");
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "true");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function openPayment(cart) {
  const items = getCartItems(cart);
  if (items.length === 0) {
    toast({ title: "Giỏ hàng trống", text: "Thêm sản phẩm trước khi thanh toán.", icon: "fa-star" });
    return;
  }
  const out = items.find((x) => !x.p.inStock);
  if (out) {
    toast({ title: "Có sản phẩm hết hàng", text: "Vui lòng xóa sản phẩm hết hàng trước khi thanh toán.", icon: "fa-circle-xmark" });
    return;
  }

  const total = calcCartTotal(cart);
  const note = buildTransferNote(items);

  const bankEl = $("#payBank");
  const accEl = $("#payAcc");
  const nameEl = $("#payName");
  const amountEl = $("#payAmount");
  const noteEl = $("#payNote");
  const totalEl = $("#paymentTotal");
  const itemsEl = $("#paymentItems");

  if (bankEl) bankEl.textContent = PAYMENT.bankName;
  if (accEl) accEl.textContent = PAYMENT.accountNumber;
  if (nameEl) nameEl.textContent = PAYMENT.accountName;
  if (amountEl) amountEl.textContent = currency.format(total);
  if (noteEl) noteEl.textContent = note;
  if (totalEl) totalEl.textContent = currency.format(total);

  if (itemsEl) {
    itemsEl.innerHTML = items
      .map(
        ({ p, qty }) => `
        <div class="pay-item">
          <img class="pay-item__img" src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${p.fallbackImg}'" />
          <div>
            <div class="pay-item__name">${p.name}</div>
            <div class="pay-item__meta">${qty} × ${currency.format(p.price)}</div>
          </div>
          <div class="pay-item__meta">${currency.format(p.price * qty)}</div>
        </div>
      `,
      )
      .join("");
  }

  const qrImg = $("#paymentQrImg");
  if (qrImg instanceof HTMLImageElement) {
    const addInfo = encodeURIComponent(note);
    const accName = encodeURIComponent(PAYMENT.accountName);
    const url = `https://img.vietqr.io/image/${encodeURIComponent(PAYMENT.bankCode)}-${encodeURIComponent(PAYMENT.accountNumber)}-compact2.png?amount=${encodeURIComponent(String(total))}&addInfo=${addInfo}&accountName=${accName}`;
    qrImg.onerror = () => {
      qrImg.onerror = null;
      qrImg.removeAttribute("src");
    };
    qrImg.src = url;
  }

  const payEl = $("#payment");
  if (payEl) payEl.dataset.note = note;
  setPaymentMethod("transfer");
  setPaymentOpen(true);
}

function setAuthError(key, message) {
  const el = document.querySelector(`[data-auth-error-for="${CSS.escape(key)}"]`);
  if (el) el.textContent = message || "";
}

function clearAuthErrors() {
  $$("[data-auth-error-for]").forEach((el) => {
    el.textContent = "";
  });
}

function setAuthTab(tab) {
  const tabs = $$("[data-auth-tab]");
  const loginForm = $("#loginForm");
  const registerForm = $("#registerForm");
  if (!loginForm || !registerForm) return;

  tabs.forEach((t) => {
    const isActive = t.getAttribute("data-auth-tab") === tab;
    t.classList.toggle("is-active", isActive);
    t.setAttribute("aria-selected", isActive ? "true" : "false");
  });

  clearAuthErrors();
  loginForm.classList.toggle("is-hidden", tab !== "login");
  registerForm.classList.toggle("is-hidden", tab !== "register");
}

function getCurrentUser() {
  const session = loadSession();
  if (!session) return null;
  const users = loadUsers();
  return users.find((u) => u.email === session.email) ?? null;
}

function updateAuthButtons(user) {
  const buttons = $$("[data-login]");
  buttons.forEach((btn) => {
    const isNavBtn = btn.classList.contains("btn");
    if (user) {
      btn.textContent = "Đăng xuất";
      if (isNavBtn) btn.classList.add("is-logged");
    } else {
      btn.textContent = "Đăng nhập";
      if (isNavBtn) btn.classList.remove("is-logged");
    }
  });

  const registerButtons = $$("[data-register]");
  registerButtons.forEach((btn) => {
    btn.hidden = Boolean(user);
  });
}

function toast({ title, text, icon = "fa-star", tone = "accent" }) {
  const root = $("#toast");
  if (!root) return;

  const item = document.createElement("div");
  item.className = "toast__item";
  item.innerHTML = `
    <div class="toast__icon" data-tone="${tone}"><i class="fa-solid ${icon}"></i></div>
    <div>
      <div class="toast__title">${title}</div>
      <div class="toast__text">${text}</div>
    </div>
    <button class="toast__close" type="button" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
  `;
  root.prepend(item);
  requestAnimationFrame(() => item.classList.add("is-show"));

  const close = () => {
    item.classList.remove("is-show");
    window.setTimeout(() => item.remove(), 240);
  };
  $(".toast__close", item)?.addEventListener("click", close);
  window.setTimeout(close, 2600);
}

function updateCartUI(cart) {
  const countEl = $("[data-cart-count]");
  if (countEl) countEl.textContent = String(cartCount(cart));

  const emptyEl = $("#cartEmpty");
  const itemsEl = $("#cartItems");
  const totalEl = $("#cartTotal");
  if (!itemsEl || !emptyEl || !totalEl) return;

  const hasItems = cart.size > 0;
  emptyEl.style.display = hasItems ? "none" : "block";
  itemsEl.style.display = hasItems ? "flex" : "none";
  totalEl.textContent = currency.format(cartTotal(cart));

  if (!hasItems) {
    itemsEl.innerHTML = "";
    return;
  }

  itemsEl.innerHTML = Array.from(cart.entries())
    .map(([id, qty]) => {
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) return "";
      return `
        <div class="cart-item" data-cart-item="${id}">
          <img class="cart-item__img" src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${p.fallbackImg}'" />
          <div>
            <div class="cart-item__name">${p.name}</div>
            <div class="cart-item__price">${currency.format(p.price)}</div>
            <div class="qty" aria-label="Số lượng">
              <button class="qty__btn" type="button" data-qty-dec="${id}" aria-label="Giảm"><i class="fa-solid fa-minus"></i></button>
              <div class="qty__val" data-qty-val="${id}">${qty}</div>
              <button class="qty__btn" type="button" data-qty-inc="${id}" aria-label="Tăng"><i class="fa-solid fa-plus"></i></button>
            </div>
          </div>
          <button class="cart-item__remove" type="button" data-remove="${id}" aria-label="Xóa">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      `;
    })
    .join("");
}

function addToCart(cart, id, qty = 1) {
  const next = new Map(cart);
  const current = next.get(id) ?? 0;
  next.set(id, Math.max(0, current + qty));
  if ((next.get(id) ?? 0) <= 0) next.delete(id);
  saveCart(next);
  return next;
}

function setQty(cart, id, qty) {
  const next = new Map(cart);
  const q = Math.max(0, Math.floor(qty));
  if (q <= 0) next.delete(id);
  else next.set(id, q);
  saveCart(next);
  return next;
}

function setupReveal() {
  const els = $$("[data-reveal]");
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      }
    },
    { threshold: 0.12 },
  );
  els.forEach((el) => io.observe(el));
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());
}

function setFieldError(name, message) {
  const el = document.querySelector(`[data-error-for="${CSS.escape(name)}"]`);
  if (el) el.textContent = message || "";
}

function validateContactForm(form) {
  const fullName = form.fullName?.value?.trim() ?? "";
  const email = form.email?.value?.trim() ?? "";
  const message = form.message?.value?.trim() ?? "";

  const errors = {};
  if (fullName.length < 2) errors.fullName = "Vui lòng nhập họ tên (tối thiểu 2 ký tự).";
  if (!validateEmail(email)) errors.email = "Email chưa hợp lệ.";
  if (message.length < 10) errors.message = "Tin nhắn quá ngắn (tối thiểu 10 ký tự).";
  if (message.length > 900) errors.message = "Tin nhắn quá dài (tối đa 900 ký tự).";

  setFieldError("fullName", errors.fullName);
  setFieldError("email", errors.email);
  setFieldError("message", errors.message);

  return { ok: Object.keys(errors).length === 0, values: { fullName, email, message } };
}

function main() {
  applyCatalog();

  $("#year").textContent = String(new Date().getFullYear());

  let cart = loadCart();
  updateCartUI(cart);

  $("[data-filter-stock]")?.addEventListener("change", (e) => {
    const t = e.currentTarget;
    if (!(t instanceof HTMLSelectElement)) return;
    catalogState.stock = t.value;
    applyCatalog();
  });

  $("[data-sort]")?.addEventListener("change", (e) => {
    const t = e.currentTarget;
    if (!(t instanceof HTMLSelectElement)) return;
    catalogState.sort = t.value;
    applyCatalog();
  });

  $("[data-per-page]")?.addEventListener("change", (e) => {
    const t = e.currentTarget;
    if (!(t instanceof HTMLSelectElement)) return;
    catalogState.perPage = Number(t.value) || 3;
    applyCatalog();
  });

  $$("[data-view]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const v = btn.getAttribute("data-view");
      if (v !== "grid" && v !== "list") return;
      catalogState.view = v;
      applyCatalogView();
    }),
  );

  const mobileMenu = ensureMobileMenu();

  const burger = $("[data-burger]");
  const toggleMobileMenu = (open) => {
    const isOpen = open ?? !mobileMenu.classList.contains("is-open");
    mobileMenu.classList.toggle("is-open", isOpen);
    burger?.setAttribute("aria-expanded", isOpen ? "true" : "false");
  };

  burger?.addEventListener("click", () => toggleMobileMenu());
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest("[data-burger]")) return;
    if (t.closest("#mobileMenu")) return;
    toggleMobileMenu(false);
  });

  const handleNavClick = (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute("href");
    if (!href || href === "#") return;
    e.preventDefault();
    toggleMobileMenu(false);
    scrollToHash(href);
  };

  document.addEventListener("click", handleNavClick);

  if (location.hash) {
    window.setTimeout(() => scrollToHash(location.hash), 50);
  }

  const openCartButtons = $$("[data-open-cart]");
  const closeCartButtons = $$("[data-close-cart]");

  openCartButtons.forEach((b) =>
    b.addEventListener("click", () => {
      setCartOpen(true);
      toggleMobileMenu(false);
    }),
  );
  closeCartButtons.forEach((b) => b.addEventListener("click", () => setCartOpen(false)));

  const authCloseButtons = $$("[data-close-auth]");
  authCloseButtons.forEach((b) =>
    b.addEventListener("click", () => {
      setAuthOpen(false);
    }),
  );

  const lightboxCloseButtons = $$("[data-close-lightbox]");
  lightboxCloseButtons.forEach((b) => b.addEventListener("click", () => setLightboxOpen(false)));

  const paymentCloseButtons = $$("[data-close-payment]");
  paymentCloseButtons.forEach((b) => b.addEventListener("click", () => setPaymentOpen(false)));

  const authTabs = $$("[data-auth-tab]");
  authTabs.forEach((b) =>
    b.addEventListener("click", () => {
      const tab = b.getAttribute("data-auth-tab");
      if (tab) setAuthTab(tab);
    }),
  );

  let currentUser = getCurrentUser();
  updateAuthButtons(currentUser);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setCartOpen(false);
      setAuthOpen(false);
      setLightboxOpen(false);
      setPaymentOpen(false);
      toggleMobileMenu(false);
    }
  });

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;

    const methodBtn = t.closest("[data-pay-method]");
    if (methodBtn) {
      const method = methodBtn.getAttribute("data-pay-method");
      if (method === "transfer" || method === "cash") setPaymentMethod(method);
      return;
    }

    const viewImageBtn = t.closest("[data-view-image]");
    if (viewImageBtn) {
      const id = viewImageBtn.getAttribute("data-view-image");
      if (!id) return;
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) return;
      const imgEl = $("#lightboxImg");
      const titleEl = $("#lightboxTitle");
      if (titleEl) titleEl.textContent = p.name;
      if (imgEl instanceof HTMLImageElement) {
        imgEl.alt = p.name;
        imgEl.onerror = () => {
          imgEl.onerror = null;
          imgEl.src = p.fallbackImg;
        };
        imgEl.src = p.img;
      }
      setLightboxOpen(true);
      toggleMobileMenu(false);
      return;
    }

    const addBtn = t.closest("[data-add-to-cart]");
    if (addBtn) {
      const id = addBtn.getAttribute("data-add-to-cart");
      if (!id) return;
      cart = addToCart(cart, id, 1);
      updateCartUI(cart);
      const p = PRODUCTS.find((x) => x.id === id);
      toast({
        title: "Đã thêm vào giỏ",
        text: p ? p.name : "Sản phẩm đã được thêm vào giỏ.",
        icon: "fa-bag-shopping",
      });
      return;
    }

    const buyNowBtn = t.closest("[data-buy-now]");
    if (buyNowBtn) {
      const id = buyNowBtn.getAttribute("data-buy-now");
      if (!id) return;
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p?.inStock) {
        toast({ title: "Hết hàng", text: "Sản phẩm này hiện đang hết hàng.", icon: "fa-circle-xmark" });
        return;
      }
      cart = addToCart(cart, id, 1);
      updateCartUI(cart);
      setCartOpen(true);
      toggleMobileMenu(false);
      toast({
        title: "Mua ngay",
        text: p ? `Đã thêm ${p.name} vào giỏ hàng.` : "Đã thêm sản phẩm vào giỏ hàng.",
        icon: "fa-bolt",
      });
      return;
    }

    const inc = t.closest("[data-qty-inc]");
    if (inc) {
      const id = inc.getAttribute("data-qty-inc");
      const current = cart.get(id) ?? 0;
      cart = setQty(cart, id, current + 1);
      updateCartUI(cart);
      return;
    }

    const dec = t.closest("[data-qty-dec]");
    if (dec) {
      const id = dec.getAttribute("data-qty-dec");
      const current = cart.get(id) ?? 0;
      cart = setQty(cart, id, current - 1);
      updateCartUI(cart);
      return;
    }

    const rm = t.closest("[data-remove]");
    if (rm) {
      const id = rm.getAttribute("data-remove");
      cart = setQty(cart, id, 0);
      updateCartUI(cart);
      toast({ title: "Đã xóa", text: "Đã xóa khỏi giỏ hàng.", icon: "fa-trash" });
      return;
    }

    const copyBtn = t.closest("[data-copy]");
    if (copyBtn) {
      const kind = copyBtn.getAttribute("data-copy");
      if (kind === "acc") {
        copyText(PAYMENT.accountNumber).then((ok) =>
          toast({ title: ok ? "Đã sao chép" : "Không sao chép được", text: ok ? "Đã sao chép số tài khoản." : "Trình duyệt không cho phép sao chép.", icon: ok ? "fa-copy" : "fa-triangle-exclamation" }),
        );
      }
      if (kind === "note") {
        const payEl = $("#payment");
        const note = payEl?.dataset?.note || "";
        copyText(note).then((ok) =>
          toast({ title: ok ? "Đã sao chép" : "Không sao chép được", text: ok ? "Đã sao chép nội dung chuyển khoản." : "Trình duyệt không cho phép sao chép.", icon: ok ? "fa-copy" : "fa-triangle-exclamation" }),
        );
      }
      return;
    }

    const paidBtn = t.closest("[data-paid]");
    if (paidBtn) {
      const items = getCartItems(cart);
      const total = calcCartTotal(cart);
      const transferNote = buildTransferNote(items);
      const payload = {
        method: "transfer",
        customerName: currentUser?.fullName || "",
        customerEmail: currentUser?.email || "",
        customerPhone: "",
        customerAddress: "",
        customerNote: "",
        transferNote,
        total,
        itemsText: orderItemsText(items),
      };
      const ok = sendOrderToSeller(payload);
      setPaymentOpen(false);
      cart = new Map();
      saveCart(cart);
      updateCartUI(cart);
      toast({
        title: "Đã ghi nhận",
        text: ok ? "Shop đã nhận thông tin đơn hàng. Vui lòng chuyển khoản theo QR." : "Vui lòng mở website qua web server để shop nhận đơn tự động.",
        icon: ok ? "fa-circle-check" : "fa-triangle-exclamation",
      });
      return;
    }

    const codBtn = t.closest("[data-cod-place]");
    if (codBtn) {
      const fullName = (document.getElementById("codFullName")?.value ?? "").trim();
      const phone = (document.getElementById("codPhone")?.value ?? "").trim();
      const address = (document.getElementById("codAddress")?.value ?? "").trim();
      const note = (document.getElementById("codNote")?.value ?? "").trim();

      if (!fullName) {
        toast({ title: "Thiếu thông tin", text: "Vui lòng nhập họ và tên.", icon: "fa-triangle-exclamation" });
        document.getElementById("codFullName")?.focus?.();
        return;
      }
      if (!phone || phone.replace(/\D/g, "").length < 9) {
        toast({ title: "Thiếu thông tin", text: "Vui lòng nhập số điện thoại hợp lệ.", icon: "fa-triangle-exclamation" });
        document.getElementById("codPhone")?.focus?.();
        return;
      }
      if (!address) {
        toast({ title: "Thiếu thông tin", text: "Vui lòng nhập địa chỉ nhận hàng.", icon: "fa-triangle-exclamation" });
        document.getElementById("codAddress")?.focus?.();
        return;
      }

      const items = getCartItems(cart);
      const total = calcCartTotal(cart);
      const transferNote = buildTransferNote(items);
      const payload = {
        method: "cash",
        customerName: fullName,
        customerEmail: currentUser?.email || "",
        customerPhone: phone,
        customerAddress: address,
        customerNote: note,
        transferNote,
        total,
        itemsText: orderItemsText(items),
      };
      const ok = sendOrderToSeller(payload);
      setPaymentOpen(false);
      cart = new Map();
      saveCart(cart);
      updateCartUI(cart);
      toast({
        title: "Đặt COD thành công",
        text: ok ? `Cảm ơn ${fullName}! Shop sẽ liên hệ số ${phone} để xác nhận đơn.` : "Vui lòng mở website qua web server để shop nhận đơn tự động.",
        icon: "fa-truck-fast",
      });
      return;
    }
  });

  $("#checkoutBtn")?.addEventListener("click", () => {
    if (cart.size === 0) {
      toast({ title: "Giỏ hàng trống", text: "Thêm sản phẩm trước khi thanh toán.", icon: "fa-star" });
      return;
    }
    if (!currentUser) {
      setCartOpen(false);
      setAuthTab("login");
      setAuthOpen(true);
      toggleMobileMenu(false);
      toast({ title: "Cần đăng nhập", text: "Vui lòng đăng nhập để tiếp tục thanh toán.", icon: "fa-user" });
      return;
    }
    setCartOpen(false);
    openPayment(cart);
  });

  $("#contactForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    const res = validateContactForm(form);
    if (!res.ok) {
      toast({ title: "Thiếu thông tin", text: "Vui lòng kiểm tra lại biểu mẫu.", icon: "fa-triangle-exclamation" });
      return;
    }

    const urlField = $("#contactUrl");
    if (urlField instanceof HTMLInputElement) urlField.value = location.href;

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn instanceof HTMLButtonElement) {
      submitBtn.disabled = true;
      submitBtn.dataset.prevText = submitBtn.textContent ?? "";
      submitBtn.textContent = "Đang gửi...";
    }

    if (location.protocol === "file:") {
      const to = "taikhoanff2022@gmail.com";
      const subject = `Liên hệ từ website ${SHOP_NAME}`;
      const body = [
        `Họ tên: ${res.values.fullName}`,
        `Email: ${res.values.email}`,
        "",
        "Nội dung:",
        res.values.message,
      ].join("\n");
      const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailto;
      toast({
        title: "Mở ứng dụng email",
        text: "Bạn đang mở website dạng file (offline), trình duyệt sẽ gửi bằng email. Nếu muốn gửi tự động, hãy mở bằng web server.",
        icon: "fa-envelope",
      });
    } else {
      form.submit();
      toast({
        title: "Đã gửi",
        text: `Cảm ơn ${res.values.fullName}! Tin nhắn đã được gửi.`,
        icon: "fa-paper-plane",
      });
    }

    form.reset();
    setFieldError("fullName", "");
    setFieldError("email", "");
    setFieldError("message", "");
    window.setTimeout(() => {
      if (submitBtn instanceof HTMLButtonElement) {
        submitBtn.disabled = false;
        const prev = submitBtn.dataset.prevText ?? "";
        submitBtn.textContent = prev || "Gửi tin nhắn";
        delete submitBtn.dataset.prevText;
      }
    }, 900);
  });

  $("#newsletterForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    const email = form.newsEmail?.value?.trim() ?? "";
    if (!validateEmail(email)) {
      toast({ title: "Email chưa hợp lệ", text: "Vui lòng nhập đúng email để đăng ký.", icon: "fa-envelope" });
      return;
    }
    form.reset();
    toast({ title: "Đã đăng ký", text: "Đăng ký nhận tin thành công.", icon: "fa-check" });
  });

  $$("[data-login]").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (currentUser) {
        clearSession();
        currentUser = null;
        updateAuthButtons(currentUser);
        toast({ title: "Đã đăng xuất", text: "Hẹn gặp lại bạn!", icon: "fa-right-from-bracket" });
        return;
      }
      setCartOpen(false);
      setAuthTab("login");
      setAuthOpen(true);
      toggleMobileMenu(false);
      $("#loginForm input[name='email']")?.focus();
    }),
  );

  $$("[data-register]").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (currentUser) return;
      setCartOpen(false);
      setAuthTab("register");
      setAuthOpen(true);
      toggleMobileMenu(false);
      $("#registerForm input[name='fullName']")?.focus();
    }),
  );

  $("#loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    clearAuthErrors();

    const email = form.email?.value?.trim() ?? "";
    const password = form.password?.value ?? "";

    let ok = true;
    if (!validateEmail(email)) {
      ok = false;
      setAuthError("loginEmail", "Email chưa hợp lệ.");
    }
    if (String(password).length < 1) {
      ok = false;
      setAuthError("loginPassword", "Vui lòng nhập mật khẩu.");
    }
    if (!ok) return;

    const res = await loginUser({ email, password });
    if (!res.ok) {
      setAuthError("loginPassword", "Email hoặc mật khẩu không đúng.");
      toast({ title: "Đăng nhập thất bại", text: "Vui lòng kiểm tra lại thông tin.", icon: "fa-triangle-exclamation" });
      return;
    }

    currentUser = res.user;
    updateAuthButtons(currentUser);
    setAuthOpen(false);
    form.reset();
    toast({ title: "Xin chào", text: `Chào mừng ${currentUser.name}!`, icon: "fa-user" });
  });

  $("#registerForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    clearAuthErrors();

    const fullName = form.fullName?.value?.trim() ?? "";
    const email = form.email?.value?.trim() ?? "";
    const password = form.password?.value ?? "";
    const confirmPassword = form.confirmPassword?.value ?? "";

    let ok = true;
    if (fullName.length < 2) {
      ok = false;
      setAuthError("regName", "Vui lòng nhập họ tên (tối thiểu 2 ký tự).");
    }
    if (!validateEmail(email)) {
      ok = false;
      setAuthError("regEmail", "Email chưa hợp lệ.");
    }
    if (String(password).length < 6) {
      ok = false;
      setAuthError("regPassword", "Mật khẩu tối thiểu 6 ký tự.");
    }
    if (String(confirmPassword) !== String(password)) {
      ok = false;
      setAuthError("regConfirm", "Mật khẩu nhập lại không khớp.");
    }
    if (!ok) return;

    const res = await registerUser({ name: fullName, email, password });
    if (!res.ok) {
      if (res.reason === "EMAIL_TAKEN") setAuthError("regEmail", "Email đã tồn tại. Hãy đăng nhập.");
      toast({ title: "Đăng ký thất bại", text: "Vui lòng kiểm tra lại thông tin.", icon: "fa-triangle-exclamation" });
      return;
    }

    currentUser = res.user;
    updateAuthButtons(currentUser);
    setAuthOpen(false);
    form.reset();
    toast({ title: "Tạo tài khoản", text: `Tạo tài khoản thành công. Xin chào ${currentUser.name}!`, icon: "fa-user-plus" });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", main);
} else {
  main();
}
