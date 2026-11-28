import { CircleAlert } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

export function NotConfigured({ title, description }: { title: string; description: string }) {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6"><p className="eyebrow">Platform operations</p><h1 className="mt-2 text-3xl font-semibold">{title}</h1></header>
      <Card><CardContent className="flex gap-3 py-8"><CircleAlert className="mt-0.5 size-5 text-amber-600" /><div><p className="font-medium">Not configured</p><p className="mt-1 text-sm text-muted-foreground">{description}</p></div></CardContent></Card>
    </main>
  )
}
