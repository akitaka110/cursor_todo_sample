import { ProjectBoard } from "@/components/ProjectBoard";

type PageProps = { params: Promise<{ projectId: string }> };

export default async function ProjectPage({ params }: PageProps) {
  const { projectId } = await params;
  return <ProjectBoard projectId={projectId} />;
}
