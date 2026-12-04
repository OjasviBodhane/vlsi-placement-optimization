
import { useState } from 'react'
import {
  CircuitBoard,
  House,
  FolderPlus,
  FolderOpen,
  Clock3,
  Cpu,
  Plus,
  ArrowUpRight,
  ChevronRight,
  Settings,
  Activity,
  HardDrive,
  X,
  Minus,
  Maximize2,
} from 'lucide-react'

import '../../styles/project-launcher.css'

import {
  getProjects,
  type Project,
} from '../../services/projectStorage'

interface ProjectLauncherProps {
  onCreateProject: (name: string) => void
  onOpenProject: (project: Project) => void
}

function ProjectLauncher({
  onCreateProject,
  onOpenProject,
}: ProjectLauncherProps) {
  const [showCreate, setShowCreate] = useState(false)
  const [showOpen, setShowOpen] = useState(false)
  const [projectName, setProjectName] = useState('')
  const [activeNav, setActiveNav] = useState('Home')

  const [recentProjects] = useState<Project[]>(() => getProjects())

  function createProject() {
    const name = projectName.trim()

    if (!name) return

    onCreateProject(name)
    setShowCreate(false)
    setProjectName('')
  }

  function openProject(project: Project) {
    onOpenProject(project)
    setShowOpen(false)
  }

  function handleNavigation(item: string) {
    setActiveNav(item)

    if (item === 'New Project') {
      setShowCreate(true)
    }

    if (item === 'Open Project' || item === 'Recent Projects') {
      setShowOpen(true)
    }
  }

  return (
    <main className="project-launcher">

      {/* Application Title Bar */}

      <header className="app-titlebar">
        <div className="app-titlebar-brand">
          <div className="app-titlebar-logo">
            <CircuitBoard size={19} />
          </div>

          <span>CHIP REPLACEMENT STUDIO</span>
          <span className="app-version">v1.0</span>
        </div>

        <div className="app-window-controls">
          <button type="button" aria-label="Minimize">
            <Minus size={15} />
          </button>
          <button type="button" aria-label="Maximize">
            <Maximize2 size={13} />
          </button>
          <button type="button" aria-label="Close">
            <X size={15} />
          </button>
        </div>
      </header>

      <div className="launcher-shell">

        {/* Left Navigation */}

        <aside className="launcher-sidebar">
          <div className="sidebar-section-label">WORKSPACE</div>

          <nav className="launcher-nav">

            <button
              className={`launcher-nav-item ${activeNav === 'Home' ? 'active' : ''}`}
              onClick={() => handleNavigation('Home')}
            >
              <House size={17} />
              <span>Home</span>
            </button>

            <button
              className={`launcher-nav-item ${activeNav === 'New Project' ? 'active' : ''}`}
              onClick={() => handleNavigation('New Project')}
            >
              <FolderPlus size={17} />
              <span>New Project</span>
            </button>

            <button
              className={`launcher-nav-item ${activeNav === 'Open Project' ? 'active' : ''}`}
              onClick={() => handleNavigation('Open Project')}
            >
              <FolderOpen size={17} />
              <span>Open Project</span>
            </button>

            <button
              className={`launcher-nav-item ${activeNav === 'Recent Projects' ? 'active' : ''}`}
              onClick={() => handleNavigation('Recent Projects')}
            >
              <Clock3 size={17} />
              <span>Recent Projects</span>
            </button>

          </nav>

          <div className="sidebar-bottom">
            <button className="launcher-nav-item">
              <Settings size={17} />
              <span>Settings</span>
            </button>

            <div className="sidebar-version">
              <span className="sidebar-online-dot" />
              Application Ready
              <small>Version 1.0.0</small>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}

        <section className="launcher-main">

          <div className="launcher-page-heading">
            <div>
              <div className="launcher-breadcrumb">
                WORKSPACE <ChevronRight size={12} /> HOME
              </div>

              <h1>Design Workspace</h1>
              <p>
                Create, manage and optimize your semiconductor designs.
              </p>
            </div>

            <div className="workspace-indicator">
              <span />
              LOCAL WORKSPACE
            </div>
          </div>

          {/* Welcome Panel */}

          <section className="launcher-hero">

            <div className="hero-content">
              <div className="hero-tag">
                <Cpu size={14} />
                INTELLIGENT VLSI DESIGN ENVIRONMENT
              </div>

              <h2>
                Welcome to your
                <br />
                <span>Chip Design Studio.</span>
              </h2>

              <p>
                Start a new semiconductor design project or continue
                working on an existing design in your workspace.
              </p>

              <div className="hero-actions">
                <button
                  className="hero-primary-button"
                  onClick={() => setShowCreate(true)}
                >
                  <Plus size={17} />
                  New Design
                </button>

                <button
                  className="hero-secondary-button"
                  onClick={() => setShowOpen(true)}
                >
                  <FolderOpen size={17} />
                  Open Design
                </button>
              </div>
            </div>

            {/* Illustrative Chip Preview */}

            <div className="hero-chip-preview">
              <div className="chip-preview-label">
                <span className="preview-live-dot" />
                ILLUSTRATIVE DEMO PREVIEW
              </div>

              <div className="chip-visual">
                <div className="chip-outer">
                  <div className="chip-inner">

                    <div className="chip-block block-one">CPU</div>
                    <div className="chip-block block-two">MEM</div>
                    <div className="chip-block block-three">I/O</div>
                    <div className="chip-block block-four">DSP</div>
                    <div className="chip-center">
                      <CircuitBoard size={30} />
                      <span>CORE</span>
                    </div>
                    <div className="chip-block block-five">BUS</div>
                    <div className="chip-block block-six">CTRL</div>

                  </div>
                </div>

                <div className="chip-coordinate coordinate-top">
                  X: 1200 · Y: 800
                </div>

                <div className="chip-coordinate coordinate-bottom">
                  PHYSICAL DESIGN VIEW
                </div>
              </div>
            </div>

          </section>

          {/* Quick Actions */}

          <section className="launcher-quick-actions">
            <div className="section-heading">
              <h3>Quick Actions</h3>
              <span>START WORKING</span>
            </div>

            <div className="quick-action-grid">

              <button
                className="quick-action-card"
                onClick={() => setShowCreate(true)}
              >
                <div className="quick-action-icon blue">
                  <FolderPlus size={20} />
                </div>

                <div>
                  <h4>Create New Project</h4>
                  <p>Start a fresh VLSI design workspace</p>
                </div>

                <ArrowUpRight size={16} />
              </button>

              <button
                className="quick-action-card"
                onClick={() => setShowOpen(true)}
              >
                <div className="quick-action-icon purple">
                  <FolderOpen size={20} />
                </div>

                <div>
                  <h4>Open Existing Project</h4>
                  <p>Continue with a saved design</p>
                </div>

                <ArrowUpRight size={16} />
              </button>

            </div>
          </section>

          {/* Recent Projects Table */}

          <section className="launcher-recent-section">

            <div className="section-heading">
              <div>
                <h3>Recent Projects</h3>
                <p>Your recently accessed design workspaces</p>
              </div>

              <span className="project-count">
                {recentProjects.length} PROJECTS
              </span>
            </div>

            <div className="projects-table-wrapper">
              <table className="projects-table">
                <thead>
                  <tr>
                    <th>PROJECT NAME</th>
                    <th>DESIGN TYPE</th>
                    <th>LAST OPENED</th>
                    <th>STATUS</th>
                    <th />
                  </tr>
                </thead>

                <tbody>
                  {recentProjects.length === 0 ? (
                    <tr>
                      <td colSpan={5}>
                        <div className="projects-table-empty">
                          <HardDrive size={24} />
                          <strong>No projects yet</strong>
                          <span>
                            Create a new project to get started.
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    recentProjects.map((project) => (
                      <tr
                        key={project.id}
                        onClick={() => openProject(project)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          <div className="project-name-cell">
                            <div className="project-file-icon">
                              <CircuitBoard size={17} />
                            </div>

                            <strong>{project.name}</strong>
                          </div>
                        </td>

                        <td>{project.designType}</td>

                        <td>
                          {new Date(project.lastOpened).toLocaleString()}
                        </td>

                        <td>
                          <span className="project-status">
                            <span />
                            {project.status}
                          </span>
                        </td>

                        <td>
                          <ChevronRight size={16} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </section>

          {/* Footer */}

          <footer className="launcher-main-footer">
            <span>
              <Activity size={13} />
              SYSTEM STATUS: READY
            </span>

            <span>CHIP REPLACEMENT STUDIO · VLSI DESIGN ENVIRONMENT</span>
          </footer>

        </section>
      </div>

      {/* Create Project Dialog */}

      {showCreate && (
        <div
          className="project-dialog-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowCreate(false)
            }
          }}
        >
          <div className="project-dialog">
            <div className="dialog-header">
              <div className="dialog-icon">
                <CircuitBoard size={21} />
              </div>

              <button
                className="dialog-close"
                onClick={() => setShowCreate(false)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <h3>Create New Design Project</h3>

            <p>
              Enter a project name to initialize your VLSI design workspace.
            </p>

            <label htmlFor="project-name">PROJECT NAME</label>

            <input
              id="project-name"
              autoFocus
              type="text"
              placeholder="Example: RISC-V Processor"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') createProject()
              }}
            />

            <div className="project-dialog-actions">
              <button
                className="dialog-cancel"
                onClick={() => {
                  setShowCreate(false)
                  setProjectName('')
                }}
              >
                Cancel
              </button>

              <button
                className="dialog-create"
                onClick={createProject}
                disabled={!projectName.trim()}
              >
                Create Project
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Open Existing Project Dialog */}

      {showOpen && (
        <div
          className="project-dialog-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowOpen(false)
            }
          }}
        >
          <div className="project-dialog open-project-dialog">
            <div className="dialog-header">
              <div className="dialog-icon">
                <FolderOpen size={21} />
              </div>

              <button
                className="dialog-close"
                onClick={() => setShowOpen(false)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <h3>Open Existing Project</h3>

            <p>
              Select a saved VLSI design project to continue working.
            </p>

            <div className="open-project-list">
              {recentProjects.length === 0 ? (
                <div className="open-project-empty">
                  <HardDrive size={25} />
                  <strong>No saved projects</strong>
                  <span>Create a new project to get started.</span>
                </div>
              ) : (
                recentProjects.map((project) => (
                  <button
                    key={project.id}
                    className="open-project-item"
                    onClick={() => openProject(project)}
                  >
                    <div className="project-file-icon">
                      <CircuitBoard size={19} />
                    </div>

                    <div className="open-project-details">
                      <strong>{project.name}</strong>
                      <span>
                        {project.designType} · {project.status}
                      </span>
                    </div>

                    <ChevronRight size={17} />
                  </button>
                ))
              )}
            </div>

            <div className="project-dialog-actions">
              <button
                className="dialog-cancel"
                onClick={() => setShowOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Application Status Bar */}

      <footer className="app-statusbar">
        <div>
          <span className="statusbar-dot" />
          Ready
        </div>

        <div>
          <HardDrive size={13} />
          Local Workspace
        </div>

        <div>Chip Replacement Studio v1.0.0</div>
      </footer>

    </main>
  )
}

export default ProjectLauncher
