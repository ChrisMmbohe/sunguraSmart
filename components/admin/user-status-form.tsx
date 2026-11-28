"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { setUserAccountStatus } from "@/app/admin/users/actions"

export function UserStatusForm({
  clerkId,
  status,
}: {
  clerkId: string
  status: "active" | "suspended"
}) {
  const [reason, setReason] = useState("")
  const [pending, startTransition] = useTransition()

  function submit() {
    startTransition(async () => {
      const result = await setUserAccountStatus(
        clerkId,
        status === "suspended" ? "active" : "suspended",
        reason
      )
      if (result.success) toast.success(status === "suspended" ? "Account reactivated." : "Account suspended.")
      else toast.error(result.error)
    })
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="Reason for this account action"
        rows={3}
      />
      <Button
        type="button"
        variant={status === "suspended" ? "default" : "destructive"}
        disabled={pending}
        onClick={submit}
      >
        {pending ? "Saving..." : status === "suspended" ? "Reactivate account" : "Suspend account"}
      </Button>
    </div>
  )
}
