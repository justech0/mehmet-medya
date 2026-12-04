import type { APIRoute } from 'astro';
import { contactAction } from '../../server/contact-action';
export const prerender = false;
export const POST: APIRoute = async context => {
  const result = await contactAction(context);
  return Response.json({ saved: result.saved, message: result.message, ...(!result.saved ? { whatsapp: 'https://wa.me/905523049572' } : {}) }, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
};
