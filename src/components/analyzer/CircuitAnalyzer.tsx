
import { useEffect, useMemo, useState } from 'react'
import {
  getProjectFiles,
  getProjectFileContent,
  type ProjectFile,
} from '../../services/projectStorage'

import {
  FileCode2,
  Network,
  Activity,
  Info,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Cpu,
  ArrowDownRight,
  ArrowUpRight,
  Layers,
  CircleDot,
} from 'lucide-react'

export interface CircuitNode {
  id: string
  name: string
  type: string
  x: number
  y: number
  inputs: string[]
  output: string
  description: string
}

interface CircuitAnalyzerProps {
  projectId: string
  onSelectionChange?: (node: CircuitNode) => void
}

interface PortInfo {
  name: string
  direction: string
}

interface RTLInfo {
  moduleNames: string[]
  ports: PortInfo[]
  declarations: string[]
  alwaysBlocks: number
  operators: number
}

function inspectRTL(source: string): RTLInfo {
  const cleanSource = source
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')

  const moduleNames = Array.from(
    cleanSource.matchAll(
      /\bmodule\s+(?:automatic\s+|static\s+)?([A-Za-z_]\w*)/g
    ),
    (match) => match[1]
  )

  const ports: PortInfo[] = []
  const portPattern =
    /\b(input|output|inout)\s+(?:(?:wire|reg|logic|signed)\s+)*(?:\[[^\]]+\]\s*)?([A-Za-z_]\w*)/g

  for (const match of cleanSource.matchAll(portPattern)) {
    ports.push({
      direction: match[1],
      name: match[2],
    })
  }

  const uniquePorts = ports.filter(
    (port, index, array) =>
      array.findIndex(
        (item) =>
          item.name === port.name && item.direction === port.direction
      ) === index
  )

  const declarations: string[] = []
  const declarationPattern =
    /\b(?:wire|reg|logic|integer|parameter|localparam)\s+(?:(?:signed)\s+)?(?:\[[^\]]+\]\s*)?([^;]+)/g

  for (const match of cleanSource.matchAll(declarationPattern)) {
    const names = match[1]
      .split(',')
      .map((part) =>
        part
          .trim()
          .replace(/=.*$/, '')
          .replace(/\[[^\]]+\]/g, '')
          .trim()
          .split(/\s+/)
          .pop() || ''
      )
      .filter((name) => /^[A-Za-z_]\w*$/.test(name))

    declarations.push(...names)
  }

  const alwaysBlocks = (
    cleanSource.match(/\balways(?:_ff|_comb|_latch)?\s*@?/g) || []
  ).length

  const operatorMatches = cleanSource.match(
    /===|!==|==|!=|<=|>=|&&|\|\||(?<![<>=!])=(?!=)|[+\-*/&|^~]/g
  )

  return {
    moduleNames,
    ports: uniquePorts,
    declarations: [...new Set(declarations)],
    alwaysBlocks,
    operators: operatorMatches?.length ?? 0,
  }
}

function MetricCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: number | string
  icon: typeof Cpu
}) {
  return (
    <div
      style={{
        background: '#172638',
        border: '1px solid #293d52',
        borderRadius: '7px',
        padding: '12px',
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '5px',
          color: '#91a8bd',
          fontSize: '9px',
          fontWeight: 700,
        }}
      >
        <span>{label}</span>
        <Icon size={14} />
      </div>

      <div
        style={{
          color: '#edf6ff',
          fontSize: '21px',
          fontWeight: 700,
          marginTop: '7px',
        }}
      >
        {value}
      </div>
    </div>
  )
}

