import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FormDialog, type Campo } from "@/components/FormDialog";
import { AjudantesDialog } from "@/components/AjudantesDialog";
import { Plus, Search, Pencil, Trash2, HardHat } from "lucide-react";
import {
  brl,
  custosFrete,
  dataBR,
  labelCaminhao,
  lucroFrete,
  nomeCliente,
  pagamentoMotorista,
  useCaminhoes,
  useClientes,
  useExcluir,
  useFretes,
  useSalvar,
  type Frete,
} from "@/lib/fleet";

export const Route = createFileRoute("/_authenticated/fretes")({
  head: () => ({
    meta: [
      { title: "Fretes — TruckGestor" },
      {
        name: "description",
        content:
          "Planilha inteligente de fretes com filtros por origem, destino, cliente, caminhão e motorista.",
      },
      { property: "og:title", content: "Fretes — TruckGestor" },
      {
        property: "og:description",
        content: "Cadastro e planilha de fretes com cálculo automático de lucro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Fretes,
});

function Fretes() {
  const [q, setQ] = useState("");
  const [mes, setMes] = useState("todos");
  const { data: fretes = [], isLoading } = useFretes();
  const { data: clientes = [] } = useClientes();
  const { data: caminhoes = [] } = useCaminhoes();
  const salvar = useSalvar("fretes");
  const excluir = useExcluir("fretes");

  const campos: Campo[] = useMemo(
    () => [
      { name: "data", label: "Data", type: "date" },
      {
        name: "status",
        label: "Status",
        options: ["Agendado", "Em rota", "Concluído"].map((s) => ({ value: s, label: s })),
      },
      {
        name: "caminhao_id",
        label: "Caminhão",
        options: caminhoes.map((c) => ({
          value: c.id,
          label: `${c.marca} ${c.modelo} — ${c.placa}`,
        })),
      },
      {
        name: "cliente_id",
        label: "Cliente",
        options: clientes.map((c) => ({ value: c.id, label: c.nome })),
      },
      { name: "motorista", label: "Motorista" },
      { name: "tipo_carga", label: "Tipo da carga" },
      { name: "origem", label: "Origem" },
      { name: "destino", label: "Destino" },
      { name: "peso", label: "Peso (t)", type: "number" },
      { name: "distancia", label: "Distância (km)", type: "number" },
      { name: "valor", label: "Valor do frete (R$)", type: "number" },
      { name: "pedagio", label: "Pedágio (R$)", type: "number" },
      { name: "combustivel", label: "Combustível (R$)", type: "number" },
      { name: "alimentacao", label: "Alimentação (R$)", type: "number" },
      { name: "outros", label: "Outros custos (R$)", type: "number" },
      {
        name: "motorista_tipo_pagamento",
        label: "Pagamento do motorista",
        options: [
          { value: "percentual", label: "Percentual (%)" },
          { value: "fixo", label: "Valor fixo (R$)" },
        ],
      },
      { name: "motorista_percentual", label: "Percentual do motorista (%)", type: "number" },
      { name: "motorista_valor", label: "Valor fixo do motorista (R$)", type: "number" },
      {
        name: "motorista_status_pagamento",
        label: "Status do pagamento",
        options: ["Pendente", "Pago"].map((s) => ({ value: s, label: s })),
      },
      { name: "motorista_data_pagamento", label: "Data do pagamento", type: "date" },

    ],
    [caminhoes, clientes],
  );

  const lista = fretes.filter((f) => {
    const termo = q.toLowerCase().trim();
    const mesOk = mes === "todos" || f.data.slice(5, 7) === mes;
    if (!mesOk) return false;
    if (!termo) return true;
    return [
      f.origem,
      f.destino,
      f.motorista,
      f.tipo_carga,
      nomeCliente(clientes, f.cliente_id),
      labelCaminhao(caminhoes, f.caminhao_id),
    ]
      .join(" ")
      .toLowerCase()
      .includes(termo);
  });

  const total = lista.reduce((s, f) => s + Number(f.valor), 0);
  const custos = lista.reduce((s, f) => s + custosFrete(f), 0);

  const lucroPrevisto = (v: Record<string, string>) =>
    Number(v.valor || 0) -
    Number(v.pedagio || 0) -
    Number(v.combustivel || 0) -
    Number(v.alimentacao || 0) -
    Number(v.outros || 0);

  const extra = (v: Record<string, string>) => (
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      <div className="flex items-center justify-between rounded-md border border-border bg-accent/40 px-4 py-3">
        <span className="text-sm text-muted-foreground">Lucro calculado</span>
        <span className="font-display text-2xl text-success">{brl(lucroPrevisto(v))}</span>
      </div>
      <div className="flex items-center justify-between rounded-md border border-border bg-accent/40 px-4 py-3">
        <span className="text-sm text-muted-foreground">Motorista recebe</span>
        <span className="font-display text-2xl text-primary">
          {brl(
            pagamentoMotorista({
              valor: Number(v.valor || 0),
              motorista_tipo_pagamento: v.motorista_tipo_pagamento || "percentual",
              motorista_percentual: Number(v.motorista_percentual || 0),
              motorista_valor: Number(v.motorista_valor || 0),
            }),
          )}
        </span>
      </div>
    </div>
  );


  return (
    <AppShell
      title="Fretes"
      subtitle="Planilha inteligente com filtros e cálculo automático de lucro"
      actions={
        <FormDialog
          title="Cadastrar frete"
          description="O lucro é calculado automaticamente a partir dos custos."
          campos={campos}
          initial={{ data: new Date().toISOString().slice(0, 10), status: "Agendado", motorista_tipo_pagamento: "percentual", motorista_status_pagamento: "Pendente" }}
          extra={extra}
          onSubmit={(v) => salvar.mutateAsync(v)}
          trigger={
            <Button>
              <Plus /> Novo frete
            </Button>
          }
        />
      }
    >
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por origem, destino, cliente, caminhão ou motorista"
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              ["todos", "Todos"],
              ["01", "Jan"],
              ["02", "Fev"],
              ["03", "Mar"],
              ["04", "Abr"],
              ["05", "Mai"],
              ["06", "Jun"],
              ["07", "Jul"],
            ].map(([v, l]) => (
              <Button
                key={v}
                size="sm"
                variant={mes === v ? "default" : "outline"}
                onClick={() => setMes(v)}
              >
                {l}
              </Button>
            ))}
          </div>
          <div className="ml-auto text-sm text-muted-foreground">
            {lista.length} fretes · Receita{" "}
            <strong className="text-foreground">{brl(total)}</strong> · Lucro{" "}
            <strong className="text-success">{brl(total - custos)}</strong>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : lista.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum frete encontrado. Cadastre o primeiro em “Novo frete”.
            </p>
          ) : (
            <div className="max-h-[65vh] overflow-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-card text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    {[
                      "Data",
                      "Origem",
                      "Destino",
                      "Cliente",
                      "Caminhão",
                      "Motorista",
                      "Carga",
                      "KM",
                      "Valor",
                      "Custos",
                      "Lucro",
                      "Status",
                      "",
                    ].map((h, i) => (
                      <th
                        key={i}
                        className="border-b border-border px-3 py-2 whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lista.map((f: Frete) => (
                    <tr key={f.id} className="hover:bg-accent/40">
                      <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                        {dataBR(f.data)}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                        {f.origem}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                        {f.destino}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2">
                        {nomeCliente(clientes, f.cliente_id)}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                        {labelCaminhao(caminhoes, f.caminhao_id)}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                        {f.motorista}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                        {f.tipo_carga} · {Number(f.peso)}t
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 text-right tabular-nums">
                        {Number(f.distancia)}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 text-right tabular-nums">
                        {brl(Number(f.valor))}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 text-right tabular-nums text-destructive">
                        {brl(custosFrete(f))}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 text-right font-medium tabular-nums text-success">
                        {brl(lucroFrete(f))}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2">
                        <Badge variant={f.status === "Concluído" ? "secondary" : "default"}>
                          {f.status}
                        </Badge>
                      </td>
                      <td className="border-b border-border/50 px-3 py-2">
                        <div className="flex gap-1">
                          <AjudantesDialog
                            frete={f}
                            trigger={
                              <Button size="icon" variant="ghost" aria-label="Ajudantes do frete">
                                <HardHat className="size-4" />
                              </Button>
                            }
                          />
                          <FormDialog
                            title="Editar frete"
                            campos={campos}
                            initial={f as unknown as Record<string, unknown>}
                            extra={extra}
                            onSubmit={(v) => salvar.mutateAsync(v)}
                            trigger={
                              <Button size="icon" variant="ghost" aria-label="Editar frete">
                                <Pencil className="size-4" />
                              </Button>
                            }
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Excluir frete"
                            onClick={() => excluir.mutate(f.id)}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
