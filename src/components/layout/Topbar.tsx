
import { Bell, Search } from 'lucide-react'

function Topbar() {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div>
          <h2>Chip Placement Studio</h2>
          <p>Integrated circuit analysis and placement workflow</p>
        </div>
      </div>

      <div className="topbar-right">
        <button className="topbar-icon" aria-label="Search">
          <Search size={19} />
        </button>

        <button
          className="topbar-icon notification-button"
          aria-label="Notifications"
        >
          <Bell size={19} />
          <span className="notification-dot" />
        </button>
      </div>
    </header>
  )
}

export default Topbar
