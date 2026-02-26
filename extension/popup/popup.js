/**
 * popup.js – Popup logic for LeetCode Solver extension.
 * Displays stats & history from chrome.storage.
 */

document.addEventListener('DOMContentLoaded', () => {
    // ── Load history & stats ─────────────────────────────────────────

    chrome.runtime.sendMessage({ type: 'GET_HISTORY' }, (response) => {
        const history = response?.history || [];
        updateStats(history);
        updateHistory(history);
    });

    // ── Helper: update stats ─────────────────────────────────────────

    function updateStats(history) {
        const total = history.length;
        let easy = 0, medium = 0, hard = 0;

        history.forEach((item) => {
            const diff = (item.difficulty || '').toLowerCase();
            if (diff === 'easy') easy++;
            else if (diff === 'medium') medium++;
            else if (diff === 'hard') hard++;
        });

        document.getElementById('stat-total').textContent = total;
        document.getElementById('stat-easy').textContent = easy;
        document.getElementById('stat-medium').textContent = medium;
        document.getElementById('stat-hard').textContent = hard;
    }

    // ── Helper: update history list ──────────────────────────────────

    function updateHistory(history) {
        const list = document.getElementById('history-list');

        if (history.length === 0) {
            list.innerHTML = '<div class="history-empty">No problems solved yet</div>';
            return;
        }

        const items = history.slice(0, 15).map((item) => {
            const diffClass = (item.difficulty || 'unknown').toLowerCase();
            const time = new Date(item.timestamp).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
            });

            return `
        <div class="history-item">
          <div class="history-info">
            <span class="history-title">${escapeHTML(item.title)}</span>
            <span class="history-meta">
              <span class="history-badge history-badge-${diffClass}">${escapeHTML(item.difficulty)}</span>
              <span class="history-complexity">${escapeHTML(item.timeComplexity)}</span>
            </span>
          </div>
          <span class="history-date">${time}</span>
        </div>
      `;
        });

        list.innerHTML = items.join('');
    }

    function escapeHTML(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }
});
