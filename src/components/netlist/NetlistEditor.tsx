
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'

import {
  Upload,
  FileCode2,
  Trash2,
  FileText,
  Loader2,
} from 'lucide-react'

import {
  getProjectFiles,
  getProjectFile,
  getProjectFileContent,
  saveProjectFile,
  restoreProjectFile,
  setProjectFileCircuitId,
  deleteProjectFile,
  type ProjectFile,
} from '../../services/projectStorage'
import type { ProjectHistoryAction } from '../../services/projectHistory'
import { logExecutionEvent } from '../../services/executionLog'
import {
  getApiErrorResponse,
  getApiErrorStatus,
  getApiErrorMessage,
  getCircuitInfo,
  uploadCircuit,
} from '../../services/api'

interface NetlistEditorProps {
  projectId: string
  activeCircuitId: string | null
  activeCircuitFilename: string | null
  onHistoryAction: (action: ProjectHistoryAction) => void
  historyBusy: boolean
  onCircuitSelected: (
    circuitId: string | null,
    filename?: string | null,
  ) => void
}

const acceptedExtensions = [
  '.bench',
  '.v', '.sv', '.vh', '.vhd', '.vhdl',
  '.edf', '.net', '.blif', '.txt',
]
const maxCircuitFileSize = 10 * 1024 * 1024
const backendCircuitExtensions = new Set(['.bench', '.v', '.sv'])

function isVerilogTextFile(filename: string): boolean {
  return filename.toLowerCase().endsWith('.v.txt')
}

function getBackendUploadFile(file: File): File {
  if (!isVerilogTextFile(file.name)) return file

  return new File(
    [file],
    file.name.slice(0, -'.txt'.length),
    { type: 'text/x-verilog' },
  )
}

