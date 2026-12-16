"use client"

import * as React from "react"
import { useTransition } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { deleteRabbit } from "@/app/rabbits/actions"
import type { RabbitTableData } from "@/app/rabbits/types"
import { RabbitAvatar } from "@/components/rabbits/rabbit-avatar"

export function DeleteRabbitDialog({
  open,
  onOpenChange,
  rabbit,
  onDeleted,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  rabbit: RabbitTableData | null
  onDeleted: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (open) setError(null)
  }, [open])

  function handleConfirm() {
    if (!rabbit) return
    setError(null)
    startTransition(async () => {
      const result = await deleteRabbit(rabbit.id)
      if (result.success) {
        onDeleted()
        onOpenChange(false)
      } else {
        setError(result.error ?? "Could not delete this rabbit.")
      }
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            {rabbit && (
              <RabbitAvatar
                imageUrl={rabbit.imageUrl}
                name={rabbit.name}
                tagNumber={rabbit.tagNumber}
                className="size-11"
              />
            )}
            <div>
              <AlertDialogTitle>Delete this rabbit?</AlertDialogTitle>
              <AlertDialogDescription>
                {rabbit
                  ? `This permanently removes ${rabbit.name || rabbit.tagNumber} and cannot be undone. Weight logs and health records tied to this rabbit will remain, orphaned.`
                  : ""}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault()
              handleConfirm()
            }}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
