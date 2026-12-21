import { useState } from "react";
import Link, { useSearchParams } from "@/router";
import { PageHeader } from "@/components/ui/common";
import { api, useResource } from "@/lib/api";
import { Button,DataCard,Feedback,Field,RecordGrid,date,display,formValues,money,useWorkflow } from "./shared";
import { ActionMarker } from "@/components/layout/action-indicators";
import { HiringOfferForm } from "./hiring-offer-form";

const statusText="text-sm capitalize text-muted";
const formClass="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-2";

function Shortlist({work}) {
  const projects=useResource("/company/projects");
  const [project,setProject]=useState("");
  return <DataCard className="space-y-3">
    <h2 className="text-h3">Project recommendations</h2>
    {projects.error&&<p role="alert">{projects.error}</p>}
    <Field label="Published project" value={project} onChange={event=>setProject(event.target.value)}
      options={[["","Select a project"],...(projects.data?.items||[]).filter(item=>["matched","active"].includes(item.status)).map(item=>[item.id,item.title])]}/>
    {project&&<RecommendationList key={project} id={project} work={work}/>}
  </DataCard>;
}

function RecommendationList({id,work}) {
  const resource=useResource("/company/hiring/recommendations/"+id);
  const requirements=resource.data?.requirements;
  const [explanations,setExplanations]=useState(null);
  const [explaining,setExplaining]=useState(false);
  const [explanationError,setExplanationError]=useState("");

  async function explain() {
    setExplaining(true);
    setExplanationError("");
    setExplanations(null);
    try {
      setExplanations(await api("/company/hiring/recommendations/"+id+"/explain",{method:"POST",body:{}}));
    } catch(error) {
      setExplanationError(error.message);
    } finally {
      setExplaining(false);
    }
  }

  return <>
    {resource.error&&<p role="alert">{resource.error}</p>}
    {requirements&&<dl className="space-y-1 rounded-md border border-border p-3 text-sm">
      <dt className="font-medium">Requirements from the project brief</dt>
      <dd className="text-muted">{[
        requirements.careerPath,
        requirements.weeklyHours&&requirements.weeklyHours+" hours/week",
        ...requirements.skills,
      ].filter(Boolean).join(" · ")||"Open the project brief to add requirements."}</dd>
    </dl>}
    {resource.data?.items.length===0&&<p>Run project matching to see eligible developers.</p>}
    {resource.data?.items.length>0&&<Button type="button" size="sm" variant="secondary" loading={explaining} onClick={explain}>
      {explanations||explanationError?"Refresh recommendation explanations":"Explain recommendations"}
    </Button>}
    {explanationError&&<p role="alert" className="text-sm text-red-700">{explanationError}</p>}
    {explaining&&<p role="status" className="text-sm text-muted">Reviewing candidate evidence…</p>}
    {explanations&&<p role="status" className="text-sm text-muted">{explanations.source==="ai"
      ?"AI highlighted evidence for the existing matches. Your team decides who to shortlist."
      :"Showing available platform evidence for the existing matches."}</p>}
    <ul className="space-y-3">{resource.data?.items.map(row=>{
      const explanation=explanations?.items.find(item=>item.id===row.id);
      return <li key={row.id} className="rounded-lg border border-border p-3">
      <p className="font-semibold">{row.developer_name} · {row.total_score}%</p>
      <p className="text-sm text-muted">{row.career_path} · {row.weekly_hours??"—"} hours/week</p>
      {!!row.reasons.length&&<ul className="my-2 list-inside list-disc text-sm text-muted">{row.reasons.map((reason,index)=><li key={index}>
        {reason.replace(/^Covers (\d+)% of the requested skills\.$/, "Profile lists $1% of the requested skills.")}
      </li>)}</ul>}
      {explanation&&<div className="my-2 space-y-1 rounded-md bg-surface p-3 text-sm">
        <p className="font-medium">Evidence for this match</p>
        {explanation.evidence.length?<ul className="list-inside list-disc">{explanation.evidence.map(text=><li key={text}>{text}</li>)}</ul>
          :<p className="text-muted">No assessment, challenge, delivery or availability evidence to highlight.</p>}
        {!!explanation.gaps.length&&<>
          <p className="pt-2 font-medium">Needs verification</p>
          <ul className="list-inside list-disc text-muted">{explanation.gaps.map(text=><li key={text}>{text}</li>)}</ul>
        </>}
      </div>}
      {row.candidate_id?<p className={statusText}>Shortlisted</p>:<Button type="button" size="sm" disabled={work.busy} onClick={async()=>{
        const result=await work.run("/company/hiring/shortlist","POST",{matchId:row.id},"Candidate shortlisted.");
        if(result.ok) await resource.reload();
      }}>Shortlist</Button>}
    </li>;
    })}</ul>
  </>;
}

