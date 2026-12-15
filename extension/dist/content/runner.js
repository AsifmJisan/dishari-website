"use strict";
(() => {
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

  // src/lib/normalize.ts
  var BN_DIGITS = "\u09E6\u09E7\u09E8\u09E9\u09EA\u09EB\u09EC\u09ED\u09EE\u09EF";
  function normalizeMatchText(str) {
    if (!str) return "";
    return str.normalize("NFC").replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\u09AF\u09BC/g, "\u09DF").replace(/\u09A1\u09BC/g, "\u09DC").replace(/\u09A2\u09BC/g, "\u09DD").replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d))).toLowerCase().replace(/[\u0964.,!?;:'"()[\]{}/\\_\-=+*&^%$#@~`|]/g, " ").replace(/\s+/g, " ").trim();
  }

  // src/lib/safeClick.ts
  var FORBIDDEN_CLICK_RE = /জমা|সাবমিট|submit|confirm|নিশ্চিত|আবেদন করুন|pay|পেমেন্ট|ফি পরিশোধ|verify|যাচাই|otp|ওটিপি/i;
  var lastExtensionClickAt = 0;
  function wasRecentExtensionClick(windowMs = 400) {
    return Date.now() - lastExtensionClickAt <= windowMs;
  }
  function isForbiddenElement(el, opts) {
    const text = (el.textContent || "").trim();
    const value = el.getAttribute("value") || "";
    const id = el.id || "";
    const name = el.getAttribute("name") || "";
    const cls = typeof el.className === "string" ? el.className : "";
    if ([text, value, id, name, cls].some((s) => FORBIDDEN_CLICK_RE.test(s))) {
      return "forbidden_label_or_attr";
    }
    if (opts?.neverClickSelectors) {
      for (const sel of opts.neverClickSelectors) {
        if (!sel || sel === "TODO_SELECTOR") continue;
        try {
          if (el.matches(sel)) return "never_click_selector";
        } catch {
        }
      }
    }
    if (opts?.stepIsFinal && el.matches('button[type="submit"], input[type="submit"]')) {
      return "final_step_blocked";
    }
    return null;
  }
  function safeClick(el, intent, opts) {
    if (!(el instanceof HTMLElement)) {
      return { ok: false, reasonCode: "not_an_element" };
    }
    const forbidden = isForbiddenElement(el, opts);
    if (forbidden) {
      return { ok: false, reasonCode: forbidden };
    }
    if (intent === "next") {
      if (opts?.stepIsFinal) {
        return { ok: false, reasonCode: "final_step_blocked" };
      }
      if (!opts?.isMarkedNext || opts?.stepRequiredComplete === false) {
        return { ok: false, reasonCode: "next_not_allowed" };
      }
    }
    lastExtensionClickAt = Date.now();
    el.click();
    return { ok: true };
  }

  // src/lib/fieldFill.ts
  function isTodoSelector(selector) {
    return !selector || selector.trim().toUpperCase().includes("TODO");
  }
  function formatDateValue(raw, targetFormat = "YYYY-MM-DD") {
    const trimmed = raw.trim();
    let yyyy = "";
    let mm = "";
    let dd = "";
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
    const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
    if (isoMatch) {
      yyyy = isoMatch[1];
      mm = isoMatch[2].padStart(2, "0");
      dd = isoMatch[3].padStart(2, "0");
    } else if (dmyMatch) {
      dd = dmyMatch[1].padStart(2, "0");
      mm = dmyMatch[2].padStart(2, "0");
      yyyy = dmyMatch[3];
    } else {
      return trimmed;
    }
    if (targetFormat === "DD/MM/YYYY") return `${dd}/${mm}/${yyyy}`;
    if (targetFormat === "DD-MM-YYYY") return `${dd}-${mm}-${yyyy}`;
    return `${yyyy}-${mm}-${dd}`;
  }
  function setNativeValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
    if (descriptor?.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function resolveSelectValue(selectEl, rawValue, valueMap, env = "mock") {
    const mapped = env === "mock" ? valueMap?.[rawValue] ?? valueMap?.[rawValue.trim()] ?? rawValue : rawValue;
    const options = Array.from(selectEl.options).filter((o) => !o.disabled);
    const byValue = options.find((opt) => opt.value === mapped && opt.value !== "");
    if (byValue) return { status: "matched", value: byValue.value };
    const needles = Array.from(new Set([normalizeMatchText(mapped), normalizeMatchText(rawValue)].filter(Boolean)));
    if (needles.length === 0) return { status: "not_found" };
    const exactMatches = options.filter((opt) => {
      const normOpt = normalizeMatchText(opt.text);
      return normOpt && needles.includes(normOpt);
    });
    if (exactMatches.length === 1) return { status: "matched", value: exactMatches[0].value };
    if (exactMatches.length > 1) {
      return { status: "ambiguous", candidates: exactMatches.map((o) => o.text.trim()) };
    }
    const partialMatches = options.filter((opt) => {
      const normOpt = normalizeMatchText(opt.text);
      if (!normOpt || opt.value === "") return false;
      return needles.some((n) => normOpt.includes(n) || n.includes(normOpt));
    });
    if (partialMatches.length === 1) return { status: "matched", value: partialMatches[0].value };
    if (partialMatches.length > 1) {
      return { status: "ambiguous", candidates: partialMatches.map((o) => o.text.trim()) };
    }
    return { status: "not_found" };
  }
  function waitForSelectOptions(selectEl, timeoutMs = 8e3) {
    const hasRealOptions = () => Array.from(selectEl.options).some((o) => o.value !== "" && !o.disabled);
    if (hasRealOptions()) return Promise.resolve(true);
    return new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        observer.disconnect();
        clearTimeout(timer);
        resolve(ok);
      };
      const observer = new MutationObserver(() => {
        if (hasRealOptions()) done(true);
      });
      observer.observe(selectEl, { childList: true, subtree: true });
      const timer = setTimeout(() => done(hasRealOptions()), timeoutMs);
    });
  }
  function getControlLabelText(el) {
    const id = el.id;
    if (id) {
      const escapedId = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id.replace(/([^\w-])/g, "\\$1");
      const lbl = document.querySelector(`label[for="${escapedId}"]`);
      if (lbl) return (lbl.textContent || "").trim();
    }
    const parentLabel = el.closest("label");
    if (parentLabel) return (parentLabel.textContent || "").trim();
    return el.getAttribute("aria-label") || "";
  }
  function fileMatchesAccept(fileName, mimeType, acceptAttr) {
    if (!acceptAttr.trim()) return true;
    const tokens = acceptAttr.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
    const lowerName = fileName.toLowerCase();
    const lowerMime = mimeType.toLowerCase();
    return tokens.some((tok) => {
      if (tok.startsWith(".")) return lowerName.endsWith(tok);
      if (tok.endsWith("/*")) return lowerMime.startsWith(tok.slice(0, -1));
      return lowerMime === tok;
    });
  }
  async function fillFileInput(inputEl, fileInfo, fetchFileBytes) {
    try {
      let bytes;
      let detectedMime = fileInfo.mimeType || "application/octet-stream";
      if (fetchFileBytes) {
        const fetched = await fetchFileBytes(fileInfo.url);
        if (!fetched.ok || !fetched.bytes) {
          return {
            ok: false,
            status: "error",
            reasonCode: "file_fetch_failed",
            reason: fetched.error || "File fetch failed in background"
          };
        }
        bytes = fetched.bytes;
        if (fetched.mimeType) detectedMime = fetched.mimeType;
      } else {
        const res = await fetch(fileInfo.url);
        if (!res.ok) {
          return { ok: false, status: "error", reasonCode: "file_fetch_failed", reason: `File fetch failed (${res.status})` };
        }
        const buf = await res.arrayBuffer();
        bytes = new Uint8Array(buf);
        if (!fileInfo.mimeType && res.headers.get("content-type")) {
          detectedMime = res.headers.get("content-type");
        }
      }
      const fileName = fileInfo.fileName || `${fileInfo.key}.png`;
      const accept = inputEl.getAttribute("accept") || "";
      if (accept && !fileMatchesAccept(fileName, detectedMime, accept)) {
        return { ok: false, status: "error", reasonCode: "file_rejected", reason: "File type does not match accept" };
      }
      const maxBytesAttr = inputEl.getAttribute("data-max-bytes") || inputEl.getAttribute("max");
      const maxBytes = maxBytesAttr ? Number(maxBytesAttr) : 0;
      if (Number.isFinite(maxBytes) && maxBytes > 0 && bytes.byteLength > maxBytes) {
        return { ok: false, status: "error", reasonCode: "file_rejected", reason: "File exceeds max size" };
      }
      const blobPart = new Uint8Array(bytes).buffer;
      const file = new File([blobPart], fileName, { type: detectedMime });
      const dt = new DataTransfer();
      dt.items.add(file);
      inputEl.files = dt.files;
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
      if (!inputEl.files || inputEl.files.length === 0) {
        return { ok: false, status: "error", reasonCode: "not_filled_after_set", reason: "File input did not accept file" };
      }
      return { ok: true, status: "filled" };
    } catch (err) {
      return {
        ok: false,
        status: "error",
        reasonCode: "file_fetch_failed",
        reason: err instanceof Error ? err.message : "File upload failed"
      };
    }
  }
  async function fillField(spec, rawValue, filesByKey = {}, env = "mock", options) {
    if (isTodoSelector(spec.selector)) {
      return {
        ok: false,
        status: "skipped_unmapped",
        reason: env === "live" ? "Live selector not yet mapped (TODO_SELECTOR)" : "Unmapped selector"
      };
    }
    if (spec.type === "file") {
      const fileInfo = filesByKey[spec.from];
      if (!fileInfo || !fileInfo.url) {
        return { ok: false, status: "skipped_missing", reason: "Missing file in locker" };
      }
      const el2 = document.querySelector(spec.selector);
      if (!(el2 instanceof HTMLInputElement)) {
        return { ok: false, status: "error", reasonCode: "element_not_found", reason: "File input element not found" };
      }
      if (el2.files && el2.files.length > 0 && !options?.forceRefill) {
        return { ok: true, status: "filled" };
      }
      return fillFileInput(el2, fileInfo, options?.fetchFileBytes);
    }
    if (rawValue === void 0 || rawValue === null || String(rawValue).trim() === "") {
      return { ok: false, status: "skipped_missing", reason: "Missing value" };
    }
    const strVal = String(rawValue);
    if (spec.type === "radio") {
      const radios = Array.from(document.querySelectorAll(spec.selector));
      if (radios.length === 0) {
        return { ok: false, status: "error", reasonCode: "element_not_found", reason: "Radio group not found" };
      }
      const mapped = env === "mock" ? spec.valueMap?.[strVal] ?? strVal : strVal;
      const normNeedles = [normalizeMatchText(mapped), normalizeMatchText(strVal)].filter(Boolean);
      const target = radios.find((r) => {
        if (r.value === mapped || r.value.toLowerCase() === mapped.toLowerCase()) return true;
        const lbl = normalizeMatchText(getControlLabelText(r));
        return lbl && normNeedles.includes(lbl);
      });
      if (!target) {
        return { ok: false, status: "error", reasonCode: "option_not_found", reason: "Matching radio option not found" };
      }
      const alreadyChecked = radios.find((r) => r.checked);
      if (alreadyChecked === target) return { ok: true, status: "filled" };
      if (alreadyChecked && !options?.forceRefill) return { ok: true, status: "filled" };
      safeClick(target, "tick");
      if (!target.checked) {
        safeClick(target, "tick");
      }
      if (!target.checked) {
        return { ok: false, status: "error", reasonCode: "not_filled_after_set", reason: "Radio did not check" };
      }
      return { ok: true, status: "filled" };
    }
    const el = document.querySelector(spec.selector);
    if (!el) {
      return { ok: false, status: "error", reasonCode: "element_not_found", reason: "Element not found" };
    }
    if (spec.type === "checkbox") {
      if (!(el instanceof HTMLInputElement)) {
        return { ok: false, status: "error", reason: "Expected checkbox input element" };
      }
      const shouldCheck = strVal === "true" || strVal === "1" || strVal.toLowerCase() === "yes";
      if (el.checked !== shouldCheck) {
        safeClick(el, "tick");
        if (el.checked !== shouldCheck) {
          safeClick(el, "tick");
        }
      }
      if (el.checked !== shouldCheck) {
        return { ok: false, status: "error", reasonCode: "not_filled_after_set", reason: "Checkbox state unchanged" };
      }
      return { ok: true, status: "filled" };
    }
    if (spec.type === "select" && el instanceof HTMLSelectElement) {
      await waitForSelectOptions(el, 8e3);
      const resolution = resolveSelectValue(el, strVal, spec.valueMap, env);
      if (resolution.status === "ambiguous") {
        return {
          ok: false,
          status: "error",
          reasonCode: "option_ambiguous",
          candidates: resolution.candidates,
          reason: "Multiple matching select options found"
        };
      }
      if (resolution.status === "not_found") {
        return { ok: false, status: "error", reasonCode: "option_not_found", reason: "Matching select option not found" };
      }
      if (el.value === resolution.value) {
        return { ok: true, status: "filled" };
      }
      if (el.dataset.dishariFilledValue && el.value !== el.dataset.dishariFilledValue && !options?.forceRefill) {
        return { ok: true, status: "filled" };
      }
      setNativeValue(el, resolution.value);
      if (el.value !== resolution.value) {
        setNativeValue(el, resolution.value);
      }
      if (el.value !== resolution.value) {
        return { ok: false, status: "error", reasonCode: "not_filled_after_set", reason: "Select value did not stick" };
      }
      el.dataset.dishariFilledValue = resolution.value;
      return { ok: true, status: "filled" };
    }
    if (spec.type === "date" && el instanceof HTMLInputElement) {
      if (el.readOnly) {
        return { ok: false, status: "error", reasonCode: "not_filled_after_set", reason: "Readonly date picker" };
      }
      const formatted = formatDateValue(strVal, spec.format ?? (el.type === "date" ? "YYYY-MM-DD" : "DD/MM/YYYY"));
      if (el.value === formatted) return { ok: true, status: "filled" };
      if (el.dataset.dishariFilledValue && el.value !== el.dataset.dishariFilledValue && !options?.forceRefill) {
        return { ok: true, status: "filled" };
      }
      setNativeValue(el, formatted);
      if (el.value !== formatted) {
        setNativeValue(el, formatted);
      }
      if (el.value !== formatted) {
        return { ok: false, status: "error", reasonCode: "not_filled_after_set", reason: "Date input rejected value" };
      }
      el.dataset.dishariFilledValue = formatted;
      return { ok: true, status: "filled" };
    }
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      if (el.readOnly) {
        return { ok: false, status: "error", reasonCode: "not_filled_after_set", reason: "Readonly input" };
      }
      if (normalizeMatchText(el.value) === normalizeMatchText(strVal)) {
        return { ok: true, status: "filled" };
      }
      if (el.dataset.dishariFilledValue && el.value !== el.dataset.dishariFilledValue && !options?.forceRefill) {
        return { ok: true, status: "filled" };
      }
      setNativeValue(el, strVal);
      if (el.value !== strVal) {
        setNativeValue(el, strVal);
      }
      if (el.value !== strVal) {
        return { ok: false, status: "error", reasonCode: "not_filled_after_set", reason: "Input value did not stick" };
      }
      el.dataset.dishariFilledValue = strVal;
      return { ok: true, status: "filled" };
    }
    return { ok: false, status: "error", reasonCode: "element_not_found", reason: "Unsupported element type" };
  }

  // src/lib/narration.ts
  var BN_DIGITS2 = ["\u09E6", "\u09E7", "\u09E8", "\u09E9", "\u09EA", "\u09EB", "\u09EC", "\u09ED", "\u09EE", "\u09EF"];
  function toBnDigits(n) {
    return String(n).split("").map((ch) => BN_DIGITS2[Number(ch)] ?? ch).join("");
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

  // src/content/overlay.ts
  var OVERLAY_HOST_ID = "dishari-narration-overlay-host";
  var shadowRootRef = null;
  function ensureOverlay() {
    if (shadowRootRef && document.getElementById(OVERLAY_HOST_ID)) {
      return shadowRootRef;
    }
    const host = document.createElement("div");
    host.id = OVERLAY_HOST_ID;
    host.style.cssText = "position:fixed;top:12px;right:12px;z-index:2147483646;pointer-events:none;";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
    <style>
      .card {
        width: 320px;
        background: #ffffff;
        border: 2px solid #006A4E;
        box-shadow: 0 8px 24px rgba(0,0,0,0.16);
        font-family: 'Kalpurush', system-ui, -apple-system, sans-serif;
        color: #111827;
        padding: 12px 14px;
        pointer-events: auto;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 700;
        color: #006A4E;
        border-bottom: 1px solid #e5e7eb;
        padding-bottom: 6px;
        margin-bottom: 8px;
      }
      .dots { display: flex; gap: 4px; }
      .dot { width: 8px; height: 8px; border-radius: 50%; background: #d1d5db; }
      .dot.done { background: #006A4E; }
      .dot.active { background: #006A4E; box-shadow: 0 0 0 3px rgba(0,106,78,0.25); }
      .sentence { font-size: 14px; font-weight: 600; line-height: 1.45; margin: 0; }
      .needs {
        margin-top: 8px;
        padding: 8px 10px;
        background: #fef2f2;
        border: 1.5px solid #C8102E;
        color: #991b1b;
        font-size: 12px;
        font-weight: 700;
      }
    </style>
    <div class="card" role="status" aria-live="polite">
      <div class="top">
        <span id="d-step">\u09A6\u09BF\u09B6\u09BE\u09B0\u09C0 \u09B8\u09B9\u0995\u09BE\u09B0\u09C0</span>
        <div class="dots" id="d-dots"></div>
      </div>
      <p class="sentence" id="d-sentence">\u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4 \u09B9\u099A\u09CD\u099B\u09C7\u2026</p>
      <div class="needs" id="d-needs" style="display:none"></div>
    </div>
  `;
    document.documentElement.appendChild(host);
    shadowRootRef = shadow;
    return shadow;
  }
  function updateOverlay(state) {
    const shadow = ensureOverlay();
    const stepEl = shadow.getElementById("d-step");
    const dotsEl = shadow.getElementById("d-dots");
    const sentenceEl = shadow.getElementById("d-sentence");
    const needsEl = shadow.getElementById("d-needs");
    if (stepEl) {
      stepEl.textContent = `\u09A7\u09BE\u09AA ${state.stepIndex || 1}/${state.totalSteps || 1} \xB7 ${state.stepLabelBn}`;
    }
    if (dotsEl) {
      const total = Math.max(1, state.totalSteps || 1);
      dotsEl.innerHTML = Array.from({ length: total }).map((_, i) => {
        const idx = i + 1;
        const cls = idx < state.stepIndex ? "dot done" : idx === state.stepIndex ? "dot active" : "dot";
        return `<span class="${cls}"></span>`;
      }).join("");
    }
    if (sentenceEl) {
      sentenceEl.textContent = state.sentenceBn;
    }
    if (needsEl) {
      if (state.needsYouBn) {
        needsEl.style.display = "block";
        needsEl.textContent = `\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: ${state.needsYouBn}`;
      } else {
        needsEl.style.display = "none";
      }
    }
  }
  function removeOverlay() {
    document.getElementById(OVERLAY_HOST_ID)?.remove();
    shadowRootRef = null;
  }

  // src/content/aiCursor.ts
  var CURSOR_HOST_ID = "dishari-ai-cursor-host";
  var cursorShadow = null;
  function prefersReducedMotion() {
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  }
  function ensureCursor() {
    if (cursorShadow && document.getElementById(CURSOR_HOST_ID)) {
      return cursorShadow;
    }
    const host = document.createElement("div");
    host.id = CURSOR_HOST_ID;
    host.style.cssText = "position:fixed;top:0;left:0;z-index:2147483647;pointer-events:none;";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
    <style>
      .wrap {
        position: fixed;
        top: 0;
        left: 0;
        transform: translate3d(-999px, -999px, 0);
        transition: transform 400ms cubic-bezier(0.22, 1, 0.36, 1);
        display: flex;
        align-items: center;
        gap: 6px;
        pointer-events: none;
      }
      .dot {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #006A4E;
        border: 2px solid #ffffff;
        box-shadow: 0 2px 8px rgba(0,106,78,0.45);
      }
      .lbl {
        background: #006A4E;
        color: #ffffff;
        font-family: 'Kalpurush', system-ui, sans-serif;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0,0,0,0.2);
      }
      @media (prefers-reduced-motion: reduce) {
        .wrap { transition: none; }
      }
    </style>
    <div class="wrap" id="c-wrap">
      <div class="dot"></div>
      <div class="lbl" id="c-lbl">\u0986\u09AE\u09BF \u09B2\u09BF\u0996\u099B\u09BF\u2026</div>
    </div>
  `;
    document.documentElement.appendChild(host);
    cursorShadow = shadow;
    return shadow;
  }
  async function glideCursorTo(el, labelBn, instant) {
    if (!(el instanceof HTMLElement)) return;
    const shadow = ensureCursor();
    const wrap = shadow.getElementById("c-wrap");
    const lbl = shadow.getElementById("c-lbl");
    if (lbl) lbl.textContent = `\u0986\u09AE\u09BF \u09B2\u09BF\u0996\u099B\u09BF: ${labelBn}`;
    const rect = el.getBoundingClientRect();
    const x = Math.max(8, Math.min(window.innerWidth - 180, rect.left + 10));
    const y = Math.max(8, Math.min(window.innerHeight - 32, rect.top - 10));
    if (wrap) {
      wrap.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    }
    if (!instant && !prefersReducedMotion()) {
      await new Promise((r) => setTimeout(r, 180));
    }
  }
  async function typeDemoText(el, value, charDelayMs = 18) {
    el.focus();
    el.value = "";
    for (let i = 0; i < value.length; i++) {
      el.value = value.slice(0, i + 1);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((r) => setTimeout(r, charDelayMs));
    }
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function removeAiCursor() {
    document.getElementById(CURSOR_HOST_ID)?.remove();
    cursorShadow = null;
  }

  // src/lib/redact.ts
  function redactSensitiveText(text) {
    if (!text) return "";
    return text.replace(/(^|\D)(?:\d{10}|\d{13}|\d{17})(?=\D|$)/g, "$1[REDACTED_ID]").replace(
      /(^|[^\u09E6-\u09EF])(?:[\u09E6-\u09EF]{10}|[\u09E6-\u09EF]{13}|[\u09E6-\u09EF]{17})(?=[^\u09E6-\u09EF]|$)/g,
      "$1[REDACTED_ID]"
    ).replace(/(?:\+?8801|01)[3-9]\d{8}\b/g, "[REDACTED_PHONE]").replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]").replace(
      /\b(roll|reg(?:istration)?|রোল|রেজিস্ট্রেশন)\s*[:#-]?\s*[0-9\u09E6-\u09EF]{4,12}\b/gi,
      "$1: [REDACTED]"
    );
  }

  // src/content/snapshot.ts
  var MAX_SNAPSHOT_BYTES = 6e3;
  var SENSITIVE_ATTR_RE = /password|passwd|otp|pin|cvv|card|payment|captcha|recaptcha|security.?code/i;
  function isElementVisible(el) {
    const htmlEl = el;
    if (htmlEl.hidden) return false;
    if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
    }
    return true;
  }
  function getFieldLabel(doc, el) {
    const id = el.getAttribute("id");
    if (id) {
      const labelEl = doc.querySelector(`label[for="${id.replace(/"/g, '\\"')}"]`);
      if (labelEl?.textContent) return labelEl.textContent.trim();
    }
    const parentLabel = el.closest("label");
    if (parentLabel?.textContent) return parentLabel.textContent.trim();
    const aria = el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.getAttribute("name") || id || "";
    return aria.trim();
  }
  function getFieldError(el) {
    const ariaInvalid = el.getAttribute("aria-invalid") === "true";
    const describedBy = el.getAttribute("aria-errormessage") || el.getAttribute("aria-describedby");
    if (describedBy && el.ownerDocument) {
      const errEl = el.ownerDocument.getElementById(describedBy);
      if (errEl?.textContent?.trim()) {
        return redactSensitiveText(errEl.textContent.trim()).slice(0, 120);
      }
    }
    const container = el.closest(".form-group, .field, .input-group, div");
    const errChild = container?.querySelector('.error, .invalid-feedback, .text-danger, [role="alert"]');
    if (errChild?.textContent?.trim()) {
      return redactSensitiveText(errChild.textContent.trim()).slice(0, 120);
    }
    if (ariaInvalid) return "Validation error";
    return void 0;
  }
  function isSensitiveField(el, label) {
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute("type") || (tag === "select" ? "select" : tag)).toLowerCase();
    if (type === "password" || type === "hidden") return true;
    const name = el.getAttribute("name") || "";
    const id = el.getAttribute("id") || "";
    const autocomplete = el.getAttribute("autocomplete") || "";
    return SENSITIVE_ATTR_RE.test(type) || SENSITIVE_ATTR_RE.test(name) || SENSITIVE_ATTR_RE.test(id) || SENSITIVE_ATTR_RE.test(label) || SENSITIVE_ATTR_RE.test(autocomplete);
  }
  function isFieldFilled(el) {
    const tag = el.tagName.toLowerCase();
    if (tag === "input") {
      const input = el;
      const type = (input.type || "text").toLowerCase();
      if (type === "checkbox" || type === "radio") return Boolean(input.checked);
      return Boolean(input.value && input.value.trim().length > 0);
    }
    if (tag === "textarea") {
      return Boolean(el.value?.trim().length);
    }
    if (tag === "select") {
      const sel = el;
      return Boolean(sel.value && sel.value.trim().length > 0);
    }
    return false;
  }
  function sanitizeUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return "";
    }
  }
  function buildPageSnapshot(doc, rawUrl, refMap) {
    if (refMap) refMap.clear();
    let counter = 0;
    const assignRef = (el) => {
      counter += 1;
      const ref = `e${counter}`;
      if (refMap) refMap.set(ref, el);
      return ref;
    };
    const headings = [];
    doc.querySelectorAll("h1, h2, h3").forEach((h) => {
      if (!isElementVisible(h)) return;
      const txt = redactSensitiveText((h.textContent || "").replace(/\s+/g, " ").trim());
      if (txt && headings.length < 10) headings.push(txt.slice(0, 120));
    });
    const stepEl = doc.querySelector('.step-title, .active-step, [aria-current="step"], h2, h1');
    const stepHeading = stepEl?.textContent ? redactSensitiveText(stepEl.textContent.replace(/\s+/g, " ").trim()).slice(0, 120) : void 0;
    const progressEl = doc.querySelector('.progress, .stepper, [role="progressbar"]');
    const progressText = progressEl?.textContent ? redactSensitiveText(progressEl.textContent.replace(/\s+/g, " ").trim()).slice(0, 80) : void 0;
    const fields = [];
    doc.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!isElementVisible(el)) return;
      const label = getFieldLabel(doc, el);
      if (isSensitiveField(el, label)) return;
      const tag = el.tagName.toLowerCase();
      const type = (el.getAttribute("type") || (tag === "select" ? "select" : tag)).toLowerCase();
      const ref = assignRef(el);
      const err = getFieldError(el);
      fields.push({
        ref,
        label: redactSensitiveText(label).slice(0, 100) || type,
        type,
        required: el.hasAttribute("required") || el.getAttribute("aria-required") === "true",
        filled: isFieldFilled(el),
        ...err ? { error: err } : {}
      });
    });
    const buttons = [];
    doc.querySelectorAll('button, input[type="submit"], input[type="button"], [role="button"]').forEach((el) => {
      if (!isElementVisible(el)) return;
      const rawText = el.tagName.toLowerCase() === "input" ? el.value : (el.textContent || "").replace(/\s+/g, " ").trim();
      const text = redactSensitiveText(rawText).slice(0, 70);
      if (!text) return;
      if (buttons.length >= 25) return;
      const ref = assignRef(el);
      buttons.push({ ref, text });
    });
    const links = [];
    doc.querySelectorAll("a[href]").forEach((el) => {
      if (!isElementVisible(el)) return;
      const text = redactSensitiveText((el.textContent || "").replace(/\s+/g, " ").trim()).slice(0, 70);
      if (!text) return;
      if (links.length >= 15) return;
      const ref = assignRef(el);
      links.push({ ref, text });
    });
    const messages = [];
    doc.querySelectorAll('[role="alert"], .alert, .error, .warning, .info, .help-text, .form-text').forEach((el) => {
      if (!isElementVisible(el)) return;
      const text = redactSensitiveText((el.textContent || "").replace(/\s+/g, " ").trim()).slice(0, 160);
      if (text && !messages.includes(text) && messages.length < 15) {
        messages.push(text);
      }
    });
    const snapshot = {
      url: sanitizeUrl(rawUrl),
      title: redactSensitiveText(doc.title || "").slice(0, 140),
      ...stepHeading ? { stepHeading } : {},
      ...progressText ? { progressText } : {},
      headings,
      fields,
      buttons,
      links,
      messages
    };
    while (JSON.stringify(snapshot).length > MAX_SNAPSHOT_BYTES) {
      if (snapshot.links.length > 0) {
        snapshot.links.pop();
      } else if (snapshot.messages.length > 0) {
        snapshot.messages.pop();
      } else if (snapshot.headings.length > 1) {
        snapshot.headings.pop();
      } else if (snapshot.buttons.length > 5) {
        snapshot.buttons.pop();
      } else if (snapshot.fields.length > 5) {
        snapshot.fields.pop();
      } else {
        break;
      }
    }
    return snapshot;
  }
  function resolveSnapshotRefElement(ref, refMap) {
    if (!/^e\d{1,4}$/.test(ref)) return null;
    const el = refMap.get(ref);
    if (!el || !el.isConnected) return null;
    return el;
  }

  // src/content/runner.ts
  var snapshotRefMap = /* @__PURE__ */ new Map();
  var fieldMap = null;
  var SESSION_PROGRESS_KEY = "dishari_runner_progress";
  var INACTIVITY_TIMEOUT_MS = 20 * 60 * 1e3;
  var activeAssistResolver = null;
  var highlightedElements = [];
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
  var activeEnv = "mock";
  var isRunnerActive = false;
  var isEmbedded = window.top !== window.self;
  function getSelectorForEnv(mockSel, liveSel) {
    return activeEnv === "live" ? liveSel ?? "TODO_SELECTOR" : mockSel ?? "TODO_SELECTOR";
  }
  function clearHighlights() {
    for (const el of highlightedElements) {
      el.style.outline = "";
      el.style.outlineOffset = "";
    }
    highlightedElements = [];
  }
  function highlightElement(selector, color = "#006A4E") {
    if (isTodoSelector(selector)) return;
    const el = document.querySelector(selector);
    if (el instanceof HTMLElement) {
      el.style.outline = `3px solid ${color}`;
      el.style.outlineOffset = "3px";
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if (isEmbedded) {
        chrome.runtime.sendMessage({ type: "SCROLL_IFRAME_INTO_VIEW" }).catch(() => {
        });
      }
      if (!highlightedElements.includes(el)) {
        highlightedElements.push(el);
      }
    }
  }
  var overlayStepIndex = 1;
  var overlayTotalSteps = 1;
  var overlayStepLabel = "\u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4";
  async function emitEvent(event, patch) {
    const entry = narrateEvent(event);
    if (patch?.currentStepIndex) overlayStepIndex = patch.currentStepIndex;
    if (patch?.totalFieldCount && fieldMap) overlayTotalSteps = fieldMap.steps.length;
    if (patch?.stepLabelBn) overlayStepLabel = patch.stepLabelBn;
    if (!isEmbedded) {
      updateOverlay({
        stepIndex: overlayStepIndex,
        totalSteps: fieldMap?.steps.length || overlayTotalSteps,
        stepLabelBn: overlayStepLabel,
        sentenceBn: entry.messageBn,
        needsYouBn: patch?.needsYou?.messageBn || patch?.checkpointMessageBn || null
      });
    }
    await chrome.runtime.sendMessage({
      type: "RUNNER_LOG_EVENT",
      entry,
      patch
    });
  }
  function isElementVisible2(el) {
    if (!(el instanceof HTMLElement)) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    return el.offsetParent !== null || style.position === "fixed";
  }
  function isStepActive(step) {
    const sel = getSelectorForEnv(step.detect.selector, step.detect.liveSelector);
    if (!isTodoSelector(sel)) {
      return isElementVisible2(document.querySelector(sel));
    }
    if (activeEnv === "live") {
      const bodyText = document.body?.innerText || "";
      if (step.id === "child" && (bodyText.includes("\u09A8\u09BF\u09AC\u09A8\u09CD\u09A7\u09A8\u09BE\u09A7\u09C0\u09A8 \u09AC\u09CD\u09AF\u0995\u09CD\u09A4\u09BF\u09B0 \u09AA\u09B0\u09BF\u099A\u09BF\u09A4\u09BF") || bodyText.includes("\u09A8\u09BE\u09AE\u09C7\u09B0 \u09AA\u09CD\u09B0\u09A5\u09AE \u0985\u0982\u09B6"))) {
        return true;
      }
      if (step.id === "parents" && (bodyText.includes("\u09AA\u09BF\u09A4\u09BE\u09B0 \u09A4\u09A5\u09CD\u09AF") || bodyText.includes("\u09AE\u09BE\u09A4\u09BE\u09B0 \u09A4\u09A5\u09CD\u09AF"))) {
        return true;
      }
      if (step.id === "documents" && document.querySelector('input[type="file"]')) {
        return true;
      }
    }
    if (step.detect.urlIncludes && window.location.href.includes(step.detect.urlIncludes)) {
      return true;
    }
    if (step.detect.textIncludes && document.body.innerText.includes(step.detect.textIncludes)) {
      return true;
    }
    return false;
  }
  function getVisibleControlLabel(el) {
    const id = el.id || "";
    if (id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(id)}"]`);
      if (lbl) return (lbl.textContent || "").trim();
    }
    const parentLabel = el.closest("label");
    if (parentLabel) return (parentLabel.textContent || "").trim();
    const prevTd = el.closest("td")?.previousElementSibling;
    if (prevTd) return (prevTd.textContent || "").trim();
    const formGroup = el.closest(".form-group, .field, .row, div");
    const groupLabel = formGroup?.querySelector("label");
    if (groupLabel) return (groupLabel.textContent || "").trim();
    return el.getAttribute("aria-label") || el.getAttribute("placeholder") || "";
  }
  function splitNameParts(fullName) {
    const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return { first: parts[0] || "", last: parts[0] || "" };
    return { first: parts.slice(0, -1).join(" "), last: parts[parts.length - 1] };
  }
  function resolveLiveValueForLabel(label, values) {
    const norm = normalizeMatchText(label);
    if (!norm) return null;
    const childBn = splitNameParts(values["child.nameBn"]);
    const childEn = splitNameParts(values["child.nameEn"]);
    if (norm.includes("\u09A8\u09BE\u09AE\u09C7\u09B0 \u09AA\u09CD\u09B0\u09A5\u09AE \u0985\u0982\u09B6") && norm.includes("\u09AC\u09BE\u0982\u09B2\u09BE")) return { key: "child.nameBn.first", value: childBn.first };
    if (norm.includes("\u09A8\u09BE\u09AE\u09C7\u09B0 \u09B6\u09C7\u09B7 \u0985\u0982\u09B6") && norm.includes("\u09AC\u09BE\u0982\u09B2\u09BE")) return { key: "child.nameBn.last", value: childBn.last };
    if (norm.includes("\u09A8\u09BE\u09AE\u09C7\u09B0 \u09AA\u09CD\u09B0\u09A5\u09AE \u0985\u0982\u09B6") && norm.includes("\u0987\u0982\u09B0\u09C7\u099C\u09BF")) return { key: "child.nameEn.first", value: childEn.first };
    if (norm.includes("\u09A8\u09BE\u09AE\u09C7\u09B0 \u09B6\u09C7\u09B7 \u0985\u0982\u09B6") && norm.includes("\u0987\u0982\u09B0\u09C7\u099C\u09BF")) return { key: "child.nameEn.last", value: childEn.last };
    if (norm.includes("\u099C\u09A8\u09CD\u09AE \u09A4\u09BE\u09B0\u09BF\u0996") || norm.includes("date of birth")) return { key: "child.dob", value: values["child.dob"] };
    if (norm.includes("\u0995\u09A4\u09A4\u09AE \u09B8\u09A8\u09CD\u09A4\u09BE\u09A8") || norm.includes("birth order")) return { key: "child.birthOrder", value: values["child.birthOrder"] };
    if (norm.includes("\u09B2\u09BF\u0999\u09CD\u0997") || norm.includes("gender")) return { key: "child.gender", value: values["child.gender"] };
    if (norm.includes("\u09AC\u09BF\u09AD\u09BE\u0997") || norm.includes("division")) return { key: "office.division", value: values["office.division"] };
    if (norm.includes("\u099C\u09C7\u09B2\u09BE") || norm.includes("district")) return { key: "office.district", value: values["office.district"] };
    if (norm.includes("\u0989\u09AA\u099C\u09C7\u09B2\u09BE") || norm.includes("upazila")) return { key: "office.upazila", value: values["office.upazila"] };
    if ((norm.includes("\u09AC\u09BE\u09B8\u09BE") || norm.includes("\u09B8\u09A1\u09BC\u0995") || norm.includes("road")) && norm.includes("\u0987\u0982\u09B0\u09C7\u099C\u09BF")) {
      return { key: "child.addressEn", value: values["child.addressEn"] };
    }
    if (norm.includes("\u09AC\u09BE\u09B8\u09BE") || norm.includes("\u09B8\u09A1\u09BC\u0995")) return { key: "child.addressBn", value: values["child.addressBn"] };
    if (norm.includes("\u09AA\u09BF\u09A4\u09BE\u09B0 \u09A8\u09BE\u09AE") && norm.includes("\u0987\u0982\u09B0\u09C7\u099C\u09BF")) return { key: "father.nameEn", value: values["father.nameEn"] };
    if (norm.includes("\u09AA\u09BF\u09A4\u09BE\u09B0 \u09A8\u09BE\u09AE")) return { key: "father.nameBn", value: values["father.nameBn"] };
    if (norm.includes("\u09AA\u09BF\u09A4\u09BE\u09B0") && (norm.includes("\u098F\u09A8\u0986\u0987\u09A1\u09BF") || norm.includes("\u099C\u09BE\u09A4\u09C0\u09AF\u09BC \u09AA\u09B0\u09BF\u099A\u09AF\u09BC"))) return { key: "father.nid", value: values["father.nid"] };
    if (norm.includes("\u09AE\u09BE\u09A4\u09BE\u09B0 \u09A8\u09BE\u09AE") && norm.includes("\u0987\u0982\u09B0\u09C7\u099C\u09BF")) return { key: "mother.nameEn", value: values["mother.nameEn"] };
    if (norm.includes("\u09AE\u09BE\u09A4\u09BE\u09B0 \u09A8\u09BE\u09AE")) return { key: "mother.nameBn", value: values["mother.nameBn"] };
    if (norm.includes("\u09AE\u09BE\u09A4\u09BE\u09B0") && (norm.includes("\u098F\u09A8\u0986\u0987\u09A1\u09BF") || norm.includes("\u099C\u09BE\u09A4\u09C0\u09AF\u09BC \u09AA\u09B0\u09BF\u099A\u09AF\u09BC"))) return { key: "mother.nid", value: values["mother.nid"] };
    return null;
  }
  function detectGenericCheckpoint(type) {
    if (type === "captcha") {
      const iframeOrImg = document.querySelector(
        'iframe[src*="recaptcha" i], iframe[src*="hcaptcha" i], img[src*="captcha" i]'
      );
      if (isElementVisible2(iframeOrImg)) return 'iframe[src*="captcha" i], img[src*="captcha" i]';
      const inputs = Array.from(document.querySelectorAll("input"));
      for (const inp of inputs) {
        if (!isElementVisible2(inp)) continue;
        const meta = `${inp.name} ${inp.id} ${inp.placeholder}`.toLowerCase();
        if (meta.includes("captcha") || meta.includes("\u0995\u09CD\u09AF\u09BE\u09AA\u099A\u09BE")) {
          return inp.id ? `#${inp.id}` : "input";
        }
      }
    }
    if (type === "otp") {
      const inputs = Array.from(document.querySelectorAll("input"));
      for (const inp of inputs) {
        if (!isElementVisible2(inp)) continue;
        const meta = `${inp.name} ${inp.id} ${inp.placeholder}`.toLowerCase();
        if (meta.includes("otp") || meta.includes("\u0993\u099F\u09BF\u09AA\u09BF") || meta.includes("verification code")) {
          return inp.id ? `#${inp.id}` : "input";
        }
      }
    }
    if (type === "payment") {
      const text = (document.body?.innerText || "").toLowerCase();
      if (text.includes("\u09AB\u09BF \u09AA\u09B0\u09BF\u09B6\u09CB\u09A7") || text.includes("payment gateway")) {
        return "body";
      }
    }
    return null;
  }
  function isCheckpointVisible(type) {
    if (!fieldMap) return null;
    const cp = fieldMap.checkpoints.find((c) => c.type === type);
    if (cp) {
      if (activeEnv === "live") {
        const liveSel = cp.detect.liveSelector;
        if (liveSel && !isTodoSelector(liveSel) && isElementVisible2(document.querySelector(liveSel))) {
          return liveSel;
        }
      } else {
        if (cp.detect.selector && isElementVisible2(document.querySelector(cp.detect.selector))) return cp.detect.selector;
        if (cp.detect.selectors) {
          for (const s of cp.detect.selectors) {
            if (isElementVisible2(document.querySelector(s))) return s;
          }
        }
      }
    }
    if (type === "captcha" || type === "otp" || type === "payment") {
      return detectGenericCheckpoint(type);
    }
    return null;
  }
  var fetchFileViaBackground = async (url) => {
    const resp = await chrome.runtime.sendMessage({
      type: "FETCH_FILE",
      url
    });
    if (!resp?.ok || !resp.base64) {
      return { ok: false, error: resp?.error || "Background file fetch failed" };
    }
    const binary = atob(resp.base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { ok: true, bytes, mimeType: resp.mimeType };
  };
  async function loadProgress(runId) {
    try {
      const res = await chrome.storage.session.get(SESSION_PROGRESS_KEY);
      const saved = res[SESSION_PROGRESS_KEY];
      if (saved && saved.runId === runId) {
        return saved;
      }
    } catch {
    }
    return {
      runId,
      completedSteps: [],
      fieldResults: {},
      announcedReview: false,
      announcedCaptcha: false,
      choices: {}
    };
  }
  async function saveProgress(progress) {
    try {
      await chrome.storage.session.set({ [SESSION_PROGRESS_KEY]: progress });
    } catch {
    }
  }
  function collectVisibleValidationErrors() {
    const selectors = [
      '[aria-invalid="true"]',
      ".error",
      ".is-invalid",
      ".has-error",
      ".text-danger",
      ".invalid-feedback"
    ];
    const msgs = [];
    for (const sel of selectors) {
      const els = Array.from(document.querySelectorAll(sel));
      for (const el of els) {
        if (!isElementVisible2(el)) continue;
        const text = (el.textContent || el.getAttribute("aria-label") || "").trim();
        if (text && !msgs.includes(text)) {
          msgs.push(text);
        }
      }
    }
    return msgs.slice(0, 4);
  }
  function waitForDomChangeOrTick(ms = 500) {
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        observer.disconnect();
        clearTimeout(timer);
        resolve();
      };
      const observer = new MutationObserver(() => done());
      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true, attributes: true });
      }
      const timer = setTimeout(done, ms);
    });
  }
  async function waitForUserAction() {
    return new Promise((resolve) => {
      activeAssistResolver = resolve;
    });
  }
  async function waitForStepChange(previousStepId, timeoutMs = 5e3) {
    if (!fieldMap) return false;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const nowStep = fieldMap.steps.find((s) => isStepActive(s));
      if (!nowStep || nowStep.id !== previousStepId) {
        return true;
      }
      await waitForDomChangeOrTick(250);
    }
    return false;
  }
  async function runAutofill() {
    if (isRunnerActive) return;
    isRunnerActive = true;
    try {
      const res = await chrome.runtime.sendMessage({ type: "GET_ACTIVE_PLAN" });
      if (!res?.ok || !res.plan || !res.state) return;
      const loadedMap = getMap(res.state.serviceSlug);
      if (!loadedMap) {
        await emitEvent(
          { type: "ERROR_OCCURRED", messageBn: "\u098F\u0987 \u09B8\u09C7\u09AC\u09BE\u09B0 \u099C\u09A8\u09CD\u09AF \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09AE\u09CD\u09AF\u09BE\u09AA \u09AA\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964" },
          {
            status: "error",
            errorKind: "runner_error",
            checkpointMessageBn: null
          }
        );
        return;
      }
      fieldMap = loadedMap;
      activeEnv = res.state.envOverride ?? fieldMap.env;
      const plan = res.plan;
      const runId = res.state.runId || res.state.taskId || "default-run";
      const claim = await chrome.runtime.sendMessage({
        type: "CLAIM_RUN",
        runId
      });
      if (!claim?.ok) return;
      const progress = await loadProgress(runId);
      const completedSteps = new Set(progress.completedSteps);
      const fieldResults = { ...progress.fieldResults };
      const choices = { ...progress.choices };
      let announcedReview = progress.announcedReview;
      let announcedCaptcha = progress.announcedCaptcha;
      const filesByKey = {};
      for (const f of plan.files || []) {
        filesByKey[f.key] = f;
      }
      const totalFields = fieldMap.steps.reduce((acc, s) => acc + s.fields.length, 0);
      let lastProgressAt = Date.now();
      let lastCheckpointKey = null;
      let animatedMsUsed = 0;
      const submitGuard = (e) => {
        const submitter = e.submitter;
        const triggeredByExtension = wasRecentExtensionClick(500);
        const forbiddenSubmitter = submitter instanceof Element && Boolean(isForbiddenElement(submitter, { stepIsFinal: true, neverClickSelectors: fieldMap?.neverClick }));
        if (triggeredByExtension && (forbiddenSubmitter || submitter === null)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          emitEvent({ type: "BLOCKED_CLICK", reasonCode: "submit_event_blocked" }).catch(() => {
          });
        }
      };
      document.addEventListener("submit", submitGuard, true);
      try {
        const syncProgress = async () => {
          await saveProgress({
            runId,
            completedSteps: Array.from(completedSteps),
            fieldResults,
            announcedReview,
            announcedCaptcha,
            choices
          });
        };
        while (true) {
          if (Date.now() - lastProgressAt > INACTIVITY_TIMEOUT_MS) {
            clearHighlights();
            await emitEvent(
              { type: "ERROR_OCCURRED", messageBn: "\u09A6\u09C0\u09B0\u09CD\u0998 \u09B8\u09AE\u09AF\u09BC \u0995\u09CB\u09A8\u09CB \u0985\u0997\u09CD\u09B0\u0997\u09A4\u09BF \u09A8\u09BE \u09B9\u0993\u09AF\u09BC\u09BE\u09AF\u09BC \u0985\u099F\u09CB-\u09AB\u09BF\u09B2 \u09A5\u09BE\u09AE\u09BE\u09A8\u09CB \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964" },
              {
                status: "error",
                errorKind: "runner_error",
                checkpointMessageBn: null
              }
            );
            return;
          }
          const stateCheck = await chrome.runtime.sendMessage({ type: "GET_STATE" });
          const currentState = stateCheck?.state;
          const status = currentState?.status;
          if (!status || status === "stopped" || status === "completed" || status === "error") {
            clearHighlights();
            return;
          }
          const successSel = getSelectorForEnv(fieldMap.success.detectSelector, fieldMap.success.liveDetectSelector);
          if (!isTodoSelector(successSel)) {
            const successEl = document.querySelector(successSel);
            if (successEl && isElementVisible2(successEl)) {
              const text = successEl.textContent || document.body.innerText;
              const match = new RegExp(fieldMap.success.trackingRegex).exec(text);
              const trackingNumber = match ? match[0] : "SAVED";
              clearHighlights();
              await emitEvent(
                { type: "DONE_TRACKING", trackingNumber },
                {
                  status: "completed",
                  trackingNumber,
                  needsYou: null,
                  checkpointMessageBn: null,
                  stepLabelBn: "\u0986\u09AC\u09C7\u09A6\u09A8 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8"
                }
              );
              return;
            }
          }
          const reviewSel = isCheckpointVisible("review_submit");
          if (reviewSel) {
            if (!announcedReview) {
              announcedReview = true;
              lastProgressAt = Date.now();
              await syncProgress();
              highlightElement(reviewSel, "#006A4E");
              const filledCount = Object.values(fieldResults).filter((f) => f.status === "filled").length;
              await emitEvent(
                { type: "NEEDS_REVIEW", filled: filledCount, total: totalFields },
                {
                  status: "needs_review",
                  currentStepIndex: fieldMap.steps.length,
                  stepLabelBn: "\u09AA\u09B0\u09CD\u09AF\u09BE\u09B2\u09CB\u099A\u09A8\u09BE \u0993 \u099A\u09C2\u09A1\u09BC\u09BE\u09A8\u09CD\u09A4 \u099C\u09AE\u09BE",
                  needsYou: null,
                  checkpointMessageBn: "\u09B8\u09AC \u09A0\u09BF\u0995 \u09A5\u09BE\u0995\u09B2\u09C7 \u09AB\u09B0\u09CD\u09AE\u09C7\u09B0 \u2018\u099C\u09AE\u09BE \u09A6\u09BF\u09A8\u2019 \u09AC\u09CB\u09A4\u09BE\u09AE \u0986\u09AA\u09A8\u09BF \u09A8\u09BF\u099C\u09C7 \u099A\u09BE\u09AA\u09C1\u09A8\u0964",
                  filledCount,
                  totalFieldCount: totalFields,
                  fieldResults: { ...fieldResults }
                }
              );
            }
            await waitForDomChangeOrTick(500);
            continue;
          }
          const hasPasswordInput = Array.from(document.querySelectorAll('input[type="password"]')).some(
            (el) => isElementVisible2(el)
          );
          const bodyTextNow = document.body?.innerText || "";
          const isLoginScreen = Boolean(isCheckpointVisible("login")) || hasPasswordInput || window.location.pathname.toLowerCase().includes("/login");
          const isFaceScreen = Boolean(isCheckpointVisible("face_verification")) || bodyTextNow.includes("NID Wallet") || bodyTextNow.includes("\u09AB\u09C7\u09B8 \u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8");
          const otpSelNow = isCheckpointVisible("otp");
          const paySelNow = isCheckpointVisible("payment");
          if (isLoginScreen || isFaceScreen) {
            const cpKey = isFaceScreen ? "face" : "login";
            if (lastCheckpointKey !== cpKey) {
              lastCheckpointKey = cpKey;
              lastProgressAt = Date.now();
              await emitEvent(
                { type: isFaceScreen ? "CHECKPOINT_FACE_VERIFICATION" : "CHECKPOINT_LOGIN" },
                {
                  status: "waiting_login",
                  needsYou: {
                    kind: "login",
                    messageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09AE\u09BF\u09B6\u09A8\u09C7\u09B0 \u09B8\u09BE\u0987\u099F\u09C7 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8 (\u098F\u09A8\u0986\u0987\u09A1\u09BF, \u099C\u09A8\u09CD\u09AE \u09A4\u09BE\u09B0\u09BF\u0996, \u09AA\u09BE\u09B8\u0993\u09AF\u09BC\u09BE\u09B0\u09CD\u09A1, \u0993\u099F\u09BF\u09AA\u09BF \u0993 \u09AB\u09C7\u09B8 \u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8)\u0964 \u09B6\u09C7\u09B7 \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964"
                  },
                  checkpointMessageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09AE\u09BF\u09B6\u09A8\u09C7\u09B0 \u09B8\u09BE\u0987\u099F\u09C7 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8 (\u098F\u09A8\u0986\u0987\u09A1\u09BF, \u099C\u09A8\u09CD\u09AE \u09A4\u09BE\u09B0\u09BF\u0996, \u09AA\u09BE\u09B8\u0993\u09AF\u09BC\u09BE\u09B0\u09CD\u09A1, \u0993\u099F\u09BF\u09AA\u09BF \u0993 \u09AB\u09C7\u09B8 \u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8)\u0964 \u09B6\u09C7\u09B7 \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964"
                }
              );
            }
            await waitForDomChangeOrTick(500);
            continue;
          }
          if (otpSelNow) {
            if (lastCheckpointKey !== "otp") {
              lastCheckpointKey = "otp";
              lastProgressAt = Date.now();
              await emitEvent(
                { type: "CHECKPOINT_OTP" },
                {
                  status: "waiting_otp",
                  needsYou: {
                    kind: "otp",
                    messageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u0993\u099F\u09BF\u09AA\u09BF \u0995\u09CB\u09A1 \u09B2\u09BF\u0996\u09C1\u09A8\u0964 \u09B2\u09C7\u0996\u09BE \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964"
                  },
                  checkpointMessageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u0993\u099F\u09BF\u09AA\u09BF \u0995\u09CB\u09A1 \u09B2\u09BF\u0996\u09C1\u09A8\u0964 \u09B2\u09C7\u0996\u09BE \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964"
                }
              );
            }
            await waitForDomChangeOrTick(500);
            continue;
          }
          if (paySelNow) {
            if (lastCheckpointKey !== "payment") {
              lastCheckpointKey = "payment";
              lastProgressAt = Date.now();
              highlightElement(paySelNow, "#C8102E");
              await emitEvent(
                { type: "CHECKPOINT_PAYMENT" },
                {
                  status: "waiting_payment",
                  needsYou: {
                    kind: "payment",
                    messageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u09A8\u09BF\u09B0\u09CD\u09A7\u09BE\u09B0\u09BF\u09A4 \u09AB\u09BF \u09AA\u09B0\u09BF\u09B6\u09CB\u09A7 \u0995\u09B0\u09C1\u09A8\u0964 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964"
                  },
                  checkpointMessageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u09A8\u09BF\u09B0\u09CD\u09A7\u09BE\u09B0\u09BF\u09A4 \u09AB\u09BF \u09AA\u09B0\u09BF\u09B6\u09CB\u09A7 \u0995\u09B0\u09C1\u09A8\u0964 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964"
                }
              );
            }
            await waitForDomChangeOrTick(500);
            continue;
          }
          lastCheckpointKey = null;
          const activeStep = fieldMap.steps.find((s) => isStepActive(s));
          if (activeStep && !completedSteps.has(activeStep.id)) {
            lastProgressAt = Date.now();
            if (activeStep.phase === "before_form") {
              const clickSel = getSelectorForEnv(activeStep.clickSelector, activeStep.liveClickSelector);
              let targetEl = null;
              if (!isTodoSelector(clickSel)) {
                const found = document.querySelector(clickSel);
                if (found instanceof HTMLElement && isElementVisible2(found)) {
                  targetEl = found;
                }
              }
              if (!targetEl && activeStep.clickTextIncludes) {
                const candidates = Array.from(document.querySelectorAll("a, button")).filter((el) => isElementVisible2(el));
                const matchEl = candidates.find(
                  (el) => (el.textContent || "").includes(activeStep.clickTextIncludes)
                );
                if (matchEl instanceof HTMLElement) {
                  targetEl = matchEl;
                }
              }
              if (targetEl) {
                const clickRes = safeClick(targetEl, "menu", {
                  stepIsFinal: activeStep.final,
                  neverClickSelectors: fieldMap.neverClick
                });
                if (!clickRes.ok) {
                  await emitEvent({ type: "BLOCKED_CLICK", reasonCode: clickRes.reasonCode || "blocked" });
                } else {
                  completedSteps.add(activeStep.id);
                  await syncProgress();
                  await waitForStepChange(activeStep.id, 3e3);
                  continue;
                }
              }
            }
            let stepHadUnresolved = false;
            for (const field of activeStep.fields) {
              if (field.optionalKey && Array.isArray(plan.selected) && !plan.selected.includes(field.optionalKey)) {
                continue;
              }
              if (field.enableSelector) {
                const enableSel = getSelectorForEnv(field.enableSelector, field.liveEnableSelector);
                if (!isTodoSelector(enableSel)) {
                  const chk = document.querySelector(enableSel);
                  if (chk instanceof HTMLInputElement && chk.type === "checkbox" && !chk.checked) {
                    const tickRes = safeClick(chk, "tick", { neverClickSelectors: fieldMap.neverClick });
                    if (!tickRes.ok) {
                      await emitEvent({ type: "BLOCKED_CLICK", reasonCode: tickRes.reasonCode || "blocked" });
                    } else {
                      await sleep(80);
                    }
                  }
                }
              }
              if (fieldResults[field.from]?.status === "filled") {
                continue;
              }
              const selector = getSelectorForEnv(field.selector, field.liveSelector);
              const valueToFill = choices[field.from] ?? plan.values[field.from];
              if (activeEnv === "live" && isTodoSelector(selector)) {
                const allControls = Array.from(document.querySelectorAll("input, select, textarea")).filter(
                  (el) => isElementVisible2(el)
                );
                let matchedAny = false;
                for (const ctrl of allControls) {
                  const lbl = getVisibleControlLabel(ctrl);
                  const resolved = resolveLiveValueForLabel(lbl, plan.values);
                  if (!resolved || resolved.value === void 0 || resolved.value === null || String(resolved.value).trim() === "") {
                    continue;
                  }
                  if (fieldResults[resolved.key]?.status === "filled") continue;
                  const tag = ctrl.tagName.toLowerCase();
                  const ctrlType = (ctrl.getAttribute("type") || tag).toLowerCase();
                  const ctrlSel = ctrl.id ? `#${ctrl.id}` : ctrl.getAttribute("name") ? `${tag}[name="${ctrl.getAttribute("name")}"]` : "";
                  if (!ctrlSel) continue;
                  const fillType = tag === "select" ? "select" : ctrlType === "date" || normalizeMatchText(lbl).includes("\u09A4\u09BE\u09B0\u09BF\u0996") ? "date" : tag === "textarea" ? "textarea" : "text";
                  const liveRes = await fillField(
                    { from: resolved.key, selector: ctrlSel, type: fillType, labelBn: lbl },
                    resolved.value,
                    filesByKey,
                    "live",
                    { fetchFileBytes: fetchFileViaBackground }
                  );
                  if (liveRes.ok) {
                    matchedAny = true;
                    fieldResults[resolved.key] = {
                      status: "filled",
                      labelBn: lbl || field.labelBn,
                      selector: ctrlSel,
                      step: activeStep.id
                    };
                  }
                }
                if (matchedAny) {
                  await syncProgress();
                }
              }
              await emitEvent(
                { type: "FILLING_FIELD", labelBn: field.labelBn, labelEn: field.labelEn },
                {
                  status: "filling",
                  currentStepIndex: activeStep.stepNumber,
                  stepLabelBn: activeStep.titleBn,
                  needsYou: null,
                  checkpointMessageBn: null
                }
              );
              const startedAt = Date.now();
              const canAnimate = currentState?.demoSpeed !== false && !prefersReducedMotion() && animatedMsUsed < 25e3 && !isTodoSelector(selector);
              if (canAnimate) {
                const targetEl = document.querySelector(selector);
                if (targetEl instanceof HTMLElement && isElementVisible2(targetEl)) {
                  const animStart = Date.now();
                  await glideCursorTo(targetEl, field.labelBn, false);
                  if ((field.type === "text" || field.type === "textarea") && (targetEl instanceof HTMLInputElement || targetEl instanceof HTMLTextAreaElement) && typeof valueToFill === "string" && valueToFill.length > 0 && valueToFill.length <= 30 && !targetEl.readOnly) {
                    await typeDemoText(targetEl, valueToFill, 18);
                  }
                  animatedMsUsed += Date.now() - animStart;
                }
              }
              const result = await fillField(
                {
                  from: field.from,
                  selector,
                  type: field.type,
                  labelBn: field.labelBn,
                  labelEn: field.labelEn,
                  format: field.format,
                  valueMap: field.valueMap
                },
                valueToFill,
                filesByKey,
                activeEnv,
                { fetchFileBytes: fetchFileViaBackground }
              );
              const durationMs = Date.now() - startedAt;
              let stepHadError = false;
              if (result.ok) {
                fieldResults[field.from] = {
                  status: "filled",
                  labelBn: field.labelBn,
                  selector,
                  durationMs,
                  step: activeStep.id
                };
              } else if (result.status === "skipped_missing") {
                stepHadUnresolved = true;
                fieldResults[field.from] = {
                  status: "skipped_missing",
                  labelBn: field.labelBn,
                  selector,
                  durationMs,
                  step: activeStep.id
                };
                await emitEvent(
                  { type: "FIELD_MISSING", labelBn: field.labelBn, labelEn: field.labelEn },
                  { fieldResults: { ...fieldResults } }
                );
              } else if (result.status === "skipped_unmapped") {
                stepHadUnresolved = true;
                fieldResults[field.from] = {
                  status: "unmapped",
                  labelBn: field.labelBn,
                  selector,
                  durationMs,
                  step: activeStep.id
                };
                await emitEvent(
                  { type: "FIELD_UNMAPPED", labelBn: field.labelBn, labelEn: field.labelEn },
                  { fieldResults: { ...fieldResults } }
                );
              } else if (result.reasonCode === "option_ambiguous" && result.candidates?.length) {
                fieldResults[field.from] = {
                  status: "ambiguous",
                  labelBn: field.labelBn,
                  selector,
                  reasonCode: result.reasonCode,
                  durationMs,
                  step: activeStep.id
                };
                highlightElement(selector, "#C8102E");
                await emitEvent(
                  { type: "FIELD_MISSING", labelBn: field.labelBn, labelEn: field.labelEn },
                  {
                    status: "waiting_captcha",
                    needsYou: {
                      kind: "choice",
                      fieldFrom: field.from,
                      messageBn: `\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: "${field.labelBn}" \u0998\u09B0\u099F\u09BF\u09B0 \u099C\u09A8\u09CD\u09AF \u09A8\u09BF\u099A\u09C7\u09B0 \u09B8\u09A0\u09BF\u0995 \u09AC\u09BF\u0995\u09B2\u09CD\u09AA\u099F\u09BF \u09AC\u09C7\u099B\u09C7 \u09A8\u09BF\u09A8\u0964`,
                      candidates: result.candidates
                    },
                    fieldResults: { ...fieldResults }
                  }
                );
                const resolution = await waitForUserAction();
                clearHighlights();
                if (resolution.type === "choice" && resolution.fieldFrom === field.from) {
                  choices[field.from] = resolution.choice;
                  const retry = await fillField(
                    {
                      from: field.from,
                      selector,
                      type: field.type,
                      labelBn: field.labelBn,
                      labelEn: field.labelEn,
                      format: field.format,
                      valueMap: field.valueMap
                    },
                    resolution.choice,
                    filesByKey,
                    activeEnv,
                    { fetchFileBytes: fetchFileViaBackground, forceRefill: true }
                  );
                  if (retry.ok) {
                    fieldResults[field.from] = {
                      status: "filled",
                      labelBn: field.labelBn,
                      selector,
                      step: activeStep.id
                    };
                  } else {
                    stepHadUnresolved = true;
                    fieldResults[field.from] = {
                      status: "failed",
                      labelBn: field.labelBn,
                      selector,
                      reasonCode: retry.reasonCode,
                      step: activeStep.id
                    };
                  }
                }
              } else {
                const mappedStatus = result.reasonCode === "element_not_found" ? "not_found" : "failed";
                fieldResults[field.from] = {
                  status: mappedStatus,
                  labelBn: field.labelBn,
                  selector,
                  reasonCode: result.reasonCode,
                  durationMs,
                  step: activeStep.id
                };
                if (valueToFill !== void 0 && valueToFill !== null && String(valueToFill).trim() !== "") {
                  highlightElement(selector, "#C8102E");
                  await emitEvent(
                    { type: "FIELD_MISSING", labelBn: field.labelBn, labelEn: field.labelEn },
                    {
                      status: "waiting_captcha",
                      needsYou: {
                        kind: "field",
                        fieldFrom: field.from,
                        messageBn: `\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: "${field.labelBn}" \u0998\u09B0\u099F\u09BF \u09A8\u09BF\u099C\u09C7 \u09AA\u09C2\u09B0\u09A3 \u0995\u09B0\u09C7 "\u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09A8" \u099A\u09BE\u09AA\u09C1\u09A8\u0964`,
                        value: String(valueToFill)
                      },
                      fieldResults: { ...fieldResults }
                    }
                  );
                  await waitForUserAction();
                  clearHighlights();
                  fieldResults[field.from] = {
                    status: "filled",
                    labelBn: field.labelBn,
                    selector,
                    step: activeStep.id
                  };
                } else {
                  stepHadUnresolved = true;
                }
              }
              await syncProgress();
              await sleep(100);
            }
            const filledCount = Object.values(fieldResults).filter((f) => f.status === "filled").length;
            const stepFilled = activeStep.fields.filter((f) => fieldResults[f.from]?.status === "filled").length;
            const captchaSel = isCheckpointVisible("captcha");
            if (captchaSel && !announcedCaptcha) {
              announcedCaptcha = true;
              await syncProgress();
              highlightElement(captchaSel, "#C8102E");
              await emitEvent(
                { type: "CHECKPOINT_CAPTCHA" },
                {
                  status: "waiting_captcha",
                  needsYou: {
                    kind: "captcha",
                    messageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u0995\u09CD\u09AF\u09BE\u09AA\u099A\u09BE \u09B2\u09BF\u0996\u09C1\u09A8\u0964 \u09B2\u09C7\u0996\u09BE \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964"
                  },
                  checkpointMessageBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09BE\u099C: \u0995\u09CD\u09AF\u09BE\u09AA\u099A\u09BE \u09B2\u09BF\u0996\u09C1\u09A8\u0964 \u09B2\u09C7\u0996\u09BE \u09B9\u09B2\u09C7 \u0986\u09AE\u09BF \u09A8\u09BF\u099C\u09C7\u0987 \u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u0964",
                  filledCount,
                  totalFieldCount: totalFields,
                  fieldResults: { ...fieldResults }
                }
              );
              await waitForDomChangeOrTick(500);
              continue;
            }
            if (stepHadUnresolved) {
              await emitEvent(
                { type: "STEP_DONE", stepNumber: activeStep.stepNumber, filled: stepFilled, total: activeStep.fields.length },
                {
                  status: "waiting_captcha",
                  needsYou: {
                    kind: "field",
                    messageBn: '\u098F\u0987 \u09A7\u09BE\u09AA\u09C7\u09B0 \u09AC\u09BE\u0995\u09BF \u0998\u09B0\u0997\u09C1\u09B2\u09CB \u0986\u09AA\u09A8\u09BF \u09AA\u09C2\u09B0\u09A3 \u0995\u09B0\u09C1\u09A8, \u09A4\u09BE\u09B0\u09AA\u09B0 "\u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09A8" \u099A\u09BE\u09AA\u09C1\u09A8\u0964'
                  },
                  filledCount,
                  totalFieldCount: totalFields,
                  fieldResults: { ...fieldResults }
                }
              );
              await waitForUserAction();
            }
            completedSteps.add(activeStep.id);
            await syncProgress();
            await emitEvent(
              {
                type: "STEP_DONE",
                stepNumber: activeStep.stepNumber,
                filled: stepFilled,
                total: activeStep.fields.length
              },
              {
                filledCount,
                totalFieldCount: totalFields,
                fieldResults: { ...fieldResults }
              }
            );
            const autoNextEnabled = currentState?.autoNext !== false;
            if (activeStep.next && !activeStep.final && !currentState?.dryRun) {
              const nextSel = getSelectorForEnv(activeStep.next.selector, activeStep.next.liveSelector);
              if (!isTodoSelector(nextSel)) {
                const nextBtn = document.querySelector(nextSel);
                if (nextBtn instanceof HTMLElement) {
                  if (!activeStep.next.autoClick || !autoNextEnabled) {
                    highlightElement(nextSel, "#006A4E");
                  } else {
                    const nextRes = safeClick(nextBtn, "next", {
                      stepIsFinal: activeStep.final,
                      stepRequiredComplete: !stepHadUnresolved,
                      isMarkedNext: true,
                      neverClickSelectors: fieldMap.neverClick
                    });
                    if (!nextRes.ok) {
                      await emitEvent({ type: "BLOCKED_CLICK", reasonCode: nextRes.reasonCode || "blocked" });
                      highlightElement(nextSel, "#006A4E");
                    } else {
                      const advanced = await waitForStepChange(activeStep.id, 5e3);
                      if (!advanced) {
                        const validationErrors = collectVisibleValidationErrors();
                        const errMsg = validationErrors.length ? `\u09AA\u09B0\u09AC\u09B0\u09CD\u09A4\u09C0 \u09A7\u09BE\u09AA\u09C7 \u09AF\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF: ${validationErrors.join(", ")}` : '\u09AA\u09B0\u09AC\u09B0\u09CD\u09A4\u09C0 \u09A7\u09BE\u09AA\u09C7 \u09AF\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964 \u09AB\u09B0\u09CD\u09AE\u09C7\u09B0 \u09A4\u09CD\u09B0\u09C1\u099F\u09BF \u09A0\u09BF\u0995 \u0995\u09B0\u09C7 "\u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09A8" \u099A\u09BE\u09AA\u09C1\u09A8\u0964';
                        await emitEvent(
                          { type: "ERROR_OCCURRED", messageBn: errMsg },
                          {
                            status: "waiting_captcha",
                            needsYou: {
                              kind: "next_failed",
                              messageBn: errMsg
                            }
                          }
                        );
                        await waitForUserAction();
                      }
                    }
                  }
                }
              }
            }
          }
          await waitForDomChangeOrTick(500);
        }
      } finally {
        document.removeEventListener("submit", submitGuard, true);
      }
    } finally {
      removeAiCursor();
      if (!isEmbedded) removeOverlay();
      isRunnerActive = false;
    }
  }
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "RUN_ON_CURRENT_TAB") {
      runAutofill().catch(() => {
      });
    } else if (msg.type === "CAPTURE_PAGE_SNAPSHOT") {
      const snapshot = buildPageSnapshot(document, window.location.href, snapshotRefMap);
      sendResponse({ ok: true, snapshot });
      return true;
    } else if (msg.type === "HIGHLIGHT_REF") {
      const target = resolveSnapshotRefElement(msg.ref, snapshotRefMap);
      if (!target || !(target instanceof HTMLElement)) {
        sendResponse({ ok: false, error: "Unknown element ref" });
        return true;
      }
      clearHighlights();
      target.dataset.dishariPrevOutline = target.style.outline;
      target.dataset.dishariPrevShadow = target.style.boxShadow;
      target.style.outline = "3px solid #C8102E";
      target.style.boxShadow = "0 0 0 4px rgba(200,16,46,0.22)";
      highlightedElements.push(target);
      try {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch {
        target.scrollIntoView();
      }
      glideCursorTo(target, "\u098F\u0996\u09BE\u09A8\u09C7 \u09A6\u09C7\u0996\u09C1\u09A8", prefersReducedMotion()).catch(() => {
      });
      sendResponse({ ok: true });
      return true;
    } else if (msg.type === "FILL_BOARD_RESULT_FORM") {
      try {
        const { examType, examYear, board, roll, registration } = msg.fields;
        const setVal = (selectors, val) => {
          if (!val) return;
          for (const sel of selectors) {
            const el = document.querySelector(sel);
            if (!el) continue;
            if (el.tagName.toLowerCase() === "select") {
              const selEl = el;
              const lower = val.trim().toLowerCase();
              const opt = Array.from(selEl.options).find(
                (o) => o.value.toLowerCase() === lower || o.text.trim().toLowerCase().includes(lower)
              );
              if (opt) {
                selEl.value = opt.value;
                selEl.dispatchEvent(new Event("change", { bubbles: true }));
              }
            } else {
              el.value = val;
              el.dispatchEvent(new Event("input", { bubbles: true }));
              el.dispatchEvent(new Event("change", { bubbles: true }));
            }
            break;
          }
        };
        setVal(["#exam", 'select[name="exam"]'], examType);
        setVal(["#year", 'select[name="year"]'], examYear);
        setVal(["#board", 'select[name="board"]'], board);
        setVal(["#roll", 'input[name="roll"]'], roll);
        setVal(["#reg", 'input[name="reg"]'], registration);
        clearHighlights();
        const captchaEl = document.querySelector('#value_s, input[name="value_s"], input[name*="captcha" i]');
        if (captchaEl) {
          captchaEl.dataset.dishariPrevOutline = captchaEl.style.outline;
          captchaEl.dataset.dishariPrevShadow = captchaEl.style.boxShadow;
          captchaEl.style.outline = "3px solid #C8102E";
          captchaEl.style.boxShadow = "0 0 0 4px rgba(200,16,46,0.22)";
          highlightedElements.push(captchaEl);
          captchaEl.focus();
          glideCursorTo(captchaEl, "\u0995\u09CD\u09AF\u09BE\u09AA\u099A\u09BE \u09B2\u09BF\u0996\u09C1\u09A8", prefersReducedMotion()).catch(() => {
          });
        }
        sendResponse({ ok: true });
      } catch {
        sendResponse({ ok: false, error: "Failed to fill board result form" });
      }
      return true;
    } else if (msg.type === "HIGHLIGHT_FIELD" && msg.selector) {
      clearHighlights();
      highlightElement(msg.selector, "#C8102E");
    } else if (msg.type === "RESUME_RUN" && activeAssistResolver) {
      const resolver = activeAssistResolver;
      activeAssistResolver = null;
      resolver({ type: "resume" });
    } else if (msg.type === "RESOLVE_CHOICE" && activeAssistResolver) {
      const resolver = activeAssistResolver;
      activeAssistResolver = null;
      resolver({ type: "choice", fieldFrom: msg.fieldFrom, choice: msg.choice });
    }
  });
  function checkBoardResultPage() {
    if (!window.location.hostname.includes("educationboardresults.gov.bd")) return;
    const bodyText = document.body?.innerText || "";
    if (/GPA|Grade Sheet|Subject Wise Grade/i.test(bodyText) && document.querySelector("table")) {
      chrome.runtime.sendMessage({
        type: "BOARD_RESULT_DETECTED",
        html: document.documentElement.outerHTML,
        url: window.location.href
      }).catch(() => {
      });
    }
  }
  if (typeof window !== "undefined") {
    checkBoardResultPage();
  }
  chrome.runtime.sendMessage(
    { type: "RUNNER_READY", url: window.location.href, embedded: isEmbedded },
    () => {
      runAutofill().catch(() => {
      });
    }
  );
})();
//# sourceMappingURL=runner.js.map
