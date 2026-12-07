const assert = require('assert');
const vm = require('vm');
const fs = require('fs');

const handlers = {};
let scrolled = null, tick;
const video = (name, top) => ({
  getBoundingClientRect: () => ({ top, bottom: top + 800 }),
  scrollIntoView: () => { scrolled = name; },
});
const videos = [video('a', -800), video('b', 0), video('c', 800)];
const ctx = {
  setTimeout: (f) => f(),
  innerHeight: 800,
  location: { hostname: 'www.instagram.com', pathname: '/reels/x/' },
  navigator: { mediaSession: { setActionHandler: (a, h) => { handlers[a] = h; } } },
  document: { querySelector: () => null, querySelectorAll: () => videos },
  setInterval: (f) => { tick = f; },
  MediaMetadata: function (o) { Object.assign(this, o); },
};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname, 'reels.js'), 'utf8'), ctx);

const box = { innerText: `autor
Seguir
autor · Audio original
Mi reel... Ver más`, getBoundingClientRect: () => ({ height: 800 }) };
videos[1].parentElement = box;
tick();
assert.strictEqual(ctx.navigator.mediaSession.metadata.title, 'Mi reel');
assert.strictEqual(ctx.navigator.mediaSession.metadata.artist, 'autor');

handlers.nexttrack(); assert.strictEqual(scrolled, 'c');
handlers.previoustrack(); assert.strictEqual(scrolled, 'a');

const siteNext = () => {};
ctx.navigator.mediaSession.setActionHandler('nexttrack', siteNext);
assert.notStrictEqual(handlers.nexttrack, siteNext, 'the extension wins on reels');
ctx.location.pathname = '/direct/'; tick();
assert.strictEqual(handlers.nexttrack, siteNext, 'the site wins elsewhere');
assert.strictEqual(ctx.navigator.mediaSession.metadata, null);
console.log('OK');

// sound: not before the first click, only once after it
let clicks = 0;
const btn = { closest: () => ({ click: () => { clicks++; } }) };
ctx.location.pathname = '/reels/y/';
ctx.navigator.userActivation = { hasBeenActive: false };
ctx.document.querySelector = (q) => (q.includes('Reactivar') ? btn : null);
videos[1].muted = true;
tick(); assert.strictEqual(clicks, 0);
ctx.navigator.userActivation.hasBeenActive = true;
tick(); tick(); assert.strictEqual(clicks, 1);
console.log('OK sound');
