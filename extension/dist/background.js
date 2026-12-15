var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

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
        liveSelector: "#signup-step-1.active",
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
        liveSelector: "#brOfficeSelectionNextBtn",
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
  neverClick: ["#btnFinalSubmit", "button[type='submit']", "input[type='submit']"],
  success: {
    detectSelector: "#step-confirmation.active #trackingNumber",
    liveDetectSelector: "TODO_SELECTOR",
    trackingRegex: "BDRIS-\\d{4}-\\d{6}"
  }
};

// src/maps/nid-correction.json
var nid_correction_default = {
  service: "nid-correction",
  env: "mock",
  entryUrls: {
    mock: "http://localhost:3000/mock/nid/index.html",
    live: "https://services.nidw.gov.bd"
  },
  steps: [
    {
      id: "dashboard",
      stepNumber: 1,
      phase: "before_form",
      requiresLogin: true,
      titleBn: "\u09A1\u09CD\u09AF\u09BE\u09B6\u09AC\u09CB\u09B0\u09CD\u09A1 \u09A5\u09C7\u0995\u09C7 \u09B8\u0982\u09B6\u09CB\u09A7\u09A8 \u09AB\u09B0\u09CD\u09AE",
      titleEn: "Navigate to Correction Form",
      detect: {
        selector: "#nid-dashboard",
        liveSelector: "TODO_SELECTOR"
      },
      clickSelector: "#btn-go-correction",
      liveClickSelector: "TODO_SELECTOR",
      clickTextIncludes: "\u09A4\u09A5\u09CD\u09AF \u09B8\u0982\u09B6\u09CB\u09A7\u09A8",
      fields: []
    },
    {
      id: "correction",
      stepNumber: 2,
      phase: "form",
      requiresLogin: true,
      titleBn: "\u09A4\u09A5\u09CD\u09AF \u09B8\u0982\u09B6\u09CB\u09A7\u09A8",
      titleEn: "Edit Information",
      detect: {
        selector: "#nid-correction-form",
        liveSelector: "TODO_SELECTOR",
        textIncludes: "\u09A4\u09A5\u09CD\u09AF \u09B8\u0982\u09B6\u09CB\u09A7\u09A8"
      },
      fields: [
        {
          from: "new.nameBn",
          optionalKey: "name",
          enableSelector: "#chk-name",
          liveEnableSelector: "TODO_SELECTOR",
          selector: "#newNameBn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09A8\u09A4\u09C1\u09A8 \u09A8\u09BE\u09AE (\u09AC\u09BE\u0982\u09B2\u09BE\u09AF\u09BC)",
          labelEn: "New Name (Bangla)"
        },
        {
          from: "new.nameEn",
          optionalKey: "name",
          enableSelector: "#chk-name",
          liveEnableSelector: "TODO_SELECTOR",
          selector: "#newNameEn",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09A8\u09A4\u09C1\u09A8 \u09A8\u09BE\u09AE (\u0987\u0982\u09B0\u09C7\u099C\u09BF\u09A4\u09C7)",
          labelEn: "New Name (English)"
        },
        {
          from: "new.fatherName",
          optionalKey: "father_name",
          enableSelector: "#chk-father_name",
          liveEnableSelector: "TODO_SELECTOR",
          selector: "#newFatherName",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09AA\u09BF\u09A4\u09BE\u09B0 \u09B8\u09A0\u09BF\u0995 \u09A8\u09BE\u09AE",
          labelEn: "Correct Father's Name"
        },
        {
          from: "new.motherName",
          optionalKey: "mother_name",
          enableSelector: "#chk-mother_name",
          liveEnableSelector: "TODO_SELECTOR",
          selector: "#newMotherName",
          liveSelector: "TODO_SELECTOR",
          type: "text",
          labelBn: "\u09AE\u09BE\u09A4\u09BE\u09B0 \u09B8\u09A0\u09BF\u0995 \u09A8\u09BE\u09AE",
          labelEn: "Correct Mother's Name"
        },
        {
          from: "new.dob",
          optionalKey: "dob",
          enableSelector: "#chk-dob",
          liveEnableSelector: "TODO_SELECTOR",
          selector: "#newDob",
          liveSelector: "TODO_SELECTOR",
          type: "date",
          labelBn: "\u09B8\u09A0\u09BF\u0995 \u099C\u09A8\u09CD\u09AE \u09A4\u09BE\u09B0\u09BF\u0996",
          labelEn: "Correct Date of Birth",
          format: "YYYY-MM-DD"
        },
        {
          from: "new.bloodGroup",
          optionalKey: "blood_group",
          enableSelector: "#chk-blood_group",
          liveEnableSelector: "TODO_SELECTOR",
          selector: "#newBloodGroup",
          liveSelector: "TODO_SELECTOR",
          type: "select",
          labelBn: "\u09B8\u09A0\u09BF\u0995 \u09B0\u0995\u09CD\u09A4\u09C7\u09B0 \u0997\u09CD\u09B0\u09C1\u09AA",
          labelEn: "Correct Blood Group"
        },
        {
          from: "new.address",
          optionalKey: "address",
          enableSelector: "#chk-address",
          liveEnableSelector: "TODO_SELECTOR",
          selector: "#newAddress",
          liveSelector: "TODO_SELECTOR",
          type: "textarea",
          labelBn: "\u09A8\u09A4\u09C1\u09A8 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE",
          labelEn: "New Address"
        }
      ],
      next: {
        selector: "#btn-next-docs",
        liveSelector: "TODO_SELECTOR",
        autoClick: true
      }
    },
    {
      id: "documents",
      stepNumber: 3,
      phase: "form",
      requiresLogin: true,
      titleBn: "\u0995\u09BE\u0997\u099C\u09AA\u09A4\u09CD\u09B0 \u0986\u09AA\u09B2\u09CB\u09A1",
      titleEn: "Upload Documents",
      detect: {
        selector: "#nid-documents-step",
        liveSelector: "TODO_SELECTOR"
      },
      fields: [
        {
          from: "documents.supporting_doc",
          selector: "#supportingDocFile",
          liveSelector: "TODO_SELECTOR",
          type: "file",
          labelBn: "\u09B8\u09B9\u09BE\u09AF\u09BC\u0995 \u09AA\u09CD\u09B0\u09AE\u09BE\u09A3\u09AA\u09A4\u09CD\u09B0",
          labelEn: "Supporting Document"
        }
      ],
      next: {
        selector: "#btn-next-fee",
        liveSelector: "TODO_SELECTOR",
        autoClick: true
      }
    },
    {
      id: "review",
      stepNumber: 4,
      phase: "form",
      requiresLogin: true,
      final: true,
      titleBn: "\u09AB\u09BF \u0993 \u099A\u09C2\u09A1\u09BC\u09BE\u09A8\u09CD\u09A4 \u09AA\u09B0\u09CD\u09AF\u09BE\u09B2\u09CB\u099A\u09A8\u09BE",
      titleEn: "Fee & Review",
      detect: {
        selector: "#nid-review-step",
        liveSelector: "TODO_SELECTOR"
      },
      fields: []
    }
  ],
  checkpoints: [
    {
      type: "login",
      detect: {
        selector: "#nid-login-form",
        liveSelector: "TODO_SELECTOR"
      }
    },
    {
      type: "otp",
      detect: {
        selector: "#nid-otp-form",
        liveSelector: "TODO_SELECTOR"
      }
    },
    {
      type: "face_verification",
      detect: {
        selector: "#nid-face-verify",
        liveSelector: "TODO_SELECTOR",
        textIncludes: "NID Wallet"
      }
    },
    {
      type: "payment",
      detect: {
        selector: "#nid-fee-step",
        liveSelector: "TODO_SELECTOR"
      }
    },
    {
      type: "review_submit",
      detect: {
        selector: "#btn-final-submit",
        liveSelector: "TODO_SELECTOR"
      }
    }
  ],
  neverClick: ["#btn-final-submit", "#btn-pay-fee", "button[type='submit']", "input[type='submit']"],
  success: {
    detectSelector: "#nid-confirmation",
    liveDetectSelector: "TODO_SELECTOR",
    trackingRegex: "NID-[0-9]{4}-[0-9]{4,8}"
  }
};

