// Country name to ISO 3166-1 alpha-2 mapping (supports Spanish, English, and common aliases)
const COUNTRY_MAP: Record<string, { code: string; name: string; emoji: string }> = {
  // Europa
  italia: { code: 'it', name: 'Italia', emoji: '🇮🇹' },
  italy: { code: 'it', name: 'Italia', emoji: '🇮🇹' },
  it: { code: 'it', name: 'Italia', emoji: '🇮🇹' },
  espana: { code: 'es', name: 'España', emoji: '🇪🇸' },
  spain: { code: 'es', name: 'España', emoji: '🇪🇸' },
  es: { code: 'es', name: 'España', emoji: '🇪🇸' },
  francia: { code: 'fr', name: 'Francia', emoji: '🇫🇷' },
  france: { code: 'fr', name: 'Francia', emoji: '🇫🇷' },
  fr: { code: 'fr', name: 'Francia', emoji: '🇫🇷' },
  alemania: { code: 'de', name: 'Alemania', emoji: '🇩🇪' },
  germany: { code: 'de', name: 'Alemania', emoji: '🇩🇪' },
  de: { code: 'de', name: 'Alemania', emoji: '🇩🇪' },
  portugal: { code: 'pt', name: 'Portugal', emoji: '🇵🇹' },
  pt: { code: 'pt', name: 'Portugal', emoji: '🇵🇹' },
  reinounido: { code: 'gb', name: 'Reino Unido', emoji: '🇬🇧' },
  uk: { code: 'gb', name: 'Reino Unido', emoji: '🇬🇧' },
  unitedkingdom: { code: 'gb', name: 'Reino Unido', emoji: '🇬🇧' },
  inglaterra: { code: 'gb', name: 'Inglaterra', emoji: '🇬🇧' },
  england: { code: 'gb', name: 'Inglaterra', emoji: '🇬🇧' },
  gb: { code: 'gb', name: 'Reino Unido', emoji: '🇬🇧' },
  grecia: { code: 'gr', name: 'Grecia', emoji: '🇬🇷' },
  greece: { code: 'gr', name: 'Grecia', emoji: '🇬🇷' },
  gr: { code: 'gr', name: 'Grecia', emoji: '🇬🇷' },
  suiza: { code: 'ch', name: 'Suiza', emoji: '🇨🇭' },
  switzerland: { code: 'ch', name: 'Suiza', emoji: '🇨🇭' },
  ch: { code: 'ch', name: 'Suiza', emoji: '🇨🇭' },
  austria: { code: 'at', name: 'Austria', emoji: '🇦🇹' },
  at: { code: 'at', name: 'Austria', emoji: '🇦🇹' },
  paisesbajos: { code: 'nl', name: 'Países Bajos', emoji: '🇳🇱' },
  netherlands: { code: 'nl', name: 'Países Bajos', emoji: '🇳🇱' },
  holanda: { code: 'nl', name: 'Países Bajos', emoji: '🇳🇱' },
  nl: { code: 'nl', name: 'Países Bajos', emoji: '🇳🇱' },
  belgica: { code: 'be', name: 'Bélgica', emoji: '🇧🇪' },
  belgium: { code: 'be', name: 'Bélgica', emoji: '🇧🇪' },
  be: { code: 'be', name: 'Bélgica', emoji: '🇧🇪' },
  irlanda: { code: 'ie', name: 'Irlanda', emoji: '🇮🇪' },
  ireland: { code: 'ie', name: 'Irlanda', emoji: '🇮🇪' },
  ie: { code: 'ie', name: 'Irlanda', emoji: '🇮🇪' },
  noruega: { code: 'no', name: 'Noruega', emoji: '🇳🇴' },
  norway: { code: 'no', name: 'Noruega', emoji: '🇳🇴' },
  no: { code: 'no', name: 'Noruega', emoji: '🇳🇴' },
  suecia: { code: 'se', name: 'Suecia', emoji: '🇸🇪' },
  sweden: { code: 'se', name: 'Suecia', emoji: '🇸🇪' },
  se: { code: 'se', name: 'Suecia', emoji: '🇸🇪' },
  dinamarca: { code: 'dk', name: 'Dinamarca', emoji: '🇩🇰' },
  denmark: { code: 'dk', name: 'Dinamarca', emoji: '🇩🇰' },
  dk: { code: 'dk', name: 'Dinamarca', emoji: '🇩🇰' },
  finlandia: { code: 'fi', name: 'Finlandia', emoji: '🇫🇮' },
  finland: { code: 'fi', name: 'Finlandia', emoji: '🇫🇮' },
  fi: { code: 'fi', name: 'Finlandia', emoji: '🇫🇮' },
  republicacheca: { code: 'cz', name: 'República Checa', emoji: '🇨🇿' },
  czechia: { code: 'cz', name: 'República Checa', emoji: '🇨🇿' },
  cz: { code: 'cz', name: 'República Checa', emoji: '🇨🇿' },
  hungria: { code: 'hu', name: 'Hungría', emoji: '🇭🇺' },
  hungary: { code: 'hu', name: 'Hungría', emoji: '🇭🇺' },
  hu: { code: 'hu', name: 'Hungría', emoji: '🇭🇺' },
  polonia: { code: 'pl', name: 'Polonia', emoji: '🇵🇱' },
  poland: { code: 'pl', name: 'Polonia', emoji: '🇵🇱' },
  pl: { code: 'pl', name: 'Polonia', emoji: '🇵🇱' },
  croacia: { code: 'hr', name: 'Croacia', emoji: '🇭🇷' },
  croatia: { code: 'hr', name: 'Croacia', emoji: '🇭🇷' },
  hr: { code: 'hr', name: 'Croacia', emoji: '🇭🇷' },
  montenegro: { code: 'me', name: 'Montenegro', emoji: '🇲🇪' },
  me: { code: 'me', name: 'Montenegro', emoji: '🇲🇪' },
  turquia: { code: 'tr', name: 'Turquía', emoji: '🇹🇷' },
  turkey: { code: 'tr', name: 'Turquía', emoji: '🇹🇷' },
  tr: { code: 'tr', name: 'Turquía', emoji: '🇹🇷' },
  vaticano: { code: 'va', name: 'Ciudad del Vaticano', emoji: '🇻🇦' },
  vatican: { code: 'va', name: 'Ciudad del Vaticano', emoji: '🇻🇦' },
  va: { code: 'va', name: 'Ciudad del Vaticano', emoji: '🇻🇦' },

  // América
  argentina: { code: 'ar', name: 'Argentina', emoji: '🇦🇷' },
  ar: { code: 'ar', name: 'Argentina', emoji: '🇦🇷' },
  brasil: { code: 'br', name: 'Brasil', emoji: '🇧🇷' },
  brazil: { code: 'br', name: 'Brasil', emoji: '🇧🇷' },
  br: { code: 'br', name: 'Brasil', emoji: '🇧🇷' },
  estadosunidos: { code: 'us', name: 'Estados Unidos', emoji: '🇺🇸' },
  usa: { code: 'us', name: 'Estados Unidos', emoji: '🇺🇸' },
  eeuu: { code: 'us', name: 'Estados Unidos', emoji: '🇺🇸' },
  unitedstates: { code: 'us', name: 'Estados Unidos', emoji: '🇺🇸' },
  us: { code: 'us', name: 'Estados Unidos', emoji: '🇺🇸' },
  mexico: { code: 'mx', name: 'México', emoji: '🇲🇽' },
  mx: { code: 'mx', name: 'México', emoji: '🇲🇽' },
  chile: { code: 'cl', name: 'Chile', emoji: '🇨🇱' },
  cl: { code: 'cl', name: 'Chile', emoji: '🇨🇱' },
  uruguay: { code: 'uy', name: 'Uruguay', emoji: '🇺🇾' },
  uy: { code: 'uy', name: 'Uruguay', emoji: '🇺🇾' },
  colombia: { code: 'co', name: 'Colombia', emoji: '🇨🇴' },
  co: { code: 'co', name: 'Colombia', emoji: '🇨🇴' },
  peru: { code: 'pe', name: 'Perú', emoji: '🇵🇪' },
  pe: { code: 'pe', name: 'Perú', emoji: '🇵🇪' },
  paraguay: { code: 'py', name: 'Paraguay', emoji: '🇵🇾' },
  py: { code: 'py', name: 'Paraguay', emoji: '🇵🇾' },
  canada: { code: 'ca', name: 'Canadá', emoji: '🇨🇦' },
  ca: { code: 'ca', name: 'Canadá', emoji: '🇨🇦' },
  panama: { code: 'pa', name: 'Panamá', emoji: '🇵🇦' },
  pa: { code: 'pa', name: 'Panamá', emoji: '🇵🇦' },
  costarica: { code: 'cr', name: 'Costa Rica', emoji: '🇨🇷' },
  cr: { code: 'cr', name: 'Costa Rica', emoji: '🇨🇷' },

  // Asia y Oceanía
  japon: { code: 'jp', name: 'Japón', emoji: '🇯🇵' },
  japan: { code: 'jp', name: 'Japón', emoji: '🇯🇵' },
  jp: { code: 'jp', name: 'Japón', emoji: '🇯🇵' },
  australia: { code: 'au', name: 'Australia', emoji: '🇦🇺' },
  au: { code: 'au', name: 'Australia', emoji: '🇦🇺' },
  nuevazelanda: { code: 'nz', name: 'Nueva Zelanda', emoji: '🇳🇿' },
  newzealand: { code: 'nz', name: 'Nueva Zelanda', emoji: '🇳🇿' },
  nz: { code: 'nz', name: 'Nueva Zelanda', emoji: '🇳🇿' },
  china: { code: 'cn', name: 'China', emoji: '🇨🇳' },
  cn: { code: 'cn', name: 'China', emoji: '🇨🇳' },
  coreadelsur: { code: 'kr', name: 'Corea del Sur', emoji: '🇰🇷' },
  southkorea: { code: 'kr', name: 'Corea del Sur', emoji: '🇰🇷' },
  kr: { code: 'kr', name: 'Corea del Sur', emoji: '🇰🇷' },
  tailandia: { code: 'th', name: 'Tailandia', emoji: '🇹🇭' },
  thailand: { code: 'th', name: 'Tailandia', emoji: '🇹🇭' },
  th: { code: 'th', name: 'Tailandia', emoji: '🇹🇭' },
  emiratosarabes: { code: 'ae', name: 'Emiratos Árabes', emoji: '🇦🇪' },
  emirates: { code: 'ae', name: 'Emiratos Árabes', emoji: '🇦🇪' },
  uae: { code: 'ae', name: 'Emiratos Árabes', emoji: '🇦🇪' },
  ae: { code: 'ae', name: 'Emiratos Árabes', emoji: '🇦🇪' },
};

