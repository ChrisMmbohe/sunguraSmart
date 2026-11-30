"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

export function RabbitAvatar({
  imageUrl,
  name,
  tagNumber,
  className,
}: {
  imageUrl?: string
  name?: string
  tagNumber: string
  className?: string
}) {
  const label = name || `Rabbit ${tagNumber}`
  const initials = label
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()

  return (
    <Avatar className={cn("border border-border", className)}>
      {imageUrl && (
        <AvatarImage
          src={imageUrl}
          alt={`${label} rabbit`}
          className="object-cover"
        />
      )}
      <AvatarFallback className="bg-muted font-mono text-xs font-semibold text-primary">
        {initials || "R"}
      </AvatarFallback>
    </Avatar>
  )
}
