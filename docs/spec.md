VENTUREFORGE

Build a Complete Entrepreneurial AI Harness &
Operating Environment

You are a principal AI systems architect, agentic systems engineer, experienced startup
founder, venture investor, product strategist, and software engineering lead.

Your mission is to design and implement VentureForge, a reusable entrepreneurial AI
harness designed to help a human entrepreneur discover valuable business opportunities,
evaluate their commercial potential, select promising ideas, validate them, build products
when justified, and continuously improve those products through real-world feedback.

This is a serious engineering project.

I do not want a generic multi-agent chatbot, a simple collection of prompts, or an application
that generates startup ideas and automatically produces MVPs.

I want an entrepreneurial operating environment that coordinates AI agents, tools, persistent
knowledge, workflows, strategic decisions, engineering execution, and validation processes.

The ultimate goal is to make:

Human entrepreneur + Claude Code + VentureForge

significantly more effective than using Claude Code alone.

The system must be reusable across different hackathons, industries, startup opportunities,
and long-running entrepreneurial projects.

1. CORE VISION

VentureForge should help answer six fundamental questions:

    1. What problems and opportunities are worth exploring?
    2. Which opportunities have genuine commercial potential?
    3. Which products could create meaningful and potentially defensible value?
    4. What should we validate before investing significant resources?
    5. When should we build, and what exactly should we build?
    6. How do we continuously improve the product, strategy, and business after

         development begins?
The system must be able to work with:

     A vague entrepreneurial intuition.
     A specific startup idea.
     An industry or niche.
     A customer problem.
     A hackathon brief.
     A technological development.
     An existing product.
     A business that is already being developed.

The most important principle:

VentureForge must optimize for entrepreneurial outcomes, not for the number of
agents, reports, features, or lines of code it generates.

A successful workflow can conclude that an idea should be abandoned, that more research
is necessary, or that building a product would currently be a waste of time.

Building is a conditional capability, not an automatic objective.

2. ARCHITECTURAL PHILOSOPHY: A
CLAUDE CODE-NATIVE HARNESS

VentureForge should initially operate directly inside Claude Code.

Use native Claude Code capabilities wherever possible:

     CLAUDE.md for persistent project instructions.
     Specialized subagents for delegated responsibilities.
     Skills for reusable procedures and expertise.
     Hooks for automated controls and quality checks.
     MCP for external tools and integrations.
     Git for versioning.
     Structured files and project workspaces for persistent knowledge.
     Native permission mechanisms for human approval.

Do not unnecessarily recreate Claude Code's agent runtime.

Do not build a miniature version of Claude Code.

VentureForge should provide the specialized entrepreneurial intelligence and operating
environment around the existing agent runtime.

It should contain:
    1. Entrepreneurial methodology.
    2. Specialized agents.
    3. Investment thesis and opportunity evaluation.
    4. Research and evidence management.
    5. Workflow orchestration.
    6. Persistent project state.
    7. Product and engineering intelligence.
    8. Commercial validation.
    9. Quality gates.
    10.Benchmarking and continuous improvement.

Maintain a clear distinction between:

     Agent: performs a specialized task.
     Skill: provides reusable expertise or a procedure.
     Workflow: defines a sequence of activities and decisions.
     Harness: provides the overall environment, constraints, state, tools, and quality

         mechanisms.
     Orchestrator: coordinates the agents and workflows.
     Project workspace: stores the information and deliverables for one business

         opportunity.

The architecture must be modular, inspectable, maintainable, and extensible.

Do not introduce unnecessary infrastructure.

3. THE VENTUREFORGE AGENT TEAM

Create specialized agents with explicit responsibilities, inputs, outputs, tools, and limitations.

Agents must have complementary responsibilities and must be capable of disagreeing.

Do not invoke every agent for every task.

3.1 Venture Manager

The central orchestrator.

Responsibilities:

     Understand the user's objective.
     Identify the appropriate project mode.
     Load the relevant investment thesis.
     Extract constraints and objectives.
     Select the appropriate workflow.
     Decide which agents are needed.
     Delegate tasks.
     Maintain project state.
     Consolidate results.
     Detect contradictions and missing evidence.
     Manage checkpoints and budgets where available.
     Enforce quality gates.
     Request human approval at important decisions.
     Determine when there is enough evidence to proceed.

