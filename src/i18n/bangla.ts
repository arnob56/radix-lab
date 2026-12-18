import type {
  Base,
  BitWidth,
  ComplementResult,
  InvalidParsedRadix,
  ValidConversionBundle,
} from '../engine/types';

export type Language = 'en' | 'bn';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toBnDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export const BN_BASE_NAME: Record<Base, string> = {
  2: 'বাইনারি',
  8: 'অক্টাল',
  10: 'দশমিক',
  16: 'হেক্সাডেসিমেল',
};

export const BN_BASE_FULL: Record<Base, string> = {
  2: 'বাইনারি (ভিত্তি ২)',
  8: 'অক্টাল (ভিত্তি ৮)',
  10: 'দশমিক (ভিত্তি ১০)',
  16: 'হেক্সাডেসিমেল (ভিত্তি ১৬)',
};

const BN_ALLOWED_DIGITS: Record<Base, string> = {
  2: '0 এবং 1',
  8: '0 থেকে 7 পর্যন্ত অঙ্ক',
  10: '0 থেকে 9 পর্যন্ত অঙ্ক',
  16: '0 থেকে 9 এবং A থেকে F পর্যন্ত প্রতীক',
};

export function formatRadixErrorBn(parsed: InvalidParsedRadix, base: Base): string {
  if (parsed.invalidChar === '.') {
    return 'একটি সংখ্যায় একাধিক রেডিক্স পয়েন্ট (দশমিক বিন্দু) ব্যবহার করা যাবে না।';
  }
  if (parsed.invalidChar !== undefined && parsed.invalidIndex !== undefined) {
    return `${BN_BASE_FULL[base]} পদ্ধতিতে '${parsed.invalidChar}' প্রতীকটি গ্রহণযোগ্য নয় (${toBnDigits(
      parsed.invalidIndex + 1,
    )} নং ঘরে)। এই পদ্ধতিতে কেবল ${BN_ALLOWED_DIGITS[base]} ব্যবহার করা যায়।`;
  }
  return `অনুগ্রহ করে একটি সঠিক ${BN_BASE_NameOrFull(base)} সংখ্যা লিখুন (${BN_ALLOWED_DIGITS[base]})।`;
}

function BN_BASE_NameOrFull(base: Base): string {
  return BN_BASE_FULL[base];
}

export function formatDivisionRoleBn(role?: 'LSB (first remainder)' | 'MSB (last remainder)'): string {
  if (role === 'LSB (first remainder)') return 'LSB (প্রথম ভাগশেষ)';
  if (role === 'MSB (last remainder)') return 'MSB (শেষ ভাগশেষ)';
  return '';
}

