import { Link, useLocation } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FadeIn from "@/components/FadeIn";
import { breadcrumbListSchema } from "@/lib/jsonld";

interface ArticleLayoutProps {
  children: React.ReactNode;
  title: string;
  showBreadcrumbs?: boolean;
}

export default function ArticleLayout({ children, title, showBreadcrumbs = true }: ArticleLayoutProps) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      {showBreadcrumbs && title && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(breadcrumbListSchema([
            { name: "Guides", path: "/dealer-pricing-problems" },
            { name: title, path: location },
          ])).replace(/</g,"\\u003c")}} />
      )}
      <main className="py-12 md:py-20 px-6">
        <div className="max-w-[700px] mx-auto">
          {showBreadcrumbs && title && (
            <nav className="text-sm text-muted-foreground mb-6" aria-label="Breadcrumb" data-testid="nav-breadcrumbs">
              <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
              <span className="mx-1.5">/</span>
              <Link href="/dealer-pricing-problems" className="hover:text-foreground transition-colors">Dealer Pricing Problems</Link>
              <span className="mx-1.5">/</span>
              <span className="text-foreground/70">{title}</span>
            </nav>
          )}
          <FadeIn>
            <article>
              {children}
              {/^\/(?:car-dealer|dealer-|hidden-dealer|are-dealer|doc-fee|how-to-remove|finance-office)/.test(location) &&
                <nav aria-label="Check your paperwork" className="mt-10 border-t pt-5 grid gap-3 text-sm [&_a]:underline">
                  <Link href="/glossary">Look up a fee on the paperwork</Link>
                  <Link href="/used-car-dealer-fees">Compare two used-car quotes</Link>
                  <Link href="/calculate-out-the-door-price">Calculate dealer fees and taxes</Link>
                  <Link href="/buyers-order-checker">Compare your quote with the final buyer’s order</Link>
                </nav>}
            </article>
          </FadeIn>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
