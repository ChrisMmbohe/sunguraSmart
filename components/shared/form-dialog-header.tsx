import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function FormDialogHeader({
  section,
  title,
  description,
}: {
  section: string
  title: string
  description: string
}) {
  return (
    <DialogHeader className="space-y-1.5 border-b border-border/70 pb-4 text-left">
      <p className="eyebrow">{section}</p>
      <DialogTitle className="font-display text-xl font-semibold tracking-tight">
        {title}
      </DialogTitle>
      <DialogDescription className="max-w-xl leading-5">
        {description}
      </DialogDescription>
    </DialogHeader>
  )
}
