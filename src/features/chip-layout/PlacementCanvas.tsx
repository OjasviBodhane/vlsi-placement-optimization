
import { useRef, useState } from 'react'
import type { PointerEvent, WheelEvent } from 'react'
import type {
  PhysicalDesign,
  PhysicalCell,
  Point,
} from '../../types/physicalDesign'

interface PlacementCanvasProps {
  design: PhysicalDesign
  selectedCellId: string | null
  onSelectCell: (cellId: string) => void
}

interface LayerVisibility {
  grid: boolean
  rows: boolean
  cells: boolean
  macros: boolean
  pins: boolean
  routing: boolean
  power: boolean
  congestion: boolean
}

const cellColors: Record<string, string> = {
  NAND2: '#527da9',
  NOR2: '#438d83',
  DFF: '#806caf',
  MUX2: '#ad8750',
  INV: '#548e70',
  XOR2: '#a66e91',
  AND2: '#527da9',
  OR2: '#438d83',
  BUF: '#806caf',
  AOI21: '#a77961',
}

const metalColors: Record<string, string> = {
  Metal1: '#a3b4c8',
  Metal2: '#e4a13b',
  Metal3: '#27b6c9',
  Metal4: '#478df5',
  Metal5: '#a77bea',
  Metal6: '#e28b46',
}

function getCenter(cell: PhysicalCell): Point {
  return {
    x: cell.position.x + cell.width / 2,
    y: cell.position.y + cell.height / 2,
  }
}

function getCongestionColor(value: number, maximum: number): string {
  const ratio = maximum > 0
    ? Math.max(0, Math.min(1, value / maximum))
    : 0

  if (ratio >= 0.85) return '#ef4444'
  if (ratio >= 0.65) return '#f97316'
  if (ratio >= 0.4) return '#eab308'
  if (ratio >= 0.2) return '#38bdf8'

  return '#2563eb'
}

