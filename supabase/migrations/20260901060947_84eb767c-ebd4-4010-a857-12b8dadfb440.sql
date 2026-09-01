REVOKE EXECUTE ON FUNCTION public.owns_merchant(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.owns_store(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.spend_credits(uuid, uuid, text, jsonb) FROM anon, authenticated, public;
GRANT EXECUTE ON FUNCTION public.owns_merchant(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.owns_store(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.spend_credits(uuid, uuid, text, jsonb) TO service_role;