export type ProjectStage = "planned" | "in-progress" | "released" | "archived";

const LABELS: Record<ProjectStage, string> = {
  planned: "Planned",
  "in-progress": "In progress",
  released: "Released",
  archived: "Archived",
};

// The development stage is descriptive and separate from the publishing status, which visitors
// never see. It is always text, so it never relies on color alone.
export function StageLabel({ stage }: { stage: ProjectStage }) {
  return (
    <span>
      <span className="sr-only">Stage: </span>
      {LABELS[stage]}
    </span>
  );
}
