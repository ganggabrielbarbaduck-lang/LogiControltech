import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FileDown, FileSpreadsheet, HardHat, Search, Truck } from "lucide-react";
import { toast } from "sonner";
import { brl, dataBR, meses, useFretes } from "@/lib/fleet";
import { consolidarEquipe, useAjudantes, type Integrante } from "@/lib/equipe";

export const Route = createFileRoute("/_authenticated/equipe")({
  head: () => ({
    meta: [
      { title: "Equipe — Ganhos de motoristas e ajudantes | TruckGestor" },
      {
        name: "description",
        content:
          "Controle os pagamentos de motoristas e ajudantes por frete: total recebido, valores pendentes e histórico por pessoa.",
      },
      { property: "og:title", content: "Equipe — Ganhos de motoristas e ajudantes" },
      {
        property: "og:description",
        content: "Pagamentos separados de motoristas e ajudantes, com histórico e gráfico mensal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Equipe,
});

function Equipe() {
  const { data: fretes = [], isLoading } = useFretes();
  const { data: ajudantes = [] } = useAjudantes();
  const [q, setQ] = useState("");
  const [funcao, setFuncao] = useState<"todos" | "Motorista" | "Ajudante">("todos");
  const [periodo, setPeriodo] = useState("todos");
  const [aberto, setAberto] = useState<string | null>(null);

  const ano = new Date().getFullYear();

  const filtrados = useMemo(
    () =>
      fretes.filter((f) => {
        if (periodo === "todos") return true;
        if (periodo === "ano") return f.data.startsWith(String(ano));
        return f.data.slice(0, 7) === periodo;
      }),
    [fretes, periodo, ano],
  );

  const integrantes = useMemo(
    () => consolidarEquipe(filtrados, ajudantes),
    [filtrados, ajudantes],
  );

  const lista = integrantes.filter(
    (r) =>
      (funcao === "todos" || r.funcao === funcao) &&
      r.nome.toLowerCase().includes(q.toLowerCase().trim()),
  );

  const motoristas = integrantes.filter((r) => r.funcao === "Motorista");
  const ajudantesResumo = integrantes.filter((r) => r.funcao === "Ajudante");
  const pagoMotoristas = motoristas.reduce((s, r) => s + r.pago, 0);
  const pagoAjudantes = ajudantesResumo.reduce((s, r) => s + r.pago, 0);
  const pendente = integrantes.reduce((s, r) => s + r.pendente, 0);

  const detalhe = integrantes.find((r) => `${r.funcao}:${r.nome}` === aberto);

  const linhas = () => [
    ["Nome", "Função", "Fretes", "Total recebido", "Pendente"],
    ...lista.map((r) => [
      r.nome,
      r.funcao,
      String(r.qtd),
      r.pago.toFixed(2),
      r.pendente.toFixed(2),
    ]),
  ];

  const exportarCSV = () => {
    const csv = linhas()
      .map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "equipe.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Excel (CSV) exportado");
  };

  const exportarPDF = () => {
    const dados = linhas();
    const html = `<html><head><meta charset="utf-8"><title>Equipe</title>
      <style>body{font-family:system-ui,sans-serif;padding:24px}h1{font-size:18px}
      table{width:100%;border-collapse:collapse;font-size:12px}
      th,td{border:1px solid #ccc;padding:6px;text-align:left}th{background:#eee}</style></head>
      <body><h1>Equipe — TruckGestor</h1><table><thead><tr>${dados[0]
        .map((c) => `<th>${c}</th>`)
        .join("")}</tr></thead><tbody>${dados
        .slice(1)
        .map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></body></html>`;
    const w = window.open("", "_blank");
    if (!w) return toast.error("Permita pop-ups para gerar o PDF");
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };

  const porMesDe = (r: Integrante) =>
    meses.map((m, i) => {
      const p = `${ano}-${String(i + 1).padStart(2, "0")}`;
      return {
        mes: m,
        ganhos: r.itens
          .filter((x) => x.frete.data.startsWith(p))
          .reduce((s, x) => s + x.ganho, 0),
      };
    });

  const cards = [
    { label: "Motoristas ativos", value: String(motoristas.length), hint: "com fretes no período" },
    { label: "Ajudantes ativos", value: String(ajudantesResumo.length), hint: "com fretes no período" },
    { label: "Pago a motoristas", value: brl(pagoMotoristas), hint: "já quitado" },
    { label: "Pago a ajudantes", value: brl(pagoAjudantes), hint: "já quitado" },
    { label: "Pagamentos pendentes", value: brl(pendente), hint: "motoristas + ajudantes" },
  ];

  return (
    <AppShell
      title="Equipe"
      subtitle="Ganhos e pagamentos separados de motoristas e ajudantes"
      actions={
        <>
          <Button variant="outline" onClick={exportarCSV}>
            <FileSpreadsheet /> Excel
          </Button>
          <Button variant="outline" onClick={exportarPDF}>
            <FileDown /> PDF
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="pt-6">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{c.label}</p>
              <p className="mt-2 font-display text-3xl tracking-wide">{c.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{c.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome"
              className="pl-9"
            />
          </div>
          <div className="flex gap-1">
            {(["todos", "Motorista", "Ajudante"] as const).map((v) => (
              <Button
                key={v}
                size="sm"
                variant={funcao === v ? "default" : "outline"}
                onClick={() => setFuncao(v)}
              >
                {v === "todos" ? "Todos" : `${v}s`}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              ["todos", "Tudo"],
              ["ano", String(ano)],
              ...meses.map((m, i) => [`${ano}-${String(i + 1).padStart(2, "0")}`, m]),
            ].map(([v, l]) => (
              <Button
                key={v}
                size="sm"
                variant={periodo === v ? "default" : "outline"}
                onClick={() => setPeriodo(v)}
              >
                {l}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : lista.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ninguém encontrado no período selecionado.
            </p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    {["Nome", "Função", "Fretes", "Total recebido", "Pendente", ""].map((h, i) => (
                      <th key={i} className="border-b border-border px-3 py-2 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lista.map((r) => (
                    <tr
                      key={`${r.funcao}:${r.nome}`}
                      className="cursor-pointer hover:bg-accent/40"
                      onClick={() => setAberto(`${r.funcao}:${r.nome}`)}
                    >
                      <td className="border-b border-border/50 px-3 py-2">{r.nome}</td>
                      <td className="border-b border-border/50 px-3 py-2">
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          {r.funcao === "Motorista" ? (
                            <Truck className="size-4 text-primary" />
                          ) : (
                            <HardHat className="size-4 text-primary" />
                          )}
                          {r.funcao}
                        </span>
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 tabular-nums">{r.qtd}</td>
                      <td className="border-b border-border/50 px-3 py-2 text-right tabular-nums text-success">
                        {brl(r.pago)}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2 text-right tabular-nums text-destructive">
                        {brl(r.pendente)}
                      </td>
                      <td className="border-b border-border/50 px-3 py-2">
                        <Button size="sm" variant="ghost">
                          Detalhes
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!detalhe} onOpenChange={(o) => !o && setAberto(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          {detalhe && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {detalhe.nome} · {detalhe.funcao}
                </DialogTitle>
                <DialogDescription>Ganhos, pagamentos e histórico de fretes</DialogDescription>
              </DialogHeader>

              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  ["Fretes", String(detalhe.qtd)],
                  ["Ganhos totais", brl(detalhe.ganho)],
                  ["Recebido", brl(detalhe.pago)],
                  ["Pendente", brl(detalhe.pendente)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-md border border-border bg-accent/40 px-3 py-2">
                    <p className="text-xs text-muted-foreground">{l}</p>
                    <p className="font-display text-xl">{v}</p>
                  </div>
                ))}
              </div>

              <Card className="mt-2">
                <CardHeader>
                  <CardTitle>Ganhos por mês ({ano})</CardTitle>
                </CardHeader>
                <CardContent className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={porMesDe(detalhe)}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="mes" fontSize={12} />
                      <YAxis fontSize={12} width={70} tickFormatter={(v) => brl(Number(v))} />
                      <Tooltip formatter={(v) => brl(Number(v))} />
                      <Bar dataKey="ganhos" fill="hsl(var(--primary))" radius={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="mt-2 overflow-auto">
                <table className="w-full border-collapse text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      {["Data", "Rota", "Valor do frete", "Recebe", "Status", "Pago em"].map(
                        (h, i) => (
                          <th key={i} className="border-b border-border px-3 py-2 whitespace-nowrap">
                            {h}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {[...detalhe.itens]
                      .sort((a, b) => b.frete.data.localeCompare(a.frete.data))
                      .map((x, i) => (
                        <tr key={`${x.frete.id}-${i}`}>
                          <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                            {dataBR(x.frete.data)}
                          </td>
                          <td className="border-b border-border/50 px-3 py-2">
                            {x.frete.origem} → {x.frete.destino}
                          </td>
                          <td className="border-b border-border/50 px-3 py-2 text-right tabular-nums">
                            {brl(Number(x.frete.valor))}
                          </td>
                          <td className="border-b border-border/50 px-3 py-2 text-right tabular-nums">
                            {brl(x.ganho)}
                          </td>
                          <td className="border-b border-border/50 px-3 py-2">
                            <Badge variant={x.status === "Pago" ? "secondary" : "default"}>
                              {x.status}
                            </Badge>
                          </td>
                          <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                            {dataBR(x.data_pagamento)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
