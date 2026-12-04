import type { APIRoute } from 'astro';
import { workService, snapshot } from '../../server/runtime';
export const prerender = false;
export const GET: APIRoute = async () => {
  let works;
  try { works = await workService().published(); }
  catch { console.warn('works_unconfigured_fallback'); works = await snapshot().read(); }
  return Response.json(works, { headers: { 'Cache-Control': 'no-store' } });
};
