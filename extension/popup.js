import {
  APP_STORE_URL,
  DEFAULT_LANGUAGE_CODE,
  GOOGLE_PLAY_URL,
  LANGUAGES,
  READER_HUB_URL,
  buildLanguageHubUrl,
  filterLanguages,
  getLanguageByCode,
  getPopularLanguages,
  getStoriesForLanguage,
} from './lib/catalog.js';

const STORAGE_KEY = 'contextcat.selectedLang';

const filterInput = document.getElementById('lang-filter');
const clearBtn = document.getElementById('clear-filter');
const matchBadge = document.getElementById('match-badge');
const langChipsEl = document.getElementById('lang-chips');
const selectedHeadingEl = document.getElementById('selected-heading');
const selectedNativeEl = document.getElementById('selected-native');
const langHubLinkEl = document.getElementById('lang-hub-link');
const storyListEl = document.getElementById('story-list');
const serialStripEl = document.getElementById('serial-strip');
const allLanguagesLinkEl = document.getElementById('all-languages-link');
const iosLinkEl = document.getElementById('ios-link');
const androidLinkEl = document.getElementById('android-link');

function readSavedLanguage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? getLanguageByCode(saved).code : DEFAULT_LANGUAGE_CODE;
  } catch {
    return DEFAULT_LANGUAGE_CODE;
  }
}

function saveLanguage(code) {
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

let selectedLangCode = readSavedLanguage();
let currentQuery = '';

function getInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const langParam = params.get('lang');
  const queryParam = params.get('q');
  if (langParam) {
    selectedLangCode = getLanguageByCode(langParam).code;
  }
  if (queryParam) {
    currentQuery = queryParam;
    filterInput.value = queryParam;
    if (!langParam) {
      const matches = filterLanguages(queryParam);
      if (matches.length > 0) {
        selectedLangCode = matches[0].code;
      }
    }
  }
}

function createChipElement(lang, isActive, isFiltered) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = isActive ? 'lang-chip is-active' : 'lang-chip';
  btn.setAttribute('role', 'option');
  btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  btn.dataset.code = lang.code;
  btn.title = `${lang.name} (${lang.nativeName})`;

  const codeSpan = document.createElement('span');
  codeSpan.className = 'chip-code';
  codeSpan.textContent = lang.code.toUpperCase();

  const nameSpan = document.createElement('span');
  nameSpan.className = 'chip-name';
  nameSpan.textContent = isFiltered ? lang.name : lang.name.split(' ')[0];

  btn.appendChild(codeSpan);
  btn.appendChild(nameSpan);

  if (isFiltered && lang.nativeName !== lang.name) {
    const nativeSpan = document.createElement('span');
    nativeSpan.className = 'chip-native';
    nativeSpan.textContent = lang.nativeName;
    btn.appendChild(nativeSpan);
  }

  btn.addEventListener('click', () => {
    selectLanguage(lang.code, true);
  });

  return btn;
}

function renderLanguageChips() {
  const trimmed = currentQuery.trim();
  const isFiltered = trimmed.length > 0;
  clearBtn.hidden = !isFiltered;
  langChipsEl.classList.toggle('is-filtered', isFiltered);

  const fragment = document.createDocumentFragment();

  if (!isFiltered) {
    langChipsEl.classList.remove('is-single');
    matchBadge.textContent = `${LANGUAGES.length}`;
    const popular = getPopularLanguages();
    const visible = [...popular];
    if (!visible.some((item) => item.code === selectedLangCode)) {
      visible[visible.length - 1] = getLanguageByCode(selectedLangCode);
    }
    for (const lang of visible) {
      fragment.appendChild(createChipElement(lang, lang.code === selectedLangCode, false));
    }
    langChipsEl.replaceChildren(fragment);
    return;
  }

  const matches = filterLanguages(trimmed);
  matchBadge.textContent = matches.length === 1 ? '1 match' : `${matches.length} / ${LANGUAGES.length}`;

  if (matches.length === 0) {
    langChipsEl.classList.remove('is-single');
    const empty = document.createElement('div');
    empty.className = 'lang-empty';
    empty.textContent = 'No match in 39 languages — try "danish", "ja", "sk", or "es".';
    fragment.appendChild(empty);
    langChipsEl.replaceChildren(fragment);
    return;
  }

  const visibleMatches = matches.slice(0, 6);
  langChipsEl.classList.toggle('is-single', visibleMatches.length === 1);
  for (const lang of visibleMatches) {
    fragment.appendChild(createChipElement(lang, lang.code === selectedLangCode, true));
  }
  langChipsEl.replaceChildren(fragment);
}

