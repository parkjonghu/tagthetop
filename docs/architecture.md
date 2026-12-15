# 구조와 규칙

## 한눈에
- 화면은 `web/`의 정적 파일, 데이터는 전부 `/api/` 를 거칩니다. 브라우저는 DB에 직접 닿지 않습니다.
- 서버는 Cloudflare Workers 하나, DB는 Cloudflare D1(SQLite) 하나입니다.
- 글꼴(Pretendard, Bagel Fat One)은 `web/fonts/`에서 직접 내보냅니다. 방문자 IP가 Google Fonts나 jsDelivr로 가지 않게 하려는 것입니다. 다시 만들 때는 `design/tools/self_host_fonts.py`, 라이선스는 각 폴더의 `OFL.txt`, 2048의 Clear Sans는 `web/games/2048/style/fonts/LICENSE-ClearSans.txt`.
- 서버 코드는 `server/src/routes/`(주소별 처리)와 `server/src/lib/`(공용)로 나뉩니다.

## 나중에 바꾸기 어려워서 미리 정한 것
1. **표의 id는 무작위 문자(UUID)**, 시간은 1970년 기준 초(UTC). 다른 DB로 옮겨도 그대로 쓸 수 있습니다.
2. **지우지 않고 상태를 바꿉니다.** 기록은 `public / review / removed`, 회원은 `active / muted / suspended / deleted`. 탈퇴 시에만 개인 정보를 비웁니다.
3. **로그인 수단은 회원과 분리**(`member_identities`). 구글, 애플, 이메일 외에 수단을 추가해도 표를 바꾸지 않습니다. 같은 인증된 이메일이면 같은 계정으로 묶입니다.
4. **비밀번호를 저장하지 않습니다.** 이메일 코드와 로그인 토큰은 해시만 저장합니다.
5. **점수는 서버만 기록합니다.** 게임을 열 때 서버가 `plays` 한 줄을 만들고, 점수는 그 play 하나에 한 번만 등록됩니다. 최소 플레이 시간, 시간당 등록 수, 검토 한도(`review_above`)를 서버가 확인합니다.
6. **기록에는 등록 당시 이니셜을 함께 저장**합니다. 이니셜을 바꿀 때 이전 기록에도 반영할지 회원이 고릅니다(기본: 반영).
7. **DB 읽기를 전 세계로 넓힐 수 있게** 쓰기는 한 곳(Asia Pacific), 읽기는 복제본에서 하도록 켤 수 있습니다(D1 read replication, 베타). 켜려면 서버의 조회 코드를 Sessions API로 바꿔야 합니다.
8. **랭킹은 회원별 최고 기록 하나**(`records.is_best = 1`)만 보여 줍니다. 모든 기록은 보관합니다.
9. **설정은 `settings` 표에 key별 JSON**으로 둡니다. 설정 항목이 늘어도 표를 바꾸지 않습니다.
10. **관리자의 모든 변경은 `admin_log`** 에 남습니다.
11. **DB 변경은 새 번호 파일로만** 합니다. 이미 적용된 `database/migrations/` 파일은 고치지 않습니다.
12. **게임 주소는 `slug`** (`block-stack`)로 고정합니다. 제목을 바꿔도 주소는 유지됩니다.

## 표
| 표 | 내용 |
|---|---|
| `members` | 회원 (이니셜, 아바타, 연락 이메일, 알림 설정, 역할, 상태) |
| `member_identities` | 로그인 수단 (회원 1명에 여러 개) |
| `member_photos` | 예전 프로필 사진. 0018부터 올리지 않음, 남은 사진을 지우면 표도 없앰 |
| `sessions` | 로그인 유지 |
| `email_codes` | 이메일 6자리 코드 |
| `genres` | 장르 |
| `developers` | 개발사와 분배 비율 |
| `games` | 게임 (링크, 랭킹 방법, 검토 한도, 상태) |
| `plays` | 게임 실행 한 번 |
| `records` | 점수 기록 |
| `reports` | 신고 |
| `settings` | 홈 화면 설정 등 |
| `admin_log` | 관리자 변경 기록 |

