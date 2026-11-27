/**
 * Lokale voedingsdatabase en slimme parser voor gangbare producten, porties en natuurlijke taal.
 * Bevat een fallback schatting/lookup voor onbekende producten.
 */

export interface FoodItemNutrition {
  name: string;
  aliases: string[];
  unit: '100g' | 'piece' | 'ml';
  defaultPortionG?: number;
  calories: number; // per 100g or per piece
  protein: number;
  carbs: number;
  fat: number;
}

export const FOOD_DATABASE: FoodItemNutrition[] = [
  // Granen / Koolhydraten
  { name: 'Havermout', aliases: ['haver', 'oats', 'oatmeal'], unit: '100g', calories: 375, protein: 13.5, carbs: 60, fat: 7 },
  { name: 'Basmatirijst (ongekookt)', aliases: ['rijst', 'basmati', 'witte rijst', 'rice'], unit: '100g', calories: 350, protein: 7.5, carbs: 78, fat: 0.8 },
  { name: 'Rijst (gekookt)', aliases: ['gekookte rijst'], unit: '100g', calories: 130, protein: 2.7, carbs: 28, fat: 0.3 },
  { name: 'Pasta (ongekookt)', aliases: ['pasta', 'spaghetti', 'penne', 'macaroni'], unit: '100g', calories: 355, protein: 12.5, carbs: 72, fat: 1.5 },
  { name: 'Volkoren Brood', aliases: ['brood', 'boterham', 'sneetje brood', 'bread'], unit: 'piece', calories: 82, protein: 3.5, carbs: 14.5, fat: 0.9 },
  { name: 'Rijstwafel', aliases: ['rijstwafels', 'rice cake'], unit: 'piece', calories: 30, protein: 0.7, carbs: 6.5, fat: 0.2 },
  { name: 'Aardappel', aliases: ['aardappelen', 'aardappels', 'potato'], unit: '100g', calories: 77, protein: 2, carbs: 17, fat: 0.1 },
  { name: 'Zoete Aardappel', aliases: ['zoete aardappelen', 'sweet potato'], unit: '100g', calories: 86, protein: 1.6, carbs: 20, fat: 0.1 },

  // Eiwitbronnen
  { name: 'Kipfilet (rauw)', aliases: ['kipfilet', 'kip', 'chicken', 'chicken breast'], unit: '100g', calories: 110, protein: 23.5, carbs: 0, fat: 1.5 },
  { name: 'Kipfilet (gebakken)', aliases: ['gebakken kip', 'gegrilde kip'], unit: '100g', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { name: 'Ei', aliases: ['eieren', 'egg', 'eggs'], unit: 'piece', calories: 72, protein: 6.3, carbs: 0.4, fat: 5 },
  { name: 'Eiwit (ei)', aliases: ['eiwit', 'egg white'], unit: 'piece', calories: 17, protein: 3.6, carbs: 0.2, fat: 0.1 },
  { name: 'Whey Proteïne', aliases: ['whey', 'proteine', 'eiwitpoeder', 'protein shake', 'scoop'], unit: '100g', calories: 390, protein: 78, carbs: 6, fat: 5 },
  { name: 'Magere Kwark', aliases: ['kwark', 'magere franse kwark', 'quark'], unit: '100g', calories: 54, protein: 9.5, carbs: 3.8, fat: 0.2 },
  { name: 'Griekse Yoghurt 0%', aliases: ['griekse yoghurt', 'yoghurt', 'greek yogurt'], unit: '100g', calories: 58, protein: 10, carbs: 4, fat: 0.2 },
  { name: 'Rundergehakt (mager)', aliases: ['mager rundergehakt', 'tartaar', 'beef', 'biefstuk'], unit: '100g', calories: 145, protein: 21, carbs: 0, fat: 6.5 },
  { name: 'Zalm', aliases: ['zalmfilet', 'salmon'], unit: '100g', calories: 208, protein: 20, carbs: 0, fat: 13.5 },
  { name: 'Tonijn (in water)', aliases: ['tonijn', 'tuna'], unit: '100g', calories: 115, protein: 26, carbs: 0, fat: 1 },

  // Zuivel / Plantaardig drinken
  { name: 'Halfvolle Melk', aliases: ['melk', 'halfvolle melk', 'milk'], unit: '100g', calories: 47, protein: 3.5, carbs: 4.8, fat: 1.5 },
  { name: 'Amandelmelk (ongezoet)', aliases: ['amandelmelk', 'almond milk'], unit: '100g', calories: 13, protein: 0.4, carbs: 0.2, fat: 1.1 },

  // Fruit & Groenten
  { name: 'Banaan', aliases: ['bananen', 'banana'], unit: 'piece', calories: 105, protein: 1.3, carbs: 27, fat: 0.3 },
  { name: 'Appel', aliases: ['appels', 'apple'], unit: 'piece', calories: 75, protein: 0.4, carbs: 19, fat: 0.2 },
  { name: 'Blauwe Bessen', aliases: ['bessen', 'blueberries', 'blauwe bessen'], unit: '100g', calories: 57, protein: 0.7, carbs: 14.5, fat: 0.3 },
  { name: 'Broccoli', aliases: ['broccoli'], unit: '100g', calories: 34, protein: 2.8, carbs: 4, fat: 0.4 },
  { name: 'Spinazie', aliases: ['spinazie', 'spinach'], unit: '100g', calories: 23, protein: 2.9, carbs: 1.4, fat: 0.4 },

  // Vetten & Noten
  { name: 'Pindakaas', aliases: ['pindakaas', 'peanut butter'], unit: '100g', calories: 620, protein: 25, carbs: 13, fat: 50 },
  { name: 'Olijfolie', aliases: ['olijfolie', 'olie', 'bakolie', 'olive oil'], unit: '100g', calories: 884, protein: 0, carbs: 0, fat: 100 },
  { name: 'Amandelen', aliases: ['noten', 'amandelen', 'walnoten', 'cashews', 'almonds'], unit: '100g', calories: 600, protein: 21, carbs: 9, fat: 52 },
  { name: 'Avocado', aliases: ['avocado'], unit: 'piece', calories: 230, protein: 2.8, carbs: 3, fat: 22 },
  { name: 'Kaas 48+', aliases: ['kaas', 'jong belegen', 'gouda', 'cheese'], unit: '100g', calories: 375, protein: 25, carbs: 0, fat: 31 },
];

export interface ParsedMacroResult {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  confidence: 'exact' | 'partial' | 'estimated';
  recognizedItems: {
    name: string;
    amount: number;
    unit: string;
    calories: number;
  }[];
}

/**
 * Parseert natuurlijke invoer zoals:
 * - "200g havermout"
 * - "2 eieren en 1 banaan"
 * - "150g kipfilet, 75g basmatirijst en 10g olijfolie"
 * - "1 scoop whey en 250ml halfvolle melk"
 * - "1 banaan met 30g pindakaas"
 */
export function parseFoodNaturalLanguage(text: string): ParsedMacroResult {
  const clean = text.trim();
  if (!clean) {
    return { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, confidence: 'exact', recognizedItems: [] };
  }

  // Splits op komma's, ' en ', '+', '&', ' met '
  const segments = clean
    .split(/,|\s+en\s+|\s*\+\s*|\s*&\s*|\s+met\s+/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  let totalCal = 0;
  let totalProt = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  const recognizedItems: ParsedMacroResult['recognizedItems'] = [];
  let foundAny = false;

  for (const segment of segments) {
    // Regex zoekt naar optionele hoeveelheid en eenheid, bijv. "200g", "200 gr", "2", "1.5 scoop", "500 ml"
    // vb: "200g havermout" -> amount=200, unit="g", food="havermout"
    // vb: "2 eieren" -> amount=2, unit="", food="eieren"
    const match = segment.match(/^(\d+(?:[.,]\d+)?)\s*(g|gr|gram|kg|ml|cl|l|scoop|scoops|stuks?|plakjes?|sneetjes?|st|x)?\s+(.*)$/i);

    let amount = 1;
    let unit = 'piece';
    let foodQuery = segment.toLowerCase();

    if (match) {
      amount = parseFloat(match[1].replace(',', '.'));
      const rawUnit = (match[2] || '').toLowerCase();
      foodQuery = match[3].trim().toLowerCase();

      if (rawUnit === 'kg') {
        amount *= 1000;
        unit = 'g';
      } else if (rawUnit === 'l') {
        amount *= 1000;
        unit = 'ml';
      } else if (rawUnit === 'cl') {
        amount *= 10;
        unit = 'ml';
      } else if (['g', 'gr', 'gram', 'ml'].includes(rawUnit)) {
        unit = 'g';
      } else if (['scoop', 'scoops'].includes(rawUnit)) {
        amount *= 30; // 1 scoop = ~30g
        unit = 'g';
      } else {
        unit = 'piece';
      }
    } else {
      // Check if ends with grams: e.g. "havermout 200g"
      const endMatch = segment.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(g|gr|gram|ml|stuks?)?$/i);
      if (endMatch) {
        foodQuery = endMatch[1].trim().toLowerCase();
        amount = parseFloat(endMatch[2].replace(',', '.'));
        const rawUnit = (endMatch[3] || 'g').toLowerCase();
        unit = ['g', 'gr', 'gram', 'ml'].includes(rawUnit) ? 'g' : 'piece';
      }
    }

    // Zoek beste match in database
    let bestFood: FoodItemNutrition | null = null;
    let bestScore = 0;

    for (const item of FOOD_DATABASE) {
      const allNames = [item.name.toLowerCase(), ...item.aliases.map((a) => a.toLowerCase())];
      for (const alias of allNames) {
        if (foodQuery === alias) {
          bestFood = item;
          bestScore = 100;
          break;
        }
        if (foodQuery.includes(alias) || alias.includes(foodQuery)) {
          const score = alias.length;
          if (score > bestScore) {
            bestScore = score;
            bestFood = item;
          }
        }
      }
      if (bestScore === 100) break;
    }

    if (bestFood) {
      foundAny = true;
      let factor = 1;
      let displayUnit = `${amount} st`;

      if (bestFood.unit === '100g' || bestFood.unit === 'ml') {
        if (unit === 'piece') {
          // Gebruiker zei bijv. "1 biefstuk" of "1 portie havermout"
          const portion = bestFood.defaultPortionG ?? 100;
          factor = (amount * portion) / 100;
          displayUnit = `${amount * portion}g`;
        } else {
          factor = amount / 100;
          displayUnit = `${amount}g`;
        }
      } else {
        // item unit is piece (bijv. ei, banaan, appel)
        if (unit === 'g') {
          // Gebruiker specificeert grammen voor een per-stuk item (bijv. 150g banaan)
          factor = amount / 100;
          displayUnit = `${amount}g`;
        } else {
          factor = amount;
          displayUnit = `${amount} st`;
        }
      }

      const itemCal = Math.round(bestFood.calories * factor);
      const itemProt = Math.round(bestFood.protein * factor * 10) / 10;
      const itemCarbs = Math.round(bestFood.carbs * factor * 10) / 10;
      const itemFat = Math.round(bestFood.fat * factor * 10) / 10;

      totalCal += itemCal;
      totalProt += itemProt;
      totalCarbs += itemCarbs;
      totalFat += itemFat;

      recognizedItems.push({
        name: bestFood.name,
        amount,
        unit: displayUnit,
        calories: itemCal,
      });
    } else {
      // Heuristische fallback schatting als het product nog niet in de database staat
      // Kijk of er een aantal grammen in staat
      const gramsFallback = unit === 'g' ? amount : 100;
      // Standaard gebalanceerde maaltijd schatting: ~1.5 kcal/g, 10g prot per 100g
      const estCal = Math.round(gramsFallback * 1.6);
      const estProt = Math.round(gramsFallback * 0.12);
      const estCarbs = Math.round(gramsFallback * 0.18);
      const estFat = Math.round(gramsFallback * 0.05);

      totalCal += estCal;
      totalProt += estProt;
      totalCarbs += estCarbs;
      totalFat += estFat;

      recognizedItems.push({
        name: foodQuery || segment,
        amount,
        unit: unit === 'g' ? `${amount}g` : `${amount} portie`,
        calories: estCal,
      });
    }
  }

  return {
    calories: Math.round(totalCal),
    proteinG: Math.round(totalProt),
    carbsG: Math.round(totalCarbs),
    fatG: Math.round(totalFat),
    confidence: foundAny ? 'exact' : 'estimated',
    recognizedItems,
  };
}
