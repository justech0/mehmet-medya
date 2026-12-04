export interface WorkInput {
  slug: string; title: string; client: string; category: string; year: number;
  summary: string; credits: string; poster_path: string; preview_path: string;
  video_url: string; duration_s: number; sort_order: number; is_published: number;
}
export interface Work extends WorkInput { id: number }
export interface ContactInput {
  name: string; email: string; phone: string; company: string; service: string;
  message: string; kvkk_consent: number;
}
export interface Message extends ContactInput { id: number; is_read: number; created_at: Date }
export interface Admin { id: number; email: string; password_hash: string }
