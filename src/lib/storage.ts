import { AtelierProject, BookmarkedVideo } from '../types';

const STORAGE_KEY = 'atelier_projects';
const ACTIVE_PROJECT_KEY = 'atelier_active_project_id';

export function loadProjects(): AtelierProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Error loading projects from localStorage:', error);
    return [];
  }
}

export function saveProjects(projects: AtelierProject[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (error) {
    console.error('Error saving projects to localStorage:', error);
  }
}

export function getActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function setActiveProjectId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_PROJECT_KEY, id);
  } catch (error) {
    console.error('Error setting active project id:', error);
  }
}

export function createNewProject(title?: string): AtelierProject {
  const newProject: AtelierProject = {
    id: 'proj_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
    title: title?.trim() || `Design Concept ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    images: [],
    fabricNotes: '',
    analysis: null,
    bookmarkedVideos: [],
    tags: ['Haute Couture', 'WIP'],
  };

  const projects = loadProjects();
  projects.unshift(newProject);
  saveProjects(projects);
  setActiveProjectId(newProject.id);
  return newProject;
}

export function updateProjectInStorage(updated: AtelierProject): void {
  const projects = loadProjects();
  const index = projects.findIndex((p) => p.id === updated.id);
  const toSave = { ...updated, updatedAt: new Date().toISOString() };
  if (index >= 0) {
    projects[index] = toSave;
  } else {
    projects.unshift(toSave);
  }
  saveProjects(projects);
}

export function deleteProjectFromStorage(id: string): AtelierProject[] {
  const projects = loadProjects().filter((p) => p.id !== id);
  saveProjects(projects);
  if (getActiveProjectId() === id) {
    if (projects.length > 0) {
      setActiveProjectId(projects[0].id);
    } else {
      try {
        localStorage.removeItem(ACTIVE_PROJECT_KEY);
      } catch {}
    }
  }
  return projects;
}

export function toggleBookmarkInStorage(
  projectId: string,
  video: BookmarkedVideo
): { project: AtelierProject | null; isBookmarked: boolean } {
  const projects = loadProjects();
  const project = projects.find((p) => p.id === projectId);
  if (!project) return { project: null, isBookmarked: false };

  const existsIndex = project.bookmarkedVideos.findIndex((b) => b.id === video.id);
  let isBookmarked = false;

  if (existsIndex >= 0) {
    project.bookmarkedVideos.splice(existsIndex, 1);
    isBookmarked = false;
  } else {
    project.bookmarkedVideos.unshift({
      ...video,
      savedAt: new Date().toISOString(),
      projectId,
    });
    isBookmarked = true;
  }

  project.updatedAt = new Date().toISOString();
  saveProjects(projects);
  return { project, isBookmarked };
}

export function exportProjectsJson(): string {
  const projects = loadProjects();
  return JSON.stringify(projects, null, 2);
}

export function importProjectsJson(jsonStr: string): AtelierProject[] {
  const parsed = JSON.parse(jsonStr);
  if (!Array.isArray(parsed)) {
    throw new Error('Imported JSON is not an array of projects');
  }

  const imported = parsed.map((value, index) => {
    if (!value || typeof value !== 'object') {
      throw new Error(`Project ${index + 1} is not a valid object`);
    }

    const project = value as Partial<AtelierProject>;
    if (typeof project.id !== 'string' || !project.id.trim()) {
      throw new Error(`Project ${index + 1} has no valid id`);
    }
    if (typeof project.title !== 'string' || !project.title.trim()) {
      throw new Error(`Project ${index + 1} has no valid title`);
    }

    return {
      ...project,
      title: project.title,
      id: project.id,
      createdAt: typeof project.createdAt === 'string' ? project.createdAt : new Date().toISOString(),
      updatedAt: typeof project.updatedAt === 'string' ? project.updatedAt : new Date().toISOString(),
      images: Array.isArray(project.images) ? project.images : [],
      fabricNotes: typeof project.fabricNotes === 'string' ? project.fabricNotes : '',
      analysis: project.analysis && typeof project.analysis === 'object' ? project.analysis : null,
      bookmarkedVideos: Array.isArray(project.bookmarkedVideos) ? project.bookmarkedVideos : [],
      tags: Array.isArray(project.tags)
        ? project.tags.filter((tag): tag is string => typeof tag === 'string')
        : [],
    } as AtelierProject;
  });

  const ids = new Set<string>();
  imported.forEach((project) => {
    if (ids.has(project.id)) {
      throw new Error(`Duplicate project id "${project.id}"`);
    }
    ids.add(project.id);
  });

  saveProjects(imported);
  if (imported.length > 0) {
    setActiveProjectId(imported[0].id);
  }
  return imported;
}

const SEARCH_HISTORY_KEY = 'atelier_recent_searches';
const MAX_RECENT_SEARCHES = 5;

export function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(trimmed);
      if (unique.length >= MAX_RECENT_SEARCHES) break;
    }
    return unique;
  } catch (error) {
    console.error('Error loading recent searches from localStorage:', error);
    return [];
  }
}

export function addRecentSearch(query: string): string[] {
  const trimmed = query.trim();
  const current = loadRecentSearches();
  if (!trimmed) return current;

  const normalized = trimmed.toLowerCase();
  const updated = [
    trimmed,
    ...current.filter((item) => item.toLowerCase() !== normalized),
  ].slice(0, MAX_RECENT_SEARCHES);

  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Error saving recent searches to localStorage:', error);
  }
  return updated;
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  } catch (error) {
    console.error('Error clearing recent searches from localStorage:', error);
  }
}

