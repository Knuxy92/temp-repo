import { useState, type ReactNode } from 'react'
import { SIDEBAR_HIDDEN_KEY } from '@/lib/config'
import { MobileSidebar, Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

interface AppShellProps {
  title: string
  description: string
  breadcrumb?: string
  actions?: ReactNode
  children: ReactNode
}

function readSidebarHidden(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_HIDDEN_KEY) === '1'
  } catch {
    return false
  }
}

export function AppShell({ title, description, breadcrumb, actions, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarHidden, setSidebarHidden] = useState<boolean>(readSidebarHidden)

  function toggleSidebar() {
    setSidebarHidden((prev) => {
      const next = !prev
      try {
        localStorage.setItem(SIDEBAR_HIDDEN_KEY, next ? '1' : '0')
      } catch {
        // Ignore storage failures in restricted contexts.
      }
      return next
    })
  }

  return (
    <div className="flex min-h-dvh bg-paper">
      <a href="#main-content" className="skip-link">
        ข้ามไปเนื้อหาหลัก
      </a>
      <Sidebar hidden={sidebarHidden} />
      <MobileSidebar open={menuOpen} onOpenChange={setMenuOpen} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={title}
          description={description}
          breadcrumb={breadcrumb}
          sidebarHidden={sidebarHidden}
          onOpenMenu={() => setMenuOpen(true)}
          onToggleSidebar={toggleSidebar}
          actions={actions}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 md:px-6"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
