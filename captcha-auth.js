(() => {
  "use strict";
  const key = window.DKMNCaptchaSiteKey;
  let loader, active = false;
  const failure = () => new Error("CAPTCHA_UNAVAILABLE");
  function load() {
    if (window.turnstile?.render) return Promise.resolve(window.turnstile);
    if (!loader) loader = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      const timeout = setTimeout(() => { script.remove(); reject(failure()); }, 15000);
      script.onerror = () => { clearTimeout(timeout); script.remove(); reject(failure()); };
      script.onload = () => {
        clearTimeout(timeout);
        if (window.turnstile?.render) resolve(window.turnstile);
        else { script.remove(); reject(failure()); }
      };
      document.head.append(script);
    }).catch(error => { loader = undefined; throw error; });
    return loader;
  }
  async function options(anchor, action) {
    // Staged deployment: the server must remain disabled until a real public key is configured.
    if (key === "") return {};
    if (typeof key !== "string" || !/^[A-Za-z0-9_-]{10,128}$/.test(key) || !anchor || active) throw failure();
    active = true;
    let container, widget, api;
    try {
      api = await load();
      container = document.createElement("div");
      container.setAttribute("role", "status");
      container.setAttribute("aria-label", "Bot güvenlik doğrulaması");
      container.style.cssText = "margin:12px 0;max-width:100%;";
      anchor.before(container);
      const token = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(failure()), 120000);
        const finish = value => { clearTimeout(timeout); typeof value === "string" && value.length > 0 && value.length <= 2048 ? resolve(value) : reject(failure()); };
        try {
          widget = api.render(container, {sitekey:key,action,theme:"dark",language:"tr",size:"flexible",
            callback:finish,"error-callback":()=>finish(null),"expired-callback":()=>finish(null),"timeout-callback":()=>finish(null),retry:"never"});
        } catch { finish(null); }
      });
      return { captchaToken: token };
    } finally {
      try { if (widget !== undefined) api.remove(widget); } catch {}
      container?.remove();
      active = false;
    }
  }
  window.DKMNCaptcha = Object.freeze({ options });
})();
