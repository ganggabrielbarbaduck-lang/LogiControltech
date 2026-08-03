CREATE TABLE public.checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL,
  user_id uuid NOT NULL,
  tipo text NOT NULL DEFAULT 'caminhao',
  caminhao_id uuid REFERENCES public.caminhoes(id) ON DELETE SET NULL,
  frete_id uuid REFERENCES public.fretes(id) ON DELETE SET NULL,
  data date NOT NULL DEFAULT CURRENT_DATE,
  responsavel text NOT NULL DEFAULT '',
  km integer NOT NULL DEFAULT 0,
  observacoes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Em andamento',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklists TO authenticated;
GRANT ALL ON public.checklists TO service_role;
ALTER TABLE public.checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY checklists_tenant ON public.checklists FOR ALL TO authenticated
  USING (public.is_membro(empresa_id, auth.uid()))
  WITH CHECK (public.is_membro(empresa_id, auth.uid()));

CREATE TABLE public.checklist_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id uuid NOT NULL REFERENCES public.checklists(id) ON DELETE CASCADE,
  ordem integer NOT NULL DEFAULT 0,
  item text NOT NULL,
  situacao text NOT NULL DEFAULT 'na',
  observacao text NOT NULL DEFAULT '',
  foto_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_itens TO authenticated;
GRANT ALL ON public.checklist_itens TO service_role;
ALTER TABLE public.checklist_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY checklist_itens_tenant ON public.checklist_itens FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.checklists c WHERE c.id = checklist_id AND public.is_membro(c.empresa_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.checklists c WHERE c.id = checklist_id AND public.is_membro(c.empresa_id, auth.uid())));

CREATE INDEX idx_checklists_empresa ON public.checklists(empresa_id, data DESC);
CREATE INDEX idx_checklist_itens_checklist ON public.checklist_itens(checklist_id, ordem);

CREATE TRIGGER set_checklists_updated_at BEFORE UPDATE ON public.checklists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_checklist_itens_updated_at BEFORE UPDATE ON public.checklist_itens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "checklists_fotos_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'checklists' AND public.is_membro((storage.foldername(name))[1]::uuid, auth.uid()));
CREATE POLICY "checklists_fotos_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'checklists' AND public.is_membro((storage.foldername(name))[1]::uuid, auth.uid()));
CREATE POLICY "checklists_fotos_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'checklists' AND public.is_membro((storage.foldername(name))[1]::uuid, auth.uid()));