
export interface Project {
  id: string
  name: string
  createdAt: string
  lastOpened: string
  designType: string
  status: string
}

// Data saved for each individual project
export interface ProjectWorkspaceData {
  projectId: string
  updatedAt: string
  designState: Record<string, unknown>
}

// Uploaded files saved for each project
export interface ProjectFile {
  id: string
  projectId: string
  name: string
  circuitId?: string
  type: string
  size: number
  lastModified: number
  uploadedAt: string
  content: Blob
}

const PROJECTS_KEY = 'chip-studio-recent-projects'
const ACTIVE_PROJECT_KEY = 'chip-studio-active-project-id'

const DATABASE_NAME = 'chip-replacement-studio'
const DATABASE_VERSION = 1

// --------------------------------------------------
// EXISTING PROJECT METADATA STORAGE
// --------------------------------------------------

export function getProjects(): Project[] {
  try {
    const stored = localStorage.getItem(PROJECTS_KEY)

    if (!stored) return []

    const projects = JSON.parse(stored)

    if (!Array.isArray(projects)) return []

    return projects.map((project) => ({
      id: project.id,
      name: project.name,
      createdAt:
        project.createdAt ||
        project.lastOpened ||
        new Date().toISOString(),
      lastOpened: project.lastOpened || new Date().toISOString(),
      designType: project.designType || 'VLSI Design',
      status: project.status || 'Created',
    }))
  } catch {
    console.error('Unable to load saved projects.')
    return []
  }
}

export function saveProject(project: Project): void {
  const projects = getProjects()

  const updatedProjects = [
    project,
    ...projects.filter((item) => item.id !== project.id),
  ]

  localStorage.setItem(
    PROJECTS_KEY,
    JSON.stringify(updatedProjects)
  )
}

export function getProjectById(id: string): Project | null {
  return getProjects().find((project) => project.id === id) || null
}

export function setActiveProjectId(id: string | null): void {
  if (id) {
    localStorage.setItem(ACTIVE_PROJECT_KEY, id)
  } else {
    localStorage.removeItem(ACTIVE_PROJECT_KEY)
  }
}

export function getActiveProject(): Project | null {
  const activeId = localStorage.getItem(ACTIVE_PROJECT_KEY)

  if (!activeId) return null

  return getProjectById(activeId)
}

// --------------------------------------------------
// INDEXEDDB DATABASE
// --------------------------------------------------

let databasePromise: Promise<IDBDatabase> | null = null

function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise

  databasePromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB is not supported by this browser.'))
      databasePromise = null
      return
    }

    const request = window.indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    )

    request.onupgradeneeded = () => {
      const database = request.result

      if (!database.objectStoreNames.contains('workspaceData')) {
        database.createObjectStore('workspaceData', {
          keyPath: 'projectId',
        })
      }

      if (!database.objectStoreNames.contains('projectFiles')) {
        const fileStore = database.createObjectStore('projectFiles', {
          keyPath: 'id',
        })

        fileStore.createIndex('projectId', 'projectId', {
          unique: false,
        })
      }
    }

    request.onsuccess = () => {
      resolve(request.result)
    }

    request.onerror = () => {
      databasePromise = null
      reject(request.error || new Error('Unable to open project database.'))
    }

    request.onblocked = () => {
      databasePromise = null
      reject(new Error('Project database upgrade is blocked. Close other application tabs and try again.'))
    }
  })

  return databasePromise
}

function waitForTransaction(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()

    transaction.onerror = () => {
      reject(transaction.error || new Error('Database transaction failed.'))
    }

    transaction.onabort = () => {
      reject(transaction.error || new Error('Database transaction was cancelled.'))
    }
  })
}

function waitForRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)

    request.onerror = () => {
      reject(request.error || new Error('Database request failed.'))
    }
  })
}

// --------------------------------------------------
// PROJECT DESIGN DATA
// --------------------------------------------------

export async function saveProjectWorkspaceData(
  projectId: string,
  designState: Record<string, unknown>
): Promise<void> {
  const database = await openDatabase()

  const transaction = database.transaction(
    'workspaceData',
    'readwrite'
  )

  const transactionDone = waitForTransaction(transaction)

  transaction.objectStore('workspaceData').put({
    projectId,
    updatedAt: new Date().toISOString(),
    designState,
  } satisfies ProjectWorkspaceData)

  await transactionDone
}