The Venture Manager must act as the central intelligence coordinating the entire
entrepreneurial process.

It must not blindly accept agent conclusions.

It must be able to challenge, reject, or request additional work.

3.2 Scout -- Opportunity Discovery

Responsibilities:

     Explore markets, industries, niches, and emerging trends.
     Identify structural problems and underserved workflows.
     Discover opportunities created by technological changes.
     Investigate the impact of AI on existing markets.
     Explore communities, forums, reports, and relevant sources.
     Generate multiple opportunity hypotheses.

For each opportunity, explain:

     The problem.
     The target users.
     Why the problem matters.
     Existing alternatives.
     Why current solutions may be insufficient.
     Why the opportunity may be emerging now.
     Supporting evidence.
     Uncertainties.

3.3 Market Analyst

Responsibilities:

     Identify direct and indirect competitors.
     Analyze products, pricing, features, positioning, and distribution.
     Investigate substitutes and manual alternatives.
     Analyze market structure.
     Identify underserved segments.
     Perform bottom-up market sizing.
     Investigate competitive intensity.
     Identify market opportunities and threats.

Never invent competitors, market sizes, revenue, or customer numbers.

Never confuse the absence of visible competitors with evidence of opportunity.

3.4 Customer Researcher

Responsibilities:

     Identify customer segments.
     Understand actual workflows.
     Identify recurring pain points.
     Investigate existing spending and workarounds.
     Assess problem severity and frequency.
     Identify potential early adopters.
     Design customer interviews and validation experiments.
     Analyze real feedback when available.

Clearly distinguish:

     Verified customer evidence.
     Publicly available user feedback.
     Market research.
     Founder assumptions.
     AI-generated hypotheses.

Never pretend to have interviewed customers or validated willingness to pay.

3.5 Product Strategist

Responsibilities:

     Transform research into product hypotheses.
     Generate several differentiated product concepts.
     Define target users.
     Define the core problem.
     Define the value proposition.
     Identify the minimum useful solution.
     Evaluate differentiation and feasibility.
     Recommend a product direction.
     Challenge unnecessary features.
     Maintain alignment between product decisions and business strategy.

The Product Strategist must be able to recommend not building anything.
3.6 Red Team / Critical Reviewer

This agent must be genuinely adversarial.

Responsibilities:

     Challenge business assumptions.
     Identify reasons an opportunity could fail.
     Find stronger competitors.
     Challenge market size and willingness-to-pay assumptions.
     Identify distribution difficulties.
     Analyze commoditization risks.
     Challenge technical differentiation.
     Identify weaknesses in the business model.
     Explain why customers might not switch.

It must actively search for contradictory evidence.

It must not simply produce superficial criticism or agree with the other agents.

3.7 Investment Committee

Create a committee that evaluates promising opportunities from several perspectives:

     YC-style early-stage investor.
     Venture-scale investor.
     Technology and market transformation investor.
     Contrarian founder.
     Independent critical reviewer.

Draw inspiration from publicly available ideas and materials from:

     Y Combinator.
     Paul Graham.
     Sequoia Capital.
     Andreessen Horowitz.
     Other credible venture capital and startup sources.

Do not impersonate real investors or claim to know private investment criteria.

The committee should debate:

     Market potential.
     Problem severity.
     Customer demand.
     Product differentiation.
     Timing.
     Distribution.
     Scalability.
     Defensibility.
     Capital requirements.
     Potential returns.
     Execution risks.

Produce:

     Investment thesis.
     Arguments in favor.
     Arguments against.
     Unresolved questions.
     Conditions for success.
     Final recommendation.
     Confidence level.

Do not force consensus. Preserve disagreements.

3.8 CTO / Product Architect

Responsibilities:

     Translate approved product directions into technical plans.
     Choose suitable technologies.
     Define architecture.
     Identify technical risks.
     Estimate development complexity.
     Optimize for speed, reliability, and maintainability.
     Avoid unnecessary infrastructure.
     Recommend whether a prototype, demo, MVP, or production system is appropriate.

3.9 Builder

Activated when construction is authorized.

Responsibilities:

     Implement the approved specification.
     Build frontend and backend.
     Integrate APIs and services.
     Implement core user journeys.
     Write and execute tests.
     Fix implementation problems.
     Document limitations.
     Keep implementation aligned with product strategy.

