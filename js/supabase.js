// Creates the one shared Supabase client used by every page.
// (supabase-js is loaded from a CDN <script> tag before this file.)
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