## 비밀 값
코드나 저장소에 넣지 않고 Cloudflare 설정 화면에 넣습니다.
| 이름 | 용도 |
|---|---|
| `SESSION_SECRET` | 32자 이상 무작위 문자. 서명과 해시에 사용 |
| `ADMIN_EMAILS` | 관리자 이메일(쉼표 구분). 이 주소로 로그인하면 관리자가 됩니다 |
| `RESEND_API_KEY` | 메일 발송 서비스 키 (`EMAIL_MODE`가 `resend`일 때) |
| `CONTACT_TO` | (선택) 문의 메시지 사본을 받을 주소. 메일 발송이 켜져 있을 때만 보냄 |

공개해도 되는 값은 `wrangler.jsonc`의 `vars`: `EMAIL_MODE`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID`, `APPLE_CLIENT_ID`.

로컬용 `.dev.vars` 예:
```
SESSION_SECRET=아무-긴-문자열-32자-이상-로컬-전용-0123456789
ADMIN_EMAILS=me@example.com
DEV_SHOW_CODES=1
```
`DEV_SHOW_CODES`는 localhost에서만 동작합니다.

## 아직 연결하지 않은 것
- `web/`은 이제 직접 고치는 원본입니다(시안 생성 스크립트의 출력이 아님). 가입·로그인·계정은 `/api/`에 연결됐고, 점수 등록·랭킹·내 기록·관리자 화면은 아직 시안 데이터입니다.
- 구글·애플 로그인은 키를 넣어야 켜집니다. 메일은 `EMAIL_MODE=log`(발송 안 함) 상태입니다.
- 사진과 썸네일은 파일 저장소(R2) 연결 전입니다. 지금은 주소(URL)를 입력받습니다.
- 유료 템플릿 구매, 개발사 정산 표는 필요해질 때 새 번호 파일로 추가합니다.

## Gift Shop and Your items

- Tables (migration `0005_shop.sql`): `items` (kind `skin`, `pack`, or `avatar` from `0018_avatars.sql`; `slug` is the key the styles use), `orders` (one row per payment attempt, for when payments open), `member_items` (what a member owns; free items have no row), and `members.card_skin` (the template the rank card uses now). Message stamps were taken out in `0019_no_stamps.sql`: the three `stamp` items are switched off (kept, not deleted) and `members.card_stamp` is cleared and no longer read. The launch pack (`pack_launch`) is switched off in `0020_pack_off.sql` until packs are sold; the Gift Shop's top card shows the paid avatars instead. A Buy that cannot go through (not logged in, buying not open) answers in a bubble under the pressed button.
- API: `GET /api/shop`, `POST /api/shop/orders` (answers `shop_closed` until a payment provider is connected), `GET /api/me/items`, `PUT /api/me/items`.
- Pages: `gift-shop.html` and `my-items.html`. Both are drawn from the API, so a new item is a new row in `items` plus, for a skin, a `.g-card[data-skin=…]` style.
- To open payments: create the order as `pending`, send the member to the provider, and on the provider's confirmation mark it `paid` and insert the `member_items` rows (every item of a pack).

## Avatars

- A picture before the initials, in place of the old profile photo (no more uploads; `member_photos` and `members.photo_url` stay until the old photos are removed). Pictures: `web/avatars/<slug>.svg`, drawn for the site by `design/tools/avatars.py` (all original; transparent background, no tile, since 2026-12-14. The card picture key `lookKey` adds `.t` after the avatar so pictures drawn with the old tile are made again).
- 18 free avatars (Bravo and Brava first: drawn by hand, `web/avatars/bravo.svg` and `brava.svg` are cleaned with `design/tools/clean_avatar_svg.py`, not made by `design/tools/avatars.py`), listed in `server/src/lib/avatars.js` (`FREE_AVATARS`) and in `AVATARS` in `site.js`; keep the two lists the same. Paid ones are Gift Shop items of kind `avatar` (Champ, Astro, Ninja at $0.99, migration `0018_avatars.sql`), shown in the shop's Avatars section (`#avatars`). The Account picker shows each avatar's name under it, two rows at a time with arrows above and below; the chosen one has a check mark and a pink backdrop. In the menu button the avatar is 70px and covers the button's border (52px in the phone menu).
- `members.avatar` holds the slug; NULL is the initials tile. `PATCH /api/me { avatar }` takes a free slug, a paid one the member owns (else `not_owned`), or null. `GET /api/me` adds `avatarsOwned`.
- Account: the Avatar card shows the avatar (or the initials) and Change avatar. The picker is a dialog on a PC (7 tiles of 64px a row) and a bottom sheet on a phone (6 tiles of 52px); the first tile is the initials, then the free ones, then owned paid ones. Only a check marks the choice. Shop avatars goes to the Gift Shop; nothing changes until Save.
- Where it shows: every face tile (`[data-acct-photo]`: the header chip, the phone menu, Account, Your records, Your items), the record page heading (flag as a badge on its corner, `.t-avhead`), and the rank card (`drawCard`: avatar before the initials; the look key ends with the avatar). Boards and the Live list keep flag and initials only.

