/* ===== Checkout page: fills summary + Leaflet map + reverse geocoding ===== */
(function () {
  const q = new URLSearchParams(window.location.search);
  const productName = q.get("product") || "منتج";
  const qty = parseInt(q.get("qty"), 10) || 1;
  const unit = parseFloat(q.get("unit")) || 0;
  const total = parseFloat(q.get("total")) || unit * qty;
  const discount = parseFloat(q.get("discount")) || 0;
  const img = q.get("img") || "";

  // Fill summary
  document.getElementById("sumName").textContent = productName;
  document.getElementById("sumQty").textContent = "الكمية: " + qty;
  document.getElementById("sumUnit").textContent = "سعر القطعة: " + unit + " د.ل";
  document.getElementById("sumTotal").textContent = total + " د.ل";
  if (img) document.getElementById("sumImg").src = img;
  if (discount > 0) {
    document.getElementById("sumDiscount").style.display = "flex";
    document.getElementById("sumDiscountVal").textContent = "− " + discount + " د.ل";
  }

  // Init map — default center: Tripoli, Libya
  const DEFAULT = [32.8872, 13.1913];
  const map = L.map("map").setView(DEFAULT, 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap contributors"
  }).addTo(map);

  let marker = null;

  function setPin(lat, lng) {
    if (marker) {
      marker.setLatLng([lat, lng]);
    } else {
      marker = L.marker([lat, lng], { draggable: true }).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        writeCoords(p.lat, p.lng);
        reverseGeocode(p.lat, p.lng);
      });
    }
    writeCoords(lat, lng);
    reverseGeocode(lat, lng);
  }

  function writeCoords(lat, lng) {
    document.getElementById("lat").value = lat.toFixed(6);
    document.getElementById("lng").value = lng.toFixed(6);
  }

  async function reverseGeocode(lat, lng) {
    const box = document.getElementById("reverseAddr");
    box.value = "…جارٍ استخراج العنوان";
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`
      );
      const j = await r.json();
      box.value = j.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (_) {
      box.value = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  }

  // Click on map -> drop pin
  map.on("click", (e) => setPin(e.latlng.lat, e.latlng.lng));

  // Use current location
  document.getElementById("locateBtn").addEventListener("click", () => {
    const err = document.getElementById("mapErr");
    err.textContent = "";
    if (!navigator.geolocation) {
      err.textContent = "المتصفح لا يدعم تحديد الموقع.";
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        map.setView([latitude, longitude], 15);
        setPin(latitude, longitude);
      },
      (e2) => {
        err.textContent = "تعذّر الوصول إلى الموقع: " + e2.message;
      }
    );
  });

  document.getElementById("clearPin").addEventListener("click", () => {
    if (marker) {
      map.removeLayer(marker);
      marker = null;
    }
    document.getElementById("lat").value = "";
    document.getElementById("lng").value = "";
    document.getElementById("reverseAddr").value = "";
  });

  // Form submit
  window.submitOrder = function (e) {
    e.preventDefault();
    const err = document.getElementById("mapErr");
    err.textContent = "";
    const lat = document.getElementById("lat").value;
    const lng = document.getElementById("lng").value;
    if (!lat || !lng) {
      err.textContent = "الرجاء تحديد موقع التوصيل على الخريطة قبل التأكيد.";
      window.scrollTo({ top: document.getElementById("map").offsetTop - 60, behavior: "smooth" });
      return;
    }

    // Consume first-order discount if applicable
    if (window.ShopAuth && typeof window.ShopAuth.consumeDiscount === "function") {
      window.ShopAuth.consumeDiscount();
    }

    // Generate order ID + hide form + show success
    const orderId = "ORD-" + Date.now().toString().slice(-8);
    document.getElementById("orderId").textContent = orderId;
    document.getElementById("checkoutForm").style.display = "none";
    document.getElementById("successPanel").style.display = "block";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
})();
