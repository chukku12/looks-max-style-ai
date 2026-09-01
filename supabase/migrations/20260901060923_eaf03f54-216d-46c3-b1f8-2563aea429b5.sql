GRANT EXECUTE ON FUNCTION public.owns_merchant(uuid) TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION public.owns_store(uuid) TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION public.spend_credits(uuid, uuid, text, jsonb) TO service_role;