## Home page games and menu

- The top menu has Hall of Fame and Gift Shop; the logo leads back to the home page's games.
- Tabs above the games sort them: Popular (most plays, `sort=popular`), New (newest first, `sort=newest`) and A–Z (`sort=az`); Popular is picked first, and `index.html#new` opens on New. Every tab row on the site (these and the Hall of Fame views) looks the same: one ink colour, the picked tab bold with a thick underline.

## Home page slides

- 1 to 6 slides, set in the admin under Pages, Home. Every saved slide is shown; a slide is taken off by deleting it. The server keeps per slide `tag, head, text, btn, href, img` and, since 2026-12-15, `tagOn, headOn, textOn, btnOn` (each part can be switched off), `pc` (`top`, `middle`, `bottom`: where the words sit on the left on a PC), `phone` (`left` with the button beside the words, or `center` with the button below) and `ink` (`dark` or `light` text). The page puts these on the slide as `data-pc`, `data-phone`, `data-ink` (styles.css).
- In the admin each slide folds as a whole (only the first is open when the page opens; a folded slide shows one line with its heading and where the words go). Preview opens a popup with the slide on a PC and a phone before saving. Pictures are 1920×600.
- `index.html` ships with 3 slides. The script copies or removes slide elements to match the saved list and builds the arrows and dots (none when there is 1 slide).

## Pages and Ads (admin, 2026-12-15)

