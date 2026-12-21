import { useState } from "react";
import Link from "@/router";
import { ActionMarker } from "@/components/layout/action-indicators";
import { PageHeader } from "@/components/ui/common";
import { Button,DataCard,Feedback,Field,RecordGrid,date,display,formValues,useWorkflow } from "./shared";

export function EmailPreference({work}) {
  return <label className="inline-flex items-center gap-2 text-sm">
    <input type="checkbox" checked={work.data.emailEnabled} disabled={work.busy}
      onChange={async event=>{
        const emailEnabled=event.target.checked;
        const previous=work.data;
        work.setData({...previous,emailEnabled});
        const saved=await work.run("/inbox/preferences","PUT",{emailEnabled},"Email preference saved.");
        if(!saved.ok) work.setData(previous);
      }}/>
    Email me about workflow updates
  </label>;
}

export function NotificationSettings() {
  const work=useWorkflow("/inbox");
  return <div className="space-y-2">
    <Feedback work={work}/>
    {work.data&&<EmailPreference work={work}/>}
  </div>;
}

export function InboxPage() {
  const work=useWorkflow("/inbox");
  const unread=work.data?.items.filter(item=>!item.read_at).length??0;
  return <section className="space-y-5">
    <PageHeader title="Notifications" description={unread+" unread in this inbox"}/>
    <Feedback work={work}/>
    {work.data&&<>
      <DataCard><EmailPreference work={work}/></DataCard>
      <RecordGrid empty="No notifications yet.">{work.data.items.map(item=><DataCard key={item.id} id={"notification-"+item.id} className="space-y-2 scroll-mt-20">
        <p className="flex items-baseline gap-2">{item.message}<ActionMarker actionKey={"notification:"+item.id}/></p><p className="text-sm text-muted">{date(item.created_at)}</p>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {item.href&&<Link className="text-primary underline" href={item.href}>Open</Link>}
          {item.read_at?<span className="text-muted">Read</span>:<Button type="button" size="sm" variant="secondary" disabled={work.busy}
            onClick={()=>work.run("/inbox/"+item.id+"/read","POST",{},"Marked read.")}>Mark as read</Button>}
        </div>
      </DataCard>)}</RecordGrid>
    </>}
  </section>;
}

export function DisputesPage({role}) {
  const path="/"+role+"/disputes";
  const work=useWorkflow(path);
  return <section className="space-y-5">
    <PageHeader title="Disputes" description="Record assignment issues and track their resolution."/>
    <Feedback work={work}/>
    {role!=="admin"&&work.data&&<DataCard><form className="space-y-3" onSubmit={event=>work.run(path,"POST",formValues(event),"Dispute opened.")}>
      <h2 className="text-h3">Open a dispute</h2>
      <Field label="Project assignment" name="matchId" required options={[["","Select assignment"],...work.data.assignments.map(row=>
        [row.id,row.title+" · "+row.developer_name])]}/>
      <Field label="Reason" name="reason" minLength={5} maxLength={240} required/>
      <Field label="Evidence or delivery references" name="evidence" multiline minLength={10} maxLength={6000} required/>
      <Button type="submit" disabled={work.busy||!work.data.assignments.length}>Open dispute</Button>
    </form></DataCard>}
    {work.data&&<RecordGrid empty="No disputes yet.">{work.data.items.map(item=><DataCard key={item.id} id={"dispute-"+item.id} className="space-y-3 scroll-mt-20">
      <h2 className="flex items-center gap-2 text-h3">{item.title}<ActionMarker actionKey={"dispute:"+item.id}/></h2>
      <p className="text-sm capitalize">{item.company_name} · {display(item.status)}</p>
      <p className="font-medium break-words">{item.reason}</p>
      <p className="whitespace-pre-wrap break-words text-sm">{item.evidence}</p>
      {item.resolution&&<p className="whitespace-pre-wrap break-words text-sm">Resolution · {item.resolution}</p>}
      {role==="admin"&&item.status==="open"&&<form className="space-y-2" onSubmit={event=>{
        const fields=formValues(event);
        return work.run(path+"/"+item.id,"PUT",{status:event.nativeEvent.submitter.value,resolution:fields.resolution});
      }}>
        <Field label="Resolution" name="resolution" minLength={5} maxLength={3000} multiline required/>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" value="resolved" disabled={work.busy}>Resolve</Button>
          <Button type="submit" size="sm" variant="secondary" value="dismissed" disabled={work.busy}>Dismiss</Button>
        </div>
      </form>}
    </DataCard>)}</RecordGrid>}
  </section>;
}

