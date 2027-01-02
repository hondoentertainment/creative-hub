export type WorkType =
  | "Writing"
  | "Music"
  | "Art"
  | "Video"
  | "Design"
  | "Website"
  | "Other";

export interface WorkLink {
  label: string;
  url: string;
}

export interface CreativeWork {
  id: string;
  title: string;
  description?: string;
  type: WorkType;
  /** The work itself, line breaks kept, for writing that is read here. */
  text?: string;
  /** Main link. Empty until one is added. */
  driveUrl: string;
  links?: WorkLink[];
  thumbnailUrl?: string;
  featured?: boolean;
  order?: number;
  tags?: string[];
  createdAt: string;
}

export interface Collection {
  id: string;
  name: string;
  workIds: string[];
}

export type SortOption = "newest" | "oldest" | "title-az" | "title-za" | "custom";
export type ViewMode = "grid" | "list";
export type WorkFilter = WorkType | "All" | "Featured" | "Needs link" | `tag:${string}` | `collection:${string}`;

export const WORK_TYPES: WorkType[] = [
  "Writing",
  "Music",
  "Art",
  "Video",
  "Design",
  "Website",
  "Other",
];