function createStoryCard(story) {
  const link = document.createElement('a');
  link.className = 'story-card';
  link.href = story.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const body = document.createElement('div');
  body.className = 'story-body';

  const meta = document.createElement('div');
  meta.className = 'story-meta';

  const pill = document.createElement('span');
  pill.className = `level-pill tone-${story.tone}`;
  pill.textContent = `${story.level} · ${story.tier}`;

  const ep = document.createElement('span');
  ep.className = 'ep-label';
  ep.textContent = 'Episode 1 · Free';

  meta.appendChild(pill);
  meta.appendChild(ep);

  const title = document.createElement('h3');
  title.className = 'story-title';
  title.textContent = story.title;

  const hook = document.createElement('p');
  hook.className = 'story-hook';
  hook.textContent = story.hook;

  body.appendChild(meta);
  body.appendChild(title);
  body.appendChild(hook);

  const cta = document.createElement('span');
  cta.className = 'card-cta';
  cta.setAttribute('aria-hidden', 'true');
  cta.textContent = 'Read \u2197';

  link.appendChild(body);
  link.appendChild(cta);
  return link;
}

function renderStories() {
  const lang = getLanguageByCode(selectedLangCode);
  selectedHeadingEl.textContent = `Episode 1 in ${lang.name}`;
  selectedNativeEl.textContent = lang.nativeName !== lang.name ? lang.nativeName : '4 free stories';
  langHubLinkEl.href = buildLanguageHubUrl(lang.code);

  const stories = getStoriesForLanguage(lang.code);
  const coreStories = stories.filter((item) => item.slug !== 'yuki-in-london');
  const yukiSerial = stories.find((item) => item.slug === 'yuki-in-london');

  const fragment = document.createDocumentFragment();
  for (const story of coreStories) {
    fragment.appendChild(createStoryCard(story));
  }
  storyListEl.replaceChildren(fragment);

  if (yukiSerial) {
    serialStripEl.href = yukiSerial.url;
    serialStripEl.hidden = false;
  } else {
    serialStripEl.hidden = true;
  }
}

function selectLanguage(code, persist) {
  selectedLangCode = getLanguageByCode(code).code;
  if (persist) {
    saveLanguage(selectedLangCode);
  }
  renderLanguageChips();
  renderStories();
}

function handleFilterInput() {
  currentQuery = filterInput.value;
  const trimmed = currentQuery.trim();
  if (trimmed.length > 0) {
    const matches = filterLanguages(trimmed);
    if (matches.length > 0) {
      selectedLangCode = matches[0].code;
    }
  }
  renderLanguageChips();
  renderStories();
}

allLanguagesLinkEl.href = READER_HUB_URL;
iosLinkEl.href = APP_STORE_URL;
androidLinkEl.href = GOOGLE_PLAY_URL;

filterInput.addEventListener('input', handleFilterInput);
filterInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (filterInput.value) {
      filterInput.value = '';
      currentQuery = '';
      renderLanguageChips();
      renderStories();
      event.preventDefault();
    }
  } else if (event.key === 'Enter') {
    const matches = filterLanguages(filterInput.value);
    if (matches.length > 0) {
      selectLanguage(matches[0].code, true);
      const firstCard = storyListEl.querySelector('.story-card');
      if (firstCard) firstCard.focus();
    }
  }
});

clearBtn.addEventListener('click', () => {
  filterInput.value = '';
  currentQuery = '';
  renderLanguageChips();
  renderStories();
  filterInput.focus();
});

getInitialParams();
renderLanguageChips();
renderStories();
