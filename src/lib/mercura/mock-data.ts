import type { ParsedReceipt } from "./types";

/**
 * Realistic sample receipts the mock adapter hands out. Dates are relative
 * offsets (days ago) so demo data always looks recent.
 */
export interface MockReceiptTemplate extends Omit<ParsedReceipt, "purchasedAt"> {
  id: string;
  daysAgo: number;
  time: string; // HH:MM
}

const t = (
  id: string,
  merchant: string,
  daysAgo: number,
  time: string,
  items: Array<[string, number, number]>,
  paymentMethod = "Karte",
): MockReceiptTemplate => {
  const lineItems = items.map(([description, quantity, unitPrice]) => ({
    description,
    quantity,
    unitPrice,
    total: Math.round(quantity * unitPrice * 100) / 100,
  }));
  return {
    id,
    merchant: { name: merchant },
    daysAgo,
    time,
    currency: "EUR",
    total: Math.round(lineItems.reduce((s, i) => s + i.total, 0) * 100) / 100,
    items: lineItems,
    paymentMethod,
  };
};

export const MOCK_RECEIPTS: MockReceiptTemplate[] = [
  t("rewe-week", "REWE Markt GmbH", 2, "18:42", [
    ["Hafermilch Oatly 1L", 2, 2.29],
    ["Bio Eier 10 Stk", 1, 3.99],
    ["Avocado", 3, 1.19],
    ["Tomaten Rispe 500g", 1, 2.49],
    ["Vollkornbrot", 1, 2.89],
    ["ja! Spaghetti 500g", 2, 0.99],
    ["Linsen rot 500g", 1, 1.79],
    ["Spinat frisch", 1, 1.99],
    ["Pfand Leergut", 1, -1.5],
  ]),
  t("aldi-saver", "ALDI SÜD", 5, "12:10", [
    ["Milsani Joghurt 500g", 2, 0.89],
    ["Bananen 1kg", 1, 1.29],
    ["Toastbrot", 1, 0.99],
    ["Kartoffeln 2,5kg", 1, 2.49],
    ["Hackfleisch gemischt 500g Aktion", 1, 3.49],
    ["Mineralwasser 6x1,5L", 1, 1.74],
    ["Käse Scheiben", 1, 1.69],
  ]),
  t("cafe-flat-white", "Man versus Machine Coffee Roasters", 1, "08:37", [
    ["Flat White", 1, 4.2],
    ["Croissant", 1, 2.8],
  ]),
  t("cafe-cold-brew", "Standl 20 Kaffee", 3, "15:05", [
    ["Cold Brew", 1, 4.5],
    ["Cappuccino", 1, 3.9],
    ["Zimtschnecke", 1, 3.5],
  ]),
  t("thalia-books", "Thalia Buchhandlung", 6, "16:48", [
    ["Taschenbuch 'Der Distelfink'", 1, 14.0],
    ["Hardcover 'Intermezzo'", 1, 26.0],
    ["Notizbuch Moleskine A5", 1, 19.9],
  ]),
  t("kino", "CinemaxX München", 4, "20:15", [
    ["Kinoticket Erw. Saal 3", 2, 13.5],
    ["Popcorn süß groß", 1, 7.5],
    ["Cola 0,5L", 2, 4.9],
  ]),
  t("osteria", "L'Osteria", 2, "20:48", [
    ["Pizza Prosciutto e Funghi", 1, 13.9],
    ["Pasta Tagliatelle al Salmone", 1, 15.4],
    ["Antipasti Misti", 1, 11.9],
    ["Wein Primitivo 0,2", 2, 7.2],
    ["Tiramisu", 1, 6.9],
    ["Espresso", 2, 2.4],
  ]),
  t("ramen", "Takumi Ramen", 7, "13:22", [
    ["Tonkotsu Ramen", 1, 14.5],
    ["Gyoza 6 Stk", 1, 7.0],
    ["Ramune", 1, 3.5],
  ]),
  t("lieferando", "Lieferando - Burgerheart", 1, "21:30", [
    ["Cheese Burger Menü", 1, 14.9],
    ["Sweet Potato Fries", 1, 5.9],
    ["Lieferung", 1, 2.5],
  ], "Online"),
  t("db-ice", "DB Fernverkehr AG", 9, "07:12", [
    ["Sparpreis ICE München - Berlin", 1, 49.9],
    ["Sitzplatzreservierung", 1, 5.2],
  ], "Online"),
  t("hostel", "a&o Hostel Berlin Mitte", 8, "22:04", [
    ["Übernachtung Doppelzimmer 2 Nächte", 1, 118.0],
    ["Frühstück", 2, 9.5],
  ]),
  t("mvg", "MVG Automat Hauptbahnhof", 1, "08:02", [
    ["Einzelfahrt Zone M", 1, 3.9],
  ]),
  t("tankstelle", "Aral Tankstelle", 6, "17:30", [
    ["Super E10 32,4L", 1, 55.08],
    ["Kaffee to go", 1, 2.2],
  ]),
  t("decathlon", "Decathlon Pasing", 10, "11:46", [
    ["Laufschuhe Kiprun KS500", 1, 79.99],
    ["Sportshirt Dry", 2, 9.99],
    ["Protein Riegel 12er", 1, 14.99],
  ]),
  t("boulder", "Boulderwelt München Ost", 3, "19:15", [
    ["Eintritt Erwachsene", 1, 15.5],
    ["Chalk 100g", 1, 4.5],
    ["Isotonisch 0,5L", 1, 2.9],
  ]),
  t("mediamarkt", "MediaMarkt", 12, "14:25", [
    ["USB-C Kabel 2m", 1, 12.99],
    ["Logitech MX Master 3S Maus", 1, 99.0],
    ["Powerbank 20000mAh", 1, 34.99],
  ]),
  t("gravis", "GRAVIS München", 5, "15:58", [
    ["AirPods Pro Case Silikon", 1, 19.9],
    ["Ladegerät 30W", 1, 29.9],
  ]),
  t("ikea", "IKEA Deutschland GmbH", 11, "13:40", [
    ["KALLAX Regal 2x2", 1, 44.99],
    ["Duftkerze SINNLIG", 3, 1.99],
    ["Monstera Pflanze 21cm", 1, 14.99],
    ["Übertopf SOCKER", 1, 2.49],
    ["Teller OFTAST 4er", 1, 3.99],
  ]),
  t("bauhaus", "BAUHAUS", 14, "10:05", [
    ["Dübel 8mm 50 Stk", 1, 4.95],
    ["Bohrer Set", 1, 19.95],
    ["Wandfarbe Weiß 5L", 1, 24.95],
    ["Pinsel Set", 1, 7.95],
  ]),
  t("dm", "dm-drogerie markt", 4, "17:55", [
    ["Zahnpasta", 1, 1.95],
    ["Duschgel", 2, 1.45],
    ["Duftkerze", 1, 3.95],
    ["Batterien AA 8er", 1, 3.75],
  ]),
  t("zara", "ZARA Deutschland", 7, "16:20", [
    ["Jeans Straight Fit", 1, 39.95],
    ["T-Shirt Basic", 2, 9.95],
    ["Jacke Oversize", 1, 69.95],
  ]),
  t("humana", "Humana Second Hand", 9, "14:10", [
    ["Hemd Vintage", 1, 8.0],
    ["Pullover Wolle", 1, 12.0],
    ["Gürtel Leder", 1, 5.0],
  ], "Bar"),
  t("bar", "Zephyr Bar", 2, "23:48", [
    ["Negroni", 2, 12.0],
    ["Gin Tonic", 1, 11.0],
    ["Mezcal Sour", 1, 13.0],
  ]),
  t("biergarten", "Augustiner-Keller Biergarten", 6, "19:30", [
    ["Maß Helles", 2, 10.9],
    ["Brezn", 2, 2.5],
    ["Obazda", 1, 7.9],
  ], "Bar"),
  t("eis", "Eiscafé Ballabeni", 1, "16:15", [
    ["Kugel Eis", 3, 1.9],
  ], "Bar"),
  t("baeckerei", "Bäckerei Rischart", 2, "07:50", [
    ["Franzbrötchen", 1, 2.4],
    ["Brezn", 2, 1.1],
    ["Kaffee to go", 1, 2.9],
  ], "Bar"),
  t("friseur", "Friseur Salon Schnittstelle", 13, "11:00", [
    ["Haarschnitt Damen/Herren", 1, 48.0],
    ["Styling", 1, 12.0],
  ]),
  t("douglas", "Douglas Parfümerie", 8, "18:05", [
    ["Serum Vitamin C 30ml", 1, 34.99],
    ["Mascara", 1, 16.99],
  ]),
  t("fressnapf", "Fressnapf", 5, "12:35", [
    ["Katzenfutter Nassfutter 12x85g", 2, 8.99],
    ["Katzenstreu 10L", 1, 9.99],
    ["Katzenspielzeug Feder", 1, 3.49],
  ]),
  t("pinakothek", "Pinakothek der Moderne", 10, "14:00", [
    ["Eintritt Ausstellung", 2, 10.0],
    ["Ausstellungskatalog", 1, 29.0],
  ]),
  t("eventim", "Eventim", 15, "09:10", [
    ["Konzertkarte Stehplatz", 2, 46.5],
    ["Servicegebühr", 1, 4.9],
  ], "Online"),
  t("edeka-small", "EDEKA Simmel", 1, "19:58", [
    ["Pizza TK", 1, 2.99],
    ["Bier Augustiner 0,5L", 2, 1.09],
    ["Chips Paprika", 1, 1.99],
    ["Pfand", 2, 0.08],
  ]),
  t("alnatura", "Alnatura Bio Supermarkt", 3, "10:22", [
    ["Bio Haferflocken 1kg", 1, 2.49],
    ["Bio Mandelmus 250g", 1, 6.99],
    ["Bio Tofu geräuchert", 2, 2.29],
    ["Bio Äpfel 1kg", 1, 3.49],
    ["Bio Olivenöl 500ml", 1, 8.99],
  ]),
  // Sensitive samples: must be discarded entirely by the pipeline.
  t("apotheke", "Rosen-Apotheke", 2, "09:40", [
    ["Ibuprofen 400 20 Stk", 1, 6.95],
    ["Nasenspray", 1, 4.5],
  ]),
  t("spende", "Spendenquittung Ärzte ohne Grenzen", 20, "12:00", [
    ["Spende", 1, 25.0],
  ], "Überweisung"),
];

export function templateToReceipt(tpl: MockReceiptTemplate, now = new Date()): ParsedReceipt {
  const d = new Date(now);
  d.setDate(d.getDate() - tpl.daysAgo);
  const [hh, mm] = tpl.time.split(":").map(Number);
  d.setHours(hh, mm, 0, 0);
  return {
    merchant: tpl.merchant,
    purchasedAt: d.toISOString(),
    currency: tpl.currency,
    total: tpl.total,
    items: tpl.items,
    paymentMethod: tpl.paymentMethod,
  };
}

export function findTemplate(id: string): MockReceiptTemplate {
  const tpl = MOCK_RECEIPTS.find((r) => r.id === id);
  if (!tpl) throw new Error(`Unknown mock receipt: ${id}`);
  return tpl;
}
