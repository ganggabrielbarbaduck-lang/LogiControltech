import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormDialog, type Campo } from "@/components/FormDialog";
import {
  brl,
  dataBR,
  useCaminhoes,
  useExcluir,
  useManutencoes,
  useSalvar,
} from "@/lib/fleet";
import { AlertTriangle, CheckCircle2, Plus, Pencil, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/manutencao")({
  head: () => ({
    meta: [
      { title: "Manutenção — TruckGestor" },
      {
        name: "description",
        content:
          "Controle de óleo, pneus, revisões, seguro e licenciamento com alertas automáticos por KM ou data.",
      },
      { property: "og:title", content: "Manutenção — TruckGestor" },
      { property: "og:description", content: "Alertas automáticos de manutenção da frota." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Manutencao,
});

function Manutencao() {
  const { data: manutencoes = [], isLoading } = useManutencoes();
  const { data: caminhoes = [] } = useCaminhoes();
  const salvar = useSalvar("manutencoes");
  const excluir = useExcluir("manutencoes");

  const campos: Campo[] = [
    { name: "tipo", label: "Tipo de manutenção" },
    {
      name: "caminhao_id",
      label: "Caminhão",
      options: caminhoes.map((c) => ({ value: c.id, label: `${c.marca} ${c.modelo} — ${c.placa}` })),
    },
    { name: "vencimento_data", label: "Vence em (data)", type: "date" },
    { name: "vencimento_km", label: "Vence em (KM)", type: "number" },
    { name: "custo", label: "Custo previsto (R$)", type: "number" },
  ];

  const hoje = new Date();
  const itens = manutencoes
    .map((m) => {
      const dias = m.vencimento_data
        ? Math.round((new Date(m.vencimento_data).getTime() - hoje.getTime()) / 86_400_000)
        : 9999;
      const c = caminhoes.find((x) => x.id === m.caminhao_id);
      const kmRestante =
        m.vencimento_km && c ? Number(m.vencimento_km) - Number(c.km_atual) : undefined;
      const urgente = dias <= 21 || (kmRestante !== undefined && kmRestante <= 3000);
      return { ...m, dias, kmRestante, caminhao: c, urgente };
    })
    .sort((a, b) => a.dias - b.dias);

  const alertas = itens.filter((i) => i.urgente);

  return (
    <AppShell
      title="Manutenção"
      subtitle="Alertas automáticos por quilometragem e por data"
      actions={
        <>
          <Badge variant={alertas.length ? "destructive" : "secondary"}>
            {alertas.length} alerta(s) ativo(s)
          </Badge>
          <FormDialog
            title="Cadastrar manutenção"
            campos={campos}
            onSubmit={(v) => salvar.mutateAsync(v)}
            trigger={
              <Button>
                <Plus /> Nova manutenção
              </Button>
            }
          />
        </>
      }
    >
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : itens.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma manutenção cadastrada. Registre revisões, pneus, seguro ou licenciamento.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {itens.map((m) => (
            <Card key={m.id} className={m.urgente ? "border-destructive/60" : ""}>
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">{m.tipo}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {m.caminhao
                      ? `${m.caminhao.marca} ${m.caminhao.modelo} · ${m.caminhao.placa}`
                      : "Sem caminhão vinculado"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <FormDialog
                    title="Editar manutenção"
                    campos={campos}
                    initial={m as unknown as Record<string, unknown>}
                    onSubmit={(v) => salvar.mutateAsync(v)}
                    trigger={
                      <Button size="icon" variant="ghost" aria-label="Editar manutenção">
                        <Pencil className="size-4" />
                      </Button>
                    }
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Excluir manutenção"
                    onClick={() => excluir.mutate(m.id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                  {m.urgente ? (
                    <AlertTriangle className="size-5 text-destructive" />
                  ) : (
                    <CheckCircle2 className="size-5 text-success" />
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant="secondary">Vence em {dataBR(m.vencimento_data)}</Badge>
                {m.vencimento_data && (
                  <Badge variant="secondary">
                    {m.dias >= 0 ? `${m.dias} dias restantes` : `${Math.abs(m.dias)} dias em atraso`}
                  </Badge>
                )}
                {m.kmRestante !== undefined && (
                  <Badge variant="secondary">
                    {m.kmRestante.toLocaleString("pt-BR")} km restantes
                  </Badge>
                )}
                <span className="ml-auto text-muted-foreground">
                  Custo previsto <strong className="text-foreground">{brl(Number(m.custo))}</strong>
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
