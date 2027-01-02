import { useEffect } from "react";
import { setSeoMeta } from "@/lib/seo";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FadeIn from "@/components/FadeIn";

export default function Privacy() {
  useEffect(() => {
    setSeoMeta({
      title: "Privacy Policy | Odigos",
      description: "How Odigos handles submitted dealer quotes, what data is stored, and your rights.",
      path: "/privacy",
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main className="py-12 md:py-20 px-6">
        <FadeIn>
        <article className="max-w-2xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 leading-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-foreground mb-10">Last updated: December 30, 2026</p>

          <div className="space-y-10 text-base leading-relaxed">

            <section>
              <h2 className="text-xl font-semibold mb-3 text-foreground">What we collect</h2>
              <p className="text-muted-foreground mb-3">
                When you submit a dealer quote or message for analysis, Odigos processes that text to generate a deal evaluation. We use the following data:
              </p>
              <ul className="space-y-2 text-muted-foreground ml-4">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span><strong className="text-foreground">Derived structured signals</strong> — fee names, detected prices (sale price, OTD price, monthly payment, APR, etc.), deal score, tactic flags, purchase type, and state detected from your quote or ZIP code.</span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span><strong className="text-foreground">Dealer message</strong> — processed for analysis without saving a separate message copy in new submission records.</span>
                </li>
              </ul>
              <p className="text-muted-foreground mt-3">
                Please remove identifiers before upload. Optional browser analytics are off until you allow them. Change your choice in Privacy settings at the bottom of the page. Allowing analytics enables usage events, browser performance measurements and optional experiments. With permission we count likely search arrivals by search engine and public landing page, without search terms, and measure elapsed analysis time. A search referral flag in this tab helps count quote attempts within 30 minutes of arrival. Usage events can include a hashed IP address. We use a random attempt ID to measure quote completion without including your message. Operational logs, requested analysis and feedback work independently of this choice. Drafts stay in memory while you navigate within this tab and are cleared on reload. Odigos has no user accounts.
              </p>
            </section>

            <section>
              <h2 id="installation" className="scroll-mt-24 text-xl font-semibold mb-3 text-foreground">Optional installation confirmation</h2>
              <p className="text-muted-foreground mb-5">The command checks your local server first. Only after you type CONFIRM does it send a random receipt and your independent-install declaration to Odigos. It sends no quote, email, hostname or device details in the payload. Hosting logs may include your IP. We store a receipt hash and confirmation time for 100 days plus the daily cleanup interval. The random receipt stays in .odigos-install in your checkout. The checker works without reporting.</p>
              <h2 className="text-xl font-semibold mb-3 text-foreground">Message handling</h2>
              <p className="text-muted-foreground">
                Older submissions may contain a redacted message. Our retention limit for those copies is 90 days. We cleared previously overdue copies. Redaction is imperfect. Do not include personal details in a quote.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-foreground">Why we collect it</h2>
              <p className="text-muted-foreground">
                Optional feedback and deal outcomes are linked to your submission. These can include your rating, comment, purchase decision, final price and whether fees were removed. We count completed checks, comparisons, revisions and reply copies. Keep personal details out of comments. If you select “Report back later”, this browser stores one quote ID and an expiry for a 30-day homepage reminder. Anyone using this browser can submit feedback for that quote. The reminder does not display your quote. Dismiss it anytime or clear site storage. Expired reminders are removed on the next visit.
              </p><p>
                We retain structured pricing details and your commercial data choice for internal analysis and service improvement. Only quotes with a separate, affirmative opt-in can contribute anonymized, aggregated pricing signals to commercial products. Leaving it unchecked has no effect on your analysis. We do not sell raw submissions or personal information.
              </p>
              <p className="text-muted-foreground mb-3">
                Paperwork amounts stay in your browser. With optional analytics enabled, we record a random worksheet ID, time, whether you arrived via the homepage link, progress, whether figures differed and optional usefulness and correction answers for up to 35 days plus the daily cleanup interval. This is independent of commercial consent.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-foreground">Service providers</h2>
              <p className="text-muted-foreground mb-3">
                Odigos uses the following third-party services to operate:
              </p>
              <ul className="space-y-2 text-muted-foreground ml-4">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span>
                    <strong className="text-foreground">OpenAI</strong>
                    {" — submitted text is sent to the OpenAI API for analysis. OpenAI does not use API submissions for model training by default. See "}
                    <a href="https://openai.com/enterprise-privacy" target="_blank" rel="noopener noreferrer" className="underline text-foreground">
                      OpenAI's privacy policy
                    </a>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span>
                    <strong className="text-foreground">Neon / Replit</strong>
                    {" — structured data is stored in a hosted PostgreSQL database. See "}
                    <a href="https://neon.tech/privacy-policy" target="_blank" rel="noopener noreferrer" className="underline text-foreground">
                      Neon's privacy policy
                    </a>
                    {" and "}
                    <a href="https://replit.com/privacy" target="_blank" rel="noopener noreferrer" className="underline text-foreground">
                      Replit's privacy policy
                    </a>.
                  </span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-foreground">Retention</h2>
              <ul className="space-y-2 text-muted-foreground ml-4">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span><strong className="text-foreground">Derived structured signals</strong> — retained indefinitely for aggregate research purposes.</span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span><strong className="text-foreground">Legacy redacted messages</strong> — subject to the 90-day limit described above.</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-foreground">Deletion requests</h2>
              <p className="text-muted-foreground">
                If you submitted a dealer quote and want your data removed, contact us at{" "}
                <a href="mailto:privacy@odigos.app" className="underline text-foreground">privacy@odigos.app</a>
                {" with the approximate time and any details about your submission. We will locate and delete the record. Because submissions are not tied to accounts or identifiers, we may ask for enough detail to locate the correct row."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-foreground">Security</h2>
              <p className="text-muted-foreground">
                Data is transmitted using TLS encryption and stored using the security controls provided by our hosting and database providers. All database writes use parameterized ORM queries — no raw SQL strings. Access to the database is not logged or shared externally.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-foreground">Your data rights (CCPA &amp; GDPR)</h2>
              <p className="text-muted-foreground mb-3">
                Whether you are in California (covered by the California Consumer Privacy Act) or the European Union (covered by GDPR), you have rights over data that can be linked to you. Because Odigos does not collect personal identifiers or require accounts, most rights apply in a limited way — but we are committed to honoring them fully.
              </p>
              <ul className="space-y-2 text-muted-foreground ml-4 mb-3">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span><strong className="text-foreground">Right to know / access</strong> — You may request information about what data we hold that is associated with a submission you made.</span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span><strong className="text-foreground">Right to deletion</strong> — You may request that we delete your submitted data. Because submissions are not tied to accounts, please provide enough context (approximate submission time, deal details) for us to locate the record.</span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span><strong className="text-foreground">Right to portability</strong> — You may request a copy of any data we hold associated with your submission in a machine-readable format.</span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                  <span><strong className="text-foreground">Right to opt out of sale</strong> — We do not sell personal data. Anonymized, aggregated derived signals may be used commercially only with your opt-in, but these cannot identify any individual.</span>
                </li>
              </ul>
              <p className="text-muted-foreground">
                To exercise any of these rights, email{" "}
                <a href="mailto:privacy@odigosauto.com" className="underline text-foreground">privacy@odigosauto.com</a>
                {". We will respond within 30 days."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-foreground">Changes to this policy</h2>
              <p className="text-muted-foreground">
                If we make material changes to what we collect or how we use it, we will update the date at the top of this page. Continued use of Odigos after a change constitutes acceptance of the updated policy.
              </p>
            </section>

          </div>
        </article>
        </FadeIn>
      </main>

      <SiteFooter />
    </div>
  );
}
