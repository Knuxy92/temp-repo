import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ThemeToggle'

interface TopbarProps {
  title: string
  description: string
  breadcrumb?: string
  sidebarHidden?: boolean
  onOpenMenu: () => void
  onToggleSidebar?: () => void
  actions?: React.ReactNode
}

export function Topbar({
  title,
  description,
  breadcrumb,
  sidebarHidden = false,
  onOpenMenu,
  onToggleSidebar,
  actions,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border bg-paper/90 px-4 py-2 backdrop-blur md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMenu}
        aria-label="เปิดเมนู"
      >
        <Menu className="size-5" aria-hidden="true" />
      </Button>

      {onToggleSidebar ? (
        <Button
          variant="outline"
          size="icon"
          className="hidden lg:inline-flex"
          onClick={onToggleSidebar}
          aria-label={sidebarHidden ? 'แสดงแถบเมนู' : 'ซ่อนแถบเมนู'}
          aria-expanded={!sidebarHidden}
          title={sidebarHidden ? 'แสดงแถบเมนู' : 'ซ่อนแถบเมนู'}
        >
          {sidebarHidden ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
        </Button>
      ) : null}

      <div className="min-w-0 flex-1">
        {breadcrumb ? (
          <nav aria-label="เส้นทางหน้า" className="truncate text-[12px] font-medium text-ink-soft">
            {breadcrumb}
          </nav>
        ) : null}
        <h1 className="truncate text-[length:var(--text-h2)] font-semibold text-ink">{title}</h1>
        <p className="hidden truncate text-[length:var(--text-micro)] text-ink-soft md:block">{description}</p>
      </div>

      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      <ThemeToggle />
    </header>
  )
}
