// Hand-crafted procedural vector illustrations (SVG) for 3v3 Polar Boss Race:
// - 16 bespoke Tactical Card artworks (80x56 landscape card frames with multi-stop gradients & crisp silhouettes)
// - 4 bespoke Polar Gear skill emblems (64x64)
// - 8 Penguin Ultimate + 1 Basic Ice Shard skill artworks (64x64)
// 100% offline, crisp at any DPI, zero external network assets!

let uidSeq = 1;
const u = name => `ra_${name}_${uidSeq++}`;

// --- 16 Tactical Card Illustrations (80 x 56 landscape art panel) ---
export function getCardArtSVG(cardId) {
  const g1 = u('bg'), g2 = u('fg'), g3 = u('hi');
  const wrap = (defs, body) =>
    `<svg class="race-art card-art" viewBox="0 0 80 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;

  switch (cardId) {
    case 'desperate_fury': // 破釜沉舟：炽焰破冰战刃劈开寒霜
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3c0d14"/><stop offset="55%" stop-color="#8b1e1b"/><stop offset="100%" stop-color="#f26b26"/></linearGradient>
         <linearGradient id="${g2}" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#fff4c4"/><stop offset="55%" stop-color="#ff9933"/><stop offset="100%" stop-color="#d62828"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M6 50 L24 34 L32 42 L18 56 Z" fill="#82d8f5" opacity=".35"/>
         <path d="M52 44 L76 26 L80 56 L46 56 Z" fill="#5cc6eb" opacity=".28"/>
         <path d="M12 46 Q42 18 70 8 Q54 28 24 50 Z" fill="url(#${g2})"/>
         <path d="M16 48 L66 10 L58 23 L23 48 Z" fill="#fff8de" opacity=".9"/>
         <path d="M16 38 L29 49 M11 49 L21 41" stroke="#3a1610" stroke-width="3" stroke-linecap="round"/>
         <path d="M22 14 C27 6 38 7 35 16 C43 10 50 18 43 26" fill="none" stroke="#ffd260" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
         <circle cx="62" cy="34" r="2.2" fill="#ffe89e"/><circle cx="24" cy="20" r="1.8" fill="#ffae42"/><circle cx="48" cy="40" r="1.6" fill="#fff0b8"/>`
      );

    case 'krill_flask': // 高能鱼油瓶：黄金充能玻璃药瓶与电弧
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="52%" r="65%"><stop offset="0%" stop-color="#5e3a0a"/><stop offset="65%" stop-color="#26180c"/><stop offset="100%" stop-color="#120d14"/></radialGradient>
         <linearGradient id="${g2}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff6a6"/><stop offset="50%" stop-color="#ffb824"/><stop offset="100%" stop-color="#d95a14"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <circle cx="40" cy="34" r="21" fill="#ffbe30" opacity=".22"/>
         <path d="M35 11 H45 V18 L55 31 C58 37 54 49 40 49 C26 49 22 37 25 31 L35 18 Z" fill="#1b3142" stroke="#aee8ff" stroke-width="2"/>
         <path d="M27 33 C34 30 46 36 53 33 C55 39 51 47 40 47 C29 47 25 39 27 33 Z" fill="url(#${g2})"/>
         <rect x="34" y="7" width="12" height="5" rx="2" fill="#d9944e"/>
         <path d="M18 22 L27 28 L21 34 M62 20 L53 27 L60 33" fill="none" stroke="#ffe768" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
         <circle cx="37" cy="39" r="2.2" fill="#fff8cc"/><circle cx="44" cy="42" r="1.5" fill="#fff8cc"/>
         <path d="M40 24 L37 32 H42 L39 40" fill="none" stroke="#fff9d6" stroke-width="2" stroke-linecap="round"/>`
      );

    case 'ocean_horn': // 海洋号角：冰蓝海螺声波 + 跃海虎鲸
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b2844"/><stop offset="55%" stop-color="#115c7e"/><stop offset="100%" stop-color="#38d8c8"/></linearGradient>
         <linearGradient id="${g2}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe794"/><stop offset="100%" stop-color="#e2842a"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M0 44 Q18 36 36 44 T76 42 L80 56 H0 Z" fill="#0d3c5c"/>
         <path d="M8 38 C16 32 24 22 32 14 C34 24 38 30 46 34 C34 39 20 42 8 38 Z" fill="url(#${g2})" stroke="#fff3c8" stroke-width="1.3"/>
         <ellipse cx="33" cy="24" rx="6" ry="11" transform="rotate(-32 33 24)" fill="#244862" stroke="#ffe89e" stroke-width="1.5"/>
         <path d="M40 16 Q50 22 44 33 M48 11 Q62 20 52 38" fill="none" stroke="#8effef" stroke-width="2.2" stroke-linecap="round"/>
         <path d="M48 40 C52 24 66 18 74 26 C68 29 66 35 69 41 C61 39 54 41 48 40 Z" fill="#0d1824"/>
         <path d="M56 32 C61 28 66 28 69 31 C65 36 59 37 56 32 Z" fill="#f2fbff"/>
         <path d="M58 23 L63 13 L66 22 Z" fill="#0d1824"/>`
      );

    case 'rapid_reload': // 极速整备：精密金属齿轮 + 青橙疾风流
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1b2638"/><stop offset="60%" stop-color="#2c445c"/><stop offset="100%" stop-color="#c95b22"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <g transform="translate(32 30)" fill="#d6e8f4" stroke="#182c3c" stroke-width="1.2">
           <circle r="13"/><circle r="5.5" fill="#1c3448"/>
           <rect x="-3" y="-17" width="6" height="5" rx="1"/><rect x="-3" y="12" width="6" height="5" rx="1"/>
           <rect x="-17" y="-3" width="5" height="6" rx="1"/><rect x="12" y="-3" width="5" height="6" rx="1"/>
           <rect x="-3" y="-17" width="6" height="5" rx="1" transform="rotate(45)"/><rect x="-3" y="12" width="6" height="5" rx="1" transform="rotate(45)"/>
           <rect x="-17" y="-3" width="5" height="6" rx="1" transform="rotate(45)"/><rect x="12" y="-3" width="5" height="6" rx="1" transform="rotate(45)"/>
         </g>
         <g transform="translate(56 20)" fill="#ffb444" stroke="#44200c" stroke-width="1.1">
           <circle r="8.5"/><circle r="3.4" fill="#3a1c10"/>
           <rect x="-2" y="-11" width="4" height="3.5"/><rect x="-2" y="7.5" width="4" height="3.5"/>
           <rect x="-11" y="-2" width="3.5" height="4"/><rect x="7.5" y="-2" width="3.5" height="4"/>
         </g>
         <path d="M8 14 H36 M48 44 H74 M54 38 H72" stroke="#7cf2ff" stroke-width="2.4" stroke-linecap="round"/>
         <path d="M68 40 L75 44 L68 48" fill="none" stroke="#ffe066" stroke-width="2.2" stroke-linecap="round"/>`
      );

    case 'group_seal': // 群体封印：暗紫锁链与禁忌封印符文锁
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#5d1f8a"/><stop offset="65%" stop-color="#27103e"/><stop offset="100%" stop-color="#10081c"/></radialGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <circle cx="40" cy="28" r="22" fill="none" stroke="#d07cff" stroke-width="1.4" stroke-dasharray="4 3" opacity=".75"/>
         <path d="M6 12 L74 44 M6 44 L74 12" stroke="#9f52e8" stroke-width="3.2" stroke-dasharray="6 4" opacity=".82"/>
         <path d="M31 25 V19 C31 13 49 13 49 19 V25" fill="none" stroke="#e4c6ff" stroke-width="3.4" stroke-linecap="round"/>
         <rect x="27" y="24" width="26" height="20" rx="4" fill="#2c1048" stroke="#e6a6ff" stroke-width="2"/>
         <circle cx="40" cy="32" r="3.2" fill="#ff78d4"/><path d="M40 34 L38 40 H42 Z" fill="#ff78d4"/>`
      );

    case 'polar_chill': // 群体寒流：暴风雪冰山与寒霜六芒晶
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#172c54"/><stop offset="60%" stop-color="#2c6392"/><stop offset="100%" stop-color="#7cd6f5"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M0 56 L18 28 L34 44 L54 18 L80 56 Z" fill="#163c60"/>
         <path d="M54 18 L44 36 L58 34 L66 42 L80 56 Z" fill="#9ee8ff" opacity=".55"/>
         <g transform="translate(36 26)" stroke="#eefaff" stroke-width="2" stroke-linecap="round">
           <path d="M0 -15 V15 M-13 -7.5 L13 7.5 M-13 7.5 L13 -7.5"/>
           <path d="M-3 -11 L0 -8 L3 -11 M-3 11 L0 8 L3 11 M-11 -2 L-7 -4 L-9 -8 M11 2 L7 4 L9 8" stroke-width="1.5"/>
         </g>
         <path d="M6 16 Q24 10 42 15 M48 44 Q62 39 76 42" fill="none" stroke="#d8f8ff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`
      );

    case 'boss_surge': // 生态恶化：变异紫毒雾与三叶辐射裂甲盾
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="45%" r="65%"><stop offset="0%" stop-color="#5d1a4a"/><stop offset="60%" stop-color="#2b122c"/><stop offset="100%" stop-color="#120914"/></radialGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M40 7 L62 15 V30 C62 42 52 49 40 53 C28 49 18 42 18 30 V15 Z" fill="#2c1632" stroke="#e45cf0" stroke-width="2.2"/>
         <circle cx="40" cy="29" r="12" fill="none" stroke="#ff7c32" stroke-width="2.2" stroke-dasharray="10 6"/>
         <circle cx="40" cy="29" r="4.5" fill="#ff9638"/>
         <path d="M40 16 L44 24 H36 Z M29 36 L36 31 L34 39 Z M51 36 L44 31 L46 39 Z" fill="#d868ff"/>
         <path d="M12 18 Q18 10 24 18 M56 18 Q62 10 68 18" fill="none" stroke="#a652ff" stroke-width="2" stroke-linecap="round"/>`
      );

    case 'tourist_block': // 游客抢拍团：长焦闪光相机与红白道闸
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e2d44"/><stop offset="65%" stop-color="#3a4068"/><stop offset="100%" stop-color="#7c386e"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <rect x="6" y="42" width="68" height="7" rx="2" fill="#f6fafc"/>
         <path d="M12 42 L20 49 H28 L20 42 Z M34 42 L42 49 H50 L42 42 Z M56 42 L64 49 H70 L62 42 Z" fill="#e64632"/>
         <rect x="20" y="16" width="38" height="22" rx="4" fill="#182430" stroke="#9ab8ca" stroke-width="1.6"/>
         <path d="M30 16 L34 11 H46 L50 16 Z" fill="#243848"/>
         <circle cx="39" cy="27" r="8" fill="#0d1e2c" stroke="#7ce0ff" stroke-width="2"/>
         <circle cx="37" cy="25" r="2.6" fill="#d4fbff"/>
         <path d="M62 8 L64 15 L71 17 L64 19 L62 26 L60 19 L53 17 L60 15 Z" fill="#fff6a8"/>`
      );

    case 'dark_slick': // 暗流浮油：倾斜油桶与彩虹干涉原油浪
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#101824"/><stop offset="50%" stop-color="#2c1d42"/><stop offset="100%" stop-color="#143c4c"/></linearGradient>
         <linearGradient id="${g2}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#2dd4bf"/><stop offset="50%" stop-color="#d946ef"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <ellipse cx="42" cy="43" rx="34" ry="11" fill="#0b0e16"/>
         <path d="M12 43 Q28 35 44 43 T72 41" fill="none" stroke="url(#${g2})" stroke-width="3.2" stroke-linecap="round"/>
         <path d="M18 48 Q38 42 64 48" fill="none" stroke="url(#${g2})" stroke-width="2" opacity=".8"/>
         <g transform="translate(38 24) rotate(-24)">
           <rect x="-11" y="-15" width="22" height="28" rx="3" fill="#2c4152" stroke="#8aa8ba" stroke-width="1.4"/>
           <rect x="-11" y="-5" width="22" height="9" fill="#f2b82e"/>
           <path d="M-11 -5 L-5 4 M-1 -5 L5 4 M7 -5 L11 1" stroke="#18222a" stroke-width="2.5"/>
         </g>
         <path d="M51 28 C58 31 61 36 58 41 C53 41 50 35 51 28 Z" fill="#181226" stroke="#b95cf4" stroke-width="1.2"/>`
      );

    case 'energy_siphon': // 能量虹吸：暗紫引力漩涡吸取星光
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#140622"/><stop offset="55%" stop-color="#481878"/><stop offset="100%" stop-color="#191036"/></radialGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M40 28 C52 12 70 18 64 34 C58 48 28 50 18 36 C10 22 24 8 44 10" fill="none" stroke="#c878ff" stroke-width="2.6" stroke-linecap="round"/>
         <path d="M40 28 C28 16 14 26 24 38 C34 48 56 42 58 26" fill="none" stroke="#62f2ff" stroke-width="2.0" stroke-linecap="round"/>
         <circle cx="40" cy="28" r="8" fill="#0d0418" stroke="#f0a8ff" stroke-width="2.2"/>
         <circle cx="40" cy="28" r="3" fill="#7cf6ff"/>
         <circle cx="14" cy="14" r="2" fill="#ffe680"/><circle cx="68" cy="16" r="2" fill="#7cf6ff"/><circle cx="66" cy="44" r="2" fill="#f0a8ff"/>`
      );

    case 'aurora_ward': // 极光净解盾：金青圣光棱镜盾弹反黑箭
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0d2a46"/><stop offset="55%" stop-color="#185c78"/><stop offset="100%" stop-color="#2eb89c"/></linearGradient>
         <linearGradient id="${g2}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff4b0"/><stop offset="55%" stop-color="#58f2e0"/><stop offset="100%" stop-color="#1e94c8"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M4 18 Q24 8 46 18 T78 14" fill="none" stroke="#76ffdc" stroke-width="4" opacity=".45"/>
         <path d="M40 7 L60 15 V29 C60 41 50 48 40 52 C30 48 20 41 20 29 V15 Z" fill="url(#${g2})" fill-opacity=".28" stroke="#ffe780" stroke-width="2.4"/>
         <path d="M40 13 L53 19 V29 C53 37 46 43 40 46 C34 43 27 37 27 29 V19 Z" fill="none" stroke="#aefcff" stroke-width="1.6"/>
         <path d="M40 18 L43 26 L51 28 L43 30 L40 38 L37 30 L29 28 L37 26 Z" fill="#fff7cc"/>`
      );

    case 'warm_beacon': // 应急暖风站：雪夜发光橘红极地小屋与暖流
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#122848"/><stop offset="65%" stop-color="#204b70"/><stop offset="100%" stop-color="#d8eef8"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <ellipse cx="40" cy="48" rx="34" ry="8" fill="#e6f7ff"/>
         <circle cx="40" cy="30" r="20" fill="#ffae48" opacity=".28"/>
         <rect x="24" y="27" width="32" height="19" rx="2" fill="#e86e2c" stroke="#fff0d0" stroke-width="1.4"/>
         <path d="M20 28 L40 15 L60 28 Z" fill="#f4fbff" stroke="#1e3c52" stroke-width="1.4"/>
         <rect x="30" y="33" width="8" height="7" rx="1" fill="#fff0a6"/>
         <rect x="43" y="33" width="8" height="7" rx="1" fill="#fff0a6"/>
         <path d="M32 10 Q35 6 32 3 M40 11 Q43 6 40 2 M48 10 Q51 6 48 3" fill="none" stroke="#ffd27c" stroke-width="2" stroke-linecap="round"/>`
      );

    case 'rescue_kit': // 科考急救包：极地医疗箱与翠绿光翼
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#103646"/><stop offset="60%" stop-color="#1c6872"/><stop offset="100%" stop-color="#58e0b8"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M24 30 C14 26 9 18 8 11 C17 13 23 18 27 25 Z M56 30 C66 26 71 18 72 11 C63 13 57 18 53 25 Z" fill="#a8ffea" opacity=".82"/>
         <rect x="23" y="18" width="34" height="26" rx="5" fill="#f5fbfe" stroke="#1a4258" stroke-width="2"/>
         <path d="M33 18 V14 C33 12 47 12 47 14 V18" fill="none" stroke="#1a4258" stroke-width="2.4"/>
         <rect x="37" y="23" width="6" height="16" rx="1.2" fill="#e54032"/>
         <rect x="32" y="28" width="16" height="6" rx="1.2" fill="#e54032"/>`
      );

    case 'krill_spirit': // 聚灵冰核：水晶冰核内封金磷虾与成长翠环
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#185d56"/><stop offset="65%" stop-color="#0f2c3c"/><stop offset="100%" stop-color="#081624"/></radialGradient>
         <linearGradient id="${g2}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d8ffff"/><stop offset="50%" stop-color="#4ef0d0"/><stop offset="100%" stop-color="#1888b8"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <ellipse cx="40" cy="28" rx="28" ry="12" transform="rotate(-18 40 28)" fill="none" stroke="#6affc8" stroke-width="2" opacity=".82"/>
         <polygon points="40,6 56,28 40,50 24,28" fill="url(#${g2})" stroke="#e4ffff" stroke-width="1.6"/>
         <polygon points="40,6 48,28 40,50 32,28" fill="#ffffff" opacity=".28"/>
         <path d="M35 30 C37 22 44 22 46 27 C42 29 40 32 37 35" fill="none" stroke="#ffcf42" stroke-width="3" stroke-linecap="round"/>
         <circle cx="45" cy="25" r="1.4" fill="#18222c"/>
         <circle cx="18" cy="18" r="2.2" fill="#9effdc"/><circle cx="63" cy="36" r="2" fill="#ffe678"/>`
      );

    case 'aurora_thunder': // 极光雷语：极光穹顶降下青白双岔神雷
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0a1632"/><stop offset="55%" stop-color="#163c5e"/><stop offset="100%" stop-color="#1d6d68"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M0 14 Q22 4 44 14 T80 10 L80 26 Q56 32 36 22 T0 28 Z" fill="#46f4c8" opacity=".28"/>
         <polygon points="46,4 28,28 40,28 31,52 56,23 43,23" fill="#98fff4" stroke="#ffffff" stroke-width="1.3" stroke-linejoin="round"/>
         <path d="M26 32 L16 44 M54 30 L64 42" stroke="#68e8ff" stroke-width="1.8" stroke-linecap="round"/>
         <ellipse cx="33" cy="51" rx="14" ry="3.5" fill="#7afff0" opacity=".55"/>`
      );

    case 'orbital_ice_cannon': // 极地轨道冰炮：卫星锁定天降三道毁灭冰晶激光柱
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#07122b"/><stop offset="55%" stop-color="#143c6c"/><stop offset="100%" stop-color="#ff6e32"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <rect x="20" y="0" width="8" height="48" fill="#68f2ff" opacity=".68"/>
         <rect x="35" y="0" width="12" height="50" fill="#e8ffff" opacity=".94"/>
         <rect x="54" y="0" width="8" height="48" fill="#68f2ff" opacity=".68"/>
         <ellipse cx="41" cy="48" rx="30" ry="7" fill="#ffe274" opacity=".68"/>
         <ellipse cx="41" cy="48" rx="18" ry="4" fill="#ffffff"/>
         <path d="M12 46 L26 36 M68 46 L54 36" stroke="#ffae44" stroke-width="2" stroke-linecap="round"/>
         <circle cx="41" cy="8" r="14" fill="none" stroke="#ffe478" stroke-width="1.4" stroke-dasharray="4 3"/>`
      );

    case 'emperor_stampede': // 帝企鹅军团冲锋：五只极光幻影帝企鹅破冰猛冲
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1b1844"/><stop offset="55%" stop-color="#6e2838"/><stop offset="100%" stop-color="#f29e2e"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M4 44 L76 16 M8 52 L78 28" stroke="#ffe27c" stroke-width="2.4" opacity=".55"/>
         <g fill="#122638" stroke="#7cffec" stroke-width="1.4">
           <ellipse cx="22" cy="34" rx="8" ry="12" transform="rotate(24 22 34)"/>
           <ellipse cx="38" cy="28" rx="9" ry="14" transform="rotate(24 38 28)"/>
           <ellipse cx="56" cy="24" rx="10" ry="15" transform="rotate(24 56 24)"/>
         </g>
         <ellipse cx="58" cy="27" rx="5" ry="9" transform="rotate(24 58 27)" fill="#f4fbff"/>
         <polygon points="68,17 61,17 64,23" fill="#ffbe32"/>
         <path d="M48 10 L56 4 L60 12" fill="none" stroke="#ffe468" stroke-width="2.2" stroke-linecap="round"/>`
      );

    case 'absolute_zero': // 绝对零度时停：紫蓝冰晶钟盘与凝滞冰锁
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#224c8c"/><stop offset="60%" stop-color="#2b175c"/><stop offset="100%" stop-color="#0b0820"/></radialGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <circle cx="40" cy="28" r="21" fill="#70d8ff" fill-opacity=".14" stroke="#9ef4ff" stroke-width="2.2"/>
         <circle cx="40" cy="28" r="15" fill="none" stroke="#d480ff" stroke-width="1.5" stroke-dasharray="3 3"/>
         <path d="M40 12 V28 L52 34" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
         <polygon points="40,3 44,11 36,11" fill="#aef8ff"/><polygon points="40,53 44,45 36,45" fill="#aef8ff"/>
         <polygon points="15,28 23,24 23,32" fill="#d88cff"/><polygon points="65,28 57,24 57,32" fill="#d88cff"/>`
      );

    case 'blacktide_meteor': // 黑潮陨石天灾：紫红暗油陨石雨从天砸落
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#140822"/><stop offset="55%" stop-color="#4e164c"/><stop offset="100%" stop-color="#b82e28"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M12 6 L34 32 M36 2 L62 34 M4 24 L24 46" stroke="#d85cff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
         <circle cx="36" cy="34" r="9" fill="#1c0d2c" stroke="#ff7a38" stroke-width="2.2"/>
         <circle cx="62" cy="36" r="7" fill="#1c0d2c" stroke="#e46bff" stroke-width="2"/>
         <circle cx="24" cy="46" r="5" fill="#241236" stroke="#ff9a42" stroke-width="1.6"/>
         <circle cx="50" cy="48" r="3" fill="#ffe066"/><circle cx="14" cy="48" r="2.2" fill="#ffe066"/>`
      );

    case 'aurora_sanctuary': // 圣域极光方舟：宏伟金青极光穹顶与双星圣盾
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0d2248"/><stop offset="55%" stop-color="#18607a"/><stop offset="100%" stop-color="#42dca8"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M8 46 C8 16 72 16 72 46 Z" fill="#ffe47a" fill-opacity=".22" stroke="#ffe784" stroke-width="2.4"/>
         <path d="M18 46 C18 24 62 24 62 46 Z" fill="#7affea" fill-opacity=".24" stroke="#b6ffff" stroke-width="1.6"/>
         <path d="M40 12 L43 24 L55 27 L43 30 L40 42 L37 30 L25 27 L37 24 Z" fill="#fff7cc"/>
         <line x1="6" y1="46" x2="74" y2="46" stroke="#ffe578" stroke-width="2.6"/>`
      );

    case 'golden_krill_storm': // 黄金磷虾风暴：漫天星雨金磷虾与皇冠宝箱
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="46%" r="65%"><stop offset="0%" stop-color="#6e4b0e"/><stop offset="60%" stop-color="#1d3c48"/><stop offset="100%" stop-color="#0a1c28"/></radialGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <path d="M12 14 L22 24 M64 12 L54 22 M38 6 L40 18" stroke="#fff2a8" stroke-width="2" stroke-linecap="round"/>
         <path d="M22 36 L26 20 L34 29 L40 16 L46 29 L54 20 L58 36 Z" fill="#ffcf38" stroke="#fff7c4" stroke-width="1.6" stroke-linejoin="round"/>
         <rect x="22" y="36" width="36" height="7" rx="2" fill="#e6961c" stroke="#fff0a6" stroke-width="1.2"/>
         <circle cx="16" cy="30" r="4.5" fill="#ffe054"/><circle cx="64" cy="30" r="4.5" fill="#ffe054"/>
         <circle cx="28" cy="48" r="3" fill="#7cffea"/><circle cx="52" cy="48" r="3" fill="#7cffea"/>`
      );

    case 'card_clone': // 卡牌克隆：双镜折射魔法双牌
    default:
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#102b38"/><stop offset="55%" stop-color="#1a5862"/><stop offset="100%" stop-color="#3ad6aa"/></linearGradient>`,
        `<rect width="80" height="56" fill="url(#${g1})"/>
         <g transform="translate(26 28) rotate(-14)">
           <rect x="-12" y="-18" width="24" height="34" rx="3.5" fill="#163c52" stroke="#7cf4ff" stroke-width="1.8"/>
           <polygon points="0,-9 6,0 0,9 -6,0" fill="#7cf4ff" opacity=".8"/>
         </g>
         <g transform="translate(50 28) rotate(12)">
           <rect x="-12" y="-18" width="24" height="34" rx="3.5" fill="#1e565e" stroke="#ffe578" stroke-width="2"/>
           <polygon points="0,-10 7,0 0,10 -7,0" fill="#ffe578"/>
         </g>
         <path d="M36 10 L38 15 L43 17 L38 19 L36 24 L34 19 L29 17 L34 15 Z" fill="#ffffff"/>`
      );
  }
}

