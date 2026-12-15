"use strict";
(() => {
  // src/lib/security.ts
  var ALLOWED_API_ORIGINS = /* @__PURE__ */ new Set([
    "http://localhost:5000",
    "http://127.0.0.1:5000",
    "https://dishari-website.onrender.com",
    "https://api.dishari.gov.bd"
  ]);
  var DEFAULT_API_BASE_URL = "https://dishari-website.onrender.com/api";
  function validateApiBaseUrl(rawUrl) {
    if (rawUrl === void 0 || rawUrl === null || rawUrl === "") {
      return DEFAULT_API_BASE_URL;
    }
    if (typeof rawUrl !== "string") return null;
    try {
      const parsed = new URL(rawUrl.trim());
      const isAllowedProdHost = ALLOWED_API_ORIGINS.has(parsed.origin) || parsed.protocol === "https:" && parsed.hostname.endsWith(".onrender.com");
      if (!isAllowedProdHost) {
        return null;
      }
      if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
        return null;
      }
      return parsed.toString().replace(/\/+$/, "");
    } catch {
      return null;
    }
  }
  function validateFileDownloadUrl(rawUrl) {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) return null;
    try {
      const parsed = new URL(rawUrl.trim());
      const isAllowedProdHost = ALLOWED_API_ORIGINS.has(parsed.origin) || parsed.protocol === "https:" && parsed.hostname.endsWith(".onrender.com");
      if (!isAllowedProdHost) {
        return null;
      }
      if (!parsed.pathname.startsWith("/api/fill-files/")) {
        return null;
      }
      return parsed.toString();
    } catch {
      return null;
    }
  }
  function validateFillPlan(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
    const plan = raw;
    if (!plan.values || typeof plan.values !== "object" || Array.isArray(plan.values)) {
      return false;
    }
    if (plan.files !== void 0) {
      if (!Array.isArray(plan.files)) return false;
      for (const f of plan.files) {
        if (!f || typeof f !== "object") return false;
        const item = f;
        if (typeof item.key !== "string" || !item.key.trim()) return false;
        if (typeof item.url !== "string" || !validateFileDownloadUrl(item.url)) return false;
      }
    }
    return true;
  }
  function validateStartFillPayload(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, error: "Invalid start-fill payload" };
    }
    const obj = raw;
    if (typeof obj.serviceSlug !== "string" || !/^[a-z0-9-]+$/.test(obj.serviceSlug.trim())) {
      return { ok: false, error: "Invalid serviceSlug" };
    }
    if (typeof obj.taskId !== "string" || obj.taskId.trim().length < 4 || obj.taskId.length > 128) {
      return { ok: false, error: "Invalid taskId" };
    }
    if (typeof obj.fillToken !== "string" || obj.fillToken.trim().length < 16 || obj.fillToken.length > 2048) {
      return { ok: false, error: "Invalid fillToken" };
    }
    const apiBaseUrl = validateApiBaseUrl(obj.apiBaseUrl);
    if (!apiBaseUrl) {
      return { ok: false, error: "Disallowed apiBaseUrl origin" };
    }
    if (!validateFillPlan(obj.plan)) {
      return { ok: false, error: "Missing or invalid fill plan" };
    }
    return {
      ok: true,
      payload: {
        serviceSlug: obj.serviceSlug.trim(),
        taskId: obj.taskId.trim(),
        fillToken: obj.fillToken.trim(),
        apiBaseUrl,
        plan: obj.plan,
        mode: obj.mode === "embedded" ? "embedded" : "tab",
        preserveProgress: Boolean(obj.preserveProgress),
        mockHard: Boolean(obj.mockHard)
      }
    };
  }

  // src/content/bridge.ts
  function getExtensionVersion() {
    try {
      return chrome.runtime.getManifest().version || "0.2.0";
    } catch {
      return "0.2.0";
    }
  }
  function announceReady() {
    window.postMessage(
      { type: "DISHARI_EXTENSION_READY", version: getExtensionVersion() },
      window.location.origin
    );
  }
  function sanitizeStateForWeb(state) {
    return {
      ...state,
      needsYou: state.needsYou ? {
        kind: state.needsYou.kind,
        messageBn: state.needsYou.messageBn,
        fieldFrom: state.needsYou.fieldFrom,
        candidates: state.needsYou.candidates
      } : null
    };
  }
  announceReady();
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "STATE_UPDATED") {
      window.postMessage(
        { type: "DISHARI_STATE_UPDATED", state: sanitizeStateForWeb(msg.state) },
        window.location.origin
      );
    } else if (msg.type === "RUNNER_READY" && msg.embedded) {
      window.postMessage(
        { type: "DISHARI_RUNNER_READY", embedded: true, frameId: msg.frameId ?? 0 },
        window.location.origin
      );
    } else if (msg.type === "SCROLL_IFRAME_INTO_VIEW") {
      window.postMessage({ type: "DISHARI_SCROLL_IFRAME" }, window.location.origin);
    } else if (msg.type === "SHOW_PANEL_HINT") {
      window.postMessage({ type: "DISHARI_SHOW_PANEL_HINT" }, window.location.origin);
    }
  });
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || typeof data.type !== "string") return;
    if (data.type === "DISHARI_PING_EXTENSION") {
      announceReady();
      return;
    }
    if (data.type === "DISHARI_AUTH_HANDOFF") {
      const p = data.payload;
      if (!p || typeof p.token !== "string" || p.token.trim().length < 16 || !p.user || typeof p.user !== "object") {
        window.postMessage({ type: "DISHARI_AUTH_HANDOFF_ACK", ok: false, error: "Invalid auth handoff payload" }, window.location.origin);
        return;
      }
      chrome.runtime.sendMessage(
        {
          type: "AUTH_HANDOFF",
          token: p.token.trim(),
          expiresAt: typeof p.expiresAt === "string" ? p.expiresAt : void 0,
          user: {
            id: Number(p.user.id || 0),
            full_name: String(p.user.full_name || "Citizen"),
            phone: typeof p.user.phone === "string" ? p.user.phone : void 0,
            email: typeof p.user.email === "string" ? p.user.email : null,
            citizen_id: typeof p.user.citizen_id === "string" ? p.user.citizen_id : void 0
          },
          apiBaseUrl: typeof p.apiBaseUrl === "string" ? p.apiBaseUrl : void 0
        },
        (response) => {
          window.postMessage(
            { type: "DISHARI_AUTH_HANDOFF_ACK", ok: Boolean(response?.ok), error: response?.error },
            window.location.origin
          );
        }
      );
      return;
    }
    if (data.type === "DISHARI_LAUNCH_SERVICE") {
      const p = data.payload;
      if (!p || typeof p.serviceSlug !== "string" || typeof p.portalUrl !== "string") {
        window.postMessage({ type: "DISHARI_LAUNCH_ACK", ok: false, error: "Invalid launch payload" }, window.location.origin);
        return;
      }
      chrome.runtime.sendMessage(
        { type: "LAUNCH_SERVICE_TAB", payload: p },
        (response) => {
          if (response?.showPanelHint) {
            window.postMessage({ type: "DISHARI_SHOW_PANEL_HINT" }, window.location.origin);
          }
          window.postMessage(
            {
              type: "DISHARI_LAUNCH_ACK",
              ok: Boolean(response?.ok),
              showPanelHint: Boolean(response?.showPanelHint),
              error: response?.error
            },
            window.location.origin
          );
        }
      );
      return;
    }
    if (data.type === "DISHARI_STOP_RUN") {
      chrome.runtime.sendMessage({ type: "STOP_RUN" }).catch(() => {
      });
      return;
    }
    if (data.type === "DISHARI_RESUME_RUN") {
      chrome.runtime.sendMessage({ type: "RESUME_RUN" }).catch(() => {
      });
      return;
    }
    if (data.type === "DISHARI_RESOLVE_CHOICE" && data.payload?.fieldFrom && data.payload?.choice) {
      chrome.runtime.sendMessage({
        type: "RESOLVE_CHOICE",
        fieldFrom: String(data.payload.fieldFrom),
        choice: String(data.payload.choice)
      }).catch(() => {
      });
      return;
    }
    if (data.type === "DISHARI_START_FILL") {
      const validated = validateStartFillPayload(data.payload);
      if (!validated.ok) {
        const taskId = data.payload && typeof data.payload === "object" && "taskId" in data.payload ? String(data.payload.taskId || "") : void 0;
        window.postMessage(
          { type: "DISHARI_FILL_ACK", ok: false, taskId, error: validated.error },
          window.location.origin
        );
        return;
      }
      const msg = {
        type: "START_FILL",
        payload: validated.payload
      };
      chrome.runtime.sendMessage(msg, (response) => {
        if (chrome.runtime.lastError) {
          window.postMessage(
            {
              type: "DISHARI_FILL_ACK",
              ok: false,
              taskId: validated.payload.taskId,
              error: chrome.runtime.lastError.message
            },
            window.location.origin
          );
          return;
        }
        window.postMessage(
          {
            type: "DISHARI_FILL_ACK",
            ok: Boolean(response?.ok),
            taskId: validated.payload.taskId,
            error: response?.error
          },
          window.location.origin
        );
      });
    }
  });
})();
//# sourceMappingURL=bridge.js.map
