import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const sb = url && key ? createClient(url, key) : null;
export const online = !!sb;

export const signUp = (e, p) => sb.auth.signUp({ email: e, password: p });
export const signIn = (e, p) => sb.auth.signInWithPassword({ email: e, password: p });
export const signOut = () => sb.auth.signOut();
export async function getUser() { if (!sb) return null; const { data } = await sb.auth.getUser(); return data?.user || null; }

// Catalog (characters + costumes) lives in Supabase so you can add new ones without redeploying.
export async function loadCatalog() {
  if (!sb) return { brawlers: [], skins: [] };
  const [b, s] = await Promise.all([sb.from('catalog_brawlers').select('*').eq('active', true), sb.from('catalog_skins').select('*').eq('active', true)]);
  return { brawlers: b.data || [], skins: s.data || [] };
}
export async function loadProfile(user) {
  const { data } = await sb.from('profiles').select('data').eq('user_id', user.id).maybeSingle();
  return data?.data || null;
}
export async function saveProfile(user, profile) {
  return sb.from('profiles').upsert({ user_id: user.id, data: profile, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
}
export async function uploadAvatar(user, file) {
  const path = `${user.id}/avatar-${Date.now()}.${file.name.split('.').pop()}`;
  const { error } = await sb.storage.from('assets').upload(path, file, { upsert: true });
  if (error) throw error;
  return sb.storage.from('assets').getPublicUrl(path).data.publicUrl;
}
export const submitScore = (user, name, level, score, mode) => sb.from('scores').insert({ user_id: user.id, name, level, score, mode });
export async function topScores(mode) {
  const { data } = await sb.from('scores').select('name,level,score').eq('mode', mode).order('score', { ascending: false }).limit(10);
  return data || [];
}
