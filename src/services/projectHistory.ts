export interface ProjectHistoryAction {
  projectId: string
  label: string
  undo: () => Promise<void>
  redo: () => Promise<void>
}
