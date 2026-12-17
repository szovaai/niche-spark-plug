import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { fail, ok, withBusiness } from "../access";

export default defineTool({
  name: "get_product_manuscript",
  title: "Get product manuscript",
  description: "Read the saved product manuscript (outline, written sections and other product assets) of a business opened to AI agents.",
  inputSchema: { project_id: z.string().uuid().describe("Business id from list_business_projects.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ project_id }, ctx) =>
    withBusiness(ctx, project_id, "get_product_manuscript", async ({ supabase, project }) => {
      const { data, error } = await supabase.from("product_manuscripts").select("outline, revision, updated_at").eq("project_id", project_id).maybeSingle();
      if (error) return fail("Could not load the manuscript. Try again.");
      return ok({ business: { id: project.id, name: project.project_name }, manuscript: data ?? null });
    }),
});
