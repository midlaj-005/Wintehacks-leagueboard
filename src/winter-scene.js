/**
 * High-detail 3D-shaded inline SVG illustrations for the Amazon Winter Hacks
 * full-screen winter football stadium environment (left edge, right edge,
 * and connected snow-covered ground).
 */

function renderLeftWinterEdgeSvg() {
  return `
    <svg class="winter-edge-svg" viewBox="0 0 300 680" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="lPineDark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E5D46"/>
          <stop offset="55%" stop-color="#123D2E"/>
          <stop offset="100%" stop-color="#0B271E"/>
        </linearGradient>
        <linearGradient id="lPineBack" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#28665A"/>
          <stop offset="100%" stop-color="#143734"/>
        </linearGradient>
        <radialGradient id="lSnowBody" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="65%" stop-color="#E6F4FD"/>
          <stop offset="100%" stop-color="#B9DCF2"/>
        </radialGradient>
        <linearGradient id="lScarfRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#EF4444"/>
          <stop offset="100%" stop-color="#991B1B"/>
        </linearGradient>
        <linearGradient id="lGiftOrange" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFB84D"/>
          <stop offset="100%" stop-color="#E67E00"/>
        </linearGradient>
        <linearGradient id="lGiftNavy" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2B3E54"/>
          <stop offset="100%" stop-color="#131921"/>
        </linearGradient>
        <radialGradient id="lGlowWarm" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFE08A" stop-opacity="0.95"/>
          <stop offset="50%" stop-color="#FF9900" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#FF9900" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- Floating Snowflakes -->
      <g class="winter-float-slow" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="1.8" stroke-linecap="round">
        <path d="M56 64 V88 M44 76 H68 M48 68 L64 84 M64 68 L48 84"/>
        <path d="M138 118 V136 M129 127 H147 M132 121 L144 133 M144 121 L132 133"/>
        <path d="M42 204 V220 M34 212 H50 M36 206 L48 218 M48 206 L36 218"/>
      </g>

      <!-- Background Snow-Covered Pine Trees -->
      <g opacity="0.9">
        <rect x="24" y="472" width="14" height="44" rx="4" fill="#4A3222"/>
        <polygon points="31,268 -14,370 76,370" fill="url(#lPineBack)"/>
        <polygon points="31,328 -22,430 84,430" fill="url(#lPineBack)"/>
        <polygon points="31,384 -26,486 88,486" fill="url(#lPineBack)"/>
        <path d="M31 268 L11 312 Q24 318 32 308 Q42 320 51 312 Z" fill="#FFFFFF" opacity="0.92"/>
        <path d="M31 328 L5 376 Q22 384 34 374 Q46 384 58 376 Z" fill="#E9F7FF" opacity="0.88"/>
      </g>

      <!-- Small Foreground Snowy Pine -->
      <g>
        <rect x="176" y="544" width="12" height="36" rx="3" fill="#4A3222"/>
        <polygon points="182,422 142,494 222,494" fill="url(#lPineDark)"/>
        <polygon points="182,462 134,548 230,548" fill="url(#lPineDark)"/>
        <path d="M182 422 L166 452 Q178 460 184 452 Q192 460 198 452 Z" fill="#FFFFFF"/>
        <path d="M182 462 L159 500 Q176 508 184 500 Q196 508 205 500 Z" fill="#E8F7FF"/>
      </g>

      <!-- Main Decorated 3D Christmas Tree -->
      <g>
        <ellipse cx="96" cy="598" rx="78" ry="16" fill="#9BC8E2" opacity="0.42"/>
        <rect x="82" y="538" width="28" height="60" rx="6" fill="#543622"/>
        <!-- Tree Tiers -->
        <polygon points="96,178 34,302 158,302" fill="url(#lPineDark)"/>
        <polygon points="96,246 20,388 172,388" fill="url(#lPineDark)"/>
        <polygon points="96,322 6,472 186,472" fill="url(#lPineDark)"/>
        <polygon points="96,396 -6,554 198,554" fill="url(#lPineDark)"/>

        <!-- Snow frosting on boughs -->
        <path d="M96 178 L66 238 Q84 248 98 236 Q112 248 126 238 Z" fill="#FFFFFF" opacity="0.95"/>
        <path d="M52 332 Q74 344 96 332 Q118 344 140 332 L126 306 Q96 320 66 306 Z" fill="#EBF8FF" opacity="0.9"/>
        <path d="M32 426 Q64 440 96 424 Q128 440 160 426 L146 398 Q96 414 46 398 Z" fill="#EBF8FF" opacity="0.88"/>

        <!-- Garland Ribbons -->
        <path d="M58 286 Q96 312 134 286" stroke="#FF9900" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>
        <path d="M40 368 Q96 400 152 368" stroke="#DDF4FF" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>
        <path d="M24 456 Q96 494 168 456" stroke="#FF9900" stroke-width="4" stroke-linecap="round" opacity="0.9"/>

        <!-- Star Topper with Halo -->
        <circle cx="96" cy="168" r="34" fill="url(#lGlowWarm)" class="winter-twinkle"/>
        <polygon points="96,144 102,160 119,160 105,170 110,186 96,176 82,186 87,170 73,160 90,160" fill="#FFB84D" stroke="#FFF4D2" stroke-width="1.5"/>

        <!-- Glowing Ornaments -->
        <g class="winter-twinkle">
          <circle cx="84" cy="264" r="6.5" fill="#FF9900"/>
          <circle cx="114" cy="284" r="6" fill="#EF4444"/>
          <circle cx="66" cy="350" r="7" fill="#DDF4FF"/>
          <circle cx="126" cy="364" r="7" fill="#FF9900"/>
          <circle cx="92" cy="392" r="6.5" fill="#EF4444"/>
          <circle cx="52" cy="442" r="7.5" fill="#FF9900"/>
          <circle cx="142" cy="448" r="7" fill="#DDF4FF"/>
          <circle cx="102" cy="496" r="8" fill="#EF4444"/>
          <circle cx="42" cy="518" r="7.5" fill="#DDF4FF"/>
          <circle cx="152" cy="522" r="7.5" fill="#FF9900"/>
        </g>
      </g>

      <!-- Snowman with Red Scarf & Winter Hat -->
      <g transform="translate(154, 486)">
        <ellipse cx="44" cy="118" rx="36" ry="9" fill="#9BC8E2" opacity="0.45"/>
        <circle cx="44" cy="86" r="32" fill="url(#lSnowBody)" stroke="#CFE8F7" stroke-width="1.5"/>
        <circle cx="44" cy="46" r="23" fill="url(#lSnowBody)" stroke="#CFE8F7" stroke-width="1.5"/>
        <circle cx="44" cy="14" r="17" fill="url(#lSnowBody)" stroke="#CFE8F7" stroke-width="1.5"/>

        <path d="M22 44 L2 32 M7 35 L2 25" stroke="#5E3D26" stroke-width="3" stroke-linecap="round"/>
        <path d="M66 44 L86 30 M80 34 L86 24" stroke="#5E3D26" stroke-width="3" stroke-linecap="round"/>

        <path d="M28 28 Q44 36 60 28 L62 36 Q44 44 26 36 Z" fill="url(#lScarfRed)"/>
        <path d="M50 32 L58 58 L48 60 L43 34 Z" fill="url(#lScarfRed)"/>

        <rect x="24" y="-3" width="40" height="6" rx="3" fill="#131921"/>
        <rect x="30" y="-22" width="28" height="20" rx="4" fill="#232F3E"/>
        <rect x="30" y="-7" width="28" height="4" fill="#FF9900"/>

        <circle cx="38" cy="11" r="2.2" fill="#131921"/>
        <circle cx="50" cy="11" r="2.2" fill="#131921"/>
        <polygon points="44,14 57,17 44,20" fill="#FF9900"/>
        <circle cx="44" cy="48" r="2.5" fill="#232F3E"/>
        <circle cx="44" cy="59" r="2.5" fill="#232F3E"/>
        <circle cx="44" cy="78" r="2.5" fill="#232F3E"/>
      </g>

      <!-- Gift Boxes -->
      <g transform="translate(20, 562)">
        <rect x="0" y="14" width="44" height="36" rx="6" fill="url(#lGiftOrange)"/>
        <rect x="18" y="14" width="8" height="36" fill="#FFFFFF" opacity="0.92"/>
        <rect x="0" y="28" width="44" height="7" fill="#FFFFFF" opacity="0.92"/>
        <path d="M22 14 C14 4 8 10 18 14 M22 14 C30 4 36 10 26 14" stroke="#FFFFFF" stroke-width="3" fill="none"/>

        <rect x="52" y="22" width="36" height="28" rx="5" fill="url(#lGiftNavy)"/>
        <rect x="66" y="22" width="7" height="28" fill="#FF9900"/>
        <rect x="52" y="33" width="36" height="6" fill="#FF9900"/>
      </g>

      <!-- Snow-Covered Football -->
      <g transform="translate(114, 588)">
        <ellipse cx="18" cy="34" rx="18" ry="5" fill="#9BC8E2" opacity="0.45"/>
        <circle cx="18" cy="18" r="17" fill="#FFFFFF" stroke="#232F3E" stroke-width="1.8"/>
        <polygon points="18,10 25,15 22,23 14,23 11,15" fill="#131921"/>
        <path d="M18 10 V2 M25 15 L33 12 M22 23 L28 31 M14 23 L8 31 M11 15 L3 12" stroke="#232F3E" stroke-width="1.5"/>
        <path d="M5 10 Q18 2 31 10 Q24 14 18 11 Q11 14 5 10 Z" fill="#DDF4FF"/>
      </g>
    </svg>
  `;
}

