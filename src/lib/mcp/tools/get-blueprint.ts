import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ok, withBusiness } from "../access";
import { fail } from "../access";

const COLUMNS =
  "business_name, niche, target_audience, customer_problem, desired_outcome, product_concept, product_promise, offer_summary, price, bonuses, order_bump, upsell, downsell, funnel_platform, payment_provider, traffic_source, brand_voice, brand_colors, launch_date, revenue_goal, status, updated_at";

export default defineTool({
  name: "get_business_blueprint",
  title: "Get Business Blueprint",
  description: "Read the Business Blueprint (niche, audience, product, offer, brand and launch decisions) of a business opened to AI agents.",
  inputSchema: { project_id: z.string().uuid().describe("Business id from list_business_projects.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ project_id }, ctx) =>
    withBusiness(ctx, project_id, "get_business_blueprint", async ({ supabase, project }) => {
      const { data, error } = await supabase.from("business_blueprints").select(COLUMNS).eq("project_id", project_id).maybeSingle();
      if (error) return fail("Could not load the blueprint. Try again.");
      return ok({ business: { id: project.id, name: project.project_name }, blueprint: data ?? null });
    }),
});
