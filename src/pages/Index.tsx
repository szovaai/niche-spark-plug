import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { motion } from "framer-motion";
import {
  ArrowRight, Bot, Check, ChevronDown, ListChecks, Mail, Package, Palette,
  PenTool, Plug, Rocket, Search, ShieldCheck, Sparkles, Store, Tag, TrendingUp, Users, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect } from "react";

const fadeIn = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5 },
};

const SectionDivider = () => (
  <div className="w-full flex justify-center py-4">
    <div className="w-24 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
  </div>
);

const FAQItem = ({ q, a }: { q: string; a: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border/50 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-secondary/30 transition-colors"
      >
        <span className="font-semibold text-foreground pr-4">{q}</span>
        <ChevronDown className={`w-5 h-5 text-muted-foreground shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">{a}</div>}
    </div>
  );
};

const CheckList = ({ items, columns = false }: { items: string[]; columns?: boolean }) => (
  <ul className={columns ? "grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2" : "space-y-2"}>
    {items.map((item) => (
      <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
        <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

const getProgressText = (pct: number) => {
  if (pct < 25) return "The Agent-Operated Digital Business Factory";
  if (pct < 50) return "One intelligent system, from idea to launch";
  if (pct < 75) return "Meet Atlas and the playbooks";
  return "Choose your Empire";
};

const AGENTS = [
  "ChatGPT", "Claude", "Claude Code", "Grok Bot", "OpenClaw", "Muse", "OpenAI Dots", "Hermes Agent",
  "Other compatible MCP and API-enabled agents",
];

const PLANNED_AGENTS = ["ChatGPT", "Claude", "Grok Bot", "Muse", "OpenClaw", "Hermes"];
// Brand-coloured initials rather than third-party logo files.
const PLANNED_SOFTWARE = [
  { name: "Shopify", mark: "S", color: "#5E8E3E" },
  { name: "Systeme.io", mark: "S", color: "#0A8FDC" },
  { name: "ClickFunnels", mark: "CF", color: "#E0433B" },
  { name: "Lovable", mark: "L", color: "#F2557A" },
  { name: "GemPages", mark: "G", color: "#F5A623" },
  { name: "Stripe", mark: "S", color: "#635BFF" },
];

type Availability = "now" | "building" | "planned";
const AVAILABILITY: Record<Availability, string> = { now: "Available now", building: "In development", planned: "Planned" };

const PIPELINE: { stage: string; delivers: string; status: Availability }[] = [
  { stage: "Discover", delivers: "Market research, competitor analysis and ranked opportunities.", status: "now" },
  { stage: "Validate", delivers: "Validation strategy, customer profile and risk assessment.", status: "now" },
  { stage: "Strategize", delivers: "Business blueprint, revenue model, positioning and offer architecture.", status: "now" },
  { stage: "Create", delivers: "Product outline, finished content and customer-ready files.", status: "now" },
  { stage: "Design and Package", delivers: "Covers, graphics, mockups and product packaging.", status: "now" },
  { stage: "Sell", delivers: "Offer, pricing, sales copy, upsells, downsells and email campaigns.", status: "now" },
  { stage: "Verify", delivers: "Automated quality checks and a launch-readiness report.", status: "building" },
  { stage: "Launch", delivers: "Publication through native or compatible platforms, only with your approval.", status: "building" },
  { stage: "Grow", delivers: "Marketing workflows, connecting with ViralDNA once verified.", status: "planned" },
  { stage: "Optimize", delivers: "Performance monitoring and recommended improvements.", status: "planned" },
];

const WORKFORCE: { role: string; job: string }[] = [
  { role: "Atlas — Chief Business Orchestrator", job: "Coordinates the workflow and talks with you." },
  { role: "Market Intelligence", job: "Opportunity research and competitor analysis." },
  { role: "Business Strategy", job: "Blueprints, validation and positioning." },
  { role: "Product Creation", job: "Builds the product to your approved specification." },
  { role: "Creative Design", job: "Graphics, branding, mockups and packaging." },
  { role: "Copywriting", job: "Direct-response sales copy and messaging." },
  { role: "Funnel", job: "Offer architecture, landing pages and funnel structure." },
  { role: "Email Marketing", job: "Onboarding, launch and retention campaigns." },
  { role: "Quality Assurance", job: "Reviews every asset against defined standards." },
  { role: "Launch", job: "Fulfillment, storefronts and authorized publication." },
  { role: "Growth", job: "Marketing activity and optimization." },
];

const STEPS = [
  {
    icon: Search,
    title: "Discover Your Opportunity",
    intro: "Don't waste months creating something nobody wants.",
    lead: "Use AI-powered research tools to:",
    items: [
      "Identify underserved markets.",
      "Discover customer frustrations.",
      "Research competing products.",
      "Identify gaps in existing offers.",
      "Explore potential pricing and revenue opportunities.",
      "Build a detailed customer profile.",
    ],
    outro: "Start with evidence, not guesswork.",
  },
  {
    icon: Package,
    title: "Create Your Digital Product",
    intro: "Turn your research into a valuable digital product using Empire AI's integrated Product Studio.",
    lead: "Create:",
    items: [
      "eBooks and guides", "Digital workbooks", "Checklists", "Spreadsheet calculators",
      "Business templates", "Swipe files", "Action plans", "Digital product bundles",
    ],
    outro: "Generate, edit, organize and export your products from one workspace.",
  },
  {
    icon: Palette,
    title: "Build a Brand People Remember",
    intro: "Give your business a professional identity.",
    lead: "Develop:",
    items: [
      "Brand positioning", "Business names", "Product names", "Brand messaging",
      "Visual branding directions", "Product covers", "Digital product mockups", "Professional product packaging",
    ],
    outro: "Turn your product into an offer customers can understand and value.",
  },
  {
    icon: Tag,
    title: "Create an Offer Worth Buying",
    intro: "A great product deserves a great offer.",
    lead: "Empire AI helps you develop:",
    items: [
      "Your core offer", "Pricing strategy", "Bonuses", "Order bumps", "Upsells", "Downsells",
      "Unique selling propositions", "Compelling guarantees where appropriate",
    ],
    outro: "Explore different pricing and conversion scenarios before launching.",
  },
  {
    icon: PenTool,
    title: "Create Your Sales Assets",
    intro: "Use integrated direct-response copywriting tools to produce:",
    items: [
      "Long-form sales letters", "Landing page copy", "Video sales letter scripts", "Product descriptions",
      "Headlines and hooks", "Calls to action", "Checkout page messaging", "Upsell and downsell copy",
    ],
    outro: "Every asset is informed by your saved business blueprint, audience research and positioning.",
  },
  {
    icon: Store,
    title: "Choose Where You Want to Launch",
    intro: "Your business. Your infrastructure. Your choice. Empire AI includes native hosted sales pages and digital product delivery capabilities.",
    lead: "Our external platform integration roadmap includes:",
    items: [
      "Shopify — eCommerce and digital product storefronts",
      "GemPages — Shopify landing pages and storefront design",
      "Systeme.io — sales funnels and email automation",
      "ClickFunnels — direct-response sales funnels",
      "Lovable — custom websites and applications",
      "Stripe — checkout and payment processing",
      "Paddle — payment infrastructure",
      "Resend and Klaviyo — email delivery and marketing",
      "ViralDNA — AI-powered marketing and growth",
    ],
    outro: "Our vision is to bring these technologies together through one intelligent business-building workspace.",
    note: "External integrations are being introduced progressively. Availability will be displayed inside your dashboard.",
  },
  {
    icon: Mail,
    title: "Develop Your Automated Email Campaigns",
    intro: "Don't let interested prospects disappear. Create relationship-building email campaigns using established direct-response marketing frameworks.",
    lead: "Including:",
    items: [
      "Soap Opera welcome sequences", "Seinfeld-style ongoing engagement emails", "Product launch sequences",
      "Lead nurturing", "Educational campaigns", "Promotional emails", "Customer onboarding sequences",
    ],
    outro: "Generate campaigns inside Empire AI and prepare them for your preferred email platform.",
  },
  {
    icon: Rocket,
    title: "Prepare Your Business for Launch",
    intro: "Bring everything together inside your Business Command Center.",
    items: [
      "Review your products, sales assets, offers, fulfillment setup and launch requirements.",
      "Approve important decisions before moving forward.",
      "Track your progress from your first idea to a launch-ready business.",
    ],
  },
];

const PLANS = [
  {
    name: "Discover",
    price: "$0",
    tagline: "Find your next business opportunity.",
    cta: "Start for Free",
    items: [
      "Business idea exploration", "Basic opportunity research", "Personalized business blueprint",
      "Access to Atlas", "Limited AI generation credits",
    ],
  },
  {
    name: "Builder",
    price: "$49",
    tagline: "Turn your idea into a real digital product.",
    cta: "Start Building",
    items: [
      "One active business workspace", "Advanced market research", "Digital Product Studio",
      "Branding and product packaging tools", "Sales copy generation", "Email campaign generation",
      "Product exports", "Guided business-building missions",
    ],
  },
  {
    name: "Launch",
    price: "$99",
    tagline: "Build and prepare your complete business for launch.",
    cta: "Launch My Empire",
    recommended: true,
    items: [
      "Everything in Builder", "Up to three active business workspaces",
      "Compatible external AI agent connections as released", "Programmable business playbooks as released",
      "Advanced offer architecture", "Funnel planning", "Digital delivery tools", "Launch verification",
      "Higher AI generation allowances",
    ],
  },
  {
    name: "Empire",
    price: "$199",
    tagline: "Build your portfolio of digital businesses.",
    cta: "Build My Empire",
    items: [
      "Everything in Launch", "Up to ten active business workspaces",
      "Advanced agent execution features as released", "Reusable business blueprints",
      "Advanced workflow management", "Higher AI generation allowances", "Priority support",
    ],
  },
];

const FAQS = [
  { q: "Do I need technical experience?", a: "No. Empire AI is designed to guide users through the business-building process with structured missions, integrated tools and AI assistance." },
  { q: "Can I use my own AI agent?", a: "Empire AI is designed to support compatible external AI agents through its agent integration architecture. Supported connections will be added as they complete technical and security testing." },
  { q: "Do I need to use Shopify?", a: "No. Empire AI includes native sales page capabilities, and our integration roadmap includes multiple storefront and funnel platforms." },
  { q: "Can I create multiple businesses?", a: "Yes. Choose a subscription based on the number of businesses you want to build and manage." },
  { q: "Do I own the business and products I create?", a: "You retain ownership of your business and original assets, subject to applicable third-party content and software licensing terms." },
  { q: "Does Empire AI guarantee sales?", a: "No. Empire AI provides business-building tools, structured workflows and AI assistance. Revenue depends on factors including market demand, product quality, pricing, marketing and execution." },
];

const Index = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showFloatingBar, setShowFloatingBar] = useState(false);

  const handleCTA = () => navigate(user ? "/dashboard" : "/auth?next=/coach");

  useEffect(() => {
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? (window.scrollY / docH) * 100 : 0;
      setScrollProgress(Math.min(pct, 100));
      setShowFloatingBar(window.scrollY > window.innerHeight * 0.85);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToPricing = () => {
    document.getElementById("pricing-section")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* ===== SCROLL PROGRESS BAR ===== */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <div className="h-1 bg-secondary/30">
          <div
            className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-150 ease-out"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
        <div className="bg-background/80 backdrop-blur-sm border-b border-border/30">
          <p className="text-[10px] text-muted-foreground text-center py-0.5 px-4 truncate">
            {getProgressText(scrollProgress)}
          </p>
        </div>
      </div>

      {/* ===== HERO ===== */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden px-4 pt-28 pb-16">
        <div className="absolute inset-0 aurora-bg" />
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/15 rounded-full blur-3xl animate-float-delayed" />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(56,182,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(56,182,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px]" />

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <motion.p {...fadeIn} className="text-2xl md:text-3xl font-black tracking-[0.3em] gradient-text glow-text mb-4">
            EMPIRE AI
          </motion.p>

          <motion.div {...fadeIn} transition={{ delay: 0.05 }} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-8">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm text-muted-foreground">The Agent-Operated Digital Business Factory</span>
          </motion.div>

          <motion.h1 {...fadeIn} transition={{ delay: 0.1 }} className="text-3xl md:text-5xl font-bold mb-6 leading-tight text-foreground">
            What If You Could Turn Your Next Big Idea Into an Online Business —{" "}
            <span className="gradient-text glow-text">Without Having to Figure Everything Out Yourself?</span>
          </motion.h1>

          <motion.p {...fadeIn} transition={{ delay: 0.2 }} className="text-lg md:text-xl text-muted-foreground mb-6 max-w-2xl mx-auto leading-relaxed">
            Discover profitable market opportunities, create digital products, develop your brand, prepare your sales funnel and organize your entire business launch with the power of AI.
          </motion.p>

          <motion.p {...fadeIn} transition={{ delay: 0.25 }} className="text-base md:text-lg font-semibold text-foreground mb-8">
            You share the vision and make the decisions. Atlas and a standardized playbook organize the work. You stay in control.
          </motion.p>

          <motion.div {...fadeIn} transition={{ delay: 0.3 }} className="flex flex-col items-center gap-3">
            <Button variant="hero" size="xl" onClick={handleCTA} className="dual-glow">
              Start Building for Free
              <ArrowRight className="w-5 h-5" />
            </Button>
            <p className="text-sm text-muted-foreground">No coding experience required.</p>
          </motion.div>

          <motion.div {...fadeIn} transition={{ delay: 0.35 }} className="glass-card rounded-2xl mt-10 p-5 md:p-7 max-w-2xl mx-auto" data-testid="planned-ecosystem">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-4">Planned AI agent ecosystem</p>
            <ul className="grid grid-cols-3 gap-2 md:gap-3 mb-6">
              {PLANNED_AGENTS.map((agent) => (
                <li key={agent} className="rounded-lg border border-border/60 bg-background/40 px-2 py-2.5 text-sm md:text-base font-medium text-foreground">
                  {agent}
                </li>
              ))}
            </ul>
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-4">Planned software integrations</p>
            <ul className="grid grid-cols-3 gap-x-2 gap-y-4">
              {PLANNED_SOFTWARE.map((app) => (
                <li key={app.name} className="flex flex-col items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: app.color }}
                  >
                    {app.mark}
                  </span>
                  <span className="text-sm text-foreground">{app.name}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground mt-5">
              These are roadmap integrations. Availability is shown inside your dashboard as each one is tested.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ===== THE PROBLEM ===== */}
      <section className="py-20 px-4 bg-secondary/20">
        <div className="max-w-3xl mx-auto">
          <motion.h2 {...fadeIn} className="text-3xl md:text-4xl font-bold mb-8 text-center">
            You've Been Told AI Can Build Almost Anything. So Why Are You Still Doing Everything Yourself?
          </motion.h2>
          <motion.div {...fadeIn} className="space-y-5 text-muted-foreground leading-relaxed">
            <p>You've probably already tried ChatGPT, watched tutorials, purchased courses or experimented with different AI tools.</p>
            <p>You've had business ideas.</p>
            <p>You've started projects.</p>
            <p>You've spent hours researching products, writing prompts and trying to figure out which software to use.</p>
            <p>But between having an idea and launching a real business, there are dozens of decisions, disconnected tools and time-consuming tasks.</p>
            <p className="font-medium text-foreground">The problem isn't a lack of AI technology.</p>
            <p className="font-medium text-foreground">It's the lack of a system that brings it all together.</p>
            <p className="text-xl font-bold gradient-text text-center pt-2">Until now.</p>
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== INTRODUCING ===== */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div {...fadeIn}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-6">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm gradient-text font-medium">Introducing Empire AI</span>
            </div>
            <h2 className="text-3xl md:text-5xl font-bold mb-6">
              <span className="gradient-text glow-text">The AI-Powered Business Launch Operating System</span>
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-5">
              Empire AI brings market research, product creation, branding, sales copy, launch planning and digital fulfillment together inside one intelligent workspace.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-5">
              And with our new agent-powered architecture, we're building something even more powerful:
            </p>
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-6 mb-5">
              <p className="text-foreground font-semibold">
                A platform designed to let your preferred AI agent follow structured business playbooks and perform authorized tasks on your behalf.
              </p>
            </div>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Instead of figuring out what to ask AI next, your agent can follow a step-by-step roadmap designed to move your business toward launch.
            </p>
          </motion.div>
          <motion.div {...fadeIn} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {["You provide the vision.", "Empire AI provides the system.", "Your AI agent helps execute the work."].map((line) => (
              <div key={line} className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                <p className="text-sm font-semibold text-foreground">{line}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== BRING YOUR OWN AGENT ===== */}
      <section className="py-20 px-4 bg-secondary/20">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div {...fadeIn}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-4">
              <Plug className="w-4 h-4 text-primary" />
              <span className="text-sm gradient-text font-medium">Open by design</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Bring Your Own AI Agent</h2>
            <p className="text-foreground font-semibold mb-4">Your business shouldn't depend on one AI provider.</p>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Empire AI is designed around an open, modular agent architecture using the Model Context Protocol (MCP) and planned API integrations.
            </p>
            <p className="text-sm uppercase tracking-widest text-primary font-semibold mb-4">Our agent integration roadmap includes</p>
            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {AGENTS.map((agent) => (
                <span key={agent} className="px-3 py-1.5 rounded-full bg-secondary/40 border border-border/50 text-sm text-foreground">
                  {agent}
                </span>
              ))}
            </div>
            <p className="text-muted-foreground leading-relaxed mb-4">
              As new AI agents become available, our goal is to make it possible to connect them without having to rebuild your business or change your entire workflow.
            </p>
            <p className="text-xs text-muted-foreground">
              Agent availability depends on verified technical compatibility, account permissions and integration status.
            </p>
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== EIGHT STEPS ===== */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold">One Intelligent System. From Idea to Launch.</h2>
          </motion.div>

          <div className="space-y-6">
            {STEPS.map((step, i) => (
              <motion.div key={step.title} {...fadeIn}>
                <Card className="border-border/50 hover:border-primary/30 transition-colors">
                  <CardContent className="p-6 md:p-8">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <step.icon className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-primary font-semibold uppercase tracking-wider">Step {i + 1}</p>
                        <h3 className="font-bold text-xl">{step.title}</h3>
                      </div>
                    </div>
                    <p className="text-muted-foreground leading-relaxed mb-4">{step.intro}</p>
                    {step.lead && <p className="text-sm font-semibold text-foreground mb-3">{step.lead}</p>}
                    <CheckList items={step.items} columns={step.items.length > 3} />
                    {step.outro && <p className="text-foreground font-medium mt-5">{step.outro}</p>}
                    {step.note && <p className="text-xs text-muted-foreground mt-3">{step.note}</p>}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== NOVA ===== */}
      <section className="py-20 px-4 bg-secondary/20">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div {...fadeIn}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-4">
              <Bot className="w-4 h-4 text-primary" />
              <span className="text-sm gradient-text font-medium">You're not building alone</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Meet Atlas — Your Personal AI Business Partner</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Traditional software needs you to operate the tools. Empire AI is being built so AI agents operate the tools for you.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Atlas is where it starts. Tell Atlas what you want to build. Atlas remembers your business, your approved decisions and your progress, then recommends the next best step.
            </p>
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-6 mb-8 text-left">
              <p className="text-sm text-muted-foreground mb-2">You:</p>
              <p className="text-foreground font-semibold mb-4">"Atlas, I want to build a digital product business that helps men over 40 improve their fitness."</p>
              <p className="text-sm text-muted-foreground">Atlas works from there: the market, the opportunity, the plan, and what needs your approval.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8 text-left">
              {[
                ["Talk or type to Atlas from anywhere in the app", "now"],
                ["Persistent memory of your business and decisions", "now"],
                ["Recommended next best action", "now"],
                ["Approval checkpoints before important steps", "now"],
                ["Atlas starting and monitoring agent work for you", "building"],
                ["Resuming interrupted workflows automatically", "building"],
              ].map(([line, status]) => (
                <div key={line} className="p-4 rounded-xl bg-secondary/30 border border-border/50 flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-foreground">{line}</p>
                  <span className={`shrink-0 text-[11px] px-2 py-0.5 rounded-full border ${status === "now" ? "border-primary/40 text-primary" : "border-border text-muted-foreground"}`}>{AVAILABILITY[status as Availability]}</span>
                </div>
              ))}
            </div>
            <p className="text-foreground font-medium">
              You communicate the vision, make the decisions and review the work.
            </p>
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== BUSINESS FACTORY ===== */}
      <section className="py-20 px-4" data-testid="factory-pipeline">
        <div className="max-w-4xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">A Standardized Production Line for Digital Businesses</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Not another collection of AI generators. Different entrepreneurs build different businesses using the same production process, quality requirements and execution standards.
            </p>
          </motion.div>
          <motion.ol {...fadeIn} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-12">
            {PIPELINE.map((p, i) => (
              <li key={p.stage} className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                <div className="flex items-center justify-between gap-3 mb-1">
                  <p className="font-bold text-foreground">{i + 1}. {p.stage}</p>
                  <span className={`shrink-0 text-[11px] px-2 py-0.5 rounded-full border ${p.status === "now" ? "border-primary/40 text-primary" : "border-border text-muted-foreground"}`}>{AVAILABILITY[p.status]}</span>
                </div>
                <p className="text-sm text-muted-foreground">{p.delivers}</p>
              </li>
            ))}
          </motion.ol>

          <motion.div {...fadeIn} className="text-center mb-8">
            <h3 className="text-2xl md:text-3xl font-bold mb-3">Your Specialized AI Workforce</h3>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Each role follows the same playbook and reads from one shared record of your business, so you never re-enter the same details.
            </p>
          </motion.div>
          <motion.ul {...fadeIn} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {WORKFORCE.map((w) => (
              <li key={w.role} className="p-4 rounded-xl border border-border/50">
                <p className="font-semibold text-foreground text-sm">{w.role}</p>
                <p className="text-sm text-muted-foreground">{w.job}</p>
              </li>
            ))}
          </motion.ul>
          <p className="text-xs text-muted-foreground text-center mb-12">
            Today these roles are tools you start yourself inside each department. Fully delegated, agent-run execution is in development and stays locked until spending limits and quality checks are enforced.
          </p>

          <motion.div {...fadeIn}>
            <Card className="border-border/50">
              <CardContent className="p-6 md:p-8">
                <h3 className="text-xl font-bold mb-2">Evidence, Not Guesswork — and Nothing Marked Done Just Because AI Replied</h3>
                <p className="text-sm text-muted-foreground mb-4">The standards the factory is being built around:</p>
                <CheckList
                  columns
                  items={[
                    "Research that separates verified data, public signals, estimates and AI hypotheses",
                    "Sources, dates, confidence levels and data limits shown",
                    "No fabricated sales figures or demand numbers",
                    "Every asset checked against defined acceptance criteria",
                    "Failed checks sent back with reasons, then re-checked",
                    "Your approval before publishing, payments or spending",
                  ]}
                />
                <p className="text-xs text-muted-foreground mt-4">The research evidence labels and the independent quality engine are in development. Empire AI provides a repeatable process, not guaranteed commercial success.</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== PLAYBOOKS ===== */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-4">
              <ListChecks className="w-4 h-4 text-primary" />
              <span className="text-sm gradient-text font-medium">Structured, not blank</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-6">The Secret Is in the Playbooks</h2>
            <p className="text-muted-foreground">Traditional AI tools give you a blank prompt box.</p>
            <p className="text-foreground font-semibold mt-2">Empire AI gives you a structured business-building system.</p>
          </motion.div>
          <motion.div {...fadeIn}>
            <Card className="border-border/50 mb-8">
              <CardContent className="p-6 md:p-8">
                <p className="text-sm font-semibold text-foreground mb-4">Our programmable business playbooks are designed to define:</p>
                <CheckList
                  columns
                  items={[
                    "What needs to happen next",
                    "Which tools should be used",
                    "What information is required",
                    "What successful execution looks like",
                    "Which decisions require your approval",
                    "How progress and completed assets are recorded",
                  ]}
                />
              </CardContent>
            </Card>
            <p className="text-muted-foreground leading-relaxed text-center mb-6">
              The goal is to turn powerful general-purpose AI agents into specialized business-building assistants.
            </p>
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-6 text-center">
              <p className="text-foreground font-bold text-lg">No more starting from a blank screen.</p>
              <p className="gradient-text font-bold text-lg">No more guessing what prompt to write next.</p>
            </div>
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== CONTROL ===== */}
      <section className="py-20 px-4 bg-secondary/20">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div {...fadeIn}>
            <ShieldCheck className="w-14 h-14 text-primary mx-auto mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Build With Confidence. Stay in Control.</h2>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Empire AI is designed around founder ownership and responsible automation.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left mb-8">
              {[
                "Organized business workspaces",
                "Persistent business memory",
                "Secure digital product storage",
                "Controlled AI credit consumption",
                "Human approval checkpoints",
                "Authorized agent permissions",
                "Transparent project progress",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2 p-3 rounded-lg bg-secondary/30 border border-border/50">
                  <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground">{item}</span>
                </div>
              ))}
            </div>
            <p className="text-foreground font-semibold text-lg">Your AI tools should work for you — not the other way around.</p>
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== VIRALDNA ===== */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div {...fadeIn}>
            <TrendingUp className="w-14 h-14 text-accent mx-auto mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Once You've Built Your Business, It's Time to Grow It.</h2>
            <p className="text-foreground font-semibold">Empire AI is the builder.</p>
            <p className="text-foreground font-semibold mb-5">ViralDNA is our planned marketing and growth companion.</p>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Together, our vision is to create a complete ecosystem that takes entrepreneurs from market research and product creation to content marketing, customer acquisition and revenue optimization.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {["Build with Empire AI.", "Grow with ViralDNA.", "Keep ownership of your business."].map((line) => (
                <div key={line} className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                  <p className="text-sm font-semibold text-foreground">{line}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== WHO IT'S FOR ===== */}
      <section className="py-20 px-4 bg-secondary/20">
        <div className="max-w-3xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-8">
            <Users className="w-12 h-12 text-primary mx-auto mb-4" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Who Is Empire AI For?</h2>
            <p className="text-muted-foreground">Empire AI is designed for:</p>
          </motion.div>
          <motion.div {...fadeIn}>
            <Card className="border-border/50 mb-8">
              <CardContent className="p-6 md:p-8">
                <CheckList
                  columns
                  items={[
                    "Aspiring digital entrepreneurs",
                    "Digital product creators",
                    "Content creators",
                    "Affiliate marketers developing their own products",
                    "Coaches and consultants",
                    "Freelancers",
                    "Solopreneurs",
                    "AI automation enthusiasts",
                    "Entrepreneurs building multiple digital brands",
                  ]}
                />
              </CardContent>
            </Card>
            <p className="text-muted-foreground leading-relaxed text-center">
              Whether you're starting your first business or preparing your next launch, Empire AI gives you a structured place to bring your ideas to life.
            </p>
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== PRICING ===== */}
      <section id="pricing-section" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold">Choose Your Empire</h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {PLANS.map((plan) => (
              <motion.div key={plan.name} {...fadeIn} className="h-full">
                <Card className={`h-full relative ${plan.recommended ? "border-2 border-primary/50 bg-primary/5" : "border-border/50"}`}>
                  {plan.recommended && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                      Recommended
                    </span>
                  )}
                  <CardContent className="p-6 flex flex-col h-full">
                    <p className="text-sm font-bold uppercase tracking-widest text-primary mb-2">{plan.name}</p>
                    <p className="mb-2">
                      <span className="text-4xl font-black text-foreground">{plan.price}</span>
                      <span className="text-sm text-muted-foreground">/month</span>
                    </p>
                    <p className="text-sm text-muted-foreground mb-5 min-h-[40px]">{plan.tagline}</p>
                    <div className="flex-1 mb-6">
                      <CheckList items={plan.items} />
                    </div>
                    <Button variant={plan.recommended ? "hero" : "outline"} className="w-full" onClick={handleCTA}>
                      {plan.cta}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground text-center max-w-3xl mx-auto mt-8 leading-relaxed">
            All prices are in USD. Usage allowances vary by subscription. Third-party AI subscriptions, external software, payment processing and additional API usage may require separate fees.
          </p>
        </div>
      </section>

      <SectionDivider />

      {/* ===== FAQ ===== */}
      <section className="py-20 px-4 bg-secondary/20">
        <div className="max-w-3xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold">Frequently Asked Questions</h2>
          </motion.div>
          <motion.div {...fadeIn} className="space-y-3">
            {FAQS.map((f) => (
              <FAQItem key={f.q} q={f.q} a={f.a} />
            ))}
          </motion.div>
        </div>
      </section>

      <SectionDivider />

      {/* ===== FINAL CALL ===== */}
      <section className="py-24 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div {...fadeIn}>
            <h2 className="text-3xl md:text-4xl font-bold mb-8">Your Next Business Starts With One Decision.</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              You can spend another six months collecting ideas, watching tutorials and experimenting with disconnected AI tools.
            </p>
            <p className="text-foreground font-semibold mb-8">
              Or you can start turning your ideas into actual business assets today.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
              {["Start with a free business blueprint.", "Discover an opportunity.", "Create something valuable.", "Build your next business."].map((line) => (
                <div key={line} className="p-4 rounded-xl bg-secondary/30 border border-border/50 flex items-center justify-center">
                  <p className="text-sm font-semibold text-foreground">{line}</p>
                </div>
              ))}
            </div>
            <p className="text-lg text-muted-foreground mb-2">Your Idea. Your AI Agent. Your Next Business.</p>
            <p className="text-3xl md:text-4xl font-black tracking-[0.3em] gradient-text glow-text mb-8">EMPIRE AI</p>
            <Button variant="hero" size="xl" onClick={handleCTA} className="dual-glow max-w-full whitespace-normal h-auto py-4">
              Start Building My Empire — Free
              <ArrowRight className="w-5 h-5 shrink-0" />
            </Button>
            <p className="text-sm text-muted-foreground mt-6">Build it. Launch it. Grow it. Repeat.</p>
          </motion.div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="py-8 px-4 pb-24 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="font-bold flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Empire AI
          </span>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <button onClick={() => navigate("/coach")} className="hover:text-foreground transition-colors">Atlas</button>
            <button onClick={() => navigate("/dashboard")} className="hover:text-foreground transition-colors">Dashboard</button>
            <button onClick={scrollToPricing} className="hover:text-foreground transition-colors">Pricing</button>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 Empire AI</p>
        </div>
      </footer>

      {/* ===== FLOATING BAR ===== */}
      {showFloatingBar && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-t border-primary/20 shadow-[0_-4px_30px_hsl(var(--primary)/0.15)]"
        >
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-foreground">Empire AI</p>
              <p className="text-xs text-muted-foreground">Your Idea. Your AI Agent. Your Next Business.</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-end">
              <Button variant="outline" size="sm" onClick={scrollToPricing}>See plans</Button>
              <Button variant="hero" size="sm" onClick={handleCTA} className="dual-glow">
                Start Building for Free
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Index;
