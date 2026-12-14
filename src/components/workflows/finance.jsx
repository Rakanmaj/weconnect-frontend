import { useState } from "react";
import { PageHeader } from "@/components/ui/common";
import { useResource,api } from "@/lib/api";
import { Button,DataCard,Feedback,Field,RecordGrid,date,display,formValues,money,useWorkflow } from "./shared";

function Purchase({item,role,work}) {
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
    } catch(error) {
      setSource([]);
      setArchives([]);
      setSourceError(error.message);
    } finally { setSourceBusy(false); }
  }
  return <DataCard className="space-y-3">
    <div><h2 className="text-h3">{item.title}</h2>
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
      <div><dt className="inline font-semibold">Payout recorded </dt><dd className="inline">{date(item.paid_at)}</dd></div>
      {item.receipt_reference&&<div><dt className="inline font-semibold">Receipt </dt><dd className="inline break-all">{item.receipt_reference} · {date(item.confirmed_at)}</dd></div>}
      {item.payout_reference&&<div><dt className="inline font-semibold">Payout reference </dt><dd className="inline break-all">{item.payout_reference}</dd></div>}
    </dl>
    {role==="company"&&(item.status==="confirmed"?<>
      <Button type="button" size="sm" variant="secondary" disabled={sourceBusy} onClick={loadSource}>View purchased source</Button>
      {sourceError&&<p role="alert" className="text-sm">{sourceError}</p>}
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
        {item.status==="confirmed"&&!item.paid_at&&<Button type="submit" value="payout" size="sm" disabled={work.busy}>Record payout</Button>}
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

export function FinancePage({role,subscriptions=false}) {
  const path="/"+role+"/finance";
  const work=useWorkflow(path);
  const payoutOnly=role==="developer";
  return <section className="space-y-5">
    <PageHeader title={subscriptions?"Subscriptions":payoutOnly?"Earnings":"Manual finance"}
      description={payoutOnly?"View your recorded project payouts.":"Track offline transactions and their records."}/>
    <Feedback work={work}/>
    {!payoutOnly&&!subscriptions&&<a className="text-primary underline" href={"/api"+path+"/export.csv"}>Export finance records</a>}
    {work.data&&!payoutOnly&&!subscriptions&&<DataCard>
      <form className="space-y-3" onSubmit={event=>{
        const {matchId,currency}=formValues(event);
        return work.run(path+"/invoices","POST",{matchId,currency},"Invoice recorded.");
      }}>
        <h2 className="text-h3">Create an invoice</h2>
        <Field label="Completed paid assignment" name="matchId" required options={[["","Select assignment"],
          ...work.data.eligible.map(row=>[row.match_id,row.title+" · "+row.developer_name+" · "+row.budget]) ]}/>
        <Field label="Currency" name="currency" options={["JOD","USD","EUR"]}/>
        <Button type="submit" disabled={work.busy||!work.data.eligible.length}>Create invoice</Button>
      </form>
    </DataCard>}
    {subscriptions&&role==="admin"&&<SubscriptionForm work={work}/>}
    {work.data&&!payoutOnly&&(subscriptions||role==="company")&&<DataCard>
      <h2 className="text-h3">Plan records</h2>
      <ul className="mt-2 space-y-1 text-sm">{work.data.subscriptions.map(row=><li key={row.company_id}>
        {row.company_name&&row.company_name+" · "}{row.plan} · {row.status}{row.valid_until&&" · Through "+row.valid_until.slice(0,10)}
      </li>)}</ul>
      {!work.data.subscriptions.length&&<p className="text-sm text-muted">No subscription is recorded.</p>}
    </DataCard>}
    {work.data&&!subscriptions&&<RecordGrid empty="No financial records yet.">{work.data.items.map(item=>
      <Purchase key={item.id+":"+item.status} item={item} role={role} work={work}/>)}</RecordGrid>}
  </section>;
}