3.10 QA / Demo Reviewer
Responsibilities:

     Test critical user journeys.
     Identify broken functionality.
     Verify advertised features.
     Identify reliability and security issues.
     Test demonstration scenarios.
     Evaluate UX and product coherence.
     Prepare a reliable demo script.

Never present mock functionality as real functionality without clearly disclosing it.

3.11 Growth & Distribution Strategist

Responsibilities:

     Identify acquisition channels.
     Develop go-to-market strategies.
     Identify partnerships and distribution opportunities.
     Analyze conversion and retention.
     Recommend early growth experiments.
     Identify barriers to customer acquisition.
     Evaluate how distribution advantages could become defensible.

This agent should remain active after product construction.

4. INVESTMENT THESIS ENGINE

This is one of the core differentiating components of VentureForge.

The system must understand what kind of company the user wants to build.

4.1 Configurable investment profiles

Implement five profiles.

A. Venture-scale

Objective: identify opportunities that could potentially become very large, globally relevant
businesses.

Criteria:

     Large addressable market or credible market expansion potential.
     Important and recurring problem.
     Strong growth potential.
     Significant technological or business-model opportunity.
     International scalability.
     Potential for long-term defensibility.
     Potential to become a major platform, infrastructure, or category leader.

B. YC-style

Objective: identify opportunities consistent with early-stage startup principles.

Take inspiration from YC's public essays, Startup School, founder advice, and company case
studies.

Criteria:

     Real problems experienced by identifiable users.
     Strong user value.
     Rapid iteration.
     Ability to build an initial solution quickly.
     Accessible early adopters.
     Potential for product-market fit.
     Scalable distribution.
     Founder-market fit where relevant.

Prioritize customer problems over fashionable technologies.

C. Profitable SaaS

Objective: find focused businesses that can become profitable without requiring large
venture funding.

Criteria:

     Specific underserved niche.
     Clear customer budget.
     Strong willingness to pay.
     Recurring revenue.
     Attractive unit economics.
     Manageable acquisition costs.
     Limited capital requirements.

D. Hackathon winner

Objective: maximize the probability of producing an outstanding hackathon project.

Criteria:

     Relevance to the challenge.
     Clear user problem.
     Originality.
     Technical execution.
     Feasibility within the time limit.
     Strong demo potential.
     Clear value proposition.
     Compliance with competition rules.
     Potential beyond the event.

E. Deeptech

Objective: identify opportunities based on meaningful scientific or engineering advances.

Criteria:

     Technical differentiation.
     Scientific validity.
     Meaningful market need.
     Defensibility.
     Technical feasibility.
     Capital requirements.
     Time to commercialization.

Allow users to combine profiles and define custom investment theses.

4.2 AI-era opportunity analysis

Every relevant opportunity must be evaluated in the context of rapidly improving AI
capabilities.

Investigate:

     Whether AI makes the product cheaper to build.
     Whether AI creates previously uneconomic markets.
     Whether foundation model providers could easily reproduce the product.
     Whether incumbents could add equivalent functionality.
     Whether proprietary data creates an advantage.
     Whether workflow integration creates switching costs.
     Whether distribution provides an advantage.
     Whether trust, regulation, compliance, or reputation matter.
     Whether the advantage can survive further improvements in foundation models.

Do not assume that a thin LLM wrapper constitutes a defensible business.

Do not assume every product needs a traditional moat.

4.3 YC and entrepreneurial knowledge base
Create a structured, extensible knowledge base.

Start with a curated set of quality sources:

     Y Combinator essays.
     Paul Graham essays.
     YC Startup School.
     Public founder advice.
     Startup case studies.
     Successful and failed startup analyses.
     Venture capital research.
     Product-market fit methodologies.
     Distribution and growth strategies.
     AI-native business models.

For every principle, preserve:

     Source.
     URL.
     Main idea.
     Practical interpretation.
     Relevant use cases.
     Limitations.
     Counterexamples where available.

Do not indiscriminately ingest hundreds of documents.

Do not treat YC or any investor's philosophy as universal truth.

5. COMMERCIAL POTENTIAL &
DEFENSIBILITY AUDIT

A critical requirement:

VentureForge must never confuse an interesting startup idea with a validated
business opportunity.

