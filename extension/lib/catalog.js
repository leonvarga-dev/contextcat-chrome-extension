// ContextCat 39-Language Graded Short Story Catalog & Pure URL/Filter Helpers.
// Zero third-party dependencies. Strictly local data, zero network requests.

export const BASE_URL = 'https://contextcat.app';
export const UTM_QUERY = 'utm_source=chrome_ext&utm_medium=cws';
export const READER_HUB_URL = `${BASE_URL}/read?${UTM_QUERY}`;
export const APP_STORE_URL = 'https://apps.apple.com/app/id6737737343';
export const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.canerg.contextcat';

export const DEFAULT_LANGUAGE_CODE = 'es';

export const POPULAR_LANGUAGE_CODES = [
  'es',
  'ja',
  'da',
  'nl',
  'de',
  'fr',
  'ko',
  'sk',
  'it',
  'en',
];

export const STORIES = [
  {
    slug: 'lost-things-office',
    title: 'Lost Things Office',
    level: 'A1–A2',
    tier: 'Beginner',
    tone: 'beginner',
    languages: 'all-39',
    hook: 'A clerk finds an old key tagged with her name.',
  },
  {
    slug: 'the-swap',
    title: 'The Swap',
    level: 'B1–B2',
    tier: 'Intermediate',
    tone: 'intermediate',
    languages: 'all-39',
    hook: 'A house-swap flat hints someone is watching.',
  },
  {
    slug: 'margin-notes',
    title: 'Margin Notes',
    level: 'C1',
    tier: 'Advanced',
    tone: 'advanced',
    languages: 'all-39',
    hook: 'Notes in a borrowed book uncover an old mystery.',
  },
  {
    slug: 'yuki-in-london',
    title: 'Yuki in London',
    level: 'A2–B1',
    tier: 'Daily Serial',
    tone: 'serial',
    languages: ['en'],
    hook: 'Daily English serial following Yuki in London.',
  },
];

export const LANGUAGES = [
  { code: 'sq', name: 'Albanian', nativeName: 'Shqip', aliases: ['albanian', 'shqip'] },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', aliases: ['arabic', 'arabi'] },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', aliases: ['bulgarian'] },
  { code: 'ca', name: 'Catalan', nativeName: 'Català', aliases: ['catalan', 'catala'] },
  { code: 'zh', name: 'Chinese (Simplified)', nativeName: '简体中文', aliases: ['chinese', 'mandarin', 'simplified', 'zhongwen', 'zh-cn'] },
  { code: 'zh-tw', name: 'Chinese (Traditional)', nativeName: '繁體中文', aliases: ['traditional', 'taiwan', 'cantonese', 'zh-hant'] },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', aliases: ['croatian', 'hrvatski'] },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', aliases: ['czech', 'cestina'] },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', aliases: ['danish', 'dansk', 'denmark'] },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', aliases: ['dutch', 'nederlands', 'netherlands'] },
  { code: 'en', name: 'English', nativeName: 'English', aliases: ['english', 'uk', 'us'] },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti', aliases: ['estonian', 'eesti'] },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', aliases: ['finnish', 'suomi'] },
  { code: 'fr', name: 'French', nativeName: 'Français', aliases: ['french', 'francais'] },
  { code: 'de', name: 'German', nativeName: 'Deutsch', aliases: ['german', 'deutsch'] },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', aliases: ['greek', 'ellinika'] },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', aliases: ['hebrew', 'ivrit'] },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', aliases: ['hungarian', 'magyar'] },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska', aliases: ['icelandic', 'islenska'] },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', aliases: ['italian', 'italiano'] },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', aliases: ['japanese', 'nihongo', 'jp'] },
  { code: 'ko', name: 'Korean', nativeName: '한국어', aliases: ['korean', 'hangul', 'kr'] },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', aliases: ['latvian', 'latviesu'] },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', aliases: ['lithuanian', 'lietuviu'] },
  { code: 'mt', name: 'Maltese', nativeName: 'Malti', aliases: ['maltese', 'malti'] },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', aliases: ['norwegian', 'norsk', 'bokmal'] },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', aliases: ['polish', 'polski'] },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', aliases: ['portuguese', 'portugues'] },
  { code: 'pt-br', name: 'Portuguese (Brazil)', nativeName: 'Português (Brasil)', aliases: ['brazilian', 'brasil', 'brazil'] },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', aliases: ['romanian', 'romana'] },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', aliases: ['russian', 'russkiy'] },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски', aliases: ['serbian', 'srpski'] },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', aliases: ['slovak', 'slovencina'] },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', aliases: ['slovenian', 'slovene', 'slovenscina'] },
  { code: 'es', name: 'Spanish', nativeName: 'Español', aliases: ['spanish', 'espanol', 'castellano'] },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', aliases: ['swedish', 'svenska'] },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', aliases: ['thai'] },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', aliases: ['turkish', 'turkce'] },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', aliases: ['ukrainian'] },
];

