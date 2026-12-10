"use strict";
(() => {
  // src/content/bridge.ts
  var EXTENSION_VERSION = "0.1.0";
  function announceReady() {
    window.postMessage(
      { type: "DISHARI_EXTENSION_READY", version: EXTENSION_VERSION },
      window.location.origin
    );
  }
  announceReady();
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || typeof data.type !== "string") return;
    if (data.type === "DISHARI_PING_EXTENSION") {
      announceReady();
      return;
    }
    if (data.type === "DISHARI_START_FILL" && data.payload) {
      const { serviceSlug, taskId, fillToken } = data.payload;
      if (!serviceSlug || !taskId || !fillToken) {
        window.postMessage(
          { type: "DISHARI_FILL_ACK", ok: false, error: "Missing fill payload fields" },
          window.location.origin
        );
        return;
      }
      const msg = {
        type: "START_FILL",
        payload: { serviceSlug, taskId, fillToken }
      };
      chrome.runtime.sendMessage(msg, (response) => {
        if (chrome.runtime.lastError) {
          window.postMessage(
            { type: "DISHARI_FILL_ACK", ok: false, error: chrome.runtime.lastError.message },
            window.location.origin
          );
          return;
        }
        window.postMessage(
          { type: "DISHARI_FILL_ACK", ok: Boolean(response?.ok), taskId },
          window.location.origin
        );
      });
    }
  });
})();
//# sourceMappingURL=bridge.js.map
