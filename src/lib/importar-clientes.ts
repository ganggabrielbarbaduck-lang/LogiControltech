import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Cliente } from "@/lib/fleet";

export type LinhaImportada = {
  linha: number;
  nome: string;
  cnpj: string;
  contato: string;
  telefone: string;
  email: string;
  /** Cliente já existente com o mesmo nome (ou CNPJ) — será atualizado em vez de duplicado. */
  duplicadoDe: string | null;
  erro: string | null;
  incluir: boolean;
};

/** Aceita variações comuns de cabeçalho em português. */
const SINONIMOS: Record<keyof Omit<LinhaImportada, "linha" | "duplicadoDe" | "erro" | "incluir">, string[]> = {
  nome: ["nome", "cliente", "razao social", "razaosocial", "empresa", "nome fantasia"],
  cnpj: ["cnpj", "cnpj/cpf", "cpf", "documento", "doc"],
  contato: ["contato", "pessoa de contato", "responsavel", "representante"],
  telefone: ["telefone", "fone", "celular", "whatsapp", "tel"],
  email: ["email", "e-mail", "mail", "correio eletronico"],
};

const normalizar = (v: unknown) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const texto = (v: unknown) => {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
};

const chaveNome = (v: string) => normalizar(v).replace(/\s+/g, " ");
const soDigitos = (v: string) => v.replace(/\D/g, "");

export function mapearColunas(cabecalho: unknown[]) {
  const cols = cabecalho.map((c) => normalizar(c));
  const mapa: Partial<Record<keyof typeof SINONIMOS, number>> = {};
  for (const campo of Object.keys(SINONIMOS) as Array<keyof typeof SINONIMOS>) {
    const idx = cols.findIndex((c) => c && SINONIMOS[campo].includes(c));
    if (idx >= 0) mapa[campo] = idx;
  }
  return mapa;
}

export function montarLinhas(
  linhas: unknown[][],
  existentes: Cliente[],
): { mapa: ReturnType<typeof mapearColunas>; itens: LinhaImportada[]; colunas: string[] } {
  const [cabecalho = [], ...corpo] = linhas;
  const mapa = mapearColunas(cabecalho);
  const porNome = new Map(existentes.map((c) => [chaveNome(c.nome), c]));
  const porCnpj = new Map(
    existentes.filter((c) => soDigitos(c.cnpj).length >= 11).map((c) => [soDigitos(c.cnpj), c]),
  );
  const vistos = new Set<string>();

  const itens = corpo
    .filter((l) => l.some((c) => texto(c) !== ""))
    .map((l, i): LinhaImportada => {
      const pega = (campo: keyof typeof SINONIMOS) =>
        mapa[campo] === undefined ? "" : texto(l[mapa[campo]!]);
      const nome = pega("nome");
      const cnpj = pega("cnpj");
      const chave = chaveNome(nome);
      const existente = porNome.get(chave) ?? (soDigitos(cnpj) ? porCnpj.get(soDigitos(cnpj)) : undefined);

      let erro: string | null = null;
      if (mapa.nome === undefined) erro = "Coluna “Nome” não encontrada na planilha";
      else if (!nome) erro = "Nome vazio";
      else if (vistos.has(chave)) erro = "Repetido na própria planilha";
      if (!erro) vistos.add(chave);

      return {
        linha: i + 2,
        nome,
        cnpj,
        contato: pega("contato"),
        telefone: pega("telefone"),
        email: pega("email"),
        duplicadoDe: existente?.id ?? null,
        erro,
        incluir: !erro,
      };
    });

  return { mapa, itens, colunas: cabecalho.map((c) => texto(c)) };
}

export function useImportarClientes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (itens: LinhaImportada[]) => {
      const validos = itens.filter((i) => i.incluir && !i.erro);
      if (validos.length === 0) throw new Error("Nenhuma linha válida selecionada");

      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sessão expirada. Entre novamente.");
      const { data: empresaId, error: erroEmpresa } = await supabase.rpc("garantir_empresa");
      if (erroEmpresa) throw erroEmpresa;

      const novos = validos.filter((i) => !i.duplicadoDe);
      const atualizar = validos.filter((i) => i.duplicadoDe);

      if (novos.length) {
        const { error } = await supabase.from("clientes").insert(
          novos.map((i) => ({
            nome: i.nome,
            cnpj: i.cnpj,
            contato: i.contato,
            telefone: i.telefone,
            email: i.email,
            user_id: auth.user!.id,
            empresa_id: empresaId as string,
          })),
        );
        if (error) throw error;
      }

      for (const i of atualizar) {
        const { error } = await supabase
          .from("clientes")
          .update({
            nome: i.nome,
            cnpj: i.cnpj,
            contato: i.contato,
            telefone: i.telefone,
            email: i.email,
          })
          .eq("id", i.duplicadoDe!);
        if (error) throw error;
      }

      return { criados: novos.length, atualizados: atualizar.length };
    },
    onSuccess: ({ criados, atualizados }) => {
      qc.invalidateQueries({ queryKey: ["clientes"] });
      toast.success(`${criados} cliente(s) criado(s) · ${atualizados} atualizado(s)`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
