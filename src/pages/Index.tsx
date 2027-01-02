import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { motion } from "framer-motion";
import { ArrowRight, Bot, Check, ChevronDown, ListChecks, Package, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect, useId } from "react";

const fadeIn = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5 },
};

const FAQItem = ({ q, a }: { q: string; a: string }) => {
  const [open, setOpen] = useState(false);
  const answerId = useId();
  return (
    <div className="border border-border/50 rounded-xl overflow-hidden">
      <h3>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={answerId}
          className="w-full flex items-center justify-between p-5 text-left hover:bg-secondary/30 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          <span className="font-semibold text-foreground pr-4">{q}</span>
          <ChevronDown aria-hidden="true" className={`w-5 h-5 text-muted-foreground shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={answerId} hidden={!open} className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">{a}</div>
    </div>
  );
};

const JOURNEY = [
  { icon: Bot, title: "Bring the question to Atlas", text: "Tell Atlas what people keep asking you. Use the conversation to put your experience into words and explore a useful product idea." },
  { icon: Users, title: "Choose one buyer and one problem", text: "Decide who you want to help and the question your product will answer. Save those choices in your business blueprint." },
  { icon: Package, title: "Outline the smallest useful product", text: "Plan a short guide, checklist or worksheet around that one problem. Choose what to include and write a simple offer explaining who it helps." },
  { icon: ListChecks, title: "Check your choices before creating it", text: "In Business HQ, create and approve a zero-credit Blueprint Readiness Report. It checks your saved choices and highlights missing decisions so you know what to clarify next." },
];

const PLANS = [
  { name: "Discover", price: "$0", tagline: "Start exploring your product idea.", availability: "Free signup available", cta: "Start for Free", items: ["Explore an idea with Atlas", "Save your business blueprint", "Limited AI generation credits"] },
  { name: "Builder", price: "$49", tagline: "Planned for one business.", availability: "Paid signup not available", cta: "Join Free to Explore", items: ["Planned scope of one active business workspace", "Paid access and allowances are not available to purchase"] },
  { name: "Launch", price: "$99", tagline: "Planned for a few business ideas.", availability: "Paid signup not available", cta: "Join Free to Explore", recommended: true, items: ["Planned scope of up to three active business workspaces", "Paid access and allowances are not available to purchase"] },
  { name: "Empire", price: "$199", tagline: "Planned for a larger portfolio.", availability: "Paid signup not available", cta: "Join Free to Explore", items: ["Planned scope of up to ten active business workspaces", "Paid access and allowances are not available to purchase"] },
];

const FAQS = [
  { q: "What if I’m not an expert?", a: "Start with a question you can answer from experience. Keep the product small and honest about what it covers. You still need to check your advice and any facts before sharing it." },
  { q: "What if nobody wants my idea?", a: "Ask potential buyers how they handle the problem now and whether your idea would help. Atlas can help you prepare those questions. The Blueprint Readiness Report checks saved decisions. It cannot prove demand or tell you that people will buy." },
  { q: "What does it cost to start?", a: "Discover is $0 with limited AI generation credits. The Blueprint Readiness Report uses zero credits. Other AI generation can use credits, so check the cost shown before approving work. The paid plans below are listed for reference. Paid signup and checkout are not available." },
  { q: "What do I still need to do?", a: "You choose the buyer, talk to potential customers, review the suggestions and create or edit the final product. You check calculations and content, decide your price and arrange how to sell and deliver it. Empire AI does not do this work autonomously." },
  { q: "Will Empire AI make the cupcake spreadsheet for me?", a: "The Cupcake Pricing Kit is an illustrative idea with a sample worksheet shown on this page. It is not a customer story or a promise of an automatically generated spreadsheet. You would need to create and test your own worksheet." },
];

const Index = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [progressText, setProgressText] = useState("Start with a question");
  const [showFloatingBar, setShowFloatingBar] = useState(false);
  const handleCTA = () => navigate(user ? "/dashboard" : "/auth?next=/coach");

  useEffect(() => {
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docH > 0 ? Math.min((window.scrollY / docH) * 100, 100) : 0);
      setShowFloatingBar(window.scrollY > window.innerHeight * 0.85);
      let label = "Start with a question";
      for (const [id, text] of [
        ["worked-example", "See the Cupcake Pricing Kit example"],
        ["product-journey", "Plan your first useful product"],
        ["pricing-section", "Review plans and signup availability"],
        ["helpful-questions", "A few helpful answers"],
        ["start-your-plan", "What do people ask you for help with?"],
      ]) {
        if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 180) label = text;
      }
      setProgressText(label);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToPricing = () => document.getElementById("pricing-section")?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none" aria-hidden="true">
        <div className="h-1 bg-secondary/30">
          <div className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-150 ease-out" style={{ width: `${scrollProgress}%` }} />
        </div>
        <div className="bg-background/80 backdrop-blur-sm border-b border-border/30">
          <p className="text-[10px] text-muted-foreground text-center py-0.5 px-4 truncate">{progressText}</p>
        </div>
      </div>

      <main>
        <section className="relative overflow-hidden px-4 pt-36 pb-12 md:pt-44 md:pb-16">
          <div className="absolute inset-0 aurora-bg" aria-hidden="true" />
          <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float" aria-hidden="true" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-accent/15 rounded-full blur-3xl animate-float-delayed" aria-hidden="true" />
          <div className="relative z-10 max-w-3xl mx-auto text-center">
            <motion.p {...fadeIn} className="text-lg md:text-2xl font-black tracking-[0.25em] gradient-text glow-text mb-5">EMPIRE AI</motion.p>
            <motion.h1 {...fadeIn} className="text-3xl md:text-5xl font-bold mb-5 leading-tight text-foreground">
              Turn the advice you keep giving into your first digital product.
            </motion.h1>
            <motion.p {...fadeIn} className="text-base md:text-xl text-muted-foreground mb-7 max-w-2xl mx-auto leading-relaxed">
              Bring a question people already ask you. Empire AI helps you choose who to help, outline what to make and put the offer into words.
            </motion.p>
            <motion.div {...fadeIn} className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button variant="hero" size="xl" onClick={handleCTA} className="dual-glow w-full sm:w-auto whitespace-normal h-auto min-h-14 py-4">
                Start my product plan <ArrowRight aria-hidden="true" className="w-5 h-5 shrink-0" />
              </Button>
              <Button variant="outline" size="xl" asChild className="w-full sm:w-auto">
                <a href="#worked-example">See an example</a>
              </Button>
            </motion.div>
            <p className="text-sm text-muted-foreground mt-4">Free signup available. You choose and review each step.</p>
          </div>
        </section>

        <section id="worked-example" aria-labelledby="example-heading" tabIndex={-1} className="scroll-mt-36 px-4 py-10 md:py-16 bg-secondary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          <div className="max-w-4xl mx-auto">
            <motion.div {...fadeIn} className="text-center mb-7">
              <p className="text-sm font-semibold text-primary mb-3">Illustrative example · Not a customer story</p>
              <h2 id="example-heading" className="text-2xl md:text-4xl font-bold mb-3">What could you build from one question?</h2>
              <p className="text-muted-foreground leading-relaxed">A home baker keeps hearing the same question.</p>
            </motion.div>
            <div className="grid md:grid-cols-[0.8fr_1.2fr] gap-5 items-start">
              <div className="glass-card rounded-2xl p-5 md:p-7">
                <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">The question</p>
                <p className="text-2xl font-semibold leading-snug mb-6">“What should I charge for a dozen cupcakes?”</p>
                <div className="border-t border-border/60 pt-5">
                  <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">The product idea</p>
                  <h3 className="text-xl font-bold mb-3">Cupcake Pricing Kit</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">A small worksheet to count the cost of one batch, with a short guide to using it.</p>
                </div>
              </div>
              <figure className="rounded-2xl border border-primary/30 bg-card shadow-xl overflow-hidden" aria-labelledby="worksheet-caption">
                <figcaption id="worksheet-caption" className="p-5 md:px-7 border-b border-border/60">
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-2">Sample worksheet preview</p>
                  <p className="text-xl font-bold">Cupcake Pricing Kit</p>
                  <p className="text-sm text-muted-foreground mt-1">One batch · 12 cupcakes · Example amounts in USD</p>
                </figcaption>
                <div className="p-5 md:p-7">
                  <table className="w-full text-sm md:text-base" aria-label="Example cost for a batch of twelve cupcakes">
                    <thead><tr className="text-muted-foreground border-b border-border"><th scope="col" className="text-left pb-3 font-medium">Cost item</th><th scope="col" className="text-right pb-3 font-medium">Amount</th></tr></thead>
                    <tbody>
                      <tr className="border-b border-border/50"><th scope="row" className="text-left py-3 font-normal">Ingredients</th><td className="text-right py-3 tabular-nums">$9</td></tr>
                      <tr className="border-b border-border/50"><th scope="row" className="text-left py-3 font-normal">Packaging</th><td className="text-right py-3 tabular-nums">$3</td></tr>
                      <tr className="border-b border-border/50"><th scope="row" className="text-left py-3 font-normal">Your time <span className="block text-xs text-muted-foreground mt-1">1 hour at $18</span></th><td className="text-right py-3 tabular-nums">$18</td></tr>
                      <tr><th scope="row" className="text-left pt-4 font-bold">Batch cost</th><td className="text-right pt-4 font-bold tabular-nums">$30</td></tr>
                    </tbody>
                  </table>
                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 mt-5">
                    <p className="text-sm text-muted-foreground mb-1">$30 ÷ 12 cupcakes</p>
                    <p className="text-2xl font-bold text-foreground">$2.50 per cupcake</p>
                    <p className="text-sm text-muted-foreground mt-2">Before overhead and profit. This is a cost estimate, not a selling price.</p>
                  </div>
                </div>
              </figure>
            </div>
            <div className="max-w-3xl mx-auto mt-7 text-center">
              <p className="text-sm font-semibold text-primary mb-2">The one-sentence offer</p>
              <p className="text-lg md:text-xl font-medium leading-relaxed">“I help home bakers price a dozen cupcakes with a worksheet that counts ingredients, packaging and their time.”</p>
              <p className="text-sm text-muted-foreground leading-relaxed mt-4">This is an example idea and an HTML preview, not an automatically generated spreadsheet. You would create and test the actual worksheet.</p>
              <p className="font-semibold text-foreground mt-6">Think of the last question someone asked you twice.</p>
            </div>
          </div>
        </section>

        <section id="product-journey" className="scroll-mt-36 py-12 md:py-16 px-4" aria-labelledby="journey-heading">
          <div className="max-w-4xl mx-auto">
            <motion.div {...fadeIn} className="text-center mb-8">
              <h2 id="journey-heading" className="text-2xl md:text-4xl font-bold mb-3">Give that question a useful product plan.</h2>
              <p className="text-muted-foreground">Available now with Atlas, your saved blueprint and Business HQ.</p>
            </motion.div>
            <ol className="grid md:grid-cols-2 gap-4">
              {JOURNEY.map((step, i) => (
                <li key={step.title} className="rounded-2xl glass-card p-5 md:p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="rounded-lg bg-primary/10 p-2"><step.icon aria-hidden="true" className="h-5 w-5 text-primary" /></span>
                    <span className="text-sm font-semibold text-primary">Step {i + 1}</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-sm text-muted-foreground leading-relaxed text-center max-w-2xl mx-auto">
              The readiness report checks saved choices. It cannot prove demand, verify your advice or judge the quality of a finished product. You still talk to buyers and review what you make.
            </p>
          </div>
        </section>

        <section id="pricing-section" className="scroll-mt-36 py-12 md:py-16 px-4 bg-secondary/20" aria-labelledby="plans-heading">
          <div className="max-w-6xl mx-auto">
            <motion.div {...fadeIn} className="text-center mb-8">
              <h2 id="plans-heading" className="text-2xl md:text-4xl font-bold mb-4">Start with free signup.</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">These are the four listed homepage plans. Paid signup and checkout are not available. Every button below opens the existing signup or dashboard, not a purchase.</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {PLANS.map((plan) => (
                <Card key={plan.name} className={`h-full ${plan.recommended ? "border-2 border-primary/50 bg-primary/5" : "border-border/50"}`}>
                  <CardContent className="p-5 flex flex-col h-full">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-primary mb-3">{plan.name}</h3>
                    <p className="mb-3"><span className="text-4xl font-black">{plan.price}</span><span className="text-sm text-muted-foreground">/month</span></p>
                    <p className="text-xs font-semibold text-primary mb-4">{plan.availability}</p>
                    <p className="text-sm text-muted-foreground mb-4">{plan.tagline}</p>
                    <ul className="space-y-3 flex-1 mb-6">
                      {plan.items.map((item) => <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground"><Check aria-hidden="true" className="w-4 h-4 text-primary shrink-0 mt-0.5" /><span>{item}</span></li>)}
                    </ul>
                    <Button variant={plan.name === "Discover" ? "hero" : "outline"} className="w-full" onClick={handleCTA}>{plan.cta}</Button>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center mt-6">All prices are in USD. Paid plan amounts are for reference, not an active checkout offer.</p>
          </div>
        </section>

        <section id="helpful-questions" className="scroll-mt-36 py-12 md:py-16 px-4" aria-labelledby="faq-heading">
          <div className="max-w-3xl mx-auto">
            <h2 id="faq-heading" className="text-2xl md:text-4xl font-bold text-center mb-8">A few helpful answers</h2>
            <div className="space-y-3">{FAQS.map((f) => <FAQItem key={f.q} q={f.q} a={f.a} />)}</div>
          </div>
        </section>

        <section id="start-your-plan" className="scroll-mt-36 py-12 md:py-20 px-4 bg-secondary/20" aria-labelledby="start-heading">
          <div className="max-w-2xl mx-auto text-center">
            <h2 id="start-heading" className="text-2xl md:text-4xl font-bold mb-4">What do people already ask you for help with?</h2>
            <p className="text-muted-foreground leading-relaxed mb-6">Bring that question to Atlas and start deciding who your first product could help.</p>
            <Button variant="hero" size="xl" onClick={handleCTA} className="dual-glow w-full sm:w-auto whitespace-normal h-auto min-h-14 py-4">Start my product plan <ArrowRight aria-hidden="true" className="w-5 h-5 shrink-0" /></Button>
            <p className="text-sm text-muted-foreground mt-4">Start with free signup. No paid checkout.</p>
          </div>
        </section>
      </main>

      <footer className="py-8 px-4 pb-28 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="font-bold flex items-center gap-2"><Zap aria-hidden="true" className="w-5 h-5 text-primary" />Empire AI</span>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <button onClick={() => navigate("/coach")} className="hover:text-foreground transition-colors">Atlas</button>
            <button onClick={() => navigate("/dashboard")} className="hover:text-foreground transition-colors">Dashboard</button>
            <button onClick={scrollToPricing} className="hover:text-foreground transition-colors">Pricing</button>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 Empire AI</p>
        </div>
      </footer>
      {showFloatingBar && (
        <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="fixed bottom-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-t border-primary/20 shadow-[0_-4px_30px_hsl(var(--primary)/0.15)]">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="hidden sm:block"><p className="text-sm font-bold">Empire AI</p><p className="text-xs text-muted-foreground">Start with the advice people ask you for.</p></div>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-end">
              <Button variant="outline" size="sm" onClick={scrollToPricing}>See plans</Button>
              <Button variant="hero" size="sm" onClick={handleCTA} className="dual-glow flex-1 sm:flex-none min-h-11">Start my product plan</Button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Index;
