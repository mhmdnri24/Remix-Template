import { useMemo, useState } from "react";
import { useFetcher, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { MessageStrip } from "~/components/horizon-ui-kit/components/Feedback";
import { Modal } from "~/components/horizon-ui-kit/components/Overlay";
import { compact, Field, money, PrGrid, PrScreen } from "../../purchase-requests/components/PrUi";

type Option = { id: string; label: string };
type SourceLine = {
  id: string;
  requestNumber: string;
  requestDate: string | null;
  requestRequiredDate: string | null;
  requestDescription: string;
  requestedBy: string;
  costCenterLabel: string;
  lineNumber: number;
  label: string;
  remaining: string;
  requestedQuantity: string;
  branchId: string;
  branchLabel: string;
  warehouseId: string;
  warehouseLabel: string;
  inventoryItemId: string;
  itemLabel: string;
  description: string;
  quantity: string;
  uomId: string;
  requiredDate: string | null;
  estimatedUnitCost: string;
};
type Options = {
  branches: Option[];
  costCenters: Option[];
  items: (Option & { description: string; uomId: string })[];
  uoms: Option[];
  warehouses: (Option & { branchId: string })[];
  sourceLines: SourceLine[];
};
type Line = {
  _key: string;
  id: string;
  sourceRequestLineId: string;
  branchId: string;
  warehouseId: string;
  inventoryItemId: string;
  description: string;
  quantity: string;
  uomId: string;
  requiredDate: string;
  estimatedUnitCost: string;
};
type Initial = {
  requisitionNumber?: string;
  status?: string;
  requisitionDate: string | null;
  requiredDate: string | null;
  branchId: string | null;
  costCenterId: string | null;
  description: string;
  lines: Array<Omit<Line, "_key">>;
};

const blank = (key: string, branchId = ""): Line => ({
  _key: key,
  id: "",
  sourceRequestLineId: "",
  branchId,
  warehouseId: "",
  inventoryItemId: "",
  description: "",
  quantity: "1",
  uomId: "",
  requiredDate: "",
  estimatedUnitCost: "0",
});
const amount = (line: Line) => (Number(line.quantity) || 0) * (Number(line.estimatedUnitCost) || 0);
const pick = (list: Option[], empty: string): ColDef<Line> => ({
  cellEditor: "agSelectCellEditor",
  cellEditorParams: { values: ["", ...list.map((x) => x.id)] },
  valueFormatter: (p) => list.find((x) => x.id === p.value)?.label ?? empty,
});

export function PurchaseRequisitionForm({ options, initial, submitLabel }: { options: Options; initial?: Initial; submitLabel: string }) {
  const navigate = useNavigate();
  const fetcher = useFetcher<{ success: boolean; message: string }>();
  const busy = fetcher.state !== "idle";
  const [head, setHead] = useState({
    requisitionDate: initial?.requisitionDate ?? new Date().toISOString().slice(0, 10),
    requiredDate: initial?.requiredDate ?? "",
    branchId: initial?.branchId ?? "",
    costCenterId: initial?.costCenterId ?? "",
    description: initial?.description ?? "",
  });
  const [lines, setLines] = useState<Line[]>(() => initial?.lines.map((line, i) => ({
    ...line,
    _key: `old-${i}`,
    sourceRequestLineId: line.sourceRequestLineId ?? "",
    branchId: line.branchId ?? "",
    warehouseId: line.warehouseId ?? "",
    inventoryItemId: line.inventoryItemId ?? "",
    requiredDate: line.requiredDate ?? "",
  })) ?? [blank("new-0")]);
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [sourceSearch, setSourceSearch] = useState("");

  const usedSourceIds = useMemo(() => new Set(lines.map((line) => line.sourceRequestLineId).filter(Boolean)), [lines]);
  const availableSourceLines = useMemo(() => options.sourceLines.filter((source) =>
    Number(source.remaining) > 0 && !usedSourceIds.has(source.id),
  ), [options.sourceLines, usedSourceIds]);
  const filteredSourceLines = useMemo(() => {
    const query = sourceSearch.trim().toLowerCase();
    if (!query) return availableSourceLines;
    return availableSourceLines.filter((source) => [
      source.requestNumber,
      source.itemLabel,
      source.description,
      source.requestedBy,
      source.branchLabel,
      source.warehouseLabel,
      source.costCenterLabel,
    ].join(" ").toLowerCase().includes(query));
  }, [availableSourceLines, sourceSearch]);

  const bind = (name: keyof typeof head) => ({
    name,
    value: head[name],
    onChange: (e: { target: { value: string } }) => setHead((prev) => ({ ...prev, [name]: e.target.value })),
  });
  const save = () => fetcher.submit({ ...head, lines: JSON.stringify(lines.map(({ _key, ...line }) => line)) }, { method: "post" });

  const addSelectedSources = () => {
    const selected = availableSourceLines.filter((source) => selectedSourceIds.includes(source.id));
    if (!selected.length) return;
    setLines((prev) => [
      ...prev.filter((line) => line.description.trim() || line.sourceRequestLineId),
      ...selected.map((source, index): Line => ({
        _key: `source-${source.id}-${Date.now()}-${index}`,
        id: "",
        sourceRequestLineId: source.id,
        branchId: source.branchId,
        warehouseId: source.warehouseId,
        inventoryItemId: source.inventoryItemId,
        description: source.description,
        quantity: source.remaining,
        uomId: source.uomId,
        requiredDate: source.requiredDate ?? "",
        estimatedUnitCost: source.estimatedUnitCost,
      })),
    ]);
    setSelectedSourceIds([]);
    setSourceSearch("");
    setSourceModalOpen(false);
  };

  const edit = (key: string, field: string, raw: unknown) => setLines((prev) => prev.map((line) => {
    if (line._key !== key) return line;
    const value = String(raw ?? "");
    // Location and item identity are inherited from the source PR and cannot be overridden.
    if (line.sourceRequestLineId && ["branchId", "warehouseId", "inventoryItemId"].includes(field)) return line;
    if (field === "inventoryItemId") {
      const item = options.items.find((x) => x.id === value);
      return { ...line, [field]: value, sourceRequestLineId: "", ...(item ? { description: item.description, uomId: item.uomId } : {}) };
    }
    const next = { ...line, [field]: value };
    if (field === "branchId" && !options.warehouses.some((w) => w.id === line.warehouseId && w.branchId === value)) next.warehouseId = "";
    return next;
  }));

  const columns: ColDef<Line>[] = [
    { headerName: "#", valueGetter: (p) => (p.node?.rowIndex ?? 0) + 1, width: 55, editable: false },
    {
      field: "sourceRequestLineId",
      headerName: "Source Purchase Request",
      width: 205,
      editable: false,
      valueFormatter: (p) => {
        const source = options.sourceLines.find((x) => x.id === p.value);
        return source ? `${source.requestNumber} / Line ${source.lineNumber}` : "Manual / No Source";
      },
    },
    { field: "inventoryItemId", headerName: "Inventory Item", width: 190, ...pick(options.items, "Manual Item"), editable: (p) => !p.data?.sourceRequestLineId },
    { field: "description", headerName: "Description *", flex: 1, minWidth: 190 },
    { field: "branchId", headerName: "Branch *", width: 160, ...pick(options.branches, "Select"), editable: (p) => !p.data?.sourceRequestLineId },
    {
      field: "warehouseId",
      headerName: "Warehouse *",
      width: 170,
      cellEditor: "agSelectCellEditor",
      cellEditorParams: (p: { data: Line }) => ({ values: ["", ...options.warehouses.filter((w) => w.branchId === p.data.branchId).map((w) => w.id)] }),
      valueFormatter: (p) => options.warehouses.find((x) => x.id === p.value)?.label ?? "Select",
      editable: (p) => !p.data?.sourceRequestLineId,
    },
    { field: "uomId", headerName: "UOM *", width: 100, ...pick(options.uoms, "Select") },
    { field: "quantity", headerName: "Qty *", width: 105, type: "rightAligned" },
    { field: "estimatedUnitCost", headerName: "Est. Unit Cost", width: 145, type: "rightAligned", valueFormatter: (p) => money(p.value) },
    { headerName: "Est. Amount", width: 145, editable: false, type: "rightAligned", valueGetter: (p) => p.data ? amount(p.data) : 0, valueFormatter: (p) => money(p.value) },
    { field: "requiredDate", headerName: "Required Date", width: 140, cellEditor: "agDateStringCellEditor" },
    {
      headerName: "",
      width: 55,
      pinned: "right",
      editable: false,
      sortable: false,
      cellRenderer: (p: { data?: Line }) => <button type="button" className="fiori-grid-icon-btn text-[#aa0808]" aria-label="Remove line" onClick={() => setLines((prev) => prev.length > 1 ? prev.filter((x) => x._key !== p.data?._key) : [blank(`new-${Date.now()}`, head.branchId)])}>✕</button>,
    },
  ];

  return <div className="hz-root space-y-3">
    {fetcher.data?.success === false && <MessageStrip tone="err">{fetcher.data.message}</MessageStrip>}
    <PrScreen title={initial?.requisitionNumber ?? "Purchase Requisition"} status={initial?.status ?? "DRAFT"}
      toolbar={<><Button small onClick={() => navigate("/procurement/purchase-requisitions")}>Back</Button><Button small variant="emph" disabled={busy} onClick={save}>{busy ? "Saving..." : submitLabel}</Button><Button small onClick={() => navigate(-1)}>Cancel</Button></>}
      columns={[
        <><Field label="Ref. Nbr."><Input className={compact} readOnly value={initial?.requisitionNumber ?? "<NEW>"} /></Field><Field label="Requisition Date *"><Input className={compact} type="date" {...bind("requisitionDate")} /></Field><Field label="Required Date *"><Input className={compact} type="date" min={head.requisitionDate} {...bind("requiredDate")} /></Field></>,
        <><Field label="Branch"><Select className={compact} {...bind("branchId")}><option value="">Select branch (optional)</option>{options.branches.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field><Field label="Cost Center"><Select className={compact} {...bind("costCenterId")}><option value="">Select cost center</option>{options.costCenters.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field><Field label="Description"><Input className={compact} {...bind("description")} /></Field></>,
        <><Field label="Est. Total"><Input className={`${compact} text-right font-bold`} readOnly value={money(lines.reduce((sum, line) => sum + amount(line), 0))} /></Field><Field label="Total Qty"><Input className={`${compact} text-right`} readOnly value={lines.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0)} /></Field></>,
      ]}
      panels={{ details: <PrGrid<Line>
        title={`Requisition Lines (${lines.length})`}
        actions={<><button type="button" className="fiori-grid-action-btn font-semibold" onClick={() => { setSelectedSourceIds([]); setSourceModalOpen(true); }}>+ Add from Purchase Request</button><button type="button" className="fiori-grid-action-btn" onClick={() => setLines((prev) => [...prev, blank(`manual-${Date.now()}`, head.branchId)])}>+ Add Manual Row</button></>}
        rowData={lines}
        columnDefs={columns}
        getRowId={(p) => p.data._key}
        defaultColDef={{ editable: true, sortable: false }}
        readOnlyEdit
        singleClickEdit
        stopEditingWhenCellsLoseFocus
        onCellEditRequest={(e) => edit(e.data._key, e.colDef.field!, e.newValue)}
      /> }}
    />

    <Modal
      open={sourceModalOpen}
      title="Add Request Lines · Purchase Request"
      size="xl"
      onClose={() => { setSourceModalOpen(false); setSelectedSourceIds([]); }}
      footer={<div className="flex w-full items-center justify-between gap-3"><span className="text-xs text-[#667085]">{selectedSourceIds.length} line dipilih</span><div className="flex gap-2"><Button onClick={() => setSourceModalOpen(false)}>Cancel</Button><Button variant="emph" disabled={!selectedSourceIds.length} onClick={addSelectedSources}>Add Selected Lines</Button></div></div>}
    >
      <div className="space-y-3">
        <Input className={compact} value={sourceSearch} onChange={(e: { target: { value: string } }) => setSourceSearch(e.target.value)} placeholder="Cari nomor PR, item, requester, branch, atau warehouse..." />
        {filteredSourceLines.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#cbd5e1] px-4 py-8 text-center text-sm text-[#667085]">
            Tidak ada Purchase Request Approved dengan quantity yang masih dapat direquisition.
          </div>
        ) : (
          <div className="max-h-[58vh] overflow-auto rounded-lg border border-[#d9e1e8]">
            <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#f3f6f8] text-[#344054]">
                <tr>
                  <th className="w-10 border-b px-3 py-2"><span className="sr-only">Select</span></th>
                  <th className="border-b px-3 py-2">Purchase Request</th>
                  <th className="border-b px-3 py-2">Request Date</th>
                  <th className="border-b px-3 py-2">Requested By</th>
                  <th className="border-b px-3 py-2">Item / Description</th>
                  <th className="border-b px-3 py-2 text-right">Requested</th>
                  <th className="border-b px-3 py-2 text-right">Remaining</th>
                  <th className="border-b px-3 py-2">Branch</th>
                  <th className="border-b px-3 py-2">Warehouse</th>
                  <th className="border-b px-3 py-2">Required Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredSourceLines.map((source) => {
                  const checked = selectedSourceIds.includes(source.id);
                  return <tr key={source.id} className={checked ? "bg-[#eaf4ff]" : "hover:bg-[#f8fafc]"}>
                    <td className="border-b px-3 py-2"><input type="checkbox" checked={checked} onChange={(e) => setSelectedSourceIds((prev) => e.target.checked ? [...prev, source.id] : prev.filter((id) => id !== source.id))} aria-label={`Select ${source.requestNumber} line ${source.lineNumber}`} /></td>
                    <td className="border-b px-3 py-2"><div className="font-semibold text-[#1d2d3e]">{source.requestNumber}</div><div className="text-[11px] text-[#667085]">Line {source.lineNumber} · {source.costCenterLabel}{source.requestDescription ? ` · ${source.requestDescription}` : ""}</div></td>
                    <td className="border-b px-3 py-2">{source.requestDate ?? "—"}</td>
                    <td className="border-b px-3 py-2">{source.requestedBy}</td>
                    <td className="border-b px-3 py-2"><div className="font-medium">{source.itemLabel}</div><div className="text-[11px] text-[#667085]">{source.description}</div></td>
                    <td className="border-b px-3 py-2 text-right tabular-nums">{source.requestedQuantity}</td>
                    <td className="border-b px-3 py-2 text-right font-semibold tabular-nums">{source.remaining}</td>
                    <td className="border-b px-3 py-2">{source.branchLabel}</td>
                    <td className="border-b px-3 py-2">{source.warehouseLabel}</td>
                    <td className="border-b px-3 py-2">{source.requiredDate ?? source.requestRequiredDate ?? "—"}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-[11px] text-[#667085]">Hanya Purchase Request berstatus Approved yang ditampilkan. Branch dan Warehouse pada requisition line akan mengikuti sumber PR dan tidak dapat diedit.</p>
      </div>
    </Modal>
  </div>;
}
