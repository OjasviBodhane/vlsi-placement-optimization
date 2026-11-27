
import type {
  DemoCell,
  DemoNet,
} from '../../data/demo/demoDesign'

interface FloorplanViewProps {
  cells: DemoCell[]
  nets: DemoNet[]
}

function FloorplanView({ cells, nets }: FloorplanViewProps) {
  return (
    <div className="floorplan-container">
      <div className="floorplan-label">
        <span>CHIP FLOORPLAN</span>
        <span>Illustrative Demo Layout</span>
      </div>

      <div className="floorplan-grid">
        <svg
          className="floorplan-connections"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {nets.map((net) => {
            const source = cells.find(
              (cell) => cell.id === net.source,
            )

            const target = cells.find(
              (cell) => cell.id === net.target,
            )

            if (!source || !target) return null

            return (
              <line
                key={net.id}
                x1={source.x + source.width / 2}
                y1={source.y + source.height / 2}
                x2={target.x + target.width / 2}
                y2={target.y + target.height / 2}
                stroke="#64748b"
                strokeWidth="0.45"
                strokeDasharray="1.5 0.8"
                opacity="0.9"
              />
            )
          })}
        </svg>

        {cells.map((cell) => (
          <div
            key={cell.id}
            className="floorplan-cell"
            style={{
              left: `${cell.x}%`,
              top: `${cell.y}%`,
              width: `${cell.width}%`,
              height: `${cell.height}%`,
              backgroundColor: cell.color,
            }}
            title={`${cell.name} (${cell.type})`}
          >
            <strong>{cell.name}</strong>
            <span>{cell.type}</span>
          </div>
        ))}
      </div>

      <div className="floorplan-legend">
        <span>■ Logic</span>
        <span>■ Register</span>
        <span>■ Control</span>
        <span>■ Memory</span>
      </div>

      <div className="floorplan-net-info">
        Sample cells: {cells.length} &nbsp; | &nbsp;
        Sample connections: {nets.length}
      </div>
    </div>
  )
}

export default FloorplanView
