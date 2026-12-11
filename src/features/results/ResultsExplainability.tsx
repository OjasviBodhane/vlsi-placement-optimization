
import type { OptimizationResult } from '../../types/optimization'
import type { PhysicalDesign } from '../../types/physicalDesign'
import PhysicalDesignView from '../../components/floorplan/PhysicalDesignView'

import './results.css'

interface ResultsExplainabilityProps {
  result: OptimizationResult
  design: PhysicalDesign
}

function ResultsExplainability({
  result,
  design,
}: ResultsExplainabilityProps) {
  const solution = result.selectedSolution

  const metrics = [
    { label: 'Wirelength', value: solution.wirelength },
    { label: 'Congestion', value: solution.congestion },
    { label: 'Timing', value: solution.timing },
    { label: 'Power', value: solution.power },
    { label: 'Area', value: solution.area },
  ]

  return (
    <main className="results-page">
      <header className="results-header">
        <div>
          <span className="results-eyebrow">
            OPTIMIZATION ANALYSIS
          </span>
          <h1>Results & Explainability</h1>
          <p>
            Review the selected placement candidate, its performance
            measurements and the reasons behind its selection.
          </p>
        </div>

        <span className="results-demo-badge">
          {result.isDemo ? 'FRONTEND DEMO' : 'BACKEND RESULT'}
        </span>
      </header>

      <section className="results-selected-card">
        <div>
          <span className="results-section-label">
            SELECTED PLACEMENT
          </span>
          <h2>{solution.name}</h2>
          <p>{solution.subtitle}</p>
        </div>

        <span className="results-candidate-tag">
          Candidate {solution.id}
        </span>
      </section>

      <section className="results-metrics-section">
        <div className="results-section-heading">
          <div>
            <h2>Performance metrics</h2>
            <p>Relative example scores · lower is better</p>
          </div>
        </div>

        <div className="results-metrics-grid">
          {metrics.map((metric) => (
            <div className="results-metric-card" key={metric.label}>
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
              <div className="results-metric-track">
                <span
                  style={{
                    width: `${Math.max(0, Math.min(100, 100 - metric.value))}%`,
                  }}
                />
              </div>
              <small>Illustrative score / 100</small>
            </div>
          ))}
        </div>
      </section>

      <section className="results-placement-section">
        <div className="results-section-heading">
          <div>
            <h2>Physical placement</h2>
            <p>
              Chip layout associated with the displayed result.
            </p>
          </div>
        </div>

        <PhysicalDesignView design={design} />
      </section>

      <section className="results-explanation-section">
        <div className="results-explanation-card">
          <span className="results-section-label">
            SELECTED OBJECTIVES
          </span>
          <h2>Optimization goals</h2>
          <div className="results-objective-list">
            {result.selectedObjectives.map((objective) => (
              <span key={objective}>{objective}</span>
            ))}
          </div>
        </div>

        <div className="results-explanation-card">
          <span className="results-section-label">
            SOLUTION EXPLANATION
          </span>
          <h2>Why this candidate?</h2>
          <p>{solution.explanation}</p>
        </div>
      </section>

      <footer className="results-disclaimer">
        {result.isDemo
          ? 'These measurements and explanations are illustrative frontend demo data. They are not actual backend optimization or GNN explainability results.'
          : 'Results supplied by the connected optimization backend.'}
      </footer>
    </main>
  )
}

export default ResultsExplainability