function renderRightWinterEdgeSvg() {
  return `
    <svg class="winter-edge-svg" viewBox="0 0 300 680" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="rPineDark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E5D46"/>
          <stop offset="55%" stop-color="#123D2E"/>
          <stop offset="100%" stop-color="#0B271E"/>
        </linearGradient>
        <linearGradient id="rPineBack" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#28665A"/>
          <stop offset="100%" stop-color="#143734"/>
        </linearGradient>
        <radialGradient id="rSnowBody" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="65%" stop-color="#E6F4FD"/>
          <stop offset="100%" stop-color="#B9DCF2"/>
        </radialGradient>
        <radialGradient id="rLanternGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF2B2" stop-opacity="0.98"/>
          <stop offset="45%" stop-color="#FF9900" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="#FF9900" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="rGiftIce" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#DDF4FF"/>
          <stop offset="100%" stop-color="#7EC4EC"/>
        </linearGradient>
      </defs>

      <!-- Snowflake Decorations -->
      <g class="winter-float-slow" stroke="#FFFFFF" stroke-opacity="0.78" stroke-width="1.8" stroke-linecap="round">
        <path d="M236 74 V98 M224 86 H248 M228 78 L244 94 M244 78 L228 94"/>
        <path d="M164 134 V152 M155 143 H173 M158 137 L170 149 M170 137 L158 149"/>
        <path d="M254 222 V238 M246 230 H262 M248 224 L260 236 M260 224 L248 236"/>
      </g>

      <!-- Warm Winter Lantern on Snowy Post -->
      <g transform="translate(26, 360)">
        <rect x="20" y="54" width="8" height="176" rx="4" fill="#232F3E"/>
        <path d="M24 58 H54" stroke="#232F3E" stroke-width="6" stroke-linecap="round"/>
        <circle cx="52" cy="84" r="38" fill="url(#rLanternGlow)" class="winter-twinkle"/>
        <rect x="42" y="66" width="20" height="28" rx="4" fill="#FFDF85" stroke="#131921" stroke-width="2.5"/>
        <polygon points="38,66 52,54 66,66" fill="#131921"/>
        <path d="M40 58 Q52 50 64 58" fill="#FFFFFF" opacity="0.9"/>
      </g>

      <!-- Background Snowy Pine -->
      <g opacity="0.92">
        <rect x="256" y="476" width="14" height="46" rx="4" fill="#4A3222"/>
        <polygon points="263,276 218,376 308,376" fill="url(#rPineBack)"/>
        <polygon points="263,338 210,438 316,438" fill="url(#rPineBack)"/>
        <polygon points="263,392 204,492 322,492" fill="url(#rPineBack)"/>
        <path d="M263 276 L244 316 Q256 322 264 314 Q274 322 282 316 Z" fill="#FFFFFF" opacity="0.9"/>
      </g>

      <!-- Main Decorated Right Christmas Tree -->
      <g>
        <ellipse cx="204" cy="598" rx="76" ry="16" fill="#9BC8E2" opacity="0.42"/>
        <rect x="190" y="538" width="28" height="60" rx="6" fill="#543622"/>
        <polygon points="204,174 142,298 266,298" fill="url(#rPineDark)"/>
        <polygon points="204,244 128,386 280,386" fill="url(#rPineDark)"/>
        <polygon points="204,320 114,470 294,470" fill="url(#rPineDark)"/>
        <polygon points="204,394 102,554 306,554" fill="url(#rPineDark)"/>

        <path d="M204 174 L174 234 Q192 244 206 232 Q220 244 234 234 Z" fill="#FFFFFF" opacity="0.95"/>
        <path d="M160 328 Q182 340 204 328 Q226 340 248 328 L234 302 Q204 316 174 302 Z" fill="#EBF8FF" opacity="0.9"/>
        <path d="M140 424 Q172 438 204 422 Q236 438 268 424 L254 396 Q204 412 154 396 Z" fill="#EBF8FF" opacity="0.88"/>

        <path d="M166 284 Q204 310 242 284" stroke="#FF9900" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M148 366 Q204 398 260 366" stroke="#DDF4FF" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M132 454 Q204 492 276 454" stroke="#FF9900" stroke-width="4" stroke-linecap="round"/>

        <circle cx="204" cy="164" r="34" fill="url(#rLanternGlow)" class="winter-twinkle"/>
        <polygon points="204,140 210,156 227,156 213,166 218,182 204,172 190,182 195,166 181,156 198,156" fill="#FFB84D" stroke="#FFF4D2" stroke-width="1.5"/>

        <g class="winter-twinkle">
          <circle cx="192" cy="260" r="6.5" fill="#DDF4FF"/>
          <circle cx="222" cy="280" r="6" fill="#FF9900"/>
          <circle cx="174" cy="348" r="7" fill="#EF4444"/>
          <circle cx="234" cy="362" r="7" fill="#DDF4FF"/>
          <circle cx="200" cy="390" r="6.5" fill="#FF9900"/>
          <circle cx="160" cy="442" r="7.5" fill="#FF9900"/>
          <circle cx="248" cy="446" r="7" fill="#EF4444"/>
          <circle cx="208" cy="494" r="8" fill="#DDF4FF"/>
          <circle cx="152" cy="516" r="7.5" fill="#EF4444"/>
          <circle cx="258" cy="520" r="7.5" fill="#FF9900"/>
        </g>
      </g>

      <!-- Snowman with Football -->
      <g transform="translate(36, 488)">
        <ellipse cx="46" cy="118" rx="38" ry="9" fill="#9BC8E2" opacity="0.45"/>
        <circle cx="46" cy="86" r="32" fill="url(#rSnowBody)" stroke="#CFE8F7" stroke-width="1.5"/>
        <circle cx="46" cy="46" r="23" fill="url(#rSnowBody)" stroke="#CFE8F7" stroke-width="1.5"/>
        <circle cx="46" cy="14" r="17" fill="url(#rSnowBody)" stroke="#CFE8F7" stroke-width="1.5"/>

        <path d="M30 28 Q46 36 62 28 L64 36 Q46 44 28 36 Z" fill="#232F3E"/>
        <path d="M36 32 L28 58 L38 60 L43 34 Z" fill="#FF9900"/>

        <path d="M29 8 Q46 -12 63 8 Z" fill="#FF9900"/>
        <rect x="27" y="4" width="38" height="7" rx="3.5" fill="#131921"/>
        <circle cx="46" cy="-7" r="5" fill="#FFFFFF"/>

        <path d="M24 44 L4 34" stroke="#5E3D26" stroke-width="3" stroke-linecap="round"/>
        <path d="M68 44 L88 54" stroke="#5E3D26" stroke-width="3" stroke-linecap="round"/>

        <circle cx="40" cy="11" r="2.2" fill="#131921"/>
        <circle cx="52" cy="11" r="2.2" fill="#131921"/>
        <polygon points="46,14 33,17 46,20" fill="#FF9900"/>
        <circle cx="46" cy="48" r="2.5" fill="#131921"/>
        <circle cx="46" cy="60" r="2.5" fill="#131921"/>

        <g transform="translate(68, 84)">
          <circle cx="18" cy="18" r="17" fill="#FFFFFF" stroke="#131921" stroke-width="1.8"/>
          <polygon points="18,10 25,15 22,23 14,23 11,15" fill="#232F3E"/>
          <path d="M18 10 V2 M25 15 L33 12 M22 23 L28 31 M14 23 L8 31 M11 15 L3 12" stroke="#232F3E" stroke-width="1.5"/>
          <path d="M6 9 Q18 1 30 9 Q23 13 18 10 Q12 13 6 9 Z" fill="#DDF4FF"/>
        </g>
      </g>

      <!-- Christmas Presents -->
      <g transform="translate(198, 560)">
        <rect x="0" y="16" width="44" height="34" rx="6" fill="url(#rGiftIce)" stroke="#6DBCE8" stroke-width="1"/>
        <rect x="18" y="16" width="8" height="34" fill="#FF9900"/>
        <rect x="0" y="30" width="44" height="6" fill="#FF9900"/>
        <rect x="52" y="24" width="32" height="26" rx="5" fill="#DC2626"/>
        <rect x="65" y="24" width="6" height="26" fill="#FFFFFF"/>
        <rect x="52" y="34" width="32" height="5" fill="#FFFFFF"/>
      </g>
    </svg>
  `;
}

