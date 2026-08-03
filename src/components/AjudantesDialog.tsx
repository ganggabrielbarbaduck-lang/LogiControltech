import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { brl, type Frete } from "@/lib/fleet";
import {
  pagamentoAjudante,
  useAjudantes,
  useExcluirAjudante,
  useSalvarAjudante,
  type Ajudante,
} from "@/lib/equipe";

const vazio = {
  nome: "",
  tipo_pagamento: "fixo",
  percentual: "0",
  valor: "0",
  status_pagamento: "Pendente",
  data_pagamento: "",
};

export function AjudantesDialog({ frete, trigger }: { frete: Frete; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [novo, setNovo] = useState({ ...vazio });
  const { data: todos = [] } = useAjudantes();
  const salvar = useSalvarAjudante();
  const excluir = useExcluirAjudante();

  const lista = todos.filter((a) => a.frete_id === frete.id);
  const total = lista.reduce((s, a) => s + pagamentoAjudante(a, Number(frete.valor)), 0);

  const atualizar = (a: Ajudante, campos: Record<string, unknown>) =>
    salvar.mutate({ id: a.id, ...campos });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ajudantes do frete</DialogTitle>
          <DialogDescription>
            {frete.origem} → {frete.destino} · valor {brl(Number(frete.valor))}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {lista.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum ajudante neste frete ainda.</p>
          )}
          {lista.map((a) => (
            <div key={a.id} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-6">
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Ajudante</Label>
                <Input
                  defaultValue={a.nome}
                  onBlur={(e) => e.target.value !== a.nome && atualizar(a, { nome: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Tipo</Label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
                  value={a.tipo_pagamento}
                  onChange={(e) => atualizar(a, { tipo_pagamento: e.target.value })}
                >
                  <option value="fixo">Valor fixo</option>
                  <option value="percentual">Percentual</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  {a.tipo_pagamento === "percentual" ? "Percentual (%)" : "Valor (R$)"}
                </Label>
                <Input
                  type="number"
                  defaultValue={a.tipo_pagamento === "percentual" ? a.percentual : a.valor}
                  onBlur={(e) =>
                    atualizar(a, {
                      [a.tipo_pagamento === "percentual" ? "percentual" : "valor"]:
                        Number(e.target.value || 0),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Status</Label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
                  value={a.status_pagamento}
                  onChange={(e) => atualizar(a, { status_pagamento: e.target.value })}
                >
                  <option value="Pendente">Pendente</option>
                  <option value="Pago">Pago</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Pago em</Label>
                <div className="flex gap-1">
                  <Input
                    type="date"
                    defaultValue={a.data_pagamento?.slice(0, 10) ?? ""}
                    onBlur={(e) => atualizar(a, { data_pagamento: e.target.value || null })}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remover ajudante"
                    onClick={() => excluir.mutate(a.id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-6">
                Recebe{" "}
                <strong className="text-foreground">
                  {brl(pagamentoAjudante(a, Number(frete.valor)))}
                </strong>
              </p>
            </div>
          ))}
        </div>

        <div className="mt-2 grid gap-2 rounded-md border border-border bg-accent/40 p-3 sm:grid-cols-5">
          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs text-muted-foreground">Novo ajudante</Label>
            <Input
              value={novo.nome}
              placeholder="Nome do ajudante"
              onChange={(e) => setNovo((s) => ({ ...s, nome: e.target.value }))}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Tipo</Label>
            <select
              className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
              value={novo.tipo_pagamento}
              onChange={(e) => setNovo((s) => ({ ...s, tipo_pagamento: e.target.value }))}
            >
              <option value="fixo">Valor fixo</option>
              <option value="percentual">Percentual</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">
              {novo.tipo_pagamento === "percentual" ? "Percentual (%)" : "Valor (R$)"}
            </Label>
            <Input
              type="number"
              value={novo.tipo_pagamento === "percentual" ? novo.percentual : novo.valor}
              onChange={(e) =>
                setNovo((s) => ({
                  ...s,
                  [s.tipo_pagamento === "percentual" ? "percentual" : "valor"]: e.target.value,
                }))
              }
            />
          </div>
          <div className="flex items-end">
            <Button
              className="w-full"
              disabled={!novo.nome.trim()}
              onClick={async () => {
                await salvar.mutateAsync({
                  frete_id: frete.id,
                  nome: novo.nome.trim(),
                  tipo_pagamento: novo.tipo_pagamento,
                  percentual: Number(novo.percentual || 0),
                  valor: Number(novo.valor || 0),
                  status_pagamento: "Pendente",
                });
                setNovo({ ...vazio });
              }}
            >
              <Plus /> Adicionar
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border px-4 py-3">
          <span className="text-sm text-muted-foreground">Total dos ajudantes</span>
          <span className="font-display text-2xl text-primary">{brl(total)}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
