-- ============================================================================
-- MIGRATION: 20261218000001_affiliate_clicks_summary_view.sql
-- Description: Rollup summary view for outbound affiliate link clicks
-- ============================================================================

CREATE OR REPLACE VIEW public.affiliate_clicks_summary AS
SELECT
    page,
    category,
    partner,
    COUNT(*)::int AS total_clicks,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours')::int AS clicks_last_24h,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS clicks_last_7d,
    MAX(created_at) AS last_clicked_at
FROM public.affiliate_clicks
GROUP BY page, category, partner
ORDER BY total_clicks DESC, clicks_last_24h DESC;

GRANT SELECT ON public.affiliate_clicks_summary TO anon, authenticated, service_role;
