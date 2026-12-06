/* Kaal Siddhi Seva – small vanilla script for the standalone landing pages.
 *
 * 1. Privacy (consent) banner – same behaviour as the old React pages:
 *    stores "accepted" / "declined" in localStorage "kss-tracking-consent" and calls
 *    window.__kssUpdateTrackingConsent() (defined by the consent-mode stub in <head>).
 * 2. dataLayer events the old React pages sent to GTM (only after consent is accepted):
 *    - page_view      { page_location, page_path }
 *    - contact_click  { contact_method: "call" | "whatsapp", contact_id }
 * 3. The footer "Other Cities" list starts folded on phones.
 *
 * It never changes link hrefs and never stops a click. Lead tracking (Lead ID, Ref, Sheet rows)
 * is NOT here – it is injected by the GTM tag "Lead ID + Sheet logging".
 */
(function () {
  "use strict";

  var CONSENT_KEY = "kss-tracking-consent";
  var banner = document.getElementById("consent");

  function storedChoice() {
    try {
      return window.localStorage.getItem(CONSENT_KEY);
    } catch (e) {
      return null;
    }
  }

  function track(event, data) {
    if (window.__kssTrackingConsent !== "accepted" || !window.dataLayer) return;
    var payload = { event: event };
    for (var key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key) && data[key] !== undefined) payload[key] = data[key];
    }
    window.dataLayer.push(payload);
  }

  function trackPageView() {
    var path = window.location.pathname.replace(/\/+$/, "") || "/";
    track("page_view", { page_location: window.location.origin + path, page_path: path });
  }

  function choose(choice) {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch (e) {
      /* Storage can be disabled by the browser. */
    }
    if (typeof window.__kssUpdateTrackingConsent === "function") window.__kssUpdateTrackingConsent(choice);
    if (banner) banner.hidden = true;
    if (choice === "accepted") {
      window.dispatchEvent(new CustomEvent("kss:tracking-consent", { detail: "accepted" }));
      trackPageView();
    } else {
      window.location.reload();
    }
  }

  // 1. Consent banner
  if (banner) {
    if (storedChoice() === null) banner.hidden = false;
    var accept = banner.querySelector("[data-consent='accepted']");
    var decline = banner.querySelector("[data-consent='declined']");
    if (accept) accept.addEventListener("click", function () { choose("accepted"); });
    if (decline) decline.addEventListener("click", function () { choose("declined"); });
  }
  var openers = document.querySelectorAll("[data-open-consent]");
  for (var i = 0; i < openers.length; i++) {
    openers[i].addEventListener("click", function () {
      if (banner) banner.hidden = false;
    });
  }

  // 2. GTM events (same as the old pages)
  trackPageView();
  document.addEventListener(
    "click",
    function (event) {
      var link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
      if (!link) return;
      var href = link.getAttribute("href") || "";
      if (/^tel:/i.test(href)) {
        track("contact_click", { contact_method: "call", contact_id: link.id || undefined });
      } else if (/^https:\/\/(?:wa\.me|api\.whatsapp\.com)\//i.test(href)) {
        track("contact_click", { contact_method: "whatsapp", contact_id: link.id || undefined });
      }
    },
    true
  );

  // 3. On phones, start the long "Other Cities" list folded (tap to open).
  if (window.matchMedia && window.matchMedia("(max-width: 767px)").matches) {
    var folds = document.querySelectorAll("[data-fold-mobile]");
    for (var f = 0; f < folds.length; f++) folds[f].removeAttribute("open");
  }
})();
