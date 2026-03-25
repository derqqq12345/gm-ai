'use client'

import { X, Keyboard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getShortcutText, KeyboardShortcut } from '@/hooks/useKeyboardShortcuts'

interface ShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
  shortcuts: KeyboardShortcut[]
}

export function ShortcutsModal({ isOpen, onClose, shortcuts }: ShortcutsModalProps) {
  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md">
        <div className="bg-background rounded-lg border shadow-lg">
          {/* Header */}
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div className="flex items-center gap-2">
              <Keyboard className="h-5 w-5" />
              <h2 className="text-lg font-semibold">키보드 단축키</h2>
            </div>
            <button
              onClick={onClose}
              className="rounded-md p-2 hover:bg-muted transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
            {shortcuts.map((shortcut, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-2"
              >
                <span className="text-sm text-foreground">
                  {shortcut.description}
                </span>
                <kbd className="px-3 py-1.5 text-xs font-medium text-muted-foreground bg-muted border border-border rounded-md">
                  {getShortcutText(shortcut)}
                </kbd>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="border-t px-6 py-4">
            <Button onClick={onClose} className="w-full">
              확인
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

