/**
 * server.js – Backend server for LeetCode Solver Chrome extension.
 *
 * Uses OpenRouter API (OpenAI-compatible) to generate solutions.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = process.env.GPT_MODEL || 'openai/gpt-4o-mini';

// ── System Prompt (language-aware) ───────────────────────────────────────

function buildSystemPrompt(language) {
    return `You are an expert competitive programmer. You solve LeetCode problems in ${language} with optimal time and space complexity.

Rules you MUST follow:
1. Output ONLY the solution code in ${language} using the exact function/class signature that LeetCode expects.
2. Do NOT wrap the code in markdown fences.
3. After the code, on a new line, output a brief analysis in this exact format:
   TIME: O(...)
   SPACE: O(...)
   EXPLANATION: <one-paragraph explanation of your approach>
4. The code must be ready to paste directly into the LeetCode editor.
5. Use only standard library imports available in LeetCode's ${language} environment.`;
}

// ── Build user prompt ───────────────────────────────────────────────────

function buildUserPrompt(problem, language) {
    const parts = [
        `# Problem: ${problem.title}`,
        `Difficulty: ${problem.difficulty}`,
        '',
        '## Description',
        problem.description,
    ];

    if (problem.examples) {
        parts.push('', '## Examples', problem.examples);
    }
    if (problem.constraints) {
        parts.push('', '## Constraints', problem.constraints);
    }
    if (problem.topics && problem.topics.length > 0) {
        parts.push('', `Topics: ${problem.topics.join(', ')}`);
    }

    parts.push('', `Provide the optimal ${language} solution as described in the system prompt.`);
    return parts.join('\n');
}

// ── Parse GPT response ─────────────────────────────────────────────────

function parseResponse(text) {
    text = text.replace(/^```(?:python)?\s*\n?/gm, '');
    text = text.replace(/^```\s*$/gm, '');
    text = text.trim();

    const timeMatch = text.match(/TIME:\s*(.+)/i);
    const spaceMatch = text.match(/SPACE:\s*(.+)/i);
    const explanationMatch = text.match(/EXPLANATION:\s*([\s\S]+)/i);

    const timeComplexity = timeMatch ? timeMatch[1].trim() : '';
    const spaceComplexity = spaceMatch ? spaceMatch[1].trim() : '';
    const explanation = explanationMatch ? explanationMatch[1].trim() : '';

    let code = text;
    for (const marker of ['TIME:', 'SPACE:', 'EXPLANATION:']) {
        const pos = code.toUpperCase().indexOf(marker);
        if (pos !== -1) {
            code = code.substring(0, pos);
            break;
        }
    }
    code = code.trim();

    return { code, timeComplexity, spaceComplexity, explanation };
}

// ── API Endpoint ────────────────────────────────────────────────────────

app.post('/api/solve', async (req, res) => {
    try {
        const problem = req.body.problem;

        if (!problem || !problem.description) {
            return res.status(400).json({ success: false, error: 'Missing problem data.' });
        }

        const language = problem.language || 'Python3';

        console.log(`⚡ Solving: ${problem.title || 'Unknown'} [${problem.difficulty || '?'}] in ${language}`);

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'HTTP-Referer': 'http://localhost:3000',
                'X-Title': 'LeetCode Solver',
            },
            body: JSON.stringify({
                model: MODEL,
                messages: [
                    { role: 'system', content: buildSystemPrompt(language) },
                    { role: 'user', content: buildUserPrompt(problem, language) },
                ],
                temperature: 0.2,
                max_tokens: 2048,
            }),
        });

        if (!response.ok) {
            const errBody = await response.text();
            console.error('❌ OpenRouter error:', errBody);
            return res.status(500).json({ success: false, error: `API error (${response.status}): ${errBody}` });
        }

        const data = await response.json();
        const rawText = data.choices?.[0]?.message?.content;

        if (!rawText) {
            return res.status(500).json({ success: false, error: 'Model returned an empty response.' });
        }

        const solution = parseResponse(rawText);
        console.log(`✅ Solution generated – ${solution.timeComplexity} | ${solution.spaceComplexity}`);

        res.json({ success: true, solution });
    } catch (err) {
        console.error('❌ Error:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// ── Health check ────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', model: MODEL, provider: 'openrouter' });
});

// ── Start server ────────────────────────────────────────────────────────

app.listen(PORT, () => {
    console.log(`\n🚀 LeetCode Solver Backend running at http://localhost:${PORT}`);
    console.log(`📡 Model: ${MODEL} (via OpenRouter)`);
    console.log(`🔑 API Key: ${OPENROUTER_API_KEY ? '✓ Loaded' : '✗ Missing!'}\n`);
});
