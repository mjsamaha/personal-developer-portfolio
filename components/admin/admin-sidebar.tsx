"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  Briefcase,
  Cpu,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Tags,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

type NavItem = { title: string; href: string; icon: LucideIcon };

const items: NavItem[] = [{ title: "Dashboard", href: "/admin", icon: LayoutDashboard }];

const portfolioItems: NavItem[] = [
  { title: "Profile", href: "/admin/portfolio/profile", icon: UserRound },
  { title: "Experience", href: "/admin/portfolio/experience", icon: Briefcase },
  { title: "Education", href: "/admin/portfolio/education", icon: GraduationCap },
  { title: "Skills", href: "/admin/portfolio/skills", icon: Wrench },
  { title: "Certifications", href: "/admin/portfolio/certifications", icon: Award },
];

const projectItems: NavItem[] = [
  { title: "Projects", href: "/admin/projects", icon: FolderKanban },
  { title: "Categories", href: "/admin/projects/categories", icon: Tags },
  { title: "Technologies", href: "/admin/projects/technologies", icon: Cpu },
];

function NavGroup({
  label,
  items: groupItems,
  pathname,
}: {
  label?: string;
  items: NavItem[];
  pathname: string;
}) {
  // The most specific entry wins, so /admin/projects/categories does not also light up Projects.
  const activeHref = groupItems
    .filter((item) =>
      item.href === "/admin"
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <SidebarGroup>
      {label ? <SidebarGroupLabel>{label}</SidebarGroupLabel> : null}
      <SidebarGroupContent>
        <SidebarMenu>
          {groupItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                className="min-h-10"
                isActive={item.href === activeHref}
                render={<Link href={item.href} />}
              >
                <item.icon className="text-sidebar-primary" aria-hidden="true" />
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-3">
        <span className="text-base font-semibold tracking-tight">Admin</span>
      </SidebarHeader>
      <SidebarContent>
        <NavGroup items={items} pathname={pathname} />
        <NavGroup label="Portfolio" items={portfolioItems} pathname={pathname} />
        <NavGroup label="Projects" items={projectItems} pathname={pathname} />
      </SidebarContent>
    </Sidebar>
  );
}
