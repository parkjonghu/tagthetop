# TagTheTop game SDK

The SDK is one file, served at `https://tagthetop.com/sdk/v1/tagthetop.js` (source: `web/sdk/v1/tagthetop.js`).
A game adds that file and calls `ready()`, `start()` and `gameOver(score)`. Everything else (record popup,
sign-up, ranking, play time, ads) belongs to the page around the game.

`web/games/2048/` is the worked example: the original game files are untouched, and the link to
TagTheTop is `tagthetop-link.js` plus two tags in `index.html`.

Rules for this file:
- Calls are added, never changed or removed. A change that breaks games goes to `/sdk/v2/`.
- It draws nothing and never calls the server.
