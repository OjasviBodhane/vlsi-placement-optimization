
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  FileBarChart,
  Lightbulb,
  Target,
} from 'lucide-react'

import type { OptimizationResult } from '../../types/optimization'
import './reports.css'

interface ProjectReportProps {
  projectName: string
  projectId: string
  result: OptimizationResult
}

const metricDefinitions = [
  {
    key: 'wirelength',
    label: 'Wirelength',
    description: 'Connection length score',
  },
  {
    key: 'congestion',
    label: 'Congestion',
    description: 'Routing congestion score',
  },
  {
    key: 'timing',
    label: 'Timing',
    description: 'Timing score',
  },
  {
    key: 'power',
    label: 'Power',
    description: 'Power score',
  },
  {
    key: 'area',
    label: 'Area',
    description: 'Chip area score',
  },
] as const

export default function ProjectReport({
  projectName,
  projectId,
  result,
}: ProjectReportProps) {
  const solution = result.selectedSolution

  const reportDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  return (
    <main className="project-report">
      {/* Report Header */}
      <header className="report-header">
        <div className="report-header-copy">
          <div className="report-eyebrow">
            <FileBarChart size={15} />

            PROJECT REPORT

            {result.isDemo && (
              <span className="report-demo-badge">
                FRONTEND DEMO
              </span>
            )}
          </div>

          <h1>Optimization Report</h1>

          <p>
            Summary of the selected placement candidate and its
            optimization scores.
          </p>
        </div>

        <div className="report-header-status">
          <CheckCircle2 size={16} />
          Result available
        </div>
      </header>

      {/* Report Overview */}
      <section className="report-overview">
        <div className="report-overview-heading">
          <div>
            <span className="report-section-label">
              REPORT OVERVIEW
            </span>

            <h2>{projectName}</h2>
          </div>

          <div className="report-generated-date">
            <CalendarDays size={16} />
            <span>Generated {reportDate}</span>
          </div>
        </div>

        <div className="report-overview-grid">
          <div className="report-overview-item">
            <span>Project ID</span>
            <strong title={projectId}>{projectId}</strong>
          </div>

          <div className="report-overview-item">
            <span>Selected solution</span>
            <strong>{solution.name}</strong>
          </div>

          <div className="report-overview-item">
            <span>Recommended solution</span>
            <strong>
              Solution {result.recommendedSolutionId}
            </strong>
          </div>

          <div className="report-overview-item">
            <span>Report status</span>

            <strong className="report-status-ready">
              <CheckCircle2 size={14} />
              Available
            </strong>
          </div>
        </div>
      </section>

      {/* Selected Objectives */}
      <section className="report-section">
        <div className="report-section-heading">
          <div className="report-section-icon">
            <Target size={18} />
          </div>

          <div>
            <span className="report-section-label">
              OPTIMIZATION CONFIGURATION
            </span>

            <h2>Selected design objectives</h2>
          </div>
        </div>

        {result.selectedObjectives.length > 0 ? (
          <div className="report-objective-list">
            {result.selectedObjectives.map((objective) => (
              <span
                className="report-objective-chip"
                key={objective}
              >
                <CheckCircle2 size={13} />
                {objective}
              </span>
            ))}
          </div>
        ) : (
          <p className="report-empty-message">
            No optimization objectives were selected.
          </p>
        )}
      </section>

      {/* Optimization Metrics */}
      <section className="report-section">
        <div className="report-section-heading">
          <div className="report-section-icon">
            <Activity size={18} />
          </div>

          <div>
            <span className="report-section-label">
              PLACEMENT PERFORMANCE
            </span>

            <h2>Selected solution metrics</h2>

            <p>Illustrative relative scores · Lower is better</p>
          </div>
        </div>

        <div className="report-metrics-grid">
          {metricDefinitions.map((metric) => {
            const value = solution[metric.key]

            return (
              <article
                className="report-metric-card"
                key={metric.key}
              >
                <span className="report-metric-name">
                  {metric.label}
                </span>

                <strong className="report-metric-value">
                  {value}
                  <small>/100</small>
                </strong>

                <div className="report-metric-track">
                  <span
                    style={{ width: `${value}%` }}
                  />
                </div>

                <span className="report-metric-description">
                  {metric.description}
                </span>
              </article>
            )
          })}
        </div>

        <p className="report-metric-note">
          These values are sample scores used by the frontend
          demonstration. They are not measured wirelength,
          congestion, timing, power or area values from a
          physical-design tool.
        </p>
      </section>

      {/* Selected Solution */}
      <section className="report-section">
        <div className="report-section-heading">
          <div className="report-section-icon">
            <CheckCircle2 size={18} />
          </div>

          <div>
            <span className="report-section-label">
              SELECTED PLACEMENT
            </span>

            <h2>{solution.name}</h2>

            <p>{solution.subtitle}</p>
          </div>
        </div>

        <div className="report-selected-solution">
          <div className="report-solution-main">
            <span className="report-solution-tag">
              {solution.tag}
            </span>

            <strong>{solution.name}</strong>

            <span>{solution.subtitle}</span>
          </div>

          <div className="report-solution-status">
            <CheckCircle2 size={16} />

            {solution.id === result.recommendedSolutionId
              ? 'Recommended and selected'
              : 'Selected by user'}
          </div>
        </div>
      </section>

      {/* Explainability */}
      <section className="report-section">
        <div className="report-section-heading">
          <div className="report-section-icon">
            <Lightbulb size={18} />
          </div>

          <div>
            <span className="report-section-label">
              EXPLAINABILITY
            </span>

            <h2>Why this solution?</h2>
          </div>
        </div>

        <div className="report-explanation">
          <Lightbulb size={19} />

          <p>{solution.explanation}</p>
        </div>
      </section>

      {/* Report Footer */}
      <footer className="report-footer">
        <div>
          <strong>Chip Replacement Studio</strong>

          <span>
            Intelligent Multi-Objective Chip Placement Optimization
          </span>
        </div>

        <span>
          {result.isDemo
            ? 'Frontend demonstration report'
            : 'Optimization report'}
        </span>
      </footer>
    </main>
  )
}
