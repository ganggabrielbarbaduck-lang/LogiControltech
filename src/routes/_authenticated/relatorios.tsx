import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { FileDown, FileSpreadsheet } from "lucide-react";
import {
  brl,
  custosFrete,
  labelCaminhao,
  lucroFrete,
  nomeCliente,
  useCaminhoes,
  useClientes,
  useFretes,
  type Frete,
} from "@/lib/fleet";

export const Route = createFileRoute("/_authenticated/relatorios")({
  head: () => ({
    meta: [
      { title: "Relatórios — TruckGestor" },
      {
        name: "description",
        content:
          "Relatórios de fretes por motorista, caminhão, cliente, origem e destino, com lucro por mês.",
      },
      { property: "og:title", content: "Relatórios — TruckGestor" },
      { property: "og:description", content: "Relatórios detalhados da operação de fretes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Relatorios,
});

const labels: Record<string, string> = {
  motorista: "Por motorista",
  caminhao: "Por caminhão",
  cliente: "Por cliente",
  origem: "Por origem",
  destino: "Por destino",
  mes: "Lucro por mês",
};

function Relatorios() {
  const [modo, setModo] = useState("motorista");
  const { data: fretes = [], isLoading } = useFretes();
  const { data: clientes = [] } = useClientes();
  const { data: caminhoes = [] } = useCaminhoes();

  const agrupar = (f: Frete) => {
    switch (modo) {
      case "caminhao":
        return labelCaminhao(caminhoes, f.caminhao_id);
      case "cliente":
        return nomeCliente(clientes, f.cliente_id);
      case "origem":
        return f.origem || "—";
      case "destino":
        return f.destino || "—";
      case "mes":
        return f.data.slice(0, 7).split("-").reverse().join("/");
      default:
        return f.motorista || "—";
    }
  };

  const mapa = new Map<string, { qtd: number; receita: number; custos: number; km: number }>();
  for (const f of fretes) {
    const k = agrupar(f);
    const cur = mapa.get(k) ?? { qtd: 0, receita: 0, custos: 0, km: 0 };
    cur.qtd += 1;
    cur.receita += Number(f.valor);
    cur.custos += custosFrete(f);
    cur.km += Number(f.distancia);
    mapa.set(k, cur);
  }
  const linhas = [...mapa.entries()].sort((a, b) => b[1].receita - a[1].receita);
  const totalLucro = fretes.reduce((s, f) => s + lucroFrete(f), 0);

  function exportarCSV() {
    const linhasCsv = [
      ["Agrupamento", "Fretes", "KM", "Receita", "Custos", "Lucro"],
      ...linhas.map(([nome, d]) => [
        nome,
        d.qtd,
        d.km,
        d.receita,
        d.custos,
        d.receita - d.custos,
      ]),
    ];
    const csv = linhasCsv.map((l) => l.join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-${modo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell
      title="Relatórios"
      subtitle="Análises consolidadas a partir dos fretes cadastrados"
      actions={
        <>
          <Button variant="outline" onClick={exportarCSV}>
            <FileSpreadsheet /> Excel (CSV)
          </Button>
          <Button variant="outline" onClick={() => toast.info("Use a impressão do navegador (Ctrl+P) para gerar o PDF")}>
            <FileDown /> PDF
          </Button>
        </>
      }
    >
      <Tabs value={modo} onValueChange={setModo}>
        <TabsList className="flex-wrap">
          {Object.entries(labels).map(([v, l]) => (
            <TabsTrigger key={v} value={v}>
              {l}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>
            {labels[modo]} · Lucro total {brl(totalLucro)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : linhas.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum frete cadastrado para gerar relatórios.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4">Agrupamento</th>
                    <th className="py-2 pr-4 text-right">Fretes</th>
                    <th className="py-2 pr-4 text-right">KM</th>
                    <th className="py-2 pr-4 text-right">Receita</th>
                    <th className="py-2 pr-4 text-right">Custos</th>
                    <th className="py-2 pr-4 text-right">Lucro</th>
                    <th className="py-2 text-right">Margem</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map(([nome, d]) => {
                    const lucro = d.receita - d.custos;
                    return (
                      <tr key={nome} className="border-b border-border/50 last:border-0">
                        <td className="py-2 pr-4">{nome}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{d.qtd}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">
                          {d.km.toLocaleString("pt-BR")}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums">{brl(d.receita)}</td>
                        <td className="py-2 pr-4 text-right tabular-nums text-destructive">
                          {brl(d.custos)}
                        </td>
                        <td className="py-2 pr-4 text-right font-medium tabular-nums text-success">
                          {brl(lucro)}
                        </td>
                        <td className="py-2 text-right tabular-nums">
                          {d.receita ? Math.round((lucro / d.receita) * 100) : 0}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
