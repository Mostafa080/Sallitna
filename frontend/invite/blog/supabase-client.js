// One shared Supabase client for the blog pages (index, post, admin).
// Same public project + publishable key the app itself uses — safe to ship to the browser.
const SALLITNA_SUPABASE_URL = 'https://flqmhjzgekunnaxubjyj.supabase.co';
const SALLITNA_SUPABASE_KEY = 'sb_publishable_HzxrzJtYrGSh7VApoZgWAA_OaUfO6VQ';

const sallitnaSupabase = supabase.createClient(SALLITNA_SUPABASE_URL, SALLITNA_SUPABASE_KEY);