export function buildShortcutBangla(
  bundle: ValidConversionBundle,
): { title: string; badge: string; whyFaster: string; steps: string[] } {
  const { fromBase, toBase, parsed, outputs, shortcut } = bundle;
  const fromName = BN_BASE_NAME[fromBase];
  const toName = BN_BASE_NAME[toBase];

  if (shortcut.kind === 'identity') {
    return {
      title: `${BN_BASE_FULL[fromBase]}-এর প্রমিত রূপ`,
      badge: 'সরাসরি স্থানীয় মান যাচাই',
      whyFaster:
        'উৎস ও গন্তব্য ভিত্তি একই হওয়ায় কোনো ভাগ বা গুণের প্রয়োজন নেই; শুধু পূর্ণাংশের বামের অপ্রয়োজনীয় শূন্য এবং ভগ্নাংশের ডানের অতিরিক্ত শূন্য বাদ দিলেই চলবে।',
      steps: [
        `পূর্ণাংশের বাম পাশের অতিরিক্ত শূন্য বাদ দিয়ে প্রমিত রূপ নেওয়া হলো (${outputs[toBase].intStr})।`,
        parsed.hasRadixPoint
          ? `দশমিক বিন্দুর পরের অংশ প্রমিত রূপে সাজানো হলো (${outputs[toBase].fracStr || 'নেই'})।`
          : 'সংখ্যাটিতে কোনো ভগ্নাংশ নেই।',
      ],
    };
  }

  if (shortcut.kind === 'bit-grouping') {
    const partnerBase = fromBase === 2 ? toBase : fromBase;
    const width = partnerBase === 8 ? 3 : 4;
    const widthBn = toBnDigits(width);
    const partnerBn = toBnDigits(partnerBase);
    const weightCode = width === 3 ? '4-2-1' : '8-4-2-1';

    if (fromBase === 2) {
      return {
        title: `${widthBn}-বিট (${weightCode}) গ্রুপিং কৌশল`,
        badge: `${partnerBn} = ২^${widthBn} -> প্রতি ${widthBn} বিটে ১টি অঙ্ক`,
        whyFaster: `${toName} পদ্ধতির ভিত্তি ${partnerBn} (= ২^${widthBn}) হওয়ায় মাঝখানে দশমিকে নেওয়ার কোনো দরকার নেই। প্রতি ${widthBn}টি বাইনারি বিট সরাসরি ১টি ${toName} অঙ্কের সমান।`,
        steps: [
          `রেডিক্স পয়েন্ট (বিন্দু) থেকে বাম দিকে পূর্ণাংশের বিটগুলোকে ${widthBn}টি করে বিটের গ্রুপে ভাগ করুন (বামে বিট কম থাকলে প্রয়োজনমতো 0 বসিয়ে ${widthBn} বিট পূর্ণ করুন)।`,
          outputs[2].fracStr.length > 0 || parsed.fracDigits.length > 0
            ? `রেডিক্স পয়েন্ট থেকে ডান দিকে ভগ্নাংশের বিটগুলোকেও ${widthBn}টি করে বিটের গ্রুপে ভাগ করুন (ডানে বিট কম থাকলে ডানে 0 বসিয়ে পূর্ণ করুন)।`
            : 'সংখ্যাটিতে কোনো ভগ্নাংশ নেই।',
          `এবার প্রতিটি গ্রুপের নিচে ${weightCode} মান ধরে যেখানে যেখানে 1 আছে সেই মানগুলো যোগ করলেই সরাসরি ${toName} উত্তর পেয়ে যাবেন।`,
        ],
      };
    }

    return {
      title: `${widthBn}-বিট (${weightCode}) ভাঙার কৌশল`,
      badge: `১টি ${fromName} অঙ্ক = ${widthBn}টি বাইনারি বিট`,
      whyFaster: `${fromName} পদ্ধতির ভিত্তি ${partnerBn} (= ২^${widthBn}) হওয়ায় দশমিক সংখ্যায় রূপান্তর না করেই প্রতিটি অঙ্ককে আলাদাভাবে ${widthBn} বিট বাইনারিতে লিখে ফেলা যায়।`,
      steps: [
        `প্রতিটি ${fromName} অঙ্ককে ${weightCode} নিয়ম অনুযায়ী তার নিজস্ব ${widthBn}-বিট বাইনারি মানে ভেঙে লিখুন।`,
        'পূর্ণাংশ ও ভগ্নাংশের মাঝখানের বিন্দুটি ঠিক একই জায়গায় রাখুন।',
        'সবশেষে পূর্ণাংশের বাম প্রান্তের ও ভগ্নাংশের ডান প্রান্তের অপ্রয়োজনীয় শূন্য বাদ দিলেই নির্ভুল বাইনারি মান পাওয়া যাবে।',
      ],
    };
  }

  if (shortcut.kind === 'binary-bridge') {
    const srcWidth = fromBase === 8 ? 3 : 4;
    const dstWidth = toBase === 8 ? 3 : 4;
    const srcCode = srcWidth === 3 ? '4-2-1' : '8-4-2-1';
    const dstCode = dstWidth === 3 ? '4-2-1' : '8-4-2-1';

    return {
      title: 'বাইনারির মাধ্যমে সরাসরি রূপান্তর কৌশল',
      badge: `${toBnDigits(srcWidth)}-বিট -> বাইনারি -> ${toBnDigits(dstWidth)}-বিট`,
      whyFaster: `${fromName} থেকে ${toName}-এ যেতে আগে দশমিকে নিয়ে আবার ভাগ-গুণ করা অনেক সময়সাপেক্ষ। বাইনারিকে সেতু হিসেবে ব্যবহার করলে কয়েক সেকেন্ডেই নির্ভুল উত্তর বের করা যায়।`,
      steps: [
        `১ম ধাপ: প্রতিটি ${fromName} অঙ্ককে ${srcCode} নিয়মে ${toBnDigits(srcWidth)}-বিট বাইনারিতে ভেঙে পাশাপাশি লিখুন।`,
        `২য় ধাপ: রেডিক্স পয়েন্টের (বিন্দুর) অবস্থান ঠিক রেখে পূর্ণাংশে ডান থেকে বামে এবং ভগ্নাংশে বাম থেকে ডানে নতুন করে ${toBnDigits(dstWidth)}টি করে বিটের গ্রুপ তৈরি করুন।`,
        `৩য় ধাপ: প্রতিটি নতুন গ্রুপকে ${dstCode} নিয়মে যোগ করে সরাসরি ${toName} অঙ্ক বসিয়ে দিন।`,
      ],
    };
  }

  if (shortcut.kind === 'power-weights') {
    const activeWeights = (shortcut.powerWeights ?? [])
      .filter((w) => w.bit === '1')
      .map((w) => w.weightStr);

    if (fromBase === 10) {
      return {
        title: '২-এর ঘাতের স্থানীয় মান মিলিয়ে বের করার কৌশল',
        badge: '128 · 64 · 32 · 16 · 8 · 4 · 2 · 1 · .5 · .25',
        whyFaster:
          'ছোট বা মাঝারি সংখ্যার ক্ষেত্রে পুরো ভাগ-ছক না এঁকে ২-এর ঘাতের কোন কোন মান যোগ করলে সংখ্যাটি মেলে, তা দেখেই মুহূর্তে বাইনারি লেখা যায়।',
        steps: [
          '২-এর ঘাতের মানগুলো বড় থেকে ছোট ক্রমে সাজান (... 64, 32, 16, 8, 4, 2, 1 এবং বিন্দুর পরে 0.5, 0.25, 0.125)।',
          'প্রদত্ত সংখ্যার সমান বা তার চেয়ে ছোট সবচেয়ে বড় মানটির নিচে 1 বসান এবং বাকি অংশের জন্য একই কাজ রিপিট করুন; বাকি ঘরগুলোতে 0 বসান।',
          activeWeights.length > 0
            ? `এখানে ব্যবহৃত স্থানীয় মানগুলো হলো: ${activeWeights.join(' + ')}${
                outputs[2].terminates ? '' : ' + ...'
              }।`
            : 'এখানে সব ঘরের মান 0।',
        ],
      };
    }

    return {
      title: 'শুধু সক্রিয় (1) বিটের স্থানীয় মান যোগ করার কৌশল',
      badge: '1-বিটের মান যোগ, 0-বিট বাদ',
      whyFaster:
        'প্রতিটি বিটের জন্য আলাদা গুণ না লিখে, শুধু যে ঘরগুলোতে 1 আছে তাদের স্থানীয় মান যোগ করলেই সরাসরি দশমিক মান পাওয়া যায়।',
      steps: [
        'বিন্দুর বাম দিকে ডান থেকে বামে 1, 2, 4, 8, 16, 32... এবং ডান দিকে 0.5, 0.25, 0.125... স্থানীয় মান ধরুন।',
        'যেসব বিটের মান 0, সেগুলো হিসাব থেকে বাদ দিন।',
        activeWeights.length > 0
          ? `শুধু 1 থাকা ঘরগুলোর মান যোগ করুন: ${activeWeights.join(' + ')} = ${outputs[10].formatted.replace(/^-/, '')}।`
          : 'কোনো ঘরে 1 না থাকায় যোগফল 0।',
      ],
    };
  }

  // Horner / Binary-chunk hybrid (8/16 <-> 10)
  const nonDecBase = fromBase === 10 ? toBase : fromBase;
  const nonDecName = BN_BASE_NAME[nonDecBase];
  const width = nonDecBase === 16 ? 4 : 3;
  const code = width === 4 ? '8-4-2-1' : '4-2-1';

  if (fromBase !== 10) {
    return {
      title: 'ক্রমিক গুণ-যোগ (Horner) ও বাইনারি খণ্ড কৌশল',
      badge: `${toBnDigits(fromBase)} দিয়ে পর্যায়ক্রমিক গুণ ও যোগ`,
      whyFaster: `${toBnDigits(fromBase)}^3 বা ${toBnDigits(fromBase)}^4-এর মতো বড় ঘাত মুখস্থ না রেখে বাম দিক থেকে প্রতি ধাপে ${toBnDigits(fromBase)} দিয়ে গুণ করে পরের অঙ্ক যোগ করলেই সহজে দশমিক মান বের হয়।`,
      steps: [
        `সর্ববামের অঙ্ক (${parsed.intDigits[0]}) দিয়ে হিসাব শুরু করুন।`,
        `প্রতি ধাপে প্রাপ্ত ফলকে ${fromBase} দিয়ে গুণ করে ডান পাশের পরবর্তী অঙ্কটি যোগ করুন।`,
        parsed.fracDigits.length > 0
          ? `ভগ্নাংশের (.${parsed.fracDigits}) জন্য প্রতিটি অঙ্ককে ${toBnDigits(width)}-বিট (${code}) বাইনারিতে ভেঙে 0.5, 0.25, 0.125... যোগ করলে হিসাব আরও সহজ হয়।`
          : `বিকল্পভাবে প্রতিটি ${fromName} অঙ্ককে ${toBnDigits(width)}-বিট বাইনারিতে ভেঙেও দ্রুত যাচাই করতে পারেন।`,
      ],
    };
  }

  return {
    title: `বাইনারির মাধ্যমে দ্রুত ${nonDecName} নির্ণয়`,
    badge: `দশমিক -> বাইনারি -> ${toBnDigits(width)}-বিট গ্রুপ`,
    whyFaster: `${toBnDigits(nonDecBase)} দিয়ে বড় সংখ্যাকে ভাগ ও ভাগশেষ বের করার চেয়ে আগে ২-এর ঘাতে বাইনারি বের করে ${toBnDigits(width)}-বিট (${code}) গ্রুপে সাজানো অনেক সহজ।`,
    steps: [
      'প্রথমে ২-এর ঘাতের ধারা (64, 32, 16, 8, 4, 2, 1, .5, .25, .125) মিলিয়ে সংখ্যাটির বাইনারি রূপ লিখে নিন।',
      `এরপর বিন্দুর বামে ও ডানে ${toBnDigits(width)}টি করে বিট নিয়ে (${code}) গ্রুপ তৈরি করুন।`,
      `প্রতিটি গ্রুপের যোগফল বসালেই সরাসরি ${nonDecName} মান (${outputs[toBase].formatted}) পাওয়া যাবে।`,
    ],
  };
}

