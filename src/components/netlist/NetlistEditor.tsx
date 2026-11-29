
import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'

import {
  Upload,
  FileCode2,
  Trash2,
  FileText,
  Loader2,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'

import {
  getProjectFiles,
  getProjectFileContent,
  saveProjectFile,
  deleteProjectFile,
  type ProjectFile,
} from '../../services/projectStorage'

interface NetlistEditorProps {
  projectId: string
  onContinue: () => void
}

const acceptedExtensions = [
  '.v', '.sv', '.vh', '.vhd', '.vhdl',
  '.edf', '.net', '.blif', '.txt',
]

function NetlistEditor({
  projectId,
  onContinue,
}: NetlistEditorProps) {
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null)
  const [sourceCode, setSourceCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function notifyWorkspace() {
    window.dispatchEvent(new Event('project-files-updated'))
  }

  async function loadFiles() {
    try {
      setLoading(true)

      const savedFiles = await getProjectFiles(projectId)
      setFiles(savedFiles)

      setSelectedFile((current) => {
        if (!current) return savedFiles[0] || null

        return savedFiles.find(
          (file) => file.id === current.id
        ) || savedFiles[0] || null
      })
    } catch {
      setError('Unable to load project files.')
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

    void loadFiles()

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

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

  async function handleUpload(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFiles = Array.from(event.target.files || [])

    if (selectedFiles.length === 0) return

    setError('')
    setSuccess('')
    setUploading(true)

    try {
      // Validate all files before saving.
      for (const file of selectedFiles) {
        const extension = file.name.substring(
          file.name.lastIndexOf('.')
        ).toLowerCase()

        if (!acceptedExtensions.includes(extension)) {
          throw new Error(`Unsupported file format: ${file.name}`)
        }
      }

      // Save files to the current project.
      for (const file of selectedFiles) {
        await saveProjectFile(projectId, file)
      }

      await loadFiles()
      notifyWorkspace()

      setSuccess(
        `${selectedFiles.length} file(s) uploaded successfully. Your files are saved in this project.`
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to upload files.'
      )
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  async function handleDelete(fileId: string) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this file from the project?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deleteProjectFile(fileId)
      await loadFiles()
      notifyWorkspace()
      setSuccess('File deleted successfully.')
    } catch {
      setError('Unable to delete the selected file.')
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
          cursor: uploading ? 'wait' : 'pointer',
          opacity: uploading ? 0.7 : 1,
        }}>
          {uploading
            ? <Loader2 size={15} />
            : <Upload size={15} />
          }

          {uploading ? 'Uploading...' : 'Upload Netlist'}

          <input
            type="file"
            multiple
            accept=".v,.sv,.vh,.vhd,.vhdl,.edf,.net,.blif,.txt"
            onChange={handleUpload}
            disabled={uploading}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {/* Success message */}
      {success && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 14px',
          color: '#18794e',
          background: '#ecfdf3',
          fontSize: '12px',
        }}>
          <CheckCircle2 size={16} />
          {success}
        </div>
      )}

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
                  onClick={() => setSelectedFile(file)}
                  style={{
                    display: 'flex',
                    flex: 1,
                    minWidth: 0,
                    alignItems: 'center',
                    gap: '8px',
                    border: 'none',
                    background: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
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
                  onClick={() => void handleDelete(file.id)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#8995a4',
                    cursor: 'pointer',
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

      {/* Next workflow step */}
      {files.length > 0 && !loading && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          padding: '13px 16px',
          background: '#ffffff',
          borderTop: '1px solid #dfe5ec',
        }}>
          <div>
            <strong style={{
              display: 'block',
              fontSize: '12px',
              color: '#263b53',
            }}>
              Input files are ready
            </strong>

            <span style={{
              fontSize: '11px',
              color: '#718096',
            }}>
              {files.length} file(s) stored in this project. Continue when ready.
            </span>
          </div>

          <button
            type="button"
            onClick={onContinue}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 15px',
              border: 0,
              borderRadius: '5px',
              background: '#245b91',
              color: '#ffffff',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            Continue to Circuit Analyzer
            <ArrowRight size={15} />
          </button>
        </div>
      )}
    </div>
  )
}

export default NetlistEditor
