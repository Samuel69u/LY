/* ===== Shop Auth + First-Purchase Discount (localStorage) ===== */
(function () {
  const USERS_KEY = "shop_users";
  const SESSION_KEY = "shop_session";
  const DISCOUNT_RATE = 0.15;

  // --- storage helpers ---
  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY)) || {}; }
    catch (_) { return {}; }
  }
  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
  function getSession() {
    return localStorage.getItem(SESSION_KEY) || null;
  }
  function setSession(email) {
    if (email) localStorage.setItem(SESSION_KEY, email);
    else localStorage.removeItem(SESSION_KEY);
  }
  function currentUser() {
    const email = getSession();
    if (!email) return null;
    const users = getUsers();
    return users[email] ? Object.assign({ email }, users[email]) : null;
  }

  // --- discount eligibility ---
  function isEligibleForDiscount() {
    const u = currentUser();
    return !!(u && !u.firstPurchaseUsed);
  }
  function applyDiscount(total) {
    if (!isEligibleForDiscount()) return { total, discount: 0, applied: false };
    const discount = +(total * DISCOUNT_RATE).toFixed(2);
    return { total: +(total - discount).toFixed(2), discount, applied: true };
  }
  function consumeDiscount() {
    const email = getSession();
    if (!email) return;
    const users = getUsers();
    if (users[email]) {
      users[email].firstPurchaseUsed = true;
      saveUsers(users);
    }
  }

  // --- auth actions ---
  function signup(name, email, password) {
    email = (email || "").trim().toLowerCase();
    if (!name || !email || !password) throw new Error("جميع الحقول مطلوبة");
    if (password.length < 6) throw new Error("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
    const users = getUsers();
    if (users[email]) throw new Error("هذا البريد مسجل مسبقاً");
    users[email] = {
      name,
      password, // NOTE: demo-only; do not store plaintext passwords in production
      firstPurchaseUsed: false,
      createdAt: new Date().toISOString()
    };
    saveUsers(users);
    setSession(email);
  }
  function login(email, password) {
    email = (email || "").trim().toLowerCase();
    const users = getUsers();
    if (!users[email] || users[email].password !== password) {
      throw new Error("بيانات الدخول غير صحيحة");
    }
    setSession(email);
  }
  function logout() { setSession(null); }

  // Recalculate any visible total so it matches current auth state.
  // Falls back to resetting the display if the user hasn't computed yet.
  function refreshTotal() {
    const td = document.getElementById("totalDisplay");
    if (!td) return;
    if (typeof window.calculateTotal === "function" && td.innerText && td.innerText.indexOf("—") === -1) {
      window.calculateTotal();
    } else if (typeof window.resetTotal === "function") {
      window.resetTotal();
    }
  }

  // --- UI ---
  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(k => {
      if (k === "class") e.className = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.startsWith("on") && typeof attrs[k] === "function") e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(c => e.appendChild(typeof c === "string" ? document.createTextNode(c) : c));
    return e;
  }

  function renderWidget() {
    const host = document.getElementById("authWidget");
    if (!host) return;
    host.innerHTML = "";
    const u = currentUser();
    if (u) {
      const badge = isEligibleForDiscount()
        ? el("span", { class: "auth-badge" }, ["خصم 15% متاح"])
        : null;
      const hello = el("span", { class: "auth-hello" }, ["مرحباً، " + u.name]);
      const out = el("button", { class: "auth-btn auth-btn-ghost", onclick: () => { logout(); renderWidget(); refreshTotal(); } }, ["خروج"]);
      if (badge) host.appendChild(badge);
      host.appendChild(hello);
      host.appendChild(out);
    } else {
      const loginBtn = el("button", { class: "auth-btn auth-btn-ghost", onclick: () => openModal("login") }, ["دخول"]);
      const signupBtn = el("button", { class: "auth-btn auth-btn-primary", onclick: () => openModal("signup") }, ["إنشاء حساب · خصم 15%"]);
      host.appendChild(loginBtn);
      host.appendChild(signupBtn);
    }
  }

  function openModal(mode) {
    closeModal();
    const overlay = el("div", { class: "auth-overlay", id: "authOverlay", onclick: (e) => { if (e.target.id === "authOverlay") closeModal(); } });
    const isSignup = mode === "signup";
    const title = isSignup ? "إنشاء حساب جديد" : "تسجيل الدخول";
    const promo = isSignup
      ? el("p", { class: "auth-promo" }, ["احصل على خصم 15% على أول طلب لك عند إنشاء حسابك!"])
      : null;

    const form = el("form", { class: "auth-form", onsubmit: (e) => {
      e.preventDefault();
      const data = new FormData(form);
      try {
        if (isSignup) {
          signup(data.get("name"), data.get("email"), data.get("password"));
        } else {
          login(data.get("email"), data.get("password"));
        }
        closeModal();
        renderWidget();
        refreshTotal();
      } catch (err) {
        const errBox = form.querySelector(".auth-err");
        errBox.textContent = err.message;
        errBox.style.display = "block";
      }
    }});

    if (isSignup) {
      form.appendChild(el("label", {}, ["الاسم"]));
      form.appendChild(el("input", { name: "name", type: "text", required: "required", placeholder: "اسمك الكامل" }));
    }
    form.appendChild(el("label", {}, ["البريد الإلكتروني"]));
    form.appendChild(el("input", { name: "email", type: "email", required: "required", placeholder: "you@example.com" }));
    form.appendChild(el("label", {}, ["كلمة المرور"]));
    form.appendChild(el("input", { name: "password", type: "password", required: "required", placeholder: "6 أحرف على الأقل" }));

    const errBox = el("div", { class: "auth-err" });
    errBox.style.display = "none";
    form.appendChild(errBox);

    const submit = el("button", { type: "submit", class: "auth-btn auth-btn-primary auth-btn-block" }, [isSignup ? "إنشاء الحساب" : "دخول"]);
    form.appendChild(submit);

    const switchTxt = isSignup
      ? el("p", { class: "auth-switch" }, ["لديك حساب؟ "])
      : el("p", { class: "auth-switch" }, ["ليس لديك حساب؟ "]);
    const switchLink = el("a", { href: "#", onclick: (e) => { e.preventDefault(); openModal(isSignup ? "login" : "signup"); } }, [isSignup ? "دخول" : "أنشئ حساب الآن"]);
    switchTxt.appendChild(switchLink);

    const modal = el("div", { class: "auth-modal" });
    const closeX = el("button", { class: "auth-close", type: "button", onclick: closeModal }, ["×"]);
    modal.appendChild(closeX);
    modal.appendChild(el("h3", { class: "auth-title" }, [title]));
    if (promo) modal.appendChild(promo);
    modal.appendChild(form);
    modal.appendChild(switchTxt);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
  }
  function closeModal() {
    const o = document.getElementById("authOverlay");
    if (o) o.remove();
  }

  // --- mount on DOM ready ---
  function mount() {
    // Inject widget container into header if not present
    const header = document.querySelector("header.nav");
    if (header && !document.getElementById("authWidget")) {
      const widget = document.createElement("div");
      widget.id = "authWidget";
      widget.className = "auth-widget";
      header.appendChild(widget);
    }
    renderWidget();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();

  // Expose helpers
  window.ShopAuth = {
    currentUser, isEligibleForDiscount, applyDiscount, consumeDiscount,
    DISCOUNT_RATE
  };
})();
