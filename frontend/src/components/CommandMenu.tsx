import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  LayoutDashboard,
  Folder,
  Sparkles,
  Layers,
  UserRound,
  LogOut,
  CornerDownLeft,
  X,
} from 'lucide-react'
import type { Project } from '../services/api'
import './CommandMenu.css'

export interface CommandItem {
  id: string
  label: string
  description?: string
  group: 'Navigate' | 'Projects' | 'Account'
  keywords?: string
  icon: typeof Sparkles
  action: () => void
}

interface CommandMenuProps {
  open: boolean
  onClose: () => void
  projects: Project[]
  onDashboard: () => void
  onProjects: () => void
  onCompanion: () => void
  onTemplates: () => void
  onOpenProject: (project: Project) => void
  onEditProfile: () => void
  onLogout: () => void
}

export function CommandMenu({
  open,
  onClose,
  projects,
  onDashboard,
  onProjects,
  onCompanion,
  onTemplates,
  onOpenProject,
  onEditProfile,
  onLogout,
}: CommandMenuProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      {
        id: 'nav-dashboard',
        label: 'Dashboard',
        description: 'Return to your creative home',
        group: 'Navigate',
        keywords: 'home start overview',
        icon: LayoutDashboard,
        action: onDashboard,
      },
      {
        id: 'nav-projects',
        label: 'My Projects',
        description: 'Browse and manage all projects',
        group: 'Navigate',
        keywords: 'folders stories poems',
        icon: Folder,
        action: onProjects,
      },
      {
        id: 'nav-companion',
        label: 'AI Companion',
        description: 'Open chat and writing studio',
        group: 'Navigate',
        keywords: 'chat write bibble ai studio',
        icon: Sparkles,
        action: onCompanion,
      },
      {
        id: 'nav-templates',
        label: 'Templates',
        description: 'Start from a story, poem or song blueprint',
        group: 'Navigate',
        keywords: 'blueprint starter prompt',
        icon: Layers,
        action: onTemplates,
      },
      ...projects.slice(0, 8).map((project) => ({
        id: `project-${project.id}`,
        label: project.title,
        description: project.project_type,
        group: 'Projects' as const,
        keywords: project.description || '',
        icon: Folder,
        action: () => onOpenProject(project),
      })),
      {
        id: 'account-profile',
        label: 'Edit profile',
        description: 'Update your display name',
        group: 'Account',
        keywords: 'account name settings',
        icon: UserRound,
        action: onEditProfile,
      },
      {
        id: 'account-logout',
        label: 'Log out',
        description: 'Sign out of Bibble',
        group: 'Account',
        keywords: 'sign out exit',
        icon: LogOut,
        action: onLogout,
      },
    ]

    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return base

    return base.filter((item) =>
      `${item.label} ${item.description || ''} ${item.keywords || ''}`
        .toLowerCase()
        .includes(trimmed)
    )
  }, [
    onCompanion,
    onDashboard,
    onEditProfile,
    onLogout,
    onOpenProject,
    onProjects,
    onTemplates,
    projects,
    query,
  ])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  if (!open) return null

  const runItem = (item?: CommandItem) => {
    if (!item) return
    onClose()
    item.action()
  }

  const groups: CommandItem['group'][] = ['Navigate', 'Projects', 'Account']

  return (
    <div
      className="bibble-cmd-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="bibble-cmd-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
      >
        <div className="bibble-cmd-search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Jump to a page, project, or action..."
            aria-label="Search commands"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                onClose()
              } else if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((index) =>
                  items.length ? (index + 1) % items.length : 0
                )
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((index) =>
                  items.length
                    ? (index - 1 + items.length) % items.length
                    : 0
                )
              } else if (event.key === 'Enter') {
                event.preventDefault()
                runItem(items[activeIndex])
              }
            }}
          />
          <button
            type="button"
            className="bibble-cmd-close"
            onClick={onClose}
            aria-label="Close command menu"
          >
            <X size={16} />
          </button>
        </div>

        <div className="bibble-cmd-list" role="listbox">
          {items.length === 0 ? (
            <div className="bibble-cmd-empty">
              No matching pages or projects.
            </div>
          ) : (
            groups.map((group) => {
              const groupItems = items.filter((item) => item.group === group)
              if (groupItems.length === 0) return null

              return (
                <div key={group} className="bibble-cmd-group">
                  <div className="bibble-cmd-group-label">{group}</div>
                  {groupItems.map((item) => {
                    const flatIndex = items.indexOf(item)
                    const Icon = item.icon
                    const isActive = flatIndex === activeIndex

                    return (
                      <button
                        type="button"
                        key={item.id}
                        role="option"
                        aria-selected={isActive}
                        className={`bibble-cmd-item ${isActive ? 'active' : ''}`}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => runItem(item)}
                      >
                        <span className="bibble-cmd-item-icon" aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        <span className="bibble-cmd-item-text">
                          <strong>{item.label}</strong>
                          {item.description && (
                            <small>{item.description}</small>
                          )}
                        </span>
                        {isActive && (
                          <span className="bibble-cmd-enter" aria-hidden="true">
                            <CornerDownLeft size={14} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>

        <div className="bibble-cmd-footer">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
        </div>
      </section>
    </div>
  )
}
