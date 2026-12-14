import type { TimelineEntry } from '../types/messages'

export type NarrationEvent =
  | { type: 'FILLING_FIELD'; labelBn: string; labelEn: string }
  | { type: 'STEP_DONE'; stepNumber: number; filled: number; total: number }
  | { type: 'CHECKPOINT_LOGIN' }
  | { type: 'CHECKPOINT_FACE_VERIFICATION' }
  | { type: 'CHECKPOINT_CAPTCHA' }
  | { type: 'CHECKPOINT_OTP' }
  | { type: 'CHECKPOINT_PAYMENT' }
  | { type: 'NEEDS_REVIEW'; filled: number; total: number }
  | { type: 'FIELD_MISSING'; labelBn: string; labelEn: string }
  | { type: 'FIELD_UNMAPPED'; labelBn: string; labelEn: string }
  | { type: 'DONE_TRACKING'; trackingNumber: string }
  | { type: 'SESSION_EXPIRED' }
  | { type: 'TAB_CLOSED' }
  | { type: 'BLOCKED_CLICK'; reasonCode: string }
  | { type: 'ERROR_OCCURRED'; messageBn: string; messageEn?: string }

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function toBnDigits(n: number): string {
  return String(n)
    .split('')
    .map((ch) => BN_DIGITS[Number(ch)] ?? ch)
    .join('')
}

export function buildSummaryText(filled: number, total: number): { bn: string; en: string } {
  const remaining = Math.max(0, total - filled)
  if (remaining === 0) {
    return {
      bn: `${toBnDigits(total)}টির মধ্যে ${toBnDigits(filled)}টি ঘর পূরণ করেছি`,
      en: `Filled ${filled} of ${total} fields`,
    }
  }
  return {
    bn: `${toBnDigits(total)}টির মধ্যে ${toBnDigits(filled)}টি ঘর পূরণ করেছি, ${toBnDigits(remaining)}টি আপনার দরকার`,
    en: `Filled ${filled} of ${total} fields, ${remaining} need your attention`,
  }
}

export function narrateEvent(event: NarrationEvent): Omit<TimelineEntry, 'id' | 'timestamp'> {
  switch (event.type) {
    case 'FILLING_FIELD':
      return {
        event: event.type,
        messageBn: `এখন ${event.labelBn} বসাচ্ছি…`,
        messageEn: `Filling ${event.labelEn}…`,
        level: 'info',
      }
    case 'STEP_DONE': {
      const summary = buildSummaryText(event.filled, event.total)
      return {
        event: event.type,
        messageBn: `ধাপ ${toBnDigits(event.stepNumber)} সম্পন্ন — ${summary.bn}`,
        messageEn: `Step ${event.stepNumber} complete — ${summary.en}`,
        level: 'success',
      }
    }
    case 'CHECKPOINT_LOGIN':
      return {
        event: event.type,
        messageBn:
          'আপনার কাজ: নির্বাচন কমিশনের সাইটে লগইন করুন (এনআইডি, জন্ম তারিখ, পাসওয়ার্ড, ওটিপি ও ফেস ভেরিফিকেশন)। শেষ হলে আমি নিজেই চালিয়ে যাব।',
        messageEn: 'Your turn: Please log in on the EC portal. I will resume automatically once logged in.',
        level: 'warning',
      }
    case 'CHECKPOINT_FACE_VERIFICATION':
      return {
        event: event.type,
        messageBn: 'আপনার কাজ: NID Wallet অ্যাপে ফেস ভেরিফিকেশন সম্পন্ন করুন। শেষ হলে আমি নিজেই চালিয়ে যাব।',
        messageEn: 'Your turn: Please complete NID Wallet face verification. I will resume automatically.',
        level: 'warning',
      }
    case 'CHECKPOINT_CAPTCHA':
      return {
        event: event.type,
        messageBn: 'এবার ক্যাপচা আপনি লিখুন, আমি অপেক্ষা করছি',
        messageEn: 'Please solve the CAPTCHA, I am waiting',
        level: 'warning',
      }
    case 'CHECKPOINT_OTP':
      return {
        event: event.type,
        messageBn: 'এবার ওটিপি (OTP) আপনি লিখুন, আমি অপেক্ষা করছি',
        messageEn: 'Please enter the OTP, I am waiting',
        level: 'warning',
      }
    case 'CHECKPOINT_PAYMENT':
      return {
        event: event.type,
        messageBn: 'এবার ফি পরিশোধ আপনি সম্পন্ন করুন, আমি অপেক্ষা করছি',
        messageEn: 'Please complete the fee payment, I am waiting',
        level: 'warning',
      }
    case 'NEEDS_REVIEW': {
      const summary = buildSummaryText(event.filled, event.total)
      return {
        event: event.type,
        messageBn: `পর্যালোচনা প্রয়োজন (${summary.bn})। সব তথ্য যাচাই করে নিজে 'আবেদন জমা দিন' বাটনে চাপ দিন।`,
        messageEn: `Ready for your review (${summary.en}). Please verify and click Submit yourself.`,
        level: 'warning',
      }
    }
    case 'FIELD_MISSING':
      return {
        event: event.type,
        messageBn: `এই তথ্যটি আপনার লকারে নেই: ${event.labelBn}`,
        messageEn: `Missing from your locker: ${event.labelEn}`,
        level: 'warning',
      }
    case 'FIELD_UNMAPPED':
      return {
        event: event.type,
        messageBn: `এই ঘরটি লাইভ পোর্টালে এখনো ম্যাপ করা হয়নি: ${event.labelBn}`,
        messageEn: `This field is not mapped for the live portal yet: ${event.labelEn}`,
        level: 'warning',
      }
    case 'DONE_TRACKING':
      return {
        event: event.type,
        messageBn: `আবেদন জমা হয়েছে, ট্র্যাকিং নম্বর সংরক্ষণ করেছি: ${event.trackingNumber}`,
        messageEn: `Application submitted, tracking number saved: ${event.trackingNumber}`,
        level: 'success',
      }
    case 'SESSION_EXPIRED':
      return {
        event: event.type,
        messageBn: 'সেশনের মেয়াদ শেষ হয়েছে। দিশারী থেকে আবার শুরু করুন।',
        messageEn: 'Fill session expired. Please restart from Dishari.',
        level: 'error',
      }
    case 'TAB_CLOSED':
      return {
        event: event.type,
        messageBn: 'সরকারি পোর্টালের ট্যাব বন্ধ হয়ে গেছে, অটো-ফিল থামানো হয়েছে।',
        messageEn: 'Portal tab was closed; autofill stopped safely.',
        level: 'error',
      }
    case 'BLOCKED_CLICK':
      return {
        event: event.type,
        messageBn: `নিরাপত্তার কারণে স্বয়ংক্রিয় ক্লিক থামানো হয়েছে (${event.reasonCode})।`,
        messageEn: `Blocked unsafe click (${event.reasonCode}).`,
        level: 'warning',
      }
    case 'ERROR_OCCURRED':
      return {
        event: event.type,
        messageBn: event.messageBn,
        messageEn: event.messageEn || 'An error occurred during autofill.',
        level: 'error',
      }
  }
}
