import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const sb = url && key ? createClient(url, key) : null;
export const online = !!sb;

export async function signUp(email, pw) { return sb.auth.signUp({ email, password: pw }); }
export async function signIn(email, pw) { return sb.auth.signInWithPassword({ email, password: pw }); }
export async function signOut() { return sb.auth.signOut(); }
export async function getUser() { if (!sb) return null; const { data } = await sb.auth.getUser(); return data?.user || null; }

export async function loadCharacter(user) {
  const { data } = await sb.from('characters').select('*').eq('user_id', user.id).maybeSingle();
  return data;
}
export async function saveCharacter(user, c) {
  return sb.from('characters').upsert({ user_id: user.id, name: c.name, cls: c.cls, color: c.color,
    hat: c.hat, avatar_url: c.avatar_url || null, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
}
export async function uploadAvatar(user, file) {
  const path = `${user.id}/avatar-${Date.now()}.${file.name.split('.').pop()}`;
  const { error } = await sb.storage.from('assets').upload(path, file, { upsert: true });
  if (error) throw error;
  return sb.storage.from('assets').getPublicUrl(path).data.publicUrl;
}
export async function submitScore(user, name, level, score) {
  return sb.from('scores').insert({ user_id: user.id, name, level, score });
}
export async function topScores() {
  const { data } = await sb.from('scores').select('name,level,score').order('score', { ascending: false }).limit(10);
  return data || [];
}
