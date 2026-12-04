import {
  LayoutDashboard,
  FolderKanban,
  GitBranch,
  CircuitBoard,
  Cpu,
  ChartNoAxesCombined,
  BrainCircuit,
  FileText,
  Settings,
} from 'lucide-react'

const navigationItems = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Projects & Benchmarks', icon: FolderKanban },
  { label: 'Circuit Analysis', icon: GitBranch },
  { label: 'Chip Layout', icon: CircuitBoard },
  { label: 'Optimization', icon: Cpu },
  { label: 'Results & Explainability', icon: ChartNoAxesCombined },
  { label: 'Edge AI', icon: BrainCircuit },
  { label: 'Reports', icon: FileText },
]

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">V</div>
        <div>
          <h2>Chip Replacement</h2>
          <span>Placement Intelligence</span>
        </div>
      </div>

      <div className="sidebar-section-label">WORKSPACE</div>

      <nav className="sidebar-navigation">
        {navigationItems.map((item, index) => {
          const Icon = item.icon

          return (
            <button
              key={item.label}
              className={`sidebar-link ${index === 0 ? 'active' : ''}`}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-bottom">
        <button className="sidebar-link">
          <Settings size={19} />
          <span>Settings</span>
        </button>
        <div className="sidebar-version">Chip Placement Studio · v1.0</div>
      </div>
    </aside>
  )
}

export default Sidebar