// --- 4 Polar Gear Skill Emblems + 8 Penguin Ult + 1 Basic Ice Shard Artworks (64 x 64) ---
export function getSkillArtSVG(skillId) {
  const g1 = u('sb'), g2 = u('sf');
  const wrap = (defs, body) =>
    `<svg class="race-art skill-art" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;

  switch (skillId) {
    // --- Basic Attack ---
    case 'basic_shard': // 主动冰晶
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#185b86"/><stop offset="100%" stop-color="#0a1f34"/></radialGradient>
         <linearGradient id="${g2}" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#48c4f4"/><stop offset="55%" stop-color="#c2f8ff"/><stop offset="100%" stop-color="#ffffff"/></linearGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <path d="M10 52 L28 36 M16 54 L34 40" stroke="#6ee2ff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
         <polygon points="54,10 38,38 26,38 26,26" fill="url(#${g2})" stroke="#eaffff" stroke-width="1.6" stroke-linejoin="round"/>
         <polygon points="54,10 34,30 26,26" fill="#ffffff" opacity=".75"/>
         <circle cx="48" cy="16" r="3" fill="#ffffff"/>`
      );

    // --- 4 Free Polar Gears ---
    case 'homing_shards': // 追踪冰棱匣
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="62%"><stop offset="0%" stop-color="#145c82"/><stop offset="100%" stop-color="#0b1d30"/></radialGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <circle cx="42" cy="22" r="13" fill="none" stroke="#ffcf54" stroke-width="1.8" stroke-dasharray="5 3"/>
         <path d="M42 6 V13 M42 31 V38 M26 22 H33 M51 22 H58" stroke="#ffcf54" stroke-width="1.6"/>
         <polygon points="48,16 26,30 34,38" fill="#aef7ff" stroke="#fff" stroke-width="1.2"/>
         <polygon points="36,12 14,22 20,28" fill="#6ae0ff" opacity=".88"/>
         <polygon points="52,32 28,44 34,50" fill="#6ae0ff" opacity=".88"/>`
      );

    case 'ice_hammer': // 破冰重锤冲击
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="62%"><stop offset="0%" stop-color="#1e4d7a"/><stop offset="100%" stop-color="#0d1b2c"/></radialGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <path d="M10 52 L24 44 L36 52 L54 44" fill="none" stroke="#80e8ff" stroke-width="2.4" stroke-linecap="round"/>
         <line x1="18" y1="46" x2="40" y2="24" stroke="#c89248" stroke-width="5.5" stroke-linecap="round"/>
         <g transform="translate(42 22) rotate(45)">
           <rect x="-15" y="-9" width="30" height="18" rx="4" fill="#7ce6ff" stroke="#f0ffff" stroke-width="2"/>
           <rect x="-4" y="-9" width="8" height="18" fill="#224864"/>
         </g>
         <path d="M12 36 L20 40 M50 38 L58 34 M42 48 L48 56" stroke="#fff3a8" stroke-width="2" stroke-linecap="round"/>`
      );

    case 'hydro_beam': // 高压净水炮
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#0b2e3c"/><stop offset="60%" stop-color="#146478"/><stop offset="100%" stop-color="#3ef4d8"/></linearGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <path d="M16 48 L56 8" stroke="#98fff2" stroke-width="11" stroke-linecap="round" opacity=".4"/>
         <path d="M16 48 L56 8" stroke="#e4ffff" stroke-width="4.5" stroke-linecap="round"/>
         <path d="M18 40 C28 32 32 42 42 30 C48 22 50 18 56 12" fill="none" stroke="#48ffe0" stroke-width="2.5" stroke-linecap="round"/>
         <rect x="8" y="42" width="14" height="10" rx="3" transform="rotate(-45 15 47)" fill="#204054" stroke="#98e0f0" stroke-width="1.6"/>
         <circle cx="52" cy="12" r="5" fill="#ffffff" opacity=".85"/>`
      );

    case 'orca_whistle': // 虎鲸呼唤哨
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="45%" r="65%"><stop offset="0%" stop-color="#17527a"/><stop offset="100%" stop-color="#0a1c30"/></radialGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <path d="M8 46 Q24 38 38 46 T58 44" fill="none" stroke="#76f0ff" stroke-width="2.6" stroke-linecap="round"/>
         <path d="M14 40 C18 20 42 14 54 26 C46 30 44 37 47 43 C36 39 24 42 14 40 Z" fill="#0d1722" stroke="#b8ecff" stroke-width="1.3"/>
         <path d="M24 31 C31 26 40 26 44 30 C39 36 30 37 24 31 Z" fill="#f4fbff"/>
         <path d="M28 20 L34 8 L38 19 Z" fill="#0d1722"/>
         <circle cx="44" cy="24" r="2.2" fill="#f4fbff"/>
         <path d="M12 18 Q18 12 24 16 M8 24 Q14 18 20 22" fill="none" stroke="#ffe478" stroke-width="2" stroke-linecap="round"/>`
      );

    // --- 8 Penguin Hero Ultimates ---
    case 'torpedo': // 巴布亚：鱼雷连冲
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#092844"/><stop offset="100%" stop-color="#1b7ca8"/></linearGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <path d="M12 52 L54 10" stroke="#74f4ff" stroke-width="10" stroke-linecap="round" opacity=".32"/>
         <path d="M24 14 C40 12 50 14 52 12 C50 24 46 34 40 42" fill="none" stroke="#b8fbff" stroke-width="2.6" stroke-linecap="round"/>
         <ellipse cx="36" cy="28" rx="15" ry="7" transform="rotate(-45 36 28)" fill="#183244" stroke="#ffffff" stroke-width="1.8"/>
         <ellipse cx="38" cy="30" rx="9" ry="4" transform="rotate(-45 38 30)" fill="#f4fbff"/>
         <polygon points="50,14 44,15 49,20" fill="#ff762e"/>`
      );

    case 'frost_aegis': // 阿德利：冰墙共振爆
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="62%"><stop offset="0%" stop-color="#1a5c7e"/><stop offset="100%" stop-color="#0b1c30"/></radialGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#7ae8ff" fill-opacity=".22" stroke="#a6f4ff" stroke-width="2.6"/>
         <polygon points="32,16 44,23 44,41 32,48 20,41 20,23" fill="#e0ffff" fill-opacity=".22" stroke="#ffffff" stroke-width="1.6"/>
         <circle cx="32" cy="32" r="5" fill="#ffffff"/>
         <path d="M32 4 V10 M32 54 V60 M6 32 H12 M52 32 H58" stroke="#ffe578" stroke-width="2.2" stroke-linecap="round"/>`
      );

    case 'blade_dance': // 帽带：旋刃冰舞
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="62%"><stop offset="0%" stop-color="#135d64"/><stop offset="100%" stop-color="#091e28"/></radialGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <circle cx="32" cy="32" r="20" fill="none" stroke="#6df5d8" stroke-width="1.8" stroke-dasharray="8 6"/>
         <path d="M32 10 C46 10 54 22 46 32 C46 22 39 16 32 10 Z" fill="#a8fff0"/>
         <path d="M51 44 C44 56 30 57 24 46 C34 50 43 48 51 44 Z" fill="#6df5d8"/>
         <path d="M12 38 C8 25 17 13 28 16 C20 22 16 30 12 38 Z" fill="#d8ffff"/>
         <circle cx="32" cy="32" r="5" fill="#ffffff"/>`
      );

    case 'aurora_pillar': // 帝企鹅：极光天降
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#122452"/><stop offset="60%" stop-color="#185c74"/><stop offset="100%" stop-color="#48e8b8"/></linearGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <rect x="20" y="4" width="24" height="48" fill="#7cffcb" opacity=".32"/>
         <rect x="27" y="4" width="10" height="48" fill="#e8fff8" opacity=".88"/>
         <ellipse cx="32" cy="51" rx="22" ry="6" fill="none" stroke="#ffe578" stroke-width="2.2"/>
         <path d="M12 16 Q32 8 52 16" fill="none" stroke="#ffe478" stroke-width="2.4" stroke-linecap="round"/>
         <circle cx="16" cy="28" r="2" fill="#fff"/><circle cx="49" cy="22" r="2.2" fill="#ffe680"/>`
      );

    case 'crest_meteor': // 长冠：凤冠流星雨
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2c1028"/><stop offset="55%" stop-color="#7c281c"/><stop offset="100%" stop-color="#f29224"/></linearGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <path d="M12 14 L34 36 M28 10 L50 32 M10 32 L32 54" stroke="#ffbe38" stroke-width="4.5" stroke-linecap="round" opacity=".75"/>
         <polygon points="40,42 28,36 34,30" fill="#fff6c4"/>
         <polygon points="55,37 43,31 49,25" fill="#fff6c4"/>
         <polygon points="37,57 25,51 31,45" fill="#ffe066"/>
         <circle cx="38" cy="40" r="3" fill="#fff"/><circle cx="53" cy="35" r="2.8" fill="#fff"/>`
      );

    case 'treasure_vortex': // 小蓝：涡流聚宝阵
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="62%"><stop offset="0%" stop-color="#1a5c9e"/><stop offset="100%" stop-color="#0b1f3c"/></radialGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <path d="M32 32 C42 18 56 26 48 40 C40 52 18 50 14 34 C10 20 26 10 42 14" fill="none" stroke="#7ce0ff" stroke-width="2.8" stroke-linecap="round"/>
         <circle cx="32" cy="32" r="9" fill="#ffcf38" stroke="#fff6b8" stroke-width="2"/>
         <polygon points="32,26 35,32 32,38 29,32" fill="#fff8d4"/>
         <circle cx="18" cy="20" r="4" fill="#ffda48"/><circle cx="48" cy="44" r="3.5" fill="#ffda48"/>`
      );

    case 'resonance_field': // 黄眼：极地共鸣领域
      return wrap(
        `<radialGradient id="${g1}" cx="50%" cy="50%" r="62%"><stop offset="0%" stop-color="#5c4610"/><stop offset="60%" stop-color="#223648"/><stop offset="100%" stop-color="#0d1828"/></radialGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <circle cx="32" cy="32" r="22" fill="none" stroke="#ffe55c" stroke-width="2" stroke-dasharray="6 4"/>
         <circle cx="32" cy="32" r="13" fill="#ffe55c" fill-opacity=".22" stroke="#fff3a0" stroke-width="2"/>
         <path d="M32 14 L36 28 L50 32 L36 36 L32 50 L28 36 L14 32 L28 28 Z" fill="#ffe970"/>
         <circle cx="32" cy="32" r="3.5" fill="#2c1c06"/>`
      );

    case 'hydro_cleanse': // 加拉帕戈斯：净海高压旋流
    default:
      return wrap(
        `<linearGradient id="${g1}" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#0b3634"/><stop offset="60%" stop-color="#1a7d72"/><stop offset="100%" stop-color="#5cf5c6"/></linearGradient>`,
        `<rect width="64" height="64" rx="12" fill="url(#${g1})"/>
         <ellipse cx="32" cy="18" rx="19" ry="6" fill="none" stroke="#c8fff0" stroke-width="2.6"/>
         <ellipse cx="32" cy="31" rx="14" ry="5" fill="none" stroke="#74ffd8" stroke-width="2.6"/>
         <ellipse cx="32" cy="43" rx="9" ry="3.8" fill="none" stroke="#46f0b8" stroke-width="2.6"/>
         <path d="M32 47 L32 55" stroke="#c8fff0" stroke-width="3" stroke-linecap="round"/>
         <circle cx="16" cy="24" r="2.2" fill="#ffffff"/><circle cx="49" cy="34" r="2" fill="#e2fff8"/>`
      );
  }
}

