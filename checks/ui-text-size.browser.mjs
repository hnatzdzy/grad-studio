// Run in Chrome on the loaded home page at 360, 768 and 1280 CSS pixels.
// For the second case open an A5 receipt and emulate print media first.
// Repeat both cases with 16px and 32px root text. No requests or data writes.
/* global document, window */
const receipt = document.querySelector('.gs-receipt[open]');
if (receipt) {
  if (!window.matchMedia('print').matches) throw new Error('Emulate print media first');
  const oldWidth = receipt.style.width;
  try {
    receipt.style.width = '148mm';
    const sheet = receipt.getBoundingClientRect();
    if (sheet.height > Math.ceil((sheet.width * 210) / 148)) {
      throw new Error('The receipt exceeds one A5 page');
    }
    if (!receipt.querySelector('.receipt-words').textContent.startsWith('Bằng chữ:')) {
      throw new Error('Missing receipt label punctuation');
    }
  } finally {
    receipt.style.width = oldWidth;
  }
} else {
  const root = document.documentElement;
  const grid = document.querySelector('.f1-chat-grid');
  if (!grid) throw new Error('Load the home chat card first');
  if (root.scrollWidth > root.clientWidth || grid.scrollWidth > grid.clientWidth) {
    throw new Error('The home page or chat card overflows horizontally');
  }
  const [intro, chat] = grid.children;
  const stacked = chat.getBoundingClientRect().top >= intro.getBoundingClientRect().bottom;
  // The window width counts a classic scrollbar; clientWidth would be about 1265 at 1280.
  const viewport = window.innerWidth;
  const wide = viewport >= 1280 && window.getComputedStyle(root).fontSize === '16px';
  if (wide && stacked) throw new Error('The desktop chat card lost its two columns');
  if (viewport === 1280 && window.getComputedStyle(root).fontSize === '32px' && !stacked) {
    throw new Error('The enlarged chat card needs a single column');
  }
}
