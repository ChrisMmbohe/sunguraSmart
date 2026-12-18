"use client";

interface NavWorkspacesProps {
  workspaces: Array<{ name: string; emoji?: string; pages?: Array<{ name: string; url: string; emoji?: string }> }>;
}

export function NavWorkspaces({ workspaces }: NavWorkspacesProps) {
  void workspaces;
  return null;
}
