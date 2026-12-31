// Advance every shoot on the same clock, but spread the expensive painting
// across frames. In particular, playing the tour at 4x should not ask the
// browser to draw 120 pictures per second. Sway and visitors stay independent.
export function advanceGrowth(jobs, elapsed, frame, interval, budget, now = () => performance.now()) {
    if (!jobs.length) return;
    const start = now();
    let first = -1, painted = false;
    for (let index = 0; index < jobs.length; index++) {
        const job = jobs[index];
        job.elapsed += elapsed;
        job.untilPaint -= frame;
        const done = job.elapsed >= job.duration;
        if (!job.prepare && (job.elapsed < 0 || (!done && job.untilPaint > 0))) continue;
        // Resume at the first skipped plant next frame. Always give at least
        // one plant a turn, even on slower phones or a busy last answer.
        if (first !== -1 || (painted && now() - start >= budget)) {
            if (first === -1) first = index;
            continue;
        }
        painted = true;
        // Use the time while the petal is in flight to size the layers.
        // A large clump can take several frames to measure. Keep the clock
        // running and resume from the correct growth stage when it is ready.
        if (job.prepare) {
            if (job.prepare()) job.prepare = null;
            continue;
        }
        job.render(done ? 1 : job.elapsed / job.duration);
        job.untilPaint = interval;
        if (done) {
            jobs.splice(index, 1);
            index--;
        }
    }
    if (first > 0) jobs.push(...jobs.splice(0, first));
}