function normalizeString(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-z0-9]/g, ''); // remove spaces and punctuation
}

/**
 * Resolves country input string into standard ISO 3166-1 alpha-2 code
 */
export function resolveCountryCode(countryInput: string): string {
  if (!countryInput) return 'it'; // Default fallback
  const cleaned = normalizeString(countryInput);
  
  if (COUNTRY_MAP[cleaned]) {
    return COUNTRY_MAP[cleaned].code;
  }

  // Check if string contains key
  for (const [key, val] of Object.entries(COUNTRY_MAP)) {
    if (cleaned.includes(key) || key.includes(cleaned)) {
      return val.code;
    }
  }

  // If 2 characters, assume ISO code
  if (countryInput.trim().length === 2) {
    return countryInput.trim().toLowerCase();
  }

  return 'it';
}

/**
 * Returns flag emoji for country
 */
export function resolveCountryEmoji(countryInput: string): string {
  if (!countryInput) return '🇮🇹';
  const cleaned = normalizeString(countryInput);
  if (COUNTRY_MAP[cleaned]) {
    return COUNTRY_MAP[cleaned].emoji;
  }
  const code = resolveCountryCode(countryInput);
  // Convert 2-letter ISO code to regional indicator emoji
  if (code.length === 2) {
    const codePoints = code
      .toUpperCase()
      .split('')
      .map((char) => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  }
  return '🇮🇹';
}

/**
 * Returns High Quality Flag Image URL (FlagCDN / SVG)
 */
export function resolveCountryFlagUrl(countryInput: string, width: number = 80): string {
  const code = resolveCountryCode(countryInput);
  return `https://flagcdn.com/w${width}/${code}.png`;
}

/**
 * Returns SVG Flag Image URL for crisp ultra-sharp rendering
 */
export function resolveCountryFlagSvgUrl(countryInput: string): string {
  const code = resolveCountryCode(countryInput);
  return `https://flagcdn.com/${code}.svg`;
}

export interface CountryFlagInfo {
  code: string;
  name: string;
  emoji: string;
  flagUrl: string;
}

/**
 * Resolves a single country or a multi-country string / emoji string / cruise into an array of flag items
 */
export function resolveCountryFlagList(input: string): CountryFlagInfo[] {
  if (!input) {
    return [{
      code: 'it',
      name: 'Italia',
      emoji: '🇮🇹',
      flagUrl: 'https://flagcdn.com/w80/it.png',
    }];
  }

  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  // If this represents the Cruise or explicitly mentions Croatia, Montenegro, Greece, Italy
  if (
    lower.includes('crucero') ||
    lower.includes('cruise') ||
    (lower.includes('croacia') && (lower.includes('montenegro') || lower.includes('grecia'))) ||
    lower.includes('hr,me,gr,it') ||
    lower.includes('hr, me, gr, it')
  ) {
    return [
      { code: 'hr', name: 'Croacia', emoji: '🇭🇷', flagUrl: 'https://flagcdn.com/w80/hr.png' },
      { code: 'me', name: 'Montenegro', emoji: '🇲🇪', flagUrl: 'https://flagcdn.com/w80/me.png' },
      { code: 'gr', name: 'Grecia', emoji: '🇬🇷', flagUrl: 'https://flagcdn.com/w80/gr.png' },
      { code: 'it', name: 'Italia', emoji: '🇮🇹', flagUrl: 'https://flagcdn.com/w80/it.png' },
    ];
  }

  // Check if string contains multiple regional indicator emojis (flag emojis)
  // Flag emojis are pairs of Unicode Regional Indicator Symbols (0x1F1E6 to 0x1F1FF)
  const flagEmojiRegex = /[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF]/g;
  const emojiMatches = trimmed.match(flagEmojiRegex);

  if (emojiMatches && emojiMatches.length > 1) {
    return emojiMatches.map((emoji) => {
      // Decode code from emoji
      const chars = [...emoji];
      let code = 'it';
      if (chars.length >= 2) {
        const cp1 = chars[0].codePointAt(0) || 0;
        const cp2 = chars[1].codePointAt(0) || 0;
        const c1 = String.fromCharCode(cp1 - 127397);
        const c2 = String.fromCharCode(cp2 - 127397);
        code = `${c1}${c2}`.toLowerCase();
      }
      return {
        code,
        name: emoji,
        emoji,
        flagUrl: `https://flagcdn.com/w80/${code}.png`,
      };
    });
  }

  // Check if multiple countries are separated by commas, slashes, " e ", " y ", " and ", " & ", etc.
  const separatorsRegex = /[,/&+]|\s+(?:e|y|and)\s+/gi;
  if (separatorsRegex.test(trimmed)) {
    const parts = trimmed
      .split(separatorsRegex)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    if (parts.length > 1) {
      const results: CountryFlagInfo[] = [];
      const seenCodes = new Set<string>();

      for (const part of parts) {
        const code = resolveCountryCode(part);
        if (!seenCodes.has(code)) {
          seenCodes.add(code);
          const emoji = resolveCountryEmoji(part);
          results.push({
            code,
            name: part,
            emoji,
            flagUrl: `https://flagcdn.com/w80/${code}.png`,
          });
        }
      }

      if (results.length > 0) {
        return results;
      }
    }
  }

  // Default single country
  const singleCode = resolveCountryCode(trimmed);
  const singleEmoji = resolveCountryEmoji(trimmed);
  return [{
    code: singleCode,
    name: trimmed,
    emoji: singleEmoji,
    flagUrl: `https://flagcdn.com/w80/${singleCode}.png`,
  }];
}
