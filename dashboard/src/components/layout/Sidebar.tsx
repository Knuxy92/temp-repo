import { NavLink } from 'react-router-dom'
import { BarChart3, Database, LogOut, ShoppingCart, Table2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useAuth } from '@/hooks/useAuth'
import { BRAND_LABEL, NAV_ITEMS } from '@/lib/config'
import { cn } from '@/lib/utils'

const ICONS = [BarChart3, Database, Table2]

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-lg bg-primary text-on-brand">
        <ShoppingCart className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="text-[length:var(--text-sm)] leading-tight font-semibold text-ink">{BRAND_LABEL}</p>
        <p className="text-[length:var(--text-micro)] leading-tight text-ink-soft">
          ภาพรวมยอดขาย
        </p>
      </div>
    </div>
  )
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="เมนูหลัก" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item, index) => {
        const Icon = ICONS[index]
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[length:var(--text-sm)] font-medium transition-colors',
                isActive
                  ? 'bg-soft font-semibold text-primary'
                  : 'text-ink-soft hover:bg-paper hover:text-ink',
              )
            }
          >
            <Icon className="size-4" aria-hidden="true" />
            {item.label}
          </NavLink>
        )
      })}
    </nav>
  )
}

function AccountFooter() {
  const { logout } = useAuth()

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <Button variant="outline" size="sm" onClick={logout} className="justify-start gap-2">
        <LogOut className="size-4" aria-hidden="true" />
        ออกจากระบบ
      </Button>
    </div>
  )
}

export function Sidebar({ hidden = false }: { hidden?: boolean }) {
  if (hidden) return null

  return (
    <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col justify-between overflow-y-auto border-r border-border bg-card px-4 py-5 lg:flex">
      <div className="flex flex-col gap-8">
        <BrandMark />
        <NavList />
      </div>
      <AccountFooter />
    </aside>
  )
}

interface MobileSidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MobileSidebar({ open, onOpenChange }: MobileSidebarProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="flex w-[260px] flex-col justify-between bg-card px-4 py-5">
        <SheetTitle className="sr-only">เมนูหลัก</SheetTitle>
        <div className="flex flex-col gap-8">
          <BrandMark />
          <NavList onNavigate={() => onOpenChange(false)} />
        </div>
        <AccountFooter />
      </SheetContent>
    </Sheet>
  )
}
