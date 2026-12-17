import { IconEye, IconHeart, IconMessageCircle } from "@tabler/icons-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminProject } from "@/lib/actions/admin/projects";
import { DEFAULT_PAGE_SIZE } from "@/lib/actions/admin/schemas";
import { ProjectActions } from "./project-actions";
import { ProjectEditDialog } from "./project-edit-dialog";

interface ProjectsTableProps {
  currentPage: number;
  projects: AdminProject[];
  totalCount: number;
}

export function ProjectsTable({
  projects,
  totalCount,
  currentPage,
}: ProjectsTableProps) {
  const navigate = useNavigate();
  const firstRow = (currentPage - 1) * DEFAULT_PAGE_SIZE + 1;
  const lastRow = Math.min(firstRow + projects.length - 1, totalCount);
  const goToPage = (page: number) => {
    navigate({
      to: "/dashboard",
      search: (prev) => ({ ...prev, page: String(page) }),
    });
  };
  const [editingProject, setEditingProject] = useState<AdminProject | null>(
    null
  );

  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border py-12 text-center">
        <p className="text-muted-foreground">No projects found</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Stats</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage
                        alt={project.title}
                        src={project.image_url || ""}
                      />
                      <AvatarFallback>{project.title[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <Link
                        className="font-medium hover:underline"
                        params={{ slug: project.slug }}
                        to="/project/$slug"
                      >
                        {project.title}
                      </Link>
                      <p className="text-muted-foreground max-w-[200px] truncate text-sm">
                        {project.tagline || project.description}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={project.author.avatar_url || ""} />
                      <AvatarFallback>
                        {project.author.display_name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm">
                      {project.author.display_name}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{project.category}</Badge>
                </TableCell>
                <TableCell>
                  <div className="text-muted-foreground flex items-center gap-3 text-sm">
                    <span className="flex items-center gap-1">
                      <IconEye className="h-3.5 w-3.5" />
                      {project.views_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconHeart className="h-3.5 w-3.5" />
                      {project.likes_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconMessageCircle className="h-3.5 w-3.5" />
                      {project.comments_count}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  {project.featured ? (
                    <Badge className="bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20">
                      Featured
                    </Badge>
                  ) : (
                    <Badge variant="outline">Regular</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-muted-foreground text-sm">
                    {new Date(project.created_at).toLocaleDateString()}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <ProjectActions
                    onEdit={() => setEditingProject(project)}
                    project={project}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between py-4">
        <div className="text-muted-foreground text-sm">
          {totalCount === 0
            ? "No projects"
            : `Showing ${firstRow}–${lastRow} of ${totalCount} projects`}
        </div>
        <div className="flex items-center gap-2">
          <Button
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            size="sm"
            variant="outline"
          >
            Previous
          </Button>
          <Button
            disabled={currentPage * DEFAULT_PAGE_SIZE >= totalCount}
            onClick={() => goToPage(currentPage + 1)}
            size="sm"
            variant="outline"
          >
            Next
          </Button>
        </div>
      </div>

      {editingProject ? (
        <ProjectEditDialog
          onOpenChange={(open: boolean) => !open && setEditingProject(null)}
          open={!!editingProject}
          project={editingProject}
        />
      ) : null}
    </>
  );
}
