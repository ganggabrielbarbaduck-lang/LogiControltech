import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type Situacao = "ok" | "nok" | "na";

export type ChecklistItem = {
  id: string;
  checklist_id: string;
  ordem: number;
  item: string;
  situacao: string;
  observacao: string;
  foto_path: string | null;
};

export type Checklist = {
  id: string;
  tipo: string;
  caminhao_id: string | null;
  frete_id: string | null;
  data: string;
  responsavel: string;
  km: number;
  observacoes: string;
  status: string;
  checklist_itens: ChecklistItem[];
};

export const ITENS_CAMINHAO = [
  "Pneus e estepe",
  "Freios",
  "Nível de óleo",
  "Água / arrefecimento",
  "Luzes e setas",
  "Limpadores e retrovisores",
  "Documentação do veículo",
  "Extintor e triângulo",
  "Avarias na cabine",
  "Limpeza geral",
];

export const ITENS_FRETE = [
  "Carga conferida (quantidade)",
  "Carga amarrada / peada",
  "Lacre aplicado",
  "Nota fiscal / CT-e",
  "Lona e proteção da carga",
  "Peso dentro do limite",
  "Rota e contato do cliente",
  "Entrega confirmada",
  "Canhoto assinado",
];

export const itensPadrao = (tipo: string) => (tipo === "frete" ? ITENS_FRETE : ITENS_CAMINHAO);

export const rotuloSituacao: Record<string, string> = {
  ok: "OK",
  nok: "Não OK",
  na: "N/A",
};

export function useChecklists() {
  return useQuery({
    queryKey: ["checklists"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("checklists")
        .select("*, checklist_itens(*)")
        .order("data", { ascending: false });
      if (error) throw error;
      return ((data ?? []) as unknown as Checklist[]).map((c) => ({
        ...c,
        checklist_itens: [...(c.checklist_itens ?? [])].sort((a, b) => a.ordem - b.ordem),
      }));
    },
  });
}

export function useCriarChecklist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (registro: Record<string, unknown>) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sessão expirada. Entre novamente.");
      const { data: empresaId, error: erroEmpresa } = await supabase.rpc("garantir_empresa");
      if (erroEmpresa) throw erroEmpresa;
      const tipo = String(registro.tipo || "caminhao");
      const { data, error } = await supabase
        .from("checklists")
        .insert({
          ...registro,
          tipo,
          user_id: auth.user.id,
          empresa_id: empresaId,
        } as never)
        .select("id")
        .single();
      if (error) throw error;
      const itens = itensPadrao(tipo).map((item, i) => ({
        checklist_id: (data as { id: string }).id,
        ordem: i,
        item,
      }));
      const { error: erroItens } = await supabase.from("checklist_itens").insert(itens as never);
      if (erroItens) throw erroItens;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["checklists"] });
      toast.success("Checklist criado");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useAtualizarChecklist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...resto }: { id: string } & Record<string, unknown>) => {
      const { error } = await supabase.from("checklists").update(resto as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["checklists"] }),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useExcluirChecklist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("checklists").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["checklists"] });
      toast.success("Checklist excluído");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useAtualizarItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...resto }: { id: string } & Record<string, unknown>) => {
      const { error } = await supabase.from("checklist_itens").update(resto as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["checklists"] }),
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Envia a foto para o bucket privado e devolve o caminho salvo. */
export function useEnviarFoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ item, arquivo }: { item: ChecklistItem; arquivo: File }) => {
      const { data: empresaId, error: erroEmpresa } = await supabase.rpc("garantir_empresa");
      if (erroEmpresa) throw erroEmpresa;
      const ext = arquivo.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${empresaId}/${item.checklist_id}/${item.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("checklists")
        .upload(path, arquivo, { upsert: true, contentType: arquivo.type || undefined });
      if (error) throw error;
      const { error: erroItem } = await supabase
        .from("checklist_itens")
        .update({ foto_path: path } as never)
        .eq("id", item.id);
      if (erroItem) throw erroItem;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["checklists"] });
      toast.success("Foto anexada");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useFotoUrl(path: string | null) {
  return useQuery({
    queryKey: ["checklist-foto", path],
    enabled: !!path,
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from("checklists")
        .createSignedUrl(path as string, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

export const progresso = (c: Checklist) => {
  const total = c.checklist_itens.length || 1;
  const avaliados = c.checklist_itens.filter((i) => i.situacao !== "na").length;
  const problemas = c.checklist_itens.filter((i) => i.situacao === "nok").length;
  return { total, avaliados, problemas, pct: Math.round((avaliados / total) * 100) };
};
