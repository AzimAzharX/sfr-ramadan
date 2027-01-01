// Public browser connection details. Private data is protected by verified-email RLS.
// Never use a service_role key on GitHub Pages.
import {createClient} from '@supabase/supabase-js';
export const supabase=createClient(
 'https://yxdwqktvortwxpjprhjo.supabase.co',
 'sb_publishable_fDZ-JhImJQANYlyKW3Ym0g_9fo5BZit',
 {auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}}
);
export const SFR_WORKSPACE='surau-flora-rosa';