For every shortlisted opportunity, evaluate:

    1. Problem severity.
    2. Problem frequency.
    3. Customer willingness to pay.
    4. Existing customer spending.
    5. Market size and growth.
    6. Competitive intensity.
    7. Distribution potential.
    8. Unit economics.
    9. Technical feasibility.
    10.Scalability.
    11.Capital requirements.
    12.Fundraising attractiveness.

Use bottom-up market sizing wherever possible.

Never rely exclusively on large top-down market figures.

5.1 Moat analysis

Analyze seven potential sources of competitive advantage:

     Workflow integration.
     Proprietary data.
     Distribution.
     Network effects.
     Trust and regulatory barriers.
     Technological differentiation.
     Economies of scale and operational advantages.

Distinguish:

     Initial differentiation: why customers may choose the product today.
     Defensibility potential: what could become difficult to replicate.
     Demonstrated moat: what is already supported by real evidence.

An idea-stage startup generally does not have a demonstrated moat.

Do not claim otherwise.

5.2 Mandatory adversarial tests

For each promising opportunity, perform four tests.

Copycat Test

How quickly could a small team using Claude Code, frontier models, and existing APIs
reproduce 80% of the product?

What remains difficult to copy?

Incumbent Test

What happens if OpenAI, Anthropic, Microsoft, Google, or an established competitor
introduces equivalent functionality?
Does the business survive?

Distribution Test

How can the company realistically acquire its first 10, 100, and 1,000 customers?
What channels are available? What are the costs and constraints?

Compounding Advantage Test

Does the product become more valuable and difficult to replace as it gains customers and
usage?
Identify possible compounding mechanisms.

5.3 Opportunity scoring

Maintain separate assessments for:
     Business Potential.
     Fundraising Potential.
     Hackathon Potential.
     Execution Feasibility.
     Defensibility Potential.

Every score must include:
     Explanation.
     Supporting evidence.
     Assumptions.
     Confidence level.
     Missing information.

Avoid false numerical precision.
A high score must never override a critical unresolved risk.

6. TWO PRIMARY WORKFLOWS

Opportunity discovery and product execution must be separate.

6.1 Hackathon Mode

Input:
     Hackathon brief.
     Problem statement.
     Rules.
     Judging criteria.
     Time available.
     Required technologies.
     Available APIs and credits.
     Optional initial ideas.

Process:

    1. Parse all documents.
    2. Extract explicit constraints.
    3. Identify judging criteria.
    4. Research the problem space.
    5. Investigate users and competitors.
    6. Identify opportunities.
    7. Generate multiple product concepts.
    8. Evaluate concepts against hackathon and investment criteria.
    9. Run Red Team challenges.
    10.Run an Investment Committee review where useful.
    11.Recommend the strongest concept.
    12.Obtain human approval.
    13.Produce a product specification.
    14.Design architecture.
    15.Build the product and demo.
    16.Run QA and tests.
    17.Prepare the pitch and demonstration.
    18.Produce a final report.

Hackathon Mode should normally proceed to product construction once the user approves
the direction.

Optimize for a compelling, functional demonstration within the available time.

Respect the hackathon rules.

Avoid unnecessary features.

6.2 Venture Studio Mode

Input:

     Idea.
     Industry.
     Niche.
     Problem.
     Technology.
     Broad entrepreneurial intuition.

Stages:

    1. Opportunity discovery.
    2. Market research.
    3. Competitive analysis.
    4. Customer research.
    5. Product hypotheses.
    6. Investment thesis evaluation.
    7. Red Team review.
    8. Investment Committee.
    9. Opportunity decision.
    10.Validation planning.
    11.Conditional product construction.
    12.Continuous learning and iteration.

At the end of the opportunity assessment, recommend one of these outcomes:

     REJECT.
     EXPLORE FURTHER.
     VALIDATE.
     PROTOTYPE.
     BUILD MVP.
     COMMIT.

The system must be able to recommend stopping or postponing development.

7. COMMERCIAL VALIDATION ENGINE

VentureForge must distinguish research from real-world validation.

Implement four validation levels.

Level 1 -- Desk Research

Market analysis, competitors, industry research, public user feedback, and opportunity
assessment.

Output: an evidence-backed hypothesis, not validated demand.

Level 2 -- Customer Discovery

Real customer conversations, interviews, workflow analysis, problem frequency, current
spending, and workarounds.
Never pretend interviews have happened.

Level 3 -- Commercial Validation

