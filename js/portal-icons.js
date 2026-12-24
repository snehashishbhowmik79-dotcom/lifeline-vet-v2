/**
 * Lifeline VET — Custom Vector Illustrations for the 1st Page Portal Sections
 * Ultra-lightweight inline SVGs (zero network requests, offline-ready, crisp in Light & Dark mode).
 */

export const PORTAL_SVG = {
  /** Man standing happily with his dog */
  client: `
  <svg viewBox="0 0 180 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Man standing with dog">
    <!-- Soft backdrop -->
    <circle cx="90" cy="68" r="54" fill="#DDF3EC"/>
    <ellipse cx="90" cy="122" rx="64" ry="9" fill="#BFE4D7"/>
    <!-- Floating heart -->
    <path d="M98 30 C98 25 91 22 88 27 C85 22 78 25 78 30 C78 36 88 43 88 43 C88 43 98 36 98 30 Z" fill="#F8C936"/>
    <!-- Leash -->
    <path d="M77 77 Q90 92 103 86" fill="none" stroke="#146C5A" stroke-width="2.4" stroke-linecap="round"/>

    <!-- MAN standing on left -->
    <!-- Legs / shoes -->
    <rect x="49" y="88" width="11" height="30" rx="5" fill="#1F3B4D"/>
    <rect x="64" y="88" width="11" height="30" rx="5" fill="#1F3B4D"/>
    <ellipse cx="52" cy="120" rx="7.5" ry="4" fill="#374151"/>
    <ellipse cx="71" cy="120" rx="7.5" ry="4" fill="#374151"/>
    <!-- Torso / teal shirt -->
    <path d="M44 58 C44 51 50 48 62 48 C74 48 80 51 80 58 L78 91 L46 91 Z" fill="#146C5A"/>
    <!-- Shirt collar -->
    <path d="M56 49 L62 56 L68 49" fill="#FFFFFF"/>
    <!-- Left arm relaxed -->
    <path d="M45 58 C38 66 37 76 41 84" fill="none" stroke="#146C5A" stroke-width="9" stroke-linecap="round"/>
    <circle cx="42" cy="86" r="4.5" fill="#D99B72"/>
    <!-- Right arm holding leash -->
    <path d="M76 58 L79 75" fill="none" stroke="#146C5A" stroke-width="9" stroke-linecap="round"/>
    <circle cx="77" cy="77" r="4.5" fill="#D99B72"/>
    <!-- Neck & head -->
    <rect x="57" y="40" width="10" height="10" rx="4" fill="#D99B72"/>
    <circle cx="62" cy="32" r="14" fill="#E3AA82"/>
    <!-- Hair -->
    <path d="M48 31 C47 18 56 14 64 15 C73 16 77 22 76 31 C73 25 66 23 59 24 C53 25 50 28 48 31 Z" fill="#2A2421"/>
    <!-- Eyes & smile -->
    <circle cx="57" cy="32" r="1.8" fill="#1F2937"/>
    <circle cx="67" cy="32" r="1.8" fill="#1F2937"/>
    <path d="M57 38 Q62 42 67 38" fill="none" stroke="#7C4A2D" stroke-width="1.8" stroke-linecap="round"/>

    <!-- DOG standing on right -->
    <!-- Wagging tail -->
    <path d="M135 90 Q148 80 146 68" fill="none" stroke="#C98A42" stroke-width="6" stroke-linecap="round"/>
    <!-- Legs -->
    <rect x="106" y="100" width="7" height="20" rx="3.5" fill="#B57630"/>
    <rect x="115" y="102" width="7" height="18" rx="3.5" fill="#C98A42"/>
    <rect x="128" y="100" width="7" height="20" rx="3.5" fill="#B57630"/>
    <ellipse cx="109" cy="121" rx="5" ry="2.8" fill="#9A6124"/>
    <ellipse cx="118" cy="121" rx="5" ry="2.8" fill="#B57630"/>
    <ellipse cx="131" cy="121" rx="5" ry="2.8" fill="#9A6124"/>
    <!-- Body -->
    <rect x="102" y="84" width="38" height="22" rx="11" fill="#D99B52"/>
    <!-- Chest patch -->
    <ellipse cx="106" cy="94" rx="6" ry="9" fill="#FBE8C8"/>
    <!-- Collar -->
    <rect x="101" y="82" width="12" height="5" rx="2.5" fill="#E11D48"/>
    <circle cx="103" cy="87" r="2.8" fill="#F8C936"/>
    <!-- Head -->
    <circle cx="106" cy="73" r="13" fill="#D99B52"/>
    <!-- Floppy ears -->
    <ellipse cx="95" cy="73" rx="4.5" ry="9" transform="rotate(14 95 73)" fill="#9A6124"/>
    <ellipse cx="117" cy="74" rx="4.5" ry="9" transform="rotate(-14 117 74)" fill="#9A6124"/>
    <!-- Snout -->
    <ellipse cx="104" cy="78" rx="7" ry="5.5" fill="#FBE8C8"/>
    <ellipse cx="103" cy="75.5" rx="2.8" ry="2" fill="#2A2421"/>
    <!-- Eyes & tongue -->
    <circle cx="101" cy="70" r="1.8" fill="#1F2937"/>
    <circle cx="110" cy="70" r="1.8" fill="#1F2937"/>
    <path d="M101 80 Q103.5 84 106 80" fill="#F43F5E"/>
  </svg>`,

  /** Veterinary doctor with stethoscope & paw-heart badge */
  doctor: `
  <svg viewBox="0 0 180 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Veterinary doctor">
    <circle cx="90" cy="68" r="54" fill="#FFF3C4"/>
    <ellipse cx="90" cy="122" rx="58" ry="8" fill="#F3E098"/>
    <!-- Medical cross badge top-left -->
    <circle cx="44" cy="38" r="13" fill="#146C5A"/>
    <rect x="41.5" y="31" width="5" height="14" rx="1.5" fill="#FFFFFF"/>
    <rect x="37" y="35.5" width="14" height="5" rx="1.5" fill="#FFFFFF"/>
    <!-- Small paw accent top-right -->
    <g transform="translate(124,28)">
      <circle cx="8" cy="14" r="6" fill="#F59E0B"/>
      <circle cx="2" cy="6" r="2.6" fill="#F59E0B"/>
      <circle cx="8" cy="3" r="2.6" fill="#F59E0B"/>
      <circle cx="14" cy="6" r="2.6" fill="#F59E0B"/>
    </g>

    <!-- White lab coat -->
    <path d="M52 120 L55 76 C56 64 66 58 90 58 C114 58 124 64 125 76 L128 120 Z" fill="#FFFFFF" stroke="#DCE2DA" stroke-width="2"/>
    <!-- Scrubs V-neck -->
    <path d="M77 58 L90 88 L103 58 Z" fill="#146C5A"/>
    <!-- Coat lapels -->
    <path d="M77 58 L71 84 L90 92 L82 62 Z" fill="#F3F6F4"/>
    <path d="M103 58 L109 84 L90 92 L98 62 Z" fill="#F3F6F4"/>
    <!-- Pocket + pen -->
    <rect x="103" y="96" width="14" height="13" rx="2" fill="#F3F6F4" stroke="#DCE2DA" stroke-width="1.2"/>
    <rect x="107" y="90" width="3" height="10" rx="1" fill="#EAB308"/>

    <!-- Stethoscope -->
    <path d="M76 62 C70 78 70 96 76 102" fill="none" stroke="#1F2937" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="76" cy="105" r="5.5" fill="#4B5563" stroke="#1F2937" stroke-width="2"/>
    <circle cx="76" cy="105" r="2.2" fill="#E5E7EB"/>
    <path d="M104 62 C110 74 110 82 106 86" fill="none" stroke="#1F2937" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="106" cy="88" r="3" fill="#1F2937"/>

    <!-- Neck & Head -->
    <rect x="82" y="48" width="16" height="14" rx="6" fill="#D99B72"/>
    <circle cx="90" cy="36" r="19" fill="#E6AE86"/>
    <!-- Hair -->
    <path d="M71 34 C71 17 81 12 90 12 C100 12 109 18 109 34 C105 25 99 21 90 22 C81 22 75 26 71 34 Z" fill="#1F2937"/>
    <!-- Ears -->
    <circle cx="71" cy="37" r="3.5" fill="#E6AE86"/>
    <circle cx="109" cy="37" r="3.5" fill="#E6AE86"/>
    <!-- Glasses -->
    <rect x="76" y="31" width="11" height="8" rx="3" fill="none" stroke="#374151" stroke-width="1.8"/>
    <rect x="93" y="31" width="11" height="8" rx="3" fill="none" stroke="#374151" stroke-width="1.8"/>
    <line x1="87" y1="35" x2="93" y2="35" stroke="#374151" stroke-width="1.8"/>
    <!-- Eyes & smile -->
    <circle cx="81.5" cy="35" r="1.7" fill="#1F2937"/>
    <circle cx="98.5" cy="35" r="1.7" fill="#1F2937"/>
    <path d="M84 44 Q90 49 96 44" fill="none" stroke="#7C4A2D" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  /** Veterinary medicine shop storefront */
  shop: `
  <svg viewBox="0 0 180 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Veterinary medicine shop">
    <circle cx="90" cy="68" r="54" fill="#E0F2FE"/>
    <ellipse cx="90" cy="122" rx="64" ry="8" fill="#BFDBFE"/>
    <!-- Building body -->
    <rect x="38" y="48" width="104" height="72" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Roof sign -->
    <rect x="54" y="24" width="72" height="22" rx="6" fill="#0F5647"/>
    <circle cx="90" cy="35" r="8" fill="#FFFFFF"/>
    <rect x="88" y="29.5" width="4" height="11" rx="1" fill="#16A34A"/>
    <rect x="84.5" y="33" width="11" height="4" rx="1" fill="#16A34A"/>
    <!-- Striped Awning -->
    <path d="M32 52 L148 52 L142 68 L38 68 Z" fill="#146C5A"/>
    <path d="M49 52 L67 52 L65 68 L47 68 Z" fill="#FFFFFF"/>
    <path d="M83 52 L101 52 L99 68 L81 68 Z" fill="#FFFFFF"/>
    <path d="M117 52 L135 52 L133 68 L115 68 Z" fill="#FFFFFF"/>
    <!-- Scallop bottom of awning -->
    <circle cx="46" cy="68" r="8" fill="#146C5A"/>
    <circle cx="62" cy="68" r="8" fill="#FFFFFF"/>
    <circle cx="78" cy="68" r="8" fill="#146C5A"/>
    <circle cx="94" cy="68" r="8" fill="#FFFFFF"/>
    <circle cx="110" cy="68" r="8" fill="#146C5A"/>
    <circle cx="126" cy="68" r="8" fill="#FFFFFF"/>
    <circle cx="138" cy="68" r="6" fill="#146C5A"/>
    <!-- Display window -->
    <rect x="48" y="80" width="46" height="28" rx="4" fill="#E0F2FE" stroke="#94A3B8" stroke-width="1.5"/>
    <!-- Medicine bottles inside window -->
    <rect x="55" y="90" width="9" height="14" rx="2" fill="#F8C936"/>
    <rect x="57" y="87" width="5" height="3" rx="1" fill="#B45309"/>
    <rect x="68" y="86" width="10" height="18" rx="2" fill="#146C5A"/>
    <rect x="70" y="93" width="6" height="5" fill="#FFFFFF"/>
    <!-- Pill capsule -->
    <g transform="translate(80,96) rotate(-30)">
      <rect x="0" y="0" width="10" height="5" rx="2.5" fill="#EF4444"/>
      <rect x="5" y="0" width="5" height="5" rx="2.5" fill="#FFFFFF"/>
    </g>
    <!-- Shop Door -->
    <rect x="104" y="80" width="26" height="40" rx="4" fill="#0F5647"/>
    <rect x="108" y="85" width="18" height="16" rx="2" fill="#BAE6FD"/>
    <circle cx="125" cy="106" r="2.2" fill="#F8C936"/>
    <!-- Base step -->
    <rect x="33" y="116" width="114" height="6" rx="3" fill="#94A3B8"/>
  </svg>`,

  /** Admin verification & security portal */
  admin: `
  <svg viewBox="0 0 180 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Admin portal shield">
    <circle cx="90" cy="68" r="54" fill="#EDE9FE"/>
    <ellipse cx="90" cy="122" rx="54" ry="8" fill="#DDD6FE"/>
    <!-- Clipboard behind shield -->
    <rect x="44" y="34" width="52" height="68" rx="7" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/>
    <rect x="58" y="29" width="24" height="10" rx="4" fill="#4F46E5"/>
    <rect x="52" y="48" width="32" height="5" rx="2.5" fill="#CBD5E1"/>
    <rect x="52" y="60" width="26" height="5" rx="2.5" fill="#CBD5E1"/>
    <rect x="52" y="72" width="30" height="5" rx="2.5" fill="#CBD5E1"/>
    <rect x="52" y="84" width="22" height="5" rx="2.5" fill="#CBD5E1"/>

    <!-- Gear accent top-right -->
    <g transform="translate(116,28)">
      <circle cx="16" cy="16" r="10" fill="#F8C936"/>
      <circle cx="16" cy="16" r="4.5" fill="#EDE9FE"/>
      <rect x="14" y="2" width="4" height="6" rx="1" fill="#F8C936"/>
      <rect x="14" y="24" width="4" height="6" rx="1" fill="#F8C936"/>
      <rect x="2" y="14" width="6" height="4" rx="1" fill="#F8C936"/>
      <rect x="24" y="14" width="6" height="4" rx="1" fill="#F8C936"/>
    </g>

    <!-- Main Security Shield -->
    <path d="M104 42 L138 54 L138 78 C138 98 122 111 104 118 C86 111 70 98 70 78 L70 54 Z" fill="#146C5A" stroke="#FFFFFF" stroke-width="3"/>
    <path d="M104 49 L131 59 L131 78 C131 94 118 104 104 110 C90 104 77 94 77 78 L77 59 Z" fill="#1B856F"/>
    <!-- Checkmark inside shield -->
    <path d="M90 79 L100 89 L119 69" fill="none" stroke="#F8C936" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`
};
