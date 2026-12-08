/**
 * Receipt categories. Rule based, deterministic, German + English keywords.
 * Sensitive categories are never stored and never influence anything.
 */

export const CATEGORY_KEYS = [
  "food_out",
  "groceries",
  "coffee",
  "travel",
  "culture",
  "sport",
  "tech",
  "home",
  "fashion",
  "nightlife",
  "mobility",
  "wellness",
  "sweets",
  "pets",
  "other",
] as const;

export type Category = (typeof CATEGORY_KEYS)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  food_out: "Essen gehen",
  groceries: "Lebensmittel",
  coffee: "Kaffee",
  travel: "Reisen",
  culture: "Kultur",
  sport: "Sport",
  tech: "Technik",
  home: "Zuhause",
  fashion: "Mode",
  nightlife: "Nachtleben",
  mobility: "Mobilität",
  wellness: "Wellness",
  sweets: "Süßes",
  pets: "Haustier",
  other: "Sonstiges",
};

/** Categories a user may pick as guilty pleasure badge. */
export const GUILTY_PLEASURE_OPTIONS: Category[] = [
  "sweets",
  "coffee",
  "food_out",
  "nightlife",
  "fashion",
  "tech",
  "culture",
  "home",
  "travel",
  "wellness",
];


/** Unicode-aware keyword regex: JS `\b` only knows ASCII, so umlauts would break word boundaries. */
function rx(words: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, "iu");
}
/** Merchant names are often compounds (Boulderwelt, Eiscafé-Kette), so only the start of a word must match. */
function rxPrefix(words: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})`, "iu");
}

export type SensitiveReason = "pharmacy" | "medical" | "donation" | "political" | "religious";

const SENSITIVE_PATTERNS: Array<[SensitiveReason, RegExp]> = [
  ["pharmacy", rx(String.raw`(apotheke\p{L}*|pharmacy|pharma|rezept|ibuprofen|paracetamol|aspirin|medikament|tablette[n]?|salbe|arznei)`)],
  ["medical", rx(String.raw`(arztpraxis|praxis|arzt|ärztin|zahnarzt|klinik|krankenhaus|physiotherapie|therapie|labor|igel-?leistung|doctor|clinic|hospital)`)],
  ["donation", rx(String.raw`(spende\p{L}*|donation|donate|unicef|dkms|caritas|rotes kreuz|drk|seenotrettung|greenpeace|wwf|ärzte ohne grenzen)`)],
  ["political", rx(String.raw`(partei|mitgliedsbeitrag partei|cdu|csu|spd|fdp|grüne|die linke|afd|volt|wahlkampf|political party)`)],
  ["religious", rx(String.raw`(kirche|kirchensteuer|gemeinde|moschee|synagoge|tempel|kloster|pfarrei|diözese|bistum|church|mosque|synagogue)`)],
];

export function detectSensitive(text: string): SensitiveReason | null {
  for (const [reason, re] of SENSITIVE_PATTERNS) {
    if (re.test(text)) return reason;
  }
  return null;
}

const MERCHANT_RULES: Array<[Category, RegExp]> = [
  ["coffee", rxPrefix(String.raw`(starbucks|café|cafe|kaffee|coffee|espresso|rösterei|roastery|barista|man versus machine|dinzler|balance coffee)`)],
  ["sweets", rxPrefix(String.raw`(eisdiele|eiscafé|gelato|gelateria|bäckerei|backstube|konditorei|patisserie|rischart|zöttl|ditsch|backwerk|cupcake|donut)`)],
  ["nightlife", rxPrefix(String.raw`(bar|club|lounge|kneipe|pub|biergarten|brauhaus|cocktail|augustiner|hofbräu|späti|spätkauf)`)],
  ["food_out", rxPrefix(String.raw`(restaurant|ristorante|trattoria|pizzeria|osteria|bistro|imbiss|burger|sushi|ramen|döner|kebab|vapiano|l'osteria|hans im glück|dean ?& ?david|lieferando|wolt|uber eats|wirtshaus|gasthaus|gasthof|brasserie|tapas|thai|vietnam|indisch|mensa|kantine|food ?court)`)],
  ["groceries", rxPrefix(String.raw`(rewe|edeka|aldi|lidl|penny|netto|kaufland|hit|tegut|denn'?s|alnatura|bio ?company|basic|norma|real|globus|marktkauf|v-?markt|viktualienmarkt|wochenmarkt|supermarkt|supermarket|nahkauf|getränkemarkt|fristo|trinkgut)`)],
  ["travel", rxPrefix(String.raw`(deutsche bahn|db fernverkehr|db vertrieb|flixbus|flixtrain|lufthansa|eurowings|ryanair|easyjet|condor|booking\.com|airbnb|hostel|hotel|motel one|a&o|jugendherberge|reisebüro|interrail|omio|trainline)`)],
  ["mobility", rxPrefix(String.raw`(mvg|mvv|bvg|hvv|vgn|rmv|vrr|kvb|ssb|ubahn|s-bahn|tram|verkehrsverbund|aral|shell|esso|jet tankstelle|total ?energies|tankstelle|tier|lime|voi|bolt|uber|free ?now|share ?now|miles|sixt|emmy|call a bike|nextbike|parkhaus|parkschein|parking)`)],
  ["culture", rxPrefix(String.raw`(thalia|hugendubel|buchhandlung|bücher|books|dussmann|kino|cinema|cinemaxx|cinestar|arri|museum|pinakothek|lenbachhaus|theater|theatre|oper|philharmonie|konzert|concert|eventim|ticketmaster|galerie|ausstellung|lesung|literaturhaus|comic|vinyl|plattenladen|schallplatten)`)],
  ["sport", rxPrefix(String.raw`(decathlon|sportscheck|intersport|sport ?2000|runners ?point|fitness|gym|mcfit|fitx|urban sports|boulder|kletter|schwimmbad|therme|yoga|pilates|crossfit|skiverleih|surf|tennis|fußball|football|bike|fahrrad|rad ?sport|nike|adidas|puma|under armour|on running)`)],
  ["tech", rxPrefix(String.raw`(mediamarkt|media markt|saturn|cyberport|apple store|apple|conrad|gravis|notebooksbilliger|alternate|amazon|electronic|elektronik|computer|gaming|game ?stop|nintendo|playstation|steam|logitech|samsung|sony|teufel|elektro)`)],
  ["home", rxPrefix(String.raw`(ikea|bauhaus|obi|hornbach|toom|hagebau|depot|butlers|westwing|home24|möbel|moebel|xxxlutz|höffner|segmüller|roller|poco|dehner|gartencenter|blumen|pflanzen|florist|dm|dm-drogerie|rossmann|müller|drogerie|tedi|action|wohnen|kerzen|deko)`)],
  ["fashion", rxPrefix(String.raw`(zara|h&m|h ?& ?m|mango|uniqlo|cos|arket|weekday|monki|zalando|about you|asos|c&a|primark|peek ?& ?cloppenburg|p&c|s\.oliver|esprit|hollister|levi'?s|snipes|footlocker|deichmann|görtz|humana|vintage|second ?hand|secondhand|boutique|mode|fashion|textil)`)],
  ["wellness", rxPrefix(String.raw`(friseur|frisör|hair|barber|salon|kosmetik|nagelstudio|nails|massage|spa|sauna|wellness|douglas|sephora|rituals|lush|parfümerie|beauty)`)],
  ["pets", rxPrefix(String.raw`(fressnapf|zooplus|zoo ?royal|tierbedarf|tierhandlung|hundesalon|katzenfutter|hundefutter|pet shop|petshop)`)],
];