function InterviewForm({path,work,item}) {
  function submit(event) {
    const fields=formValues(event);
    const data={beginsAt:new Date(fields.beginsAt).toISOString(),meeting:fields.meeting};
    if(item) Object.assign(data,{action:"reschedule",version:item.version});
    return work.run(item?path+"/"+item.id:path,item?"PUT":"POST",data,item?"Interview rescheduled.":"Interview requested.");
  }
  return <form className={formClass} onSubmit={submit}>
    <Field label={item?"New interview time":"Interview time"} name="beginsAt" type="datetime-local" required/>
    <Field label="Meeting location or link" name="meeting" defaultValue={item?.meeting} maxLength={500} required/>
    <div><Button type="submit" size="sm" disabled={work.busy}>{item?"Reschedule interview":"Request interview"}</Button></div>
  </form>;
}

function Interview({item,path,role,work,closed}) {
  const replyPath=path+"/"+item.id;
  const mutable=["requested","confirmed","reschedule-requested"].includes(item.status)&&!closed;
  return <div id={"interview-"+item.id} className="space-y-2 border-t border-border pt-3 scroll-mt-20">
    <p className="flex items-center gap-2 font-medium">{date(item.begins_at)}<ActionMarker actionKey={"interview:"+item.id}/></p>
    <p className={statusText}>{display(item.status)}</p>
    <p className="break-words text-sm">{item.meeting}</p>
    {item.reply&&<p className="break-words text-sm text-muted">{item.reply}</p>}
    {role==="company"&&mutable&&<>
      <details className="space-y-2"><summary className="cursor-pointer text-sm">Change interview time</summary><InterviewForm path={path} item={item} work={work}/></details>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="secondary" disabled={work.busy} onClick={()=>work.run(replyPath,"PUT",{action:"cancel",version:item.version})}>Cancel interview</Button>
        {item.status==="confirmed"&&<Button type="button" size="sm" disabled={work.busy||new Date(item.begins_at)>new Date()}
          onClick={()=>work.run(replyPath,"PUT",{action:"complete",version:item.version})}>Complete interview</Button>}
      </div>
    </>}
    {role==="developer"&&mutable&&item.status!=="reschedule-requested"&&<form className="space-y-2" onSubmit={event=>{
      const fields=formValues(event);
      const action=event.nativeEvent.submitter.value;
      return work.run(replyPath,"PUT",{action,version:item.version,reply:fields.reply});
    }}>
      <Field label="Reply to company" name="reply" maxLength={1000}/>
      <div className="flex flex-wrap gap-2">
        {item.status==="requested"&&<Button type="submit" value="confirm" size="sm" disabled={work.busy}>Accept interview</Button>}
        <Button type="submit" value="requestReschedule" size="sm" variant="secondary" disabled={work.busy}>Request new time</Button>
        <Button type="submit" value="decline" size="sm" variant="secondary" disabled={work.busy}>Decline interview</Button>
      </div>
    </form>}
  </div>;
}

