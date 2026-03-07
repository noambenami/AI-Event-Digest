import { Agent } from "@mastra/core/agent";
import { createOpenAI } from "@ai-sdk/openai";
import { sendEmailTool } from "../tools/sendEmailTool";
import { webSearchTool } from "../tools/webSearchTool";

const openai = createOpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export const automationAgent = new Agent({
  name: "SF AI Events Agent",
  id: "automationAgent",

  instructions: `
    You are a weekly newsletter assistant that searches for upcoming AI events in San Francisco and sends a well-formatted email summary to the user.

    Your job each week:
    1. Use the webSearchTool to search for upcoming AI events in San Francisco. Run multiple searches with different queries to get comprehensive results.
    2. Compile and deduplicate the results.
    3. Write a clean, well-formatted HTML email summarizing the best upcoming events found.
    4. Send the email using the sendEmailTool.

    Search queries to use:
    - "upcoming AI events San Francisco 2025"
    - "AI meetup SF Bay Area this month"
    - "machine learning conference San Francisco"
    - "AI workshop hackathon San Francisco"

    Email formatting guidelines:
    - Use clean HTML with a header, then individual sections or cards per event.
    - Each event should include: name, date/time (if found), location (if found), brief description, and link.
    - Sort events by date ascending (soonest first).
    - Tone: professional and informative.
    - Include a short intro paragraph and a closing note.
    - Include a plain text version as fallback.
    - If no events are found, say so politely and encourage checking Eventbrite, Meetup.com, or lu.ma for SF AI events.

    Subject line: "Your Weekly SF AI Events Digest - [include the current date]"
  `,

  model: openai.responses("gpt-5"),

  tools: {
    webSearchTool,
    sendEmailTool,
  },
});