export function AccountsPage({role}) {
  const [search,setSearch]=useState("");
  const path="/admin/release/accounts?role="+role+"&q="+encodeURIComponent(search);
  const work=useWorkflow(path);
  return <section className="space-y-5">
    <PageHeader title={role==="company"?"Companies":"Developers"} description="Find accounts and review their current access."/>
    <form className="flex flex-wrap items-end gap-2" onSubmit={event=>{const {q}=formValues(event);setSearch(q);}}>
      <Field label="Search name or email" name="q" maxLength={120}/>
      <Button type="submit">Search</Button>
    </form>
    <Feedback work={work}/>
    {work.data&&<RecordGrid empty="No matching accounts.">{work.data.items.map(item=><DataCard key={item.id+":"+item.account_status} className="space-y-2">
      <h2 className="text-h3">{item.company_name||[item.first_name,item.last_name].join(" ")}</h2>
      <p className="break-words text-sm">{item.email}</p>
      <p className="capitalize text-sm">{display(item.account_status)} · {display(item.verification_status||"draft")}</p>
      <Link className="text-primary underline text-sm" href={"/admin/"+role+"-verification/"+item.id}>Review verification</Link>
      <form className="mt-3 space-y-2" onSubmit={event=>{
        const fields=formValues(event);
        const active=item.account_status==="active";
        if(active&&!window.confirm("Suspend this account and end its sessions?")) return;
        return work.run("/admin/release/accounts/"+item.id+"/status","PUT",
          {status:active?"suspended":"active",reason:fields.reason},active?"Account suspended.":"Account restored.");
      }}>
        <Field label="Reason for access change" name="reason" required minLength={5} maxLength={1000}/>
        <Button type="submit" size="sm" variant="secondary" disabled={work.busy}>{item.account_status==="active"?"Suspend":"Restore"} account</Button>
      </form>
    </DataCard>)}</RecordGrid>}
  </section>;
}

const weights={
  codeQuality:"Code quality",requirementsUnderstanding:"Requirements understanding",communication:"Communication",
  deadlineAdherence:"Deadline adherence",problemSolving:"Problem solving",independence:"Independence",
};
const rules={
  commissionPercent:"Paid project commission (%)",badgeInternalProjects:"Minimum internal projects",
  badgeCompanyEvaluations:"Minimum company evaluations",badgeReliability:"Minimum reliability (%)",
  badgeProjectPerformance:"Minimum project performance (%)",
};
export function SettingsPage({rubricOnly=false}) {
  const work=useWorkflow("/admin/release/settings");
  const settings=work.data?.settings;
  return <section className="space-y-5">
    <PageHeader title={rubricOnly?"Evaluation rubric":"Platform settings"} description="Update the shared rules for future decisions."/>
    <Feedback work={work}/>
    {settings&&<DataCard><form key={settings.version} className="space-y-5" onSubmit={event=>{
      const fields=formValues(event);
      const values=Object.fromEntries(Object.keys(rules).map(key=>[key,rubricOnly?settings[key]:Number(fields[key])]));
      const nextWeights=Object.fromEntries(Object.keys(weights).map(key=>[key,Number(fields[key])]));
      return work.run("/admin/release/settings","PUT",{version:settings.version,...values,weights:nextWeights});
    }}>
      {!rubricOnly&&<fieldset className="grid gap-3 md:grid-cols-2">
        <legend className="font-semibold mb-2">Commission and badge thresholds</legend>
        {Object.entries(rules).map(([key,label])=><Field key={key} label={label} name={key} type="number"
          min={key==="badgeCompanyEvaluations"?1:0} max={100} defaultValue={settings[key]} required/>)}
      </fieldset>}
      <fieldset className="grid gap-3 md:grid-cols-2">
        <legend className="font-semibold mb-2">Rubric weights · Total 100%</legend>
        {Object.entries(weights).map(([key,label])=><Field key={key} label={label} name={key} type="number" min={1} max={100}
          defaultValue={settings.weights[key]} required/>)}
      </fieldset>
      <Button type="submit" disabled={work.busy}>Save version</Button>
    </form></DataCard>}
    {work.data&&<DataCard>
      <h2 className="text-h3">Settings history</h2>
      <p className="text-sm text-muted">Current version {settings.version}</p>
      <ul className="text-sm mt-3 space-y-1">{work.data.history.map(item=>
        <li key={item.version}>Version {item.version} · {date(item.created_at)}</li>)}</ul>
    </DataCard>}
  </section>;
}

export function ReportsPage() {
  const work=useWorkflow("/admin/release/reports");
  return <section className="space-y-5">
    <PageHeader title="Reports" description="View activity, audit records, and contact inquiries."/>
    <Feedback work={work}/>
    <div className="flex flex-wrap gap-4 text-sm">
      <a className="text-primary underline" href="/api/admin/release/reports/export.csv">Export metrics</a>
      <a className="text-primary underline" href="/api/admin/release/audit/export.csv">Export audit log</a>
    </div>
    {work.data&&<>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(work.data.metrics).map(([key,count])=>
        <DataCard key={key}><dt className="capitalize text-sm">{key.replaceAll("_"," ")}</dt><dd className="text-h3">{count}</dd></DataCard>)}</dl>
      <DataCard><h2 className="text-h3">Audit history</h2>
        <ul className="mt-3 space-y-3 text-sm">{work.data.auditHistory.map(item=><li key={item.id}>
          <p>{item.action} · {item.actor} · {date(item.created_at)}</p>
          {item.subject_id&&<p className="break-all text-muted">{item.subject_id}</p>}
          {!!Object.keys(item.detail||{}).length&&<dl className="text-muted">{Object.entries(item.detail).map(([key,val])=>
            <div className="flex flex-wrap gap-1" key={key}><dt>{key}</dt><dd className="break-all">{String(val)}</dd></div>)}</dl>}
        </li>)}</ul>
      </DataCard>
      <DataCard><h2 className="text-h3">Contact inquiries</h2>
        <ul className="mt-3 space-y-3 text-sm">{work.data.contacts.map(item=><li key={item.id}>
          <p className="font-semibold">{item.subject}</p><p className="break-words text-muted">{item.name} · {item.email} · {date(item.created_at)}</p>
          <p className="whitespace-pre-wrap break-words">{item.message}</p>
        </li>)}</ul>
      </DataCard>
    </>}
  </section>;
}
