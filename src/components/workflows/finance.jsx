import { useState } from "react";
import { PageHeader } from "@/components/ui/common";
import Link, { useRouter, useSearchParams } from "@/router";
import { ActionMarker } from "@/components/layout/action-indicators";
import { GitHubConnection } from "@/components/github-connection";
import { HiringOfferForm } from "./hiring-offer-form";
import { useResource,api } from "@/lib/api";
import { Button,DataCard,Feedback,Field,RecordGrid,date,display,formValues,money,useWorkflow } from "./shared";

function Purchase({item,role,work,github}) {
  const [publication,setPublication]=useState(null);
  const [source,setSource]=useState([]);
  const [archives,setArchives]=useState([]);
  const [sourceError,setSourceError]=useState("");
  const [sourceBusy,setSourceBusy]=useState(false);
  const purchaseRoot="/"+role+"/finance/"+item.id;
  const admin=role==="admin";
  const payoutOnly=role==="developer";
  async function loadSource() {
    setSourceBusy(true);
    setSourceError("");
    try {
      const data=await api(purchaseRoot+"/source");
      setSource(data.items);
      setArchives(data.archives||[]);
      if (data.publication) setPublication(data.publication.commitUrl);
    } catch(error) {
      setSource([]);
      setArchives([]);
      setSourceError(error.message);
    } finally { setSourceBusy(false); }
  }
  async function publishToGitHub() {
    setSourceBusy(true);
    setSourceError("");
    try {
      const result=await api(purchaseRoot+"/github",{method:"POST",body:{}});
      setPublication(result.commitUrl);
    } catch (error) { setSourceError(error.message); }
    finally { setSourceBusy(false); }
  }
  return <DataCard id={"payout-"+item.id} className="space-y-3 scroll-mt-20">
    <div><h2 className="flex items-center gap-2 text-h3">{item.title}<ActionMarker actionKey={"payout:"+item.id}/></h2>
      <p className="text-sm text-muted">{item.company_name}{item.developer_name?" · "+item.developer_name:""}</p>
    </div>
    <p className="capitalize text-sm font-medium">{display(item.status)}</p>
    <dl className="space-y-1 text-sm">
      {!payoutOnly&&<>
        <div><dt className="inline font-semibold">Invoice </dt><dd className="inline break-all">{item.id}</dd></div>
        <div><dt className="inline font-semibold">Gross </dt><dd className="inline">{money(item.gross,item.currency)}</dd></div>
        <div><dt className="inline font-semibold">Commission </dt><dd className="inline">{money(item.commission,item.currency)} ({item.commission_percent}%)</dd></div>
      </>}
      <div><dt className="inline font-semibold">Net payout </dt><dd className="inline">{money(item.payout,item.currency)}</dd></div>
      {item.developer_received_at&&<div><dt className="inline font-semibold">Developer confirmed receipt </dt><dd className="inline">{date(item.developer_received_at)}</dd></div>}
      <div><dt className="inline font-semibold">Admin payout confirmation </dt><dd className="inline">{date(item.paid_at)}</dd></div>
      {item.receipt_reference&&<div><dt className="inline font-semibold">Receipt </dt><dd className="inline break-all">{item.receipt_reference} · {date(item.confirmed_at)}</dd></div>}
      {item.payout_reference&&<div><dt className="inline font-semibold">Payout reference </dt><dd className="inline break-all">{item.payout_reference}</dd></div>}
    </dl>
    {payoutOnly&&item.status==="confirmed"&&!item.paid_at&&(
      item.developer_received_at ? <p className="text-sm text-muted">Receipt acknowledged. Waiting for admin confirmation.</p>
        : <Button type="button" disabled={work.busy} onClick={()=>{
          if(window.confirm("Confirm that the payout has arrived in your account?")) {
            void work.run(purchaseRoot+"/received","POST",{},"Payout receipt acknowledged.");
          }
        }}>I received my payout</Button>
    )}
    {admin&&item.status==="confirmed"&&!item.paid_at&&!item.developer_received_at&&
      <p className="text-sm text-muted">Waiting for the developer to confirm receipt.</p>}
    {role==="company"&&(item.status==="confirmed"?<>
      <Button type="button" size="sm" variant="secondary" disabled={sourceBusy} onClick={loadSource}>View purchased source</Button>
      {sourceError&&<p role="alert" className="text-sm">{sourceError}</p>}
      {item.has_source_archive && github?.login && <Button type="button" size="sm" variant="secondary" loading={sourceBusy}
        onClick={publishToGitHub}>Publish purchased source to GitHub</Button>}
      {publication && <a href={publication} target="_blank" rel="noreferrer" className="block text-sm text-primary underline">Open published GitHub commit</a>}
      {!!source.length&&<ul className="space-y-1 text-sm">{source.map(asset=>/^https?:\/\//i.test(asset.repository_url)&&
        <li key={asset.title}><a className="text-primary underline" href={asset.repository_url} target="_blank" rel="noreferrer">{asset.title}</a></li>)}</ul>}
      {!!archives.length&&<ul className="space-y-1 text-sm">{archives.map(asset=>
        <li key={asset.id}><a className="break-words text-primary underline" href={"/api"+purchaseRoot+"/source/"+asset.id} download>{asset.title} · {asset.original_name}</a></li>)}</ul>}
    </>:<p className="text-sm text-muted">Source access locked</p>)}
    {admin&&item.status!=="reversed"&&<form className="grid gap-2 border-t border-border pt-3" onSubmit={event=>{
      const body=formValues(event);
      const action=event.nativeEvent.submitter.value;
      if(action==="reverse"&&!window.confirm("Reverse this record and revoke source access?")) return;
      return work.run(purchaseRoot+"/action","POST",{action,reference:body.reference});
    }}>
      <Field label="External reference or reversal note" name="reference" required minLength={3} maxLength={120}/>
      <div className="flex flex-wrap gap-2">
        {item.status==="invoiced"&&<Button type="submit" value="confirm" size="sm" disabled={work.busy}>Confirm payment received</Button>}
        {item.status==="confirmed"&&!item.paid_at&&item.developer_received_at&&<Button type="submit" value="payout" size="sm" disabled={work.busy}>Confirm developer payout</Button>}
        <Button type="submit" value="reverse" variant="secondary" size="sm" disabled={work.busy}>Reverse record</Button>
      </div>
    </form>}
  </DataCard>;
}

