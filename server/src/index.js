// TagTheTop server. Pages are static files in /web; everything under /api/ is handled here.
import { json, HttpError } from './lib/core.js';
import * as auth from './routes/auth.js';
import * as games from './routes/games.js';
import * as records from './routes/records.js';
import * as admin from './routes/admin.js';
import * as shop from './routes/shop.js';
import * as share from './routes/share.js';
import * as traffic from './routes/traffic.js';
import * as contact from './routes/contact.js';

// method, path pattern (":name" captures one segment), handler
const ROUTES = [
  ['GET', '/api/health', async () => json({ ok: true })],

  // sign-up and log-in
  ['GET', '/api/auth/config', auth.authConfig],
  ['POST', '/api/auth/email/start', auth.emailStart],
  ['POST', '/api/auth/email/verify', auth.emailVerify],
  ['POST', '/api/auth/oidc/:provider', auth.oidcSignIn],
  ['POST', '/api/auth/signup', auth.signup],
  ['POST', '/api/auth/find', auth.findAccount],
  ['POST', '/api/auth/logout', auth.logout],

  // the member's own account
  ['GET', '/api/me', auth.me],
  ['PATCH', '/api/me', auth.updateMe],
  ['DELETE', '/api/me', auth.deleteMe],
  ['PUT', '/api/me/photo', auth.setPhoto],
  ['DELETE', '/api/me/photo', auth.removePhoto],
  ['GET', '/api/me/records', records.myRecords],
  ['GET', '/api/me/items', shop.myItems],
  ['PUT', '/api/me/items', shop.useItems],
  ['GET', '/api/photos/:id', auth.getPhoto],

  // gift shop
  ['GET', '/api/shop', shop.listShop],
  ['POST', '/api/shop/orders', shop.buy],

  // the Contact page
  ['POST', '/api/contact', contact.sendContact],

  // games and rankings
  ['POST', '/api/hit', traffic.hit],
  ['GET', '/api/home', games.home],
  ['GET', '/api/visitor', games.visitor],
  ['GET', '/api/images/:id', games.getImage],
  ['GET', '/api/games', games.listGames],
  ['GET', '/api/games/:slug', games.getGame],
  ['POST', '/api/games/:slug/plays', games.startPlay],
  ['GET', '/api/games/:slug/ranking', records.ranking],
  ['GET', '/api/hall-of-fame', records.hallOfFame],
  ['GET', '/api/rankings/countries', records.countryRankings],
  ['GET', '/api/records/recent', records.recentRecords],
  ['POST', '/api/records', records.createRecord],
  ['POST', '/api/records/:id/report', records.reportRecord],
  ['PUT', '/api/records/:id/message', records.updateMessage],
  ['GET', '/api/records/code/:code', share.recordByCode],
  ['PUT', '/api/records/:id/card', share.putCard],

  // admin
  ['GET', '/api/admin/overview', admin.overview],
  ['GET', '/api/admin/traffic', traffic.adminTraffic],
  ['GET', '/api/admin/games', admin.listGames],
  ['POST', '/api/admin/games', admin.createGame],
  ['GET', '/api/admin/games/:id', admin.getGame],
  ['PATCH', '/api/admin/games/:id', admin.updateGame],
  ['GET', '/api/admin/developers', admin.listDevelopers],
  ['POST', '/api/admin/developers', admin.saveDeveloper],
  ['PATCH', '/api/admin/developers/:id', admin.saveDeveloper],
  ['GET', '/api/admin/home', admin.getHome],
  ['PUT', '/api/admin/home', admin.putHome],
  ['POST', '/api/admin/images', admin.uploadImage],
  ['GET', '/api/admin/records', admin.listRecords],
  ['PATCH', '/api/admin/records/:id', admin.updateRecord],
  ['GET', '/api/admin/reports', admin.listReports],
  ['GET', '/api/admin/members', admin.listMembers],
  ['GET', '/api/admin/members/:id', admin.getMember],
  ['PATCH', '/api/admin/members/:id', admin.updateMember],
  ['DELETE', '/api/admin/members/:id', admin.deleteMember],
  ['GET', '/api/admin/log', admin.listLog],
  ['GET', '/api/admin/messages', contact.listMessages],
  ['PATCH', '/api/admin/messages/:id', contact.updateMessage],
  ['POST', '/api/admin/messages/bulk', contact.bulkMessages],
  ['POST', '/api/admin/messages/:id/reply', contact.replyToMessage],
].map(([method, pattern, handler]) => ({ method, parts: pattern.split('/'), handler }));

function match(method, pathname) {
  const parts = pathname.replace(/\/+$/, '').split('/');
  let pathFound = false;
  for (const route of ROUTES) {
    if (route.parts.length !== parts.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < parts.length; i++) {
      if (route.parts[i].startsWith(':')) {
        try { params[route.parts[i].slice(1)] = decodeURIComponent(parts[i]); } catch { ok = false; }
      } else if (route.parts[i] !== parts[i]) ok = false;
      if (!ok) break;
    }
    if (!ok) continue;
    pathFound = true;
    if (route.method === method) return { handler: route.handler, params };
  }
  return { pathFound };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // A record's own page and its share picture are made here; every other page is a plain file.
    if (url.pathname.startsWith('/r/')) {
      try {
        const page = await share.recordPage(request, env, url);
        if (page.status >= 300 && page.status < 400) return page;
        const safe = new Response(page.body, page);
        safe.headers.set('x-content-type-options', 'nosniff');
        safe.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
        safe.headers.set('content-security-policy', "frame-ancestors 'self'");
        return safe;
      } catch (err) { console.error('record page', err && err.stack ? err.stack : err); return new Response('Something went wrong. Try again.', { status: 500 }); }
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    try {
      // Changes must come from our own pages, never from another site.
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        const origin = request.headers.get('origin');
        if (origin && origin !== url.origin) throw new HttpError(403, 'wrong_origin', 'That request came from another site.');
        // Browsers that leave Origin out still say where a request came from.
        const site = request.headers.get('sec-fetch-site');
        if (!origin && site && site !== 'same-origin' && site !== 'none') throw new HttpError(403, 'wrong_origin', 'That request came from another site.');
      }
      const found = match(request.method, url.pathname);
      if (!found.handler) {
        return found.pathFound
          ? json({ error: { code: 'method_not_allowed', message: 'That action is not available here.' } }, 405)
          : json({ error: { code: 'not_found', message: 'Not found.' } }, 404);
      }
      return await found.handler({ request, env, url, params: found.params });
    } catch (err) {
      if (err instanceof HttpError) {
        return json({ error: { code: err.code, message: err.message, ...(err.extra || {}) } }, err.status);
      }
      console.error('server error', url.pathname, err && err.stack ? err.stack : err);
      return json({ error: { code: 'server_error', message: 'Something went wrong on our side. Try again.' } }, 500);
    }
  },
};
