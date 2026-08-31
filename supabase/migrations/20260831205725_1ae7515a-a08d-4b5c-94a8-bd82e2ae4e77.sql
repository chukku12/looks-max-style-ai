
REVOKE ALL ON FUNCTION public.owns_merchant(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.owns_store(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.spend_credits(uuid, uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.owns_merchant(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.owns_store(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.spend_credits(uuid, uuid, text, jsonb) TO service_role;
