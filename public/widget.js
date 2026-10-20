/**
 * Fashion AI Platform — standalone embeddable storefront widget.
 *
 * Install on ANY external site (Shopify, WooCommerce, custom storefronts):
 *
 *   <script src="https://<platform>/widget.js" data-store-id="STORE_ID" defer></script>
 *   <div data-fashion-ai="try-on"
 *        data-product-id="123"
 *        data-product-name="Silk Slip Dress"
 *        data-product-image="https://store.com/dress.jpg"></div>
 *
 * The widget renders its own UI in a shadow DOM on the merchant page — no iframe,
 * no dependency on the SaaS app URL. All AI work happens on the platform API.
 */
(function () {
  if (window.__fashionAiWidgetLoaded) return;
  window.__fashionAiWidgetLoaded = true;

  var script =
    document.currentScript ||
    (function () {
      var all = document.getElementsByTagName("script");
      return all[all.length - 1];
    })();

  var API_BASE = "https://dnbyzttvzolvkuthktfm.supabase.co/functions/v1/platform-api";
  var AUTH_BASE = "https://dnbyzttvzolvkuthktfm.supabase.co/auth/v1";
  var ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRuYnl6dHR2em9sdmt1dGhrdGZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5ODk5NDMsImV4cCI6MjA4ODU2NTk0M30.Vj7YJLng0eiY0F_QJDmR-ANvfPnic9LJHHTkCXbc0xU";

  /* The install URL is unique per store: /widget.js?store=<STORE_ID>&key=<PUBLIC_KEY>.
     Data attributes still work and take priority. */
  var srcParams = (function () {
    try {
      return new URL(script.src, window.location.href).searchParams;
    } catch (e) {
      return new URLSearchParams("");
    }
  })();

  var STORE_ID =
    (script && script.getAttribute("data-store-id")) || srcParams.get("store") || srcParams.get("s") || "";
  var PUBLIC_KEY =
    (script && script.getAttribute("data-public-key")) || srcParams.get("key") || srcParams.get("k") || "";

  var SESSION_KEY = "fashion_ai_session";

  /* ---------------------------------- session --------------------------------- */
  function readSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
      return null;
    }
  }
  function writeSession(s) {
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  async function authFetch(path, body) {
    var res = await fetch(AUTH_BASE + path, {
      method: "POST",
      headers: { apikey: ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    var data = await res.json().catch(function () {
      return {};
    });
    if (!res.ok) throw new Error(data.error_description || data.msg || data.error || "Sign in failed");
    return data;
  }

  async function refreshSession(session) {
    if (!session || !session.refresh_token) return null;
    try {
      var data = await authFetch("/token?grant_type=refresh_token", { refresh_token: session.refresh_token });
      writeSession(data);
      return data;
    } catch (e) {
      writeSession(null);
      return null;
    }
  }

  /** Calls the platform API with store auth + (optional) shopper auth. */
  async function api(action, body, retry) {
    var session = readSession();
    var headers = { "Content-Type": "application/json" };
    if (STORE_ID) headers["x-store-id"] = STORE_ID;
    if (PUBLIC_KEY) headers["x-public-key"] = PUBLIC_KEY;
    if (session && session.access_token) headers["Authorization"] = "Bearer " + session.access_token;

    var res = await fetch(API_BASE + "/" + action, {
      method: "POST",
      headers: headers,
      body: JSON.stringify(Object.assign({ store_id: STORE_ID }, body || {})),
    });
    var data = await res.json().catch(function () {
      return {};
    });
    if (res.status === 401 && !retry && session) {
      var refreshed = await refreshSession(session);
      if (refreshed) return api(action, body, true);
    }
    if (!res.ok) {
      var err = new Error(data.error || "request_failed");
      err.status = res.status;
      throw err;
    }
    return data;
  }

  /* ----------------------------------- UI ------------------------------------ */
  var CSS = `
  :host { all: initial; }
  * { box-sizing: border-box; font-family: Inter, -apple-system, Segoe UI, sans-serif; }
  .overlay { position: fixed; inset: 0; z-index: 2147483000; background: rgba(0,0,0,.72);
    display:flex; align-items:center; justify-content:center; padding:16px; backdrop-filter: blur(4px); }
  .modal { width:100%; max-width:440px; max-height:92vh; overflow:auto; background:#0b0b0b; color:#f5f5f5;
    border:1px solid rgba(216,171,60,.28); border-radius:18px; padding:22px; box-shadow:0 24px 70px rgba(0,0,0,.6); }
  .row { display:flex; align-items:center; justify-content:space-between; gap:12px; }
  h2 { margin:0; font-size:18px; font-weight:600; letter-spacing:.2px; }
  p.sub { margin:6px 0 16px; font-size:12.5px; color:#9c9c9c; line-height:1.5; }
  .x { background:none; border:0; color:#8d8d8d; font-size:22px; cursor:pointer; line-height:1; }
  label { display:block; font-size:12px; color:#b5b5b5; margin:12px 0 6px; }
  input { width:100%; padding:11px 12px; border-radius:10px; border:1px solid #262626; background:#141414;
    color:#f5f5f5; font-size:14px; outline:none; }
  input:focus { border-color:#d8ab3c; }
  .btn { width:100%; margin-top:14px; padding:12px 16px; border:0; border-radius:999px; cursor:pointer;
    font-weight:600; font-size:14px; color:#0a0a0a; background:linear-gradient(135deg,#d8ab3c,#e9c76e); }
  .btn[disabled] { opacity:.6; cursor:not-allowed; }
  .btn.ghost { background:transparent; color:#d8ab3c; border:1px solid rgba(216,171,60,.4); }
  .link { background:none;border:0;color:#d8ab3c;cursor:pointer;font-size:12.5px;margin-top:12px;padding:0; }
  .err { margin-top:12px; font-size:12.5px; color:#ff8080; }
  .product { display:flex; gap:12px; align-items:center; border:1px solid #1f1f1f; border-radius:12px; padding:10px; }
  .product img { width:52px;height:64px;object-fit:cover;border-radius:8px; }
  .product span { font-size:13px; }
  .photo { width:100%; aspect-ratio:3/4; border-radius:14px; overflow:hidden; background:#141414;
    display:flex; align-items:center; justify-content:center; border:1px solid #1f1f1f; }
  .photo img { width:100%; height:100%; object-fit:cover; }
  .muted { font-size:12px; color:#8d8d8d; text-align:center; padding:0 20px; }
  .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:12px; }
  .spinner { width:26px;height:26px;border:2px solid #333;border-top-color:#d8ab3c;border-radius:50%;
    animation:spin .8s linear infinite; margin:26px auto; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .badge { font-size:11px; color:#d8ab3c; }
  .hist { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:6px; }
  .item { border:1px solid #1f1f1f; border-radius:12px; overflow:hidden; background:#111; cursor:pointer; position:relative; }
  .item.sel { border-color:#d8ab3c; box-shadow:0 0 0 1px #d8ab3c inset; }
  .item img { width:100%; aspect-ratio:3/4; object-fit:cover; display:block; }
  .item .cap { padding:7px 8px; font-size:11.5px; color:#c9c9c9; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .star { position:absolute; top:6px; right:6px; background:rgba(0,0,0,.6); border:0; color:#d8ab3c;
    border-radius:999px; width:26px; height:26px; cursor:pointer; font-size:13px; line-height:1; }
  .tools { display:flex; gap:14px; margin-top:14px; flex-wrap:wrap; }
  .tools button { background:none;border:0;color:#d8ab3c;cursor:pointer;font-size:12.5px;padding:0; }
  `;

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      n.setAttribute(k, attrs[k]);
    });
    if (html != null) n.innerHTML = html;
    return n;
  }

  function createModal() {
    var host = document.createElement("div");
    host.setAttribute("data-fashion-ai-root", "");
    var root = host.attachShadow({ mode: "open" });
    var style = document.createElement("style");
    style.textContent = CSS;
    var overlay = el("div", { class: "overlay" });
    var modal = el("div", { class: "modal" });
    overlay.appendChild(modal);
    root.appendChild(style);
    root.appendChild(overlay);
    document.body.appendChild(host);

    function close() {
      if (host.parentNode) host.parentNode.removeChild(host);
    }
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    return { modal: modal, close: close };
  }

  function header(modal, title, subtitle, close) {
    modal.innerHTML = "";
    var row = el("div", { class: "row" });
    row.appendChild(el("h2", {}, title));
    var x = el("button", { class: "x" }, "&times;");
    x.onclick = close;
    row.appendChild(x);
    modal.appendChild(row);
    if (subtitle) modal.appendChild(el("p", { class: "sub" }, subtitle));
  }

  function loading(modal, text) {
    modal.appendChild(el("div", { class: "spinner" }));
    modal.appendChild(el("p", { class: "muted" }, text || "Working on your look…"));
  }

  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () {
        resolve(r.result);
      };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  /* --------------------------------- screens --------------------------------- */
  function screenAuth(ctx) {
    var signup = false;
    function render() {
      header(
        ctx.modal,
        signup ? "Create your Try-On Profile" : "Sign in to Try It On",
        "Your Try-On Profile lives on the Fashion AI platform — this store never sees or stores your photo.",
        ctx.close
      );
      var email = el("input", { type: "email", placeholder: "you@email.com" });
      var pass = el("input", { type: "password", placeholder: "••••••••" });
      ctx.modal.appendChild(el("label", {}, "Email"));
      ctx.modal.appendChild(email);
      ctx.modal.appendChild(el("label", {}, "Password"));
      ctx.modal.appendChild(pass);
      var btn = el("button", { class: "btn" }, signup ? "Create profile" : "Sign in");
      var err = el("div", { class: "err" });
      err.style.display = "none";
      btn.onclick = async function () {
        btn.disabled = true;
        err.style.display = "none";
        try {
          var data = signup
            ? await authFetch("/signup", { email: email.value.trim(), password: pass.value })
            : await authFetch("/token?grant_type=password", { email: email.value.trim(), password: pass.value });
          if (!data.access_token) throw new Error("Check your inbox to confirm your email, then sign in.");
          writeSession(data);
          screenProfile(ctx);
        } catch (e) {
          err.textContent = e.message;
          err.style.display = "block";
          btn.disabled = false;
        }
      };
      ctx.modal.appendChild(btn);
      ctx.modal.appendChild(err);
      var toggle = el("button", { class: "link" }, signup ? "I already have a profile" : "New here? Create a profile");
      toggle.onclick = function () {
        signup = !signup;
        render();
      };
      ctx.modal.appendChild(toggle);
    }
    render();
  }

  async function screenProfile(ctx) {
    header(ctx.modal, "Your Try-On Profile", null, ctx.close);
    loading(ctx.modal, "Loading your profile…");
    var data;
    try {
      data = await api("profile");
    } catch (e) {
      if (e.status === 401) return screenAuth(ctx);
      return screenError(ctx, e);
    }
    if (data.profile.has_photo && !ctx.forcePhoto) return ctx.run(ctx);
    ctx.forcePhoto = false;
    screenPhotoUpload(ctx, data.profile.photo_url);
  }

  /** Upload / replace the one saved full-body photo. */
  function screenPhotoUpload(ctx, existingUrl) {
    header(
      ctx.modal,
      existingUrl ? "Your try-on photo" : "Upload one full-body photo",
      existingUrl
        ? "This photo is used for every try-on. Replace it any time — the new one is used from then on."
        : "Upload it once — every future try-on uses the same saved photo. Stored securely on the platform.",
      ctx.close
    );
    var box = el("div", { class: "photo" });
    if (existingUrl) box.appendChild(el("img", { src: existingUrl, alt: "Your saved try-on photo" }));
    else box.appendChild(el("span", { class: "muted" }, "Stand straight, full body visible, good lighting."));
    ctx.modal.appendChild(box);

    var input = el("input", { type: "file" });
    input.style.display = "none";
    var camera = el("input", { type: "file", capture: "environment" });
    camera.style.display = "none";
    ctx.modal.appendChild(input);
    ctx.modal.appendChild(camera);

    async function upload(file) {
      if (!file) return;
      var isImage =
        (file.type && file.type.indexOf("image/") === 0) ||
        /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif|tiff?)$/i.test(file.name || "");
      if (!isImage) {
        screenError(ctx, new Error("That file can't be used as your photo — please pick an image (JPG, PNG, etc.)."));
        return;
      }
      header(ctx.modal, "Saving your photo", null, ctx.close);
      loading(ctx.modal, "Uploading securely…");
      try {
        var dataUrl = await fileToDataUrl(file);
        await api("profile-photo", { image: dataUrl });
        ctx.run(ctx);
      } catch (e) {
        screenError(ctx, e);
      }
    }
    input.onchange = function () {
      upload(input.files[0]);
    };
    camera.onchange = function () {
      upload(camera.files[0]);
    };

    var grid = el("div", { class: "grid2" });
    var g = el("button", { class: "btn" }, existingUrl ? "Replace photo" : "Choose photo");
    g.onclick = function () {
      input.click();
    };
    var c = el("button", { class: "btn ghost" }, "Take photo");
    c.onclick = function () {
      camera.click();
    };
    grid.appendChild(g);
    grid.appendChild(c);
    ctx.modal.appendChild(grid);

    if (existingUrl) {
      var tools = el("div", { class: "tools" });
      var cont = el("button", {}, "Continue with this photo");
      cont.onclick = function () {
        ctx.run(ctx);
      };
      var del = el("button", {}, "Delete photo");
      del.onclick = async function () {
        try {
          await api("profile-delete", {});
          screenPhotoUpload(ctx, null);
        } catch (e) {
          screenError(ctx, e);
        }
      };
      tools.appendChild(cont);
      tools.appendChild(del);
      ctx.modal.appendChild(tools);
    }
  }

  /** Shared footer links: change photo, my try-ons, sign out. */
  function footerTools(ctx, extra) {
    var tools = el("div", { class: "tools" });
    (extra || []).forEach(function (item) {
      var b = el("button", {}, item.label);
      b.onclick = item.onClick;
      tools.appendChild(b);
    });
    var change = el("button", {}, "Change my photo");
    change.onclick = function () {
      ctx.forcePhoto = true;
      screenProfile(ctx);
    };
    var hist = el("button", {}, "My try-ons");
    hist.onclick = function () {
      screenHistory(ctx);
    };
    var out = el("button", {}, "Sign out");
    out.onclick = function () {
      writeSession(null);
      screenAuth(ctx);
    };
    tools.appendChild(change);
    tools.appendChild(hist);
    tools.appendChild(out);
    ctx.modal.appendChild(tools);
  }

  function screenError(ctx, e) {
    var messages = {
      no_tryon_photo: "Add a full-body photo to your Try-On Profile first.",
      insufficient_credits: "This store has run out of AI credits. Please try again later.",
      rate_limited: "Too many requests right now — please try again in a moment.",
    };
    header(ctx.modal, "Something went wrong", messages[e.message] || e.message || "Please try again.", ctx.close);
    var retry = el("button", { class: "btn" }, "Try again");
    retry.onclick = function () {
      screenProfile(ctx);
    };
    ctx.modal.appendChild(retry);
  }

  function productCard(p) {
    var card = el("div", { class: "product" });
    if (p.image) card.appendChild(el("img", { src: p.image, alt: p.name || "Product" }));
    card.appendChild(el("span", {}, p.name || "Selected product"));
    return card;
  }

  /* -------------------------------- try-on flow ------------------------------- */
  async function runTryOn(ctx) {
    var p = ctx.options.product;
    header(ctx.modal, "Generating your try-on", null, ctx.close);
    ctx.modal.appendChild(productCard(p));
    loading(ctx.modal, "Styling you in " + (p.name || "this piece") + "…");
    try {
      var out = await api("try-on", {
        product_image: p.image,
        product_name: p.name,
        product_id: p.id,
        product_url: p.url,
      });
      header(ctx.modal, "Your look", "AI generated from your saved Try-On Profile.", ctx.close);
      var box = el("div", { class: "photo" });
      box.appendChild(el("img", { src: out.image, alt: "Virtual try-on result" }));
      ctx.modal.appendChild(box);

      var grid = el("div", { class: "grid2" });
      var saved = false;
      var save = el("button", { class: "btn" }, "♡ Save to my try-ons");
      save.onclick = async function () {
        save.disabled = true;
        try {
          await api("save-look", { id: out.id, saved: !saved });
          saved = !saved;
          save.textContent = saved ? "♥ Saved" : "♡ Save to my try-ons";
        } catch (e) {}
        save.disabled = false;
      };
      var dl = el("a", { href: out.image, download: "try-on.png", target: "_blank" });
      dl.style.textDecoration = "none";
      dl.appendChild(el("button", { class: "btn ghost" }, "Download"));
      grid.appendChild(save);
      grid.appendChild(dl);
      ctx.modal.appendChild(grid);

      footerTools(ctx, [
        {
          label: "Regenerate",
          onClick: function () {
            runTryOn(ctx);
          },
        },
      ]);
    } catch (e) {
      screenError(ctx, e);
    }
  }

  /* -------------------------------- history ---------------------------------- */
  async function screenHistory(ctx, savedOnly) {
    header(ctx.modal, "My try-ons", "Everything you have tried on. Pick two to send into an Outfit Battle.", ctx.close);
    loading(ctx.modal, "Loading your try-ons…");
    var data;
    try {
      data = await api("history", { saved_only: !!savedOnly });
    } catch (e) {
      if (e.status === 401) return screenAuth(ctx);
      return screenError(ctx, e);
    }
    header(ctx.modal, "My try-ons", "Tap two looks, then start an Outfit Battle.", ctx.close);

    var tabs = el("div", { class: "tools" });
    var all = el("button", {}, savedOnly ? "All try-ons" : "• All try-ons");
    all.onclick = function () {
      screenHistory(ctx, false);
    };
    var favs = el("button", {}, savedOnly ? "• Saved only" : "Saved only");
    favs.onclick = function () {
      screenHistory(ctx, true);
    };
    tabs.appendChild(all);
    tabs.appendChild(favs);
    ctx.modal.appendChild(tabs);

    var items = data.items || [];
    if (!items.length) {
      ctx.modal.appendChild(el("p", { class: "muted" }, "No try-ons yet — try a product to get started."));
      footerTools(ctx, []);
      return;
    }

    var selected = [];
    var grid = el("div", { class: "hist" });
    var battleBtn = el("button", { class: "btn" }, "⚔️ Battle selected (0/2)");
    battleBtn.disabled = true;

    items.forEach(function (it) {
      var card = el("div", { class: "item" });
      if (it.result_image_url) card.appendChild(el("img", { src: it.result_image_url, alt: it.product_name || "Try-on" }));
      card.appendChild(el("div", { class: "cap" }, it.product_name || "Look"));
      var star = el("button", { class: "star" }, it.saved ? "♥" : "♡");
      star.onclick = async function (e) {
        e.stopPropagation();
        it.saved = !it.saved;
        star.textContent = it.saved ? "♥" : "♡";
        try {
          await api("save-look", { id: it.id, saved: it.saved });
        } catch (err) {}
      };
      card.appendChild(star);
      card.onclick = function () {
        var i = selected.indexOf(it);
        if (i >= 0) selected.splice(i, 1);
        else if (selected.length < 2) selected.push(it);
        card.classList.toggle("sel", selected.indexOf(it) >= 0);
        battleBtn.textContent = "⚔️ Battle selected (" + selected.length + "/2)";
        battleBtn.disabled = selected.length !== 2;
      };
      grid.appendChild(card);
    });
    ctx.modal.appendChild(grid);

    battleBtn.onclick = function () {
      var a = selected[0];
      var b = selected[1];
      if (!a.result_image_url || !b.result_image_url) {
        header(ctx.modal, "My try-ons", "One of the selected looks has no image. Pick two looks with saved results.", ctx.close);
        return;
      }
      ctx.options = {
        productA: { name: a.product_name, lookImage: a.result_image_url, id: a.product_id },
        productB: { name: b.product_name, lookImage: b.result_image_url, id: b.product_id },
        occasion: ctx.options && ctx.options.occasion,
      };
      ctx.run = runBattle;
      runBattle(ctx);
    };
    ctx.modal.appendChild(battleBtn);
    footerTools(ctx, []);
  }

  /* ------------------------------- battle flow -------------------------------- */
  async function runBattle(ctx) {
    var o = ctx.options || {};
    var hasLooks = o.productA && o.productA.lookImage && o.productB && o.productB.lookImage;
    var hasProducts = o.productA && o.productA.image && o.productB && o.productB.image;
    if (!hasLooks && !hasProducts) return screenHistory(ctx);
    header(ctx.modal, "Outfit Battle", null, ctx.close);
    loading(ctx.modal, "Judging both looks…");
    try {
      var out = await api("battle", {
        product_a: { image: o.productA.image, look_image: o.productA.lookImage, name: o.productA.name, id: o.productA.id },
        product_b: { image: o.productB.image, look_image: o.productB.lookImage, name: o.productB.name, id: o.productB.id },
        occasion: o.occasion,
      });
      header(
        ctx.modal,
        "Winner: " + (out.winner === "A" ? o.productA.name || "Look A" : o.productB.name || "Look B"),
        out.reasoning,
        ctx.close
      );
      var grid = el("div", { class: "grid2" });
      [
        { url: out.lookA, score: out.scoreA, label: o.productA.name || "Look A" },
        { url: out.lookB, score: out.scoreB, label: o.productB.name || "Look B" },
      ].forEach(function (item) {
        var wrap = el("div", {});
        var box = el("div", { class: "photo" });
        box.appendChild(el("img", { src: item.url, alt: item.label }));
        wrap.appendChild(box);
        wrap.appendChild(el("p", { class: "muted" }, item.label + " — " + item.score + "/10"));
        grid.appendChild(wrap);
      });
      ctx.modal.appendChild(grid);
      footerTools(ctx, [
        {
          label: "Pick other looks",
          onClick: function () {
            screenHistory(ctx);
          },
        },
      ]);
    } catch (e) {
      screenError(ctx, e);
    }
  }

  /* ---------------------------------- public --------------------------------- */
  function open(runner, options, forcePhoto) {
    var m = createModal();
    var ctx = { modal: m.modal, close: m.close, options: options || {}, run: runner, forcePhoto: !!forcePhoto };
    screenProfile(ctx);
  }

  var FashionAI = {
    configure: function (opts) {
      if (opts && opts.storeId) STORE_ID = opts.storeId;
      if (opts && opts.publicKey) PUBLIC_KEY = opts.publicKey;
    },
    signOut: function () {
      writeSession(null);
    },
    openTryOn: function (opts) {
      open(runTryOn, {
        product: {
          id: opts.productId,
          name: opts.productName,
          image: opts.productImage,
          url: opts.productUrl,
        },
      });
    },
    openHistory: function () {
      open(function (ctx) {
        screenHistory(ctx);
      }, {});
    },
    openSettings: function () {
      open(function (ctx) {
        screenHistory(ctx);
      }, {}, true);
    },
    openBattle: function (opts) {
      open(runBattle, {
        productA: opts.productA || {},
        productB: opts.productB || {},
        occasion: opts.occasion,
      });
    },
  };
  window.FashionAI = FashionAI;

  /* ------------------------------ auto-mounting ------------------------------- */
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

      if (type === "history") {
        button.textContent = host.getAttribute("data-label") || "🖼️ My try-ons";
        button.onclick = function () {
          FashionAI.openHistory();
        };
      } else if (type === "profile" || type === "settings") {
        button.textContent = host.getAttribute("data-label") || "⚙️ Try-On settings";
        button.onclick = function () {
          FashionAI.openSettings();
        };
      } else if (type === "battle") {
        button.textContent = host.getAttribute("data-label") || "⚔️ Outfit Battle";
        button.onclick = function () {
          FashionAI.openBattle({
            productA: {
              id: host.getAttribute("data-product-a-id"),
              image: host.getAttribute("data-product-a-image"),
              name: host.getAttribute("data-product-a-name"),
            },
            productB: {
              id: host.getAttribute("data-product-b-id"),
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
            productId: host.getAttribute("data-product-id"),
            productImage: host.getAttribute("data-product-image"),
            productName: host.getAttribute("data-product-name"),
            productUrl: host.getAttribute("data-product-url") || window.location.href,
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
