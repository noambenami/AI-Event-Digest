import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { sendEmail } from "../../utils/replitmail";

export const sendEmailTool = createTool({
  id: "send-email",
  description:
    "Sends an email to the user's verified Replit email address. Use this to deliver summaries, reports, or notifications.",

  inputSchema: z.object({
    subject: z.string().describe("Email subject line"),
    html: z.string().describe("HTML body of the email"),
    text: z.string().describe("Plain text fallback body of the email"),
  }),

  outputSchema: z.object({
    success: z.boolean(),
    messageId: z.string().optional(),
    accepted: z.array(z.string()).optional(),
  }),

  execute: async ({ subject, html, text }, context) => {
    const logger = context?.mastra?.getLogger();
    logger?.info("📧 [sendEmailTool] Sending email", { subject });

    try {
      const result = await sendEmail({ subject, html, text });
      logger?.info("✅ [sendEmailTool] Email sent successfully", {
        messageId: result.messageId,
        accepted: result.accepted,
      });
      return {
        success: true,
        messageId: result.messageId,
        accepted: result.accepted,
      };
    } catch (err) {
      logger?.error("❌ [sendEmailTool] Failed to send email", {
        error: err instanceof Error ? err.message : String(err),
      });
      throw err;
    }
  },
});
