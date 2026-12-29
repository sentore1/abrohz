/**
 * In-Process Analysis Job Queue
 *
 * Replaces fire-and-forget runAnalysis() calls with a tracked queue that:
 *   - Limits concurrent analyses (prevents memory exhaustion)
 *   - Tracks job status (queued → running → completed → failed)
 *   - Allows progress polling even if the HTTP connection drops
 *   - Auto-retries failed jobs once
 *   - Logs all job state transitions
 *
 * This is NOT Redis/BullMQ   it's a simple in-process queue sufficient for
 * a single-server deployment. For multi-server, upgrade to BullMQ on Redis.
 */

export type JobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface AnalysisJob {
  id:            string;
  userId:        string;
  type:          'dna' | 'rna';
  status:        JobStatus;
  progress:      number;        // 0-100
  message:       string;
  createdAt:    string;
  startedAt:    string | null;
  completedAt:  string | null;
  failedAt:     string | null;
  error:        string | null;
  retryCount:   number;
  // The actual work function
  execute:      () => Promise<void>;
  // Cancellation flag
  cancelled:    boolean;
}

// ─────────────────────────────────────────────────────────────
// Queue configuration
// ─────────────────────────────────────────────────────────────

const MAX_CONCURRENT = 2;        // Max 2 analyses running simultaneously
const MAX_RETRIES    = 1;        // Retry once on failure
const RETRY_DELAY_MS = 5000;    // Wait 5s before retry

// ─────────────────────────────────────────────────────────────
// Queue state
// ─────────────────────────────────────────────────────────────

const queue:    AnalysisJob[] = [];
const running:  Map<string, AnalysisJob> = new Map();
const completed: Map<string, AnalysisJob> = new Map();

let processing = false;

// ─────────────────────────────────────────────────────────────
// Queue logic
// ─────────────────────────────────────────────────────────────

/**
 * Add a job to the queue. Returns the job ID for polling.
 */
export function enqueueAnalysis(
  userId: string,
  type:   'dna' | 'rna',
  execute: () => Promise<void>,
): string {
  const jobId = `job-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  const job: AnalysisJob = {
    id:          jobId,
    userId,
    type,
    status:      'queued',
    progress:    0,
    message:      'Queued for analysis...',
    createdAt:   new Date().toISOString(),
    startedAt:   null,
    completedAt: null,
    failedAt:    null,
    error:       null,
    retryCount:  0,
    execute,
    cancelled:   false,
  };

  queue.push(job);
  console.log(`[Queue] Enqueued ${jobId} (${type}) for user ${userId.substring(0, 8)}... Queue size: ${queue.length}`);

  // Start processing if not already running
  if (!processing) {
    processQueue();
  }

  return jobId;
}

/**
 * Process the queue   picks jobs up to MAX_CONCURRENT.
 */
async function processQueue() {
  if (processing) return;
  processing = true;

  while (queue.length > 0 || running.size > 0) {
    // Fill up to MAX_CONCURRENT
    while (running.size < MAX_CONCURRENT && queue.length > 0) {
      const job = queue.shift()!;
      if (job.cancelled) {
        job.status = 'cancelled';
        completed.set(job.id, job);
        continue;
      }

      running.set(job.id, job);
      job.status    = 'running';
      job.startedAt = new Date().toISOString();
      console.log(`[Queue] Starting ${job.id} (${job.type}). Running: ${running.size}/${MAX_CONCURRENT}`);

      // Execute job (non-blocking)
      executeJob(job);
    }

    // Wait briefly before checking again
    await new Promise(r => setTimeout(r, 500));
  }

  processing = false;
  console.log('[Queue] All jobs complete. Queue empty.');
}

/**
 * Execute a single job with retry logic.
 */
async function executeJob(job: AnalysisJob) {
  try {
    await job.execute();

    if (job.cancelled) {
      job.status = 'cancelled';
    } else {
      job.status      = 'completed';
      job.progress    = 100;
      job.message     = 'Analysis complete';
      job.completedAt = new Date().toISOString();
      console.log(`[Queue] ✅ ${job.id} completed`);
    }
  } catch (err: any) {
    console.error(`[Queue] ❌ ${job.id} failed:`, err.message);

    if (job.retryCount < MAX_RETRIES && !job.cancelled) {
      // Retry after delay
      job.retryCount++;
      job.status  = 'queued';
      job.message = `Retrying (attempt ${job.retryCount + 1})...`;
      console.log(`[Queue] Retrying ${job.id} in ${RETRY_DELAY_MS}ms (attempt ${job.retryCount + 1})`);

      setTimeout(() => {
        if (!job.cancelled) {
          queue.push(job);
          running.delete(job.id);
          if (!processing) processQueue();
        }
      }, RETRY_DELAY_MS);
      return;
    }

    // Final failure
    job.status   = 'failed';
    job.failedAt = new Date().toISOString();
    job.error    = err.message;
    console.error(`[Queue] 💀 ${job.id} permanently failed: ${err.message}`);
  }

  // Move from running to completed
  running.delete(job.id);
  completed.set(job.id, job);

  // Clean up old completed jobs (keep last 100)
  if (completed.size > 100) {
    const oldest = Array.from(completed.keys()).slice(0, completed.size - 100);
    oldest.forEach(id => completed.delete(id));
  }
}

/**
 * Get job status by ID.
 */
export function getJobStatus(jobId: string): AnalysisJob | null {
  return running.get(jobId) || completed.get(jobId) || null;
}

/**
 * Cancel a job.
 */
export function cancelJob(jobId: string): boolean {
  const job = running.get(jobId) || queue.find(j => j.id === jobId);
  if (!job) return false;
  job.cancelled = true;
  job.status    = 'cancelled';
  console.log(`[Queue] Cancelled ${jobId}`);
  return true;
}

/**
 * Get queue statistics.
 */
export function getQueueStats() {
  return {
    queued:    queue.length,
    running:   running.size,
    completed: completed.size,
    maxConcurrent: MAX_CONCURRENT,
    processing,
  };
}

/**
 * Update progress on a running job.
 * Called from within the analysis function.
 */
export function updateJobProgress(jobId: string, progress: number, message: string) {
  const job = running.get(jobId);
  if (job) {
    job.progress = progress;
    job.message  = message;
  }
}
