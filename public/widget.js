/**
 * Fashion AI Platform — embeddable storefront widget.
 *
 * <script src="https://<platform>/widget.js" data-public-key="pk_live_..." defer></script>
 * <div data-fashion-ai="try-on" data-product-image="..." data-product-name="..."></div>
 */
(function () {
  var script = document.currentScript || (function () {
    var all = document.getElementsByTagName("script");
    return all[all.length - 1];
  })();

  var ORIGIN = new URL(script.src).origin;
  var PUBLIC_KEY = script.getAttribute("data-public-key") || "";

  function buildUrl(mode, params) {
    var url = new URL(ORIGIN + "/widget");
    url.searchParams.set("key", PUBLIC_KEY);
    url.searchParams.set("mode", mode);
    Object.keys(params).forEach(function (k) {
      if (params[k]) url.searchParams.set(k, params[k]);
    });
    return url.toString();
  }

  function openModal(src) {
    var overlay = document.createElement("div");
    overlay.setAttribute("data-fashion-ai-overlay", "");
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px;";

    var frame = document.createElement("iframe");
    frame.src = src;
    frame.allow = "camera";
    frame.style.cssText =
      "width:100%;max-width:440px;height:min(90vh,760px);border:0;border-radius:16px;background:#0a0a0a;box-shadow:0 20px 60px rgba(0,0,0,.6);";

    overlay.appendChild(frame);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) document.body.removeChild(overlay);
    });
    document.body.appendChild(overlay);

    window.addEventListener("message", function handler(event) {
      if (event.data && event.data.type === "fashion-ai:close") {
        if (overlay.parentNode) document.body.removeChild(overlay);
        window.removeEventListener("message", handler);
      }
    });
  }

  var FashionAI = {
    openTryOn: function (opts) {
      openModal(buildUrl("tryon", { productImage: opts.productImage, productName: opts.productName }));
    },
    openBattle: function (opts) {
      openModal(
        buildUrl("battle", {
          productAImage: opts.productA && opts.productA.image,
          productAName: opts.productA && opts.productA.name,
          productBImage: opts.productB && opts.productB.image,
          productBName: opts.productB && opts.productB.name,
          occasion: opts.occasion,
        })
      );
    },
  };
  window.FashionAI = FashionAI;

  function styleButton(button) {
    button.style.cssText =
      "display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border:0;border-radius:999px;cursor:pointer;" +
      "font:600 14px/1 Inter,system-ui,sans-serif;color:#0a0a0a;background:linear-gradient(135deg,#d8ab3c,#e9c76e);";
  }

  function mount() {
    document.querySelectorAll("[data-fashion-ai]").forEach(function (host) {
      if (host.getAttribute("data-fashion-ai-mounted")) return;
      host.setAttribute("data-fashion-ai-mounted", "1");
      var type = host.getAttribute("data-fashion-ai");
      var button = document.createElement("button");
      styleButton(button);

      if (type === "battle") {
        button.textContent = host.getAttribute("data-label") || "⚔️ Outfit Battle";
        button.onclick = function () {
          FashionAI.openBattle({
            productA: {
              image: host.getAttribute("data-product-a-image"),
              name: host.getAttribute("data-product-a-name"),
            },
            productB: {
              image: host.getAttribute("data-product-b-image"),
              name: host.getAttribute("data-product-b-name"),
            },
            occasion: host.getAttribute("data-occasion"),
          });
        };
      } else {
        button.textContent = host.getAttribute("data-label") || "✨ Try It On";
        button.onclick = function () {
          FashionAI.openTryOn({
            productImage: host.getAttribute("data-product-image"),
            productName: host.getAttribute("data-product-name"),
          });
        };
      }
      host.appendChild(button);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
})();