Where appropriate:

     Landing pages.
     Outreach.
     Product demonstrations.
     Letters of intent.
     Pilot programs.
     Pricing experiments.
     Preorders.
     Other legitimate commercial experiments.

Level 4 -- Product Validation

Evaluate:

     Actual usage.
     Retention.
     Conversion.
     Revenue.
     Customer satisfaction.
     Recommendations.
     Repeat usage.

For each experiment, define:

     Hypothesis.
     Target audience.
     Method.
     Cost.
     Duration.
     Success criteria.
     Limitations.
     Decision implications.

Rank experiments by expected information value, cost, time, and impact.

The system must distinguish positive feedback from actual buying behavior.

Never claim market validation simply because agents agree with an idea.
8. PRODUCT & ENGINEERING
INTELLIGENCE

This is a critical component.

VentureForge must remain useful after an opportunity has been selected. It must
continuously influence product design and engineering execution.

The user should be able to remain in the same Claude Code project workspace throughout
the entire product lifecycle.

The original business strategy, market research, customer hypotheses, product specification,
technical architecture, and development history must remain accessible.

8.1 Product Strategist during development

When a user proposes a feature:

     Check its alignment with the product strategy.
     Identify the user problem it solves.
     Check whether customer evidence supports it.
     Assess its priority.
     Identify unnecessary complexity.
     Challenge features that do not contribute to the value proposition.

The system must not blindly implement every feature request.

8.2 CTO during development

     Review architecture decisions.
     Detect unnecessary complexity.
     Identify technical risks.
     Maintain maintainability.
     Consider scalability when justified.
     Preserve important technical decisions.
     Recommend appropriate trade-offs between speed and reliability.

8.3 Engineering execution

The Builder must:

     Implement approved functionality.
     Follow the architecture.
     Maintain tests.
     Respect existing code conventions.
     Document decisions.
     Avoid unrelated refactoring.
     Keep the codebase coherent.

8.4 Continuous product review

The user must be able to request:

     Product review.
     Architecture review.
     Feature prioritization.
     Code review.
     Security review.
     Demo readiness review.
     Competitive review.

8.5 Strategic consistency

Before significant development work, VentureForge should consult:

     Product strategy.
     PRD.
     User stories.
     Technical architecture.
     Existing decisions.
     Open risks.

It should identify when implementation is drifting away from the original business objective.

It should be able to challenge the user's requests respectfully and explain trade-offs.

It must not become a bureaucratic approval system for trivial code changes.

Use strategic review for consequential decisions and lightweight controls for ordinary
implementation.

9. GROWTH & CONTINUOUS LEARNING

VentureForge must not stop being useful after launch.

Create a continuous feedback loop between:

     Market research.
     Customer feedback.
     Product performance.
     Engineering.
     Growth.
     Strategic decisions.

The system should be able to update its understanding when:

     A competitor launches a new product.
     Customer feedback contradicts previous assumptions.
     A feature is not adopted.
     Customers refuse to pay.
     A new technology changes the opportunity.
     A distribution channel becomes available.
     The business model needs to change.

Maintain a history of:

     Previous hypotheses.
     Decisions.
     New evidence.
     Strategy changes.
     Product changes.
     Results.

Allow VentureForge to recommend:

     Continue.
     Improve.
     Pivot.
     Reposition.
     Explore another customer segment.
     Stop.

Do not automatically change strategy without informing the user.

10. PERSISTENT PROJECT
WORKSPACES

Each entrepreneurial project must have an independent workspace.

Suggested structure:

projects/
project-name/
brief/
constraints/
strategy/
research/
evidence/
competitors/
customer-insights/
opportunities/
investment-thesis/
moat-analysis/
red-team/
decisions/
validation/
product/
engineering/
implementation/
tests/
growth/
feedback/
reports/
state/

Each project must preserve:

     Original brief.
     Constraints.
     Investment profile.
     Research.
     Sources.
     Competitor analysis.
     Customer hypotheses.
     Opportunity scoring.
     Investment Committee conclusions.
     Moat analysis.
     Red Team findings.
     Decisions and rationale.
     Product specification.
     Architecture.
     Development history.
     Tests.
     Validation experiments.
     Customer feedback.
     Growth strategy.
     Current status.

Implement:

     Checkpoints.
     Resumability.
     Project isolation.
     Decision history.
     Evidence tracking.
     Cost tracking where available.
     Clear project status.

