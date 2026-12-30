import { useEffect, useRef, useState } from "react";
import type { PaperworkEvent } from "@shared/paperwork";
import { allowsMetrics } from "@/lib/preferences";
import { syntheticTelemetrySuppressed } from "@/lib/syntheticLatch";

const empty = {started:false, discrepancy:null, useful:null, correction:null};
type Progress = Pick<PaperworkEvent, keyof typeof empty>;

export function usePaperwork(enabled:boolean, home:boolean) {
  const [demo,setDemo] = useState(false);
  const [progress,setProgress] = useState<Progress>(empty);
  const attempt = useRef("");
  const sequence = useRef(0);
  function send(next:Progress) {
    if (!enabled || !allowsMetrics() || syntheticTelemetrySuppressed() || !globalThis.crypto?.randomUUID) return;
    attempt.current ||= crypto.randomUUID();
    const body:PaperworkEvent = {...next,home,attempt:attempt.current,version:++sequence.current};
    void fetch("/api/paperwork",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify(body),keepalive:true,referrerPolicy:"no-referrer",credentials:"omit"}).catch(()=>{});
  }
  useEffect(()=>{
    function open() {
      if (!allowsMetrics()) attempt.current="";
      else if (!demo && !attempt.current && !progress.started) send(empty);
    }
    open();
    window.addEventListener("odigos:metrics",open);
    return ()=>window.removeEventListener("odigos:metrics",open);
  },[enabled,demo,progress]);
  function update(change:Partial<Progress>) {
    if (!enabled || demo) return;
    const next = {...progress,...change};
    setProgress(next);
    send(next);
  }
  function clear(example:boolean) {
    if (progress.started) attempt.current="";
    setProgress(empty);
    setDemo(example);
  }
  function edit() {
    if (!progress.started) update({started:true});
    else if (progress.discrepancy !== null) update({...empty,started:true});
  }
  return {progress,update,clear,edit,demo};
}
