import type { TaskStatus } from "@/lib/task-status";

export type BoardMember = { id: string; name: string };

export type BoardTask = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  sortOrder: number;
  dueDate: string | null;
  assigneeId: string | null;
  assignee: { id: string; name: string } | null;
};

export type ColumnState = Record<TaskStatus, string[]>;
