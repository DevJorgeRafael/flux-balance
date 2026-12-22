export interface UndoToastRequest {
  message: string;
  actionLabel: string;
  durationMs?: number;
  onUndo?: () => void | Promise<void>;
  onCommit?: () => void | Promise<void>;
}

export interface UndoToastState {
  id: number;
  message: string;
  actionLabel: string;
  durationMs: number;
}

interface UndoToastDeps {
  now?: () => number;
  setTimeoutFn?: (callback: () => void, delayMs: number) => unknown;
  clearTimeoutFn?: (handle: unknown) => void;
}

export const UNDO_TOAST_DEFAULT_DURATION_MS = 5000;

type Listener = () => void;

interface ActiveToast extends UndoToastState {
  onUndo?: UndoToastRequest['onUndo'];
  onCommit?: UndoToastRequest['onCommit'];
}

/**
 * Una sola mini-notificación con Deshacer a la vez: al mostrar otra, la
 * anterior se confirma de inmediato. El temporizador se puede pausar (p. ej.
 * con la app en segundo plano) sin perder el tiempo restante.
 */
export class UndoToastStore {
  private readonly now: () => number;
  private readonly setTimeoutFn: (callback: () => void, delayMs: number) => unknown;
  private readonly clearTimeoutFn: (handle: unknown) => void;

  private listeners = new Set<Listener>();
  private active: ActiveToast | null = null;
  private snapshot: UndoToastState | null = null;
  private nextId = 1;
  private timer: unknown = null;
  private startedAt = 0;
  private remainingMs = 0;
  private paused = false;

  constructor(deps: UndoToastDeps = {}) {
    this.now = deps.now ?? (() => Date.now());
    this.setTimeoutFn =
      deps.setTimeoutFn ?? ((callback, delayMs) => setTimeout(callback, delayMs));
    this.clearTimeoutFn =
      deps.clearTimeoutFn ??
      ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): UndoToastState | null => this.snapshot;

  getRemainingMs(): number {
    if (!this.active) return 0;
    if (this.paused) return this.remainingMs;
    return Math.max(0, this.remainingMs - (this.now() - this.startedAt));
  }

  show(request: UndoToastRequest): number {
    this.commitActive();

    const durationMs = request.durationMs ?? UNDO_TOAST_DEFAULT_DURATION_MS;
    const active: ActiveToast = {
      id: this.nextId,
      message: request.message,
      actionLabel: request.actionLabel,
      durationMs,
      onUndo: request.onUndo,
      onCommit: request.onCommit,
    };
    this.nextId += 1;
    this.active = active;
    this.snapshot = {
      id: active.id,
      message: active.message,
      actionLabel: active.actionLabel,
      durationMs: active.durationMs,
    };
    this.remainingMs = durationMs;
    this.paused = false;
    this.schedule(durationMs);
    this.emit();

    return active.id;
  }

  undo(): void {
    const active = this.active;
    if (!active) return;

    this.clearTimer();
    this.active = null;
    this.snapshot = null;
    this.paused = false;
    this.emit();

    try {
      void active.onUndo?.();
    } catch {
      // El llamador decide cómo reportar el fallo de la restauración.
    }
  }

  dismiss(): void {
    this.commitActive();
    this.emit();
  }

  pause(): void {
    if (!this.active || this.paused) return;

    this.remainingMs = this.getRemainingMs();
    this.paused = true;
    this.clearTimer();
  }

  resume(): void {
    if (!this.active || !this.paused) return;

    this.paused = false;
    this.schedule(this.remainingMs);
  }

  private schedule(delayMs: number): void {
    this.clearTimer();
    this.startedAt = this.now();
    this.remainingMs = delayMs;
    this.timer = this.setTimeoutFn(() => {
      this.timer = null;
      this.commitActive();
      this.emit();
    }, delayMs);
  }

  private commitActive(): void {
    const active = this.active;
    if (!active) return;

    this.clearTimer();
    this.active = null;
    this.snapshot = null;
    this.paused = false;

    try {
      void active.onCommit?.();
    } catch {
      // Confirmar no debe romper nunca la interfaz.
    }
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      this.clearTimeoutFn(this.timer);
      this.timer = null;
    }
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}