// ../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// ../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// ../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json = JSON.stringify(obj, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// ../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// ../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// ../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// ../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// ../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: (arg) => ZodString.create({ ...arg, coerce: true }),
  number: (arg) => ZodNumber.create({ ...arg, coerce: true }),
  boolean: (arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  }),
  bigint: (arg) => ZodBigInt.create({ ...arg, coerce: true }),
  date: (arg) => ZodDate.create({ ...arg, coerce: true })
};
var NEVER = INVALID;

// src/maps/schema.ts
var FieldSchema = external_exports.object({
  from: external_exports.string(),
  selector: external_exports.string(),
  liveSelector: external_exports.string().optional(),
  type: external_exports.enum(["text", "textarea", "select", "radio", "checkbox", "date", "file"]),
  labelBn: external_exports.string(),
  labelEn: external_exports.string(),
  format: external_exports.enum(["YYYY-MM-DD", "DD/MM/YYYY", "DD-MM-YYYY"]).optional(),
  valueMap: external_exports.record(external_exports.string()).optional(),
  optionalKey: external_exports.string().optional(),
  enableSelector: external_exports.string().optional(),
  liveEnableSelector: external_exports.string().optional()
});
var StepDetectSchema = external_exports.object({
  urlIncludes: external_exports.string().optional(),
  selector: external_exports.string().optional(),
  liveSelector: external_exports.string().optional(),
  textIncludes: external_exports.string().optional()
});
var StepSchema = external_exports.object({
  id: external_exports.string(),
  stepNumber: external_exports.number().int().positive(),
  phase: external_exports.enum(["before_form", "form"]).optional(),
  requiresLogin: external_exports.boolean().optional(),
  final: external_exports.boolean().optional(),
  clickSelector: external_exports.string().optional(),
  liveClickSelector: external_exports.string().optional(),
  clickTextIncludes: external_exports.string().optional(),
  titleBn: external_exports.string(),
  titleEn: external_exports.string(),
  detect: StepDetectSchema,
  fields: external_exports.array(FieldSchema),
  next: external_exports.object({
    selector: external_exports.string(),
    liveSelector: external_exports.string().optional(),
    autoClick: external_exports.boolean().default(true)
  }).optional()
});
var CheckpointSchema = external_exports.object({
  type: external_exports.enum(["login", "face_verification", "captcha", "otp", "payment", "review_submit"]),
  detect: external_exports.object({
    selectors: external_exports.array(external_exports.string()).optional(),
    selector: external_exports.string().optional(),
    liveSelector: external_exports.string().optional(),
    textIncludes: external_exports.string().optional()
  })
});
var FormFieldMapSchema = external_exports.object({
  service: external_exports.string(),
  env: external_exports.enum(["mock", "live"]),
  entryUrls: external_exports.object({
    mock: external_exports.string().url(),
    live: external_exports.string().url()
  }),
  steps: external_exports.array(StepSchema),
  checkpoints: external_exports.array(CheckpointSchema),
  neverClick: external_exports.array(external_exports.string()).optional(),
  success: external_exports.object({
    detectSelector: external_exports.string(),
    liveDetectSelector: external_exports.string().optional(),
    trackingRegex: external_exports.string()
  })
});

// src/maps/index.ts
var MAPS = {
  "birth-registration": FormFieldMapSchema.parse(birth_registration_default),
  "nid-correction": FormFieldMapSchema.parse(nid_correction_default)
};
function getMap(slug) {
  if (!slug) return null;
  return MAPS[slug] ?? null;
}
function inferServiceSlugFromUrl(url) {
  const lower = url.toLowerCase();
  if (lower.includes("nidw.gov.bd") || lower.includes("/mock/nid")) {
    return "nid-correction";
  }
  if (lower.includes("bdris.gov.bd") || lower.includes("/mock/bdris")) {
    return "birth-registration";
  }
  return null;
}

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
    case "CHECKPOINT_LOGIN":
      return {
        event: event.type,
        messageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09AE\u09BF\u09B6\u09A8\u09C7\u09B0 \u09B8\u09BE\u0987\u099F\u09C7 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8 (\u098F\u09A8\u0986\u0987\u09A1\u09BF, \u099C\u09A8\u09CD\u09AE \u09A4\u09BE\u09B0\u09BF\u0996, \u09AA\u09BE\u09B8\u0993\u09AF\u09BC\u09BE\u09B0\u09CD\u09A1, \u0993\u099F\u09BF\u09AA\u09BF \u0993 \u09AB\u09C7\u09B8 \u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8)\u0964 \u09B6\u09C7\u09B7 \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964",
        messageEn: "Your turn: Please log in on the EC portal. I will resume automatically once logged in.",
        level: "warning"
      };
    case "CHECKPOINT_FACE_VERIFICATION":
      return {
        event: event.type,
        messageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: NID Wallet \u0985\u09CD\u09AF\u09BE\u09AA\u09C7 \u09AB\u09C7\u09B8 \u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u0995\u09B0\u09C1\u09A8\u0964 \u09B6\u09C7\u09B7 \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964",
        messageEn: "Your turn: Please complete NID Wallet face verification. I will resume automatically.",
        level: "warning"
      };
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
    case "BLOCKED_CLICK":
      return {
        event: event.type,
        messageBn: `\u09A8\u09BF\u09B0\u09BE\u09AA\u09A4\u09CD\u09A4\u09BE\u09B0 \u0995\u09BE\u09B0\u09A3\u09C7 \u09B8\u09CD\u09AC\u09AF\u09BC\u0982\u0995\u09CD\u09B0\u09BF\u09AF\u09BC \u0995\u09CD\u09B2\u09BF\u0995 \u09A5\u09BE\u09AE\u09BE\u09A8\u09CB \u09B9\u09AF\u09BC\u09C7\u099B\u09C7 (${event.reasonCode})\u0964`,
        messageEn: `Blocked unsafe click (${event.reasonCode}).`,
        level: "warning"
      };
    case "ERROR_OCCURRED":
      return {
        event: event.type,
        messageBn: event.messageBn,
        messageEn: event.messageEn || "An error occurred during autofill.",
        level: "error"
      };
  }
}

// src/lib/redact.ts
function containsSensitiveIdNumber(text) {
  if (!text) return false;
  const asciiMatch = /(?:^|\D)(?:\d{10}|\d{13}|\d{17})(?:\D|$)/.test(text);
  const banglaMatch = /(?:^|[^\u09E6-\u09EF])(?:[\u09E6-\u09EF]{10}|[\u09E6-\u09EF]{13}|[\u09E6-\u09EF]{17})(?:[^\u09E6-\u09EF]|$)/.test(
    text
  );
  return asciiMatch || banglaMatch;
}

