// src/lib/narration.ts
var BN_DIGITS = ["\u09E6", "\u09E7", "\u09E8", "\u09E9", "\u09EA", "\u09EB", "\u09EC", "\u09ED", "\u09EE", "\u09EF"];
function toBnDigits(n) {
  return String(n).split("").map((ch) => BN_DIGITS[Number(ch)] ?? ch).join("");
}
function buildSummaryText(filled, total) {
  const remaining = Math.max(0, total - filled);
  if (remaining === 0) {
    return {
      bn: `${toBnDigits(total)}\u099F\u09BF\u09B0 \u09AE\u09A7\u09CD\u09AF\u09C7 ${toBnDigits(filled)}\u099F\u09BF \u0998\u09B0 \u09AA\u09C2\u09B0\u09A3 \u0995\u09B0\u09C7\u099B\u09BF`,
      en: `Filled ${filled} of ${total} fields`
    };
  }
  return {
    bn: `${toBnDigits(total)}\u099F\u09BF\u09B0 \u09AE\u09A7\u09CD\u09AF\u09C7 ${toBnDigits(filled)}\u099F\u09BF \u0998\u09B0 \u09AA\u09C2\u09B0\u09A3 \u0995\u09B0\u09C7\u099B\u09BF, ${toBnDigits(remaining)}\u099F\u09BF \u0986\u09AA\u09A8\u09BE\u09B0 \u09A6\u09B0\u0995\u09BE\u09B0`,
    en: `Filled ${filled} of ${total} fields, ${remaining} need your attention`
  };
}
function narrateEvent(event) {
  switch (event.type) {
    case "FILLING_FIELD":
      return {
        event: event.type,
        messageBn: `\u098F\u0996\u09A8 ${event.labelBn} \u09AC\u09B8\u09BE\u099A\u09CD\u099B\u09BF\u2026`,
        messageEn: `Filling ${event.labelEn}\u2026`,
        level: "info"
      };
    case "STEP_DONE": {
      const summary = buildSummaryText(event.filled, event.total);
      return {
        event: event.type,
        messageBn: `\u09A7\u09BE\u09AA ${toBnDigits(event.stepNumber)} \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u2014 ${summary.bn}`,
        messageEn: `Step ${event.stepNumber} complete \u2014 ${summary.en}`,
        level: "success"
      };
    }
    case "CHECKPOINT_CAPTCHA":
      return {
        event: event.type,
        messageBn: "\u098F\u09AC\u09BE\u09B0 \u0995\u09CD\u09AF\u09BE\u09AA\u099A\u09BE \u0986\u09AA\u09A8\u09BF \u09B2\u09BF\u0996\u09C1\u09A8, \u0986\u09AE\u09BF \u0985\u09AA\u09C7\u0995\u09CD\u09B7\u09BE \u0995\u09B0\u099B\u09BF",
        messageEn: "Please solve the CAPTCHA, I am waiting",
        level: "warning"
      };
    case "CHECKPOINT_OTP":
      return {
        event: event.type,
        messageBn: "\u098F\u09AC\u09BE\u09B0 \u0993\u099F\u09BF\u09AA\u09BF (OTP) \u0986\u09AA\u09A8\u09BF \u09B2\u09BF\u0996\u09C1\u09A8, \u0986\u09AE\u09BF \u0985\u09AA\u09C7\u0995\u09CD\u09B7\u09BE \u0995\u09B0\u099B\u09BF",
        messageEn: "Please enter the OTP, I am waiting",
        level: "warning"
      };
    case "CHECKPOINT_PAYMENT":
      return {
        event: event.type,
        messageBn: "\u098F\u09AC\u09BE\u09B0 \u09AB\u09BF \u09AA\u09B0\u09BF\u09B6\u09CB\u09A7 \u0986\u09AA\u09A8\u09BF \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u0995\u09B0\u09C1\u09A8, \u0986\u09AE\u09BF \u0985\u09AA\u09C7\u0995\u09CD\u09B7\u09BE \u0995\u09B0\u099B\u09BF",
        messageEn: "Please complete the fee payment, I am waiting",
        level: "warning"
      };
    case "NEEDS_REVIEW": {
      const summary = buildSummaryText(event.filled, event.total);
      return {
        event: event.type,
        messageBn: `\u09AA\u09B0\u09CD\u09AF\u09BE\u09B2\u09CB\u099A\u09A8\u09BE \u09AA\u09CD\u09B0\u09AF\u09BC\u09CB\u099C\u09A8 (${summary.bn})\u0964 \u09B8\u09AC \u09A4\u09A5\u09CD\u09AF \u09AF\u09BE\u099A\u09BE\u0987 \u0995\u09B0\u09C7 \u09A8\u09BF\u099C\u09C7 '\u0986\u09AC\u09C7\u09A6\u09A8 \u099C\u09AE\u09BE \u09A6\u09BF\u09A8' \u09AC\u09BE\u099F\u09A8\u09C7 \u099A\u09BE\u09AA \u09A6\u09BF\u09A8\u0964`,
        messageEn: `Ready for your review (${summary.en}). Please verify and click Submit yourself.`,
        level: "warning"
      };
    }
    case "FIELD_MISSING":
      return {
        event: event.type,
        messageBn: `\u098F\u0987 \u09A4\u09A5\u09CD\u09AF\u099F\u09BF \u0986\u09AA\u09A8\u09BE\u09B0 \u09B2\u0995\u09BE\u09B0\u09C7 \u09A8\u09C7\u0987: ${event.labelBn}`,
        messageEn: `Missing from your locker: ${event.labelEn}`,
        level: "warning"
      };
    case "FIELD_UNMAPPED":
      return {
        event: event.type,
        messageBn: `\u098F\u0987 \u0998\u09B0\u099F\u09BF \u09B2\u09BE\u0987\u09AD \u09AA\u09CB\u09B0\u09CD\u099F\u09BE\u09B2\u09C7 \u098F\u0996\u09A8\u09CB \u09AE\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09BE \u09B9\u09AF\u09BC\u09A8\u09BF: ${event.labelBn}`,
        messageEn: `This field is not mapped for the live portal yet: ${event.labelEn}`,
        level: "warning"
      };
    case "DONE_TRACKING":
      return {
        event: event.type,
        messageBn: `\u0986\u09AC\u09C7\u09A6\u09A8 \u099C\u09AE\u09BE \u09B9\u09AF\u09BC\u09C7\u099B\u09C7, \u099F\u09CD\u09B0\u09CD\u09AF\u09BE\u0995\u09BF\u0982 \u09A8\u09AE\u09CD\u09AC\u09B0 \u09B8\u0982\u09B0\u0995\u09CD\u09B7\u09A3 \u0995\u09B0\u09C7\u099B\u09BF: ${event.trackingNumber}`,
        messageEn: `Application submitted, tracking number saved: ${event.trackingNumber}`,
        level: "success"
      };
    case "SESSION_EXPIRED":
      return {
        event: event.type,
        messageBn: "\u09B8\u09C7\u09B6\u09A8\u09C7\u09B0 \u09AE\u09C7\u09AF\u09BC\u09BE\u09A6 \u09B6\u09C7\u09B7 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964 \u09A6\u09BF\u09B6\u09BE\u09B0\u09C0 \u09A5\u09C7\u0995\u09C7 \u0986\u09AC\u09BE\u09B0 \u09B6\u09C1\u09B0\u09C1 \u0995\u09B0\u09C1\u09A8\u0964",
        messageEn: "Fill session expired. Please restart from Dishari.",
        level: "error"
      };
    case "TAB_CLOSED":
      return {
        event: event.type,
        messageBn: "\u09B8\u09B0\u0995\u09BE\u09B0\u09BF \u09AA\u09CB\u09B0\u09CD\u099F\u09BE\u09B2\u09C7\u09B0 \u099F\u09CD\u09AF\u09BE\u09AC \u09AC\u09A8\u09CD\u09A7 \u09B9\u09AF\u09BC\u09C7 \u0997\u09C7\u099B\u09C7, \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09A5\u09BE\u09AE\u09BE\u09A8\u09CB \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964",
        messageEn: "Portal tab was closed; autofill stopped safely.",
        level: "error"
      };
  }
}

