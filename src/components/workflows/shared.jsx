import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/ui/data-card";
import { AuthError } from "@/lib/auth";
import { api,useResource } from "@/lib/api";

export { Button,DataCard };
export const display=value=>String(value||"").replaceAll("-"," ");
export const date=value=>value?new Date(value).toLocaleString():"—";
export const money=(amount,currency)=>amount==null?"—":Number(amount).toLocaleString(undefined,{style:"currency",currency:currency||"JOD"});

const inputClass="block w-full rounded-md border border-border bg-white px-3 py-2 text-foreground";
export function Field({label,options,multiline,name,...props}) {
  return <label className="block space-y-1 text-sm font-medium">
    <span>{label}</span>
    {options?<select name={name} className={inputClass} {...props}>{options.map(option=>{
      const [value,text]=Array.isArray(option)?option:[option,option];
      return <option key={value} value={value}>{text}</option>;
    })}</select>:multiline?<textarea name={name} rows={4} className={inputClass} {...props}/>:<input name={name} className={inputClass} {...props}/>}
  </label>;
}

export function useWorkflow(path) {
  const resource=useResource(path,{live:/^\/inbox$|\/(hiring|finance|disputes)$/.test(path)});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  async function run(url,method="POST",body={},success="Saved.",refresh=true) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result=await api(url,{method,body});
      if(refresh) await resource.reload();
      setMessage(success);
      return {ok:true,result};
    } catch (err) {
      setError(err.message);
      return {ok:false};
    } finally { setBusy(false); }
  }
  return {...resource,busy,message,error:error||resource.error,run};
}

export function Feedback({work}) {
  return <>
    <AuthError message={work.error}/>
    {work.message&&<p role="status" className="text-sm text-teal-800">{work.message}</p>}
    {!work.data&&!work.error&&<p role="status" className="text-sm text-muted">Loading…</p>}
  </>;
}

export function formValues(event) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

export function RecordGrid({children,empty}) {
  return children.length?<div className="grid gap-4 xl:grid-cols-2">{children}</div>:<p className="text-sm text-muted">{empty}</p>;
}
