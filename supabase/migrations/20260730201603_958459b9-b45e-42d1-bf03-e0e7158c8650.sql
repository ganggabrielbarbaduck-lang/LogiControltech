CREATE TABLE public.frete_ajudantes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  frete_id uuid NOT NULL REFERENCES public.fretes(id) ON DELETE CASCADE,
  nome text NOT NULL DEFAULT '',
  tipo_pagamento text NOT NULL DEFAULT 'fixo',
  percentual numeric NOT NULL DEFAULT 0,
  valor numeric NOT NULL DEFAULT 0,
  status_pagamento text NOT NULL DEFAULT 'Pendente',
  data_pagamento date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.frete_ajudantes TO authenticated;
GRANT ALL ON public.frete_ajudantes TO service_role;

ALTER TABLE public.frete_ajudantes ENABLE ROW LEVEL SECURITY;

CREATE POLICY frete_ajudantes_tenant ON public.frete_ajudantes FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.fretes f WHERE f.id = frete_id AND public.is_membro(f.empresa_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.fretes f WHERE f.id = frete_id AND public.is_membro(f.empresa_id, auth.uid())));

CREATE INDEX idx_frete_ajudantes_frete ON public.frete_ajudantes(frete_id);

CREATE TRIGGER set_frete_ajudantes_updated_at BEFORE UPDATE ON public.frete_ajudantes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();