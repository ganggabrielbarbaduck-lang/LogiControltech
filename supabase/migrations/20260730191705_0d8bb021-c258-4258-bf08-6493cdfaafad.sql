GRANT EXECUTE ON FUNCTION public.is_membro(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_dono(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.is_membro(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_dono(uuid, uuid) FROM PUBLIC, anon;