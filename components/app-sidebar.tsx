"use client"

import * as React from "react"
import {
  Baby,
  CalendarDays,
  ChartNoAxesCombined,
  ContactRound,
  HeartHandshake,
  LayoutDashboard,
  LogIn,
  Rabbit,
  Stethoscope,
  Store,
  WalletCards,
  Wheat,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar"
import {ThemeLogo} from "@/components/ui/themelogo";
import { ClerkLoaded, SignInButton, SignedIn, SignedOut } from "@clerk/nextjs";
import {Button} from "@/components/ui/button";
import Link from "next/link"
import { Separator } from "./ui/separator"
import { usePathname } from "next/navigation"


const data = {
  overview: [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  ],
  farm: [
    { title: "Rabbits", url: "/rabbits", icon: Rabbit },
    { title: "Breeding", url: "/breeding", icon: HeartHandshake },
    { title: "Litters", url: "/litters", icon: Baby },
    { title: "Schedule", url: "/schedule", icon: CalendarDays },
  ],
  operations: [
    { title: "Health", url: "/health", icon: Stethoscope },
    { title: "Feeds", url: "/feeds", icon: Wheat },
    { title: "Finances", url: "/finances", icon: WalletCards },
    { title: "Cage Cards", url: "/cagecards", icon: ContactRound },
  ],
  insights: [
    { title: "Reports", url: "/reports", icon: ChartNoAxesCombined },
  ],
  commerce: [
    { title: "Online Store", url: "/store", icon: Store },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const pathname = usePathname()
    const { openMobile } = useSidebar()

    React.useEffect(() => {
        const frame = window.requestAnimationFrame(() => {
            document
                .querySelector<HTMLElement>('[data-sidebar="content"] a[aria-current="page"]')
                ?.scrollIntoView({ block: "nearest" })
        })

        return () => window.cancelAnimationFrame(frame)
    }, [pathname, openMobile])

    return (
        <Sidebar collapsible="icon" variant="inset" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild tooltip="Sungura Smart">
                            <Link href="/" className="py-2">
                                <ThemeLogo />
                                <div className="grid flex-1 gap-0.5 text-left leading-tight">
                                    <span className="truncate font-semibold tracking-[0.08em]">SUNGURA SMART</span>
                                    <span className="truncate text-[0.68rem] text-sidebar-foreground/55">Rabbit farm manager</span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent className="gap-2 overflow-x-hidden overflow-y-auto px-2 pb-3 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <NavMain menu={data.overview} className="py-0" />
                <Separator className="mx-2 w-auto" />
                <NavMain menu={data.farm} label="Herd" />
                <NavMain menu={data.operations} label="Operations" />
                <NavMain menu={data.insights} label="Analytics" />
                <Separator className="mx-2 w-auto" />
                <NavMain menu={data.commerce} label="Sales" />
            </SidebarContent>
            <SidebarFooter>
                <ClerkLoaded>
                    <SignedIn>
                        <NavUser />
                    </SignedIn>
                    <SignedOut>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <div className="flex min-w-0 w-full">
                                    <SignInButton mode="modal" fallbackRedirectUrl="/">
                                        <Button className="h-9 w-full min-w-0 gap-2 px-2.5 text-sm group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2!">
                                            <LogIn className="h-4 w-4" />
                                            <span className="min-w-0 truncate group-data-[collapsible=icon]:hidden">Sign In / Sign Up</span>
                                        </Button>
                                    </SignInButton>
                                </div>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SignedOut>
                </ClerkLoaded>
            </SidebarFooter>
        </Sidebar>
    )
}