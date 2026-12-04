
import { useMemo, useState } from 'react'
import {
  Activity,
  Cpu,
  RotateCcw,
  Play,
  Layers,
  Network,
  Info,
  CheckCircle2,
} from 'lucide-react'

import PlacementCanvas from './PlacementCanvas'
import {
  createPlacementDemo,
  type PlacementMode,
} from '../../data/demo/placementDemo'

import './placement.css'

function PlacementEngine() {
  const [mode, setMode] = useState<PlacementMode>('initial')
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null)
  const [hasGenerated, setHasGenerated] = useState(false)

  const design = useMemo(
    () => createPlacementDemo(mode),
    [mode],
  )

  const selectedCell = design.cells.find(
    (cell) => cell.id === selectedCellId,
  )

  const standardCells = design.cells.filter(
    (cell) => cell.kind === 'standard-cell',
  )

  const macros = design.cells.filter(
    (cell) => cell.kind === 'macro',
  )

  const handleGenerate = () => {
    setMode('optimized')
    setSelectedCellId(null)
    setHasGenerated(true)
  }

  const handleReset = () => {
    setMode('initial')
    setSelectedCellId(null)
    setHasGenerated(false)
  }

  const handleModeChange = (nextMode: PlacementMode) => {
    setMode(nextMode)
    setSelectedCellId(null)
    setHasGenerated(nextMode === 'optimized')
  }

  return (
    <div className="placement-engine">

      {/* Module Header */}
      <div className="placement-engine-header">
        <div className="placement-engine-title">
          <div className="placement-engine-icon">
            <Cpu size={21} />
          </div>

          <div>
            <h2>Placement Engine</h2>
            <p>
              Physical cell placement and layout visualization
            </p>
          </div>
        </div>

        <div className="placement-engine-status">
          <span className="placement-status-dot" />
          Frontend Demo Mode
        </div>
      </div>

      {/* Information Banner */}
      <div className="placement-info-banner">
        <Info size={17} />

        <span>
          This module currently uses illustrative placement data.
          Backend placement algorithms are not connected yet.
        </span>
      </div>

      {/* Toolbar */}
      <div className="placement-toolbar">

        <div className="placement-toolbar-group">
          <button
            className={`placement-toolbar-button ${
              mode === 'initial' ? 'active' : ''
            }`}
            onClick={() => handleModeChange('initial')}
          >
            <Layers size={15} />
            Initial Placement
          </button>

          <button
            className={`placement-toolbar-button ${
              mode === 'optimized' ? 'active' : ''
            }`}
            onClick={() => handleModeChange('optimized')}
          >
            <Activity size={15} />
            Optimized Placement
          </button>
        </div>

        <div className="placement-toolbar-group">
          <button
            className="placement-run-button"
            onClick={handleGenerate}
          >
            <Play size={15} />
            Generate Placement
          </button>

          <button
            className="placement-reset-button"
            onClick={handleReset}
          >
            <RotateCcw size={15} />
            Reset
          </button>
        </div>

      </div>

      {/* Placement Summary */}
      <div className="placement-summary">

        <div className="placement-summary-card">
          <Cpu size={18} />
          <div>
            <span>Standard Cells</span>
            <strong>{standardCells.length}</strong>
          </div>
        </div>

        <div className="placement-summary-card">
          <Layers size={18} />
          <div>
            <span>Macros</span>
            <strong>{macros.length}</strong>
          </div>
        </div>

        <div className="placement-summary-card">
          <Network size={18} />
          <div>
            <span>Connections</span>
            <strong>{design.nets.length}</strong>
          </div>
        </div>

        <div className="placement-summary-card">
          <CheckCircle2 size={18} />
          <div>
            <span>Placement State</span>
            <strong>
              {mode === 'initial' ? 'Initial' : 'Demo Optimized'}
            </strong>
          </div>
        </div>

      </div>

      {/* Main Workspace */}
      <div className="placement-workspace">

        <div className="placement-main-panel">
          <PlacementCanvas
            design={design}
            selectedCellId={selectedCellId}
            onSelectCell={setSelectedCellId}
          />
        </div>

        {/* Properties Panel */}
        <aside className="placement-properties">

          <div className="placement-properties-header">
            <h3>Cell Properties</h3>
            <span>INSPECTOR</span>
          </div>

          {selectedCell ? (
            <div className="placement-selected-details">

              <div className="placement-selected-icon">
                <Cpu size={22} />
              </div>

              <h4>{selectedCell.name}</h4>
              <span className="placement-cell-type">
                {selectedCell.type}
              </span>

              <div className="placement-property-list">

                <div>
                  <span>Cell ID</span>
                  <strong>{selectedCell.id}</strong>
                </div>

                <div>
                  <span>Kind</span>
                  <strong>{selectedCell.kind}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>{selectedCell.status}</strong>
                </div>

                <div>
                  <span>X Position</span>
                  <strong>
                    {selectedCell.position.x} µm
                  </strong>
                </div>

                <div>
                  <span>Y Position</span>
                  <strong>
                    {selectedCell.position.y} µm
                  </strong>
                </div>

                <div>
                  <span>Width</span>
                  <strong>{selectedCell.width} µm</strong>
                </div>

                <div>
                  <span>Height</span>
                  <strong>{selectedCell.height} µm</strong>
                </div>

                <div>
                  <span>Orientation</span>
                  <strong>{selectedCell.orientation}</strong>
                </div>

              </div>
            </div>
          ) : (
            <div className="placement-empty-selection">
              <Cpu size={32} />

              <strong>No Cell Selected</strong>

              <p>
                Select a standard cell or macro from the chip
                layout to inspect its properties.
              </p>
            </div>
          )}

        </aside>

      </div>

      {/* Bottom Status */}
      <div className="placement-bottom-status">
        <div>
          <span className="placement-status-dot" />
          {hasGenerated
            ? 'Demo placement generated successfully'
            : 'Initial placement loaded'}
        </div>

        <span>
          {design.cells.length} total components
        </span>
      </div>

    </div>
  )
}

export default PlacementEngine
