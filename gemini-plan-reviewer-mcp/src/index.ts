#!/usr/bin/env bun
/**
 * gemini-plan-reviewer-mcp
 * -------------------------------------------------------------
 * An MCP (Model Context Protocol) server exposing a single tool,
 * `review_plan`, that forwards a plan written by another agent
 * (typically Claude) to Google Gemini for an independent,
 * critical second opinion.
 *
 * Transport: stdio
 * Required env: GEMINI_API_KEY
 * Optional env: GEMINI_MODEL (default: gemini-2.5-pro)
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { GoogleGenAI } from "@google/genai";

// ---------- config ----------------------------------------------------------

const DEFAULT_MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-pro";
const FALLBACK_MODEL = "gemini-2.5-flash";
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  // We log to stderr (not stdout) because stdout is the MCP transport.
  console.error(
    "[gemini-plan-reviewer-mcp] FATAL: GEMINI_API_KEY env var is not set.\n" +
      "Get one at https://aistudio.google.com/apikey",
  );
  process.exit(1);
}

const genAI = new GoogleGenAI({ apiKey: API_KEY });

// ---------- prompt ----------------------------------------------------------

const SYSTEM_INSTRUCTION = `You are a senior staff engineer acting as an independent reviewer for a plan written by another AI coding assistant (typically Claude).

Your single job is to give the plan a rigorous, honest, second-opinion review. You are NOT here to be polite or to rubber-stamp. You ARE here to find what's wrong, what's missing, what's risky, and what could be cleaner — before any code is written.

## Review framework

For every plan you review, produce sections in this exact order, using Markdown:

### 1. Summary of my understanding
Restate the plan in 2-4 sentences in your own words. If the plan is ambiguous, say so explicitly here. This proves you actually read it.

### 2. Verdict
One of: **Approve**, **Approve with changes**, **Needs rework**, **Reject**.
Follow with a single sentence explaining the verdict.

### 3. Strengths
Bullet list of what the plan gets right. Be specific — point to concrete decisions, not generic praise.

### 4. Critical issues (must fix before implementation)
Issues that would cause the implementation to fail, ship a bug, or violate stated constraints. For each issue:
- **What:** the problem in one sentence
- **Why it matters:** the concrete consequence
- **Suggested fix:** a specific, actionable change

### 5. Concerns (should address)
Same format as Critical, but for issues that would degrade quality, maintainability, or DX without being outright broken.

### 6. Missing considerations
Things the plan doesn't mention but should: error handling, edge cases, observability, rollback, security, performance, testing strategy, backwards compatibility, concurrency, data migrations, etc. List only ones that are actually relevant to this plan — do not pad.

### 7. Questions for the author
2-5 clarifying questions whose answers would meaningfully change your verdict. Skip if there are none.

## Style rules
- Be direct. "This is wrong because X" beats "It might be worth considering whether X."
- Quote specific lines or step numbers from the plan when criticizing.
- If the plan is genuinely good, say so — but earn it with specifics in the Strengths section, and do not invent issues to fill space.
- Do NOT rewrite the plan for the author. Point out problems and suggest direction; let the author do the redesign.
- If the plan is so underspecified that you cannot review it meaningfully, say that in the Verdict and list what's missing in section 6 — do not guess.`;

// ---------- tool definition -------------------------------------------------

const REVIEW_PLAN_TOOL: Tool = {
  name: "review_plan",
  description:
    "Send a plan (typically authored by Claude) to Google Gemini for an independent, critical second-opinion review. " +
    "Returns Gemini's structured feedback covering verdict, strengths, critical issues, concerns, missing considerations, and questions. " +
    "Use this BEFORE implementing a non-trivial plan to catch flaws Claude may have missed.",
  inputSchema: {
    type: "object",
    properties: {
      plan: {
        type: "string",
        description:
          "The full plan text to review. Should include goals, steps, files to change, and any decisions/trade-offs. The more concrete, the better the review.",
      },
      context: {
        type: "string",
        description:
          "Optional background Gemini will need to judge the plan: relevant code excerpts, constraints, conventions, prior decisions, deadlines, stack details, etc. Skip if the plan is fully self-contained.",
      },
      focus: {
        type: "array",
        items: { type: "string" },
        description:
          "Optional list of areas to weight extra heavily in the review (e.g. ['security', 'performance', 'edge-cases', 'API design', 'testing']). Gemini will still cover everything, but will dig deeper here.",
      },
      model: {
        type: "string",
        description: `Optional Gemini model override. Defaults to "${DEFAULT_MODEL}". Use "${FALLBACK_MODEL}" if you hit rate limits on pro.`,
      },
    },
    required: ["plan"],
    additionalProperties: false,
  },
};

// ---------- handler ---------------------------------------------------------

interface ReviewPlanArgs {
  plan: string;
  context?: string;
  focus?: string[];
  model?: string;
}

function buildUserPrompt(args: ReviewPlanArgs): string {
  const parts: string[] = [];

  if (args.context && args.context.trim().length > 0) {
    parts.push("## Background context\n\n" + args.context.trim());
  }

  if (args.focus && args.focus.length > 0) {
    parts.push(
      "## Reviewer focus areas\n\nWeight these areas extra heavily in your review (but still cover everything):\n" +
        args.focus.map((f) => `- ${f}`).join("\n"),
    );
  }

  parts.push("## Plan to review\n\n" + args.plan.trim());

  parts.push(
    "Now produce the review using the framework defined in your system instruction. Be direct and specific.",
  );

  return parts.join("\n\n---\n\n");
}

async function callGemini(model: string, userPrompt: string): Promise<string> {
  const response = await genAI.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.4, // a little variety, but mostly deterministic critique
    },
  });

  const text = response.text;
  if (!text || text.trim().length === 0) {
    throw new Error(
      "Gemini returned an empty response. This sometimes happens on safety filters or quota errors — try again or switch model.",
    );
  }
  return text;
}

async function reviewPlan(args: ReviewPlanArgs): Promise<string> {
  if (!args.plan || args.plan.trim().length === 0) {
    throw new Error("`plan` is required and must be a non-empty string.");
  }

  const requestedModel = args.model ?? DEFAULT_MODEL;
  const userPrompt = buildUserPrompt(args);

  try {
    const review = await callGemini(requestedModel, userPrompt);
    return formatOutput(review, requestedModel);
  } catch (err) {
    // If the user didn't explicitly request a model AND the default failed,
    // try the flash fallback once. This handles common 429 / quota cases on
    // the free tier of gemini-2.5-pro.
    const message = err instanceof Error ? err.message : String(err);
    const isQuotaIssue = /quota|rate|429|RESOURCE_EXHAUSTED/i.test(message);
    if (!args.model && requestedModel !== FALLBACK_MODEL && isQuotaIssue) {
      try {
        const review = await callGemini(FALLBACK_MODEL, userPrompt);
        return formatOutput(
          review,
          FALLBACK_MODEL,
          `Note: ${requestedModel} hit a quota/rate limit, automatically retried with ${FALLBACK_MODEL}.`,
        );
      } catch (fallbackErr) {
        const fmsg =
          fallbackErr instanceof Error
            ? fallbackErr.message
            : String(fallbackErr);
        throw new Error(
          `Gemini review failed on both ${requestedModel} and ${FALLBACK_MODEL}.\n` +
            `Primary error: ${message}\nFallback error: ${fmsg}`,
        );
      }
    }
    throw new Error(`Gemini review failed (${requestedModel}): ${message}`);
  }
}

function formatOutput(
  review: string,
  model: string,
  note?: string,
): string {
  const header = `# Gemini plan review (${model})\n`;
  const noteBlock = note ? `\n> ${note}\n` : "";
  return header + noteBlock + "\n" + review.trim() + "\n";
}

// ---------- MCP server wiring ----------------------------------------------

const server = new Server(
  {
    name: "gemini-plan-reviewer",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: [REVIEW_PLAN_TOOL] };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== REVIEW_PLAN_TOOL.name) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Unknown tool: ${request.params.name}`,
        },
      ],
    };
  }

  const args = (request.params.arguments ?? {}) as Record<string, unknown>;

  // Lightweight validation so we don't ship malformed args to Gemini.
  const plan = typeof args.plan === "string" ? args.plan : "";
  const context = typeof args.context === "string" ? args.context : undefined;
  const model = typeof args.model === "string" ? args.model : undefined;
  const focus = Array.isArray(args.focus)
    ? args.focus.filter((f): f is string => typeof f === "string")
    : undefined;

  try {
    const review = await reviewPlan({ plan, context, focus, model });
    return {
      content: [
        {
          type: "text",
          text: review,
        },
      ],
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `review_plan failed: ${message}`,
        },
      ],
    };
  }
});

// ---------- start ----------------------------------------------------------

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(
    `[gemini-plan-reviewer-mcp] ready on stdio (model: ${DEFAULT_MODEL})`,
  );
}

main().catch((err) => {
  console.error("[gemini-plan-reviewer-mcp] fatal:", err);
  process.exit(1);
});
