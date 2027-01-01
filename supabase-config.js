/* ═══════════════════════════════════════════════════════════════════
   Creative Sparx Studio — Supabase Client Config
   Paste your Project URL and Publishable (anon) Key below.
   SECURITY: NEVER paste your service_role / secret key here.
   ═══════════════════════════════════════════════════════════════════ */
(() => {
  const SUPABASE_CONFIG = {
    url: '',            // e.g. 'https://xxxxxxxxxxxx.supabase.co'
    publishableKey: '', // e.g. 'sb_publishable_...' or legacy anon key
    storageBucket: 'studio-media'
  };

  const isConfigured = Boolean(
    SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.publishableKey &&
    /^https:\/\//.test(SUPABASE_CONFIG.url)
  );

  let client = null;
  const getClient = () => {
    if (!isConfigured || !window.supabase?.createClient) return null;
    if (!client) {
      client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.publishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    }
    return client;
  };

  /**
   * Non-blocking lead logger used by Contact form and WhatsApp widget.
   * Safe to call even before Supabase keys are configured.
   */
  const logLead = async (payload) => {
    if (!isConfigured) return { skipped: true };
    const message = String(payload?.message || '').trim();
    if (!message) return { skipped: true };

    const row = {
      source: payload.source || 'contact_form',
      channel: payload.channel || 'whatsapp',
      name: payload.name ? String(payload.name).trim() : null,
      email: payload.email ? String(payload.email).trim() : null,
      whatsapp: payload.whatsapp ? String(payload.whatsapp).trim() : null,
      company: payload.company ? String(payload.company).trim() : null,
      services: Array.isArray(payload.services) ? payload.services.filter(Boolean) : [],
      budget: payload.budget ? String(payload.budget).trim() : null,
      message,
      status: 'new',
      page_url: window.location.href
    };

    try {
      const sb = getClient();
      if (sb) {
        const { error } = await sb.from('leads').insert(row);
        if (error) throw error;
        return { ok: true };
      }

      // Lightweight REST fallback when supabase-js isn't loaded on public pages
      const res = await fetch(`${SUPABASE_CONFIG.url.replace(/\/$/, '')}/rest/v1/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_CONFIG.publishableKey,
          Authorization: `Bearer ${SUPABASE_CONFIG.publishableKey}`,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(row),
        keepalive: true
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { ok: true };
    } catch (err) {
      console.warn('[Creative Sparx] Lead sync skipped:', err?.message || err);
      return { ok: false, error: err };
    }
  };

  /**
   * Lightweight public REST reader (used to hydrate pricing & testimonials
   * without blocking initial render or requiring supabase-js on public pages).
   */
  const fetchPublicTable = async (table, query = 'select=*') => {
    if (!isConfigured) return [];
    try {
      const base = SUPABASE_CONFIG.url.replace(/\/$/, '');
      const res = await fetch(`${base}/rest/v1/${table}?${query}`, {
        headers: {
          apikey: SUPABASE_CONFIG.publishableKey,
          Authorization: `Bearer ${SUPABASE_CONFIG.publishableKey}`
        }
      });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  };

  window.CREATIVE_SPARX_SUPABASE = {
    config: SUPABASE_CONFIG,
    isConfigured,
    getClient,
    logLead,
    fetchPublicTable
  };
})();