const ITEM_RULES: Array<[Category, RegExp]> = [
  ["coffee", rx(String.raw`(cappuccino|latte|espresso|americano|flat white|cortado|kaffee|coffee|filterkaffee|cold brew|kaffeebohnen|espressobohnen|matcha|chai)`)],
  ["sweets", rx(String.raw`(eis|eiscreme|gelato|kugel|schokolade|schoko|pralinen|gummibärchen|haribo|kinder|milka|ritter sport|keks|cookie|kuchen|torte|croissant|franzbrötchen|brezn?e?l?|muffin|donut|cupcake|bonbon|lakritz|waffel|crêpe|crepe|tiramisu|dessert|nachtisch|zimtschnecke)`)],
  ["nightlife", rx(String.raw`(bier|beer|helles|weißbier|weissbier|pils|radler|aperol|spritz|gin|tonic|wodka|vodka|rum|whisky|whiskey|tequila|cocktail|longdrink|mojito|negroni|shot|wein|weißwein|rotwein|prosecco|sekt|champagner|hugo|maß|mass|halbe)`)],
  ["food_out", rx(String.raw`(pizza|pasta|burger|pommes|fries|sushi|ramen|pho|curry|bowl|salat|salad|wrap|döner|kebab|falafel|schnitzel|steak|risotto|gnocchi|lasagne|tagliatelle|antipasti|bruschetta|suppe|soup|menü|menu|hauptgericht|vorspeise|tapas|dim sum|bao|taco|burrito|quesadilla|nudeln|pad thai|lieferung|delivery)`)],
  ["groceries", rx(String.raw`(milch|hafermilch|oatly|joghurt|käse|butter|eier|brot|toast|mehl|zucker|salz|reis|nudeln|spaghetti|tomaten|gurke|paprika|zwiebeln|kartoffeln|äpfel|apfel|bananen|avocado|spinat|salat|hähnchen|hackfleisch|tofu|linsen|bohnen|müsli|haferflocken|olivenöl|essig|wasser|sprudel|saft|cola|limo|tee|kaffee pulver|windeln|toilettenpapier|spülmittel|waschmittel|zahnpasta|shampoo|duschgel|pfand|leergut)`)],
  ["travel", rx(String.raw`(flug|flight|ticket fernverkehr|ice|sparpreis|flexpreis|intercity|bahncard|hotel|übernachtung|nacht|night|hostel|koffer|trolley|reiseadapter|sitzplatzreservierung|boarding)`)],
  ["mobility", rx(String.raw`(einzelfahrt|tageskarte|wochenkarte|monatskarte|isarcard|deutschlandticket|streifenkarte|fahrkarte|ticket nahverkehr|benzin|super e10|super e5|diesel|tanken|parkticket|parkgebühr|e-?scooter|leihrad|fahrt)`)],
  ["culture", rx(String.raw`(buch|bücher|roman|taschenbuch|hardcover|paperback|comic|manga|kinoticket|kino|eintritt|ticket konzert|konzertkarte|museum|ausstellung|theaterkarte|oper|vinyl|lp|schallplatte|zeitschrift|magazin|zeitung|hörbuch|notizbuch|moleskine)`)],
  ["sport", rx(String.raw`(laufschuhe|running|sneaker sport|trikot|sportshirt|leggings|yogamatte|hanteln|kettlebell|protein|whey|riegel|isotonisch|schwimmbrille|badekappe|fahrradschlauch|helm|kletterschuhe|chalk|mitgliedschaft|monatsbeitrag gym|tageskarte bad|sauna)`)],
  ["tech", rx(String.raw`(usb|usb-c|kabel|ladegerät|adapter|hdmi|kopfhörer|headphones|airpods|earbuds|maus|tastatur|keyboard|monitor|ssd|festplatte|speicherkarte|sd-karte|powerbank|smartphone|iphone|handyhülle|case|tablet|laptop|notebook|controller|konsole|spiel|game|software|lizenz|smart home|hue|echo|alexa|kindle|webcam|mikrofon|drucker|toner)`)],
  ["home", rx(String.raw`(kissen|decke|bettwäsche|handtuch|vase|kerze|duftkerze|bilderrahmen|regal|lampe|leuchte|glühbirne|pflanze|monstera|blumenerde|übertopf|topf|pfanne|messer|teller|tasse|becher|gläser|glas|besteck|schraube|dübel|bohrer|farbe|pinsel|klebeband|batterien|putzmittel|schwamm|kleiderbügel|vorhang|teppich|hocker|stuhl|tisch)`)],
  ["fashion", rx(String.raw`(t-?shirt|shirt|hemd|bluse|pullover|hoodie|sweater|cardigan|jacke|mantel|jeans|hose|chino|rock|kleid|dress|jumpsuit|shorts|socken|strumpfhose|unterwäsche|bh|boxershorts|schuhe|sneaker|boots|stiefel|sandalen|gürtel|mütze|cap|schal|handschuhe|tasche|rucksack|sonnenbrille|ohrringe|kette|armband|ring)`)],
  ["wellness", rx(String.raw`(haarschnitt|schnitt|färben|coloration|styling|bart|rasur|maniküre|pediküre|gel nails|massage|gesichtsbehandlung|facial|peeling|serum|creme|lotion|parfum|parfüm|eau de|mascara|lippenstift|foundation|concealer|nagellack|badebombe|körperöl)`)],
  ["pets", rx(String.raw`(hundefutter|katzenfutter|trockenfutter|nassfutter|katzenstreu|leine|halsband|hundespielzeug|katzenspielzeug|kratzbaum|futternapf|leckerli|kauknochen)`)],
];

export function categorizeMerchant(merchantName: string): Category {
  for (const [cat, re] of MERCHANT_RULES) {
    if (re.test(merchantName)) return cat;
  }
  return "other";
}

export function categorizeItem(description: string, fallback: Category): Category {
  for (const [cat, re] of ITEM_RULES) {
    if (re.test(description)) return cat;
  }
  return fallback;
}

export const DISCOUNT_PATTERN = rx(String.raw`(rabatt|angebot|aktion|sale|reduziert|-?\d+ ?%|coupon|gutschein|treuepunkte|payback|deal|bonus|discount|sparpreis|eigenmarke|ja!|gut ?& ?günstig|k-classic|milsani|clever)`);

export function isDiscountItem(description: string): boolean {
  return DISCOUNT_PATTERN.test(description);
}
