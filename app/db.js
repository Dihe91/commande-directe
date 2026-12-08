/* Client Supabase partagé par « Créer mon site » et le tableau de bord.
   window.CDdb vaut null tant que app/config.js n'est pas rempli. */
(function () {
  const c = window.CD_CONFIG || {};
  window.CDdb = c.supabaseUrl && c.supabaseAnonKey && window.supabase
    ? window.supabase.createClient(c.supabaseUrl, c.supabaseAnonKey, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } })
    : null;
})();
