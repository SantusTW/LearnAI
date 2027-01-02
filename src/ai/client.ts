/** The game's side of the background thread. */
import { lang } from '../text/lang.ts';
import type { CallName, Calls } from './worker.ts';

export class BrainClient {
  private readonly worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: lang });
  private readonly waiting = new Map<number, { ok: (v: never) => void; fail: (e: Error) => void }>();
  private count = 0;
  /** The ready-trained machine has arrived. */
  ready = false;

  constructor() {
    this.worker.onmessage = (e: MessageEvent<{ id: number; result?: never; error?: string }>) => {
      const job = this.waiting.get(e.data.id);
      this.waiting.delete(e.data.id);
      if (e.data.error !== undefined) job?.fail(new Error(e.data.error));
      else job?.ok(e.data.result as never);
    };
    this.worker.onerror = (e) => {
      for (const job of this.waiting.values()) job.fail(new Error(e.message || 'The training thread stopped.'));
      this.waiting.clear();
    };
  }

  call<K extends CallName>(name: K, args: Calls[K]['args']): Promise<Calls[K]['result']> {
    const id = ++this.count;
    return new Promise((ok, fail) => {
      this.waiting.set(id, { ok: ok as (v: never) => void, fail });
      this.worker.postMessage({ id, name, args });
    });
  }

  /** Whoever still waits for an answer never gets one: that world is over. */
  end(): void {
    this.worker.terminate();
    this.waiting.clear();
  }

  /** Loads the ready-trained machine for the first room. */
  async loadTrained(): Promise<void> {
    const res = await fetch(import.meta.env.BASE_URL + `trained-${lang}.bin`);
    if (!res.ok) throw new Error(`trained-${lang}.bin, ${res.status}`);
    await this.call('load', { data: await res.arrayBuffer() });
    this.ready = true;
  }
}
