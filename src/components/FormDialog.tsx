import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type Campo = {
  name: string;
  label: string;
  type?: "text" | "number" | "date";
  options?: Array<{ value: string; label: string }>;
  full?: boolean;
};

export function FormDialog({
  title,
  description,
  trigger,
  campos,
  initial,
  onSubmit,
  extra,
}: {
  title: string;
  description?: string;
  trigger: React.ReactNode;
  campos: Campo[];
  initial?: Record<string, unknown>;
  onSubmit: (valores: Record<string, unknown>) => void | Promise<unknown>;
  extra?: (valores: Record<string, string>) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const inicial = () =>
    Object.fromEntries(
      campos.map((c) => [c.name, initial?.[c.name] == null ? "" : String(initial[c.name]).slice(0, c.type === "date" ? 10 : 200)]),
    ) as Record<string, string>;
  const [valores, setValores] = useState<Record<string, string>>(inicial);

  const set = (k: string, v: string) => setValores((s) => ({ ...s, [k]: v }));

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setValores(inicial());
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          {campos.map((c) => (
            <div key={c.name} className={`space-y-1.5 ${c.full ? "sm:col-span-2" : ""}`}>
              <Label className="text-xs text-muted-foreground">{c.label}</Label>
              {c.options ? (
                <select
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={valores[c.name] ?? ""}
                  onChange={(e) => set(c.name, e.target.value)}
                >
                  <option value="">Selecione…</option>
                  {c.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  type={c.type ?? "text"}
                  value={valores[c.name] ?? ""}
                  onChange={(e) => set(c.name, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
        {extra?.(valores)}
        <DialogFooter>
          <Button
            onClick={async () => {
              const payload: Record<string, unknown> = {};
              for (const c of campos) {
                const v = valores[c.name] ?? "";
                if (c.type === "number") payload[c.name] = v === "" ? 0 : Number(v);
                else if (c.type === "date" || c.options) payload[c.name] = v === "" ? null : v;
                else payload[c.name] = v;
              }
              if (initial?.id) payload.id = initial.id as string;
              await onSubmit(payload);
              setOpen(false);
            }}
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
