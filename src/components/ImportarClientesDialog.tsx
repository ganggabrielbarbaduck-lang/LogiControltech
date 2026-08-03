import { useRef, useState } from "react";
import readXlsxFile from "read-excel-file/browser";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Upload, FileSpreadsheet, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useClientes } from "@/lib/fleet";
import { montarLinhas, useImportarClientes, type LinhaImportada } from "@/lib/importar-clientes";

export function ImportarClientesDialog() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [arquivo, setArquivo] = useState("");
  const [itens, setItens] = useState<LinhaImportada[]>([]);
  const [colunas, setColunas] = useState<string[]>([]);
  const { data: clientes = [] } = useClientes();
  const importar = useImportarClientes();

  const escolher = async (file: File) => {
    try {
      const bruto = (await readXlsxFile(file)) as unknown;
      // A lib pode devolver as linhas direto ou uma lista de abas ({ sheet, data }).
      const primeira = Array.isArray(bruto) ? (bruto[0] as unknown) : undefined;
      const linhas = (
        primeira && !Array.isArray(primeira) && typeof primeira === "object" && "data" in primeira
          ? (primeira as { data: unknown[][] }).data
          : bruto
      ) as unknown[][];
      if (!Array.isArray(linhas) || linhas.length < 2) {
        toast.error("A planilha precisa ter um cabeçalho e ao menos uma linha de dados.");
        return;
      }
      const { itens, colunas } = montarLinhas(linhas, clientes);
      if (itens.length === 0) {
        toast.error("A planilha não tem linhas de dados.");
        return;
      }
      setArquivo(file.name);
      setColunas(colunas);
      setItens(itens);
      setOpen(true);
    } catch (e) {
      console.error("[importar-clientes]", e);
      toast.error("Não foi possível ler o arquivo. Use um .xlsx válido.");
    }
  };

  const validos = itens.filter((i) => i.incluir && !i.erro);
  const novos = validos.filter((i) => !i.duplicadoDe).length;
  const atualizados = validos.length - novos;
  const comErro = itens.filter((i) => i.erro).length;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void escolher(f);
        }}
      />
      <Button variant="outline" onClick={() => inputRef.current?.click()}>
        <Upload /> Importar Excel
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-hidden sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="size-5" /> Revisar importação
            </DialogTitle>
            <DialogDescription>
              {arquivo} · colunas lidas: {colunas.filter(Boolean).join(", ") || "—"}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{itens.length} linhas</Badge>
            <Badge variant="secondary">{novos} novos</Badge>
            <Badge variant="secondary">{atualizados} atualizações</Badge>
            {comErro > 0 && (
              <Badge variant="destructive">
                <AlertTriangle className="mr-1 size-3" />
                {comErro} com problema
              </Badge>
            )}
          </div>

          <div className="max-h-[45vh] overflow-auto rounded-md border border-border">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-card text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  {["", "Linha", "Nome", "CNPJ", "Contato", "Telefone", "E-mail", "Situação"].map(
                    (h, i) => (
                      <th key={i} className="border-b border-border px-3 py-2 whitespace-nowrap">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {itens.map((i, idx) => (
                  <tr key={i.linha} className={i.erro ? "opacity-60" : "hover:bg-accent/40"}>
                    <td className="border-b border-border/50 px-3 py-2">
                      <Checkbox
                        checked={i.incluir}
                        disabled={!!i.erro}
                        aria-label={`Incluir linha ${i.linha}`}
                        onCheckedChange={(v) =>
                          setItens((s) =>
                            s.map((x, j) => (j === idx ? { ...x, incluir: v === true } : x)),
                          )
                        }
                      />
                    </td>
                    <td className="border-b border-border/50 px-3 py-2 tabular-nums text-muted-foreground">
                      {i.linha}
                    </td>
                    <td className="border-b border-border/50 px-3 py-2">{i.nome || "—"}</td>
                    <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                      {i.cnpj || "—"}
                    </td>
                    <td className="border-b border-border/50 px-3 py-2">{i.contato || "—"}</td>
                    <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                      {i.telefone || "—"}
                    </td>
                    <td className="border-b border-border/50 px-3 py-2">{i.email || "—"}</td>
                    <td className="border-b border-border/50 px-3 py-2 whitespace-nowrap">
                      {i.erro ? (
                        <span className="text-destructive">{i.erro}</span>
                      ) : i.duplicadoDe ? (
                        <Badge variant="secondary">Atualizar existente</Badge>
                      ) : (
                        <Badge>Novo</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={validos.length === 0 || importar.isPending}
              onClick={async () => {
                try {
                  await importar.mutateAsync(itens);
                  setOpen(false);
                } catch {
                  /* toast já exibido */
                }
              }}
            >
              {importar.isPending ? "Importando…" : `Importar ${validos.length} cliente(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