// src/lib/security.ts
var ALLOWED_API_ORIGINS = /* @__PURE__ */ new Set([
  "http://localhost:5000",
  "http://127.0.0.1:5000",
  "https://dishari-website.onrender.com",
  "https://api.dishari.gov.bd"
]);
var DEFAULT_API_BASE_URL = "https://dishari-website.onrender.com/api";
var ALLOWED_PORTAL_ORIGINS_BY_SERVICE = {
  "birth-registration": /* @__PURE__ */ new Set([
    "https://bdris.gov.bd",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
  ]),
  "nid-correction": /* @__PURE__ */ new Set([
    "https://services.nidw.gov.bd",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
  ]),
  "ssc-hsc-marksheet": /* @__PURE__ */ new Set([
    "https://www.educationboardresults.gov.bd",
    "https://educationboardresults.gov.bd",
    "http://www.educationboardresults.gov.bd",
    "http://educationboardresults.gov.bd",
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

// src/background/index.ts
var SESSION_STATE_KEY = "dishari_run_state";
var SESSION_TOKEN_KEY = "dishari_fill_token";
var SESSION_PLAN_KEY = "dishari_fill_plan";
var SESSION_TAB_KEY = "dishari_target_tab_id";
var SESSION_API_KEY = "dishari_api_base";
var SESSION_PROGRESS_KEY = "dishari_runner_progress";
var SESSION_EXT_TOKEN_KEY = "dishari_ext_token";
var SESSION_EXT_USER_KEY = "dishari_ext_user";
var SESSION_EXT_API_KEY = "dishari_ext_api_base";
var MAX_TIMELINE_ENTRIES = 50;
var MAX_FILE_BYTES = 5 * 1024 * 1024;
var INITIAL_STATE = {
  runId: null,
  mode: "tab",
  claimedFrameId: null,
  status: "idle",
  serviceSlug: null,
  taskId: null,
  currentStepIndex: 0,
  totalSteps: 0,
  stepLabelBn: "\u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4",
  lastActionBn: null,
  checkpointMessageBn: null,
  needsYou: null,
  errorKind: null,
  trackingNumber: null,
  filledCount: 0,
  totalFieldCount: 0,
  fieldResults: {},
  dryRun: false,
  autoNext: true,
  demoSpeed: true,
  envOverride: "mock",
  timeline: []
};
var DEMO_MOCK_PLAN = {
  values: {
    "office.division": "\u09A2\u09BE\u0995\u09BE",
    "office.district": "\u09A2\u09BE\u0995\u09BE",
    "office.upazila": "\u09A7\u09BE\u09A8\u09AE\u09A8\u09CD\u09A1\u09BF",
    "office.officeName": "\u09A2\u09BE\u0995\u09BE \u09A6\u0995\u09CD\u09B7\u09BF\u09A3 \u09B8\u09BF\u099F\u09BF \u0995\u09B0\u09CD\u09AA\u09CB\u09B0\u09C7\u09B6\u09A8 (\u0985\u099E\u09CD\u099A\u09B2-\u09E7)",
    "office.deliveryAddress": "\u09AC\u09BE\u09A1\u09BC\u09BF \u09E7\u09E8, \u09B0\u09CB\u09A1 \u09EA, \u09A7\u09BE\u09A8\u09AE\u09A8\u09CD\u09A1\u09BF, \u09A2\u09BE\u0995\u09BE",
    "child.nameBn": "\u0986\u09AF\u09BC\u09BE\u09A8 \u0986\u09B9\u09AE\u09C7\u09A6",
    "child.nameEn": "Ayan Ahmed",
    "child.dob": "2024-05-14",
    "child.gender": "\u09AA\u09C1\u09B0\u09C1\u09B7",
    "child.birthCountry": "\u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6",
    "child.birthOrder": "1",
    "child.addressBn": "\u09AC\u09BE\u09A1\u09BC\u09BF \u09E7\u09E8, \u09B0\u09CB\u09A1 \u09EA, \u09A7\u09BE\u09A8\u09AE\u09A8\u09CD\u09A1\u09BF, \u09A2\u09BE\u0995\u09BE",
    "child.addressEn": "House 12, Road 4, Dhanmondi, Dhaka",
    "father.nameBn": "\u0986\u09B9\u09AE\u09C7\u09A6 \u099C\u09BE\u09AE\u09BF\u09B2",
    "father.nameEn": "Ahmed Jamil",
    "father.nid": "1990269123456",
    "father.nationality": "\u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6\u09C0",
    "mother.nameBn": "\u09A4\u09BE\u09A8\u099C\u09BF\u09B2\u09BE \u09B0\u09B9\u09AE\u09BE\u09A8",
    "mother.nameEn": "Tanzila Rahman",
    "mother.nid": "1993269654321",
    "mother.nationality": "\u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6\u09C0"
  },
  files: [
    {
      key: "documents.hospital_certificate",
      url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      fileName: "hospital-birth-cert.png",
      mimeType: "image/png"
    }
  ]
};
var stateWriteQueue = Promise.resolve();
function enqueueStateTask(fn) {
  const next = stateWriteQueue.then(fn, fn);
  stateWriteQueue = next.catch(() => {
  });
  return next;
}
function capTimeline(entries) {
  return entries.length > MAX_TIMELINE_ENTRIES ? entries.slice(-MAX_TIMELINE_ENTRIES) : entries;
}
function makeEntry(event, messageBn, messageEn, level = "info") {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    event,
    messageBn,
    messageEn,
    level
  };
}
function syncBadge(status) {
  if (!chrome.action?.setBadgeText) return;
  const needsUser = status === "waiting_login" || status === "waiting_captcha" || status === "waiting_otp" || status === "waiting_payment" || status === "needs_review";
  const running = status === "starting" || status === "filling";
  if (needsUser) {
    chrome.action.setBadgeText({ text: "!" }).catch(() => {
    });
    chrome.action.setBadgeBackgroundColor({ color: "#C8102E" }).catch(() => {
    });
  } else if (running) {
    chrome.action.setBadgeText({ text: "\u2026" }).catch(() => {
    });
    chrome.action.setBadgeBackgroundColor({ color: "#006A4E" }).catch(() => {
    });
  } else {
    chrome.action.setBadgeText({ text: "" }).catch(() => {
    });
  }
}
function openSidePanelImmediately(windowId) {
  if (windowId === void 0 || !chrome.sidePanel?.open) return;
  try {
    const maybePromise = chrome.sidePanel.open({ windowId });
    if (maybePromise && typeof maybePromise.catch === "function") {
      maybePromise.catch(() => {
        notifyToolbarClickFallback();
      });
    }
  } catch {
    notifyToolbarClickFallback();
  }
}
function notifyToolbarClickFallback() {
  chrome.action?.setBadgeText({ text: "!" }).catch(() => {
  });
  chrome.action?.setBadgeBackgroundColor({ color: "#C8102E" }).catch(() => {
  });
  chrome.notifications?.create({
    type: "basic",
    iconUrl: "icons/icon128.png",
    title: "\u09A6\u09BF\u09B6\u09BE\u09B0\u09C0 \u0985\u099F\u09CB-\u09AB\u09BF\u09B2",
    message: "\u099F\u09C1\u09B2\u09AC\u09BE\u09B0\u09C7\u09B0 \u09A6\u09BF\u09B6\u09BE\u09B0\u09C0 \u0986\u0987\u0995\u09A8\u09C7 \u0995\u09CD\u09B2\u09BF\u0995 \u0995\u09B0\u09C1\u09A8"
  });
}
async function getAuthState() {
  const res = await chrome.storage.session.get([SESSION_EXT_TOKEN_KEY, SESSION_EXT_USER_KEY, SESSION_EXT_API_KEY]);
  const token = res[SESSION_EXT_TOKEN_KEY];
  const user = res[SESSION_EXT_USER_KEY] ?? null;
  const apiBaseUrl = res[SESSION_EXT_API_KEY] || "https://dishari-website.onrender.com/api";
  return {
    authenticated: typeof token === "string" && token.length > 0 && Boolean(user),
    user,
    apiBaseUrl
  };
}
async function clearAuthState() {
  await chrome.storage.session.remove([SESSION_EXT_TOKEN_KEY, SESSION_EXT_USER_KEY]);
  const auth = await getAuthState();
  chrome.runtime.sendMessage({ type: "AUTH_STATE_UPDATED", auth }).catch(() => {
  });
}
async function highlightRefOnTab(tabId, ref) {
  const resp = await chrome.tabs.sendMessage(tabId, { type: "HIGHLIGHT_REF", ref }).catch(() => null);
  if (resp?.ok) return true;
  if (!/^e\d{1,4}$/.test(ref)) return false;
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    args: [ref],
    func: (refId) => {
      const el = document.querySelector(`[data-dishari-ref="${refId}"]`);
      if (!el) return false;
      document.querySelectorAll('[data-dishari-highlighted="1"]').forEach((prev) => {
        const p = prev;
        p.style.outline = p.dataset.dishariPrevOutline || "";
        p.style.boxShadow = p.dataset.dishariPrevShadow || "";
        p.removeAttribute("data-dishari-highlighted");
      });
      el.dataset.dishariPrevOutline = el.style.outline;
      el.dataset.dishariPrevShadow = el.style.boxShadow;
      el.setAttribute("data-dishari-highlighted", "1");
      el.style.outline = "3px solid #C8102E";
      el.style.boxShadow = "0 0 0 4px rgba(200,16,46,0.22)";
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      return true;
    }
  }).catch(() => null);
  return Boolean(results?.[0]?.result);
}
async function openSidePanelWithFallback(tabId, windowId) {
  if (!chrome.sidePanel) {
    notifyToolbarClickFallback();
    return true;
  }
  try {
    if (tabId !== void 0 && chrome.sidePanel.setOptions) {
      await chrome.sidePanel.setOptions({ tabId, path: "sidepanel.html", enabled: true }).catch(() => {
      });
    }
    if (chrome.sidePanel.open) {
      if (tabId !== void 0) {
        await chrome.sidePanel.open({ tabId });
        return false;
      }
      if (windowId !== void 0) {
        await chrome.sidePanel.open({ windowId });
        return false;
      }
    }
  } catch {
  }
  notifyToolbarClickFallback();
  return true;
}
async function getState() {
  const res = await chrome.storage.session.get(SESSION_STATE_KEY);
  return res[SESSION_STATE_KEY] ?? INITIAL_STATE;
}
async function setState(next) {
  const normalized = {
    ...next,
    timeline: capTimeline(next.timeline)
  };
  await chrome.storage.session.set({ [SESSION_STATE_KEY]: normalized });
  syncBadge(normalized.status);
  chrome.runtime.sendMessage({ type: "STATE_UPDATED", state: normalized }).catch(() => {
  });
  if (normalized.mode === "embedded") {
    const stored = await chrome.storage.session.get(SESSION_TAB_KEY);
    const tabId = stored[SESSION_TAB_KEY];
    if (tabId !== void 0) {
      chrome.tabs.sendMessage(tabId, { type: "STATE_UPDATED", state: normalized }).catch(() => {
      });
    }
  }
}
chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {
    });
  }
  syncBadge("idle");
});
chrome.tabs.onRemoved.addListener((tabId) => {
  enqueueStateTask(async () => {
    const stored = await chrome.storage.session.get(SESSION_TAB_KEY);
    if (stored[SESSION_TAB_KEY] !== tabId) return;
    const prev = await getState();
    const activeStatuses = [
      "starting",
      "filling",
      "waiting_captcha",
      "waiting_otp",
      "waiting_payment",
      "needs_review"
    ];
    if (!activeStatuses.includes(prev.status)) return;
    await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY]);
    const n = narrateEvent({ type: "TAB_CLOSED" });
    await setState({
      ...prev,
      status: "error",
      errorKind: "tab_closed",
      needsYou: null,
      checkpointMessageBn: null,
      lastActionBn: n.messageBn,
      timeline: capTimeline([...prev.timeline, makeEntry(n.event, n.messageBn, n.messageEn, n.level)])
    });
  });
});
async function beginFillSession(serviceSlug, taskId, fillToken, plan, apiBaseUrl, dryRunOverride, mockHard, mode = "tab", senderTabId, preserveProgress) {
  const map = getMap(serviceSlug);
  if (!map) {
    throw new Error("\u098F\u0987 \u09B8\u09C7\u09AC\u09BE\u09B0 \u099C\u09A8\u09CD\u09AF \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09AE\u09CD\u09AF\u09BE\u09AA \u09AA\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964");
  }
  const prev = await getState();
  const runId = preserveProgress && prev.runId ? prev.runId : `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const dryRun = dryRunOverride ?? prev.dryRun ?? false;
  if (!preserveProgress) {
    await chrome.storage.session.remove(SESSION_PROGRESS_KEY);
  }
  await chrome.storage.session.set({
    [SESSION_TOKEN_KEY]: fillToken,
    [SESSION_PLAN_KEY]: plan,
    [SESSION_API_KEY]: apiBaseUrl || "http://localhost:5000/api"
  });
  if (mode === "embedded" && senderTabId !== void 0) {
    await chrome.storage.session.set({ [SESSION_TAB_KEY]: senderTabId });
  }
  const next = {
    runId,
    mode,
    claimedFrameId: null,
    status: "starting",
    serviceSlug,
    taskId,
    currentStepIndex: preserveProgress ? prev.currentStepIndex || 1 : 1,
    totalSteps: map.steps.length,
    stepLabelBn: preserveProgress ? prev.stepLabelBn : map.steps[0]?.titleBn || "\u09AA\u09CB\u09B0\u09CD\u099F\u09BE\u09B2 \u0996\u09CB\u09B2\u09BE \u09B9\u099A\u09CD\u099B\u09C7\u2026",
    lastActionBn: preserveProgress ? "\u09A8\u09A4\u09C1\u09A8 \u099F\u09CD\u09AF\u09BE\u09AC\u09C7 \u0986\u0997\u09C7\u09B0 \u09A7\u09BE\u09AA \u09A5\u09C7\u0995\u09C7 \u09AA\u09C1\u09A8\u09B0\u09BE\u09AF\u09BC \u09B6\u09C1\u09B0\u09C1 \u09B9\u099A\u09CD\u099B\u09C7\u2026" : "\u09B8\u09B0\u0995\u09BE\u09B0\u09BF \u09AB\u09B0\u09CD\u09AE \u0996\u09CB\u09B2\u09BE \u09B9\u099A\u09CD\u099B\u09C7\u2026",
    checkpointMessageBn: null,
    needsYou: null,
    errorKind: null,
    trackingNumber: null,
    filledCount: preserveProgress ? prev.filledCount : 0,
    totalFieldCount: map.steps.reduce((acc, s) => acc + s.fields.length, 0),
    fieldResults: preserveProgress ? prev.fieldResults : {},
    dryRun,
    autoNext: prev.autoNext ?? true,
    demoSpeed: prev.demoSpeed ?? true,
    envOverride: prev.envOverride ?? map.env,
    timeline: preserveProgress ? capTimeline([
      ...prev.timeline,
      makeEntry("SESSION_HANDOFF", "\u09A8\u09A4\u09C1\u09A8 \u099F\u09CD\u09AF\u09BE\u09AC\u09C7 \u0986\u0997\u09C7\u09B0 \u0985\u0997\u09CD\u09B0\u0997\u09A4\u09BF\u09B8\u09B9 \u09AA\u09C1\u09A8\u09B0\u09BE\u09AF\u09BC \u09B6\u09C1\u09B0\u09C1 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964", "Resumed in new tab with saved progress.", "info")
    ]) : [
      makeEntry(
        "SESSION_STARTED",
        `\u09B8\u09C7\u09AC\u09BE (${serviceSlug}) \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09B6\u09C1\u09B0\u09C1 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964`,
        `Autofill started for ${serviceSlug}.`,
        "info"
      )
    ]
  };
  await setState(next);
  if (mode === "embedded" && senderTabId !== void 0) {
    chrome.tabs.sendMessage(senderTabId, { type: "RUN_ON_CURRENT_TAB" }).catch(() => {
    });
  } else if (mode === "tab") {
    const activeEnv = prev.envOverride ?? map.env;
    const baseEntryUrl = map.entryUrls[activeEnv];
    const entryUrl = activeEnv === "mock" && mockHard ? `${baseEntryUrl}?hard=1` : baseEntryUrl;
    const tab = await chrome.tabs.create({ url: entryUrl, active: true });
    if (tab.id !== void 0) {
      await chrome.storage.session.set({ [SESSION_TAB_KEY]: tab.id });
    }
  }
}
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_STATE") {
    getState().then((state) => sendResponse({ ok: true, state }));
    return true;
  }
  if (message.type === "RESET_TO_IDLE") {
    enqueueStateTask(async () => {
      const prev = await getState();
      await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY]);
      const next = {
        ...INITIAL_STATE,
        dryRun: prev.dryRun ?? false
      };
      await setState(next);
      sendResponse({ ok: true, state: next });
    });
    return true;
  }
  if (message.type === "SET_DRY_RUN") {
    enqueueStateTask(async () => {
      const prev = await getState();
      const next = { ...prev, dryRun: Boolean(message.dryRun) };
      await setState(next);
      sendResponse({ ok: true, state: next });
    });
    return true;
  }
  if (message.type === "SET_AUTO_NEXT") {
    enqueueStateTask(async () => {
      const prev = await getState();
      const next = { ...prev, autoNext: Boolean(message.autoNext) };
      await setState(next);
      sendResponse({ ok: true, state: next });
    });
    return true;
  }
  if (message.type === "SET_DEMO_SPEED") {
    enqueueStateTask(async () => {
      const prev = await getState();
      const next = { ...prev, demoSpeed: Boolean(message.demoSpeed) };
      await setState(next);
      sendResponse({ ok: true, state: next });
    });
    return true;
  }
  if (message.type === "SET_ENV_OVERRIDE") {
    enqueueStateTask(async () => {
      const prev = await getState();
      const next = { ...prev, envOverride: message.env };
      await setState(next);
      sendResponse({ ok: true, state: next });
    });
    return true;
  }
  if (message.type === "SAVE_BLANK_SNAPSHOT") {
    ;
    (async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab?.id) {
          sendResponse({ ok: false, error: "No active tab found" });
          return;
        }
        const results = await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: () => {
            const clone = document.documentElement.cloneNode(true);
            clone.querySelectorAll("input").forEach((el) => {
              el.removeAttribute("value");
              el.removeAttribute("checked");
            });
            clone.querySelectorAll("textarea").forEach((el) => {
              el.textContent = "";
            });
            clone.querySelectorAll("option").forEach((el) => {
              el.removeAttribute("selected");
            });
            return {
              html: "<!doctype html>\n" + clone.outerHTML,
              innerText: document.body?.innerText || "",
              host: window.location.hostname || "page"
            };
          }
        });
        const out = results?.[0]?.result;
        if (!out?.html) {
          sendResponse({ ok: false, error: "Snapshot failed" });
          return;
        }
        if (containsSensitiveIdNumber(out.innerText) || containsSensitiveIdNumber(out.html)) {
          sendResponse({
            ok: false,
            error: "\u09A8\u09BF\u09B0\u09BE\u09AA\u09A4\u09CD\u09A4\u09BE \u09B8\u09A4\u09B0\u09CD\u0995\u09A4\u09BE: \u09AA\u09C7\u099C\u09C7 \u09E7\u09E6, \u09E7\u09E9 \u09AC\u09BE \u09E7\u09ED \u09A1\u09BF\u099C\u09BF\u099F\u09C7\u09B0 \u09AC\u09CD\u09AF\u0995\u09CD\u09A4\u09BF\u0997\u09A4 \u09A8\u09AE\u09CD\u09AC\u09B0 \u09A5\u09BE\u0995\u09BE\u09AF\u09BC \u09B8\u09CD\u09A8\u09CD\u09AF\u09BE\u09AA\u09B6\u099F \u09B8\u0982\u09B0\u0995\u09CD\u09B7\u09A3 \u0995\u09B0\u09BE \u09B9\u09AF\u09BC\u09A8\u09BF\u0964 \u09B2\u0997-\u0987\u09A8 \u0995\u09B0\u09BE \u09AA\u09C7\u099C\u09C7 \u09B6\u09C1\u09A7\u09C1 Field Inspector \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09C1\u09A8\u0964"
          });
          return;
        }
        sendResponse({
          ok: true,
          html: out.html,
          filename: `${out.host}-blank-${Date.now()}.html`
        });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Cannot snapshot this page"
        });
      }
    })();
    return true;
  }
  if (message.type === "RESUME_RUN") {
    enqueueStateTask(async () => {
      const prev = await getState();
      const next = {
        ...prev,
        status: "filling",
        needsYou: null,
        checkpointMessageBn: null,
        lastActionBn: "\u09AB\u09B0\u09CD\u09AE \u09AA\u09C2\u09B0\u09A3 \u09AA\u09C1\u09A8\u09B0\u09BE\u09AF\u09BC \u09B6\u09C1\u09B0\u09C1 \u09B9\u099A\u09CD\u099B\u09C7\u2026"
      };
      await setState(next);
      const stored = await chrome.storage.session.get(SESSION_TAB_KEY);
      const tabId = stored[SESSION_TAB_KEY];
      if (tabId !== void 0) {
        chrome.tabs.sendMessage(tabId, { type: "RESUME_RUN" }).catch(() => {
        });
      }
      sendResponse({ ok: true, state: next });
    });
    return true;
  }
  if (message.type === "RESOLVE_CHOICE") {
    enqueueStateTask(async () => {
      const prev = await getState();
      const next = {
        ...prev,
        status: "filling",
        needsYou: null,
        checkpointMessageBn: null,
        lastActionBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u09AA\u099B\u09A8\u09CD\u09A6 \u0985\u09A8\u09C1\u09AF\u09BE\u09AF\u09BC\u09C0 \u0998\u09B0 \u09AA\u09C2\u09B0\u09A3 \u09B9\u099A\u09CD\u099B\u09C7\u2026"
      };
      await setState(next);
      const stored = await chrome.storage.session.get(SESSION_TAB_KEY);
      const tabId = stored[SESSION_TAB_KEY];
      if (tabId !== void 0) {
        chrome.tabs.sendMessage(tabId, {
          type: "RESOLVE_CHOICE",
          fieldFrom: message.fieldFrom,
          choice: message.choice
        }).catch(() => {
        });
      }
      sendResponse({ ok: true, state: next });
    });
    return true;
  }
  if (message.type === "FETCH_FILE") {
    ;
    (async () => {
      try {
        const res = await fetch(message.url);
        if (!res.ok) {
          sendResponse({ ok: false, error: `HTTP ${res.status}` });
          return;
        }
        const buf = await res.arrayBuffer();
        if (buf.byteLength > MAX_FILE_BYTES) {
          sendResponse({ ok: false, error: "File exceeds 5MB limit" });
          return;
        }
        const bytes = new Uint8Array(buf);
        let binary = "";
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        sendResponse({
          ok: true,
          base64,
          mimeType: res.headers.get("content-type") || void 0
        });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "File fetch failed"
        });
      }
    })();
    return true;
  }
  if (message.type === "HIGHLIGHT_FIELD") {
    ;
    (async () => {
      const stored = await chrome.storage.session.get(SESSION_TAB_KEY);
      const tabId = stored[SESSION_TAB_KEY];
      if (tabId !== void 0) {
        chrome.tabs.sendMessage(tabId, { type: "HIGHLIGHT_FIELD", selector: message.selector }).catch(() => {
        });
      }
      sendResponse({ ok: true });
    })();
    return true;
  }
  if (message.type === "STOP_RUN") {
    enqueueStateTask(async () => {
      const prev = await getState();
      await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY]);
      const next = {
        ...prev,
        status: "stopped",
        errorKind: null,
        needsYou: null,
        checkpointMessageBn: null,
        lastActionBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u09A8\u09BF\u09B0\u09CD\u09A6\u09C7\u09B6\u09C7 \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09BE \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964",
        timeline: capTimeline([
          ...prev.timeline,
          makeEntry("RUN_STOPPED", "\u0986\u09AA\u09A8\u09BE\u09B0 \u09A8\u09BF\u09B0\u09CD\u09A6\u09C7\u09B6\u09C7 \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09BE \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964", "Autofill stopped by user.", "warning")
        ])
      };
      await setState(next);
      sendResponse({ ok: true, state: next });
    });
    return true;
  }
  if (message.type === "START_FILL") {
    const { serviceSlug, taskId, fillToken, plan, apiBaseUrl, mockHard, mode, preserveProgress } = message.payload;
    const fillMode = mode === "embedded" ? "embedded" : "tab";
    if (fillMode === "tab") {
      openSidePanelImmediately(sender.tab?.windowId);
    }
    enqueueStateTask(
      () => beginFillSession(
        serviceSlug,
        taskId,
        fillToken,
        plan ?? DEMO_MOCK_PLAN,
        apiBaseUrl,
        void 0,
        mockHard,
        fillMode,
        sender.tab?.id,
        preserveProgress
      )
    ).then(() => sendResponse({ ok: true, taskId })).catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : "Start failed" }));
    return true;
  }
  if (message.type === "START_DEMO_FILL") {
    openSidePanelImmediately(sender.tab?.windowId);
    enqueueStateTask(
      () => beginFillSession(
        "birth-registration",
        `demo-${Date.now()}`,
        "demo-token",
        DEMO_MOCK_PLAN,
        void 0,
        message.dryRun
      )
    ).then(() => sendResponse({ ok: true })).catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : "Demo start failed" }));
    return true;
  }
  if (message.type === "FILL_CURRENT_TAB") {
    enqueueStateTask(async () => {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!activeTab?.id || !activeTab.url) {
        sendResponse({ ok: false, error: "\u09B8\u0995\u09CD\u09B0\u09BF\u09AF\u09BC \u099F\u09CD\u09AF\u09BE\u09AC \u09AA\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964" });
        return;
      }
      const isLive = activeTab.url.includes("bdris.gov.bd");
      const isMock = activeTab.url.includes("/mock/bdris");
      if (!isLive && !isMock) {
        sendResponse({ ok: false, error: "\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0986\u0997\u09C7 \u099C\u09A8\u09CD\u09AE \u09A8\u09BF\u09AC\u09A8\u09CD\u09A7\u09A8 \u09AB\u09B0\u09CD\u09AE\u09C7\u09B0 \u09AA\u09C7\u099C\u099F\u09BF \u0996\u09C1\u09B2\u09C1\u09A8\u0964" });
        return;
      }
      const apiBase = "http://localhost:5000/api";
      let plan = null;
      try {
        const res = await fetch(`${apiBase}/fill-plan/birth-registration`, {
          headers: { "x-user-id": "1" }
        });
        if (res.ok) {
          plan = await res.json();
        }
      } catch {
      }
      if (!plan) {
        plan = DEMO_MOCK_PLAN;
      }
      const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const prev = await getState();
      await chrome.storage.session.remove(SESSION_PROGRESS_KEY);
      await chrome.storage.session.set({
        [SESSION_TOKEN_KEY]: `local-${runId}`,
        [SESSION_PLAN_KEY]: plan,
        [SESSION_API_KEY]: apiBase,
        [SESSION_TAB_KEY]: activeTab.id
      });
      const detectedSlug = inferServiceSlugFromUrl(activeTab.url || "");
      const map = getMap(detectedSlug);
      if (!detectedSlug || !map) {
        sendResponse({ ok: false, error: "\u098F\u0987 \u09AA\u09C7\u099C\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09AE\u09CD\u09AF\u09BE\u09AA \u09AA\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964" });
        return;
      }
      const next = {
        runId,
        status: "filling",
        serviceSlug: detectedSlug,
        taskId: `tab-${runId}`,
        currentStepIndex: 1,
        totalSteps: map.steps.length,
        stepLabelBn: "\u09AB\u09B0\u09CD\u09AE \u09AC\u09BF\u09B6\u09CD\u09B2\u09C7\u09B7\u09A3 \u0995\u09B0\u09BE \u09B9\u099A\u09CD\u099B\u09C7\u2026",
        lastActionBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u09B2\u0995\u09BE\u09B0 \u09A5\u09C7\u0995\u09C7 \u09A4\u09A5\u09CD\u09AF \u09AC\u09B8\u09BE\u09A8\u09CB \u09B6\u09C1\u09B0\u09C1 \u09B9\u099A\u09CD\u099B\u09C7\u2026",
        checkpointMessageBn: null,
        needsYou: null,
        errorKind: null,
        trackingNumber: null,
        filledCount: 0,
        totalFieldCount: map.steps.reduce((acc, s) => acc + s.fields.length, 0),
        fieldResults: {},
        dryRun: prev.dryRun ?? false,
        envOverride: isLive ? "live" : "mock",
        timeline: [
          makeEntry(
            "SESSION_STARTED",
            "\u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8 \u09AA\u09C7\u099C\u09C7 \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09B6\u09C1\u09B0\u09C1 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964",
            "Autofill started on current tab.",
            "info"
          )
        ]
      };
      await setState(next);
      chrome.tabs.sendMessage(activeTab.id, { type: "RUN_ON_CURRENT_TAB" }).catch(async () => {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: activeTab.id },
            files: ["content/runner.js"]
          });
          chrome.tabs.sendMessage(activeTab.id, { type: "RUN_ON_CURRENT_TAB" }).catch(() => {
          });
        } catch {
        }
      });
      sendResponse({ ok: true });
    });
    return true;
  }
  if (message.type === "GET_ACTIVE_PLAN") {
    ;
    (async () => {
      const data = await chrome.storage.session.get([SESSION_STATE_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY]);
      const state = data[SESSION_STATE_KEY] ?? INITIAL_STATE;
      const plan = data[SESSION_PLAN_KEY];
      const targetTabId = data[SESSION_TAB_KEY];
      const isActive = [
        "starting",
        "filling",
        "waiting_login",
        "waiting_captcha",
        "waiting_otp",
        "waiting_payment",
        "needs_review"
      ].includes(state.status);
      const isMatchingTab = !targetTabId || sender.tab?.id === targetTabId;
      if (!isActive || !plan || !isMatchingTab) {
        sendResponse({ ok: false });
        return;
      }
      sendResponse({ ok: true, plan, state });
    })();
    return true;
  }
  if (message.type === "RUNNER_LOG_EVENT") {
    enqueueStateTask(async () => {
      const prev = await getState();
      const mergedFieldResults = message.patch?.fieldResults ? { ...prev.fieldResults, ...message.patch.fieldResults } : prev.fieldResults;
      const next = {
        ...prev,
        ...message.patch,
        fieldResults: mergedFieldResults,
        lastActionBn: message.patch?.lastActionBn ?? message.entry.messageBn,
        timeline: capTimeline([
          ...prev.timeline,
          makeEntry(message.entry.event, message.entry.messageBn, message.entry.messageEn, message.entry.level)
        ])
      };
      if (next.status === "completed") {
        await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY]);
      }
      await setState(next);
      sendResponse({ ok: true });
      if (next.taskId && !next.taskId.startsWith("demo-")) {
        const stored = await chrome.storage.session.get([SESSION_TOKEN_KEY, SESSION_API_KEY]);
        const token = stored[SESSION_TOKEN_KEY];
        const apiBase = stored[SESSION_API_KEY] || "http://localhost:5000/api";
        if (token) {
          fetch(`${apiBase.replace(/\/$/, "")}/fill-sessions/${encodeURIComponent(next.taskId)}/events`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              step: next.currentStepIndex,
              status: next.status,
              checkpoint: next.checkpointMessageBn ? next.status : null,
              trackingNumber: next.trackingNumber,
              messageBn: message.entry.messageBn,
              messageEn: message.entry.messageEn,
              filledCount: next.filledCount,
              totalCount: next.totalFieldCount
            })
          }).then(async (resp) => {
            if (resp.status === 401) {
              await enqueueStateTask(async () => {
                const latest = await getState();
                const expired = narrateEvent({ type: "SESSION_EXPIRED" });
                await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY]);
                await setState({
                  ...latest,
                  status: "error",
                  errorKind: "session_expired",
                  needsYou: null,
                  checkpointMessageBn: null,
                  lastActionBn: expired.messageBn,
                  timeline: capTimeline([
                    ...latest.timeline,
                    makeEntry(expired.event, expired.messageBn, expired.messageEn, expired.level)
                  ])
                });
              });
            }
          }).catch(() => {
          });
        }
      }
    });
    return true;
  }
  if (message.type === "CLAIM_RUN") {
    enqueueStateTask(async () => {
      const prev = await getState();
      const frameId = sender.frameId ?? 0;
      if (prev.runId && prev.runId !== message.runId) {
        sendResponse({ ok: false, reason: "runId_mismatch" });
        return;
      }
      if (prev.claimedFrameId !== null && prev.claimedFrameId !== void 0 && prev.claimedFrameId !== frameId) {
        sendResponse({ ok: false, claimedBy: prev.claimedFrameId });
        return;
      }
      await setState({ ...prev, claimedFrameId: frameId });
      sendResponse({ ok: true, frameId });
    });
    return true;
  }
  if (message.type === "SCROLL_IFRAME_INTO_VIEW") {
    ;
    (async () => {
      const stored = await chrome.storage.session.get(SESSION_TAB_KEY);
      const tabId = stored[SESSION_TAB_KEY];
      if (tabId !== void 0) {
        chrome.tabs.sendMessage(tabId, { type: "SCROLL_IFRAME_INTO_VIEW" }).catch(() => {
        });
      }
      sendResponse({ ok: true });
    })();
    return true;
  }
  if (message.type === "RUNNER_READY") {
    if (message.embedded && sender.tab?.id !== void 0) {
      chrome.tabs.sendMessage(sender.tab.id, {
        type: "RUNNER_READY",
        url: message.url,
        embedded: true,
        frameId: sender.frameId ?? 0
      }).catch(() => {
      });
    }
    sendResponse({ ok: true });
    return false;
  }
  if (message.type === "AUTH_HANDOFF") {
    ;
    (async () => {
      const apiBase = validateApiBaseUrl(message.apiBaseUrl) || "https://dishari-website.onrender.com/api";
      await chrome.storage.session.set({
        [SESSION_EXT_TOKEN_KEY]: message.token,
        [SESSION_EXT_USER_KEY]: message.user,
        [SESSION_EXT_API_KEY]: apiBase
      });
      const auth = await getAuthState();
      chrome.runtime.sendMessage({ type: "AUTH_STATE_UPDATED", auth }).catch(() => {
      });
      sendResponse({ ok: true, auth });
    })();
    return true;
  }
  if (message.type === "GET_AUTH_STATE") {
    getAuthState().then((auth) => sendResponse({ ok: true, auth }));
    return true;
  }
  if (message.type === "SIGN_OUT") {
    ;
    (async () => {
      const stored = await chrome.storage.session.get([SESSION_EXT_TOKEN_KEY, SESSION_EXT_API_KEY]);
      const token = stored[SESSION_EXT_TOKEN_KEY];
      const apiBase = stored[SESSION_EXT_API_KEY] || "https://dishari-website.onrender.com/api";
      if (token) {
        await fetch(`${apiBase}/auth/extension-logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => {
        });
      }
      await clearAuthState();
      sendResponse({ ok: true });
    })();
    return true;
  }
  if (message.type === "CAPTURE_PAGE_SNAPSHOT") {
    ;
    (async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab?.id) {
          sendResponse({ ok: false, error: "No active tab" });
          return;
        }
        const resp = await chrome.tabs.sendMessage(activeTab.id, { type: "CAPTURE_PAGE_SNAPSHOT" }).catch(() => null);
        if (resp?.ok && resp.snapshot) {
          sendResponse(resp);
          return;
        }
        const results = await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: () => {
            const MAX_BYTES = 6e3;
            const SENSITIVE_RE = /password|passwd|otp|pin|cvv|card|payment|captcha|recaptcha|security.?code/i;
            const redact = (txt) => {
              if (!txt) return "";
              return txt.replace(/(^|\D)(?:\d{10}|\d{13}|\d{17})(?=\D|$)/g, "$1[REDACTED_ID]").replace(/(^|[^\u09E6-\u09EF])(?:[\u09E6-\u09EF]{10}|[\u09E6-\u09EF]{13}|[\u09E6-\u09EF]{17})(?=[^\u09E6-\u09EF]|$)/g, "$1[REDACTED_ID]").replace(/(?:\+?8801|01)[3-9]\d{8}\b/g, "[REDACTED_PHONE]").replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]").replace(/\b(roll|reg(?:istration)?|রোল|রেজিস্ট্রেশন)\s*[:#-]?\s*[0-9\u09E6-\u09EF]{4,12}\b/gi, "$1: [REDACTED]");
            };
            const isVis = (el) => {
              if (el.hidden) return false;
              const st = window.getComputedStyle(el);
              return st.display !== "none" && st.visibility !== "hidden";
            };
            const getLabel = (el) => {
              const id = el.getAttribute("id");
              if (id) {
                const l = document.querySelector(`label[for="${CSS.escape(id)}"]`);
                if (l?.textContent) return l.textContent.trim();
              }
              const pl = el.closest("label");
              if (pl?.textContent) return pl.textContent.trim();
              return (el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.getAttribute("name") || id || "").trim();
            };
            let counter = 0;
            const assignRef = (el) => {
              counter += 1;
              const ref = `e${counter}`;
              el.setAttribute("data-dishari-ref", ref);
              return ref;
            };
            const headings = [];
            document.querySelectorAll("h1, h2, h3").forEach((h) => {
              if (!isVis(h)) return;
              const t = redact((h.textContent || "").replace(/\s+/g, " ").trim());
              if (t && headings.length < 10) headings.push(t.slice(0, 120));
            });
            const stepEl = document.querySelector('.step-title, .active-step, [aria-current="step"], h2, h1');
            const stepHeading = stepEl?.textContent ? redact(stepEl.textContent.replace(/\s+/g, " ").trim()).slice(0, 120) : void 0;
            const fields = [];
            document.querySelectorAll("input, select, textarea").forEach((el) => {
              if (!isVis(el)) return;
              const label = getLabel(el);
              const tag = el.tagName.toLowerCase();
              const type = (el.getAttribute("type") || (tag === "select" ? "select" : tag)).toLowerCase();
              if (type === "password" || type === "hidden") return;
              const meta = `${type} ${el.getAttribute("name") || ""} ${el.getAttribute("id") || ""} ${label}`;
              if (SENSITIVE_RE.test(meta)) return;
              const ref = assignRef(el);
              let filled = false;
              if (tag === "input") {
                const inp = el;
                filled = inp.type === "checkbox" || inp.type === "radio" ? inp.checked : Boolean(inp.value?.trim());
              } else if (tag === "textarea") {
                filled = Boolean(el.value?.trim());
              } else if (tag === "select") {
                filled = Boolean(el.value?.trim());
              }
              fields.push({
                ref,
                label: redact(label).slice(0, 100) || type,
                type,
                required: el.hasAttribute("required") || el.getAttribute("aria-required") === "true",
                filled
              });
            });
            const buttons = [];
            document.querySelectorAll('button, input[type="submit"], input[type="button"], [role="button"]').forEach((el) => {
              if (!isVis(el) || buttons.length >= 25) return;
              const raw = el.tagName.toLowerCase() === "input" ? el.value : (el.textContent || "").replace(/\s+/g, " ").trim();
              const text = redact(raw).slice(0, 70);
              if (!text) return;
              buttons.push({ ref: assignRef(el), text });
            });
            const links = [];
            document.querySelectorAll("a[href]").forEach((el) => {
              if (!isVis(el) || links.length >= 15) return;
              const text = redact((el.textContent || "").replace(/\s+/g, " ").trim()).slice(0, 70);
              if (!text) return;
              links.push({ ref: assignRef(el), text });
            });
            const messages = [];
            document.querySelectorAll('[role="alert"], .alert, .error, .warning, .info, .help-text, .form-text').forEach((el) => {
              if (!isVis(el) || messages.length >= 15) return;
              const text = redact((el.textContent || "").replace(/\s+/g, " ").trim()).slice(0, 160);
              if (text && !messages.includes(text)) messages.push(text);
            });
            let safeUrl = "";
            try {
              const u = new URL(window.location.href);
              safeUrl = `${u.origin}${u.pathname}`;
            } catch {
            }
            const snap = {
              url: safeUrl,
              title: redact(document.title || "").slice(0, 140),
              ...stepHeading ? { stepHeading } : {},
              headings,
              fields,
              buttons,
              links,
              messages
            };
            while (JSON.stringify(snap).length > MAX_BYTES) {
              if (snap.links.length > 0) snap.links.pop();
              else if (snap.messages.length > 0) snap.messages.pop();
              else if (snap.headings.length > 1) snap.headings.pop();
              else if (snap.buttons.length > 5) snap.buttons.pop();
              else if (snap.fields.length > 5) snap.fields.pop();
              else break;
            }
            return snap;
          }
        });
        const snapshot = results?.[0]?.result;
        if (snapshot) {
          sendResponse({ ok: true, snapshot });
          return;
        }
        sendResponse({ ok: false, error: "Page snapshot unavailable on this tab" });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : "Snapshot failed" });
      }
    })();
    return true;
  }
  if (message.type === "HIGHLIGHT_REF") {
    ;
    (async () => {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!activeTab?.id) {
        sendResponse({ ok: false, error: "No active tab" });
        return;
      }
      const ok = await highlightRefOnTab(activeTab.id, message.ref);
      sendResponse(ok ? { ok: true } : { ok: false, error: "Highlight failed" });
    })();
    return true;
  }
  if (message.type === "ASSISTANT_CHAT") {
    ;
    (async () => {
      const stored = await chrome.storage.session.get([SESSION_EXT_TOKEN_KEY, SESSION_EXT_API_KEY]);
      const token = stored[SESSION_EXT_TOKEN_KEY];
      const apiBase = stored[SESSION_EXT_API_KEY] || "https://dishari-website.onrender.com/api";
      if (!token) {
        sendResponse({ ok: false, status: 401, error: "UNAUTHENTICATED" });
        return;
      }
      try {
        const res = await fetch(`${apiBase}/assistant/chat`, {
          method: "POST",
          credentials: "omit",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            message: message.message,
            lang: message.lang,
            history: message.history,
            serviceSlug: message.serviceSlug,
            snapshot: message.snapshot
          })
        });
        if (res.status === 401) {
          await clearAuthState();
          sendResponse({ ok: false, status: 401, error: "SESSION_EXPIRED" });
          return;
        }
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          sendResponse({ ok: false, status: res.status, error: json.error || "Assistant error" });
          return;
        }
        if (json.highlightRef) {
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (activeTab?.id) {
            await highlightRefOnTab(activeTab.id, json.highlightRef);
          }
        }
        sendResponse({ ok: true, ...json });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : "Network error" });
      }
    })();
    return true;
  }
  if (message.type === "LAUNCH_SERVICE_TAB") {
    ;
    (async () => {
      try {
        const { serviceSlug, portalUrl, taskId, fillToken, apiBaseUrl, plan } = message.payload;
        if (!isAllowedPortalOrigin(serviceSlug, portalUrl) && !/^https:\/\/[a-z0-9.-]+\.gov\.bd(\/|$)/i.test(portalUrl)) {
          sendResponse({ ok: false, error: "Disallowed portal URL" });
          return;
        }
        const tab = await chrome.tabs.create({ url: portalUrl, active: true });
        if (tab.id !== void 0) {
          await chrome.storage.session.set({ [SESSION_TAB_KEY]: tab.id });
        }
        if (taskId && fillToken && plan && getMap(serviceSlug)) {
          await beginFillSession(serviceSlug, taskId, fillToken, plan, apiBaseUrl, false, false, "tab", tab.id, false).catch(() => {
          });
        } else {
          const prev = await getState();
          await setState({
            ...prev,
            serviceSlug,
            taskId: taskId || null,
            status: "idle",
            stepLabelBn: "\u09B8\u09B9\u09BE\u09AF\u09BC\u09A4\u09BE \u09AE\u09CB\u09A1 \u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4"
          });
        }
        const showPanelHint = await openSidePanelWithFallback(tab.id, tab.windowId);
        sendResponse({ ok: true, tabId: tab.id, showPanelHint });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : "Failed to open portal tab" });
      }
    })();
    return true;
  }
  if (message.type === "FILL_BOARD_RESULT_FORM") {
    ;
    (async () => {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!activeTab?.id) {
        sendResponse({ ok: false, error: "No active tab" });
        return;
      }
      const resp = await chrome.tabs.sendMessage(activeTab.id, message).catch(() => null);
      sendResponse(resp || { ok: false, error: "Board portal tab not ready" });
    })();
    return true;
  }
  if (message.type === "DUMP_ACTIVE_TAB_FIELDS") {
    ;
    (async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab?.id) {
          sendResponse({ ok: false, error: "No active tab found" });
          return;
        }
        const results = await chrome.scripting.executeScript({
          target: { tabId: activeTab.id, allFrames: true },
          func: () => {
            const frameLabel = window === window.top ? "top" : window.location.pathname || "iframe";
            const getLabel = (el) => {
              const id = el.id || "";
              if (id) {
                const lbl = document.querySelector(`label[for="${CSS.escape(id)}"]`);
                if (lbl) return (lbl.textContent || "").trim();
              }
              const parentLabel = el.closest("label");
              if (parentLabel) return (parentLabel.textContent || "").trim();
              return el.getAttribute("aria-label") || el.getAttribute("placeholder") || "";
            };
            const getStepHeading = (el) => {
              const container = el.closest("section, fieldset, .step-panel, form") || document.body;
              const heading = container?.querySelector("h1, h2, h3, legend");
              return (heading?.textContent || "").trim();
            };
            const isVis = (el) => {
              if (!(el instanceof HTMLElement)) return false;
              const st = window.getComputedStyle(el);
              return st.display !== "none" && st.visibility !== "hidden" && el.offsetParent !== null;
            };
            const els = Array.from(document.querySelectorAll("input, select, textarea"));
            const fields2 = [];
            const seenGroups = /* @__PURE__ */ new Set();
            for (const el of els) {
              const id = el.id || "";
              const name = el.getAttribute("name") || "";
              const tag = el.tagName.toLowerCase();
              const type = (el.getAttribute("type") || tag).toLowerCase();
              if (type === "hidden") continue;
              if ((type === "radio" || type === "checkbox") && name) {
                const groupKey = `${type}:${name}`;
                if (seenGroups.has(groupKey)) continue;
                seenGroups.add(groupKey);
                const groupEls = Array.from(
                  document.querySelectorAll(`input[type="${type}"][name="${CSS.escape(name)}"]`)
                );
                fields2.push({
                  tag,
                  type,
                  id,
                  name,
                  label: getLabel(el) || name,
                  selector: `input[name="${name}"]`,
                  required: groupEls.some((g) => g.hasAttribute("required")),
                  readonly: false,
                  visible: groupEls.some((g) => isVis(g)),
                  stepHeading: getStepHeading(el),
                  frame: frameLabel,
                  options: groupEls.map((g) => ({
                    value: g.getAttribute("value") || "",
                    text: getLabel(g)
                  }))
                });
                continue;
              }
              const selector = id ? `#${id}` : name ? `${tag}[name="${name}"]` : tag;
              const item = {
                tag,
                type,
                id,
                name,
                label: getLabel(el),
                selector,
                required: el.hasAttribute("required"),
                maxlength: el.hasAttribute("maxlength") ? Number(el.getAttribute("maxlength")) : null,
                pattern: el.getAttribute("pattern"),
                readonly: el.hasAttribute("readonly"),
                visible: isVis(el),
                stepHeading: getStepHeading(el),
                frame: frameLabel
              };
              if (el instanceof HTMLSelectElement) {
                item.options = Array.from(el.options).map((o) => ({
                  value: o.value,
                  text: o.text.trim()
                }));
              }
              fields2.push(item);
            }
            return fields2;
          }
        });
        const fields = results.flatMap((r) => r.result ?? []);
        sendResponse({ ok: true, fields });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Cannot inspect this page (check host permissions)"
        });
      }
    })();
    return true;
  }
  return false;
});
//# sourceMappingURL=background.js.map