export default function CircuitAnalyzer({
  projectId,
}: CircuitAnalyzerProps) {
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([])
  const [selectedFileId, setSelectedFileId] = useState('')
  const [sourceCode, setSourceCode] = useState('')

  const [filesLoading, setFilesLoading] = useState(true)
  const [sourceLoading, setSourceLoading] = useState(false)
  const [fileError, setFileError] = useState('')

  const [sourceExpanded, setSourceExpanded] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'ports' | 'code'>(
    'overview'
  )

  // Load the Verilog files for the active project.
  useEffect(() => {
    let cancelled = false

    async function loadFiles() {
      setFilesLoading(true)
      setFileError('')
      setProjectFiles([])
      setSelectedFileId('')
      setSourceCode('')

      try {
        const files = await getProjectFiles(projectId)

        const verilogFiles = files.filter((file) =>
          /\.(v|sv)$/i.test(file.name)
        )

        if (!cancelled) {
          setProjectFiles(verilogFiles)

          if (verilogFiles.length > 0) {
            setSelectedFileId(verilogFiles[0].id)
          }
        }
      } catch (error) {
        console.error('Unable to load project files:', error)

        if (!cancelled) {
          setFileError('Unable to load files from this project.')
        }
      } finally {
        if (!cancelled) {
          setFilesLoading(false)
        }
      }
    }

    loadFiles()

    return () => {
      cancelled = true
    }
  }, [projectId])

  // Read the selected file from project storage.
  useEffect(() => {
    let cancelled = false

    async function loadSource() {
      if (!selectedFileId) {
        setSourceCode('')
        return
      }

      setSourceLoading(true)
      setFileError('')
      setSourceCode('')

      try {
        const content = await getProjectFileContent(selectedFileId)

        if (!content) {
          throw new Error('File content not found.')
        }

        const text = await content.text()

        if (!cancelled) {
          setSourceCode(text)
        }
      } catch (error) {
        console.error('Unable to read Verilog source:', error)

        if (!cancelled) {
          setFileError('Unable to read the selected source file.')
        }
      } finally {
        if (!cancelled) {
          setSourceLoading(false)
        }
      }
    }

    loadSource()

    return () => {
      cancelled = true
    }
  }, [selectedFileId])

  const rtlInfo = useMemo(
    () => inspectRTL(sourceCode),
    [sourceCode]
  )

  const selectedFile = projectFiles.find(
    (file) => file.id === selectedFileId
  )

  const inputPorts = rtlInfo.ports.filter(
    (port) => port.direction === 'input'
  )

  const outputPorts = rtlInfo.ports.filter(
    (port) => port.direction === 'output'
  )

  const inoutPorts = rtlInfo.ports.filter(
    (port) => port.direction === 'inout'
  )

  const hasSource = sourceCode.trim().length > 0

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        background: '#101b29',
        color: '#d8e4ef',
        overflow: 'hidden',
      }}
    >
      {/* Header and file selector */}
      <div
        style={{
          flexShrink: 0,
          padding: '12px 16px',
          background: '#172638',
          borderBottom: '1px solid #29394b',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                fontWeight: 700,
                color: '#e3edf7',
              }}
            >
              <FileCode2 size={17} color="#70bfe5" />
              RTL Source Inspector
            </div>

            <div
              style={{
                color: '#91a7ba',
                fontSize: '10px',
                marginTop: '4px',
              }}
            >
              Inspect uploaded Verilog and SystemVerilog source
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <select
              value={selectedFileId}
              onChange={(event) => setSelectedFileId(event.target.value)}
              disabled={filesLoading || projectFiles.length === 0}
              style={{
                minWidth: '170px',
                maxWidth: '220px',
                padding: '8px 10px',
                background: '#20364c',
                color: '#e0edf8',
                border: '1px solid #40566b',
                borderRadius: '5px',
                fontSize: '11px',
              }}
            >
              {projectFiles.length === 0 ? (
                <option value="">No Verilog files found</option>
              ) : (
                projectFiles.map((file) => (
                  <option key={file.id} value={file.id}>
                    {file.name}
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={() => setSourceExpanded((value) => !value)}
              disabled={!hasSource}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '8px 10px',
                background: '#20364c',
                color: '#cbddec',
                border: '1px solid #40566b',
                borderRadius: '5px',
                cursor: hasSource ? 'pointer' : 'default',
                fontSize: '10px',
              }}
            >
              {sourceExpanded ? (
                <>
                  Hide Source <ChevronUp size={13} />
                </>
              ) : (
                <>
                  View Source <ChevronDown size={13} />
                </>
              )}
            </button>
          </div>
        </div>

        {filesLoading && (
          <div style={{ padding: '12px 0', color: '#9eb2c4', fontSize: '11px' }}>
            Loading project files...
          </div>
        )}

        {fileError && (
          <div
            style={{
              marginTop: '10px',
              padding: '10px',
              color: '#ffaaaa',
              background: '#3b252b',
              borderRadius: '5px',
              fontSize: '11px',
            }}
          >
            {fileError}
          </div>
        )}

        {!filesLoading && !fileError && projectFiles.length === 0 && (
          <div
            style={{
              marginTop: '10px',
              padding: '11px',
              color: '#e4bd7d',
              background: '#302b20',
              borderRadius: '5px',
              fontSize: '11px',
            }}
          >
            No .v or .sv files found. Upload a Verilog source file through
            Netlist Editor.
          </div>
        )}

        {sourceExpanded && hasSource && (
          <div
            style={{
              marginTop: '12px',
              maxHeight: '155px',
              overflow: 'auto',
              background: '#0b1520',
              border: '1px solid #304256',
              borderRadius: '5px',
            }}
          >
            {sourceLoading ? (
              <div style={{ padding: '12px', fontSize: '11px' }}>
                Reading source...
              </div>
            ) : (
              <pre
                style={{
                  margin: 0,
                  padding: '12px',
                  color: '#b9d9ef',
                  fontFamily: 'Consolas, monospace',
                  fontSize: '10px',
                  lineHeight: 1.6,
                  whiteSpace: 'pre',
                }}
              >
                {sourceCode}
              </pre>
            )}
          </div>
        )}
      </div>

      {/* Main content */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {!sourceLoading && !fileError && hasSource ? (
          <>
            {/* Source file information */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  color: '#dce9f4',
                  fontSize: '12px',
                  fontWeight: 650,
                }}
              >
                <FileCode2 size={15} color="#70bfe5" />
                {selectedFile?.name}
              </div>

              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  color: '#80d7a9',
                  fontSize: '10px',
                }}
              >
                <Activity size={12} />
                Source loaded
              </span>
            </div>

            {/* Actual RTL metrics */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: '9px',
              }}
            >
              <MetricCard
                label="MODULES"
                value={rtlInfo.moduleNames.length}
                icon={Layers}
              />

              <MetricCard
                label="INPUT PORTS"
                value={inputPorts.length}
                icon={ArrowDownRight}
              />

              <MetricCard
                label="OUTPUT PORTS"
                value={outputPorts.length}
                icon={ArrowUpRight}
              />

              <MetricCard
                label="ALWAYS BLOCKS"
                value={rtlInfo.alwaysBlocks}
                icon={Cpu}
              />
            </div>

            {/* Inspector workspace */}
            <div
              style={{
                flex: 1,
                minHeight: '220px',
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) minmax(210px, 245px)',
                border: '1px solid #2b4055',
                borderRadius: '7px',
                overflow: 'hidden',
                background: '#142333',
              }}
            >
              {/* Main RTL visualization */}
              <div
                style={{
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'auto',
                }}
              >
                <div
                  style={{
                    padding: '12px 14px',
                    borderBottom: '1px solid #2b4055',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#e1edf7',
                  }}
                >
                  RTL Design Overview
                  <div
                    style={{
                      color: '#849bb0',
                      fontSize: '10px',
                      fontWeight: 400,
                      marginTop: '4px',
                    }}
                  >
                    Structure extracted from the uploaded source
                  </div>
                </div>

                <div
                  style={{
                    flex: 1,
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    backgroundColor: '#111e2c',
                    backgroundImage:
                      'radial-gradient(#34475b 0.7px, transparent 0.7px)',
                    backgroundSize: '18px 18px',
                  }}
                >
                  {rtlInfo.moduleNames.length > 0 ? (
                    rtlInfo.moduleNames.map((moduleName, index) => (
                      <div
                        key={`${moduleName}-${index}`}
                        style={{
                          width: 'min(100%, 390px)',
                          border: '1px solid #4b8eb5',
                          borderRadius: '8px',
                          background: '#1b344b',
                          padding: '14px',
                          boxShadow: '0 5px 18px #00000022',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            color: '#9cdbfa',
                            fontSize: '10px',
                            marginBottom: '8px',
                          }}
                        >
                          <Network size={14} />
                          RTL MODULE
                        </div>

                        <div
                          style={{
                            color: '#f0f7fd',
                            fontSize: '15px',
                            fontWeight: 700,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {moduleName}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            gap: '7px',
                            flexWrap: 'wrap',
                            marginTop: '12px',
                          }}
                        >
                          <span style={tagStyle}>
                            {rtlInfo.ports.length} ports
                          </span>
                          <span style={tagStyle}>
                            {rtlInfo.alwaysBlocks} always blocks
                          </span>
                          <span style={tagStyle}>
                            {rtlInfo.declarations.length} declarations
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: '#d6ae70', fontSize: '11px' }}>
                      No module declaration was detected.
                    </div>
                  )}

                  <div
                    style={{
                      color: '#8097ab',
                      fontSize: '10px',
                      textAlign: 'center',
                    }}
                  >
                    RTL source structure · Not a synthesized gate-level graph
                  </div>
                </div>
              </div>

              {/* Details panel */}
              <aside
                style={{
                  minWidth: 0,
                  overflow: 'auto',
                  background: '#172638',
                  borderLeft: '1px solid #2b4055',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    borderBottom: '1px solid #304256',
                  }}
                >
                  {(['overview', 'ports', 'code'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      style={{
                        flex: 1,
                        padding: '11px 4px',
                        border: 0,
                        borderBottom:
                          activeTab === tab
                            ? '2px solid #59b8e6'
                            : '2px solid transparent',
                        background: 'transparent',
                        color:
                          activeTab === tab ? '#e3f3ff' : '#8ea2b6',
                        cursor: 'pointer',
                        fontSize: '10px',
                        textTransform: 'capitalize',
                      }}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div style={{ padding: '13px' }}>
                  {activeTab === 'overview' && (
                    <>
                      <Detail label="Selected File" value={selectedFile?.name || '—'} />
                      <Detail
                        label="Module Names"
                        value={rtlInfo.moduleNames.join(', ') || 'Not detected'}
                      />
                      <Detail
                        label="Declared Signals"
                        value={String(rtlInfo.declarations.length)}
                      />
                      <Detail
                        label="Operators Detected"
                        value={String(rtlInfo.operators)}
                      />
                      <Detail
                        label="Procedural Blocks"
                        value={String(rtlInfo.alwaysBlocks)}
                      />
                    </>
                  )}

                  {activeTab === 'ports' && (
                    <>
                      <PortGroup title="INPUT PORTS" ports={inputPorts} />
                      <PortGroup title="OUTPUT PORTS" ports={outputPorts} />
                      <PortGroup title="INOUT PORTS" ports={inoutPorts} />
                    </>
                  )}

                  {activeTab === 'code' && (
                    <>
                      <div style={detailLabelStyle}>DECLARED SIGNALS</div>

                      {rtlInfo.declarations.length === 0 ? (
                        <div style={emptyTextStyle}>No declarations detected.</div>
                      ) : (
                        rtlInfo.declarations.map((name) => (
                          <div key={name} style={signalStyle}>
                            <CircleDot size={12} color="#78bfe4" />
                            {name}
                          </div>
                        ))
                      )}
                    </>
                  )}
                </div>
              </aside>
            </div>

            {/* Information notice */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: '10px 12px',
                border: '1px solid #51452d',
                borderRadius: '6px',
                background: '#29271f',
                color: '#d9bd88',
                fontSize: '10px',
                lineHeight: 1.6,
              }}
            >
              <Info size={14} style={{ flexShrink: 0, marginTop: '1px' }} />
              This is basic RTL source inspection. Gate counts, connectivity
              graphs, synthesis results and physical design metrics require
              synthesis and backend analysis, which are not connected yet.
            </div>
          </>
        ) : sourceLoading ? (
          <div style={emptyStateStyle}>
            <RefreshCw size={24} color="#70bfe5" />
            <div>Reading selected Verilog file...</div>
          </div>
        ) : fileError ? (
          <div style={emptyStateStyle}>
            <Info size={25} color="#e6a0a0" />
            <div>{fileError}</div>
          </div>
        ) : (
          <div style={emptyStateStyle}>
            <FileCode2 size={30} color="#70bfe5" />
            <div style={{ color: '#e1edf7', fontWeight: 650 }}>
              No Verilog source selected
            </div>
            <div style={{ color: '#8da3b8', fontSize: '11px' }}>
              Upload a .v or .sv file through Netlist Editor to inspect its RTL.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const tagStyle: React.CSSProperties = {
  padding: '5px 8px',
  background: '#28465f',
  color: '#b8d9ed',
  borderRadius: '4px',
  fontSize: '9px',
}

const detailLabelStyle: React.CSSProperties = {
  color: '#829bb1',
  fontSize: '9px',
  fontWeight: 700,
  letterSpacing: '0.6px',
  marginBottom: '10px',
}

const emptyTextStyle: React.CSSProperties = {
  color: '#9aafc0',
  fontSize: '10px',
}

const signalStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '7px',
  padding: '7px 0',
  color: '#d3e3ef',
  fontSize: '11px',
  borderBottom: '1px solid #2b4055',
}

const emptyStateStyle: React.CSSProperties = {
  flex: 1,
  minHeight: '180px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '12px',
  textAlign: 'center',
  color: '#9eb2c4',
  fontSize: '12px',
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ marginBottom: '14px' }}>
      <div
        style={{
          color: '#829bb1',
          fontSize: '9px',
          marginBottom: '5px',
        }}
      >
        {label}
      </div>

      <div
        style={{
          color: '#d8e6f1',
          fontSize: '11px',
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </div>
    </div>
  )
}

function PortGroup({
  title,
  ports,
}: {
  title: string
  ports: PortInfo[]
}) {
  return (
    <div style={{ marginBottom: '17px' }}>
      <div style={detailLabelStyle}>{title}</div>

      {ports.length === 0 ? (
        <div style={emptyTextStyle}>None detected</div>
      ) : (
        ports.map((port) => (
          <div key={`${port.direction}-${port.name}`} style={signalStyle}>
            <CircleDot size={12} color="#78bfe4" />
            {port.name}
          </div>
        ))
      )}
    </div>
  )
}
