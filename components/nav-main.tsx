"use client";

import { ChevronRight, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";

type BaseMenuItem = {
  title: string
  url: string
  isActive?: boolean
  items?: { title: string; url: string }[]
}

type IconMenuItem = BaseMenuItem & { icon: LucideIcon; emoji?: never }
type EmojiMenuItem = BaseMenuItem & { emoji: string; icon?: never }
type MenuItem = IconMenuItem | EmojiMenuItem

function ItemIcon({ item }: { item: MenuItem }) {
  return "icon" in item && item.icon ? (
    <item.icon />
  ) : (
    <span aria-hidden="true" className="text-base leading-none">
      {(item as EmojiMenuItem).emoji}
    </span>
  )
}

export function NavMain({
  menu = [],
  items,
  label,
  className,
}: {
  menu?: MenuItem[]
  items?: MenuItem[]
  label?: string
  className?: string
}) {
  const pathname = usePathname();
  const resolvedMenu = items ?? menu;

  return (
    <SidebarGroup className={cn("px-1", className)}>
      {label && (
        <SidebarGroupLabel className="mb-1 px-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">
          {label}
        </SidebarGroupLabel>
      )}
      <SidebarMenu>
        {resolvedMenu.map((item) => {
          const isActive =
            item.url === "/"
              ? pathname === item.url
              : pathname === item.url || pathname.startsWith(`${item.url}/`);
          const isCollapsible = Boolean(item.items?.length);

          if (!isCollapsible) {
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  tooltip={item.title}
                  className={cn(
                    "h-9 rounded-lg px-2.5 text-[0.875rem] text-sidebar-foreground/75 transition-colors",
                    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    "data-[active=true]:bg-primary/10 data-[active=true]:font-medium data-[active=true]:text-primary",
                    "dark:data-[active=true]:bg-primary/15"
                  )}
                >
                  <Link href={item.url} aria-current={isActive ? "page" : undefined}>
                    <ItemIcon item={item} />
                    <span className="truncate">{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          }

          const isCurrentPathInSubMenu =
            pathname === item.url || pathname.startsWith(item.url + "/");

          return (
            <Collapsible key={item.title} open={isCurrentPathInSubMenu} defaultOpen={isCurrentPathInSubMenu}>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip={item.title}
                  className="transition-all duration-300 rounded-xl hover:bg-muted hover:shadow-lg"
                >
                  <CollapsibleTrigger asChild>
                    <div className="flex w-full items-center">
                      <ItemIcon item={item} />
                      <span>{item.title}</span>
                      <ChevronRight className="ml-auto size-4 transition-transform group-data-[state=open]:rotate-90" />
                    </div>
                  </CollapsibleTrigger>
                </SidebarMenuButton>

                <CollapsibleContent>
                  <SidebarMenuSub>
                    {item.items?.map((subItem) => (
                      <SidebarMenuSubItem key={subItem.title}>
                        <SidebarMenuSubButton asChild isActive={subItem.url === pathname}>
                          <Link href={subItem.url}>
                            <span>{subItem.title}</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
