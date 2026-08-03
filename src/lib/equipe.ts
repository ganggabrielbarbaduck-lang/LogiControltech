import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { pagamentoMotorista, type Frete } from "@/lib/fleet";

export type Ajudante = {
  id: string;
  frete_id: string;
  nome: string;
  tipo_pagamento: string;
  percentual: number;
  valor: number;
  status_pagamento: string;
  data_pagamento: string | null;
};

/** Quanto o ajudante recebe (valor fixo ou percentual sobre o valor do frete). */
export const pagamentoAjudante = (a: Ajudante, valorFrete: number) =>
  a.tipo_pagamento === "percentual"
    ? (Number(valorFrete) * Number(a.percentual ?? 0)) / 100
    : Number(a.valor ?? 0);

export const pagoAjudante = (a: Ajudante, valorFrete: number) =>
  a.status_pagamento === "Pago" ? pagamentoAjudante(a, valorFrete) : 0;
export const pendenteAjudante = (a: Ajudante, valorFrete: number) =>
  a.status_pagamento === "Pago" ? 0 : pagamentoAjudante(a, valorFrete);

export function useAjudantes() {
  return useQuery({
    queryKey: ["frete_ajudantes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("frete_ajudantes")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Ajudante[];
    },
  });
}

export function useSalvarAjudante() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (registro: Record<string, unknown> & { id?: string }) => {
      if (registro.id) {
        const { id, ...resto } = registro;
        const { error } = await supabase
          .from("frete_ajudantes")
          .update(resto as never)
          .eq("id", id);
        if (error) throw error;
        return;
      }
      const { error } = await supabase.from("frete_ajudantes").insert(registro as never);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["frete_ajudantes"] });
      toast.success("Ajudante salvo");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useExcluirAjudante() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("frete_ajudantes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["frete_ajudantes"] });
      toast.success("Ajudante removido");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export type Integrante = {
  nome: string;
  funcao: "Motorista" | "Ajudante";
  qtd: number;
  valorFretes: number;
  ganho: number;
  pago: number;
  pendente: number;
  itens: Array<{
    frete: Frete;
    ganho: number;
    status: string;
    data_pagamento: string | null;
  }>;
};

/** Consolida motoristas e ajudantes de uma lista de fretes em linhas por pessoa. */
export function consolidarEquipe(fretes: Frete[], ajudantes: Ajudante[]): Integrante[] {
  const mapa = new Map<string, Integrante>();
  const pegar = (nome: string, funcao: Integrante["funcao"]) => {
    const chave = `${funcao}:${nome}`;
    const atual =
      mapa.get(chave) ??
      ({ nome, funcao, qtd: 0, valorFretes: 0, ganho: 0, pago: 0, pendente: 0, itens: [] } as Integrante);
    mapa.set(chave, atual);
    return atual;
  };

  for (const f of fretes) {
    const nome = (f.motorista || "").trim();
    if (nome) {
      const r = pegar(nome, "Motorista");
      const ganho = pagamentoMotorista(f);
      r.qtd += 1;
      r.valorFretes += Number(f.valor);
      r.ganho += ganho;
      if (f.motorista_status_pagamento === "Pago") r.pago += ganho;
      else r.pendente += ganho;
      r.itens.push({
        frete: f,
        ganho,
        status: f.motorista_status_pagamento,
        data_pagamento: f.motorista_data_pagamento,
      });
    }
  }

  const porId = new Map(fretes.map((f) => [f.id, f]));
  for (const a of ajudantes) {
    const f = porId.get(a.frete_id);
    const nome = (a.nome || "").trim();
    if (!f || !nome) continue;
    const r = pegar(nome, "Ajudante");
    const ganho = pagamentoAjudante(a, Number(f.valor));
    r.qtd += 1;
    r.valorFretes += Number(f.valor);
    r.ganho += ganho;
    if (a.status_pagamento === "Pago") r.pago += ganho;
    else r.pendente += ganho;
    r.itens.push({ frete: f, ganho, status: a.status_pagamento, data_pagamento: a.data_pagamento });
  }

  return [...mapa.values()].sort((a, b) => b.ganho - a.ganho);
}
