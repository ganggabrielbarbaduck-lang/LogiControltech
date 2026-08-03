import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  brl,
  custosFrete,
  dataBR,
  labelCaminhao,
  lucroFrete,
  meses,
  nomeCliente,
  useCaminhoes,
  useClientes,
  useFretes,
  pagoMotorista,
  pendenteMotorista,
} from "@/lib/fleet";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  TrendingUp,
  Route as RouteIcon,
  Wallet,
  Users,
  BadgeDollarSign,
  Clock,
  PiggyBank,
  HardHat,
} from "lucide-react";
import { pagoAjudante, pendenteAjudante, useAjudantes } from "@/lib/equipe";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dashboard — TruckGestor | Gestão de fretes e frota" },
      {
        name: "description",
        content:
          "Acompanhe fretes, receita, lucro líquido e quilometragem da sua transportadora em tempo real no TruckGestor.",
      },
      { property: "og:title", content: "Dashboard — TruckGestor | Gestão de fretes e frota" },
      {
        property: "og:description",
        content: "Acompanhe fretes, receita, lucro líquido e quilometragem em tempo real.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { data: fretes = [], isLoading } = useFretes();
  const { data: clientes = [] } = useClientes();
  const { data: caminhoes = [] } = useCaminhoes();
  const { data: ajudantes = [] } = useAjudantes();

  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mesAtual = `${ano}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;

  const doMes = fretes.filter((f) => f.data.startsWith(mesAtual));
  const receita = doMes.reduce((s, f) => s + Number(f.valor), 0);
  const lucro = doMes.reduce((s, f) => s + lucroFrete(f), 0);
  const km = doMes.reduce((s, f) => s + Number(f.distancia), 0);

  const porMes = meses.map((m, i) => {
    const p = `${ano}-${String(i + 1).padStart(2, "0")}`;
    const list = fretes.filter((f) => f.data.startsWith(p));
    return {
      mes: m,
      receita: list.reduce((s, f) => s + Number(f.valor), 0),
      custos: list.reduce((s, f) => s + custosFrete(f), 0),
      lucro: list.reduce((s, f) => s + lucroFrete(f), 0),
    };
  });

  const motoristasMes = new Set(
    doMes.map((f) => (f.motorista || "").trim()).filter(Boolean),
  );
  const pagoMes = doMes.reduce((s, f) => s + pagoMotorista(f), 0);
  const pendenteMes = doMes.reduce((s, f) => s + pendenteMotorista(f), 0);

  const idsMes = new Set(doMes.map((f) => f.id));
  const valorPorFrete = new Map(doMes.map((f) => [f.id, Number(f.valor)]));
  const ajudantesMesLista = ajudantes.filter((a) => idsMes.has(a.frete_id) && a.nome.trim());
  const ajudantesMes = new Set(ajudantesMesLista.map((a) => a.nome.trim()));
  const pagoAjudantesMes = ajudantesMesLista.reduce(
    (s, a) => s + pagoAjudante(a, valorPorFrete.get(a.frete_id) ?? 0),
    0,
  );
  const pendenteAjudantesMes = ajudantesMesLista.reduce(
    (s, a) => s + pendenteAjudante(a, valorPorFrete.get(a.frete_id) ?? 0),
    0,
  );

  const cardsMotoristas = [
    {
      label: "Motoristas ativos",
      value: String(motoristasMes.size),
      icon: Users,
      hint: "com fretes no mês",
    },
    {
      label: "Ajudantes ativos",
      value: String(ajudantesMes.size),
      icon: HardHat,
      hint: "com fretes no mês",
    },
    {
      label: "Pago a motoristas",
      value: brl(pagoMes),
      icon: BadgeDollarSign,
      hint: "no mês atual",
    },
    {
      label: "Pago a ajudantes",
      value: brl(pagoAjudantesMes),
      icon: PiggyBank,
      hint: "no mês atual",
    },
    {
      label: "Pagamentos pendentes",
      value: brl(pendenteMes + pendenteAjudantesMes),
      icon: Clock,
      hint: "motoristas + ajudantes",
    },
  ];

  const cards = [
    { label: "Fretes do mês", value: String(doMes.length), icon: Package, hint: "mês atual" },
    { label: "Receita total", value: brl(receita), icon: Wallet, hint: "faturamento bruto" },
    {
      label: "Lucro líquido",
      value: brl(lucro),
      icon: TrendingUp,
      hint: receita ? `${Math.round((lucro / receita) * 100)}% de margem` : "sem fretes no mês",
    },
    {
      label: "Quilometragem",
      value: `${km.toLocaleString("pt-BR")} km`,
      icon: RouteIcon,
      hint: "rodados no mês",
    },
  ];

  return (
    <AppShell title="Dashboard" subtitle="Visão geral da operação — dados salvos na nuvem">
      {[cards, cardsMotoristas].map((grupo, gi) => (
        <div
          key={gi}
          className={`grid gap-4 sm:grid-cols-2 ${gi ? "mt-4 xl:grid-cols-5" : "xl:grid-cols-4"}`}
        >
          {grupo.map((c) => (
            <Card key={c.label}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      {c.label}
                    </p>
                    <p className="mt-2 font-display text-3xl tracking-wide">{c.value}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{c.hint}</p>
                  </div>
                  <span className="grid size-9 place-items-center rounded-md bg-primary/15 text-primary">
                    <c.icon className="size-4" />
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ))}


      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Receita x Lucro por mês ({ano})</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={porMes}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-chart-2)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="mes" stroke="var(--color-muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--color-muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v: number) => `${v / 1000}k`}
                />
                <Tooltip
                  formatter={(v: number) => brl(v)}
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    color: "var(--color-popover-foreground)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="receita"
                  stroke="var(--color-chart-1)"
                  fill="url(#g1)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="lucro"
                  stroke="var(--color-chart-2)"
                  fill="url(#g2)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Custos por mês</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={porMes}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="mes" stroke="var(--color-muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--color-muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v: number) => `${v / 1000}k`}
                />
                <Tooltip
                  formatter={(v: number) => brl(v)}
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="custos" fill="var(--color-chart-4)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Últimos fretes</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : fretes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum frete cadastrado ainda. Comece pela página Fretes.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4">Data</th>
                    <th className="py-2 pr-4">Rota</th>
                    <th className="py-2 pr-4">Cliente</th>
                    <th className="py-2 pr-4">Caminhão</th>
                    <th className="py-2 pr-4 text-right">Valor</th>
                    <th className="py-2 pr-4 text-right">Lucro</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {fretes.slice(0, 8).map((f) => (
                    <tr key={f.id} className="border-b border-border/60 last:border-0">
                      <td className="py-2 pr-4 whitespace-nowrap">{dataBR(f.data)}</td>
                      <td className="py-2 pr-4 whitespace-nowrap">
                        {f.origem} → {f.destino}
                      </td>
                      <td className="py-2 pr-4">{nomeCliente(clientes, f.cliente_id)}</td>
                      <td className="py-2 pr-4 whitespace-nowrap">
                        {labelCaminhao(caminhoes, f.caminhao_id)}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums">{brl(Number(f.valor))}</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-success">
                        {brl(lucroFrete(f))}
                      </td>
                      <td className="py-2">
                        <Badge variant={f.status === "Concluído" ? "secondary" : "default"}>
                          {f.status}
                        </Badge>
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
