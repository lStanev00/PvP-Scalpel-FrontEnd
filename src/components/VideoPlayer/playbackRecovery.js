const RETRY_DELAYS = [1000, 2000, 4000];
const STALL_TIMEOUT = 12000;
const STABLE_PLAYBACK = 5000;

// Keep network timers and play promises scoped to one video source.
export function attachPlayback(video, onChange) {
    let playing = !video.paused;
    let status = "idle";
    let attempt = 0;
    let retryTimer;
    let watchdog;
    let lastTime = video.currentTime;
    let lastAdvance = performance.now();
    let lastProgress = lastAdvance;
    let stableSince = null;
    let resumeAt = null;
    let playRequest = 0;

    function update(nextStatus) {
        status = nextStatus;
        onChange({ playing, status, attempt });
    }

    function stopTimers() {
        clearTimeout(retryTimer);
        retryTimer = undefined;
        clearInterval(watchdog);
        watchdog = undefined;
    }

    function pause(nextStatus = video.error ? "failed" : "idle") {
        stopTimers();
        playRequest++;
        playing = false;
        stableSince = null;
        video.pause();
        update(nextStatus);
    }

    function scheduleRetry() {
        if (retryTimer !== undefined || status === "failed") return;
        // HTTP failures during initial loading can also report SRC_NOT_SUPPORTED.
        if (
            attempt >= RETRY_DELAYS.length ||
            video.error?.code === MediaError.MEDIA_ERR_DECODE ||
            /^(blob|data):/.test(video.src)
        ) {
            pause("failed");
            return;
        }

        stopTimers();
        stableSince = null;
        retryTimer = setTimeout(reload, RETRY_DELAYS[attempt]);
        attempt++;
        update("retrying");
    }

    function checkPlayback() {
        const now = performance.now();
        if (video.ended || document.hidden) {
            lastAdvance = now;
            return;
        }
        if (playing && video.currentTime !== lastTime && !video.seeking) {
            lastTime = video.currentTime;
            lastAdvance = now;
            stableSince ??= now;
            if (now - stableSince >= STABLE_PLAYBACK) attempt = 0;
            if (status !== "idle") update("idle");
            return;
        }

        stableSince = null;
        const stalledFor = now - lastAdvance;
        if (stalledFor >= 1500 && status === "idle") update("buffering");
        // Give a slow download time to catch up without discarding useful data.
        if (
            stalledFor >= STALL_TIMEOUT &&
            (now - lastProgress >= STALL_TIMEOUT || stalledFor >= STALL_TIMEOUT * 3)
        ) {
            scheduleRetry();
        }
    }

    function startWatching() {
        if (watchdog !== undefined) return;
        lastAdvance = performance.now();
        lastProgress = lastAdvance;
        lastTime = video.currentTime;
        watchdog = setInterval(checkPlayback, 1000);
    }

    function requestPlayback() {
        playing = true;
        const request = ++playRequest;
        startWatching();
        update(video.readyState < video.HAVE_FUTURE_DATA ? "buffering" : "idle");
        video.play().catch((error) => {
            if (request !== playRequest || error.name === "AbortError") return;
            if (error.name === "NotAllowedError") {
                pause();
            } else if (video.error || error.name === "NetworkError") {
                scheduleRetry();
            } else {
                pause("failed");
            }
        });
    }

    function reload() {
        stopTimers();
        resumeAt ??= video.currentTime;
        video.defaultPlaybackRate = video.playbackRate;
        video.load();
        if (playing) requestPlayback();
        else startWatching();
        if (attempt > 0) update("retrying");
    }

    function handleMetadata() {
        if (resumeAt > 0) video.currentTime = resumeAt;
        resumeAt = null;
    }

    function handlePlaying() {
        if (video.paused || video.error) return;
        clearTimeout(retryTimer);
        retryTimer = undefined;
        playing = true;
        startWatching();
        lastAdvance = performance.now();
        update("idle");
    }

    function handlePause() {
        // load() can queue a pause event before the replacement play request.
        if (!playing || !video.paused || video.error || status === "failed") return;
        pause();
    }

    function handleWaiting() {
        if (playing && !video.ended && status === "idle") update("buffering");
    }

    function handleSeeking() {
        lastAdvance = performance.now();
        if (video.readyState < video.HAVE_FUTURE_DATA) handleWaiting();
    }

    function handleStalled() {
        // A network stall is harmless while the browser still has frames to play.
        if (video.readyState < video.HAVE_FUTURE_DATA) handleWaiting();
    }

    function handleProgress() {
        lastProgress = performance.now();
    }

    function handleCanPlay() {
        if (!playing && status === "retrying") {
            stopTimers();
            attempt = 0;
            update("idle");
        }
    }

    const listeners = {
        loadedmetadata: handleMetadata,
        playing: handlePlaying,
        pause: handlePause,
        ended: handlePause,
        waiting: handleWaiting,
        stalled: handleStalled,
        seeking: handleSeeking,
        progress: handleProgress,
        canplay: handleCanPlay,
        error: scheduleRetry,
    };
    for (const [event, listener] of Object.entries(listeners)) {
        video.addEventListener(event, listener);
    }
    update("idle");
    if (playing) startWatching();
    if (video.error) scheduleRetry();

    return {
        play() {
            if (status === "failed" || video.error) {
                attempt = 0;
                playing = true;
                reload();
            } else {
                requestPlayback();
            }
        },
        pause,
        destroy() {
            stopTimers();
            playRequest++;
            for (const [event, listener] of Object.entries(listeners)) {
                video.removeEventListener(event, listener);
            }
        },
    };
}
