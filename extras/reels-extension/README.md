# Reels: next and previous from PhoneBox

Chrome extension for the computer running the PhoneBox agent. It is not part of the agent or the phone app.

Short-video pages do not tell the operating system what "next" means, so the Now playing buttons do nothing there. On
YouTube Shorts, Instagram and Facebook reels (and TikTok) this extension:

- maps next and previous to the following and previous video;
- sets title, author and thumbnail on Instagram and Facebook, which publish none;
- turns the sound on once per page on Instagram and Facebook, which open reels muted.

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. **Load unpacked** and choose this folder.
3. Reload the tabs that were already open.

After changing a file, press the reload arrow on the extension's card and reload the tab.

## Limits

- Sound turns on only after a click or key press on the page: Chrome's autoplay policy.
- It acts only where the address has `/shorts/`, `/reel/` or `/reels/` (all of TikTok), not on videos in a feed.
- It relies on the sites' page structure and button labels (Spanish and English), so a redesign can break it.
- TikTok is untested.

## Test

```
node test.js
```
