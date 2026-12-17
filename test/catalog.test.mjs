import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_STORE_URL,
  BASE_URL,
  GOOGLE_PLAY_URL,
  LANGUAGES,
  POPULAR_LANGUAGE_CODES,
  READER_HUB_URL,
  STORIES,
  UTM_QUERY,
  buildLanguageHubUrl,
  buildStoryEpisodeUrl,
  filterLanguages,
  getLanguageByCode,
  getPopularLanguages,
  getStoriesForLanguage,
} from '../extension/lib/catalog.js';

test('catalog contains all 39 unique supported languages', () => {
  assert.equal(LANGUAGES.length, 39);
  const codes = new Set(LANGUAGES.map((l) => l.code));
  assert.equal(codes.size, 39);
  for (const lang of LANGUAGES) {
    assert.match(lang.code, /^[a-z]{2}(-[a-z]{2})?$/);
    assert.ok(lang.name.length > 0);
    assert.ok(lang.nativeName.length > 0);
  }
});

test('popular language defaults include all 10 quick picks', () => {
  const popular = getPopularLanguages();
  assert.equal(popular.length, 10);
  assert.deepEqual(
    popular.map((l) => l.code),
    POPULAR_LANGUAGE_CODES,
  );
  for (const code of ['es', 'ja', 'da', 'nl', 'de', 'fr', 'ko', 'sk', 'it', 'en']) {
    assert.ok(POPULAR_LANGUAGE_CODES.includes(code));
  }
});

test('zero-latency local filter matches English names, native scripts, ISO codes, and aliases', () => {
  assert.equal(filterLanguages('danish')[0].code, 'da');
  assert.equal(filterLanguages('dansk')[0].code, 'da');
  assert.equal(filterLanguages('ja')[0].code, 'ja');
  assert.equal(filterLanguages('日本語')[0].code, 'ja');
  assert.equal(filterLanguages('sk')[0].code, 'sk');
  assert.equal(filterLanguages('slovencina')[0].code, 'sk');
  assert.equal(filterLanguages('pt-br')[0].code, 'pt-br');
  assert.equal(filterLanguages('francais')[0].code, 'fr');
  assert.deepEqual(filterLanguages('klingon-xyz'), []);
  assert.equal(filterLanguages('').length, 10);
});

test('every language generates valid graded Episode 1 URLs and English includes Yuki in London', () => {
  assert.equal(STORIES.length, 4);

  for (const lang of LANGUAGES) {
    const hub = new URL(buildLanguageHubUrl(lang.code));
    assert.equal(hub.origin, BASE_URL);
    assert.equal(hub.pathname, `/read/${lang.code}`);
    assert.equal(hub.search, `?${UTM_QUERY}`);

    const stories = getStoriesForLanguage(lang.code);
    const expectedCount = lang.code === 'en' ? 4 : 3;
    assert.equal(stories.length, expectedCount, `Unexpected story count for ${lang.code}`);

    for (const story of stories) {
      const parsed = new URL(story.url);
      assert.equal(parsed.origin, BASE_URL);
      assert.equal(parsed.pathname, `/read/${lang.code}/${story.slug}/ep-1`);
      assert.equal(parsed.search, `?${UTM_QUERY}`);
    }
  }

  assert.throws(() => buildStoryEpisodeUrl('da', 'yuki-in-london'));
  assert.throws(() => buildStoryEpisodeUrl('es', 'unknown-story'));
  assert.equal(getLanguageByCode('unknown').code, 'es');
});

test('hub and mobile store URLs match live ContextCat destinations', () => {
  assert.equal(READER_HUB_URL, 'https://contextcat.app/read?utm_source=chrome_ext&utm_medium=cws');
  assert.equal(APP_STORE_URL, 'https://apps.apple.com/app/id6737737343');
  assert.equal(GOOGLE_PLAY_URL, 'https://play.google.com/store/apps/details?id=com.canerg.contextcat');
});
