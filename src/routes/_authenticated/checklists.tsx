import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FormDialog, type Campo } from "@/components/FormDialog";
import { ChecklistItemRow } from "@/components/ChecklistItemRow";
import { dataBR, labelCaminhao, useCaminhoes, useFretes } from "@/lib/fleet";
import {
  progresso,
  useAtualizarChecklist,
  useChecklists,
  useCriarChecklist,
  useExcluirChecklist,
} from "@/lib/checklists";
import { CheckCircle2, ClipboardCheck, Plus, Trash2, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/checklists")({
  head: () => ({
    meta: [
      { title: "Checklists — TruckGestor" },
      {
        name: "description",
        content:
          "Checklists de inspeção do caminhão e de viagem: itens OK / Não OK / N/A, observações e fotos anexadas.",
      },
      { property: "og:title", content: "Checklists — TruckGestor" },
      {
        property: "og:description",
        content: "Inspeção de caminhões e conferência de fretes com fotos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Checklists,
});

function Checklists() {
  const { data: checklists = [], isLoading } = useChecklists();
  const { data: caminhoes = [] } = useCaminhoes();
  const { data: fretes = [] } = useFretes();
  const criar = useCriarChecklist();
  const atualizar = useAtualizarChecklist();
  const excluir = useExcluirChecklist();

  const campos: Campo[] = [
    {
      name: "tipo",
      label: "Tipo de checklist",
      options: [
        { value: "caminhao", label: "Inspeção do caminhão" },
        { value: "frete", label: "Viagem / frete" },
      ],
    },
    { name: "data", label: "Data", type: "date" },
    {
      name: "caminhao_id",
      label: "Caminhão",
      options: caminhoes.map((c) => ({
        value: c.id,
        label: `${c.marca} ${c.modelo} — ${c.placa}`,
      })),
    },
    {
      name: "frete_id",
      label: "Frete (opcional)",
      options: fretes.map((f) => ({
        value: f.id,
        label: `${dataBR(f.data)} · ${f.origem} → ${f.destino}`,
      })),
    },
    { name: "responsavel", label: "Responsável / motorista" },
    { name: "km", label: "KM no momento", type: "number" },
    { name: "observacoes", label: "Observações gerais", full: true },
  ];

  const pendentes = checklists.filter((c) => c.status !== "Concluído").length;
  const comProblema = checklists.filter((c) => progresso(c).problemas > 0).length;

  return (
    <AppShell
      title="Checklists"
      subtitle="Inspeção de caminhões e conferência de viagens"
      actions={
        <>
          <Badge variant="secondary">{pendentes} em andamento</Badge>
          <Badge variant={comProblema ? "destructive" : "secondary"}>
            {comProblema} com item reprovado
          </Badge>
          <FormDialog
            title="Novo checklist"
            description="Os itens padrão são gerados automaticamente conforme o tipo escolhido."
            campos={campos}
            initial={{ tipo: "caminhao", data: new Date().toISOString().slice(0, 10) }}
            onSubmit={(v) => criar.mutateAsync(v)}
            trigger={
              <Button>
                <Plus /> Novo checklist
              </Button>
            }
          />
        </>
      }
    >
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : checklists.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum checklist registrado. Crie um checklist de inspeção do caminhão ou de viagem.
        </p>
      ) : (
        <div className="space-y-4">
          {checklists.map((c) => {
            const p = progresso(c);
            const frete = fretes.find((f) => f.id === c.frete_id);
            return (
              <Card key={c.id} className={p.problemas ? "border-destructive/60" : ""}>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ClipboardCheck className="size-4 text-primary" />
                      {c.tipo === "frete" ? "Viagem / frete" : "Inspeção do caminhão"}
                      <span className="text-muted-foreground">· {dataBR(c.data)}</span>
                    </CardTitle>
                    <p className="truncate text-sm text-muted-foreground">
                      {labelCaminhao(caminhoes, c.caminhao_id)}
                      {c.responsavel ? ` · ${c.responsavel}` : ""}
                      {frete ? ` · ${frete.origem} → ${frete.destino}` : ""}
                      {c.km ? ` · ${Number(c.km).toLocaleString("pt-BR")} km` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">
                      {p.avaliados}/{p.total} avaliados
                    </Badge>
                    {p.problemas > 0 && (
                      <Badge variant="destructive">
                        <AlertTriangle className="size-3" /> {p.problemas} reprovado(s)
                      </Badge>
                    )}
                    <Button
                      size="sm"
                      variant={c.status === "Concluído" ? "secondary" : "default"}
                      onClick={() =>
                        atualizar.mutate({
                          id: c.id,
                          status: c.status === "Concluído" ? "Em andamento" : "Concluído",
                        })
                      }
                    >
                      <CheckCircle2 className="size-4" />
                      {c.status === "Concluído" ? "Concluído" : "Concluir"}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Excluir checklist"
                      onClick={() => excluir.mutate(c.id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible>
                    <AccordionItem value="itens" className="border-0">
                      <AccordionTrigger className="py-1 text-sm">
                        Ver itens do checklist
                      </AccordionTrigger>
                      <AccordionContent className="space-y-2 pt-2">
                        {c.checklist_itens.map((i) => (
                          <ChecklistItemRow key={i.id} item={i} />
                        ))}
                        {c.observacoes && (
                          <p className="pt-1 text-sm text-muted-foreground">
                            Observações gerais: {c.observacoes}
                          </p>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
