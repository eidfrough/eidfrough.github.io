const CODES = "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU MK NO OM PF PK PW PS PA PG PY PE PH PL PT QA RO RU RW SH KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN WF YE ZM ZW".split(" ");
const special = { ONLINE: { en: "Online (no travel)", fa: "آنلاین (بدون سفر)" }, MULTI: { en: "Several countries", fa: "چند کشور" }, ANY: { en: "Country you choose", fa: "کشور به انتخاب شما" }, EU: { en: "Europe (several countries)", fa: "اروپا (چند کشور)" } };
const mk = (l) => { try { return new Intl.DisplayNames(l, { type: "region" }); } catch { return { of: (c) => c }; } };
const dn = { en: mk(["en-GB"]), fa: mk(["fa-AF", "fa"]) };
export const isSpecial = (c) => !!special[c];
// The names never change, so they are worked out and sorted once for each language.
const names = {}, sorted = {};
export const cname = (c, lang) => { const m = (names[lang] ||= {}); return (m[c] ??= special[c]?.[lang] || (c ? dn[lang].of(c) : "")); };
export const countries = (lang) => (sorted[lang] ||= CODES.map((c) => [c, cname(c, lang)]).sort((a, b) => a[1].localeCompare(b[1], lang)));
