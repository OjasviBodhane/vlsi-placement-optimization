
import {
  SlidersHorizontal,
  Box,
  MapPin,
  Ruler,
  Network,
  Activity,
  Cpu,
  GitBranch,
} from 'lucide-react'

import type { CircuitNode } from '../analyzer/CircuitAnalyzer'
import type { CircuitGraphResponse } from '../../services/api'

interface PropertiesPanelProps {
  activeModule: string
  circuitSelection: CircuitNode | null
  circuitId: string | null
  circuitGraph: CircuitGraphResponse['graph'] | null
}

function PropertiesPanel({
  activeModule,
  circuitSelection,
  circuitId,
  circuitGraph,
}: PropertiesPanelProps) {
  const isCircuitAnalyzer = activeModule === 'Circuit Analyzer'
  const isBackendCircuit = Boolean(circuitId)
  const backendValue = (demoValue: number, graphValue?: number) =>
    isBackendCircuit
      ? graphValue === undefined
        ? 'Unavailable'
        : String(graphValue)
      : String(demoValue)

  return (
    <aside className="properties-panel">
      <div className="properties-header">
        <div>
          <h3>Properties</h3>
          <span>Design Inspector</span>
        </div>

        <SlidersHorizontal size={17} />
      </div>

      <div className="properties-content">

        {isCircuitAnalyzer ? (
          <>
            {/* Circuit Overview */}
            <div className="property-section">
              <div className="property-section-title">
                <Cpu size={16} />
                <span>Circuit Overview</span>
              </div>

              <div className="property-row">
                <span>Design</span>
                <strong>
                  {isBackendCircuit ? 'Uploaded BENCH circuit' : 'sample_top_module'}
                </strong>
              </div>

              <div className="property-row">
                <span>Total Gates</span>
                <strong>
                  {backendValue(
                    4,
                    circuitGraph?.nodes.filter((node) => node.kind === 'gate').length,
                  )}
                </strong>
              </div>

              <div className="property-row">
                <span>Input Ports</span>
                <strong>{backendValue(4, circuitGraph?.inputs.length)}</strong>
              </div>

              <div className="property-row">
                <span>Output Ports</span>
                <strong>{backendValue(1, circuitGraph?.outputs.length)}</strong>
              </div>

              <div className="property-row">
                <span>Connections</span>
                <strong>{backendValue(8, circuitGraph?.edge_count)}</strong>
              </div>

              <div className="property-row">
                <span>Data Source</span>
                <strong>
                  {isBackendCircuit
                    ? circuitGraph ? 'FastAPI backend' : 'Backend unavailable'
                    : 'Demo'}
                </strong>
              </div>
            </div>

            <div className="property-divider" />

            {/* Selected Gate */}
            <div className="property-section">
              <div className="property-section-title">
                <Box size={16} />
                <span>Selected Component</span>
              </div>

              {circuitSelection ? (
                <>
                  <div className="property-row">
                    <span>{isBackendCircuit ? 'Component ID' : 'Gate Name'}</span>
                    <strong>{circuitSelection.name}</strong>
                  </div>

                  <div className="property-row">
                    <span>{isBackendCircuit ? 'Node Type' : 'Gate Type'}</span>
                    <strong>{circuitSelection.type}</strong>
                  </div>

                  {!isBackendCircuit && (
                    <div className="property-row">
                      <span>Component ID</span>
                      <strong>{circuitSelection.id}</strong>
                    </div>
                  )}

                  <div className="property-row">
                    <span>Input Signals</span>
                    <strong>
                      {circuitSelection.inputs.join(', ') || '--'}
                    </strong>
                  </div>

                  <div className="property-row">
                    <span>Output Signal</span>
                    <strong>{circuitSelection.output || '--'}</strong>
                  </div>
                </>
              ) : (
                <div className="property-empty">
                  <Box size={25} strokeWidth={1.5} />
                  <p>No component selected</p>
                  <span>
                    Select a node in the Circuit Analyzer to inspect
                    its properties.
                  </span>
                </div>
              )}
            </div>

            <div className="property-divider" />

            {/* Connectivity */}
            <div className="property-section">
              <div className="property-section-title">
                <GitBranch size={16} />
                <span>Connectivity</span>
              </div>

              <div className="property-row">
                <span>Connected Inputs</span>
                <strong>
                  {circuitSelection
                    ? circuitSelection.inputs.length
                    : '--'}
                </strong>
              </div>

              <div className="property-row">
                <span>Output</span>
                <strong>
                  {circuitSelection?.output || '--'}
                </strong>
              </div>
            </div>

            <div className="property-divider" />

            {/* Demo Information */}
            <div className="property-section">
              <div className="property-section-title">
                <Activity size={16} />
                <span>Analysis Status</span>
              </div>

              <div className="property-row">
                <span>Visualization</span>
                <strong>
                  {isBackendCircuit
                    ? circuitGraph ? 'Backend graph loaded' : 'Graph unavailable'
                    : 'Demo only'}
                </strong>
              </div>

              <div className="property-row">
                <span>Optimization</span>
                <strong>Not implemented</strong>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Existing Design Inspector */}
            <div className="property-section">
              <div className="property-section-title">
                <Box size={16} />
                <span>Selection</span>
              </div>

              <div className="property-empty">
                <Box size={25} strokeWidth={1.5} />
                <p>No object selected</p>
                <span>
                  Select a cell, net or module in the layout viewer
                  to inspect its properties.
                </span>
              </div>
            </div>

            <div className="property-divider" />

            <div className="property-section">
              <div className="property-section-title">
                <MapPin size={16} />
                <span>Position</span>
              </div>

              <div className="property-row">
                <span>X Coordinate</span>
                <strong>--</strong>
              </div>

              <div className="property-row">
                <span>Y Coordinate</span>
                <strong>--</strong>
              </div>
            </div>

            <div className="property-divider" />

            <div className="property-section">
              <div className="property-section-title">
                <Ruler size={16} />
                <span>Dimensions</span>
              </div>

              <div className="property-row">
                <span>Width</span>
                <strong>--</strong>
              </div>

              <div className="property-row">
                <span>Height</span>
                <strong>--</strong>
              </div>
            </div>

            <div className="property-divider" />

            <div className="property-section">
              <div className="property-section-title">
                <Network size={16} />
                <span>Connectivity</span>
              </div>

              <div className="property-row">
                <span>Connected Nets</span>
                <strong>--</strong>
              </div>

              <div className="property-row">
                <span>Connected Cells</span>
                <strong>--</strong>
              </div>
            </div>

            <div className="property-divider" />

            <div className="property-section">
              <div className="property-section-title">
                <Activity size={16} />
                <span>Performance</span>
              </div>

              <div className="property-row">
                <span>Timing</span>
                <strong>--</strong>
              </div>

              <div className="property-row">
                <span>Congestion</span>
                <strong>--</strong>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="properties-footer">
        {isCircuitAnalyzer
          ? circuitSelection
            ? `Inspecting ${circuitSelection.name}`
            : 'Select a gate to view its details'
          : 'Select an object to view its details'}
      </div>
    </aside>
  )
}

export default PropertiesPanel