function isBenchFormattedText(contents: string): boolean {
  const statements = contents
    .split(/\r?\n/)
    .map((line) => line.split('#', 1)[0].trim())
    .filter(Boolean)

  return statements.some((line) => /^INPUT\s*\(/i.test(line)) &&
    statements.some((line) => /^OUTPUT\s*\(/i.test(line)) &&
    statements.some((line) => /^[A-Za-z0-9_$]+\s*=\s*[A-Za-z0-9_$]+\s*\(/.test(line))
}

function NetlistEditor({
  projectId,
  activeCircuitId,
  activeCircuitFilename,
  onHistoryAction,
  historyBusy,
  onCircuitSelected,
}: NetlistEditorProps) {
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null)
  const [sourceCode, setSourceCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const selectionRequest = useRef(0)

  // Notify the Project Workspace sidebar about file changes.
  function notifyWorkspace() {
    window.dispatchEvent(new Event('project-files-updated'))
  }

  function notifyWorkspaceAfterHistory() {
    notifyWorkspace()
    window.dispatchEvent(new Event('project-files-history-updated'))
  }

  function recordFileAddition(
    file: ProjectFile,
    previousSelection: { id: string | null; filename: string | null },
    nextSelection: { id: string | null; filename: string | null },
  ) {
    const selectionChanged =
      previousSelection.id !== nextSelection.id ||
      previousSelection.filename !== nextSelection.filename

    onHistoryAction({
      projectId,
      label: `Add ${file.name}`,
      undo: async () => {
        await deleteProjectFile(file.id)
        notifyWorkspaceAfterHistory()
        if (selectionChanged) {
          onCircuitSelected(previousSelection.id, previousSelection.filename)
        }
      },
      redo: async () => {
        await restoreProjectFile(file)
        notifyWorkspaceAfterHistory()
        if (selectionChanged) {
          onCircuitSelected(nextSelection.id, nextSelection.filename)
        }
      },
    })
  }

  function recordFileUpdate(
    previousFile: ProjectFile,
    updatedFile: ProjectFile,
    previousSelection: { id: string | null; filename: string | null },
    nextSelection: { id: string | null; filename: string | null },
  ) {
    const selectionChanged =
      previousSelection.id !== nextSelection.id ||
      previousSelection.filename !== nextSelection.filename

    onHistoryAction({
      projectId,
      label: `Prepare ${updatedFile.name} for analysis`,
      undo: async () => {
        await restoreProjectFile(previousFile)
        notifyWorkspaceAfterHistory()
        if (selectionChanged) {
          onCircuitSelected(previousSelection.id, previousSelection.filename)
        }
      },
      redo: async () => {
        await restoreProjectFile(updatedFile)
        notifyWorkspaceAfterHistory()
        if (selectionChanged) {
          onCircuitSelected(nextSelection.id, nextSelection.filename)
        }
      },
    })
  }

  async function loadFiles(restoreCircuit = false): Promise<ProjectFile[]> {
    try {
      setLoading(true)
      setError('')

      const savedFiles = await getProjectFiles(projectId)
      setFiles(savedFiles)

      const stillExists = selectedFile
        ? savedFiles.find(
          (file) => file.id === selectedFile.id
        )
        : undefined

      const nextSelectedFile =
        stillExists ||
        savedFiles.find((file) => file.circuitId) ||
        savedFiles[0] ||
        null

      setSelectedFile(nextSelectedFile)
      if (restoreCircuit) {
        if (nextSelectedFile) {
          void handleFileSelection(nextSelectedFile)
        } else {
          onCircuitSelected(null, null)
        }
      }
      return savedFiles
    } catch {
      setError('Unable to load project files.')
      return []
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setFiles([])
    setSelectedFile(null)
    setSourceCode('')
    setError('')
    setSuccess('')
    setLoading(true)
    onCircuitSelected(null)

    void loadFiles(true)

    function handleProjectFilesUpdated() {
      void loadFiles()
    }

    window.addEventListener(
      'project-files-history-updated',
      handleProjectFilesUpdated,
    )

    // Reload when the active project changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => {
      window.removeEventListener(
        'project-files-history-updated',
        handleProjectFilesUpdated,
      )
    }
  }, [projectId])

  // Load selected file contents.
  useEffect(() => {
    let cancelled = false

    async function loadSelectedContent() {
      if (!selectedFile) {
        setSourceCode('')
        return
      }

      try {
        const content = await getProjectFileContent(selectedFile.id)
        const text = content ? await content.text() : ''

        if (!cancelled) {
          setSourceCode(text)
        }
      } catch {
        if (!cancelled) {
          setSourceCode('')
          setError('Unable to read the selected file.')
        }
      }
    }

    void loadSelectedContent()

    return () => {
      cancelled = true
    }
  }, [selectedFile])

  async function handleFileSelection(file: ProjectFile) {
    if (historyBusy || uploading) return

    const requestId = ++selectionRequest.current
    const previousSelection = {
      id: activeCircuitId,
      filename: activeCircuitFilename,
    }
    setSelectedFile(file)
    setError('')
    setSuccess('')

    if (file.circuitId) {
      try {
        await getCircuitInfo(file.circuitId)
        if (requestId !== selectionRequest.current) return
        onCircuitSelected(file.circuitId, file.name)
        return
      } catch (verificationError) {
        if (getApiErrorStatus(verificationError) !== 404) {
          if (requestId === selectionRequest.current) {
            onCircuitSelected(null, file.name)
            setError(getApiErrorMessage(verificationError))
          }
          logExecutionEvent(
            'error',
            'Circuit lookup',
            getApiErrorMessage(verificationError),
            getApiErrorResponse(verificationError),
          )
          return
        }
      }
    }

    const extension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
    if (!backendCircuitExtensions.has(extension) && extension !== '.txt') {
      onCircuitSelected(null, file.name)
      return
    }

    try {
      const content = await getProjectFileContent(file.id)
      if (!content) {
        throw new Error('The saved circuit file content is unavailable.')
      }

      const source = await content.text()
      if (
        extension === '.txt' &&
        !isVerilogTextFile(file.name) &&
        !isBenchFormattedText(source)
      ) {
        onCircuitSelected(null, file.name)
        return
      }
      if (content.size > maxCircuitFileSize) {
        throw new Error('The maximum circuit upload size is 10 MB.')
      }

      setUploading(true)
      setUploadProgress(0)
      logExecutionEvent(
        'info',
        'Circuit upload',
        `Uploading saved circuit ${file.name} to the backend.`,
      )
      const uploaded = await uploadCircuit(
        getBackendUploadFile(
          new File([content], file.name, { type: file.type }),
        ),
        setUploadProgress,
      )
      const updatedFile = await setProjectFileCircuitId(
        file.id,
        uploaded.circuit_id,
      )

      const nextSelection = {
        id: uploaded.circuit_id,
        filename: uploaded.filename,
      }
      recordFileUpdate(file, updatedFile, previousSelection, nextSelection)
      setFiles((currentFiles) =>
        currentFiles.map((currentFile) =>
          currentFile.id === updatedFile.id ? updatedFile : currentFile,
        ),
      )
      notifyWorkspace()
      logExecutionEvent(
        'success',
        'Circuit upload',
        uploaded.message,
        uploaded,
      )
      if (requestId === selectionRequest.current) {
        setSelectedFile(updatedFile)
        onCircuitSelected(uploaded.circuit_id, uploaded.filename)
        setSuccess(
          `${uploaded.filename} was uploaded for graph processing. Circuit ID: ${uploaded.circuit_id}`,
        )
      }
    } catch (selectionError) {
      logExecutionEvent(
        'error',
        'Circuit upload',
        getApiErrorMessage(selectionError),
        getApiErrorResponse(selectionError),
      )
      if (requestId === selectionRequest.current) {
        setError(getApiErrorMessage(selectionError))
      }
    } finally {
      if (requestId === selectionRequest.current) {
        setUploading(false)
        setUploadProgress(null)
      }
    }
  }

  // Upload files.
  async function handleUpload(
    event: ChangeEvent<HTMLInputElement>
  ) {
    if (historyBusy || uploading) return

    selectionRequest.current += 1
    const selectedFiles = Array.from(event.target.files || [])

    if (selectedFiles.length === 0) return

    setError('')
    setSuccess('')
    setUploading(true)
    setUploadProgress(null)
    let filesChanged = false
    let selectionAfter = {
      id: activeCircuitId,
      filename: activeCircuitFilename,
    }

    try {
      const backendFiles = new Set<File>()

      // Validate all files before saving any of them.
      for (const file of selectedFiles) {
        const extension = file.name.substring(
          file.name.lastIndexOf('.')
        ).toLowerCase()

        if (!acceptedExtensions.includes(extension)) {
          throw new Error(`Unsupported file format: ${file.name}`)
        }
        const isBackendCircuit =
          backendCircuitExtensions.has(extension) ||
          isVerilogTextFile(file.name) ||
          (extension === '.txt' && isBenchFormattedText(await file.text()))
        if (isBackendCircuit && file.size > maxCircuitFileSize) {
          throw new Error(`File is too large: ${file.name}. The maximum size is 10 MB.`)
        }
        if (isBackendCircuit) backendFiles.add(file)
      }

      let lastSavedFile: ProjectFile | null = null
      const uploadedCircuits: string[] = []

      for (const file of selectedFiles) {
        const previousSelection = selectionAfter
        if (backendFiles.has(file)) {
          setUploadProgress(0)
          logExecutionEvent(
            'info',
            'Circuit upload',
            `Uploading ${file.name} to the backend.`,
          )
          const uploaded = await uploadCircuit(
            getBackendUploadFile(file),
            setUploadProgress,
          )
          const savedFile = await saveProjectFile(
            projectId,
            file,
            uploaded.circuit_id,
          )
          filesChanged = true
          selectionAfter = {
            id: uploaded.circuit_id,
            filename: uploaded.filename,
          }
          recordFileAddition(savedFile, previousSelection, selectionAfter)
          onCircuitSelected(selectionAfter.id, selectionAfter.filename)
          logExecutionEvent(
            'success',
            'Circuit upload',
            uploaded.message,
            uploaded,
          )
          lastSavedFile = savedFile
          uploadedCircuits.push(
            `${uploaded.filename} — ${uploaded.message} Circuit ID: ${uploaded.circuit_id}`,
          )
        } else {
          const savedFile = await saveProjectFile(projectId, file)
          filesChanged = true
          recordFileAddition(savedFile, previousSelection, previousSelection)
          logExecutionEvent(
            'success',
            'Project file',
            `${file.name} was saved to this project.`,
          )
        }
      }

      // Refresh editor and Project Workspace sidebar.
      await loadFiles()
      if (lastSavedFile) {
        setSelectedFile(lastSavedFile)
      }
      if (uploadedCircuits.length > 0) {
        setSuccess(uploadedCircuits.join(' '))
      }
      notifyWorkspace()

    } catch (err) {
      const message = getApiErrorMessage(err)
      setError(message)
      logExecutionEvent(
        'error',
        'Circuit upload',
        message,
        getApiErrorResponse(err),
      )
      if (filesChanged) {
        await loadFiles()
        notifyWorkspace()
      }
    } finally {
      setUploading(false)
      setUploadProgress(null)
      event.target.value = ''
    }
  }

  // Delete a file.
  async function handleDelete(fileId: string) {
    if (historyBusy || uploading) return

    const confirmed = window.confirm(
      'Are you sure you want to delete this file from the project?'
    )

    if (!confirmed) return

    try {
      const file = await getProjectFile(fileId)
      if (!file) {
        throw new Error('The selected project file could not be found.')
      }

      const previousSelection = {
        id: activeCircuitId,
        filename: activeCircuitFilename,
      }
      const selectionChanged =
        selectedFile?.id === fileId ||
        (Boolean(file.circuitId) && activeCircuitId === file.circuitId)
      const nextSelection = selectionChanged
        ? { id: null, filename: null }
        : previousSelection

      await deleteProjectFile(fileId)
      onHistoryAction({
        projectId,
        label: `Delete ${file.name}`,
        undo: async () => {
          await restoreProjectFile(file)
          notifyWorkspaceAfterHistory()
          if (selectionChanged) {
            onCircuitSelected(previousSelection.id, previousSelection.filename)
          }
        },
        redo: async () => {
          await deleteProjectFile(file.id)
          notifyWorkspaceAfterHistory()
          if (selectionChanged) {
            onCircuitSelected(nextSelection.id, nextSelection.filename)
          }
        },
      })
      if (selectionChanged) {
        onCircuitSelected(nextSelection.id, nextSelection.filename)
      }

      // Refresh editor and Project Workspace sidebar.
      await loadFiles()
      notifyWorkspace()
      logExecutionEvent(
        'success',
        'Project file',
        `${file.name} was deleted from this project. Undo is available.`,
      )

    } catch (deleteError) {
      const message = getApiErrorMessage(deleteError)
      setError(message)
      logExecutionEvent('error', 'Project file', message)
    }
  }

  function formatSize(size: number) {
    if (size < 1024) return `${size} B`

    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`
    }

    return `${(size / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      height: '100%',
      minHeight: '400px',
      background: '#f5f7fa',
      color: '#26364a',
    }}>

      {/* Editor toolbar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '12px 16px',
        background: '#ffffff',
        borderBottom: '1px solid #dfe5ec',
        flexWrap: 'wrap',
      }}>
        <div>
          <strong style={{ fontSize: '14px' }}>
            Project Netlists
          </strong>

          <div style={{ fontSize: '11px', color: '#718096' }}>
            Upload and inspect your design source files
          </div>
        </div>

        <label style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '9px 13px',
          borderRadius: '5px',
          background: '#2878ce',
          color: '#ffffff',
          fontSize: '12px',
          cursor: uploading || historyBusy ? 'wait' : 'pointer',
          opacity: uploading || historyBusy ? 0.7 : 1,
        }}>
          {uploading
            ? <Loader2 size={15} />
            : <Upload size={15} />
          }

          {uploading
            ? `Uploading${uploadProgress === null ? '...' : ` ${uploadProgress}%`}`
            : 'Upload Netlist'}

          <input
            type="file"
            multiple
            accept=".bench,.v,.sv,.vh,.vhd,.vhdl,.edf,.net,.blif,.txt"
            onChange={handleUpload}
            disabled={uploading || historyBusy}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {/* Error message */}
      {error && (
        <div style={{
          padding: '9px 14px',
          color: '#b42318',
          background: '#fef3f2',
          fontSize: '12px',
        }}>
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            padding: '9px 14px',
            color: '#176b45',
            background: '#ecfdf3',
            fontSize: '12px',
            overflowWrap: 'anywhere',
          }}
        >
          {success}
        </div>
      )}

      {/* File explorer and source viewer */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '230px minmax(0, 1fr)',
        flex: 1,
        minHeight: 0,
      }}>

        {/* Uploaded files */}
        <div style={{
          background: '#ffffff',
          borderRight: '1px solid #dfe5ec',
          overflowY: 'auto',
        }}>
          <div style={{
            padding: '13px 12px',
            borderBottom: '1px solid #e8edf2',
            fontSize: '11px',
            fontWeight: 700,
            color: '#718096',
          }}>
            FILES ({files.length})
          </div>

          {loading ? (
            <div style={{ padding: '18px', fontSize: '12px' }}>
              Loading files...
            </div>
          ) : files.length === 0 ? (
            <div style={{
              padding: '20px 12px',
              textAlign: 'center',
              color: '#8794a5',
              fontSize: '12px',
            }}>
              <FileCode2 size={25} />
              <p>No netlist files yet.</p>
              <p>Upload a design file to begin.</p>
            </div>
          ) : (
            files.map((file) => (
              <div
                key={file.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '10px 8px',
                  background:
                    selectedFile?.id === file.id
                      ? '#eaf3ff'
                      : '#ffffff',
                  borderBottom: '1px solid #f0f2f5',
                }}
              >
                <button
                  type="button"
                  disabled={uploading || historyBusy}
                  onClick={() => void handleFileSelection(file)}
                  style={{
                    display: 'flex',
                    flex: 1,
                    minWidth: 0,
                    alignItems: 'center',
                    gap: '8px',
                    border: 'none',
                    background: 'transparent',
                    textAlign: 'left',
                    cursor: uploading || historyBusy ? 'not-allowed' : 'pointer',
                    color: '#34465b',
                  }}
                >
                  <FileText size={16} />

                  <span style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontSize: '12px',
                  }}>
                    {file.name}
                  </span>
                </button>

                <button
                  type="button"
                  title="Delete file"
                  disabled={uploading || historyBusy}
                  onClick={() => void handleDelete(file.id)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#8995a4',
                    cursor: uploading || historyBusy ? 'not-allowed' : 'pointer',
                    padding: '4px',
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Source code viewer */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          minHeight: 0,
          background: '#ffffff',
        }}>
          {selectedFile ? (
            <>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '12px 15px',
                borderBottom: '1px solid #e5eaf0',
                fontSize: '12px',
              }}>
                <strong>{selectedFile.name}</strong>

                <span style={{ color: '#718096' }}>
                  {formatSize(selectedFile.size)}
                </span>
              </div>

              {selectedFile.circuitId && (
                <div style={{
                  padding: '9px 15px',
                  borderBottom: '1px solid #e5eaf0',
                  color: '#426b53',
                  background: '#f0faf4',
                  fontSize: '11px',
                  overflowWrap: 'anywhere',
                }}>
                  Backend circuit ID: {selectedFile.circuitId}
                </div>
              )}

              <pre style={{
                flex: 1,
                minHeight: 0,
                overflow: 'auto',
                margin: 0,
                padding: '16px',
                background: '#fbfcfe',
                color: '#27384d',
                fontFamily: 'Consolas, monospace',
                fontSize: '12px',
                lineHeight: 1.7,
                whiteSpace: 'pre',
              }}>
                {sourceCode || 'This file is empty.'}
              </pre>
            </>
          ) : (
            <div style={{
              display: 'flex',
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              color: '#8794a5',
              fontSize: '13px',
            }}>
              <FileCode2 size={35} />
              <p>Select a file to inspect its contents</p>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default NetlistEditor
