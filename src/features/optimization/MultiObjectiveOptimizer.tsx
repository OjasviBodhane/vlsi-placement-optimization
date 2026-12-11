
import { useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Gauge,
  GitCompareArrows,
  Info,
  Lightbulb,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react'

import './optimization.css'

type Objective = 'Wirelength' | 'Congestion' | 'Timing' | 'Power' | 'Area'
type SolutionId = 'A' | 'B' | 'C'

const objectives: {
  id: Objective
  title: string
  description: string
}[] = [
  {
    id: 'Wirelength',
    title: 'Reduce wirelength',
    description: 'Keep connections between circuit components shorter.',
  },
  {
    id: 'Congestion',
    title: 'Reduce congestion',
    description: 'Avoid overcrowded areas and give routing more space.',
  },
  {
    id: 'Timing',
    title: 'Improve timing',
    description: 'Help signals travel through the circuit faster.',
  },
  {
    id: 'Power',
    title: 'Reduce power',
    description: 'Lower the estimated power consumption.',
  },
  {
    id: 'Area',
    title: 'Reduce chip area',
    description: 'Use the available chip space more efficiently.',
  },
]

const solutions: {
  id: SolutionId
  name: string
  subtitle: string
  tag: string
  wirelength: number
  congestion: number
  timing: number
  power: number
  area: number
  explanation: string
  color: string
}[] = [
  {
    id: 'A',
    name: 'Solution A',
    subtitle: 'Connection focused',
    tag: 'Low wirelength',
    wirelength: 68,
    congestion: 74,
    timing: 82,
    power: 79,
    area: 72,
    explanation:
      'This candidate prioritizes shorter connections. It may be useful when reducing total wirelength is important, but its congestion and timing scores are less favorable.',
    color: 'blue',
  },
  {
    id: 'B',
    name: 'Solution B',
    subtitle: 'Routing focused',
    tag: 'Low congestion',
    wirelength: 78,
    congestion: 62,
    timing: 76,
    power: 75,
    area: 80,
    explanation:
      'This candidate gives routing more breathing room. It is useful when reducing crowded routing regions is an important design requirement.',
    color: 'purple',
  },
  {
    id: 'C',
    name: 'Solution C',
    subtitle: 'Balanced candidate',
    tag: 'Balanced trade-off',
    wirelength: 74,
    congestion: 69,
    timing: 72,
    power: 73,
    area: 75,
    explanation:
      'This candidate offers a balanced trade-off across the five example measurements. It avoids focusing on only one design requirement.',
    color: 'green',
  },
]

const objectiveMetricMap: Record<Objective, keyof typeof solutions[number]> = {
  Wirelength: 'wirelength',
  Congestion: 'congestion',
  Timing: 'timing',
  Power: 'power',
  Area: 'area',
}

function getRecommendedSolution(
  selectedObjectives: Objective[],
): SolutionId {
  if (selectedObjectives.length === 0) return 'C'

  const rankedSolutions = solutions.map((solution) => {
    const total = selectedObjectives.reduce((sum, objective) => {
      return sum + Number(solution[objectiveMetricMap[objective]])
    }, 0)

    return {
      id: solution.id,
      average: total / selectedObjectives.length,
    }
  })

  rankedSolutions.sort((a, b) => a.average - b.average)

  return rankedSolutions[0].id
}

function ChipPreview({
  variant,
  selected,
}: {
  variant: SolutionId
  selected: boolean
}) {
  const cellCount = 48

  return (
    <div
      className={`optimizer-chip-preview optimizer-chip-${variant.toLowerCase()} ${
        selected ? 'is-selected' : ''
      }`}
      aria-label={`Illustrative chip placement for solution ${variant}`}
    >
      <div className="optimizer-chip-topline">
        <span>CORE AREA</span>
        <span>DEMO LAYOUT</span>
      </div>

      <div className="optimizer-chip-frame">
        <div className="optimizer-chip-pins optimizer-pins-top">
          {Array.from({ length: 12 }, (_, index) => (
            <i key={index} />
          ))}
        </div>

        <div className="optimizer-chip-pins optimizer-pins-bottom">
          {Array.from({ length: 12 }, (_, index) => (
            <i key={index} />
          ))}
        </div>

        <div className="optimizer-chip-pins optimizer-pins-left">
          {Array.from({ length: 8 }, (_, index) => (
            <i key={index} />
          ))}
        </div>

        <div className="optimizer-chip-pins optimizer-pins-right">
          {Array.from({ length: 8 }, (_, index) => (
            <i key={index} />
          ))}
        </div>

        <svg
          className="optimizer-chip-wires"
          viewBox="0 0 240 150"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M18 30 H85 V70 H145 V35 H220" />
          <path d="M20 112 H72 V82 H160 V118 H220" />
          <path d="M45 12 V55 H110 V135" />
          <path d="M190 12 V55 H130 V95 H45" />
          <path d="M12 75 H55 V25 H170 V75 H225" />
          <path d="M90 12 V42 H205 V132" />
        </svg>

        <div className="optimizer-chip-cells">
          {Array.from({ length: cellCount }, (_, index) => (
            <span
              className={`optimizer-chip-cell cell-${
                (index *
                  (variant === 'A' ? 3 : variant === 'B' ? 5 : 7) +
                  index) %
                5
              }`}
              key={index}
            />
          ))}
        </div>

        <div className="optimizer-chip-macro macro-one">MEM</div>
        <div className="optimizer-chip-macro macro-two">CTRL</div>
      </div>

      <div className="optimizer-chip-legend">
        <span>
          <i className="legend-standard" /> Standard cells
        </span>
        <span>
          <i className="legend-macro" /> Macro blocks
        </span>
        <span>
          <i className="legend-wire" /> Signal paths
        </span>
      </div>
    </div>
  )
}

function MetricBar({
  label,
  value,
}: {
  label: string
  value: number
}) {
  const score = 100 - value

  return (
    <div className="optimizer-metric">
      <div className="optimizer-metric-label">
        <span>{label}</span>
        <strong>{value}/100</strong>
      </div>
      <div className="optimizer-metric-track">
        <span style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}

interface MultiObjectiveOptimizerProps {
  onOptimizationResultChange: (
    result: import('../../types/optimization').OptimizationResult | null
  ) => void
}

export default function MultiObjectiveOptimizer({
  onOptimizationResultChange,
}: MultiObjectiveOptimizerProps) {
  const [selectedObjectives, setSelectedObjectives] =
    useState<Objective[]>(objectives.map((item) => item.id))

  const [hasRun, setHasRun] = useState(false)

  const [selectedSolution, setSelectedSolution] =
    useState<SolutionId>('C')

  const recommendedId = getRecommendedSolution(selectedObjectives)

  const selected =
    solutions.find((solution) => solution.id === selectedSolution) ??
    solutions[2]

  const recommendedSolution =
    solutions.find((solution) => solution.id === recommendedId) ??
    solutions[2]

  const toggleObjective = (objective: Objective) => {
    setSelectedObjectives((current) =>
      current.includes(objective)
        ? current.filter((item) => item !== objective)
        : [...current, objective],
    )
  }

  const runDemo = () => {
  if (selectedObjectives.length === 0) return

  setSelectedSolution(recommendedId)
  setHasRun(true)

  const recommendedSolution = solutions.find(
    (solution) => solution.id === recommendedId
  ) ?? solutions[2]

  onOptimizationResultChange({
    selectedObjectives,
    selectedSolution: recommendedSolution,
    recommendedSolutionId: recommendedId,
    isDemo: true,
  })
}
  const resetDemo = () => {
  setHasRun(false)
  setSelectedSolution('C')
  setSelectedObjectives(objectives.map((item) => item.id))

  onOptimizationResultChange(null)
}

  return (
    <main className="optimizer-page">
      <header className="optimizer-header">
        <div className="optimizer-heading-copy">
          <div className="optimizer-eyebrow">
            <span className="optimizer-status-dot" />
            INTELLIGENT PHYSICAL DESIGN
            <span className="optimizer-demo-badge">FRONTEND DEMO</span>
          </div>

          <h1>Multi-Objective Optimizer</h1>

          <p>
            Find and compare different ways to arrange circuit components
            on a chip. Choose what matters most, explore the alternatives,
            and understand the trade-offs before selecting a placement.
          </p>
        </div>

        <div className="optimizer-header-actions">
          {hasRun && (
            <button
              className="optimizer-reset-button"
              onClick={resetDemo}
              type="button"
            >
              <RotateCcw size={14} />
              Reset demo
            </button>
          )}

          <button
            className="optimizer-run-button"
            disabled={selectedObjectives.length === 0}
            onClick={runDemo}
            type="button"
          >
            <Play size={15} />
            Run Demo Optimization
          </button>
        </div>
      </header>

      <section className="optimizer-intro-strip">
        <div className="optimizer-intro-icon">
          <Info size={18} />
        </div>
        <div>
          <strong>What does this module do?</strong>
          <p>
            The positions of circuit components affect connection length,
            congestion, speed, power and chip area. This tool demonstrates
            different placement choices and helps compare their trade-offs.
          </p>
        </div>
      </section>

      <section className="optimizer-config-layout">
        <div className="optimizer-step-heading">
          <div className="optimizer-step-number">01</div>
          <div>
            <h2>What matters most for your chip?</h2>
            <p>
              Select one or more things you want to improve in your design.
            </p>
          </div>
        </div>

        <div className="optimizer-config-grid">
          <div className="optimizer-config-card">
            <div className="optimizer-config-card-heading">
              <Target size={17} />
              <div>
                <strong>Design objectives</strong>
                <span>
                  You can select multiple objectives.
                </span>
              </div>
              <b>{selectedObjectives.length}/5</b>
            </div>

            <div className="optimizer-objective-grid">
              {objectives.map((objective) => (
                <label
                  className="optimizer-objective-option"
                  key={objective.id}
                >
                  <input
                    type="checkbox"
                    checked={selectedObjectives.includes(objective.id)}
                    onChange={() => toggleObjective(objective.id)}
                  />
                  <span>
                    <strong>{objective.title}</strong>
                    <small>{objective.description}</small>
                  </span>
                </label>
              ))}
            </div>

            {selectedObjectives.length === 0 && (
              <p className="optimizer-goal-detail">
                <Info size={14} />
                Select at least one objective to continue.
              </p>
            )}

            {selectedObjectives.length > 0 && (
              <p className="optimizer-goal-detail">
                <Lightbulb size={14} />
                Your placement suggestions will consider all{' '}
                {selectedObjectives.length} selected objectives together.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="optimizer-results-section">
        <div className="optimizer-step-heading">
          <div className="optimizer-step-number">02</div>
          <div>
            <h2>Compare placement solutions</h2>
            <p>
              {hasRun
                ? 'Explore the sample candidates and select one to inspect.'
                : 'Run optimization to see different placement alternatives.'}
            </p>
          </div>

          {hasRun && (
            <span className="optimizer-results-ready">DEMO RESULTS</span>
          )}
        </div>

        {!hasRun ? (
          <div className="optimizer-before-run">
            <div className="optimizer-before-run-icon">
              <GitCompareArrows size={28} />
            </div>
            <div>
              <strong>Your placement alternatives will appear here</strong>
              <p>
                Select the design objectives that matter to you and click
                “Run Demo Optimization” to compare three sample layouts,
                their measurements and their trade-offs.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="optimizer-solution-grid">
              {solutions.map((solution) => (
                <button
                  className={`optimizer-solution-card ${
                    selectedSolution === solution.id ? 'active' : ''
                  }`}
                  key={solution.id}
                  onClick={() => {
                    setSelectedSolution(solution.id)
                    onOptimizationResultChange({
                        selectedObjectives,
                        selectedSolution: solution,
                        recommendedSolutionId: recommendedId,
                        isDemo: true,
                    })
                }}
                  type="button"
                >
                  <div className="optimizer-solution-card-heading">
                    <div>
                      <strong>{solution.name}</strong>
                      <span>{solution.subtitle}</span>
                    </div>

                    {solution.id === recommendedId && (
                      <span className="optimizer-recommended-tag">
                        <CheckCircle2 size={12} />
                        Suggested
                      </span>
                    )}
                  </div>

                  <ChipPreview
                    variant={solution.id}
                    selected={selectedSolution === solution.id}
                  />

                  <div className="optimizer-solution-card-footer">
                    <span>{solution.tag}</span>
                    <span>
                      {selectedSolution === solution.id
                        ? 'Selected'
                        : 'View details'}
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="optimizer-comparison-layout">
              <div className="optimizer-comparison-card">
                <div className="optimizer-panel-title">
                  <div>
                    <h3>Performance comparison</h3>
                    <p>Illustrative relative scores · lower is better</p>
                  </div>
                  <Gauge size={19} />
                </div>

                <div className="optimizer-comparison-table-wrap">
                  <table className="optimizer-comparison-table">
                    <thead>
                      <tr>
                        <th>Measurement</th>
                        {solutions.map((solution) => (
                          <th key={solution.id}>{solution.id}</th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {([
                        ['Wirelength', 'wirelength'],
                        ['Congestion', 'congestion'],
                        ['Timing', 'timing'],
                        ['Power', 'power'],
                        ['Area', 'area'],
                      ] as const).map(([label, key]) => (
                        <tr
                          key={key}
                          className={
                            selectedObjectives.some(
                              (objective) =>
                                objectiveMetricMap[objective] === key,
                            )
                              ? 'optimizer-active-objective'
                              : ''
                          }
                        >
                          <td>{label}</td>

                          {solutions.map((solution) => (
                            <td
                              className={
                                selectedSolution === solution.id
                                  ? 'selected-column'
                                  : ''
                              }
                              key={solution.id}
                            >
                              {solution[key]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="optimizer-table-note">
                  Example scores are for interface demonstration only.
                  They are not measured physical-design results.
                </p>
              </div>

              <div className="optimizer-insight-card">
                <div className="optimizer-panel-title">
                  <div>
                    <h3>Selected solution insights</h3>
                    <p>
                      {selected.name} · {selected.subtitle}
                    </p>
                  </div>
                  <Activity size={19} />
                </div>

                <div className="optimizer-selected-metrics">
                  <MetricBar
                    label="Wirelength"
                    value={selected.wirelength}
                  />
                  <MetricBar
                    label="Congestion"
                    value={selected.congestion}
                  />
                  <MetricBar
                    label="Timing"
                    value={selected.timing}
                  />
                  <MetricBar
                    label="Power"
                    value={selected.power}
                  />
                  <MetricBar
                    label="Area"
                    value={selected.area}
                  />
                </div>

                <div className="optimizer-explanation">
                  <Lightbulb size={17} />
                  <p>{selected.explanation}</p>
                </div>
              </div>
            </div>

            <div className="optimizer-recommendation">
              <div className="optimizer-recommendation-icon">
                <CheckCircle2 size={21} />
              </div>

              <div>
                <span>OBJECTIVE-BASED SUGGESTION</span>
                <strong>
                  {recommendedSolution.name} is suggested based on your
                  selected objectives.
                </strong>
                <p>
                  Selected objectives: {selectedObjectives.join(', ')}.
                  Review the measurements and trade-offs before choosing
                  your final placement.
                </p>
              </div>

              <ArrowDown size={18} />
            </div>
          </>
        )}
      </section>

      <footer className="optimizer-footer-note">
        <Info size={15} />
        <span>
          Frontend demonstration only. Real placement candidates,
          objective values, Pareto analysis and recommendations will come
          from the connected optimization backend.
        </span>
      </footer>
    </main>
  )
}
