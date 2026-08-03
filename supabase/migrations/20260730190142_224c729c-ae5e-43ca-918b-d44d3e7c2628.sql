-- 1. Empresas
CREATE TABLE public.empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL DEFAULT 'Minha empresa',
  cnpj text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.empresas TO authenticated;
GRANT ALL ON public.empresas TO service_role;
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;

CREATE TYPE public.papel_empresa AS ENUM ('dono', 'admin', 'membro');

CREATE TABLE public.empresa_membros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  papel public.papel_empresa NOT NULL DEFAULT 'membro',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (empresa_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.empresa_membros TO authenticated;
GRANT ALL ON public.empresa_membros TO service_role;
ALTER TABLE public.empresa_membros ENABLE ROW LEVEL SECURITY;

-- 2. Funcoes de apoio (security definer, evitam recursao em RLS)
CREATE OR REPLACE FUNCTION public.is_membro(_empresa_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.empresa_membros m WHERE m.empresa_id = _empresa_id AND m.user_id = _user_id);
$$;

CREATE OR REPLACE FUNCTION public.is_dono(_empresa_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.empresa_membros m WHERE m.empresa_id = _empresa_id AND m.user_id = _user_id AND m.papel IN ('dono','admin'));
$$;

CREATE POLICY empresas_select ON public.empresas FOR SELECT TO authenticated USING (public.is_membro(id, auth.uid()));
CREATE POLICY empresas_update ON public.empresas FOR UPDATE TO authenticated USING (public.is_dono(id, auth.uid())) WITH CHECK (public.is_dono(id, auth.uid()));
CREATE POLICY empresas_delete ON public.empresas FOR DELETE TO authenticated USING (public.is_dono(id, auth.uid()));

CREATE POLICY membros_select ON public.empresa_membros FOR SELECT TO authenticated USING (public.is_membro(empresa_id, auth.uid()));
CREATE POLICY membros_insert ON public.empresa_membros FOR INSERT TO authenticated WITH CHECK (public.is_dono(empresa_id, auth.uid()));
CREATE POLICY membros_update ON public.empresa_membros FOR UPDATE TO authenticated USING (public.is_dono(empresa_id, auth.uid())) WITH CHECK (public.is_dono(empresa_id, auth.uid()));
CREATE POLICY membros_delete ON public.empresa_membros FOR DELETE TO authenticated USING (public.is_dono(empresa_id, auth.uid()) OR user_id = auth.uid());

CREATE TRIGGER empresas_updated_at BEFORE UPDATE ON public.empresas FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER empresa_membros_updated_at BEFORE UPDATE ON public.empresa_membros FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. empresa_id nas tabelas de dados
ALTER TABLE public.clientes ADD COLUMN empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE;
ALTER TABLE public.caminhoes ADD COLUMN empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE;
ALTER TABLE public.fretes ADD COLUMN empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE;
ALTER TABLE public.manutencoes ADD COLUMN empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE;

-- 4. Backfill: uma empresa por usuario existente
DO $$
DECLARE u uuid; e uuid;
BEGIN
  FOR u IN
    SELECT DISTINCT user_id FROM (
      SELECT user_id FROM public.clientes
      UNION SELECT user_id FROM public.caminhoes
      UNION SELECT user_id FROM public.fretes
      UNION SELECT user_id FROM public.manutencoes
    ) s
  LOOP
    INSERT INTO public.empresas (nome) VALUES ('Minha empresa') RETURNING id INTO e;
    INSERT INTO public.empresa_membros (empresa_id, user_id, papel) VALUES (e, u, 'dono');
    UPDATE public.clientes SET empresa_id = e WHERE user_id = u AND empresa_id IS NULL;
    UPDATE public.caminhoes SET empresa_id = e WHERE user_id = u AND empresa_id IS NULL;
    UPDATE public.fretes SET empresa_id = e WHERE user_id = u AND empresa_id IS NULL;
    UPDATE public.manutencoes SET empresa_id = e WHERE user_id = u AND empresa_id IS NULL;
  END LOOP;
END $$;

ALTER TABLE public.clientes ALTER COLUMN empresa_id SET NOT NULL;
ALTER TABLE public.caminhoes ALTER COLUMN empresa_id SET NOT NULL;
ALTER TABLE public.fretes ALTER COLUMN empresa_id SET NOT NULL;
ALTER TABLE public.manutencoes ALTER COLUMN empresa_id SET NOT NULL;

CREATE INDEX idx_clientes_empresa ON public.clientes(empresa_id);
CREATE INDEX idx_caminhoes_empresa ON public.caminhoes(empresa_id);
CREATE INDEX idx_fretes_empresa ON public.fretes(empresa_id);
CREATE INDEX idx_manutencoes_empresa ON public.manutencoes(empresa_id);

-- 5. RLS por empresa
DROP POLICY IF EXISTS clientes_own ON public.clientes;
DROP POLICY IF EXISTS caminhoes_own ON public.caminhoes;
DROP POLICY IF EXISTS fretes_own ON public.fretes;
DROP POLICY IF EXISTS manutencoes_own ON public.manutencoes;

CREATE POLICY clientes_tenant ON public.clientes FOR ALL TO authenticated
  USING (public.is_membro(empresa_id, auth.uid())) WITH CHECK (public.is_membro(empresa_id, auth.uid()));
CREATE POLICY caminhoes_tenant ON public.caminhoes FOR ALL TO authenticated
  USING (public.is_membro(empresa_id, auth.uid())) WITH CHECK (public.is_membro(empresa_id, auth.uid()));
CREATE POLICY fretes_tenant ON public.fretes FOR ALL TO authenticated
  USING (public.is_membro(empresa_id, auth.uid())) WITH CHECK (public.is_membro(empresa_id, auth.uid()));
CREATE POLICY manutencoes_tenant ON public.manutencoes FOR ALL TO authenticated
  USING (public.is_membro(empresa_id, auth.uid())) WITH CHECK (public.is_membro(empresa_id, auth.uid()));

-- 6. Empresa automatica no primeiro acesso
CREATE OR REPLACE FUNCTION public.garantir_empresa()
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e uuid; uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Nao autenticado'; END IF;
  SELECT empresa_id INTO e FROM public.empresa_membros WHERE user_id = uid ORDER BY created_at LIMIT 1;
  IF e IS NULL THEN
    INSERT INTO public.empresas (nome) VALUES ('Minha empresa') RETURNING id INTO e;
    INSERT INTO public.empresa_membros (empresa_id, user_id, papel) VALUES (e, uid, 'dono');
  END IF;
  RETURN e;
END $$;

GRANT EXECUTE ON FUNCTION public.garantir_empresa() TO authenticated;