import { useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable
  );
}

export function useKeyboardShortcuts() {
  const { openQuickCapture, toggleSearch, quickCaptureOpen, searchOpen } = useApp();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;

      // Cmd/Ctrl + K -> Global Search
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleSearch();
        return;
      }

      // Cmd/Ctrl + Shift + A or Cmd/Ctrl + E -> Quick Capture
      if (mod && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openQuickCapture();
        return;
      }

      // Single-key shortcuts only when not typing and no dialog open
      if (!mod && !e.altKey && !isTypingTarget(e.target) && !quickCaptureOpen && !searchOpen) {
        if (e.key.toLowerCase() === 'n') {
          e.preventDefault();
          openQuickCapture();
        } else if (e.key === '/') {
          e.preventDefault();
          toggleSearch();
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [openQuickCapture, toggleSearch, quickCaptureOpen, searchOpen]);
}