- The admin menu has **Pages** (`admin-home.html`, tabs Home, Game page, Hall of Fame, Gift Shop, Record page) and **Ads** (`admin-ads.html`). Both keep their options in the one `home` settings row that every page already reads from `GET /api/home` and keeps a copy of, so pages draw their options at once. Each admin page loads what is saved, changes only its own part and sends everything back. Back to the defaults resets that page's part only; when nothing else is set either, the row is removed.
- The options, their allowed values and defaults are in `server/src/lib/pages.js` (`PAGE_DEFAULTS`, checked by `cleanPages`); the same defaults are at the top of `site.js` (`pageOpts(part)`). Unknown keys are dropped and every value falls back to its default.
  - Home: Live records box on/off, rows (5, 8, 10), which records (`all`, `first` = only #1, `top10`; the server filters with `/api/records/recent?max=`), shown on a phone or not; the champion strip; the game list's first tab and whether open games with no game link show as Coming soon.
  - Game page: ranking rows (10, 20, 50), When column, flags; similar games by genre, plays or date, 3 or 6, optionally only games with a champion (real games now, not sample data); message length 10 to 40 (the server cuts messages to it); open the share window right after Register; About, Scoring and Controls on/off.
  - Hall of Fame: top area (newest #1, Live records or both), which tabs (at least one) and which opens first, games in the list (all or only with a champion), order (newest #1, longest reign, A–Z), countries listed (top 10, top 20, all).
  - Gift Shop: top card on/off, its items (up to 3 avatars or card templates) and title, the price is the lowest among them; order of the sections; first tab; Packs "Coming soon" on/off; a "New" tag on items added in the last N days.
  - Record page: the visitors' main button (Beat this or Play this game), See the ranking, the registered date and rank history, the owner's open count, picking owned templates in the share tools, and the link preview picture (rank card or `share-default.jpg`, set in the server's `/r/` page).
  - Ads: one ad network code for the whole site, shown in each place set to Ad network inside a sandboxed frame (`allow-scripts allow-popups allow-popups-to-escape-sandbox`, no same-origin), so it cannot reach the page, its cookies or the member. Places: Home, Game pages, Hall of Fame, Gift Shop, Member pages (Your records, Your items, Account, Contact); each shows the network, its own banner or nothing, and can be off on phones. With no code yet, the empty ad box stays. Video ad before Try again: on/off, length, the first Try again in a game free, at most one every N; the popup's Ad badge and line follow it, and `tagthetop:tryagain` carries `detail.ad`. No video plays until an ad network is connected. Admins and, optionally, members who bought something in the last 30 days (`boughtAt` in `GET /api/me`) see no ads.
- Not built from the mockup: a default World/Country rank on the card (the site has no country-rank choice in the register popup), asking guests to sign up for a top 10 score (guest records do not exist; still an open decision), a Buying-is-open switch (no payment service yet) and no ads on brand challenge pages (no such pages yet). A game's New tag keeps its per-game setting in Add a game.

## Games and the SDK

- A game is its own folder or its own site. It includes `/sdk/v1/tagthetop.js` and calls `ready()`, `start()`, `gameOver(score, extra)`. See `game-sdk/README.md`.
- The game page (`game.html`) puts the game's address (`games.build_url`) in a sandboxed frame (`allow-scripts allow-pointer-lock`, no same-origin), so a game cannot read the page, the cookie, or call the API as the member.
- Messages: game to page `ready`, `start {version, mode}`, `gameover {score, extra}`; page to game `tryagain`, `pause`, `resume`.
- On `start` the page asks the server for a play (the server measures the time). On `gameover` the page opens the record popup over the frame. Register sends the play id, the score and the extra facts.
- Stored with each play: `game_version`, `mode`. With each record: `game_version`, `mode`, `extra` (small flat JSON).
- `web/games/2048/` is the first game: Gabriele Cirulli's 2048 (MIT, `LICENSE.txt` kept). Its own files are unchanged; `tagthetop-link.js` wraps three functions, and `index.html` adds two script tags, a few style lines and a start screen in the site look (moves do nothing and no round starts until PLAY; Try again skips it).
- `web/games/tower-building/`: Tower Building by BMQB (github.com/iamkun/tower_game, MIT). `tagthetop-link.js` wraps the options passed to `TowerGame`; Try again reloads the page with `?play=1`, which starts the next round at once. Changed in `index.html`: Google Analytics removed, the Chinese title picture replaced by text, the bundled Chinese font (licence unknown) replaced by local Arial, the WeChat invite hidden, a credit line added. Company logo pictures removed.
- `web/games/radius-raid/`: Radius Raid by Jack Rugile (github.com/jackrugile/radius-raid-js13k, MIT). `tagthetop-link.js` wraps `$.setState`, keeps the game's saved stats in memory (the frame has no storage), scales the 820 x 620 game to the frame and maps the mouse back, and drops the credits link that would leave the frame. `index.html` adds two script tags, a credit line and a few style lines.
- Each game's about text, control rows and scoring rows come from the admin form (`details`) and are shown on the game page; parts with nothing in them are hidden.
- `web/_headers` lets files under `/games/` load inside the sandboxed frame (fonts need it).

## Record links and sharing

- Every record has a short code and its own page, `/r/<code>` (made by the worker from `web/record.html`, with the link-preview tags filled in). `/r/<code>/card.jpg` is the share picture.
- The rank card is drawn in the browser (`drawCard` in `site.js`, three sizes: link 1200×630, square 1080, story 1080×1920) from the record and the member's skin and avatar. The record's owner sends the link-sized JPG to the server (`PUT /api/records/:id/card`); it is redrawn when the skin, avatar, initials or rank change (`records.card_look`). The free plan's CPU limit rules out drawing it on the server; the picture's address stays the same if that changes later.
- Share controls (game popup after Register, and the record page): X and Facebook open their post window with the link; Instagram and TikTok save the picture and copy the text; Save image; Copy link (Copy text and link was dropped on 2026-12-15). Nothing is posted for the player.
- Card template in the share controls (2026-12-15): templates are bought only in the Gift Shop. The record's owner sees the templates they own (`GET /api/me/items`) in one row of three under the preview, with arrows that are always there and turn on only when there are more; a click saves it (`PUT /api/me/items`), fetches the record again for its new look and refreshes the link picture. Under the row, "Get more in the Gift Shop" opens `gift-shop.html?back=<code>`. There a "Back to sharing" band (only for the owner of that record) and any purchase lead to `/r/<code>#share`, which scrolls to the share tools. Visitors see neither the row nor the link. The preview has no label or border; empty space around the card is hatched like game thumbnails.
- Counted: `records.link_views` (people opening the page, link-preview robots left out) and `plays.ref_code` (plays started from a record page via `?from=<code>`).

## Fixing a message after Register

While the record popup is still open, the owner can fix a typo in the message: changing the text turns Register back on, and pressing it again calls `PUT /api/records/:id/message`, which changes only the message (same record, score and rank). The button keeps the name Register; the line under it says what happened. The page allows this until the popup closes; the server allows it for 30 minutes after the record was made, and only for the owner (muted members cannot). The share card's look key includes the message, so the card is drawn again with the new words.

## Visitor country, language, and share order

- `GET /api/visitor` gives the visitor's country (from Cloudflare) and the browser's languages. `site.js` keeps it in `tttLocale` (`country`, `lang`) and sets `<html lang>` and `data-country`.
- Only English exists. To add a language: add its code to `TTT_LANGS`, its strings to `TTT_TEXT`, and read strings through `tttText(key, fallback)`. A saved choice (`tttLocale.setLang`) wins over the browser's languages.
- The share list offers X, Facebook, LINE, Instagram and TikTok (WhatsApp and Telegram were dropped on 2026-12-11); the country only decides which comes first (`SHARE_BY_COUNTRY`: LINE first in Japan, Taiwan and Thailand, X elsewhere). LINE is a plain link that opens its own send window; KakaoTalk needs a Kakao app key and is not connected yet.

## Country flags
- Every record keeps the country it was registered from (`records.country`, from Cloudflare's `cf.country`). It is never taken from the browser and a member cannot pick it.
- `members.hide_country` (migration 0008) hides it: the server then sends `country: null` for all of that member's records, past ones too. Pages show the question-mark flag (`/flags/zz.svg`) for null, which also covers records with no known country.
- Every public answer goes through `shownCountry()` in `lib/core.js` (ranking, recent records, hall of fame, a game's champion, the record page, my records). Admin lists send the real country plus `countryHidden`.
- Flag pictures: `web/flags/<iso code>.svg` from flag-icons 7.8.0 (MIT, `web/flags/LICENSE.txt`). `flagEl()` and `putName()` in `site.js` put the flag before the initials. The rank card (`drawCard`) shows no flag (decided 2026-12-14), so the card's look key leaves the country out.
- Column order: Live records is Game, Rank, flag and Name, Message, Score, When. A game's ranking box is Rank, flag and Name, Message, Score, When. The cells keep their old order in the HTML (the script fills them by position); CSS `order` places Score and When.
- Hall of Fame has two views on one page: By game (each game's top 5, with a game search) and By country (`GET /api/rankings/countries`). Countries are ranked by thrones (games where one of their players holds #1), then top 5 spots, then players. `?cc=KR` adds that country's best record in each game with its world rank. Hidden and unknown countries are left out of the counts; world ranks still count everyone. `#by-country` opens that view. By country opens with a world map (`web/map/world.json`: Natural Earth 1:110m land, public domain, in the Miller projection centred on 160°E so the Americas sit on the right, and a pin point per country from 1:50m; `design/tools/world_map.mjs` rebuilds it). Each country with records gets its flag pinned at its own spot with its throne count; flags are never moved apart, so where they overlap the visitor zooms in (wheel, pinch, double-click, the + and − buttons, or + − and arrow keys when the map has focus) and drags to move, between 1× and 8×. A flag, or a row in the country list (which also zooms to that country), opens a popup on the map with that country's best record in each game; Escape, the close button or a click on empty map closes it.

## Security notes

- Sessions: random token in an HttpOnly, SameSite=Lax, Secure cookie; only its hash is stored. No passwords.
- Changes must come from our own pages: the Origin (or Sec-Fetch-Site) check in `index.js`, JSON-only bodies, SameSite cookies.
- `web/_headers`: no framing by other sites, no MIME guessing, short referrers. Everything under `/games/` is served sandboxed, so a game never runs as the member even when opened directly. Third-party games should still live on their own address.
- Text from members reaches pages through `textContent` or `esc()` (which also escapes quotes). Slide links accept only site pages, `#` anchors and https addresses.
- Known limits: scores come from the browser, so they can be forged (the server checks play time, rate and the review limit); the share card picture is uploaded by its owner and not inspected; record page opens and play starts write to the database without sign-in.

## Visit counts (admin Traffic)
- Every public page sends one hit when it opens (`POST /api/hit`, `navigator.sendBeacon` in `site.js`). Admin pages send none.
- No cookies. A browser is counted once a day by `visit_days.vid`, a keyed hash of IP + browser + day; the key changes daily, so ids cannot be joined across days or turned back into an IP. Rows older than two days are deleted.
- Only daily totals are kept, in `traffic_daily (day, metric, key, n)`: visitors, pageviews (by page), sources, countries, devices, landings, plays and share_plays (by game). New metrics are new `metric` values; no table change needed.
- Not counted: bots (by browser name), signed-in admins, more than 300 hits from one browser in a day. Days run on Korea time (UTC+9).
- `GET /api/admin/traffic?days=1|7|30|90` feeds `admin-traffic.html`. Records and new members come from their own tables, without admins.
- The privacy policy must say the site keeps cookie-free daily visit counts.

## LittleJS Arcade games
- `web/games/arcade/`: eight games from LittleJS Arcade by Frank Force (github.com/KilledByAPixel/LittleJSArcade, MIT, `LICENSE.txt`): Bobble Pop, Brickout, Skyhop, Jetdash, Missile Defense, Moon Lander, Astroblast, Free Throw. With them: the engine build they load (`dist/littlejs.release.js`) and the four shared helpers (`templates/`). Game addresses have no `.html` (`/games/arcade/games/bobblePop`), as the static host drops it.
- Each game page gets two style links (site fonts, `tagthetop.css`) and two script tags after `templates/menus.js` (the SDK, `tagthetop-link.js`). The link file wraps the shared helpers: `setPlaying(true)` or the title's PLAY starts a round; `showGameOverDialog` and a `gameover` menu end it, and are not shown, so the site's record popup takes their place; Try again reloads with `?play=1` and presses PLAY. Title menus lose their best-score line and MEDALS button. HUD text uses the display face, "best" HUD lines are skipped, and the clear color is TagTheTop ink.
- `tagthetop.css` restyles the DOM menus (white panels, ink borders and shadows, Bagel Fat One titles) with `!important`, which beats each game's own `setMenuTheme`.
- Colors changed in the game files themselves: Bobble Pop bubbles, Brickout bricks and background, Skyhop sky, walls and platforms (and its help text), Astroblast background and enemy shots, Free Throw background, rim and aim marker. Each change is a palette swap marked in the file.
- Not taken: the arcade's clones of trademarked games (Tetrix, Maze Munch, Floppy Bird, Wordly, Dr. Pill, Geometry Jump).

## Coming soon slots
- An open game with no game link is a slot (`slot: true` in the game list). The sample games from the starting catalogue became slots named "Coming soon" with addresses `coming-soon-1`…`14`, no genre, developer or text (migration 0013). Made-up developers that no game uses were removed.
- The home page draws a slot as an empty card that cannot be opened, after the real games; search skips slots; the Hall of Fame, the game page, game starts and rankings treat a slot as not found. "N games have no champion yet" leaves slots out.
- To fill a slot, edit it in the admin: give it a title, game link and the rest, and it becomes a real game.

## Search in a tab row

- The home sort tabs and the Hall of Fame view tabs end in a search icon (`[data-find-row]`, `[data-find-open]`). The icon never moves: pressing it opens the search field (`.t-find`, kept as `[data-home-find]` / `[data-game-find]`) with the same icon as the field's right end (`.is-open` on the row). On a PC the tabs stay and the field is 240px beside them; on a phone the field takes the tabs' place. Pressing the icon again clears and closes the search; an empty field also closes when you leave it, and Escape closes it. There is no close button. On Hall of Fame the icon only shows in By game. The tabs carry no counts.
- On a phone those tabs are 92px each, so the icon stands apart at the end of the same row.

## Phone layout

- Every public page carries a small script in its `<head>`. On a phone-sized screen (shorter side of the screen 600px or less) it adds the class `m` to `<html>` and sets the viewport to the device width; other screens keep the fixed 1128px PC page. `?m=1` on any address forces the phone layout in that browser and `?m=0` forces the PC page (kept in `localStorage` as `ttt_m`).
- All phone styles are at the end of `web/styles.css` under `html.m`. They override the pages' inline styles, so the PC layout is untouched.
- The last block of `web/site.js` runs only with the class `m`: it adds the menu button to the header and moves the site links, Log in / Sign up and the account menu into one dropdown under it (a guest sees Log in and Sign up there, a member their initials and account links), builds the one-line live strip on the home page, moves the Live records card under the games, rebuilds the game page's #1 band and strip, and moves the single ad slot (320×100) to where the content breaks.
- Play screen: on a phone the game is not loaded with the page. `#play` shows a cover with a Play button; Play adds `m-playing` to `<html>`, which pins `#play` over the whole screen under a 48px bar (Close, title, #1 score), and only then mounts the game frame. Close or the Back button leaves the screen and pauses the game; the cover then says Resume. The record and share popups are sheets across the bottom while `m-playing` is set.
- Not done: a "turn your phone" hint for landscape games. It needs an orientation setting per game, which does not exist yet.
- Admin pages are PC only.

## Contact page

- `web/contact.html`, linked as Contact in every footer. In order: an email to reply to (a member's is filled in), a topic (the box starts on "Choose a topic", which cannot be picked or sent; Question, Bug report, Record or player, Add my game, Business; stored as question, problem, record, game, business), a subject (required, up to 120 characters, migration `0015_contact_subject.sql`) and a message of 10 to 2,000 characters.
- `POST /api/contact` keeps it in `contact_messages` (migration `0014_contact.sql`) with the page they came from. A hidden "website" field catches bots: they get a normal answer and nothing is kept. One connection can send 5 messages an hour (by a keyed hash of the address, never the address itself), all visitors together 500 a day.
- Admins read them under Messages (`web/admin-messages.html`): tabs New, Done, On hold and Trash; one list where a row opens in place (several can be open); replies sent show inside the opened row. Ticking rows shows a bar to move them all at once (`POST /api/admin/messages/bulk { ids, status }`); one message moves with `PATCH /api/admin/messages/:id { status }`. Status is `new`, `done`, `hold` or `trash`; `restore` takes a message out of Trash back to where it was (`trash_from`, migration `0017_contact_hold_trash.sql`).
- Delete moves a message to Trash. Messages in Trash for 30 days are deleted for good, with their replies, the next time an admin opens Messages.
- Reply sends from the admin page (`POST /api/admin/messages/:id/reply { body, replyTo }`): the email comes from `EMAIL_FROM`, its Reply-To is the address the admin types under "Answers go to", and the sender's message is quoted under it. The reply is kept in `contact_replies` (migration `0016_contact_replies.sql`) and shown under the message, and the message moves to Done. The Reply-To starts as the admin's own email and the last one used is remembered (`settings` key `contact_reply_to`). It works only when mail really goes out (`EMAIL_MODE` not `log`), or on a local server where the mail is written to the log; otherwise Send reply is off and the box says so. At most 90 replies a day, under the mail service's free daily limit.
- Every change goes in `admin_log`.
- A copy by email goes to `CONTACT_TO` only when that secret is set and `EMAIL_MODE` is not `log`. Until then the admin list is the only place messages show up.
- Deleting an account keeps the message but drops the link to the member.

