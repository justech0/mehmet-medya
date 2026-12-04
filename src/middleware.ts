import { defineMiddleware } from 'astro:middleware';
import { auth } from './server/runtime';
import { SESSION_COOKIE, securityHeaders } from './server/security';
import { HttpError, sameOrigin } from './server/http';
import { ValidationError } from './server/validation';

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();
  let response: Response;
  const path = context.url.pathname.replace(/\/$/, '');
  const admin = path === '/admin' || path.startsWith('/admin/');
  try {
    if (context.request.method === 'POST') {
      if (import.meta.env.PROD && !process.env.SITE_ORIGIN) throw new Error('SITE_ORIGIN required');
      sameOrigin(context.request, process.env.SITE_ORIGIN);
    }
    if ((admin || path === '/iletisim') && !['GET', 'HEAD', 'POST'].includes(context.request.method)) {
      response = new Response('Yöntem desteklenmiyor.', { status: 405, headers: { Allow: 'GET, HEAD, POST' } });
    } else {
      if (admin) {
        const cookie = context.cookies.get(SESSION_COOKIE)?.value;
        context.locals.session = cookie ? (await auth().resolve(cookie)) ?? undefined : undefined;
        if (path !== '/admin' && !context.locals.session) {
          response = context.redirect('/admin', 303);
        } else { response = await next(); }
      } else { response = await next(); }
    }
  } catch (error) {
    console.warn('request_failed');
    const known = error instanceof HttpError || error instanceof ValidationError;
    response = new Response(known ? error.message : 'Hizmet geçici olarak kullanılamıyor. Lütfen daha sonra tekrar deneyin.', { status: known ? error.status : 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  for (const [key, value] of Object.entries(securityHeaders(import.meta.env.DEV))) response.headers.set(key, value);
  if (admin || path === '/iletisim' || path.startsWith('/api/contact')) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
});