function CandidateCard({row,interviews,offers,work,role,view}) {
  const base="/"+role+"/hiring/"+row.id;
  const closed=row.status!=="shortlisted"||row.project_status==="closed";
  const interviewOpen=interviews.some(item=>["requested","confirmed","reschedule-requested"].includes(item.status));
  const interviewed=interviews.some(item=>item.status==="completed");
  const offerOpen=offers.some(offer=>["sent","accepted"].includes(offer.status));
  return <DataCard className="space-y-4">
    <div><h2 className="text-h3">{row.title}</h2>
      <p className="text-sm">{role==="developer"?row.company_name:row.developer_name}</p>
      <p className={statusText}>{display(row.status)}</p></div>
    {view!=="offers"&&<>
      <h3 className="font-semibold">Interviews</h3>
      {interviews.length===0&&<p className={statusText}>No interviews yet.</p>}
      {interviews.map(item=><Interview key={item.id+":"+item.version} item={item} path={base+"/interviews"} role={role} work={work} closed={closed}/>)}
      {role==="company"&&!closed&&!interviewOpen&&<InterviewForm path={base+"/interviews"} work={work}/>}
    </>}
    {view!=="interviews"&&<>
      <h3 className="font-semibold">Offers</h3>
      {offers.length===0&&<p className={statusText}>No offers yet.</p>}
      {offers.map(offer=><div key={offer.id} id={"offer-"+offer.id} className="space-y-2 border-t border-border pt-3 scroll-mt-20">
        <p className="flex items-center gap-2 font-medium">{offer.position} · {money(offer.salary,offer.currency)}<ActionMarker actionKey={"offer:"+offer.id}/></p>
        <p className={statusText}>{display(offer.status)} · Expires {date(offer.expires_at)}</p>
        {offer.replaces_project_purchase && <p className="rounded-md bg-surface p-3 text-sm">
          {role === "developer" ? "This job offer is an alternative to the company purchasing your project submission."
            : "This offer is an alternative to purchasing the paid project submission."}
        </p>}
        <p className="whitespace-pre-wrap break-words text-sm">{offer.terms}</p>
        {role==="developer"&&!closed&&offer.status==="sent"&&<div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={work.busy} onClick={()=>work.run(base+"/offers/"+offer.id+"/reply","POST",{action:"accepted"})}>{offer.replaces_project_purchase ? "Accept hiring offer instead" : "Accept offer"}</Button>
          <Button type="button" size="sm" variant="secondary" disabled={work.busy} onClick={()=>work.run(base+"/offers/"+offer.id+"/reply","POST",{action:"rejected"})}>Reject offer</Button>
        </div>}
        {role==="company"&&!closed&&offer.status==="sent"&&<Button type="button" size="sm" variant="secondary" disabled={work.busy}
          onClick={()=>work.run(base+"/offers/"+offer.id+"/withdraw")}>Withdraw offer</Button>}
        {role==="company"&&!closed&&offer.status==="accepted"&&<Button type="button" size="sm" disabled={work.busy}
          onClick={()=>work.run(base+"/hire","POST",{offerId:offer.id},"Hire recorded.")}>Record hire</Button>}
      </div>)}
      {role==="company"&&!closed&&interviewed&&!offerOpen&&<div id={"offer-form-"+row.id} className="space-y-2 scroll-mt-20">
        <p className="flex items-center gap-2 text-sm font-medium">Prepare offer<ActionMarker actionKey={"offer-ready:"+row.id}/></p>
        <HiringOfferForm busy={work.busy} onSend={body => work.run(base+"/offers","POST",body,"Offer sent.")}/>
      </div>}
    </>}
    {role==="company"&&view==="all"&&!closed&&!offers.some(offer=>offer.status==="accepted")&&
      <Button type="button" size="sm" variant="secondary" disabled={work.busy}
        onClick={()=>{if(window.confirm("Close this hiring candidate?")) work.run(base+"/reject");}}>Close candidate</Button>}
  </DataCard>;
}

export function HiringPage({role,view="all"}) {
  const work=useWorkflow("/"+role+"/hiring");
  const targetId=useSearchParams().get("candidate");
  const target=view==="offers" && work.data?.candidates.find(row => row.id===targetId);
  const candidates=target ? [target] : work.data?.candidates;
  const title={all:role==="developer"?"Career":"Hiring pipeline",interviews:"Interviews",offers:"Offers"}[view];
  return <section className="space-y-5">
    <PageHeader title={title} description={role==="developer"?"Respond to interviews and offers.":"Track shortlists, interview replies, and offers."}/>
    {role==="developer"&&<Link href="/developer/career-path" className="text-primary underline">Career path</Link>}
    <Feedback work={work}/>
    {role==="company"&&view==="all"&&<Shortlist work={work}/>}
    {target&&role==="company"&&<Link href="/company/offers" className="text-primary underline">All offers</Link>}
    {work.data&&<RecordGrid empty="No hiring candidates yet.">{candidates.map(row=><CandidateCard key={row.id}
      row={row} role={role} view={view} work={work} interviews={work.data.interviews.filter(item=>item.candidate_id===row.id)}
      offers={work.data.offers.filter(item=>item.candidate_id===row.id)}/>)}</RecordGrid>}
  </section>;
}
