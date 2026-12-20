import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export const PROJECT_MEMORY_CATEGORIES = [
  "decision",
  "requirement",
  "progress",
  "todo",
  "reference"
] as const;

export type ProjectMemoryCategory = typeof PROJECT_MEMORY_CATEGORIES[number];

export interface ProjectMemoryEntry {
  id: string;
  ownerId: string;
  projectId: string;
  category: ProjectMemoryCategory;
  content: string;
  createdAt: number;
}

interface MemoryFile {
  version: 1;
  entries: ProjectMemoryEntry[];
}

const MAX_ENTRIES_PER_PROJECT = 100;
const MAX_CONTENT_LENGTH = 2000;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const validIdentity = (value: string) =>
  typeof value === "string" && /^[a-zA-Z0-9:_-]{1,100}$/.test(value);

const isCategory = (value: unknown): value is ProjectMemoryCategory =>
  typeof value === "string" &&
  PROJECT_MEMORY_CATEGORIES.includes(value as ProjectMemoryCategory);

/**
 * Small durable memory store for project-scoped notes.
 *
 * The caller must supply a stable, authenticated ownerId. Socket IDs and
 * other temporary session identifiers must never be used as owner identity.
 * This store is local-server persistence, not a distributed database.
 */
export class ProjectMemoryStore {
  private entries: ProjectMemoryEntry[] = [];
  private writeChain: Promise<void> = Promise.resolve();
  private loaded = false;

  constructor(private readonly filePath: string) {
    if (!filePath.trim()) throw new Error("A memory file path is required.");
  }

  async load(): Promise<void> {
    if (this.loaded) return;
    try {
      const raw = await readFile(this.filePath);
      if (raw.byteLength > MAX_FILE_BYTES) throw new Error("Project memory file exceeds the size limit.");
      const parsed = JSON.parse(raw.toString("utf8")) as Partial<MemoryFile>;
      if (parsed.version !== 1 || !Array.isArray(parsed.entries)) {
        throw new Error("Project memory file has an unsupported format.");
      }
      this.entries = parsed.entries.filter((entry): entry is ProjectMemoryEntry =>
        Boolean(entry) &&
        typeof entry.id === "string" &&
        validIdentity(entry.ownerId) &&
        validIdentity(entry.projectId) &&
        isCategory(entry.category) &&
        typeof entry.content === "string" &&
        entry.content.length > 0 &&
        entry.content.length <= MAX_CONTENT_LENGTH &&
        Number.isSafeInteger(entry.createdAt) &&
        entry.createdAt >= 0
      ).slice(-MAX_ENTRIES_PER_PROJECT * 1000);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      this.entries = [];
    }
    this.loaded = true;
  }

  async add(
    ownerId: string,
    projectId: string,
    category: ProjectMemoryCategory,
    content: string
  ): Promise<ProjectMemoryEntry> {
    await this.load();
    if (!validIdentity(ownerId) || !validIdentity(projectId)) {
      throw new Error("A stable owner ID and project ID are required.");
    }
    if (!isCategory(category)) throw new Error("Unsupported project memory category.");
    const cleanContent = typeof content === "string" ? content.trim() : "";
    if (!cleanContent || cleanContent.length > MAX_CONTENT_LENGTH) {
      throw new Error("Memory content must contain 1–2,000 characters.");
    }

    const entry: ProjectMemoryEntry = {
      id: randomUUID(),
      ownerId,
      projectId,
      category,
      content: cleanContent,
      createdAt: Date.now()
    };
    const projectEntries = this.entries.filter(item =>
      item.ownerId === ownerId && item.projectId === projectId
    );
    if (projectEntries.length >= MAX_ENTRIES_PER_PROJECT) {
      const oldest = projectEntries[0];
      this.entries = this.entries.filter(item => item.id !== oldest.id);
    }
    this.entries.push(entry);
    await this.persist();
    return { ...entry };
  }

  async list(ownerId: string, projectId: string): Promise<ProjectMemoryEntry[]> {
    await this.load();
    if (!validIdentity(ownerId) || !validIdentity(projectId)) return [];
    return this.entries
      .filter(item => item.ownerId === ownerId && item.projectId === projectId)
      .map(item => ({ ...item }));
  }

  async delete(ownerId: string, projectId: string, entryId: string): Promise<boolean> {
    await this.load();
    if (!validIdentity(ownerId) || !validIdentity(projectId) || !entryId) return false;
    const before = this.entries.length;
    this.entries = this.entries.filter(item =>
      !(item.ownerId === ownerId && item.projectId === projectId && item.id === entryId)
    );
    if (this.entries.length === before) return false;
    await this.persist();
    return true;
  }

  private async persist(): Promise<void> {
    const snapshot: MemoryFile = { version: 1, entries: this.entries };
    const operation = this.writeChain.then(async () => {
      const data = JSON.stringify(snapshot);
      if (Buffer.byteLength(data, "utf8") > MAX_FILE_BYTES) {
        throw new Error("Project memory storage limit reached.");
      }
      await mkdir(dirname(this.filePath), { recursive: true });
      const temporaryPath = this.filePath + ".tmp";
      await writeFile(temporaryPath, data, { encoding: "utf8", mode: 0o600 });
      await rename(temporaryPath, this.filePath);
    });
    this.writeChain = operation.catch(() => undefined);
    await operation;
  }
}
