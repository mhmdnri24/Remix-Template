import { useMemo, useState } from "react";
import { Badge } from "./Feedback";

export type TableRow = {
  id: string;
  docNo: string;
  customer: string;
  date: string;
  amount: string;
  status: "Received" | "Pending" | "Overdue";
};

const STATUS_TONE: Record<TableRow["status"], "ok" | "warn" | "err"> = {
  Received: "ok",
  Pending: "warn",
  Overdue: "err",
};

export function DataTable({ title = "Payments", rows }: { title?: string; rows: TableRow[] }) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.docNo.toLowerCase().includes(q) ||
        r.customer.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [rows, query]);

  const toggle = (id: string) => {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="dt">
      <div className="dt-bar justify-between">
        <h3 className="dt-title">
          {title} ({filtered.length})
        </h3>
        <input
          className="field"
          style={{ height: 28, width: 220 }}
          placeholder="Cari dokumen / customer..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="dt-scroll">
        <table className="dt-table">
          <thead>
            <tr>
              <th style={{ width: 42 }} />
              <th>Document No</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="dt-empty">
                  Tidak ada data ditemukan
                </td>
              </tr>
            ) : (
              filtered.map((row) => {
                const isSel = picked.includes(row.id);
                return (
                  <tr key={row.id} className={isSel ? "dt-picked" : ""}>
                    <td>
                      <input
                        type="checkbox"
                        checked={isSel}
                        onChange={() => toggle(row.id)}
                        aria-label={`Pilih ${row.docNo}`}
                      />
                    </td>
                    <td className="font-semibold text-[#0064d9]">{row.docNo}</td>
                    <td>{row.customer}</td>
                    <td>{row.date}</td>
                    <td>{row.amount}</td>
                    <td>
                      <Badge tone={STATUS_TONE[row.status]}>{row.status}</Badge>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