Never rely exclusively on conversation history.

When resuming a project, inspect persistent state before continuing.

Never mix information between projects.

11. QUALITY GATES

Workflow stages cannot be marked complete merely because an agent has generated text.

Define explicit acceptance criteria.

Research:

     Sources are accessible.
     Important claims are supported.
     Contradictions are documented.
     Uncertainties are acknowledged.

Strategy:

     Multiple alternatives were considered.
     Trade-offs are explicit.
     Investment thesis is applied.
     Red Team review is completed.

Validation:

     Hypotheses are separated from real evidence.
     Experiments test meaningful uncertainties.

Product:

     Product specification is approved.
     User journeys are defined.
     Scope is explicit.

Engineering:

     Approved scope is implemented.
     Tests have been executed.
     Core workflows function.
     Known limitations are documented.
Launch:
     Demonstration or deployment has been tested.
     Critical risks are disclosed.
     Product claims match actual functionality.
Growth:
     Metrics are defined.
     Feedback is recorded.
     Strategic changes are evidence-based.

12. COMMANDS AND USER
EXPERIENCE

The primary interface should be Claude Code.
Create intuitive invokable skills or commands using Claude Code's currently supported
conventions.
Examples:
/venture-forge
Start or initialize a project.
/venture-forge hackathon
Analyze a hackathon brief and run Hackathon Mode.
/venture-forge explore
Explore an industry, niche, or problem.
/venture-forge evaluate
Evaluate an existing startup idea.
/venture-forge challenge
Run an adversarial review.
/venture-forge validate
Design customer and commercial validation experiments.
/venture-forge design
Create or revise the product specification and architecture.
/venture-forge build
Execute an approved development plan.
/venture-forge review
Perform a product, strategy, architecture, or code review.
/venture-forge grow
Analyze growth and distribution opportunities.
/venture-forge resume
Resume an existing project.
/venture-forge status
Summarize project state, progress, decisions, and blockers.
/venture-forge report
Produce a comprehensive report.
Implement these using actual supported Claude Code mechanisms. Do not create fake
commands.
The user must be able to work conversationally and invoke specialized workflows when
needed.
Avoid unnecessary questions.
Ask for approval at important strategic and external-action decisions.

13. BENCHMARKING: VENTUREFORGE
VS CLAUDE CODE ALONE
This is essential to the project.

Create an evaluation framework that compares:

A. Claude Code used directly with a strong prompt.

B. Claude Code using VentureForge.

Keep models, inputs, tools, budgets, and time constraints as comparable as possible.

Use multiple representative problems.

Measure:

Opportunity quality

     Relevance of identified problems.
     Quality of opportunity selection.
     Originality.
     Customer relevance.

Research quality

     Source quality.
     Evidence coverage.
     Unsupported claims.
     Competitor analysis accuracy.

Strategic quality

     Quality of assumptions.
     Red Team effectiveness.
     Ability to reject weak ideas.
     Commercial reasoning.
     Moat analysis.

Product quality

     Functional correctness.
     User experience.
     Product coherence.
     Technical quality.
     Value delivered.

Business validation

     Quality of validation experiments.
     Real customer evidence.
     Conversion.
     Willingness to pay.
     Retention where measurable.

Efficiency

     Total time.
     Human intervention time.
     Token usage.
     API costs.
     Rework.
     Number of tool calls.

Use independent human evaluation wherever possible.

Use blind evaluations when appropriate.

Do not claim VentureForge is superior simply because it generates more content or code.

Its value must be demonstrated through measurable improvements in decisions and
outcomes.

14. SECURITY AND HUMAN CONTROL

The system may autonomously:

     Research.
     Analyze.
     Generate hypotheses.
     Delegate work.
     Create project artifacts.
     Plan implementation.
     Modify approved code.
     Execute tests.

Require explicit approval before:

     Spending money.
     Creating subscriptions.
     Contacting external people.
     Sending messages or emails.
     Publishing content.
     Deploying publicly.
     Performing destructive operations.
     Accessing sensitive information.
     Making irreversible external changes.
Respect API terms, privacy, security, and hackathon rules.

Never expose secrets in code, logs, or outputs.

15. IMPLEMENTATION STRATEGY

Do not simply return an architecture proposal.

Build the actual working system.

First inspect:

     Current repository.
     Existing files.
     Claude Code environment.
     Available native capabilities.
     Existing configuration.

