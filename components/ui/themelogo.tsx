"use client"

import Image from "next/image"

export function ThemeLogo() {
  return (
    <div className="flex aspect-square size-8 items-center justify-center rounded-lg">
      <Image
        src="/2bgrmvd.png"
        alt="Sungura Smart"
        width={80}
        height={80}
        className="size-15 rounded-lg object-cover dark:hidden"
      />
      <Image
        src="/1bgrmvd.png"
        alt="Sungura Smart"
        width={80}
        height={80}
        className="hidden size-15 rounded-lg object-cover dark:block"
      />
    </div>
  )
}