// --- 6 Epic Boss Portrait Emblems (64 x 64) ---
export function getBossPortraitSVG(bossId) {
  const g1 = u('bp');
  const wrap = (defs, body) =>
    `<svg class="race-art boss-art" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;

  if (bossId === 'crown_starfish') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="50%" r="64%"><stop offset="0%" stop-color="#ff38a8"/><stop offset="48%" stop-color="#5e1648"/><stop offset="100%" stop-color="#14081a"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <g stroke="#8c2658" stroke-width="5.2" stroke-linecap="round">
         <path d="M32 32 L10 14 M32 32 L32 6 M32 32 L54 14 M32 32 L6 36 M32 32 L58 36 M32 32 L14 56 M32 32 L50 56"/>
       </g>
       <g stroke="#ff5ec2" stroke-width="1.8" stroke-linecap="round">
         <path d="M16 19 L12 15 M32 13 L32 8 M48 19 L52 15 M12 35 L8 36 M52 35 L56 36 M18 50 L15 54 M46 50 L49 54"/>
       </g>
       <circle cx="32" cy="32" r="17" fill="#efe6d6" stroke="#7c2850" stroke-width="2"/>
       <circle cx="32" cy="32" r="11" fill="#460a3a" stroke="#ff5cb8" stroke-width="1.8"/>
       <path d="M23 26 L26 30 L29 24 L32 29 L35 24 L38 30 L41 26 M23 38 L26 34 L29 40 L32 35 L35 40 L38 34 L41 38" fill="none" stroke="#fff8ec" stroke-width="1.8" stroke-linejoin="round"/>
       <circle cx="32" cy="32" r="4.5" fill="#ff78ea"/>`
    );
  }
  if (bossId === 'kelp_kingcrab') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="46%" r="65%"><stop offset="0%" stop-color="#1e684e"/><stop offset="65%" stop-color="#16322c"/><stop offset="100%" stop-color="#091614"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <path d="M18 28 V14 H46 V28 Z" fill="#8f462c" stroke="#362218" stroke-width="1.6"/>
       <rect x="22" y="17" width="8" height="6" fill="#52ff9c"/><rect x="34" y="17" width="8" height="6" fill="#52ff9c"/>
       <path d="M32 6 V14 M26 9 H38" stroke="#c89a64" stroke-width="2"/>
       <ellipse cx="32" cy="38" rx="18" ry="12" fill="#a83e26" stroke="#481810" stroke-width="1.8"/>
       <path d="M12 46 C4 38 6 24 18 26 C14 32 14 37 21 38 C16 42 15 44 12 46 Z" fill="#c84e2e" stroke="#481810" stroke-width="1.4"/>
       <path d="M52 46 C60 38 58 24 46 26 C50 32 50 37 43 38 C48 42 49 44 52 46 Z" fill="#c84e2e" stroke="#481810" stroke-width="1.4"/>
       <path d="M24 31 V24 M40 31 V24" stroke="#963420" stroke-width="2.4"/>
       <circle cx="24" cy="23" r="3.4" fill="#58ff88"/><circle cx="40" cy="23" r="3.4" fill="#58ff88"/>
       <path d="M12 36 Q18 32 22 40 M42 40 Q46 32 52 36" fill="none" stroke="#44d868" stroke-width="1.8"/>`
    );
  }
  if (bossId === 'abyss_drillwhale') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="48%" r="65%"><stop offset="0%" stop-color="#0d4a6e"/><stop offset="65%" stop-color="#0b1d30"/><stop offset="100%" stop-color="#040914"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <path d="M22 16 L26 7 L30 16 M34 16 L38 7 L42 16" fill="#a85cff"/>
       <rect x="12" y="18" width="40" height="24" rx="8" fill="#1e2b38" stroke="#c89a3c" stroke-width="1.8"/>
       <circle cx="21" cy="23" r="4" fill="#7cf6ff"/><circle cx="43" cy="23" r="4" fill="#7cf6ff"/>
       <polygon points="32,27 25,39 39,39" fill="#ff9824" stroke="#fff09c" stroke-width="1.2"/>
       <polygon points="18,36 10,50 26,48" fill="#ff6a18" stroke="#ffe478" stroke-width="1.2"/>
       <polygon points="46,36 38,48 54,50" fill="#ff6a18" stroke="#ffe478" stroke-width="1.2"/>
       <polygon points="32,43 24,57 40,57" fill="#3ceeff" opacity=".82"/>`
    );
  }
  if (bossId === 'scrap_albatross') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="42%" r="65%"><stop offset="0%" stop-color="#d85432"/><stop offset="65%" stop-color="#4e1e26"/><stop offset="100%" stop-color="#180a10"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <path d="M4 22 L28 30 L36 30 L60 22 L52 40 L32 36 L12 40 Z" fill="#463a38" stroke="#f2c828" stroke-width="1.6"/>
       <ellipse cx="32" cy="36" rx="11" ry="12" fill="#d8d0c4" stroke="#6d3028" stroke-width="1.6"/>
       <circle cx="32" cy="40" r="6" fill="#ff5488" stroke="#52f0e8" stroke-width="1.5"/>
       <path d="M26 24 L32 10 L38 24 Z" fill="#c89238" stroke="#2d201c" stroke-width="1.2"/>
       <circle cx="27" cy="28" r="2.6" fill="#ff3c28"/><circle cx="37" cy="28" r="2.6" fill="#ff3c28"/>`
    );
  }
  if (bossId === 'tempest_manta') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="46%" r="65%"><stop offset="0%" stop-color="#22689c"/><stop offset="65%" stop-color="#0d2240"/><stop offset="100%" stop-color="#050b18"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <path d="M4 34 L32 14 L60 34 L38 46 L32 58 L26 46 Z" fill="#163256" stroke="#5ce8ff" stroke-width="1.8"/>
       <path d="M16 32 L28 24 L34 32 L48 26" fill="none" stroke="#a6f6ff" stroke-width="2" stroke-linecap="round"/>
       <circle cx="22" cy="28" r="3" fill="#72f6ff"/><circle cx="42" cy="28" r="3" fill="#72f6ff"/>
       <circle cx="14" cy="18" r="3.6" fill="#5ce8ff" opacity=".85"/><circle cx="50" cy="18" r="3.6" fill="#b86eff" opacity=".85"/>`
    );
  }
  if (bossId === 'plastic_turtle') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="48%" r="65%"><stop offset="0%" stop-color="#1e6e58"/><stop offset="65%" stop-color="#16362c"/><stop offset="100%" stop-color="#081612"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <ellipse cx="32" cy="36" rx="20" ry="15" fill="#26443a" stroke="#48ffba" stroke-width="2"/>
       <path d="M18 32 L46 32 M22 24 L32 48 L42 24" stroke="#48ffba" stroke-width="1.6" opacity=".85"/>
       <circle cx="24" cy="22" r="5" fill="none" stroke="#18181e" stroke-width="3.6"/>
       <rect x="31" y="16" width="12" height="9" rx="2" fill="#d86c28" transform="rotate(12 37 20)"/>
       <ellipse cx="32" cy="49" rx="8" ry="6" fill="#3c6252"/>
       <circle cx="28" cy="49" r="2" fill="#66ffd0"/><circle cx="36" cy="49" r="2" fill="#66ffd0"/>`
    );
  }
  if (bossId === 'crimson_jelly') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#ff346c"/><stop offset="55%" stop-color="#681438"/><stop offset="100%" stop-color="#1a0610"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <path d="M12 34 C12 12 52 12 52 34 Q42 30 32 35 Q22 30 12 34 Z" fill="#ff346c" stroke="#ffc8d8" stroke-width="1.6"/>
       <circle cx="32" cy="24" r="6" fill="#fff0f4" opacity=".78"/>
       <path d="M18 35 Q14 46 20 56 M26 36 Q24 47 28 57 M38 36 Q40 47 36 57 M46 35 Q50 46 44 56" fill="none" stroke="#ff7ca8" stroke-width="2.6" stroke-linecap="round"/>
       <circle cx="13" cy="20" r="3.2" fill="#ffe458"/><circle cx="51" cy="22" r="3" fill="#ffe458"/>`
    );
  }
  if (bossId === 'ghost_trawler') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="48%" r="65%"><stop offset="0%" stop-color="#1e624c"/><stop offset="65%" stop-color="#142828"/><stop offset="100%" stop-color="#061012"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <rect x="20" y="14" width="24" height="16" rx="3" fill="#324042" stroke="#48ff9c" stroke-width="1.4"/>
       <rect x="23" y="18" width="7" height="5" fill="#48ff9c"/><rect x="34" y="18" width="7" height="5" fill="#48ff9c"/>
       <path d="M10 34 H54 L48 48 H16 Z" fill="#222d32" stroke="#6d7e7e" stroke-width="1.4"/>
       <path d="M14 42 L50 54 M50 42 L14 54 M32 36 V56" stroke="#48ff9c" stroke-width="1.6"/>
       <circle cx="20" cy="40" r="2.6" fill="#ff9838"/><circle cx="44" cy="40" r="2.6" fill="#ff9838"/>`
    );
  }
  if (bossId === 'oil_sawfish') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="46%" r="65%"><stop offset="0%" stop-color="#7c3818"/><stop offset="60%" stop-color="#2c1c36"/><stop offset="100%" stop-color="#0f0a14"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <path d="M10 42 L32 28 L54 42 L44 52 L20 52 Z" fill="#242034" stroke="#ff9628" stroke-width="1.6"/>
       <rect x="28" y="6" width="8" height="30" rx="2" fill="#3a424c" stroke="#d8dde2" stroke-width="1.2"/>
       <path d="M28 10 L21 12 L28 15 M36 10 L43 12 L36 15 M28 19 L21 21 L28 24 M36 19 L43 21 L36 24 M28 27 L22 29 L28 32 M36 27 L42 29 L36 32" fill="#ff9628"/>
       <circle cx="24" cy="40" r="2.8" fill="#ffbe38"/><circle cx="40" cy="40" r="2.8" fill="#ffbe38"/>`
    );
  }
  if (bossId === 'sonar_whale') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="46%" r="65%"><stop offset="0%" stop-color="#28649c"/><stop offset="65%" stop-color="#122d4c"/><stop offset="100%" stop-color="#081222"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <ellipse cx="32" cy="36" rx="20" ry="16" fill="#214d78" stroke="#72f6ff" stroke-width="1.4"/>
       <circle cx="32" cy="33" r="11" fill="#c89838" stroke="#263442" stroke-width="2.4"/>
       <circle cx="32" cy="33" r="7" fill="none" stroke="#fff294" stroke-width="2"/>
       <circle cx="32" cy="33" r="3" fill="#ffe868"/>
       <circle cx="15" cy="34" r="3" fill="#72f6ff"/><circle cx="49" cy="34" r="3" fill="#72f6ff"/>
       <path d="M12 18 Q32 6 52 18" fill="none" stroke="#ffd858" stroke-width="2" stroke-linecap="round"/>`
    );
  }

  if (bossId === 'oil_leopard') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="42%" r="62%"><stop offset="0%" stop-color="#5d228c"/><stop offset="65%" stop-color="#1d1832"/><stop offset="100%" stop-color="#0b0d18"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <path d="M12 46 C12 22 22 12 32 12 C42 12 52 22 52 46 C44 52 20 52 12 46 Z" fill="#3a4c5c" stroke="#9e62ff" stroke-width="1.6"/>
       <path d="M18 16 L24 7 L30 15 L36 6 L42 15 L48 10 L46 21 Z" fill="#2c1646" stroke="#c27aff" stroke-width="1.2"/>
       <ellipse cx="32" cy="40" rx="14" ry="9" fill="#506474"/>
       <ellipse cx="32" cy="34" rx="5.5" ry="3.6" fill="#10151e"/>
       <path d="M22 44 Q32 51 42 44 Q32 41 22 44 Z" fill="#8e2038"/>
       <polygon points="24,43 26,50 28,43" fill="#fff"/><polygon points="36,43 38,50 40,43" fill="#fff"/>
       <ellipse cx="22" cy="27" rx="4.5" ry="3.2" fill="#ffbe2e"/><rect x="21.3" y="24.2" width="1.4" height="5.5" fill="#120808"/>
       <ellipse cx="42" cy="27" rx="4.5" ry="3.2" fill="#ffbe2e"/><rect x="41.3" y="24.2" width="1.4" height="5.5" fill="#120808"/>
       <path d="M14 38 L4 36 M14 41 L5 42 M50 38 L60 36 M50 41 L59 42" stroke="#dceef8" stroke-width="1.4" stroke-linecap="round"/>`
    );
  }
  if (bossId === 'net_squid') {
    return wrap(
      `<radialGradient id="${g1}" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#8a1f62"/><stop offset="65%" stop-color="#2e1136"/><stop offset="100%" stop-color="#100818"/></radialGradient>`,
      `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
       <path d="M12 18 L32 4 L52 18 L43 26 H21 Z" fill="#e64488" opacity=".82"/>
       <path d="M20 34 C20 12 44 12 44 34 Z" fill="#7c2060" stroke="#ff7cb8" stroke-width="1.5"/>
       <path d="M20 20 L44 26 M20 28 L44 21" stroke="#e8ba62" stroke-width="1.8"/>
       <circle cx="44" cy="24" r="3.5" fill="#f07834" stroke="#fff2cc" stroke-width="1"/>
       <circle cx="24" cy="36" r="5.5" fill="#ffe048" stroke="#280e2c" stroke-width="1.6"/><rect x="20.5" y="35" width="7" height="2" fill="#0d0814"/>
       <circle cx="40" cy="36" r="5.5" fill="#ffe048" stroke="#280e2c" stroke-width="1.6"/><rect x="36.5" y="35" width="7" height="2" fill="#0d0814"/>
       <path d="M16 44 C10 49 9 56 14 60 M25 46 C22 52 24 58 28 60 M39 46 C42 52 40 58 36 60 M48 44 C54 49 55 56 50 60" fill="none" stroke="#c83882" stroke-width="4" stroke-linecap="round"/>`
    );
  }
  return wrap(
    `<radialGradient id="${g1}" cx="50%" cy="48%" r="65%"><stop offset="0%" stop-color="#6b3218"/><stop offset="65%" stop-color="#1c2f40"/><stop offset="100%" stop-color="#0b1520"/></radialGradient>`,
    `<rect width="64" height="64" rx="14" fill="url(#${g1})"/>
     <path d="M26 26 L32 6 L38 26 M27 18 H37 M29 12 H35" fill="none" stroke="#f2b82c" stroke-width="2"/>
     <circle cx="32" cy="6" r="2.6" fill="#ff6832"/>
     <rect x="14" y="25" width="36" height="14" rx="3" fill="#e8f3f8" stroke="#1e3a4c" stroke-width="1.5"/>
     <rect x="20" y="28" width="24" height="5" rx="1.5" fill="#102c40"/>
     <path d="M8 38 H56 L51 54 H13 Z" fill="#213b4e" stroke="#e8742a" stroke-width="1.8"/>
     <circle cx="32" cy="46" r="7.5" fill="#ff6a1c" stroke="#182c38" stroke-width="2.2"/>
     <path d="M26 46 H38 M32 40 V52" stroke="#1a2c38" stroke-width="1.8"/>
     <circle cx="14" cy="43" r="3" fill="#ff8a32"/><circle cx="50" cy="43" r="3" fill="#ff8a32"/>`
  );
}

