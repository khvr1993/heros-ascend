/**
 * Pausable timer scheduler so opening the Pause Menu genuinely freezes
 * dice throws, hop sequences, clash banners, and AI turns, then resumes
 * right where it left off.
 */
interface ScheduledTask {
  id: number;
  callback: () => void;
  remainingMs: number;
  startedAt: number;
  handle: number | null;
}

export class PausableScheduler {
  private tasks = new Map<number, ScheduledTask>();
  private nextId = 1;
  private paused = false;

  public schedule(callback: () => void, delayMs: number): number {
    const id = this.nextId++;
    const safeDelay = Math.max(0, Math.round(delayMs));
    const task: ScheduledTask = {
      id,
      callback,
      remainingMs: safeDelay,
      startedAt: Date.now(),
      handle: null,
    };

    this.tasks.set(id, task);
    if (!this.paused) {
      this.armTask(task);
    }
    return id;
  }

  private armTask(task: ScheduledTask) {
    task.startedAt = Date.now();
    task.handle = window.setTimeout(() => {
      this.tasks.delete(task.id);
      task.callback();
    }, task.remainingMs);
  }

  public pause() {
    if (this.paused) return;
    this.paused = true;
    const now = Date.now();
    this.tasks.forEach((task) => {
      if (task.handle !== null) {
        window.clearTimeout(task.handle);
        task.handle = null;
        const elapsed = now - task.startedAt;
        task.remainingMs = Math.max(0, task.remainingMs - elapsed);
      }
    });
  }

  public resume() {
    if (!this.paused) return;
    this.paused = false;
    this.tasks.forEach((task) => {
      if (task.handle === null) {
        this.armTask(task);
      }
    });
  }

  public cancel(id: number) {
    const task = this.tasks.get(id);
    if (!task) return;
    if (task.handle !== null) {
      window.clearTimeout(task.handle);
    }
    this.tasks.delete(id);
  }

  public clearAll() {
    this.tasks.forEach((task) => {
      if (task.handle !== null) {
        window.clearTimeout(task.handle);
      }
    });
    this.tasks.clear();
  }

  public isPaused(): boolean {
    return this.paused;
  }
}
