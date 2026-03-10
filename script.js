(function () {
    const OFFER_ID = "dunglda-sapo-test-2026";
    const AUTHORIZATION = "RBDZ42ZD4c77BBZo";
    const WEBHOOK_URL = "https://s2s.dev.masoffer.tech/v2/dunglda-sapo-test-2026/transactions";

    const COOKIE_NAME = "mo_traffic_id";
    const COOKIE_DAYS = 7;

    function getQueryParam(name) {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get(name);
    }

    function setCookie(name, value, days) {
      const d = new Date();
      d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
      document.cookie = `${name}=${value};expires=${d.toUTCString()};path=/`;
    }

    function getCookie(name) {
      const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
      if (match) return match[2];
    }

    function deleteCookie(name) {
      document.cookie = name + '=; Max-Age=0; path=/';
    }

    function saveTrafficId() {
      const trafficId = getQueryParam("traffic_id");
      const ref = getQueryParam("ref");
      const source = getQueryParam("utm_source");

      if (trafficId && (ref === "mo" || source === "masoffer")) {
        console.log("MasOffer traffic detected:", trafficId);
        setCookie(COOKIE_NAME, trafficId, COOKIE_DAYS);
      }
    }

    function isOrderSuccessPage() {
      return window.location.pathname.includes("/checkout/thankyou/");
    }

    async function sendTransaction(orderData) {
      const trafficId = getCookie(COOKIE_NAME);

      if (!trafficId) {
        console.log("No MasOffer traffic_id found");
        return;
      }

      const products = orderData.line_items.map(item => ({
        sku: item.sku,
        url: window.location.origin,
        price: item.price_final,
        name: item.product_name,
        category: "N/A",
        category_id: "N/A",
        status_code: 0,
        quantity: item.quantity
      }));

      const payload = {
        offer_id: OFFER_ID,
        signature: "RBDZ42ZD4c77BBZo",
        transaction_id: orderData.order_name,
        transaction_time: new Date(orderData.created_on).getTime(),
        traffic_id: trafficId,
        products: products
      };

      try {
        const res = await fetch(WEBHOOK_URL, {
          method: "POST",
          headers: {
            "Authorization": AUTHORIZATION,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          console.log("MasOffer conversion sent");
          deleteCookie(COOKIE_NAME);
        } else {
          console.error("MasOffer postback failed");
        }

      } catch (err) {
        console.error("MasOffer error:", err);
      }
    }

    function handleOrderSuccess() {
      if (!isOrderSuccessPage()) return;

      if (!window.Bizweb || !Bizweb.checkout) {
        console.log("Checkout data not found");
        return;
      }

      const order = Bizweb.checkout;
      sendTransaction(order);
    }

    saveTrafficId();
    handleOrderSuccess();

  })()
