import { createStep, createWorkflow } from "../inngest";
import { z } from "zod";
import { automationAgent } from "../agents/agent";

const searchAndSummarizeStep = createStep({
  id: "search-upcoming-ai-events-sf",
  description:
    "Uses the AI agent to search for upcoming AI events in San Francisco and generate a summary email.",

  inputSchema: z.object({}),

  outputSchema: z.object({
    agentResponse: z.string(),
  }),

  execute: async ({ mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🔍 [searchAndSummarizeStep] Starting SF AI events search...");

    const today = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const prompt = `
      Today is ${today}.

      Please search the web for upcoming AI events, meetups, conferences, and workshops in San Francisco (SF Bay Area) happening in the next 4 weeks.

      Search for terms like:
      - "AI events San Francisco 2025"
      - "machine learning meetup SF upcoming"
      - "AI conference San Francisco"
      - "tech AI events Bay Area"

      Then compile the results into a well-formatted HTML email newsletter summarizing the top upcoming AI events you found, and send it using the sendEmailTool.
    `;

    logger?.info("🤖 [searchAndSummarizeStep] Calling agent with web search...");

    const response = await automationAgent.generate(
      [{ role: "user", content: prompt }],
      { maxSteps: 10 }
    );

    logger?.info("✅ [searchAndSummarizeStep] Agent completed", {
      responseLength: response.text?.length,
    });

    return {
      agentResponse: response.text,
    };
  },
});

export const automationWorkflow = createWorkflow({
  id: "automation-workflow",

  inputSchema: z.object({}) as any,

  outputSchema: z.object({
    agentResponse: z.string(),
  }),
})
  .then(searchAndSummarizeStep as any)
  .commit();
