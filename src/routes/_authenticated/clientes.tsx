import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormDialog, type Campo } from "@/components/FormDialog";
import { ImportarClientesDialog } from "@/components/ImportarClientesDialog";
import {
  brl,
  custosFrete,
  dataBR,
  lucroFrete,
  useClientes,
  useExcluir,
  useFretes,
  useSalvar,
} from "@/lib/fleet";
import { Mail, Phone, User, Plus, Pencil, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/clientes")({
  head: () => ({
    meta: [
      { title: "Clientes — TruckGestor" },
      {
        name: "description",
        content: "Cadastro de clientes com CNPJ, contato e histórico completo de fretes.",
      },
      { property: "og:title", content: "Clientes — TruckGestor" },
      { property: "og:description", content: "Clientes e histórico de fretes da transportadora." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Clientes,
});

const campos: Campo[] = [
  { name: "nome", label: "Nome / Razão social", full: true },
  { name: "cnpj", label: "CNPJ" },
  { name: "contato", label: "Pessoa de contato" },
  { name: "telefone", label: "Telefone" },
  { name: "email", label: "E-mail" },
];

function Clientes() {
  const { data: clientes = [], isLoading } = useClientes();
  const { data: fretes = [] } = useFretes();
  const salvar = useSalvar("clientes");
  const excluir = useExcluir("clientes");

  return (
    <AppShell
      title="Clientes"
      subtitle="Cadastro e histórico de fretes por cliente"
      actions={
        <div className="flex flex-wrap gap-2">
          <ImportarClientesDialog />
          <FormDialog
            title="Cadastrar cliente"
            campos={campos}
            onSubmit={(v) => salvar.mutateAsync(v)}
            trigger={
              <Button>
                <Plus /> Novo cliente
              </Button>
            }
          />
        </div>
      }
    >
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : clientes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum cliente cadastrado ainda. Adicione o primeiro para vincular aos fretes.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {clientes.map((c) => {
            const hist = fretes.filter((f) => f.cliente_id === c.id);
            const receita = hist.reduce((s, f) => s + Number(f.valor), 0);
            const lucro = hist.reduce((s, f) => s + lucroFrete(f), 0);
            return (
              <Card key={c.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle>{c.nome}</CardTitle>
                      <p className="text-sm text-muted-foreground">CNPJ {c.cnpj || "—"}</p>
                    </div>
                    <div className="flex gap-1">
                      <FormDialog
                        title="Editar cliente"
                        campos={campos}
                        initial={c as unknown as Record<string, unknown>}
                        onSubmit={(v) => salvar.mutateAsync(v)}
                        trigger={
                          <Button size="icon" variant="ghost" aria-label="Editar cliente">
                            <Pencil className="size-4" />
                          </Button>
                        }
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Excluir cliente"
                        onClick={() => excluir.mutate(c.id)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <User className="size-3.5" />
                      {c.contato || "—"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Phone className="size-3.5" />
                      {c.telefone || "—"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Mail className="size-3.5" />
                      {c.email || "—"}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-3 flex flex-wrap gap-2">
                    <Badge variant="secondary">{hist.length} fretes</Badge>
                    <Badge variant="secondary">Receita {brl(receita)}</Badge>
                    <Badge variant="secondary">Lucro {brl(lucro)}</Badge>
                  </div>
                  {hist.length > 0 && (
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                        <tr className="border-b border-border">
                          <th className="py-2 pr-3">Data</th>
                          <th className="py-2 pr-3">Rota</th>
                          <th className="py-2 pr-3 text-right">Valor</th>
                          <th className="py-2 text-right">Custos</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hist.slice(0, 5).map((f) => (
                          <tr key={f.id} className="border-b border-border/50 last:border-0">
                            <td className="py-2 pr-3 whitespace-nowrap">{dataBR(f.data)}</td>
                            <td className="py-2 pr-3">
                              {f.origem} → {f.destino}
                            </td>
                            <td className="py-2 pr-3 text-right tabular-nums">
                              {brl(Number(f.valor))}
                            </td>
                            <td className="py-2 text-right tabular-nums text-muted-foreground">
                              {brl(custosFrete(f))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
