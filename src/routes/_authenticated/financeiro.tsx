import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { brl, dataBR, nomeCliente, useClientes, useFretes, useManutencoes } from "@/lib/fleet";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({
    meta: [
      { title: "Financeiro — TruckGestor" },
      {
        name: "description",
        content:
          "Controle de entradas e saídas: fretes recebidos, diesel, pedágios, alimentação e manutenção.",
      },
      { property: "og:title", content: "Financeiro — TruckGestor" },
      { property: "og:description", content: "Entradas e saídas da operação de fretes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Financeiro,
});

const CORES = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

type Lancamento = {
  id: string;
  data: string;
  descricao: string;
  categoria: string;
  tipo: "entrada" | "saida";
  valor: number;
};

function Financeiro() {
  const { data: fretes = [], isLoading } = useFretes();
  const { data: clientes = [] } = useClientes();
  const { data: manutencoes = [] } = useManutencoes();

  const lancamentos: Lancamento[] = [];
  for (const f of fretes) {
    const rota = `${f.origem} → ${f.destino}`;
    if (Number(f.valor) > 0)
      lancamentos.push({
        id: `${f.id}-r`,
        data: f.data,
        descricao: `Frete ${rota} · ${nomeCliente(clientes, f.cliente_id)}`,
        categoria: "Fretes recebidos",
        tipo: "entrada",
        valor: Number(f.valor),
      });
    const custos: Array<[string, number]> = [
      ["Combustível", Number(f.combustivel)],
      ["Pedágios", Number(f.pedagio)],
      ["Alimentação", Number(f.alimentacao)],
      ["Outros", Number(f.outros)],
    ];
    for (const [categoria, valor] of custos) {
      if (valor > 0)
        lancamentos.push({
          id: `${f.id}-${categoria}`,
          data: f.data,
          descricao: `${categoria} · ${rota}`,
          categoria,
          tipo: "saida",
          valor,
        });
    }
  }
  for (const m of manutencoes) {
    if (Number(m.custo) > 0)
      lancamentos.push({
        id: `${m.id}-m`,
        data: m.vencimento_data ?? "",
        descricao: `Manutenção · ${m.tipo}`,
        categoria: "Manutenção",
        tipo: "saida",
        valor: Number(m.custo),
      });
  }
  lancamentos.sort((a, b) => (a.data < b.data ? 1 : -1));

  const totalE = lancamentos.filter((l) => l.tipo === "entrada").reduce((s, l) => s + l.valor, 0);
  const saidas = lancamentos.filter((l) => l.tipo === "saida");
  const totalS = saidas.reduce((s, l) => s + l.valor, 0);

  const porCategoria = Object.entries(
    saidas.reduce<Record<string, number>>((acc, l) => {
      acc[l.categoria] = (acc[l.categoria] ?? 0) + l.valor;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  return (
    <AppShell title="Financeiro" subtitle="Entradas e saídas geradas pelos seus fretes e manutenções">
      <div className="grid gap-4 sm:grid-cols-3">
        <Resumo label="Entradas" value={brl(totalE)} tone="success" />
        <Resumo label="Saídas" value={brl(totalS)} tone="destructive" />
        <Resumo label="Saldo" value={brl(totalE - totalS)} tone="primary" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Lançamentos</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Carregando…</p>
            ) : lancamentos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Sem movimentações ainda. Cadastre fretes para gerar entradas e saídas.
              </p>
            ) : (
              <div className="max-h-[60vh] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="py-2 pr-3">Data</th>
                      <th className="py-2 pr-3">Descrição</th>
                      <th className="py-2 pr-3">Categoria</th>
                      <th className="py-2 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lancamentos.slice(0, 100).map((l) => (
                      <tr key={l.id} className="border-b border-border/50 last:border-0">
                        <td className="py-2 pr-3 whitespace-nowrap">{dataBR(l.data)}</td>
                        <td className="py-2 pr-3">{l.descricao}</td>
                        <td className="py-2 pr-3">
                          <Badge variant="secondary">{l.categoria}</Badge>
                        </td>
                        <td
                          className={`py-2 text-right tabular-nums ${l.tipo === "entrada" ? "text-success" : "text-destructive"}`}
                        >
                          {l.tipo === "entrada" ? "+" : "−"} {brl(l.valor)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Saídas por categoria</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={porCategoria}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                >
                  {porCategoria.map((_, i) => (
                    <Cell key={i} fill={CORES[i % CORES.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => brl(v)}
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function Resumo({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "success" | "destructive" | "primary";
}) {
  const color =
    tone === "success"
      ? "text-success"
      : tone === "destructive"
        ? "text-destructive"
        : "text-primary";
  return (
    <Card>
      <CardContent className="flex items-center justify-between pt-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className={`mt-1 font-display text-3xl tracking-wide ${color}`}>{value}</p>
        </div>
        {tone === "destructive" ? (
          <ArrowDownRight className={`size-6 ${color}`} />
        ) : (
          <ArrowUpRight className={`size-6 ${color}`} />
        )}
      </CardContent>
    </Card>
  );
}
