
import type {
  PhysicalDesign,
  PhysicalCell,
  Point,
} from '../../types/physicalDesign'

interface PhysicalDesignViewProps {
  design: PhysicalDesign
}

const metalColors: Record<string, string> = {
  Metal2: '#d97706',
  Metal3: '#0891b2',
  Metal4: '#2563eb',
  Metal5: '#9333ea',
  Metal6: '#dc8b27',
}

const cellColors: Record<string, string> = {
  NAND2: '#4f83cc',
  NOR2: '#328b91',
  DFF: '#8b70bd',
  MUX2: '#c28b43',
  INV: '#548c69',
  XOR2: '#b66c8a',
}

function getElementCenter(
  id: string,
  cells: PhysicalCell[],
  pins: PhysicalDesign['pins'],
): Point | null {
  const cell = cells.find((item) => item.id === id)

  if (cell) {
    return {
      x: cell.position.x + cell.width / 2,
      y: cell.position.y + cell.height / 2,
    }
  }

  const pin = pins.find((item) => item.id === id)

  return pin ? pin.position : null
}

function PhysicalDesignView({ design }: PhysicalDesignViewProps) {
  const { die, core, cells, pins, nets, rows, powerRings } = design

  const standardCells = cells.filter(
    (cell) => cell.kind === 'standard-cell',
  )

  const macros = cells.filter(
    (cell) => cell.kind === 'macro',
  )

  return (
    <div
      className="physical-design-container"
      style={{
        width: '100%',
        minWidth: 0,
        maxWidth: '100%',
        overflow: 'hidden',
      }}
    >
      <div className="physical-design-heading">
        <div>
          <strong>{design.name}</strong>
          <span>Physical Design Layout · {design.units}</span>
        </div>

        <span className="physical-design-badge">
          ILLUSTRATIVE DEMO
        </span>
      </div>

      <div
        className="physical-design-viewport"
        style={{
          width: '100%',
          maxWidth: '100%',
          maxHeight: '440px',
          minHeight: 0,
          overflow: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
          borderRadius: '6px',
        }}
      >
        <svg
          className="physical-design-svg"
          viewBox={`-45 -45 ${die.width + 90} ${die.height + 90}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Illustrative VLSI physical design layout"
          style={{
            display: 'block',
            width: '100%',
            height: 'auto',
            maxHeight: '420px',
            flexShrink: 0,
          }}
        >
          <defs>
            <pattern
              id="physical-grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#dce3eb"
                strokeWidth="0.8"
              />
            </pattern>
          </defs>

          {/* Die background */}
          <rect
            x={die.x}
            y={die.y}
            width={die.width}
            height={die.height}
            fill="#f1f4f8"
            stroke="#334155"
            strokeWidth="4"
          />

          <rect
            x={die.x}
            y={die.y}
            width={die.width}
            height={die.height}
            fill="url(#physical-grid)"
          />

          {/* Core area */}
          <rect
            x={core.x}
            y={core.y}
            width={core.width}
            height={core.height}
            fill="#ffffff"
            stroke="#64748b"
            strokeWidth="2"
            strokeDasharray="9 5"
          />

          {/* Placement rows */}
          {rows.map((row) => (
            <g key={row.id}>
              <rect
                x={core.x}
                y={row.y}
                width={core.width}
                height={row.height}
                fill="#e8edf4"
                opacity="0.65"
              />

              {Array.from(
                { length: Math.floor(core.width / 20) },
                (_, index) => (
                  <line
                    key={`${row.id}-${index}`}
                    x1={core.x + index * 20}
                    y1={row.y}
                    x2={core.x + index * 20}
                    y2={row.y + row.height}
                    stroke="#cbd5e1"
                    strokeWidth="0.5"
                  />
                ),
              )}
            </g>
          ))}

          {/* Power rings */}
          {powerRings.map((ring) => (
            <rect
              key={ring.id}
              x={core.x + ring.offset}
              y={core.y + ring.offset}
              width={core.width - ring.offset * 2}
              height={core.height - ring.offset * 2}
              fill="none"
              stroke={metalColors[ring.layer] ?? '#64748b'}
              strokeWidth={ring.width}
              opacity="0.8"
            />
          ))}

          {/* Net routing */}
          {nets.map((net) => {
            const source = getElementCenter(
              net.source,
              cells,
              pins,
            )

            if (!source) return null

            return (
              <g key={net.id}>
                {net.targets.map((targetId) => {
                  const target = getElementCenter(
                    targetId,
                    cells,
                    pins,
                  )

                  if (!target) return null

                  const middleX = (source.x + target.x) / 2

                  return (
                    <polyline
                      key={`${net.id}-${targetId}`}
                      points={`${source.x},${source.y} ${middleX},${source.y} ${middleX},${target.y} ${target.x},${target.y}`}
                      fill="none"
                      stroke={
                        metalColors[net.layer ?? ''] ?? '#64748b'
                      }
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.7"
                    />
                  )
                })}
              </g>
            )
          })}

          {/* Standard cells */}
          {standardCells.map((cell) => (
            <g key={cell.id}>
              <rect
                x={cell.position.x}
                y={cell.position.y}
                width={cell.width}
                height={cell.height}
                rx="1.5"
                fill={cellColors[cell.type] ?? '#64748b'}
                stroke="#ffffff"
                strokeWidth="1.5"
              >
                <title>
                  {cell.name} · {cell.type} · {cell.status}
                </title>
              </rect>

              <line
                x1={cell.position.x + 4}
                y1={cell.position.y + 5}
                x2={cell.position.x + cell.width - 4}
                y2={cell.position.y + 5}
                stroke="#ffffff"
                strokeWidth="1"
                opacity="0.5"
              />
            </g>
          ))}

          {/* Macro blocks */}
          {macros.map((macro) => (
            <g key={macro.id}>
              <rect
                x={macro.position.x}
                y={macro.position.y}
                width={macro.width}
                height={macro.height}
                rx="3"
                fill="#263e5c"
                stroke="#e0a84d"
                strokeWidth="4"
              />

              <rect
                x={macro.position.x + 7}
                y={macro.position.y + 7}
                width={macro.width - 14}
                height={macro.height - 14}
                fill="none"
                stroke="#8ba2bd"
                strokeWidth="1"
                strokeDasharray="5 3"
              />

              <text
                x={macro.position.x + macro.width / 2}
                y={macro.position.y + macro.height / 2 - 3}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="17"
                fontWeight="600"
              >
                {macro.name}
              </text>

              <text
                x={macro.position.x + macro.width / 2}
                y={macro.position.y + macro.height / 2 + 19}
                textAnchor="middle"
                fill="#cbd5e1"
                fontSize="12"
              >
                {macro.type}
              </text>
            </g>
          ))}

          {/* I/O pins */}
          {pins.map((pin) => (
            <g key={pin.id}>
              <rect
                x={pin.position.x - 6}
                y={pin.position.y - 6}
                width="12"
                height="12"
                fill={
                  pin.direction === 'input'
                    ? '#0d9488'
                    : pin.direction === 'output'
                      ? '#d97706'
                      : '#64748b'
                }
                stroke="#ffffff"
                strokeWidth="1.5"
              >
                <title>
                  {pin.name} · {pin.direction}
                </title>
              </rect>
            </g>
          ))}

          {/* Die and core labels */}
          <text
            x={die.x + 12}
            y={die.y + 25}
            fill="#334155"
            fontSize="16"
            fontWeight="700"
          >
            DIE AREA
          </text>

          <text
            x={core.x + 8}
            y={core.y - 12}
            fill="#475569"
            fontSize="13"
            fontWeight="600"
          >
            CORE AREA
          </text>
        </svg>
      </div>

      {/* Layout legend */}
      <div className="physical-design-legend">
        <span><i className="legend-standard" /> Standard Cells</span>
        <span><i className="legend-macro" /> Macros</span>
        <span><i className="legend-input" /> Input Pins</span>
        <span><i className="legend-output" /> Output Pins</span>
        <span><i className="legend-routing" /> Routing</span>
      </div>

      {/* Layout information */}
      <div className="physical-design-footer">
        <span>Die: {die.width} × {die.height} µm</span>
        <span>Core: {core.width} × {core.height} µm</span>
        <span>Standard cells: {standardCells.length}</span>
        <span>Macros: {macros.length}</span>
        <span>Rows: {rows.length}</span>
        <span>Nets: {nets.length}</span>
      </div>
    </div>
  )
}

export default PhysicalDesignView