// src/maps/birth-registration.json
var birth_registration_default = {
  service: "birth-registration",
  env: "mock",
  entryUrls: {
    mock: "http://localhost:3000/mock/bdris/index.html",
    live: "https://bdris.gov.bd/br/application"
  },
  steps: [
    {
      id: "office",
      stepNumber: 1,
      titleBn: "\u09A0\u09BF\u0995\u09BE\u09A8\u09BE \u0993 \u0985\u09AB\u09BF\u09B8",
      titleEn: "Delivery Address & Office",
      detect: {
        selector: "#step-office.active",
        liveSelector: "TODO_SELECTOR",
        textIncludes: "\u09A8\u09BF\u09AC\u09A8\u09CD\u09A7\u09A8 \u0995\u09BE\u09B0\u09CD\u09AF\u09BE\u09B2\u09AF\u09BC"
      },
      fields: [
        {
          from: "office.division",
          selector: "#division",
          liveSelector: "TODO_SELECTOR",
          type: "select",
          labelBn: "\u09AC\u09BF\u09AD\u09BE\u0997",
          labelEn: "Division",
          valueMap: {
            \u09A2\u09BE\u0995\u09BE: "1",
            Dhaka: "1",
            \u099A\u099F\u09CD\u099F\u0997\u09CD\u09B0\u09BE\u09AE: "2",
            Chattogram: "2",
            \u09B0\u09BE\u099C\u09B6\u09BE\u09B9\u09C0: "3",
            Rajshahi: "3",
            \u0996\u09C1\u09B2\u09A8\u09BE: "4",
            Khulna: "4",
            \u09B8\u09BF\u09B2\u09C7\u099F: "5",
            Sylhet: "5"
          }
        },
        {
          from: "office.district",
          selector: "#district",
          liveSelector: "TODO_SELECTOR",
          type: "select",
          labelBn: "\u099C\u09C7\u09B2\u09BE",
          labelEn: "District",
          valueMap: {
            \u09A2\u09BE\u0995\u09BE: "101",
            Dhaka: "101",
            \u0997\u09BE\u099C\u09C0\u09AA\u09C1\u09B0: "102",
            Gazipur: "102",
            \u099A\u099F\u09CD\u099F\u0997\u09CD\u09B0\u09BE\u09AE: "201",
            \u09B0\u09BE\u099C\u09B6\u09BE\u09B9\u09C0: "301"
          }
        },
        {
          from: "office.upazila",
          selector: "#upazila",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u0989\u09AA\u099C\u09C7\u09B2\u09BE / \u09B8\u09BF\u099F\u09BF \u0995\u09B0\u09CD\u09AA\u09CB\u09B0\u09C7\u09B6\u09A8",
          labelEn: "Upazila / City Corporation"
        },
        {
          from: "office.officeName",
          selector: "#officeName",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09A8\u09BF\u09AC\u09A8\u09CD\u09A7\u0995 \u0995\u09BE\u09B0\u09CD\u09AF\u09BE\u09B2\u09AF\u09BC",
          labelEn: "Registrar Office"
        },
        {
          from: "office.deliveryAddress",
          selector: "#deliveryAddress",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09A1\u09C7\u09B2\u09BF\u09AD\u09BE\u09B0\u09BF\u09B0 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE",
          labelEn: "Delivery Address"
        }
      ],
      next: {
        selector: "#btnNextStep1",
        liveSelector: "TODO_SELECTOR",
        autoClick: true
      }
    },
    {
      id: "child",
      stepNumber: 2,
      titleBn: "\u09B6\u09BF\u09B6\u09C1\u09B0 \u09A4\u09A5\u09CD\u09AF",
      titleEn: "Child Details",
      detect: {
        selector: "#step-child.active",
        liveSelector: "TODO_SELECTOR",
        textIncludes: "\u09B6\u09BF\u09B6\u09C1\u09B0"
      },
      fields: [
        {
          from: "child.nameBn",
          selector: "#childNameBn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09B6\u09BF\u09B6\u09C1\u09B0 \u09A8\u09BE\u09AE (\u09AC\u09BE\u0982\u09B2\u09BE\u09AF\u09BC)",
          labelEn: "Child Name (Bangla)"
        },
        {
          from: "child.nameEn",
          selector: "#childNameEn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09B6\u09BF\u09B6\u09C1\u09B0 \u09A8\u09BE\u09AE (\u0987\u0982\u09B0\u09C7\u099C\u09BF\u09A4\u09C7)",
          labelEn: "Child Name (English)"
        },
        {
          from: "child.dob",
          selector: "#childDob",
          liveSelector: "TODO_SELECTOR",
          type: "date",
          format: "YYYY-MM-DD",
          labelBn: "\u099C\u09A8\u09CD\u09AE \u09A4\u09BE\u09B0\u09BF\u0996",
          labelEn: "Date of Birth"
        },
        {
          from: "child.gender",
          selector: "input[name='childGender']",
          liveSelector: "TODO_SELECTOR",
          type: "radio",
          labelBn: "\u09B2\u09BF\u0999\u09CD\u0997",
          labelEn: "Gender",
          valueMap: {
            \u09AA\u09C1\u09B0\u09C1\u09B7: "M",
            Male: "M",
            M: "M",
            \u09A8\u09BE\u09B0\u09C0: "F",
            Female: "F",
            F: "F"
          }
        },
        {
          from: "child.birthCountry",
          selector: "#birthCountry",
          liveSelector: "TODO_SELECTOR",
          type: "select",
          labelBn: "\u099C\u09A8\u09CD\u09AE\u09B8\u09CD\u09A5\u09BE\u09A8 (\u09A6\u09C7\u09B6)",
          labelEn: "Birth Country",
          valueMap: {
            \u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6: "BD",
            Bangladesh: "BD",
            BD: "BD"
          }
        },
        {
          from: "child.birthOrder",
          selector: "#birthOrder",
          liveSelector: "TODO_SELECTOR",
          type: "select",
          labelBn: "\u09B8\u09A8\u09CD\u09A4\u09BE\u09A8\u09C7\u09B0 \u0995\u09CD\u09B0\u09AE",
          labelEn: "Birth Order"
        },
        {
          from: "child.addressBn",
          selector: "#childAddressBn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09B8\u09CD\u09A5\u09BE\u09AF\u09BC\u09C0 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE (\u09AC\u09BE\u0982\u09B2\u09BE\u09AF\u09BC)",
          labelEn: "Permanent Address (Bangla)"
        },
        {
          from: "child.addressEn",
          selector: "#childAddressEn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09B8\u09CD\u09A5\u09BE\u09AF\u09BC\u09C0 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE (\u0987\u0982\u09B0\u09C7\u099C\u09BF\u09A4\u09C7)",
          labelEn: "Permanent Address (English)"
        }
      ],
      next: {
        selector: "#btnNextStep2",
        liveSelector: "TODO_SELECTOR",
        autoClick: true
      }
    },
    {
      id: "parents",
      stepNumber: 3,
      titleBn: "\u09AE\u09BE\u09A4\u09BE-\u09AA\u09BF\u09A4\u09BE\u09B0 \u09A4\u09A5\u09CD\u09AF",
      titleEn: "Parents Details",
      detect: {
        selector: "#step-parents.active",
        liveSelector: "TODO_SELECTOR",
        textIncludes: "\u09AA\u09BF\u09A4\u09BE \u0993 \u09AE\u09BE\u09A4\u09BE\u09B0 \u09A4\u09A5\u09CD\u09AF"
      },
      fields: [
        {
          from: "father.nameBn",
          selector: "#fatherNameBn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09AA\u09BF\u09A4\u09BE\u09B0 \u09A8\u09BE\u09AE (\u09AC\u09BE\u0982\u09B2\u09BE\u09AF\u09BC)",
          labelEn: "Father Name (Bangla)"
        },
        {
          from: "father.nameEn",
          selector: "#fatherNameEn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09AA\u09BF\u09A4\u09BE\u09B0 \u09A8\u09BE\u09AE (\u0987\u0982\u09B0\u09C7\u099C\u09BF\u09A4\u09C7)",
          labelEn: "Father Name (English)"
        },
        {
          from: "father.nid",
          selector: "#fatherNid",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09AA\u09BF\u09A4\u09BE\u09B0 \u098F\u09A8\u0986\u0987\u09A1\u09BF / \u099C\u09A8\u09CD\u09AE \u09A8\u09BF\u09AC\u09A8\u09CD\u09A7\u09A8",
          labelEn: "Father NID / BRN"
        },
        {
          from: "father.nationality",
          selector: "#fatherNationality",
          liveSelector: "TODO_SELECTOR",
          type: "select",
          labelBn: "\u09AA\u09BF\u09A4\u09BE\u09B0 \u099C\u09BE\u09A4\u09C0\u09AF\u09BC\u09A4\u09BE",
          labelEn: "Father Nationality",
          valueMap: {
            \u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6\u09C0: "1",
            Bangladeshi: "1"
          }
        },
        {
          from: "mother.nameBn",
          selector: "#motherNameBn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09AE\u09BE\u09A4\u09BE\u09B0 \u09A8\u09BE\u09AE (\u09AC\u09BE\u0982\u09B2\u09BE\u09AF\u09BC)",
          labelEn: "Mother Name (Bangla)"
        },
        {
          from: "mother.nameEn",
          selector: "#motherNameEn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09AE\u09BE\u09A4\u09BE\u09B0 \u09A8\u09BE\u09AE (\u0987\u0982\u09B0\u09C7\u099C\u09BF\u09A4\u09C7)",
          labelEn: "Mother Name (English)"
        },
        {
          from: "mother.nid",
          selector: "#motherNid",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09AE\u09BE\u09A4\u09BE\u09B0 \u098F\u09A8\u0986\u0987\u09A1\u09BF / \u099C\u09A8\u09CD\u09AE \u09A8\u09BF\u09AC\u09A8\u09CD\u09A7\u09A8",
          labelEn: "Mother NID / BRN"
        },
        {
          from: "mother.nationality",
          selector: "#motherNationality",
          liveSelector: "TODO_SELECTOR",
          type: "select",
          labelBn: "\u09AE\u09BE\u09A4\u09BE\u09B0 \u099C\u09BE\u09A4\u09C0\u09AF\u09BC\u09A4\u09BE",
          labelEn: "Mother Nationality",
          valueMap: {
            \u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6\u09C0: "1",
            Bangladeshi: "1"
          }
        }
      ],
      next: {
        selector: "#btnNextStep3",
        liveSelector: "TODO_SELECTOR",
        autoClick: true
      }
    },
    {
      id: "documents",
      stepNumber: 4,
      titleBn: "\u0995\u09BE\u0997\u099C\u09AA\u09A4\u09CD\u09B0 \u0993 \u0995\u09CD\u09AF\u09BE\u09AA\u099A\u09BE",
      titleEn: "Documents & CAPTCHA",
      detect: {
        selector: "#step-documents.active",
        liveSelector: "TODO_SELECTOR",
        textIncludes: "\u0995\u09BE\u0997\u099C\u09AA\u09A4\u09CD\u09B0 \u09B8\u0982\u09AF\u09C1\u0995\u09CD\u09A4\u09BF"
      },
      fields: [
        {
          from: "documents.hospital_certificate",
          selector: "#hospitalCertUpload",
          liveSelector: "TODO_SELECTOR",
          type: "file",
          labelBn: "\u09B9\u09BE\u09B8\u09AA\u09BE\u09A4\u09BE\u09B2\u09C7\u09B0 \u099C\u09A8\u09CD\u09AE \u09B8\u09A8\u09A6",
          labelEn: "Hospital Birth Certificate"
        }
      ],
      next: {
        selector: "#btnNextStep4",
        liveSelector: "TODO_SELECTOR",
        autoClick: false
      }
    }
  ],
  checkpoints: [
    {
      type: "captcha",
      detect: {
        selectors: ["#step-documents.active #captchaSection", "#step-documents.active #captchaImage"],
        liveSelector: "TODO_SELECTOR"
      }
    },
    {
      type: "review_submit",
      detect: {
        selector: "#step-review.active #btnFinalSubmit",
        liveSelector: "TODO_SELECTOR"
      }
    }
  ],
  success: {
    detectSelector: "#step-confirmation.active #trackingNumber",
    liveDetectSelector: "TODO_SELECTOR",
    trackingRegex: "BDRIS-\\d{4}-\\d{6}"
  }
};

