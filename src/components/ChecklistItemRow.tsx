import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Camera, ImageIcon } from "lucide-react";
import {
  rotuloSituacao,
  useAtualizarItem,
  useEnviarFoto,
  useFotoUrl,
  type ChecklistItem,
} from "@/lib/checklists";

const situacoes = ["ok", "nok", "na"] as const;

function Foto({ path }: { path: string }) {
  const { data: url } = useFotoUrl(path);
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="shrink-0">
      <img
        src={url}
        alt="Foto do item do checklist"
        loading="lazy"
        className="size-12 rounded-md border border-border object-cover"
      />
    </a>
  );
}

export function ChecklistItemRow({ item }: { item: ChecklistItem }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const atualizar = useAtualizarItem();
  const enviar = useEnviarFoto();

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
      <span className="min-w-40 flex-1 text-sm">{item.item}</span>

      <div className="flex gap-1">
        {situacoes.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={item.situacao === s ? (s === "nok" ? "destructive" : "default") : "outline"}
            onClick={() => atualizar.mutate({ id: item.id, situacao: s })}
          >
            {rotuloSituacao[s]}
          </Button>
        ))}
      </div>

      <Input
        className="h-9 w-full sm:w-52"
        placeholder="Observação"
        defaultValue={item.observacao}
        onBlur={(e) => {
          if (e.target.value !== item.observacao)
            atualizar.mutate({ id: item.id, observacao: e.target.value });
        }}
      />

      {item.foto_path ? <Foto path={item.foto_path} /> : null}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          e.target.value = "";
          if (arquivo) enviar.mutate({ item, arquivo });
        }}
      />
      <Button
        size="icon"
        variant="ghost"
        aria-label="Anexar foto"
        disabled={enviar.isPending}
        onClick={() => inputRef.current?.click()}
      >
        {item.foto_path ? <ImageIcon className="size-4" /> : <Camera className="size-4" />}
      </Button>
    </div>
  );
}