export async function getProjectWorkspaceData(
  projectId: string
): Promise<ProjectWorkspaceData | null> {
  const database = await openDatabase()

  const transaction = database.transaction(
    'workspaceData',
    'readonly'
  )

  const transactionDone = waitForTransaction(transaction)

  const result = await waitForRequest(
    transaction.objectStore('workspaceData').get(projectId)
  )

  await transactionDone

  return result || null
}

// --------------------------------------------------
// UPLOADED PROJECT FILES
// --------------------------------------------------

export async function saveProjectFile(
  projectId: string,
  file: File,
  circuitId?: string,
): Promise<ProjectFile> {
  const database = await openDatabase()

  const savedFile: ProjectFile = {
    id: crypto.randomUUID(),
    projectId,
    name: file.name,
    circuitId,
    type: file.type || 'application/octet-stream',
    size: file.size,
    lastModified: file.lastModified,
    uploadedAt: new Date().toISOString(),
    content: file,
  }

  const transaction = database.transaction(
    'projectFiles',
    'readwrite'
  )

  const transactionDone = waitForTransaction(transaction)

  transaction.objectStore('projectFiles').put(savedFile)

  await transactionDone

  return savedFile
}

export async function setProjectFileCircuitId(
  fileId: string,
  circuitId: string,
): Promise<ProjectFile> {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction('projectFiles', 'readwrite')
    const store = transaction.objectStore('projectFiles')
    let updatedFile: ProjectFile | null = null

    const request = store.get(fileId)
    request.onsuccess = () => {
      const file = request.result as ProjectFile | undefined
      if (!file) {
        transaction.abort()
        reject(new Error('The saved project file could not be found.'))
        return
      }

      updatedFile = { ...file, circuitId }
      store.put(updatedFile)
    }

    request.onerror = () => {
      reject(request.error || new Error('Unable to read the saved project file.'))
    }

    transaction.oncomplete = () => {
      if (updatedFile) resolve(updatedFile)
      else reject(new Error('The project file circuit ID was not saved.'))
    }

    transaction.onerror = () => {
      reject(transaction.error || new Error('Unable to update the saved project file.'))
    }

    transaction.onabort = () => {
      reject(transaction.error || new Error('The project file update was cancelled.'))
    }
  })
}

export async function getProjectFiles(
  projectId: string
): Promise<ProjectFile[]> {
  const database = await openDatabase()

  const transaction = database.transaction(
    'projectFiles',
    'readonly'
  )

  const transactionDone = waitForTransaction(transaction)

  const result = await waitForRequest(
    transaction
      .objectStore('projectFiles')
      .index('projectId')
      .getAll(projectId)
  )

  await transactionDone

  return result
}

export async function getProjectFileContent(
  fileId: string
): Promise<Blob | null> {
  const database = await openDatabase()

  const transaction = database.transaction(
    'projectFiles',
    'readonly'
  )

  const transactionDone = waitForTransaction(transaction)

  const result = await waitForRequest(
    transaction.objectStore('projectFiles').get(fileId)
  )

  await transactionDone

  return result?.content || null
}

export async function getProjectFile(
  fileId: string
): Promise<ProjectFile | null> {
  const database = await openDatabase()
  const transaction = database.transaction('projectFiles', 'readonly')
  const transactionDone = waitForTransaction(transaction)
  const result = await waitForRequest(
    transaction.objectStore('projectFiles').get(fileId)
  )

  await transactionDone
  return result || null
}

export async function restoreProjectFile(file: ProjectFile): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction('projectFiles', 'readwrite')
  const transactionDone = waitForTransaction(transaction)

  transaction.objectStore('projectFiles').put(file)
  await transactionDone
}

export async function deleteProjectFile(
  fileId: string
): Promise<void> {
  const database = await openDatabase()

  const transaction = database.transaction(
    'projectFiles',
    'readwrite'
  )

  const transactionDone = waitForTransaction(transaction)

  transaction.objectStore('projectFiles').delete(fileId)

  await transactionDone
}

// --------------------------------------------------
// DELETE PROJECT DESIGN DATA
// --------------------------------------------------

export async function deleteProjectWorkspaceData(
  projectId: string
): Promise<void> {
  const database = await openDatabase()

  const transaction = database.transaction(
    ['workspaceData', 'projectFiles'],
    'readwrite'
  )

  const transactionDone = waitForTransaction(transaction)

  transaction.objectStore('workspaceData').delete(projectId)

  const fileStore = transaction.objectStore('projectFiles')
  const fileIndex = fileStore.index('projectId')

  const fileIds = await waitForRequest(
    fileIndex.getAllKeys(projectId)
  )

  fileIds.forEach((id) => {
    fileStore.delete(id)
  })

  await transactionDone
}