function SubscriptionForm({work}) {
  const accounts=useResource("/admin/release/accounts?role=company");
  const companies=(accounts.data?.items||[]).filter(item=>item.company_name);
  const [company,setCompany]=useState("");
  const current=work.data?.subscriptions.find(item=>item.company_id===company);
  return <DataCard className="space-y-3">
    <h2 className="text-h3">Record a subscription</h2>
    {accounts.error&&<p role="alert">{accounts.error}</p>}
    <Field label="Company" value={company} onChange={event=>setCompany(event.target.value)}
      options={[["","Select company"],...companies.map(item=>[item.id,item.company_name])]}/>
    {company&&<form key={company+":"+(current?.updated_at||"new")} className="space-y-3" onSubmit={event=>{
      const values=formValues(event);
      return work.run("/admin/finance/subscriptions/"+company,"PUT",{plan:values.plan,status:values.status,validUntil:values.validUntil||null});
    }}>
      <Field label="Plan" name="plan" options={["starter","growth","enterprise"]} defaultValue={current?.plan}/>
      <Field label="Recorded status" name="status" options={["trial","active","ended"]} defaultValue={current?.status}/>
      <Field label="Valid through" name="validUntil" type="date" defaultValue={current?.valid_until?.slice(0,10)}/>
      <Button type="submit" disabled={work.busy}>Save subscription</Button>
    </form>}
  </DataCard>;
}

function InvoiceChoice({ path, role, work }) {
  const requestedMatch = useSearchParams().get("assignment") || "";
  return <AssignmentInvoice key={requestedMatch} preferredMatch={requestedMatch} path={path} role={role} work={work}/>;
}

