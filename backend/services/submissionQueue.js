/**
 * Bounded Asynchronous Submission Queue (Phase 1).
 * Protects external execution providers from burst overload with:
 * - Configurable max concurrency
 * - Bounded queue size (fails fast with 503 when saturated)
 * - Transient infrastructure retry with short backoff
 * - Live queue telemetry (active, queued, completed, failed, retried)
 */
class SubmissionQueue {
  constructor({ concurrency = 4, maxQueueSize = 50, maxRetries = 1, retryDelayMs = 250 } = {}) {
    this.concurrency = Math.max(1, Number(concurrency) || 4);
    this.maxQueueSize = Math.max(1, Number(maxQueueSize) || 50);
    this.maxRetries = Math.max(0, Number(maxRetries) || 0);
    this.retryDelayMs = Math.max(0, Number(retryDelayMs) || 250);
    this.active = 0;
    this.queue = [];
    this.stats = {
      enqueued: 0,
      completed: 0,
      failed: 0,
      retried: 0,
      rejected: 0,
    };
  }

  enqueue(fn, { label = 'judge_job' } = {}) {
    if (this.queue.length >= this.maxQueueSize) {
      this.stats.rejected += 1;
      const err = new Error('Judge queue is temporarily full. Please retry shortly.');
      err.statusCode = 503;
      err.isInfrastructure = true;
      return Promise.reject(err);
    }

    this.stats.enqueued += 1;
    return new Promise((resolve, reject) => {
      this.queue.push({ fn, resolve, reject, label, attempt: 0 });
      this._drain();
    });
  }

  _drain() {
    while (this.active < this.concurrency && this.queue.length > 0) {
      const task = this.queue.shift();
      this.active += 1;
      this._runTask(task);
    }
  }

  async _runTask(task) {
    try {
      const result = await task.fn();
      this.stats.completed += 1;
      task.resolve(result);
    } catch (err) {
      const retryable = Boolean(err && err.isInfrastructure) && task.attempt < this.maxRetries;
      if (retryable) {
        task.attempt += 1;
        this.stats.retried += 1;
        await new Promise((r) => setTimeout(r, this.retryDelayMs * task.attempt));
        this.queue.unshift(task);
      } else {
        this.stats.failed += 1;
        task.reject(err);
      }
    } finally {
      this.active -= 1;
      this._drain();
    }
  }

  getStatus() {
    return {
      concurrency: this.concurrency,
      maxQueueSize: this.maxQueueSize,
      active: this.active,
      queued: this.queue.length,
      ...this.stats,
    };
  }
}

const defaultQueue = new SubmissionQueue({
  concurrency: Number(process.env.JUDGE_CONCURRENCY) || 4,
  maxQueueSize: Number(process.env.JUDGE_MAX_QUEUE) || 50,
  maxRetries: 1,
  retryDelayMs: 200,
});

module.exports = { SubmissionQueue, defaultQueue };