// --- 8 Distinct Penguin Hero Avatars (48 x 48) ---
export function getPenguinAvatarSVG(speciesId) {
  const specs = {
    gentoo:     { bg: '#15475e', head: '#20323e', beak: '#f26b26', extra: '<path d="M13 18 Q24 11 35 18 Q24 15 13 18 Z" fill="#f6fbfe"/>' },
    adelie:     { bg: '#1a3854', head: '#192630', beak: '#283640', extra: '<circle cx="17" cy="22" r="4.2" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="31" cy="22" r="4.2" fill="none" stroke="#fff" stroke-width="1.8"/>' },
    chinstrap:  { bg: '#134e52', head: '#20313d', beak: '#202b34', extra: '<path d="M12 24 C12 36 36 36 36 24 C36 39 12 39 12 24 Z" fill="#f4fbfe"/><path d="M14 29 Q24 36 34 29" fill="none" stroke="#18222a" stroke-width="1.8"/>' },
    emperor:    { bg: '#3e3014', head: '#1c2a36', beak: '#2c3640', extra: '<ellipse cx="13" cy="28" rx="4.5" ry="6" fill="#ffbe32"/><ellipse cx="35" cy="28" rx="4.5" ry="6" fill="#ffbe32"/><path d="M22 30 Q24 33 26 30" stroke="#f07e2c" stroke-width="2"/>' },
    macaroni:   { bg: '#4e2214', head: '#1c2832', beak: '#d85624', extra: '<path d="M14 18 L5 11 L13 15 L6 7 L18 15 M34 18 L43 11 L35 15 L42 7 L30 15" fill="none" stroke="#ffcc32" stroke-width="2.4" stroke-linecap="round"/>' },
    littleblue: { bg: '#123e72', head: '#2a6cb0', beak: '#243a4d', extra: '<ellipse cx="24" cy="36" rx="11" ry="8" fill="#eaf6ff"/>' },
    yelloweyed: { bg: '#383d14', head: '#485966', beak: '#d47c48', extra: '<path d="M11 22 Q24 14 37 22 Q24 20 11 22 Z" fill="#ffe248"/><circle cx="17" cy="22" r="3" fill="#ffe852"/><circle cx="31" cy="22" r="3" fill="#ffe852"/>' },
    galapagos:  { bg: '#104438', head: '#243540', beak: '#32424e', extra: '<path d="M12 23 C12 16 20 15 24 17 C28 15 36 16 36 23" fill="none" stroke="#e8f6fa" stroke-width="2.2"/><path d="M14 40 Q24 33 34 40" fill="none" stroke="#18222a" stroke-width="2.4"/>' },
  };
  const s = specs[speciesId] || specs.gentoo;
  return `<svg class="race-art penguin-avatar" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="48" height="48" rx="11" fill="${s.bg}"/>
    <ellipse cx="24" cy="40" rx="15" ry="12" fill="#f2f9fc"/>
    <circle cx="24" cy="24" r="14" fill="${s.head}"/>
    <ellipse cx="24" cy="33" rx="10" ry="9" fill="#f4fbfe"/>
    ${s.extra}
    <circle cx="17" cy="22" r="2.3" fill="#101820"/><circle cx="16.2" cy="21.2" r=".9" fill="#fff"/>
    <circle cx="31" cy="22" r="2.3" fill="#101820"/><circle cx="30.2" cy="21.2" r=".9" fill="#fff"/>
    <polygon points="24,33 19,25 29,25" fill="${s.beak}"/>
  </svg>`;
}
