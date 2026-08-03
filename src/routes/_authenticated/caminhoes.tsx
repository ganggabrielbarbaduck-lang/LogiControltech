import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { FormDialog, type Campo } from "@/components/FormDialog";
import {
  brl,
  custosFrete,
  dataBR,
  lucroFrete,
  useCaminhoes,
  useExcluir,
  useFretes,
  useSalvar,
} from "@/lib/fleet";
import { Truck, Plus, Pencil, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/caminhoes")({
  head: () => ({
    meta: [
      { title: "Caminhões — TruckGestor" },
      {
        name: "description",
        content:
          "Cadastro da frota: placa, modelo, ano, renavam, consumo médio, KM atual e próxima revisão.",
      },
      { property: "og:title", content: "Caminhões — TruckGestor" },
      { property: "og:description", content: "Gestão completa da frota da transportadora." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Caminhoes,
});

const campos: Campo[] = [
  { name: "placa", label: "Placa" },
  { name: "renavam", label: "Renavam" },
  { name: "marca", label: "Marca" },
  { name: "modelo", label: "Modelo" },
  { name: "ano", label: "Ano", type: "number" },
  { name: "consumo_medio", label: "Consumo médio (km/l)", type: "number" },
  { name: "km_atual", label: "KM atual", type: "number" },
  { name: "proxima_revisao_km", label: "Próxima revisão (KM)", type: "number" },
  { name: "proxima_revisao_data", label: "Próxima revisão (data)", type: "date" },
];

function Caminhoes() {
  const { data: caminhoes = [], isLoading } = useCaminhoes();
  const { data: fretes = [] } = useFretes();
  const salvar = useSalvar("caminhoes");
  const excluir = useExcluir("caminhoes");

  return (
    <AppShell
      title="Caminhões"
      subtitle="Frota cadastrada e desempenho por veículo"
      actions={
        <FormDialog
          title="Cadastrar caminhão"
          campos={campos}
          onSubmit={(v) => salvar.mutateAsync(v)}
          trigger={
            <Button>
              <Plus /> Novo caminhão
            </Button>
          }
        />
      }
    >
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : caminhoes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum caminhão cadastrado. Adicione o primeiro veículo da frota.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {caminhoes.map((c) => {
            const doCaminhao = fretes.filter((f) => f.caminhao_id === c.id);
            const receita = doCaminhao.reduce((s, f) => s + Number(f.valor), 0);
            const custo = doCaminhao.reduce((s, f) => s + custosFrete(f), 0);
            const lucro = doCaminhao.reduce((s, f) => s + lucroFrete(f), 0);
            const restante = Number(c.proxima_revisao_km) - Number(c.km_atual);
            const pct = Math.min(100, Math.max(0, 100 - (restante / 20000) * 100));

            return (
              <Card key={c.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle className="font-display text-xl tracking-wide">
                      {c.marca} {c.modelo}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Placa {c.placa} · {c.ano} · Renavam {c.renavam || "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <FormDialog
                      title="Editar caminhão"
                      campos={campos}
                      initial={c as unknown as Record<string, unknown>}
                      onSubmit={(v) => salvar.mutateAsync(v)}
                      trigger={
                        <Button size="icon" variant="ghost" aria-label="Editar caminhão">
                          <Pencil className="size-4" />
                        </Button>
                      }
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Excluir caminhão"
                      onClick={() => excluir.mutate(c.id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                    <span className="grid size-10 place-items-center rounded-md bg-primary/15 text-primary">
                      <Truck className="size-5" />
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Info label="KM atual" value={Number(c.km_atual).toLocaleString("pt-BR")} />
                    <Info label="Consumo" value={`${Number(c.consumo_medio)} km/l`} />
                    <Info label="Fretes" value={String(doCaminhao.length)} />
                    <Info label="Lucro" value={brl(lucro)} accent />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                      <span>Próxima revisão em {restante.toLocaleString("pt-BR")} km</span>
                      <span>{dataBR(c.proxima_revisao_data)}</span>
                    </div>
                    <Progress value={pct} />
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="secondary">Receita {brl(receita)}</Badge>
                    <Badge variant="secondary">Custos {brl(custo)}</Badge>
                    {restante < 5000 && <Badge variant="destructive">Revisão próxima</Badge>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

function Info({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-md border border-border bg-accent/30 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`font-medium ${accent ? "text-success" : ""}`}>{value}</p>
    </div>
  );
}
