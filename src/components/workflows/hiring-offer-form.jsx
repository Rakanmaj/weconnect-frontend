import { Button, Field, formValues } from "./shared";

export function HiringOfferForm({ busy, onSend, label = "Send offer" }) {
  return <form className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-2" onSubmit={event => {
    const fields = formValues(event);
    return onSend({
      position: fields.position, salary: Number(fields.salary), currency: fields.currency,
      expiresAt: new Date(fields.expiresAt).toISOString(), terms: fields.terms,
    });
  }}>
    <Field label="Position" name="position" required maxLength={150}/>
    <Field label="Salary" name="salary" type="number" min="0.01" max="10000000" step="0.01" required/>
    <Field label="Currency" name="currency" options={["JOD","USD","EUR"]}/>
    <Field label="Offer expiry" name="expiresAt" type="datetime-local" required/>
    <Field label="Offer terms" name="terms" multiline required minLength={3} maxLength={4000}/>
    <div><Button type="submit" size="sm" disabled={busy}>{label}</Button></div>
  </form>;
}