function AssignmentInvoice({ preferredMatch, path, role, work }) {
  const router = useRouter();
  const [matchId, setMatchId] = useState(preferredMatch);
  const [hireMatch, setHireMatch] = useState("");
  const eligible = work.data.eligible;
  const selected = eligible.find(row => row.match_id === matchId);
  const offerStatus = selected?.offer_status;
  const invoiceStatus = selected?.invoice_status;
  const canHire = role === "company" && work.data.paidProjectHireAvailable &&
    selected?.can_send_hire_offer && !offerStatus && !invoiceStatus;
  const writingOffer = canHire && hireMatch === matchId;
  const offerMessage = offerStatus === "sent" ? "Hiring offer sent. Waiting for the developer to respond."
    : selected?.candidate_status === "hired" ? "The company hired a developer for this project."
    : "The developer accepted the offer. Record the hire in Offers.";

  async function sendOffer(body) {
    const result = await work.run("/company/hiring/paid-project-offers","POST",{ ...body, matchId },"Hiring offer sent.",false);
    if (result.ok) router.push("/company/offers?candidate="+result.result.item.candidate_id);
  }

  return <DataCard className="space-y-3">
    <h2 className="flex items-center gap-2 text-h3">Complete a paid assignment<ActionMarker actionKey={"paid-decision:"+selected?.project_id}/></h2>
    <Field label="Completed paid assignment" value={selected?.match_id || ""} onChange={event => {
      setMatchId(event.target.value);
      setHireMatch("");
    }} options={[["","Select assignment"],...eligible.map(row => [
      row.match_id, row.title+" · "+row.developer_name+" · "+row.budget,
    ])]}/>
    {offerStatus && <div className="space-y-1 text-sm">
      <p>{offerMessage}</p>
      {role === "company" && <Link className="text-primary underline" href={"/company/offers?candidate="+selected.candidate_id}>Open hiring offer</Link>}
    </div>}
    {invoiceStatus && <p className="text-sm text-muted">This project already has an invoice. See the finance records below.</p>}
    {writingOffer ? <>
      <p className="text-sm text-muted">Offer a job to {selected.developer_name} instead of purchasing this submission. The developer can decline and you can return to invoicing.</p>
      <HiringOfferForm label="Send hiring offer" busy={work.busy} onSend={sendOffer}/>
      <Button type="button" variant="secondary" disabled={work.busy} onClick={() => setHireMatch("")}>Back to invoice</Button>
    </> : !offerStatus && !invoiceStatus && <form className="space-y-3" onSubmit={event => {
      const {currency} = formValues(event);
      if (selected) return work.run(path+"/invoices","POST",{ matchId,currency },"Invoice recorded.");
    }}>
      <Field label="Invoice currency" name="currency" options={["JOD","USD","EUR"]}/>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={work.busy||!selected}>Create invoice</Button>
        {canHire && <Button type="button" variant="secondary" disabled={work.busy} onClick={() => setHireMatch(matchId)}>Hire this developer instead</Button>}
      </div>
    </form>}
  </DataCard>;
}

export function FinancePage({role,subscriptions=false}) {
  const path="/"+role+"/finance";
  const work=useWorkflow(path);
  const github=useResource(role==="company"&&!subscriptions?"/github/status":null,{live:true});
  const payoutOnly=role==="developer";
  return <section className="space-y-5">
    <PageHeader title={subscriptions?"Subscriptions":payoutOnly?"Earnings":"Manual finance"}
      description={payoutOnly?"Acknowledge payouts you have received and check their confirmation status.":"Track offline transactions and their records."}/>
    <Feedback work={work}/>
    {!payoutOnly&&!subscriptions&&<a className="text-primary underline" href={"/api"+path+"/export.csv"}>Export finance records</a>}
    {work.data&&!payoutOnly&&!subscriptions&&<InvoiceChoice path={path} role={role} work={work}/>}
    {subscriptions&&role==="admin"&&<SubscriptionForm work={work}/>}
    {work.data&&!payoutOnly&&(subscriptions||role==="company")&&<DataCard>
      <h2 className="text-h3">Plan records</h2>
      <ul className="mt-2 space-y-1 text-sm">{work.data.subscriptions.map(row=><li key={row.company_id}>
        {row.company_name&&row.company_name+" · "}{row.plan} · {row.status}{row.valid_until&&" · Through "+row.valid_until.slice(0,10)}
      </li>)}</ul>
      {!work.data.subscriptions.length&&<p className="text-sm text-muted">No subscription is recorded.</p>}
    </DataCard>}
    {role==="company"&&!subscriptions&&work.data?.items.some(item=>item.status==="confirmed"&&item.has_source_archive)&&<DataCard className="space-y-2">
      <h2 className="text-h3">Company GitHub</h2><GitHubConnection status={github.data} company/>
    </DataCard>}
    {work.data&&!subscriptions&&<RecordGrid empty="No financial records yet.">{work.data.items.map(item=>
      <Purchase key={item.id+":"+item.status} item={item} role={role} work={work} github={github.data}/>)}</RecordGrid>}
  </section>;
}
