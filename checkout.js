/* ===== Adds a "Complete Order" button to product pages ===== */
(function () {
  function init() {
    const buttons = document.querySelector(".buttons");
    if (!buttons || !document.getElementById("orderForm")) return;
    if (document.getElementById("goCheckoutBtn")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "goCheckoutBtn";
    btn.className = "btn btn-checkout";
    btn.textContent = "إتمام الطلب ← تحديد موقع التوصيل";
    btn.addEventListener("click", proceedToCheckout);
    buttons.appendChild(btn);
  }

  function proceedToCheckout() {
    const name = (document.querySelector(".details h1")?.textContent || "").trim();
    const priceEl = document.querySelector(".price");
    const unitPrice =
      parseFloat((priceEl?.textContent || "0").replace(/[^\d.]/g, "")) || 0;
    const qty = parseInt(document.getElementById("quantity")?.value, 10) || 1;
    const img = document.querySelector("figure img")?.getAttribute("src") || "";

    if (qty < 1) {
      alert("الكمية غير صحيحة");
      return;
    }

    let subtotal = unitPrice * qty;
    let discount = 0;
    if (window.ShopAuth && window.ShopAuth.isEligibleForDiscount()) {
      const d = window.ShopAuth.applyDiscount(subtotal);
      discount = d.discount;
      subtotal = d.total;
    }

    const params = new URLSearchParams({
      product: name,
      qty: String(qty),
      unit: String(unitPrice),
      total: String(subtotal),
      discount: String(discount),
      img: img
    });
    window.location.href = "checkout.html?" + params.toString();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
