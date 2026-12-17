import { READER_HUB_URL } from './lib/catalog.js';

const CONTEXT_MENU_ID = 'contextcat-open-reader';

function registerContextMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: 'ContextCat: Open Free 39-Language Story Reader',
      contexts: ['page', 'selection'],
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  registerContextMenu();
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === CONTEXT_MENU_ID) {
    chrome.tabs.create({ url: READER_HUB_URL });
  }
});