function PlacementCanvas({
  design,
  selectedCellId,
  onSelectCell,
}: PlacementCanvasProps) {
  const {
    die,
    core,
    cells,
    pins,
    nets,
    rows,
    powerRings,
    routing,
    congestion,
    metadata,
  } = design

  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })

  const [layers, setLayers] = useState<LayerVisibility>({
    grid: true,
    rows: true,
    cells: true,
    macros: true,
    pins: true,
    routing: true,
    power: true,
    congestion: false,
  })

  const dragRef = useRef<{
    x: number
    y: number
    active: boolean
  } | null>(null)

  const standardCells = cells.filter(
    (cell) => cell.kind === 'standard-cell',
  )

  const macros = cells.filter(
    (cell) => cell.kind === 'macro',
  )

  const getElementCenter = (id: string): Point | null => {
    const cell = cells.find((item) => item.id === id)

    if (cell) return getCenter(cell)

    const pin = pins.find((item) => item.id === id)

    return pin ? pin.position : null
  }

  const toggleLayer = (layer: keyof LayerVisibility) => {
    setLayers((previous) => ({
      ...previous,
      [layer]: !previous[layer],
    }))
  }

  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  const changeZoom = (amount: number) => {
    setZoom((previous) =>
      Math.min(4, Math.max(0.5, previous + amount)),
    )
  }

  const margin = Math.max(
    35,
    Math.max(die.width, die.height) * 0.07,
  )

  const baseX = die.x - margin
  const baseY = die.y - margin

  const baseWidth = die.width + margin * 2
  const baseHeight = die.height + margin * 2

  const viewWidth = baseWidth / zoom
  const viewHeight = baseHeight / zoom

  const viewX =
    baseX + (baseWidth - viewWidth) / 2 + pan.x

  const viewY =
    baseY + (baseHeight - viewHeight) / 2 + pan.y

  const handlePointerDown = (
    event: PointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 1) return

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)

    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      active: true,
    }
  }

  const handlePointerMove = (
    event: PointerEvent<HTMLDivElement>,
  ) => {
    if (!dragRef.current?.active) return

    const bounds = event.currentTarget.getBoundingClientRect()

    if (!bounds.width || !bounds.height) return

    const deltaX = event.clientX - dragRef.current.x
    const deltaY = event.clientY - dragRef.current.y

    setPan((previous) => ({
      x: previous.x - deltaX * (viewWidth / bounds.width),
      y: previous.y - deltaY * (viewHeight / bounds.height),
    }))

    dragRef.current.x = event.clientX
    dragRef.current.y = event.clientY
  }

  const handlePointerUp = (
    event: PointerEvent<HTMLDivElement>,
  ) => {
    dragRef.current = null

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleWheel = (
    event: WheelEvent<HTMLDivElement>,
  ) => {
    event.preventDefault()

    setZoom((previous) =>
      Math.min(
        4,
        Math.max(
          0.5,
          previous + (event.deltaY < 0 ? 0.1 : -0.1),
        ),
      ),
    )
  }

  const isDemo =
    !metadata?.backendTool ||
    metadata.backendTool === 'Frontend Demo'

  const congestionMaximum =
    congestion?.maxValue ??
    Math.max(0, ...(congestion?.values ?? []))

  const hasActualRouting = Boolean(routing?.length)

  return (
    <div className="placement-canvas">

      {/* Canvas Header */}
      <div className="placement-canvas-heading">
        <div>
          <strong>{design.name}</strong>
          <span>PHYSICAL DESIGN / PLACEMENT VIEW</span>
        </div>

        <span className="placement-demo-badge">
          {isDemo
            ? 'DEMO DATA'
            : metadata?.backendTool?.toUpperCase() ?? 'BACKEND DATA'}
        </span>
      </div>

      {/* Viewport Toolbar */}
      <div className="placement-viewport-toolbar">
        <div className="placement-viewport-tools">
          <button
            type="button"
            onClick={() => changeZoom(0.15)}
            title="Zoom in"
          >
            +
          </button>

          <span>{Math.round(zoom * 100)}%</span>

          <button
            type="button"
            onClick={() => changeZoom(-0.15)}
            title="Zoom out"
          >
            −
          </button>

          <button
            type="button"
            onClick={resetView}
            title="Fit complete placement"
          >
            Fit
          </button>
        </div>

        <span className="placement-pan-hint">
          Middle-click + drag to pan
        </span>
      </div>

      {/* Layer Controls */}
      <div className="placement-layer-toolbar">
        <span className="placement-layer-title">
          VISIBLE LAYERS
        </span>

        {(
          [
            ['grid', 'Grid'],
            ['rows', 'Rows'],
            ['cells', 'Cells'],
            ['macros', 'Macros'],
            ['pins', 'Pins'],
            ['routing', 'Routing'],
            ['power', 'Power'],
            ['congestion', 'Congestion'],
          ] as [keyof LayerVisibility, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={layers[key] ? 'active' : ''}
            onClick={() => toggleLayer(key)}
            aria-pressed={layers[key]}
          >
            <span className="placement-layer-indicator" />
            {label}
          </button>
        ))}
      </div>

      {/* Engineering Viewport */}
      <div
        className="placement-svg-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
      >
        <svg
          className="placement-svg"
          viewBox={`${viewX} ${viewY} ${viewWidth} ${viewHeight}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Physical chip placement layout"
        >
          <defs>
            <pattern
              id="placement-grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#34475c"
                strokeWidth="0.8"
              />
            </pattern>

            <pattern
              id="placement-fine-grid"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 5 0 L 0 0 0 5"
                fill="none"
                stroke="#293b50"
                strokeWidth="0.35"
              />
            </pattern>

            <pattern
              id="placement-macro-pattern"
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 0 12 L 12 0"
                stroke="#7892ae"
                strokeWidth="0.5"
                opacity="0.3"
              />
            </pattern>
          </defs>

          {/* Background */}
          <rect
            x={baseX - margin}
            y={baseY - margin}
            width={baseWidth + margin * 2}
            height={baseHeight + margin * 2}
            fill="#101b2b"
          />

          {/* Die Grid */}
          {layers.grid && (
            <>
              <rect
                x={die.x}
                y={die.y}
                width={die.width}
                height={die.height}
                fill="url(#placement-fine-grid)"
              />

              <rect
                x={die.x}
                y={die.y}
                width={die.width}
                height={die.height}
                fill="url(#placement-grid)"
              />
            </>
          )}

          {/* Die Boundary */}
          <rect
            x={die.x}
            y={die.y}
            width={die.width}
            height={die.height}
            fill="none"
            stroke="#a6bad0"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />

          {/* Core Area */}
          <rect
            x={core.x}
            y={core.y}
            width={core.width}
            height={core.height}
            fill="#142338"
            stroke="#6b91b8"
            strokeWidth="2"
            strokeDasharray="8 5"
            vectorEffect="non-scaling-stroke"
          />

          {/* Standard Cell Placement Rows */}
          {layers.rows && rows.map((row, rowIndex) => {
            const siteStep = Math.max(row.siteWidth * 5, 1)
            const siteCount = Math.floor(core.width / siteStep)

            return (
              <g key={row.id}>
                <rect
                  x={core.x}
                  y={row.y}
                  width={core.width}
                  height={row.height}
                  fill={rowIndex % 2 === 0 ? '#263f58' : '#1c344b'}
                  opacity="0.48"
                />

                {/* Row boundary */}
                <line
                  x1={core.x}
                  y1={row.y}
                  x2={core.x + core.width}
                  y2={row.y}
                  stroke="#7894ae"
                  strokeWidth="0.65"
                  opacity="0.65"
                />

                <line
                  x1={core.x}
                  y1={row.y + row.height}
                  x2={core.x + core.width}
                  y2={row.y + row.height}
                  stroke="#7894ae"
                  strokeWidth="0.65"
                  opacity="0.65"
                />

                {/* Site reference divisions */}
                {Array.from(
                  { length: siteCount },
                  (_, index) => (
                    <line
                      key={`${row.id}-site-${index}`}
                      x1={core.x + index * siteStep}
                      y1={row.y}
                      x2={core.x + index * siteStep}
                      y2={row.y + row.height}
                      stroke="#66829e"
                      strokeWidth="0.3"
                      opacity="0.35"
                    />
                  ),
                )}
              </g>
            )
          })}

          {/* Congestion Heatmap */}
          {layers.congestion && congestion && (
            <g>
              {Array.from(
                {
                  length: congestion.rows * congestion.columns,
                },
                (_, index) => {
                  const row = Math.floor(
                    index / congestion.columns,
                  )
                  const column = index % congestion.columns

                  const value = congestion.values[index] ?? 0

                  const width =
                    congestion.bounds.width / congestion.columns

                  const height =
                    congestion.bounds.height / congestion.rows

                  return (
                    <rect
                      key={`congestion-${index}`}
                      x={congestion.bounds.x + column * width}
                      y={congestion.bounds.y + row * height}
                      width={width}
                      height={height}
                      fill={getCongestionColor(
                        value,
                        congestionMaximum,
                      )}
                      opacity="0.55"
                      stroke="#ffffff"
                      strokeWidth="0.25"
                    >
                      <title>Congestion: {value}</title>
                    </rect>
                  )
                },
              )}
            </g>
          )}

          {/* Power Rings */}
          {layers.power && powerRings.map((ring) => (
            <rect
              key={ring.id}
              x={core.x + ring.offset}
              y={core.y + ring.offset}
              width={Math.max(0, core.width - ring.offset * 2)}
              height={Math.max(0, core.height - ring.offset * 2)}
              fill="none"
              stroke={metalColors[ring.layer] ?? '#64748b'}
              strokeWidth={ring.width}
              opacity="0.85"
            />
          ))}

          {/* Backend Routing Geometry */}
          {layers.routing && hasActualRouting && (
            <g>
              {routing!.map((segment) => (
                <polyline
                  key={segment.id}
                  points={segment.points
                    .map((point) => `${point.x},${point.y}`)
                    .join(' ')}
                  fill="none"
                  stroke={metalColors[segment.layer] ?? '#91a4b9'}
                  strokeWidth={segment.width ?? 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.9"
                >
                  <title>
                    Net: {segment.netId} | Layer: {segment.layer}
                  </title>
                </polyline>
              ))}
            </g>
          )}

          {/* Estimated Connectivity - Not Actual Routing */}
          {layers.routing &&
            !hasActualRouting &&
            nets.map((net) => {
              const source = getElementCenter(net.source)

              if (!source) return null

              return (
                <g key={net.id}>
                  {net.targets.map((targetId) => {
                    const target = getElementCenter(targetId)

                    if (!target) return null

                    const middleX =
                      (source.x + target.x) / 2

                    return (
                      <polyline
                        key={`${net.id}-${targetId}`}
                        points={[
                          `${source.x},${source.y}`,
                          `${middleX},${source.y}`,
                          `${middleX},${target.y}`,
                          `${target.x},${target.y}`,
                        ].join(' ')}
                        fill="none"
                        stroke="#91a4b9"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="5 4"
                        opacity="0.28"
                      >
                        <title>
                          Estimated connectivity only: {net.name}
                        </title>
                      </polyline>
                    )
                  })}
                </g>
              )
            })}

          {/* Standard Cells */}
          {layers.cells && standardCells.map((cell) => {
            const selected = selectedCellId === cell.id
            const fill = cellColors[cell.type] ?? '#647b91'

            return (
              <g
                key={cell.id}
                onClick={() => onSelectCell(cell.id)}
                style={{ cursor: 'pointer' }}
              >
                {/* Selection Highlight */}
                {selected && (
                  <rect
                    x={cell.position.x - 4}
                    y={cell.position.y - 4}
                    width={cell.width + 8}
                    height={cell.height + 8}
                    fill="none"
                    stroke="#facc15"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                  />
                )}

                {/* Cell Body */}
                <rect
                  x={cell.position.x}
                  y={cell.position.y}
                  width={cell.width}
                  height={cell.height}
                  rx="0.5"
                  fill={fill}
                  stroke={selected ? '#ffffff' : '#a9c1d8'}
                  strokeWidth={selected ? 2 : 0.65}
                />

                {/* Cell Active Area */}
                <rect
                  x={cell.position.x + 2}
                  y={cell.position.y + 2}
                  width={Math.max(0, cell.width - 4)}
                  height={Math.max(0, cell.height - 4)}
                  fill="#ffffff"
                  opacity="0.07"
                />

                {/* Cell Pin Contacts */}
                {zoom >= 1.15 && (
                  <>
                    {[0.25, 0.5, 0.75].map((ratio) => (
                      <g key={ratio}>
                        <rect
                          x={cell.position.x + cell.width * ratio - 0.7}
                          y={cell.position.y - 0.8}
                          width="1.4"
                          height="1.6"
                          fill="#dce9f5"
                        />

                        <rect
                          x={cell.position.x + cell.width * ratio - 0.7}
                          y={cell.position.y + cell.height - 0.8}
                          width="1.4"
                          height="1.6"
                          fill="#dce9f5"
                        />
                      </g>
                    ))}
                  </>
                )}

                {/* Cell Centre Mark */}
                {zoom >= 1.5 && (
                  <line
                    x1={cell.position.x + cell.width * 0.35}
                    y1={cell.position.y + cell.height / 2}
                    x2={cell.position.x + cell.width * 0.65}
                    y2={cell.position.y + cell.height / 2}
                    stroke="#ffffff"
                    strokeWidth="0.8"
                    opacity="0.65"
                  />
                )}

                <title>
                  {cell.name} | {cell.type} | {cell.status}
                </title>
              </g>
            )
          })}

          {/* Macros */}
          {layers.macros && macros.map((macro) => {
            const selected = selectedCellId === macro.id

            return (
              <g
                key={macro.id}
                onClick={() => onSelectCell(macro.id)}
                style={{ cursor: 'pointer' }}
              >
                {selected && (
                  <rect
                    x={macro.position.x - 7}
                    y={macro.position.y - 7}
                    width={macro.width + 14}
                    height={macro.height + 14}
                    fill="none"
                    stroke="#facc15"
                    strokeWidth="3"
                    strokeDasharray="7 3"
                  />
                )}

                {/* Macro Body */}
                <rect
                  x={macro.position.x}
                  y={macro.position.y}
                  width={macro.width}
                  height={macro.height}
                  fill="#263f5d"
                  stroke="#d6a34a"
                  strokeWidth="3"
                />

                {/* Macro Internal Pattern */}
                <rect
                  x={macro.position.x + 4}
                  y={macro.position.y + 4}
                  width={Math.max(0, macro.width - 8)}
                  height={Math.max(0, macro.height - 8)}
                  fill="url(#placement-macro-pattern)"
                  stroke="#7895b4"
                  strokeWidth="0.8"
                />

                {/* Macro Inner Boundary */}
                <rect
                  x={macro.position.x + 9}
                  y={macro.position.y + 9}
                  width={Math.max(0, macro.width - 18)}
                  height={Math.max(0, macro.height - 18)}
                  fill="none"
                  stroke="#91abc5"
                  strokeWidth="0.8"
                  strokeDasharray="4 3"
                />

                {/* Macro Label */}
                <text
                  x={macro.position.x + macro.width / 2}
                  y={macro.position.y + macro.height / 2 - 3}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="15"
                  fontWeight="700"
                >
                  {macro.name}
                </text>

                <text
                  x={macro.position.x + macro.width / 2}
                  y={macro.position.y + macro.height / 2 + 17}
                  textAnchor="middle"
                  fill="#c0d2e4"
                  fontSize="12"
                >
                  {macro.type}
                </text>

                <title>
                  {macro.name} | {macro.type} | {macro.status}
                </title>
              </g>
            )
          })}

          {/* I/O Pins */}
          {layers.pins && pins.map((pin) => {
            const pinColor =
              pin.direction === 'input'
                ? '#19b7a5'
                : pin.direction === 'output'
                  ? '#e99b3e'
                  : '#8c9bad'

            return (
              <g key={pin.id}>
                <rect
                  x={pin.position.x - 4}
                  y={pin.position.y - 4}
                  width="8"
                  height="8"
                  fill={pinColor}
                  stroke="#ffffff"
                  strokeWidth="1"
                />

                {zoom >= 1.15 && (
                  <text
                    x={pin.position.x + 9}
                    y={pin.position.y - 8}
                    fill="#d9e7f5"
                    fontSize="10"
                  >
                    {pin.name}
                  </text>
                )}

                <title>
                  {pin.name} | {pin.direction}
                </title>
              </g>
            )
          })}

          {/* Die and Core Labels */}
          <text
            x={die.x + 12}
            y={die.y + 25}
            fill="#a9bfd6"
            fontSize="16"
            fontWeight="700"
            letterSpacing="1"
          >
            DIE AREA
          </text>

          <text
            x={core.x + 8}
            y={core.y - 12}
            fill="#91b6d8"
            fontSize="13"
            fontWeight="700"
          >
            CORE AREA
          </text>

          <text
            x={die.x + die.width - 12}
            y={die.y + die.height - 12}
            textAnchor="end"
            fill="#8ba5c1"
            fontSize="11"
          >
            {die.width} × {die.height} µm
          </text>
        </svg>
      </div>

      {/* Legend */}
      <div className="placement-legend">
        <span>
          <i className="placement-legend-standard" />
          Standard Cells
        </span>

        <span>
          <i className="placement-legend-macro" />
          Macros
        </span>

        <span>
          <i className="placement-legend-input" />
          Input Pins
        </span>

        <span>
          <i className="placement-legend-output" />
          Output Pins
        </span>

        <span>
          <i className="placement-legend-routing" />
          {hasActualRouting ? 'Backend Routing' : 'Estimated Nets'}
        </span>

        {congestion && (
          <span>
            <i className="placement-legend-congestion" />
            Congestion
          </span>
        )}
      </div>

      {/* Footer */}
      <div className="placement-canvas-footer">
        <span>Die: {die.width} × {die.height} µm</span>
        <span>Core: {core.width} × {core.height} µm</span>
        <span>Cells: {standardCells.length}</span>
        <span>Macros: {macros.length}</span>
        <span>Pins: {pins.length}</span>
        <span>Nets: {nets.length}</span>
        <span>
          Routing: {hasActualRouting ? 'Backend' : 'Estimated'}
        </span>
      </div>
    </div>
  )
}

export default PlacementCanvas
