"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { FormDialogHeader } from "@/components/shared/form-dialog-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createBreedingAction, updateBreedingAction } from "@/app/breeding/actions";
import { BreedingMethod } from "@/types/enums";
import type { BreedingOption, BreedingTableData } from "@/app/breeding/types";

export function BreedingFormDialog({ open, onOpenChange, options, breeding, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; options: { does: BreedingOption[]; bucks: BreedingOption[] }; breeding?: BreedingTableData; onSaved: () => void }) {
  const isEditing = Boolean(breeding);
  const [form, setForm] = React.useState({ doeId: breeding?.doeId ?? "", buckId: breeding?.buckId ?? "", method: breeding?.method ?? BreedingMethod.NATURAL, pairedDate: breeding?.pairedDate.slice(0, 10) ?? new Date().toISOString().slice(0, 10), notes: breeding?.notes ?? "" });
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  React.useEffect(() => { if (open) { setError(null); setForm({ doeId: breeding?.doeId ?? "", buckId: breeding?.buckId ?? "", method: breeding?.method ?? BreedingMethod.NATURAL, pairedDate: breeding?.pairedDate.slice(0, 10) ?? new Date().toISOString().slice(0, 10), notes: breeding?.notes ?? "" }); } }, [open, breeding]);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setPending(true); setError(null);
    const result = isEditing && breeding ? await updateBreedingAction({ ...form, breedingId: breeding.id, pairedDate: new Date(form.pairedDate) }) : await createBreedingAction({ ...form, pairedDate: new Date(form.pairedDate) });
    setPending(false);
    if (!result.ok) { setError(result.error); return; }
    onOpenChange(false); onSaved();
  }
  const does = options.does.some((option) => option.id === form.doeId) || !breeding ? options.does : [{ id: breeding.doeId, name: breeding.doeName, tagNumber: breeding.doeTagNumber }, ...options.does];
  const bucks = options.bucks.some((option) => option.id === form.buckId) || !breeding ? options.bucks : [{ id: breeding.buckId, name: breeding.buckName, tagNumber: breeding.buckTagNumber }, ...options.bucks];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] overflow-y-auto p-4 sm:max-h-[calc(100dvh-2rem)] sm:max-w-md sm:p-6">
        <form onSubmit={submit} className="grid gap-5">
          <FormDialogHeader
            section="Breeding register"
            title={isEditing ? "Edit mating record" : "Record mating"}
            description={
              isEditing
                ? "Update the mating details and notes."
                : "Capture a mating attempt. The due date is calculated from the doe's breed."
            }
          />
          <section className="grid gap-4 rounded-xl border border-border/70 bg-muted/20 p-4">
            <div>
              <h3 className="text-sm font-semibold">Breeding pair</h3>
              <p className="mt-1 text-xs text-muted-foreground">Choose the doe and buck for this mating.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="doeId">Dam / doe</Label>
                <Select value={form.doeId} onValueChange={(value) => setForm((current) => ({ ...current, doeId: value }))}>
                  <SelectTrigger id="doeId"><SelectValue placeholder="Select an active doe" /></SelectTrigger>
                  <SelectContent>
                    {does.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name ? `${option.name} (${option.tagNumber})` : option.tagNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="buckId">Sire / buck</Label>
                <Select value={form.buckId} onValueChange={(value) => setForm((current) => ({ ...current, buckId: value }))}>
                  <SelectTrigger id="buckId"><SelectValue placeholder="Select an active buck" /></SelectTrigger>
                  <SelectContent>
                    {bucks.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name ? `${option.name} (${option.tagNumber})` : option.tagNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>
          <section className="grid gap-4 rounded-xl border border-border/70 bg-muted/20 p-4">
            <h3 className="text-sm font-semibold">Mating details</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="pairedDate">Mating date</Label>
                <Input id="pairedDate" type="date" value={form.pairedDate} onChange={(event) => setForm((current) => ({ ...current, pairedDate: event.target.value }))} required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="method">Method</Label>
                <Select value={form.method} onValueChange={(value) => setForm((current) => ({ ...current, method: value as BreedingMethod }))}>
                  <SelectTrigger id="method"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={BreedingMethod.NATURAL}>Natural</SelectItem>
                    <SelectItem value={BreedingMethod.ARTIFICIAL_INSEMINATION}>Artificial insemination</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="breedingNotes">Notes</Label>
              <Textarea id="breedingNotes" value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} rows={3} />
            </div>
          </section>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving..." : isEditing ? "Save changes" : "Record mating"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}