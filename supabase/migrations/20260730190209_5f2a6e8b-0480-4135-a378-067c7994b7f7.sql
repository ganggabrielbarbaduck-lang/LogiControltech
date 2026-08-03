REVOKE ALL ON FUNCTION public.is_membro(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_dono(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.garantir_empresa() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.is_membro(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_dono(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.garantir_empresa() TO authenticated;