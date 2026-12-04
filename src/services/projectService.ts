
export interface Project {
  id: string
  name: string
  createdAt: string
  lastOpened: string
  designType: string
  status: string
}

const PROJECTS_KEY = 'chip-studio-recent-projects'
const ACTIVE_PROJECT_KEY = 'chip-studio-active-project-id'

// Get all saved projects
export function getProjects(): Project[] {
  try {
    const stored = localStorage.getItem(PROJECTS_KEY)

    if (!stored) return []

    const projects = JSON.parse(stored)

    if (!Array.isArray(projects)) return []

    return projects.map((project) => ({
      id: project.id,
      name: project.name,
      createdAt: project.createdAt || project.lastOpened || new Date().toISOString(),
      lastOpened: project.lastOpened || new Date().toISOString(),
      designType: project.designType || 'VLSI Design',
      status: project.status || 'Created',
    }))
  } catch {
    console.error('Unable to load saved projects.')
    return []
  }
}

// Save or update a project
export function saveProject(project: Project): void {
  const projects = getProjects()

  const updatedProjects = [
    project,
    ...projects.filter((item) => item.id !== project.id),
  ]

  localStorage.setItem(
    PROJECTS_KEY,
    JSON.stringify(updatedProjects),
  )
}

// Find a particular project using its ID
export function getProjectById(id: string): Project | null {
  return getProjects().find((project) => project.id === id) || null
}

// Remember which project is currently open
export function setActiveProjectId(id: string | null): void {
  if (id) {
    localStorage.setItem(ACTIVE_PROJECT_KEY, id)
  } else {
    localStorage.removeItem(ACTIVE_PROJECT_KEY)
  }
}

// Restore the active project after refresh
export function getActiveProject(): Project | null {
  const activeId = localStorage.getItem(ACTIVE_PROJECT_KEY)

  if (!activeId) return null

  return getProjectById(activeId)
}
