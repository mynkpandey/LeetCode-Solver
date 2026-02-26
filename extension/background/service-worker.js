/**
 * service-worker.js – Background service worker for LeetCode Solver extension.
 *
 * Handles:
 *   - Sending problem data to the backend server
 *   - History storage
 */

importScripts('config.js');

// ── Call Backend API ────────────────────────────────────────────────────

async function solveProblem(problem) {
    const response = await fetch(`${CONFIG.backendUrl}/api/solve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problem }),
    });

    if (!response.ok) {
        const errBody = await response.text();
        let errorMessage;
        try {
            const errJson = JSON.parse(errBody);
            errorMessage = errJson.error || `Server error (${response.status})`;
        } catch {
            errorMessage = `Server error (${response.status}): ${errBody}`;
        }
        throw new Error(errorMessage);
    }

    const data = await response.json();

    if (!data.success) {
        throw new Error(data.error || 'Unknown server error');
    }

    return data.solution;
}

// ── Save to history ─────────────────────────────────────────────────────

async function saveToHistory(problem, solution) {
    return new Promise((resolve) => {
        chrome.storage.local.get(['history'], (result) => {
            const history = result.history || [];
            history.unshift({
                title: problem.title,
                difficulty: problem.difficulty,
                slug: problem.slug,
                timeComplexity: solution.timeComplexity,
                spaceComplexity: solution.spaceComplexity,
                timestamp: new Date().toISOString(),
            });
            // Keep only last 100 entries
            if (history.length > 100) history.length = 100;
            chrome.storage.local.set({ history }, resolve);
        });
    });
}

// ── Message listener ────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SOLVE_PROBLEM') {
        (async () => {
            try {
                const solution = await solveProblem(message.problem);
                await saveToHistory(message.problem, solution);
                sendResponse({ success: true, solution });
            } catch (err) {
                sendResponse({ success: false, error: err.message });
            }
        })();
        return true;
    }

    if (message.type === 'GET_HISTORY') {
        chrome.storage.local.get(['history'], (result) => {
            sendResponse({ history: result.history || [] });
        });
        return true;
    }
});
