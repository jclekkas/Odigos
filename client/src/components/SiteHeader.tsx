import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function SiteHeader() {
  const [location, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const links = <>
    <a href="/#tools" onClick={e => {
      e.preventDefault();
      setOpen(false);
      if (location !== "/") navigate("/#tools");
      requestAnimationFrame(() => document.getElementById("tools")?.focus());
    }}>Free tools</a>
    <Link href="/how-odigos-works" onClick={()=>setOpen(false)}>How it works</Link>
    <Link href="/about" onClick={()=>setOpen(false)}>About</Link>
  </>;
  return <header className="sticky top-0 z-40 border-b bg-background" data-testid="site-header"
    onKeyDown={e=>{if(e.key==="Escape"){setOpen(false); document.getElementById("site-menu")?.focus();}}}>
    <div className="mx-auto max-w-6xl h-16 flex items-center justify-between px-4 sm:px-7">
      <Link href="/" onClick={()=>setOpen(false)} className="font-serif font-bold text-2xl tracking-tight" data-testid="link-logo-home">Odigos</Link>
      <nav aria-label="Main" className="hidden md:flex gap-8 text-sm font-medium items-center [&_a]:py-3 hover:[&_a]:underline">{links}</nav>
      <div className="flex items-center gap-1 sm:gap-3">
        <ThemeToggle />
        <a href="/analyze" className="inline-flex items-center justify-center min-h-11 px-3 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:brightness-95"
          data-testid="button-cta-header" onClick={e=>{
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            setOpen(false);
            if (!document.getElementById("quote-editor")) navigate("/analyze");
            requestAnimationFrame(()=>window.dispatchEvent(new Event("odigos:focus-editor")));
          }}>Check a Quote</a>
        <button id="site-menu" className="grid place-items-center w-11 h-11 md:hidden" aria-label={open?"Close menu":"Open menu"} aria-expanded={open}
          data-testid="button-mobile-menu-toggle" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
      </div>
    </div>
    {open && <nav aria-label="Main" className="flex flex-col md:hidden px-5 border-t [&_a]:py-3">{links}</nav>}
  </header>;
}