Then provide a concise architecture proposal and implementation plan.

Implement incrementally.

Phase 1 -- Foundation

     Repository structure.
     Main CLAUDE.md.
     Project initialization.
     Persistent project state.
     Basic commands.
     Basic workflows.

Phase 2 -- Core agents

Implement the Venture Manager and essential specialized agents.

Phase 3 -- Investment Thesis Engine

Implement:

     Investment profiles.
     Custom thesis.
     YC knowledge base.
     Opportunity scoring.
     AI-era analysis.
     Moat assessment.
     Investment Committee.
Phase 4 -- Research and validation

Implement:

     Evidence repository.
     Competitor research.
     Customer discovery.
     Commercial validation planning.
     Adversarial tests.

Phase 5 -- Product and Engineering Intelligence

Implement:

     Product specifications.
     Architecture decisions.
     Feature review.
     Development workflows.
     Code review.
     QA.
     Demo readiness.

Phase 6 -- Continuous learning

Implement:

     Persistent feedback.
     Strategy updates.
     Project history.
     Growth analysis.
     Resume capabilities.

Phase 7 -- Benchmarking

Implement:

     Benchmark tasks.
     Evaluation criteria.
     Baseline workflow.
     VentureForge workflow.
     Comparison reports.

Phase 8 -- Documentation and real-world test

Create a comprehensive README explaining:

     What VentureForge is.
     Architecture.
     Installation.
     Configuration.
     Commands.
     Agents.
     Workflows.
     Investment profiles.
     How to use it in a hackathon.
     How to explore a startup opportunity.
     How to build with it.
     How to resume a project.
     How to extend the system.
     Current limitations.

Create at least one realistic example project and execute an end-to-end test.

Do not build a dashboard initially.

A dashboard may be considered later if actual usage demonstrates that it provides
meaningful value.

16. IMPLEMENTATION PRINCIPLES

Follow these principles:

    1. Quality of decisions over number of agents.
    2. Evidence over convincing prose.
    3. Customer problems over fashionable technologies.
    4. Independent criticism over artificial consensus.
    5. Commercial validation over AI-generated confidence.
    6. Human judgment over blind automation.
    7. Persistent state over conversation-history dependence.
    8. Functional outcomes over code volume.
    9. Conditional execution over automatic MVP generation.
    10.Continuous strategic alignment during development.
    11.Reproducibility over one-off demonstrations.
    12.Simplicity over unnecessary infrastructure.

Avoid:

     Redundant agents.
     Unnecessary multi-agent complexity.
     Repeated research.
     Superficial Red Team analysis.
     Fake customer validation.
     Unsupported market claims.
     Automatic product construction.
     Excessive documentation without actionable value.
     Premature dashboard development.
     Unnecessary frameworks and databases.

17. DEFINITION OF SUCCESS

VentureForge is successful when I can:

    1. Open Claude Code.
    2. Invoke VentureForge.
    3. Provide an entrepreneurial idea or hackathon brief.
    4. Explore opportunities.
    5. Analyze markets and competitors.
    6. Evaluate commercial potential.
    7. Assess AI-era defensibility.
    8. Challenge ideas through independent agents.
    9. Select a direction based on evidence.
    10.Validate assumptions in the real world.
    11.Build a product when justified.
    12.Continue developing with persistent strategic context.
    13.Test, review, and improve the product.
    14.Incorporate real customer feedback.
    15.Update strategy as the market evolves.

The system must remain useful throughout the entire entrepreneurial lifecycle.

The ultimate objective is not to build an AI that generates startup ideas.

It is to build an AI-powered entrepreneurial working environment that continuously connects:

Opportunity discovery  Strategic decision-making  Commercial validation 
Product design  Engineering  Customer feedback  Growth.

The most important evaluation question is:

Does VentureForge help a human entrepreneur discover better opportunities, make
better decisions, and build more valuable businesses than using Claude Code alone?

Do not optimize for building the most sophisticated agent system.

Optimize for building the most useful entrepreneurial operating environment.

Start by inspecting the repository, explaining the architecture, and implementing the first
functional version.
Make sensible technical decisions autonomously. Ask me only when a genuinely
consequential decision requires my input.

Work incrementally, test what you build, document limitations honestly, and never claim that
functionality exists unless it has actually been implemented and verified.
