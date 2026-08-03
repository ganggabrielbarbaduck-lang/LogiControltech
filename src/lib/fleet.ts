import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type Cliente = {
  id: string;
  nome: string;
  cnpj: string;
  contato: string;
  telefone: string;
  email: string;
};

export type Caminhao = {
  id: string;
  placa: string;
  modelo: string;
  marca: string;
  ano: number;
  renavam: string;
  consumo_medio: number;
  km_atual: number;
  proxima_revisao_km: number;
  proxima_revisao_data: string | null;
};

export type Frete = {
  id: string;
  data: string;
  caminhao_id: string | null;
  cliente_id: string | null;
  motorista: string;
  origem: string;
  destino: string;
  valor: number;
  peso: number;
  tipo_carga: string;
  distancia: number;
  pedagio: number;
  combustivel: number;
  alimentacao: number;
  outros: number;
  status: string;
  motorista_tipo_pagamento: string;
  motorista_percentual: number;
  motorista_valor: number;
  motorista_status_pagamento: string;
  motorista_data_pagamento: string | null;
};

export type Manutencao = {
  id: string;
  caminhao_id: string | null;
  tipo: string;
  vencimento_data: string | null;
  vencimento_km: number | null;
  custo: number;
};

export const custosFrete = (f: Frete) =>
  Number(f.pedagio) + Number(f.combustivel) + Number(f.alimentacao) + Number(f.outros);
export const lucroFrete = (f: Frete) => Number(f.valor) - custosFrete(f);

/** Quanto o motorista recebe neste frete (percentual sobre o valor ou valor fixo). */
export const pagamentoMotorista = (f: {
  valor: number;
  motorista_tipo_pagamento?: string;
  motorista_percentual?: number;
  motorista_valor?: number;
}) =>
  f.motorista_tipo_pagamento === "fixo"
    ? Number(f.motorista_valor ?? 0)
    : (Number(f.valor) * Number(f.motorista_percentual ?? 0)) / 100;

export const pagoMotorista = (f: Frete) =>
  f.motorista_status_pagamento === "Pago" ? pagamentoMotorista(f) : 0;
export const pendenteMotorista = (f: Frete) =>
  f.motorista_status_pagamento === "Pago" ? 0 : pagamentoMotorista(f);


export const brl = (v: number) =>
  (Number.isFinite(v) ? v : 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });

export const dataBR = (iso?: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—");

export const meses = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

type Tabela = "clientes" | "caminhoes" | "fretes" | "manutencoes";

const ordem: Record<Tabela, { column: string; ascending: boolean }> = {
  clientes: { column: "nome", ascending: true },
  caminhoes: { column: "placa", ascending: true },
  fretes: { column: "data", ascending: false },
  manutencoes: { column: "vencimento_data", ascending: true },
};

/** Empresa (tenant) do usuário atual — criada automaticamente no primeiro acesso. */
export function useEmpresaId() {
  return useQuery({
    queryKey: ["empresa-id"],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("garantir_empresa");
      if (error) throw error;
      return data as string;
    },
  });
}

function useLista<T>(tabela: Tabela) {
  return useQuery({
    queryKey: [tabela],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(tabela)
        .select("*")
        .order(ordem[tabela].column, { ascending: ordem[tabela].ascending });
      if (error) throw error;
      return (data ?? []) as T[];
    },
  });
}

export const useClientes = () => useLista<Cliente>("clientes");
export const useCaminhoes = () => useLista<Caminhao>("caminhoes");
export const useFretes = () => useLista<Frete>("fretes");
export const useManutencoes = () => useLista<Manutencao>("manutencoes");

export function useSalvar(tabela: Tabela) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (registro: Record<string, unknown> & { id?: string }) => {
      if (registro.id) {
        const { id, ...resto } = registro;
        const { error } = await supabase.from(tabela).update(resto as never).eq("id", id);
        if (error) throw error;
        return;
      }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sessão expirada. Entre novamente.");
      const { data: empresaId, error: erroEmpresa } = await supabase.rpc("garantir_empresa");
      if (erroEmpresa) throw erroEmpresa;
      const { error } = await supabase
        .from(tabela)
        .insert({ ...registro, user_id: auth.user.id, empresa_id: empresaId } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [tabela] });
      toast.success("Registro salvo");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useExcluir(tabela: Tabela) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(tabela).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [tabela] });
      qc.invalidateQueries({ queryKey: ["fretes"] });
      toast.success("Registro excluído");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export const nomeCliente = (clientes: Cliente[], id: string | null) =>
  clientes.find((c) => c.id === id)?.nome ?? "—";

export const labelCaminhao = (caminhoes: Caminhao[], id: string | null) => {
  const c = caminhoes.find((x) => x.id === id);
  return c ? `${c.marca} ${c.modelo}`.trim() || c.placa : "—";
};
