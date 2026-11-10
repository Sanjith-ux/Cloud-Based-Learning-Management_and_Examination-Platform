import { useEffect, useCallback, useRef } from 'react';

interface ExamSecurityOptions {
  onViolation?: (type: string) => void;
  maxViolations?: number;
  onMaxViolations?: () => void;
}

export function useExamSecurity(options: ExamSecurityOptions = {}) {
  const { onViolation, maxViolations = 3, onMaxViolations } = options;
  const violationCount = useRef(0);
  const isActive = useRef(false);

  const recordViolation = useCallback((type: string) => {
    violationCount.current++;
    onViolation?.(type);
    if (violationCount.current >= maxViolations) {
      onMaxViolations?.();
    }
  }, [onViolation, maxViolations, onMaxViolations]);

  const enterFullscreen = useCallback(async () => {
    try { await document.documentElement.requestFullscreen(); } catch {}
  }, []);

  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    if (!isActive.current) return;

    const onContextMenu = (e: MouseEvent) => { e.preventDefault(); recordViolation('Right-click attempt'); };

    const onKeyDown = (e: KeyboardEvent) => {
      const blocked = [
        e.ctrlKey && ['c','v','a','f','p','s','u'].includes(e.key),
        e.ctrlKey && e.shiftKey && ['I','J','C'].includes(e.key),
        e.key === 'F12',
        e.key === 'PrintScreen',
        e.altKey && e.key === 'Tab',
      ];
      if (blocked.some(Boolean)) {
        e.preventDefault(); e.stopPropagation();
        if (e.key === 'F12' || (e.ctrlKey && e.shiftKey)) recordViolation('DevTools attempt');
      }
    };

    const onVisibility = () => { if (document.hidden) recordViolation('Tab switch detected'); };
    const onBlur = () => recordViolation('Window focus lost');
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isActive.current) {
        recordViolation('Fullscreen exited');
        setTimeout(enterFullscreen, 1000);
      }
    };
    const onCopy = (e: ClipboardEvent) => { e.preventDefault(); recordViolation('Copy attempt'); };
    const onPaste = (e: ClipboardEvent) => e.preventDefault();

    const devToolsInterval = setInterval(() => {
      if (window.outerWidth - window.innerWidth > 160 || window.outerHeight - window.innerHeight > 160)
        recordViolation('Developer tools detected');
    }, 3000);

    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);

    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      clearInterval(devToolsInterval);
    };
  }, [recordViolation, enterFullscreen]);

  const activate = useCallback(async () => {
    isActive.current = true;
    await enterFullscreen();
  }, [enterFullscreen]);

  const deactivate = useCallback(() => {
    isActive.current = false;
    exitFullscreen();
    violationCount.current = 0;
  }, [exitFullscreen]);

  return { activate, deactivate, violationCount, enterFullscreen };
}
