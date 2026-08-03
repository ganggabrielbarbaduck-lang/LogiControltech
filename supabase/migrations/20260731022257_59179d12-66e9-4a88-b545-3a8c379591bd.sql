CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_membro(_empresa_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.empresa_membros AS m
    WHERE m.empresa_id = _empresa_id
      AND m.user_id = _user_id
  );
$$;

CREATE OR REPLACE FUNCTION private.is_dono(_empresa_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.empresa_membros AS m
    WHERE m.empresa_id = _empresa_id
      AND m.user_id = _user_id
      AND m.papel IN ('dono', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION private.garantir_empresa()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  e uuid;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Nao autenticado';
  END IF;

  SELECT empresa_id
  INTO e
  FROM public.empresa_membros
  WHERE user_id = uid
  ORDER BY created_at
  LIMIT 1;

  IF e IS NULL THEN
    INSERT INTO public.empresas (nome)
    VALUES ('Minha empresa')
    RETURNING id INTO e;

    INSERT INTO public.empresa_membros (empresa_id, user_id, papel)
    VALUES (e, uid, 'dono');
  END IF;

  RETURN e;
END;
$$;

REVOKE ALL ON FUNCTION private.is_membro(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_dono(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.garantir_empresa() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_membro(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_dono(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.garantir_empresa() TO authenticated, service_role;

ALTER POLICY checklists_tenant ON public.checklists
  USING (private.is_membro(empresa_id, auth.uid()))
  WITH CHECK (private.is_membro(empresa_id, auth.uid()));
ALTER POLICY checklist_itens_tenant ON public.checklist_itens
  USING (EXISTS (
    SELECT 1 FROM public.checklists c
    WHERE c.id = checklist_itens.checklist_id
      AND private.is_membro(c.empresa_id, auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.checklists c
    WHERE c.id = checklist_itens.checklist_id
      AND private.is_membro(c.empresa_id, auth.uid())
  ));
ALTER POLICY manutencoes_tenant ON public.manutencoes
  USING (private.is_membro(empresa_id, auth.uid()))
  WITH CHECK (private.is_membro(empresa_id, auth.uid()));
ALTER POLICY fretes_tenant ON public.fretes
  USING (private.is_membro(empresa_id, auth.uid()))
  WITH CHECK (private.is_membro(empresa_id, auth.uid()));
ALTER POLICY clientes_tenant ON public.clientes
  USING (private.is_membro(empresa_id, auth.uid()))
  WITH CHECK (private.is_membro(empresa_id, auth.uid()));
ALTER POLICY caminhoes_tenant ON public.caminhoes
  USING (private.is_membro(empresa_id, auth.uid()))
  WITH CHECK (private.is_membro(empresa_id, auth.uid()));
ALTER POLICY empresas_delete ON public.empresas
  USING (private.is_dono(id, auth.uid()));
ALTER POLICY empresas_select ON public.empresas
  USING (private.is_membro(id, auth.uid()));
ALTER POLICY empresas_update ON public.empresas
  USING (private.is_dono(id, auth.uid()))
  WITH CHECK (private.is_dono(id, auth.uid()));
ALTER POLICY membros_delete ON public.empresa_membros
  USING (private.is_dono(empresa_id, auth.uid()) OR user_id = auth.uid());
ALTER POLICY membros_insert ON public.empresa_membros
  WITH CHECK (private.is_dono(empresa_id, auth.uid()));
ALTER POLICY membros_select ON public.empresa_membros
  USING (private.is_membro(empresa_id, auth.uid()));
ALTER POLICY membros_update ON public.empresa_membros
  USING (private.is_dono(empresa_id, auth.uid()))
  WITH CHECK (private.is_dono(empresa_id, auth.uid()));
ALTER POLICY frete_ajudantes_tenant ON public.frete_ajudantes
  USING (EXISTS (
    SELECT 1 FROM public.fretes f
    WHERE f.id = frete_ajudantes.frete_id
      AND private.is_membro(f.empresa_id, auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.fretes f
    WHERE f.id = frete_ajudantes.frete_id
      AND private.is_membro(f.empresa_id, auth.uid())
  ));
ALTER POLICY checklists_fotos_delete ON storage.objects
  USING (bucket_id = 'checklists' AND private.is_membro(((storage.foldername(name))[1])::uuid, auth.uid()));
ALTER POLICY checklists_fotos_insert ON storage.objects
  WITH CHECK (bucket_id = 'checklists' AND private.is_membro(((storage.foldername(name))[1])::uuid, auth.uid()));
ALTER POLICY checklists_fotos_select ON storage.objects
  USING (bucket_id = 'checklists' AND private.is_membro(((storage.foldername(name))[1])::uuid, auth.uid()));

CREATE OR REPLACE FUNCTION public.garantir_empresa()
RETURNS uuid
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.garantir_empresa();
$$;

REVOKE ALL ON FUNCTION public.garantir_empresa() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.garantir_empresa() TO authenticated, service_role;

DROP FUNCTION public.is_membro(uuid, uuid);
DROP FUNCTION public.is_dono(uuid, uuid);