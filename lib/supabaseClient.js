import { createClient } from '@supabase/supabase-js';

// Projeto Supabase "congrer-educacao" (São Paulo). A chave publishable é pública por
// natureza — a segurança dos dados fica nas políticas RLS de cada tabela.
const supabaseUrl = 'https://eqylggaiytvqribbhwpd.supabase.co';
const supabaseAnonKey = 'sb_publishable_O6zIKZA0a1jVzHKVv-Vb6A_NuGiO8Sl';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