export function formatComplementValidationBn(
  encoded: ComplementResult,
  bitWidth: BitWidth,
): string {
  const wBn = toBnDigits(bitWidth);
  if (!encoded.ok) {
    if (encoded.error?.includes('Fractional part does not terminate')) {
      return `প্রদত্ত ভগ্নাংশটি ${toBnDigits(encoded.fracBits)}টি বাইনারি ভগ্নাংশ বিটে নিঃশেষে প্রকাশ করা যায় না। .5, .25, .125 বা .625 জাতীয় ভগ্নাংশ ব্যবহার করুন অথবা ভগ্নাংশ বিট বাড়ান।`;
    }
    return 'অনুগ্রহ করে একটি সঠিক ধনাত্মক বা ঋণাত্মক দশমিক সংখ্যা লিখুন (যেমন: -42, 19 বা -5.25)।';
  }
  if (!encoded.twosValid) {
    return `${encoded.formattedDecimal} সংখ্যাটি ${wBn}-বিট ২-এর পরিপূরকের ধারণক্ষমতার ([${encoded.twosMinDec}, +${encoded.twosMaxDec}]) বাইরে। অনুগ্রহ করে ১৬-বিট বা ৩২-বিট নির্বাচন করুন।`;
  }
  if (!encoded.onesValid) {
    return `${wBn}-বিট ১-এর পরিপূরকের সীমা ${encoded.onesMinDec} থেকে +${encoded.onesMaxDec} পর্যন্ত (কারণ সব বিট 1 হলে তা -0 নির্দেশ করে)। তাই ${encoded.formattedDecimal} সংখ্যাটি ১-এর পরিপূরকে ধারণ করা না গেলেও ২-এর পরিপূরকে (${encoded.twosBits}) সঠিকভাবে প্রকাশ করা যায়।`;
  }
  return '';
}
