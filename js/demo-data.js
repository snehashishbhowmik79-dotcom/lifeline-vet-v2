/**
 * Lifeline VET — Clearly fake, realistic demo dataset (Tripura, India)
 * Used ONLY in Demo Mode (localStorage). Zero real personal data.
 */

import { addDaysISO, makeAvatarSvg, todayISO } from './utils.js';

export function buildDemoSeed() {
  const today = todayISO();
  return {
    users: {
      demo_client: {
        uid: 'demo_client',
        role: 'client',
        verified: true,
        name: 'Pradip Saha (Demo)',
        phone: '9862000101',
        email: 'client.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_vet_1: {
        uid: 'demo_vet_1',
        role: 'doctor',
        verified: true,
        name: 'Dr. Anirban Chakraborty',
        phone: '9862000201',
        email: 'anirban.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_vet_2: {
        uid: 'demo_vet_2',
        role: 'doctor',
        verified: true,
        name: 'Dr. Rina Debbarma',
        phone: '9862000202',
        email: 'rina.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_vet_3: {
        uid: 'demo_vet_3',
        role: 'doctor',
        verified: true,
        name: 'Dr. Subrata Das',
        phone: '9862000203',
        email: 'subrata.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_vet_4: {
        uid: 'demo_vet_4',
        role: 'doctor',
        verified: true,
        name: 'Dr. Kaushik Roy',
        phone: '9862000204',
        email: 'kaushik.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_vet_pending: {
        uid: 'demo_vet_pending',
        role: 'doctor',
        verified: false,
        name: 'Dr. Moumita Sen',
        phone: '9862000299',
        email: 'moumita.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_shop_1: {
        uid: 'demo_shop_1',
        role: 'shop',
        verified: true,
        name: 'Gomati Vet Pharma',
        phone: '9862000301',
        email: 'gomati.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_shop_2: {
        uid: 'demo_shop_2',
        role: 'shop',
        verified: true,
        name: 'Tripura Animal Care Medicals',
        phone: '9862000302',
        email: 'tripuracare.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_shop_3: {
        uid: 'demo_shop_3',
        role: 'shop',
        verified: true,
        name: 'Surjyamani Vet Store',
        phone: '9862000303',
        email: 'surjyamani.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      },
      demo_admin: {
        uid: 'demo_admin',
        role: 'admin',
        verified: true,
        name: 'Lifeline Team Admin (Demo)',
        phone: '',
        email: 'admin.demo@lifeline.local',
        language: 'en',
        consentAccepted: true
      }
    },

    vets: {
      demo_vet_1: {
        uid: 'demo_vet_1',
        name: 'Dr. Anirban Chakraborty',
        subtitle: 'Solo vet',
        clinicName: 'Banamalipur Pet & Cattle Care',
        city: 'Agartala',
        phone: '9862000201',
        fee: 600,
        availableNow: true,
        species: ['Dog', 'Cat', 'Cow', 'Goat'],
        lat: 23.8315,
        lng: 91.2868,
        regNo: '657 (T.V.C. Demo)',
        about: 'Dr. Anirban Chakraborty (B.V.Sc. & A.H.) is a veterinary clinician focused on preventive medicine, dairy cattle health, and companion animal care in Agartala. Demo profile for preview.',
        photoUrl: makeAvatarSvg('Dr. Anirban Chakraborty', 165, '#F8C936'),
        slots: ['Today 11:00 AM', 'Today 4:30 PM', 'Tomorrow 9:30 AM', 'Tomorrow 5:00 PM'],
        services: [
          { name: 'Online consultation', price: 600, note: 'Phone / video general guidance' },
          { name: 'Home visit', price: 800, note: 'Within Agartala municipal area' },
          { name: 'Vaccination at home', price: 500, note: 'Visit fee; vaccine separate' },
          { name: 'Clinic checkup', price: 400, note: 'Routine examination' }
        ],
        templates: [
          {
            title: 'Routine Deworming Support',
            items: [
              { name: 'Albendazole bolus 600mg', qty: 2, instr: 'As directed by vet after feeding' }
            ]
          },
          {
            title: 'Mild Fever & Pain Follow-up',
            items: [
              { name: 'Meloxicam inj 1.5 mg/ml', qty: 1, instr: 'Vet administration only' },
              { name: 'ORS Vet Sachet', qty: 4, instr: 'Dissolve in clean water' }
            ]
          }
        ]
      },
      demo_vet_2: {
        uid: 'demo_vet_2',
        name: 'Dr. Rina Debbarma',
        subtitle: 'Companion & Livestock Clinic',
        clinicName: 'Udaipur Veterinary Clinic',
        city: 'Udaipur, Gomati',
        phone: '9862000202',
        fee: 500,
        availableNow: true,
        species: ['Cow', 'Buffalo', 'Goat', 'Dog', 'Cat'],
        lat: 23.5333,
        lng: 91.4833,
        regNo: '529 (T.V.C. Demo)',
        about: 'Dr. Rina Debbarma (B.V.Sc. & A.H., M.V.Sc. Veterinary Medicine) works with dairy farmers and pet owners across Gomati district on vaccination planning and general wellness. Demo profile.',
        photoUrl: makeAvatarSvg('Dr. Rina Debbarma', 195, '#F8C936'),
        slots: ['Today 10:30 AM', 'Today 3:00 PM', 'Tomorrow 10:00 AM', 'Tomorrow 4:00 PM'],
        services: [
          { name: 'Online consultation', price: 500, note: 'Video/voice follow-up' },
          { name: 'Home visit', price: 750, note: 'Udaipur & nearby blocks' },
          { name: 'Vaccination at home', price: 550, note: 'Herd or pet visit' },
          { name: 'Clinic consultation', price: 350, note: 'At Udaipur clinic' }
        ],
        templates: []
      },
      demo_vet_3: {
        uid: 'demo_vet_3',
        name: 'Dr. Subrata Das',
        subtitle: 'Poultry & Dairy Practice',
        clinicName: 'North Tripura Vet Care',
        city: 'Dharmanagar',
        phone: '9862000203',
        fee: 450,
        availableNow: false,
        species: ['Cow', 'Pig', 'Poultry', 'Goat'],
        lat: 24.3667,
        lng: 92.1667,
        regNo: '308 (T.V.C. Demo)',
        about: 'Dr. Subrata Das (B.V.Sc. & A.H.) advises livestock and poultry keepers on biosecurity, seasonal vaccination drives, and nutrition in North Tripura. Demo profile.',
        photoUrl: makeAvatarSvg('Dr. Subrata Das', 142, '#F8C936'),
        slots: ['Tomorrow 9:00 AM', 'Tomorrow 2:30 PM', 'Friday 11:00 AM'],
        services: [
          { name: 'Online consultation', price: 450, note: 'Flock or dairy advisory' },
          { name: 'Farm visit', price: 900, note: 'On-site herd inspection' },
          { name: 'Vaccination camp visit', price: 600, note: 'Group animal scheduling' }
        ],
        templates: []
      },
      demo_vet_4: {
        uid: 'demo_vet_4',
        name: 'Dr. Kaushik Roy',
        subtitle: 'Solo vet',
        clinicName: 'Krishnanagar Animal Care',
        city: 'Agartala',
        phone: '9862000204',
        fee: 550,
        availableNow: false,
        species: ['Dog', 'Cat', 'Horse'],
        lat: null,
        lng: null,
        regNo: '701 (T.V.C. Demo)',
        about: 'Dr. Kaushik Roy provides small-animal general consultations and nutrition guidance. Clinic map location is not yet saved (demo example of unlocated doctor listed last).',
        photoUrl: makeAvatarSvg('Dr. Kaushik Roy', 215, '#F8C936'),
        slots: ['Tomorrow 6:00 PM', 'Saturday 10:00 AM'],
        services: [
          { name: 'Clinic checkup', price: 550, note: 'By appointment' },
          { name: 'Online consultation', price: 450, note: 'Follow-up advice' }
        ],
        templates: []
      }
    },

    shops: {
      demo_shop_1: {
        uid: 'demo_shop_1',
        shopName: 'Gomati Vet Pharma',
        phone: '9862000301',
        address: 'Motorstand Road, Agartala',
        lat: 23.8295,
        lng: 91.2810,
        stock: [
          { name: 'Meloxicam inj 1.5 mg/ml', qty: 18 },
          { name: 'ORS Vet Sachet', qty: 32 },
          { name: 'Albendazole bolus 600mg', qty: 40 },
          { name: 'Ivermectin 1% 10ml', qty: 3 }
        ]
      },
      demo_shop_2: {
        uid: 'demo_shop_2',
        shopName: 'Tripura Animal Care Medicals',
        phone: '9862000302',
        address: 'Battala Market, Agartala',
        lat: 23.8260,
        lng: 91.2735,
        stock: [
          { name: 'Meloxicam inj 1.5 mg/ml', qty: 9 },
          { name: 'ORS Vet Sachet', qty: 16 },
          { name: 'Calcium Liquid 500ml', qty: 12 },
          { name: 'Liver Tonic Vet 200ml', qty: 4 }
        ]
      },
      demo_shop_3: {
        uid: 'demo_shop_3',
        shopName: 'Surjyamani Vet Store',
        phone: '9862000303',
        address: 'Central Road, Udaipur',
        lat: 23.5350,
        lng: 91.4860,
        stock: [
          { name: 'ORS Vet Sachet', qty: 24 },
          { name: 'Albendazole bolus 600mg', qty: 20 },
          { name: 'Povidone-Iodine 5% 100ml', qty: 14 }
        ]
      }
    },

    animals: [
      {
        id: 'ani_demo_1',
        ownerUid: 'demo_client',
        name: 'Gauri',
        species: 'Cow',
        breed: 'Sahiwal cross',
        age: '4 years',
        weight: '310 kg',
        allergies: 'None noted',
        earTag: 'TR-1920-004821',
        vaccines: [
          { vaccineId: 'cow_fmd', vaccine: 'FMD (Foot & Mouth Disease)', lastGiven: addDaysISO(today, -372), intervalDays: 365, nextDue: addDaysISO(today, -7) },
          { vaccineId: 'cow_hsbq', vaccine: 'HS-BQ (Combined)', lastGiven: addDaysISO(today, -350), intervalDays: 365, nextDue: addDaysISO(today, 15) },
          { vaccineId: 'cow_deworm', vaccine: 'Deworming', lastGiven: addDaysISO(today, -45), intervalDays: 120, nextDue: addDaysISO(today, 75) }
        ]
      },
      {
        id: 'ani_demo_2',
        ownerUid: 'demo_client',
        name: 'Bittu',
        species: 'Dog',
        breed: 'Indie',
        age: '2 years',
        weight: '16 kg',
        allergies: 'Sensitive to chicken bones',
        earTag: '',
        vaccines: [
          { vaccineId: 'dog_rabies', vaccine: 'Anti-Rabies (ARV)', lastGiven: addDaysISO(today, -355), intervalDays: 365, nextDue: addDaysISO(today, 10) },
          { vaccineId: 'dog_dhppi', vaccine: 'DHPPi (7-in-1 / 9-in-1)', lastGiven: addDaysISO(today, -120), intervalDays: 365, nextDue: addDaysISO(today, 245) },
          { vaccineId: 'dog_deworm', vaccine: 'Deworming', lastGiven: addDaysISO(today, -95), intervalDays: 90, nextDue: addDaysISO(today, -5) }
        ]
      }
    ],

    appts: [
      {
        id: 'appt_demo_1',
        clientUid: 'demo_client',
        doctorUid: 'demo_vet_1',
        animalId: 'ani_demo_1',
        serviceName: 'Home visit',
        servicePrice: 800,
        slot: 'Last week 10:30 AM',
        status: 'Done',
        createdAt: addDaysISO(today, -6),
        visit: {
          complaint: 'Mild stiffness & reduced appetite',
          notes: 'Keep resting in dry shade with fresh clean water. Follow up if appetite does not return within 48 hours.',
          rx: [
            { name: 'Meloxicam inj 1.5 mg/ml', qty: 1, instr: 'Follow vet instruction only' },
            { name: 'ORS Vet Sachet', qty: 4, instr: 'Mix 1 sachet per litre water' }
          ]
        },
        shopUid: 'demo_shop_1',
        rating: null
      }
    ],

    orders: [
      {
        id: 'ord_demo_1',
        clientUid: 'demo_client',
        vetUid: 'demo_vet_1',
        shopUid: 'demo_shop_1',
        apptId: 'appt_demo_1',
        status: 'quoted',
        createdAt: addDaysISO(today, -5),
        items: [
          { name: 'Meloxicam inj 1.5 mg/ml', qty: 1, instr: 'Follow vet instruction only' },
          { name: 'ORS Vet Sachet', qty: 4, instr: 'Mix 1 sachet per litre water' }
        ],
        reply: [
          { name: 'Meloxicam inj 1.5 mg/ml', available: true, price: 110, note: 'Fresh batch' },
          { name: 'ORS Vet Sachet', available: true, price: 32, note: 'Per sachet' }
        ]
      },
      {
        id: 'ord_demo_2',
        clientUid: 'demo_client',
        vetUid: 'demo_vet_1',
        shopUid: 'demo_shop_2',
        apptId: 'appt_demo_1',
        status: 'quoted',
        createdAt: addDaysISO(today, -5),
        items: [
          { name: 'Meloxicam inj 1.5 mg/ml', qty: 1, instr: 'Follow vet instruction only' },
          { name: 'ORS Vet Sachet', qty: 4, instr: 'Mix 1 sachet per litre water' }
        ],
        reply: [
          { name: 'Meloxicam inj 1.5 mg/ml', available: true, price: 105, note: 'In stock' },
          { name: 'ORS Vet Sachet', available: true, price: 30, note: 'Special pack' }
        ]
      }
    ],

    reviews: [
      { id: 'rev_1', doctorUid: 'demo_vet_2', clientUid: 'demo_c2', stars: 5, comment: 'Very calm and explained the cow vaccine schedule clearly.', createdAt: addDaysISO(today, -12) },
      { id: 'rev_2', doctorUid: 'demo_vet_2', clientUid: 'demo_c3', stars: 4, comment: 'Helpful follow-up notes for our goats.', createdAt: addDaysISO(today, -8) },
      { id: 'rev_3', doctorUid: 'demo_vet_2', clientUid: 'demo_c4', stars: 5, comment: 'Punctual home visit in Udaipur.', createdAt: addDaysISO(today, -3) }
    ],

    notices: [
      {
        id: 'not_demo_1',
        title: 'District FMD Vaccination Camp (Demo Notice)',
        species: 'Cow',
        area: 'Agartala',
        start: addDaysISO(today, -2),
        end: addDaysISO(today, 14),
        body: 'Sample awareness notice: Contact your local veterinary dispensary to confirm free FMD vaccination slots for cattle and buffaloes.',
        contact: 'Local Veterinary Office (Demo)',
        source: 'Sample Tripura ARDD Notice'
      },
      {
        id: 'not_demo_2',
        title: 'Anti-Rabies Pet Awareness Week (Demo)',
        species: 'Dog',
        area: 'All',
        start: addDaysISO(today, -4),
        end: addDaysISO(today, 10),
        body: 'Keep your pet dog and cat anti-rabies boosters up to date. Bring your animal health card to the nearest clinic.',
        contact: 'Agartala Municipal Sample Desk',
        source: 'Sample Awareness Bulletin'
      },
      {
        id: 'not_demo_expired',
        title: 'Past Monsoon Deworming Camp (Expired)',
        species: 'Goat',
        area: 'Udaipur',
        start: addDaysISO(today, -60),
        end: addDaysISO(today, -20),
        body: 'This expired notice should be automatically hidden in the client feed.',
        contact: 'Sample Desk',
        source: 'Archive'
      }
    ],

    auditLogs: [
      {
        id: 'aud_1',
        adminUid: 'demo_admin',
        action: 'verify_doctor',
        target: 'demo_vet_1 (Dr. Anirban Chakraborty)',
        createdAt: addDaysISO(today, -15)
      }
    ],

    counters: {
      remindersOpened: 4,
      apptsCompleted: 1,
      ordersSent: 2,
      shopReplies: 2
    },

    rateLimits: {}
  };
}
