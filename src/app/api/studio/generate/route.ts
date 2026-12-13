import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const requirements = String(body.requirements || "").trim();
    const existingHtml = String(body.existingHtml || "");
    const instruction = String(body.instruction || "");

    if (!requirements && !existingHtml) {
      return NextResponse.json(
        { error: "Enter project requirements first." },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "AI service is not configured." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const prompt = `
You are an expert product designer, UX architect and senior frontend developer.

Your job is to BUILD THE CLIENT'S WEBSITE, not to describe it.

SAMANVAYA'S FINALIZED PROJECT BRIEF (PRIMARY DEVELOPMENT SPECIFICATION):
${requirements}

DEVELOPER'S LATEST INSTRUCTION:
${instruction || "Create the first complete website version."}

EXISTING CLIENT WEBSITE SOURCE, IF ANY:
${existingHtml || "No existing website. Start from scratch."}

IMPORTANT SOURCE-OF-TRUTH RULE:
The supplied finalized project brief is the primary development specification.
Do not treat it as a raw question or a casual idea.
Do not reduce it to the original one-line client request.
Preserve its modules, features, user roles, workflows, deliverables,
constraints, technical requirements and acceptance criteria.
Build according to the complete brief.
If a detail is genuinely missing, use a clearly identified reasonable demo assumption
rather than silently removing a requirement.

FIRST, INTERNALLY UNDERSTAND:
- What product or service is being requested?
- Which industry or domain does it belong to?
- Who are its users and what roles do they have?
- What pages, workflows, forms, dashboards and tools are required?
- What visual identity and design language fit this particular product?
- Which features must be interactive in a demonstration?

Do NOT assume the project is a hospital, e-commerce, finance, IoT or any other fixed category.
Infer the domain entirely from the client's requirements. Support unusual and completely new ideas too.

BUILD REQUIREMENTS:

A. PRODUCT QUALITY
1. Build a premium, production-style frontend prototype appropriate to the client's actual industry.
2. Think like a senior product designer, UX architect and experienced frontend engineering team.
3. Do not produce a generic landing page unless that is genuinely what the brief requests.
4. Build the complete requested product experience, not just a heading, paragraph and a few cards.
5. Create a distinctive visual identity, professional typography, refined color system, spacing scale, iconography and consistent components.
6. Use sophisticated layouts, responsive grids, well-designed data tables, meaningful empty states, status indicators, modals, side panels and contextual navigation where appropriate.
7. Use polished hover, focus, active, loading and transition states.
8. Use realistic domain-specific sample data. Clearly identify simulated information.

B. RESPONSIVE DESIGN — MANDATORY
1. Design mobile-first and progressively enhance for larger screens.
2. The website MUST work at 320px, 375px, 390px, 430px, 768px, 1024px, 1280px and 1440px widths.
3. Include CSS media queries for mobile, tablet and desktop layouts.
4. Never rely on a desktop-only fixed-width layout.
5. On mobile, convert desktop sidebars into a working menu or drawer.
6. Stack cards, forms, dashboards and content intelligently on narrow screens.
7. Make tables usable on mobile through responsive cards or horizontal scrolling.
8. Use fluid typography, flexible widths, minmax(), clamp() and responsive spacing.
9. Buttons and touch targets must be comfortable to use on touchscreens.
10. Prevent horizontal page overflow, clipped controls and overlapping text.
11. Test the layout mentally at phone, tablet and desktop sizes before returning the result.

C. FUNCTIONAL PRODUCT EXPERIENCE
1. Implement every major page or workflow requested in the project brief.
2. Build functional navigation between views without reloading the entire prototype.
3. Implement working buttons, tabs, dropdowns, search, sorting, filters, dialogs and forms wherever relevant.
4. Validate forms and display useful success and error feedback.
5. Implement realistic demo workflows, such as adding records, updating statuses, searching and filtering.
6. Include relevant dashboards, charts and metrics when the product requires them. Use CSS or inline SVG for charts.
7. Use realistic sample records that match the project domain.
8. Preserve user interactions during navigation where practical.
9. Avoid decorative controls that do nothing.
10. Provide sensible empty, loading and confirmation states.

D. ADVANCED DESIGN EXPECTATIONS
1. Use a coherent design system across the entire website.
2. Create a professional navigation hierarchy and clear page-level information architecture.
3. Use rich but restrained visual details: gradients, shadows, borders, layered surfaces and meaningful accent colors.
4. Include advanced data visualization and operational summaries when useful.
5. Make complex workflows easy to understand through clear steps and contextual actions.
6. Give every page sufficient content and visual depth. Do not leave major sections as placeholders.
7. Use inline SVG, CSS and semantic HTML for icons and illustrations.
8. Do not use external network requests, remote assets, external fonts or third-party libraries.

E. PROJECT ACCURACY
1. Treat SAMANVAYA's finalized project brief as the primary source of truth.
2. Preserve the brief's modules, features, user roles, workflows, deliverables, constraints and acceptance criteria.
3. Do not invent unrelated modules merely to make the website look bigger.
4. Do not omit important requirements.
5. Infer the industry's visual identity and product architecture dynamically. Never hardcode a hospital, e-commerce, IoT or other specific industry.
6. Do not reproduce SAMANVAYA's own dashboard, sidebar, branding or developer studio.
7. Clearly distinguish simulated features from real integrations.
8. Never claim that real authentication, payments, databases, hardware or external services are connected.

F. MODIFICATION REQUESTS
1. When modifying an existing website, preserve its existing useful features and design.
2. Implement the developer's instruction without unnecessarily rebuilding unrelated sections.
3. Keep desktop and mobile layouts functional after every modification.
4. Return the complete updated HTML document, not a partial snippet.

The result should look like a carefully designed, advanced client product that a professional development team would be proud to demonstrate.
OUTPUT:
Return one complete standalone HTML5 document.
Put all CSS inside <style> and all JavaScript inside <script>.
Use semantic HTML and clean, maintainable code.
The website must work when opened independently in a browser.
Return ONLY HTML. No Markdown fences, explanations or commentary.
`;

    const result = await ai.models.generateContent({
      model,
      contents: prompt,
    });

    let html = (result.text || "")
      .replace(/^```(?:html)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const lower = html.toLowerCase();

    if (
      !lower.includes("<html") ||
      !lower.includes("</html>") ||
      !lower.includes("<body") ||
      !lower.includes("</body>")
    ) {
      throw new Error("AI did not generate a complete website. Please try again.");
    }

    if (
      lower.includes("samanvaya studio") ||
      lower.includes("ai website development workspace")
    ) {
      throw new Error(
        "AI returned the development workspace instead of the client website. Please regenerate."
      );
    }

    return NextResponse.json({ success: true, html });
  } catch (error) {
    console.error("Studio generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Website generation failed." },
      { status: 500 }
    );
  }
}