function renderBottomSnowGroundSvg() {
  return `
    <svg class="winter-ground-svg" viewBox="0 0 1920 190" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="groundBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#DDF4FF"/>
          <stop offset="100%" stop-color="#CBE8FA"/>
        </linearGradient>
        <linearGradient id="groundMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F6FBFF"/>
          <stop offset="100%" stop-color="#DCEFFA"/>
        </linearGradient>
        <linearGradient id="groundFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#E7F4FD"/>
        </linearGradient>
        <radialGradient id="groundOrbGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFE499" stop-opacity="0.95"/>
          <stop offset="55%" stop-color="#FF9900" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#FF9900" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- Back Distant Snow Drifts -->
      <path d="M0 98 Q220 38 460 88 T960 76 T1480 90 T1920 56 L1920 190 L0 190 Z" fill="url(#groundBack)"/>

      <!-- Distant Small Snow-Covered Pine Silhouettes -->
      <g fill="#194B3B" opacity="0.82">
        <polygon points="180,34 156,88 204,88"/>
        <polygon points="222,48 202,92 242,92"/>
        <polygon points="560,44 538,94 582,94"/>
        <polygon points="604,54 586,96 622,96"/>
        <polygon points="1310,46 1288,96 1332,96"/>
        <polygon points="1352,56 1334,98 1370,98"/>
        <polygon points="1700,36 1676,90 1724,90"/>
        <polygon points="1744,48 1724,92 1764,92"/>
      </g>
      <g fill="#FFFFFF" opacity="0.9">
        <polygon points="180,34 168,62 192,62"/>
        <polygon points="560,44 549,68 571,68"/>
        <polygon points="1310,46 1299,70 1321,70"/>
        <polygon points="1700,36 1688,64 1712,64"/>
      </g>

      <!-- Mid Snow Mound Layer -->
      <path d="M0 124 Q310 68 620 116 T1280 108 T1920 112 L1920 190 L0 190 Z" fill="url(#groundMid)"/>

      <!-- Mini Winter Stadium Goalpost & Snow-Covered Footballs along Ground -->
      <g transform="translate(895, 76)">
        <path d="M0 44 V10 H130 V44" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M4 10 H126" stroke="#232F3E" stroke-width="1.5" stroke-dasharray="4 4"/>
        <path d="M12 12 V42 M28 12 V42 M44 12 V42 M60 12 V42 M76 12 V42 M92 12 V42 M108 12 V42 M122 12 V42" stroke="#B4D7EE" stroke-width="1.2" opacity="0.7"/>
        <path d="M12 22 H122 M12 33 H122" stroke="#B4D7EE" stroke-width="1.2" opacity="0.7"/>
      </g>

      <!-- Ground Presents & Footballs Connecting Left and Right -->
      <g transform="translate(360, 102)">
        <rect x="0" y="8" width="32" height="24" rx="4" fill="#FF9900"/>
        <rect x="13" y="8" width="6" height="24" fill="#FFFFFF"/>
        <rect x="0" y="17" width="32" height="5" fill="#FFFFFF"/>
      </g>
      <g transform="translate(740, 114)">
        <circle cx="14" cy="14" r="13" fill="#FFFFFF" stroke="#131921" stroke-width="1.6"/>
        <polygon points="14,8 19,12 17,18 11,18 9,12" fill="#232F3E"/>
      </g>
      <g transform="translate(1155, 114)">
        <circle cx="14" cy="14" r="13" fill="#FFFFFF" stroke="#131921" stroke-width="1.6"/>
        <polygon points="14,8 19,12 17,18 11,18 9,12" fill="#131921"/>
      </g>
      <g transform="translate(1525, 100)">
        <rect x="0" y="8" width="34" height="26" rx="4" fill="#232F3E"/>
        <rect x="14" y="8" width="6" height="26" fill="#FF9900"/>
        <rect x="0" y="18" width="34" height="5" fill="#FF9900"/>
      </g>

      <!-- Foreground Soft Snow Wave -->
      <path d="M0 144 Q280 104 590 140 T1240 134 T1920 138 L1920 190 L0 190 Z" fill="url(#groundFront)"/>

      <!-- Subtle Glowing Ground Lights -->
      <g class="winter-twinkle">
        <circle cx="300" cy="146" r="16" fill="url(#groundOrbGlow)"/>
        <circle cx="300" cy="146" r="3.5" fill="#FFF3C4"/>
        <circle cx="640" cy="142" r="16" fill="url(#groundOrbGlow)"/>
        <circle cx="640" cy="142" r="3.5" fill="#FFF3C4"/>
        <circle cx="960" cy="146" r="18" fill="url(#groundOrbGlow)"/>
        <circle cx="960" cy="146" r="4" fill="#FFF3C4"/>
        <circle cx="1280" cy="142" r="16" fill="url(#groundOrbGlow)"/>
        <circle cx="1280" cy="142" r="3.5" fill="#FFF3C4"/>
        <circle cx="1620" cy="146" r="16" fill="url(#groundOrbGlow)"/>
        <circle cx="1620" cy="146" r="3.5" fill="#FFF3C4"/>
      </g>
    </svg>
  `;
}

export function renderWinterSceneBackdrop() {
  return `
    <div class="winter-stadium-beams" aria-hidden="true"></div>
    <div class="winter-side winter-side-left" aria-hidden="true">
      ${renderLeftWinterEdgeSvg()}
    </div>
    <div class="winter-side winter-side-right" aria-hidden="true">
      ${renderRightWinterEdgeSvg()}
    </div>
    <div class="winter-ground-horizon" aria-hidden="true">
      ${renderBottomSnowGroundSvg()}
    </div>
  `;
}
