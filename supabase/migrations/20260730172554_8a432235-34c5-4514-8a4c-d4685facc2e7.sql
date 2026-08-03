CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

CREATE TABLE public.clientes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  nome text NOT NULL,
  cnpj text NOT NULL DEFAULT '',
  contato text NOT NULL DEFAULT '',
  telefone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clientes TO authenticated;
GRANT ALL ON public.clientes TO service_role;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "clientes_own" ON public.clientes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER clientes_updated_at BEFORE UPDATE ON public.clientes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.caminhoes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  placa text NOT NULL,
  modelo text NOT NULL DEFAULT '',
  marca text NOT NULL DEFAULT '',
  ano integer NOT NULL DEFAULT 2020,
  renavam text NOT NULL DEFAULT '',
  consumo_medio numeric NOT NULL DEFAULT 0,
  km_atual integer NOT NULL DEFAULT 0,
  proxima_revisao_km integer NOT NULL DEFAULT 0,
  proxima_revisao_data date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.caminhoes TO authenticated;
GRANT ALL ON public.caminhoes TO service_role;
ALTER TABLE public.caminhoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "caminhoes_own" ON public.caminhoes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER caminhoes_updated_at BEFORE UPDATE ON public.caminhoes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.fretes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  data date NOT NULL DEFAULT current_date,
  caminhao_id uuid REFERENCES public.caminhoes ON DELETE SET NULL,
  cliente_id uuid REFERENCES public.clientes ON DELETE SET NULL,
  motorista text NOT NULL DEFAULT '',
  origem text NOT NULL DEFAULT '',
  destino text NOT NULL DEFAULT '',
  valor numeric NOT NULL DEFAULT 0,
  peso numeric NOT NULL DEFAULT 0,
  tipo_carga text NOT NULL DEFAULT '',
  distancia numeric NOT NULL DEFAULT 0,
  pedagio numeric NOT NULL DEFAULT 0,
  combustivel numeric NOT NULL DEFAULT 0,
  alimentacao numeric NOT NULL DEFAULT 0,
  outros numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Agendado',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fretes TO authenticated;
GRANT ALL ON public.fretes TO service_role;
ALTER TABLE public.fretes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fretes_own" ON public.fretes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER fretes_updated_at BEFORE UPDATE ON public.fretes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX fretes_user_data_idx ON public.fretes (user_id, data DESC);

CREATE TABLE public.manutencoes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  caminhao_id uuid REFERENCES public.caminhoes ON DELETE CASCADE,
  tipo text NOT NULL,
  vencimento_data date,
  vencimento_km integer,
  custo numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.manutencoes TO authenticated;
GRANT ALL ON public.manutencoes TO service_role;
ALTER TABLE public.manutencoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "manutencoes_own" ON public.manutencoes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER manutencoes_updated_at BEFORE UPDATE ON public.manutencoes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();