// src/maps/registry.ts
var SERVICE_MAP_REGISTRY = {
  "birth-registration": birth_registration_default
};
function getServiceMap(serviceSlug) {
  if (typeof serviceSlug !== "string") return null;
  const key = serviceSlug.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(SERVICE_MAP_REGISTRY, key) ? SERVICE_MAP_REGISTRY[key] : null;
}

// src/lib/security.ts
var ALLOWED_WEB_ORIGINS = /* @__PURE__ */ new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://dishari.gov.bd",
  "https://www.dishari.gov.bd"
]);
var ALLOWED_API_ORIGINS = /* @__PURE__ */ new Set([
  "http://localhost:5000",
  "http://127.0.0.1:5000",
  "https://api.dishari.gov.bd"
]);
var DEFAULT_API_BASE_URL = "http://localhost:5000/api";
var ALLOWED_PORTAL_ORIGINS_BY_SERVICE = {
  "birth-registration": /* @__PURE__ */ new Set([
    "https://bdris.gov.bd",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
  ])
};
function getOriginFromUrl(url) {
  if (typeof url !== "string" || !url.trim()) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
function isAllowedWebOrigin(urlOrOrigin) {
  const origin = getOriginFromUrl(urlOrOrigin);
  return origin !== null && ALLOWED_WEB_ORIGINS.has(origin);
}
function isAllowedPortalOrigin(serviceSlug, urlOrOrigin) {
  const origin = getOriginFromUrl(urlOrOrigin);
  if (!origin) return false;
  const allowed = ALLOWED_PORTAL_ORIGINS_BY_SERVICE[serviceSlug];
  return Boolean(allowed && allowed.has(origin));
}
function validateApiBaseUrl(rawUrl) {
  if (rawUrl === void 0 || rawUrl === null || rawUrl === "") {
    return DEFAULT_API_BASE_URL;
  }
  if (typeof rawUrl !== "string") return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (!ALLOWED_API_ORIGINS.has(parsed.origin)) {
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
    if (!ALLOWED_API_ORIGINS.has(parsed.origin)) {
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
      plan: obj.plan
    }
  };
}
function validateSenderForMessage(messageType, sender, context) {
  if (!sender || sender.id !== context.runtimeId) {
    return { allowed: false, reason: "Untrusted sender extension ID" };
  }
  const isExtensionUi = !sender.tab && typeof sender.url === "string" && sender.url.startsWith(context.extensionBaseUrl);
  switch (messageType) {
    case "GET_STATE":
      if (isExtensionUi) return { allowed: true };
      return { allowed: false, reason: "GET_STATE restricted to extension UI" };
    case "STOP_RUN":
    case "DUMP_ACTIVE_TAB_FIELDS":
      if (isExtensionUi) return { allowed: true };
      return { allowed: false, reason: `${messageType} restricted to extension UI` };
    case "START_FILL": {
      if (!sender.tab) {
        return { allowed: false, reason: "START_FILL must originate from an allowlisted web tab" };
      }
      const senderUrl = sender.url || sender.tab.url || sender.origin;
      if (!isAllowedWebOrigin(senderUrl)) {
        return { allowed: false, reason: "START_FILL origin is not allowlisted" };
      }
      return { allowed: true };
    }
    case "GET_ACTIVE_PLAN":
    case "RUNNER_LOG_EVENT":
    case "RUNNER_READY": {
      if (context.targetTabId === void 0 || sender.tab?.id !== context.targetTabId) {
        return { allowed: false, reason: "Sender tab does not match active target tab" };
      }
      const senderUrl = sender.url || sender.tab?.url || sender.origin;
      if (!context.activeServiceSlug || !isAllowedPortalOrigin(context.activeServiceSlug, senderUrl)) {
        return { allowed: false, reason: "Sender portal origin is not allowlisted for active service" };
      }
      return { allowed: true };
    }
    default:
      return { allowed: false, reason: "Unknown or disallowed message type" };
  }
}

// src/background/index.ts
var SESSION_STATE_KEY = "dishari_run_state";
var SESSION_TOKEN_KEY = "dishari_fill_token";
var SESSION_PLAN_KEY = "dishari_fill_plan";
var SESSION_TAB_KEY = "dishari_target_tab_id";
var SESSION_API_KEY = "dishari_api_base";
var SESSION_TTL_ALARM = "dishari_session_expiry";
var SESSION_TTL_MINUTES = 15;
var INITIAL_STATE = {
  status: "idle",
  serviceSlug: null,
  taskId: null,
  currentStepIndex: 0,
  totalSteps: 0,
  stepLabelBn: "",
  checkpointMessageBn: null,
  trackingNumber: null,
  filledCount: 0,
  totalFieldCount: 0,
  timeline: []
};
async function getState() {
  const res = await chrome.storage.session.get(SESSION_STATE_KEY);
  return res[SESSION_STATE_KEY] ?? { ...INITIAL_STATE };
}
async function setState(next) {
  await chrome.storage.session.set({ [SESSION_STATE_KEY]: next });
  chrome.runtime.sendMessage({ type: "STATE_UPDATED", state: next }).catch(() => {
  });
}
async function clearSensitiveSessionData() {
  await chrome.alarms.clear(SESSION_TTL_ALARM).catch(() => {
  });
  await chrome.storage.session.remove([
    SESSION_TOKEN_KEY,
    SESSION_PLAN_KEY,
    SESSION_TAB_KEY,
    SESSION_API_KEY
  ]);
}
async function appendTimeline(entry, patch = {}) {
  const prev = await getState();
  const fullEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  const next = {
    ...prev,
    ...patch,
    timeline: [...prev.timeline.slice(-60), fullEntry]
  };
  await setState(next);
  return next;
}
chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {
});
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const stored = await chrome.storage.session.get(SESSION_TAB_KEY);
  if (stored[SESSION_TAB_KEY] === tabId) {
    await clearSensitiveSessionData();
    const narrated = narrateEvent({ type: "TAB_CLOSED" });
    await appendTimeline(
      {
        event: "TAB_CLOSED",
        messageBn: narrated.messageBn,
        messageEn: narrated.messageEn,
        level: narrated.level
      },
      { status: "stopped", checkpointMessageBn: null }
    );
  }
});
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (!changeInfo.url) return;
  const stored = await chrome.storage.session.get([SESSION_TAB_KEY, SESSION_STATE_KEY]);
  const targetTabId = stored[SESSION_TAB_KEY];
  const state = stored[SESSION_STATE_KEY];
  if (targetTabId === tabId && state?.serviceSlug && state.status !== "idle" && state.status !== "completed") {
    if (!isAllowedPortalOrigin(state.serviceSlug, changeInfo.url)) {
      await clearSensitiveSessionData();
      await appendTimeline(
        {
          event: "ORIGIN_CHANGED",
          messageBn: "\u0985\u09A8\u09A8\u09C1\u09AE\u09CB\u09A6\u09BF\u09A4 \u0993\u09AF\u09BC\u09C7\u09AC\u09B8\u09BE\u0987\u099F\u09C7 \u099A\u09B2\u09C7 \u09AF\u09BE\u0993\u09AF\u09BC\u09BE\u09AF\u09BC \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u099F\u09CB\u0995\u09C7\u09A8 \u0993 \u09A4\u09A5\u09CD\u09AF \u09AE\u09C1\u099B\u09C7 \u09AB\u09C7\u09B2\u09BE \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964",
          messageEn: "Cleared autofill token and data after navigating away from the allowed portal.",
          level: "warning"
        },
        { status: "stopped", checkpointMessageBn: null }
      );
    }
  }
});
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== SESSION_TTL_ALARM) return;
  const state = await getState();
  await clearSensitiveSessionData();
  if (state.status !== "idle" && state.status !== "completed" && state.status !== "stopped") {
    const narrated = narrateEvent({ type: "SESSION_EXPIRED" });
    await appendTimeline(
      {
        event: "SESSION_EXPIRED",
        messageBn: narrated.messageBn,
        messageEn: narrated.messageEn,
        level: narrated.level
      },
      { status: "stopped", checkpointMessageBn: null }
    );
  }
});
async function beginFillSession(serviceSlug, taskId, fillToken, plan, windowId, apiBaseUrl) {
  const fieldMap = getServiceMap(serviceSlug);
  if (!fieldMap) {
    throw new Error(`Unsupported autofill service: ${serviceSlug}`);
  }
  const validatedApi = validateApiBaseUrl(apiBaseUrl);
  if (!validatedApi) {
    throw new Error("Disallowed API base URL");
  }
  const envKey = fieldMap.env === "live" ? "live" : "mock";
  const entryUrl = fieldMap.entryUrls[envKey];
  if (!entryUrl || !isAllowedPortalOrigin(serviceSlug, entryUrl)) {
    throw new Error("Disallowed portal entry URL");
  }
  await clearSensitiveSessionData();
  const tab = await chrome.tabs.create({ url: entryUrl, active: true });
  if (tab.id === void 0) {
    throw new Error("Failed to open portal tab");
  }
  await chrome.storage.session.set({
    [SESSION_TOKEN_KEY]: fillToken,
    [SESSION_PLAN_KEY]: plan,
    [SESSION_TAB_KEY]: tab.id,
    [SESSION_API_KEY]: validatedApi
  });
  await chrome.alarms.create(SESSION_TTL_ALARM, { delayInMinutes: SESSION_TTL_MINUTES });
  if (windowId !== void 0) {
    chrome.sidePanel?.open?.({ windowId }).catch(() => {
    });
  }
  const totalFields = fieldMap.steps.reduce((acc, s) => acc + s.fields.length, 0);
  const next = {
    status: "starting",
    serviceSlug,
    taskId,
    currentStepIndex: 0,
    totalSteps: fieldMap.steps.length,
    stepLabelBn: fieldMap.steps[0]?.titleBn ?? "",
    checkpointMessageBn: null,
    trackingNumber: null,
    filledCount: 0,
    totalFieldCount: totalFields,
    timeline: [
      {
        id: `${Date.now()}-start`,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        event: "SESSION_STARTED",
        messageBn: `${fieldMap.steps[0]?.titleBn ?? fieldMap.service} \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09B6\u09C1\u09B0\u09C1 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964`,
        messageEn: `Started autofill for ${fieldMap.service}.`,
        level: "info"
      }
    ]
  };
  await setState(next);
}
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  ;
  (async () => {
    const stored = await chrome.storage.session.get([SESSION_TAB_KEY, SESSION_STATE_KEY]);
    const targetTabId = stored[SESSION_TAB_KEY];
    const activeState = stored[SESSION_STATE_KEY];
    const senderCheck = validateSenderForMessage(message?.type, sender, {
      runtimeId: chrome.runtime.id,
      extensionBaseUrl: chrome.runtime.getURL(""),
      targetTabId,
      activeServiceSlug: activeState?.serviceSlug ?? null
    });
    if (!senderCheck.allowed) {
      sendResponse({ ok: false, error: senderCheck.reason });
      return;
    }
    if (message.type === "GET_STATE") {
      const state = await getState();
      sendResponse({ ok: true, state });
      return;
    }
    if (message.type === "STOP_RUN") {
      await clearSensitiveSessionData();
      await appendTimeline(
        {
          event: "STOP_RUN",
          messageBn: "\u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09BE \u09B9\u09AF\u09BC\u09C7\u099B\u09C7 \u098F\u09AC\u0982 \u099F\u09CB\u0995\u09C7\u09A8 \u09AE\u09C1\u099B\u09C7 \u09AB\u09C7\u09B2\u09BE \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964",
          messageEn: "Autofill stopped and token cleared.",
          level: "warning"
        },
        { status: "stopped", checkpointMessageBn: null }
      );
      sendResponse({ ok: true });
      return;
    }
    if (message.type === "START_FILL") {
      const validated = validateStartFillPayload(message.payload);
      if (!validated.ok) {
        sendResponse({ ok: false, error: validated.error });
        return;
      }
      try {
        await beginFillSession(
          validated.payload.serviceSlug,
          validated.payload.taskId,
          validated.payload.fillToken,
          validated.payload.plan,
          sender.tab?.windowId,
          validated.payload.apiBaseUrl
        );
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : "Start failed" });
      }
      return;
    }
    if (message.type === "GET_ACTIVE_PLAN") {
      const res = await chrome.storage.session.get([SESSION_PLAN_KEY, SESSION_STATE_KEY]);
      const state = res[SESSION_STATE_KEY];
      const plan = res[SESSION_PLAN_KEY];
      const active = Boolean(plan) && Boolean(state) && state.status !== "idle" && state.status !== "stopped" && state.status !== "completed" && state.status !== "error";
      sendResponse({ ok: true, active, plan: active ? plan : null, state });
      return;
    }
    if (message.type === "RUNNER_LOG_EVENT") {
      const { entry, patch } = message;
      const next = await appendTimeline(entry, patch ?? {});
      if (next.taskId) {
        const sessionData = await chrome.storage.session.get([SESSION_TOKEN_KEY, SESSION_API_KEY]);
        const token = sessionData[SESSION_TOKEN_KEY];
        const rawApiBase = sessionData[SESSION_API_KEY];
        const apiBase = validateApiBaseUrl(rawApiBase);
        if (token && apiBase) {
          try {
            const backendStatus = next.status === "waiting_captcha" || next.status === "waiting_otp" || next.status === "waiting_payment" ? "waiting_user" : next.status === "stopped" ? "cancelled" : next.status;
            const checkpoint = next.status === "waiting_captcha" ? "captcha" : next.status === "waiting_otp" ? "otp" : next.status === "waiting_payment" ? "payment" : null;
            await fetch(`${apiBase}/fill-sessions/${encodeURIComponent(next.taskId)}/events`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify({
                step: next.currentStepIndex,
                status: backendStatus,
                checkpoint,
                trackingNumber: next.trackingNumber,
                messageBn: entry.messageBn,
                messageEn: entry.messageEn,
                filledCount: next.filledCount,
                totalCount: next.totalFieldCount
              })
            });
          } catch {
          }
        }
      }
      if (next.status === "completed" || next.status === "stopped" || next.status === "error") {
        await clearSensitiveSessionData();
      }
      sendResponse({ ok: true });
      return;
    }
    if (message.type === "RUNNER_READY") {
      sendResponse({ ok: true });
      return;
    }
    sendResponse({ ok: false, error: "Unsupported message type" });
  })();
  return true;
});
//# sourceMappingURL=background.js.map
