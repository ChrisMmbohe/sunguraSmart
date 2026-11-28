/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "./ui/breadcrumb"
import React, { useState } from "react"
import Link from "next/link"
import { ModeToggle } from "./ui/modetoggle"
import { usePathname } from "next/navigation"



export function SiteHeader() {
   const pathname = usePathname();
  
    // Split the path into segments and create breadcrumb items
    const pathSegments = pathname.split("/").filter((segment) => segment !== "");
  
    // Format segment for display
    const formatSegment = (segment: string) => {
      return segment
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
    };
  
    // Generate path for each segment
    const getPathToSegment = (index: number) => {
      return "/" + pathSegments.slice(0, index + 1).join("/");
    };
  
    const [activeInput, setActiveInput] = useState("");
  
    //const [activeTab, setActiveTab] = useState("tab1"); // State to manage active tab
    const handleFocus = (inputId: string) => {
      setActiveInput(inputId);
    };
    const handleBlur = () => {
      setActiveInput("");
    };
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 rounded-tl-xl border-b border-border/70 bg-background/95 px-2 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-1 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap">
                {pathSegments.map((segment, index) => (
                  <React.Fragment key={index}>
                    {index > 0 && <BreadcrumbSeparator />}
                    <BreadcrumbItem className={index < pathSegments.length - 1 ? "hidden sm:block" : "min-w-0"}>
                      {index === pathSegments.length - 1 ? (
                        <BreadcrumbPage className="max-w-44 truncate text-sm font-semibold sm:max-w-none">
                          {formatSegment(segment)}
                        </BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild>
                          <Link href={getPathToSegment(index)}>
                            {formatSegment(segment)}
                          </Link>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </React.Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="ml-auto flex items-center px-4 gap-2">
            <ModeToggle />
          </div>
        </header>
  )
}
