import {createPortal} from "react-dom";
import {useState} from "react";
import {Link} from "wouter";
import {preference,savePreference} from "@/lib/preferences";
import {initAnalytics,stopAnalytics} from "@/lib/analytics";
import {trackPageView} from "@/lib/tracking";

export default function CookieConsentBanner(){
  const [show,setShow]=useState(()=>!preference());
  function choose(allow:boolean){
    setShow(false);
    if (preference() === (allow ? "accepted" : "declined")) return;
    savePreference(allow);
    if(allow){initAnalytics();trackPageView(window.location.pathname);}
    else stopAnalytics();
  }
  if(!show) return createPortal(<button type="button" className="block mx-auto py-3 text-sm underline" onClick={()=> {setShow(true);window.scrollTo(0,0);}}>Privacy settings</button>,document.body);
  return <aside className="border-y bg-muted/50" aria-label="Optional analytics" data-testid="cookie-consent-banner">
    <div className="mx-auto max-w-6xl px-4 sm:px-7 py-1 flex items-center flex-wrap justify-center gap-x-5 text-sm">
      <p>Allow optional usage analytics? <Link className="underline" href="/privacy">Privacy</Link></p>
      <div className="flex gap-2">
        <button type="button" className="underline min-h-11 px-3 font-medium" data-testid="button-cookie-decline" onClick={()=>choose(false)}>Decline</button>
        <button type="button" className="underline min-h-11 px-3 font-medium" data-testid="button-cookie-accept" onClick={()=>choose(true)}>Allow analytics</button>
      </div>
    </div>
  </aside>;
}
