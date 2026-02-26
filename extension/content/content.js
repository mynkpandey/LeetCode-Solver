/**
 * content.js – Content script injected into LeetCode problem pages.
 *
 * Responsibilities:
 *   - Detect when user is on a LeetCode problem page
 *   - Extract problem data (title, difficulty, description, examples, constraints, topics)
 *   - Inject a floating "Solve" button
 *   - Show solution in a slide-in panel
 *   - Auto-paste solution into the Monaco editor
 */

(function () {
  'use strict';

  // Prevent double-injection
  if (window.__leetcodeSolverInjected) return;
  window.__leetcodeSolverInjected = true;

  // ── State ────────────────────────────────────────────────────────────
  let currentSolution = null;
  let panelOpen = false;

  // ── Problem Data Extraction ──────────────────────────────────────────

  function getSlugFromURL() {
    const match = window.location.pathname.match(/\/problems\/([^/]+)/);
    return match ? match[1] : null;
  }

  function extractProblemData() {
    const slug = getSlugFromURL();
    if (!slug) return null;

    // Title — from the page heading
    let title = '';
    const titleEl =
      document.querySelector('[data-cy="question-title"]') ||
      document.querySelector('div[class*="text-title-large"]') ||
      document.querySelector('a[href*="/problems/' + slug + '"]');

    if (titleEl) {
      title = titleEl.textContent.trim();
    }

    // Difficulty
    let difficulty = 'Unknown';
    const difficultyEl =
      document.querySelector('div[class*="text-difficulty"]') ||
      document.querySelector('div[diff]');
    if (difficultyEl) {
      difficulty = difficultyEl.textContent.trim();
    } else {
      // Try to find difficulty from colored badges
      const badges = document.querySelectorAll('div[class*="text-"]');
      for (const badge of badges) {
        const text = badge.textContent.trim().toLowerCase();
        if (['easy', 'medium', 'hard'].includes(text)) {
          difficulty = text.charAt(0).toUpperCase() + text.slice(1);
          break;
        }
      }
    }

    // Description — from the main content area
    let description = '';
    let examples = '';
    let constraints = '';

    const contentEl =
      document.querySelector('div[data-track-load="description_content"]') ||
      document.querySelector('.elfjS') ||
      document.querySelector('div[class*="question-content"]');

    if (contentEl) {
      const fullText = contentEl.innerText || contentEl.textContent;

      // Split into sections
      if (fullText.includes('Constraints:')) {
        const parts = fullText.split('Constraints:');
        description = parts[0].trim();
        constraints = parts[1].trim();
      } else {
        description = fullText.trim();
      }

      // Extract examples
      const exampleMarkers = ['Example 1:', 'Example 1 :'];
      for (const marker of exampleMarkers) {
        if (description.includes(marker)) {
          const parts = description.split(marker);
          description = parts[0].trim();
          examples = marker + parts[1].trim();
          break;
        }
      }
    }

    // Topics
    const topics = [];
    const topicEls = document.querySelectorAll('a[href*="/tag/"]');
    topicEls.forEach((el) => {
      const topic = el.textContent.trim();
      if (topic && !topics.includes(topic)) {
        topics.push(topic);
      }
    });

    // Detect selected language from the editor
    const language = detectLanguage();

    return { slug, title, difficulty, description, examples, constraints, topics, language };
  }

  // ── Language Detection ───────────────────────────────────────────────

  function detectLanguage() {
    // Try the language selector button
    const langBtn = document.querySelector('[data-e2e-locator="console-lang-button"]');
    if (langBtn) {
      const text = langBtn.textContent.trim();
      if (text) return text;
    }

    // Try looking for language text near the editor area
    const langElements = document.querySelectorAll('button[class*="rounded"]');
    for (const el of langElements) {
      const text = el.textContent.trim();
      const knownLangs = ['C++', 'Java', 'Python3', 'Python', 'C', 'C#', 'JavaScript',
        'TypeScript', 'PHP', 'Swift', 'Kotlin', 'Dart', 'Go', 'Ruby', 'Scala',
        'Rust', 'Racket', 'Erlang', 'Elixir'];
      if (knownLangs.includes(text)) return text;
    }

    return 'Python3'; // Default fallback
  }

  // ── UI: Floating Solve Button ────────────────────────────────────────

  function createSolveButton() {
    // Remove existing if any
    const existing = document.getElementById('lcs-solve-btn');
    if (existing) existing.remove();

    const btn = document.createElement('button');
    btn.id = 'lcs-solve-btn';
    btn.innerHTML = `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
      <span>Solve</span>
    `;
    btn.title = 'Generate AI Solution';
    btn.addEventListener('click', handleSolve);
    document.body.appendChild(btn);
    return btn;
  }

  // ── UI: Solution Panel ───────────────────────────────────────────────

  function createPanel() {
    const existing = document.getElementById('lcs-panel');
    if (existing) existing.remove();

    const panel = document.createElement('div');
    panel.id = 'lcs-panel';
    panel.innerHTML = `
      <div class="lcs-panel-header">
        <div class="lcs-panel-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          <span>AI Solution</span>
        </div>
        <button id="lcs-panel-close" class="lcs-panel-close" title="Close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <div class="lcs-panel-body" id="lcs-panel-body">
        <!-- Content injected dynamically -->
      </div>
    `;
    document.body.appendChild(panel);

    document.getElementById('lcs-panel-close').addEventListener('click', () => {
      panel.classList.remove('lcs-panel-open');
      panelOpen = false;
    });

    return panel;
  }

  function showLoading(panel) {
    const body = panel.querySelector('#lcs-panel-body');
    body.innerHTML = `
      <div class="lcs-loading">
        <div class="lcs-spinner"></div>
        <p>Generating solution...</p>
        <p class="lcs-loading-sub">Analyzing problem & crafting optimal code</p>
      </div>
    `;
    panel.classList.add('lcs-panel-open');
    panelOpen = true;
  }

  function showError(panel, message) {
    const body = panel.querySelector('#lcs-panel-body');
    body.innerHTML = `
      <div class="lcs-error">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
        <p class="lcs-error-title">Error</p>
        <p class="lcs-error-msg">${escapeHTML(message)}</p>
      </div>
    `;
  }

  function showSolution(panel, solution, problem) {
    currentSolution = solution;
    const body = panel.querySelector('#lcs-panel-body');
    body.innerHTML = `
      <div class="lcs-solution">
        <div class="lcs-meta">
          <span class="lcs-badge lcs-badge-${(problem.difficulty || 'unknown').toLowerCase()}">${escapeHTML(problem.difficulty)}</span>
          <span class="lcs-complexity" title="Time Complexity">⏱ ${escapeHTML(solution.timeComplexity)}</span>
          <span class="lcs-complexity" title="Space Complexity">💾 ${escapeHTML(solution.spaceComplexity)}</span>
        </div>

        <div class="lcs-code-wrapper">
          <div class="lcs-code-header">
            <span>${escapeHTML(problem.language || 'Python3')}</span>
            <div class="lcs-code-actions">
              <button id="lcs-copy-btn" class="lcs-action-btn" title="Copy to Clipboard">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                </svg>
                <span>Copy</span>
              </button>
              <button id="lcs-paste-btn" class="lcs-action-btn lcs-paste-btn" title="Paste into Editor">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/>
                  <polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/>
                </svg>
                <span>Paste into Editor</span>
              </button>
            </div>
          </div>
          <pre class="lcs-code"><code>${escapeHTML(solution.code)}</code></pre>
        </div>

        <div class="lcs-explanation">
          <div class="lcs-explanation-title">💡 Explanation</div>
          <p>${escapeHTML(solution.explanation)}</p>
        </div>
      </div>
    `;

    // Copy button
    document.getElementById('lcs-copy-btn').addEventListener('click', () => {
      navigator.clipboard.writeText(solution.code).then(() => {
        const btn = document.getElementById('lcs-copy-btn');
        btn.querySelector('span').textContent = 'Copied!';
        setTimeout(() => {
          btn.querySelector('span').textContent = 'Copy';
        }, 2000);
      });
    });

    // Paste into editor button
    document.getElementById('lcs-paste-btn').addEventListener('click', () => {
      pasteIntoEditor(solution.code);
    });
  }

  // ── Paste into Monaco Editor ─────────────────────────────────────────

  function pasteIntoEditor(code) {
    const editor = document.querySelector('div.monaco-editor textarea');
    if (!editor) {
      alert('Could not find the LeetCode code editor. Make sure the editor is visible.');
      return;
    }

    editor.focus();

    // Select all and delete
    editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true }));
    setTimeout(() => {
      // Use clipboard API to paste
      navigator.clipboard.writeText(code).then(() => {
        document.execCommand('paste');
        // Fallback: use input event simulation
        editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', ctrlKey: true, bubbles: true }));

        const btn = document.getElementById('lcs-paste-btn');
        if (btn) {
          btn.querySelector('span').textContent = 'Pasted! ✓';
          setTimeout(() => {
            btn.querySelector('span').textContent = 'Paste into Editor';
          }, 2000);
        }
      });
    }, 100);
  }

  // ── Handle Solve Click ───────────────────────────────────────────────

  async function handleSolve() {
    const problem = extractProblemData();
    if (!problem) {
      alert('Could not extract problem data. Are you on a LeetCode problem page?');
      return;
    }

    const panel = createPanel();
    showLoading(panel);

    // Update button to loading state
    const btn = document.getElementById('lcs-solve-btn');
    btn.classList.add('lcs-solving');
    btn.innerHTML = `
      <div class="lcs-btn-spinner"></div>
      <span>Solving...</span>
    `;

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SOLVE_PROBLEM',
        problem,
      });

      if (response.success) {
        showSolution(panel, response.solution, problem);
      } else {
        showError(panel, response.error);
      }
    } catch (err) {
      showError(panel, err.message || 'An unexpected error occurred.');
    }

    // Restore button
    btn.classList.remove('lcs-solving');
    btn.innerHTML = `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
      <span>Solve</span>
    `;
  }

  // ── Utility ──────────────────────────────────────────────────────────

  function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // ── Initialize ───────────────────────────────────────────────────────

  function init() {
    const slug = getSlugFromURL();
    if (!slug) return;

    // Wait for the page content to load
    const waitForContent = setInterval(() => {
      const contentEl =
        document.querySelector('div[data-track-load="description_content"]') ||
        document.querySelector('.elfjS') ||
        document.querySelector('div[class*="question-content"]');

      if (contentEl) {
        clearInterval(waitForContent);
        createSolveButton();
      }
    }, 500);

    // Timeout after 15 seconds
    setTimeout(() => clearInterval(waitForContent), 15000);
  }

  // Watch for SPA navigation (LeetCode is a SPA)
  let lastPath = window.location.pathname;
  const observer = new MutationObserver(() => {
    if (window.location.pathname !== lastPath) {
      lastPath = window.location.pathname;
      if (getSlugFromURL()) {
        init();
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Initial load
  if (document.readyState === 'complete') {
    init();
  } else {
    window.addEventListener('load', init);
  }
})();
