import { useCallback, useEffect, useState } from "react";

type Invoice = {
  id: string; invoiceNumber: string;
  student: { studentNumber: string; displayName: string };
  description: string; subtotal: number; waivedAmount: number;
  totalDue: number; paidAmount: number; balance: number;
  currency: string; dueAt: string; status: string;
};
type Student = { id: string; studentNumber: string; displayName: string; enrollmentStatus: string };
type Props = { institutionId: string; token: string; role: string; students: Student[] };
const API = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000/api/v1";

export default function FinanceWorkspace({ institutionId, token, role, students }: Props) {
  const canManage = ["owner", "institution_administrator", "finance_officer"].includes(role);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [description, setDescription] = useState("Tuition fee");
  const [studentId, setStudentId] = useState("");
  const [amount, setAmount] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [paymentFor, setPaymentFor] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [method, setMethod] = useState("bank_transfer");
  const [receipt, setReceipt] = useState("");
  const [reference, setReference] = useState("");
  const [waiverFor, setWaiverFor] = useState("");
  const [waiverAmount, setWaiverAmount] = useState("");
  const [waiverReason, setWaiverReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const request = useCallback(async (path: string, method = "GET", body?: unknown) => {
    const response = await fetch(API + "/institutions/" + institutionId + path, {
      method,
      headers: { authorization: "Bearer " + token, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await response.json().catch(() => ({ error: { message: "Unexpected server response" } }));
    if (!response.ok) throw new Error(data.error?.message || "Request failed");
    return data;
  }, [institutionId, token]);

  const reload = useCallback(async () => {
    const data = await request("/invoices");
    setInvoices(data.invoices);
  }, [request]);

  useEffect(() => { void reload().catch((e) => setError(e.message)); }, [reload]);

  const run = async (operation: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await operation(); }
    catch (e) { setError(e instanceof Error ? e.message : "Finance operation failed"); }
    finally { setBusy(false); }
  };

  const issue = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await request("/invoices", "POST", {
        studentId, invoiceNumber, description,
        lines: [{ code: "TUITION", description, quantity: 1, unitAmount: Number(amount) }],
        dueAt: new Date(dueAt).toISOString(), currency: "INR"
      });
      setInvoiceNumber(""); setAmount(""); await reload();
    });
  };

  const pay = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await request("/invoices/" + paymentFor + "/payments", "POST", {
        amount: Number(paymentAmount), method, receiptNumber: receipt, reference: reference || undefined
      });
      setPaymentFor(""); setPaymentAmount(""); setReceipt(""); setReference(""); await reload();
    });
  };

  const waive = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await request("/invoices/" + waiverFor + "/waivers", "POST", {
        amount: Number(waiverAmount), reason: waiverReason
      });
      setWaiverFor(""); setWaiverAmount(""); setWaiverReason(""); await reload();
    });
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <div><h2>Tuition &amp; fee management</h2><p className="muted">Issue student invoices, record manual receipts and track outstanding balances.</p></div>
        <span className="student-count">{invoices.length} invoices</span>
      </div>
      {error ? <p className="error">{error}</p> : null}

      {canManage ? (
        <div>
          <h3>Issue an invoice</h3>
          <form className="stack-form" onSubmit={issue}>
            <div className="inline-form">
              <select value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
                <option value="">Select enrolled student</option>
                {students.filter((student) => student.enrollmentStatus === "enrolled").map((student) =>
                  <option key={student.id} value={student.id}>{student.studentNumber} · {student.displayName}</option>
                )}
              </select>
              <input placeholder="Invoice number" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value.toUpperCase())} minLength={3} required />
              <input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} minLength={3} required />
            </div>
            <div className="inline-form">
              <label>Amount (INR)<input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
              <label>Due date<input type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} required /></label>
              <button disabled={busy || !studentId}>Issue invoice</button>
            </div>
          </form>
        </div>
      ) : null}

      <h3>Invoice register</h3>
      <div className="table-wrap">
        <table>
          <thead><tr><th>INVOICE</th><th>STUDENT</th><th>TOTAL</th><th>PAID</th><th>BALANCE</th><th>DUE</th><th>STATUS</th></tr></thead>
          <tbody>
            {invoices.map((invoice) => (
              <tr key={invoice.id}>
                <td>{invoice.invoiceNumber}<small>{invoice.description}</small></td>
                <td>{invoice.student?.studentNumber || "—"}<small>{invoice.student?.displayName || ""}</small></td>
                <td>{invoice.currency} {invoice.totalDue.toFixed(2)}</td>
                <td>{invoice.paidAmount.toFixed(2)}</td>
                <td>{invoice.balance.toFixed(2)}</td>
                <td>{new Date(invoice.dueAt).toLocaleDateString()}</td>
                <td>{invoice.status}</td>
              </tr>
            ))}
            {!invoices.length ? <tr><td colSpan={7}>No invoices found for your institution scope.</td></tr> : null}
          </tbody>
        </table>
      </div>

      {canManage && invoices.some((invoice) => invoice.balance > 0 && invoice.status !== "void") ? (
        <div>
          <h3>Record a payment</h3>
          <form className="stack-form" onSubmit={pay}>
            <div className="inline-form">
              <select value={paymentFor} onChange={(e) => setPaymentFor(e.target.value)} required>
                <option value="">Select open invoice</option>
                {invoices.filter((invoice) => invoice.balance > 0 && invoice.status !== "void").map((invoice) =>
                  <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} · balance {invoice.currency} {invoice.balance.toFixed(2)}</option>
                )}
              </select>
              <input type="number" min="0.01" step="0.01" placeholder="Amount" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} required />
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option>
                <option value="card_terminal">Card terminal</option><option value="cheque">Cheque</option><option value="other">Other</option>
              </select>
            </div>
            <div className="inline-form">
              <input placeholder="Receipt number" value={receipt} onChange={(e) => setReceipt(e.target.value.toUpperCase())} minLength={3} required />
              <input placeholder="External reference (optional)" value={reference} onChange={(e) => setReference(e.target.value)} />
              <button disabled={busy || !paymentFor}>Record payment</button>
            </div>
          </form>

          <h3>Apply a fee waiver</h3>
          <form className="inline-form" onSubmit={waive}>
            <select value={waiverFor} onChange={(e) => setWaiverFor(e.target.value)} required>
              <option value="">Select unpaid invoice</option>
              {invoices.filter((invoice) => invoice.paidAmount === 0 && invoice.status !== "void").map((invoice) =>
                <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} · {invoice.currency} {invoice.totalDue.toFixed(2)}</option>
              )}
            </select>
            <input type="number" min="0.01" step="0.01" placeholder="Waiver amount" value={waiverAmount} onChange={(e) => setWaiverAmount(e.target.value)} required />
            <input placeholder="Reason (required)" minLength={8} value={waiverReason} onChange={(e) => setWaiverReason(e.target.value)} required />
            <button disabled={busy || !waiverFor}>Apply waiver</button>
          </form>
        </div>
      ) : null}
      <p className="muted">Only manual payment records are supported. No payment gateway, card credentials, refunds or bank settlement verification are included.</p>
    </section>
  );
}