const LANGUAGE_MAP = new Map(LANGUAGES.map((lang) => [lang.code, lang]));

function foldText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getLanguageByCode(code) {
  if (!code || typeof code !== 'string') {
    return LANGUAGE_MAP.get(DEFAULT_LANGUAGE_CODE);
  }
  const normalized = code.trim().toLowerCase().replace(/_/g, '-');
  return LANGUAGE_MAP.get(normalized) ?? LANGUAGE_MAP.get(DEFAULT_LANGUAGE_CODE);
}

export function getPopularLanguages() {
  return POPULAR_LANGUAGE_CODES.map((code) => LANGUAGE_MAP.get(code)).filter(Boolean);
}

export function filterLanguages(query) {
  const q = foldText(query);
  if (!q) {
    return getPopularLanguages();
  }

  const scored = [];
  for (const lang of LANGUAGES) {
    const code = foldText(lang.code);
    const name = foldText(lang.name);
    const nativeName = foldText(lang.nativeName);
    const aliases = (lang.aliases || []).map(foldText);

    let score = 0;
    if (code === q) {
      score = 100;
    } else if (name === q || nativeName === q || aliases.includes(q)) {
      score = 95;
    } else if (code.startsWith(q)) {
      score = 85;
    } else if (name.startsWith(q) || nativeName.startsWith(q)) {
      score = 80;
    } else if (aliases.some((a) => a.startsWith(q))) {
      score = 70;
    } else if (name.includes(q) || nativeName.includes(q) || aliases.some((a) => a.includes(q))) {
      score = 50;
    }

    if (score > 0) {
      const popularBonus = POPULAR_LANGUAGE_CODES.includes(lang.code) ? 2 : 0;
      scored.push({ lang, score: score + popularBonus });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.lang.name.localeCompare(b.lang.name));
  return scored.map((entry) => entry.lang);
}

export function buildLanguageHubUrl(langCode) {
  const lang = getLanguageByCode(langCode);
  return `${BASE_URL}/read/${lang.code}?${UTM_QUERY}`;
}

export function buildStoryEpisodeUrl(langCode, storySlug) {
  const lang = getLanguageByCode(langCode);
  const story = STORIES.find((item) => item.slug === storySlug);
  if (!story) {
    throw new Error(`Unknown story slug: ${storySlug}`);
  }
  if (Array.isArray(story.languages) && !story.languages.includes(lang.code)) {
    throw new Error(`Story ${story.slug} is not available in ${lang.code}`);
  }
  return `${BASE_URL}/read/${lang.code}/${story.slug}/ep-1?${UTM_QUERY}`;
}

export function getStoriesForLanguage(langCode) {
  const lang = getLanguageByCode(langCode);
  return STORIES.filter(
    (story) => story.languages === 'all-39' || story.languages.includes(lang.code),
  ).map((story) => ({
    ...story,
    url: buildStoryEpisodeUrl(lang.code, story.slug),
  }));
}
