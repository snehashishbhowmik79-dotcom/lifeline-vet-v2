/**
 * Lifeline VET — Basic Rule-Based Photo Guidance
 * Explicitly NOT AI and NOT a diagnosis.
 */

import { getLang } from './i18n.js';

export function evaluatePhotoCheck({ sign, eating, urgentSigns }) {
  const bn = getLang() === 'bn';
  const mustSee = bn
    ? 'এটি রোগ নির্ণয় নয়। অনুগ্রহ করে পশুচিকিৎসক দেখান।'
    : 'This is not a diagnosis. Please see a vet.';

  if (urgentSigns === 'yes') {
    return {
      level: 'danger',
      headline: bn ? 'জরুরি সতর্কতা: এখনই পশুচিকিৎসকের সাথে যোগাযোগ করুন' : 'Urgent warning: Contact a vet right now',
      points: bn
        ? [
            'শ্বাসকষ্ট, অতিরিক্ত রক্তপাত বা হঠাৎ পড়ে যাওয়া জরুরি অবস্থা হতে পারে।',
            'প্রাণীটিকে শান্ত ও নিরাপদ স্থানে রাখুন এবং কোনো ঘরোয়া ওষুধ দেবেন না।',
            '"চিকিৎসক" ট্যাব থেকে সবচেয়ে কাছের যাচাইকৃত চিকিৎসককে কল করুন।'
          ]
        : [
            'Breathing trouble, heavy bleeding, or sudden collapse can be emergencies.',
            'Keep the animal calm and safe; do not give home medicines.',
            'Open the Find Vet tab to call the nearest verified doctor.'
          ],
      disclaimer: mustSee
    };
  }

  const points = [];
  if (eating === 'no') {
    points.push(
      bn
        ? 'প্রাণীটি খাবার না খেলে শরীর দ্রুত দুর্বল হতে পারে — আজই চিকিৎসকের পরামর্শ নিন।'
        : 'Not eating is an important warning sign — arrange a vet check today.'
    );
  } else {
    points.push(
      bn
        ? 'প্রাণীটি স্বাভাবিকভাবে খাচ্ছে কি না ও জল পান করছে কি না নজর রাখুন।'
        : 'Continue monitoring appetite and fresh water intake.'
    );
  }

  const signTips = {
    skin: bn
      ? 'ত্বকের ক্ষত বা ফুসকুড়ি পরিষ্কার ও শুকনো রাখুন; প্রাণীকে চাটতে দেবেন না।'
      : 'Keep the skin area clean and dry, and prevent the animal from licking or scratching it.',
    limp: bn
      ? 'চলাফেরা কমিয়ে নরম ও শুকনো জায়গায় বিশ্রাম দিন এবং খুর বা পা টানাটানি করবেন না।'
      : 'Limit movement, provide soft dry bedding, and avoid forcing the limb.',
    eye: bn
      ? 'আলো ও ধুলো থেকে দূরে রাখুন; চোখে কোনো অননুমোদিত ড্রপ দেবেন না।'
      : 'Protect the eye from dust and do not apply unapproved drops.',
    fever: bn
      ? 'ছায়াযুক্ত জায়গায় রাখুন ও পরিষ্কার জল দিন; জোর করে খাবার দেবেন না।'
      : 'Keep the animal in shade with clean drinking water; avoid force-feeding.',
    other: bn
      ? 'ছবিটি আপনার পশুচিকিৎসকের সাথে শেয়ার করে সরাসরি পরামর্শ নিন।'
      : 'Save this photo to show your veterinarian during the consultation.'
  };
  points.push(signTips[sign] || signTips.other);

  return {
    level: eating === 'no' ? 'warn' : 'info',
    headline: bn ? 'সাধারণ প্রাথমিক নির্দেশিকা' : 'Basic General Guidance',
    points,
    disclaimer: mustSee
  };
}
