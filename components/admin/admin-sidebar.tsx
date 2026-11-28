"use client"

import Link from "next/link"
import {
  Activity,
  BarChart3,
  Building2,
  CreditCard,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
  UserCog,
  Headphones,
  Bell,
} from "lucide-react"
import type { AdminRole } from "@/lib/admin-auth"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { NavMain } from "@/components/nav-main"

const overview = [
  { title: "Overview", url: "/admin", icon: LayoutDashboard },
  { title: "Analytics", url: "/admin/analytics", icon: BarChart3 },
]

const customers = [
  { title: "Users", url: "/admin/users", icon: Users },
  { title: "Farms", url: "/admin/farms", icon: Building2 },
  { title: "Onboarding", url: "/admin/onboarding", icon: UserCog },
]

const business = [
  { title: "Subscriptions", url: "/admin/subscriptions", icon: CreditCard },
  { title: "Payments", url: "/admin/payments", icon: CreditCard },
]

const operations = [
  { title: "Support", url: "/admin/support", icon: Headphones },
  { title: "Notifications", url: "/admin/notifications", icon: Bell },
  { title: "Activity log", url: "/admin/activity", icon: Activity },
]

const platform = [
  { title: "Admin users", url: "/admin/admin-users", icon: ShieldCheck },
  { title: "Settings", url: "/admin/settings", icon: Settings },
]

export function AdminSidebar({ role }: { role: AdminRole }) {
  const showBusiness = role === "super_admin" || role === "platform_admin" || role === "finance_admin"
  const showPlatform = role === "super_admin" || role === "platform_admin"

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/admin">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <ShieldCheck className="size-4" />
                </span>
                <span className="grid leading-tight">
                  <span className="font-semibold">SunguraSmart</span>
                  <span className="text-xs text-muted-foreground">Administration</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="gap-2 px-2">
        <NavMain menu={overview} label="Overview" />
        <NavMain menu={customers} label="Customers" />
        {showBusiness && <NavMain menu={business} label="Business" />}
        <NavMain menu={operations} label="Support" />
        {showPlatform && <NavMain menu={platform} label="Platform" />}
      </SidebarContent>
      <SidebarFooter>
        <p className="px-3 pb-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          Role: {role.replaceAll("_", " ")}
        </p>
      </SidebarFooter>
    </Sidebar>
  )
}
