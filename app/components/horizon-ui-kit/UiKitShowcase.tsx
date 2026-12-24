import { useState } from "react";
import { Button } from "./components/Button";
import { ComboBox } from "./components/ComboBox";
import { Avatar, ListItem, Panel } from "./components/Containers";
import { DataTable, type TableRow } from "./components/DataTable";
import { Badge, MessageStrip, ProgressBar } from "./components/Feedback";
import {
  Input,
  Label,
  SearchField,
  Select,
  Textarea,
} from "./components/Field";
import { Icon } from "./components/Icon";
import { Breadcrumb, MenuButton, Tabs } from "./components/Navigation";
import { Dialog, Modal, ToastContainer } from "./components/Overlay";
import { Checkbox, Radio, Switch } from "./components/Selection";
import { SearchSelect } from "../SearchSelect";

const SAMPLE_ROWS: TableRow[] = [
  {
    id: "1",
    docNo: "PO-2026-001",
    customer: "PT Maju Jaya",
    date: "2026-12-10",
    amount: "Rp 12.500.000",
    status: "Received",
  },
  {
    id: "2",
    docNo: "PO-2026-002",
    customer: "CV Sinar Abadi",
    date: "2026-12-14",
    amount: "Rp 4.750.000",
    status: "Pending",
  },
  {
    id: "3",
    docNo: "PO-2026-003",
    customer: "PT Nusantara Tech",
    date: "2026-12-01",
    amount: "Rp 28.000.000",
    status: "Overdue",
  },
];

const SWATCHES = [
  { name: "Brand", hex: "#0070F2" },
  { name: "Brand Dark", hex: "#0064D9" },
  { name: "Text", hex: "#1D2D3E" },
  { name: "Label", hex: "#556B82" },
  { name: "Page", hex: "#F5F6F7" },
  { name: "Selection", hex: "#EBF8FF" },
];

export function UiKitShowcase() {
  const [tab, setTab] = useState("overview");
  const [open, setOpen] = useState(false);
  const [selectedList, setSelectedList] = useState("1");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [stripVisible, setStripVisible] = useState(true);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [selectedVendor, setSelectedVendor] = useState("");

  const pushToast = (text: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2400);
  };

  return (
    <div className="hz-root space-y-10">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Components" },
            { label: "UI Kit" },
          ]}
        />
        <h1 className="text-3xl font-bold m-0 mt-2">UI Kit - Horizon Style</h1>
        <p className="text-[#556b82] mt-1">
          Komponen konten standar SAP Fiori Horizon tanpa layout shell/sidebar.
          Primary color <code className="k">#0070F2</code>.
        </p>
      </div>

      {/* Foundation */}
      <section>
        <h2 className="sec-title">Foundation</h2>
        <p className="sec-desc">Warna dan tipografi dasar.</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {SWATCHES.map((s) => (
            <div key={s.name}>
              <div className="swatch" style={{ background: s.hex }} />
              <div className="mt-1 text-xs">
                <b>{s.name}</b>
                <br />
                {s.hex}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Buttons */}
      <section>
        <h2 className="sec-title">Button</h2>
        <Panel>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => pushToast("Default ditekan")}>
                Default
              </Button>
              <Button
                variant="emph"
                onClick={() => pushToast("Emphasized ditekan")}
              >
                Emphasized
              </Button>
              <Button
                variant="accept"
                onClick={() => pushToast("Accept ditekan")}
              >
                Accept
              </Button>
              <Button
                variant="reject"
                onClick={() => pushToast("Reject ditekan")}
              >
                Reject
              </Button>
              <Button
                variant="attn"
                onClick={() => pushToast("Attention ditekan")}
              >
                Attention
              </Button>
              <Button variant="neutral">Neutral</Button>
              <Button variant="ghost">Transparent</Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="emph">
                <Icon name="add" /> Tambah
              </Button>
              <Button>
                <Icon name="edit" /> Ubah
              </Button>
              <Button variant="reject">
                <Icon name="delete" /> Hapus
              </Button>
              <Button iconOnly aria-label="Unduh">
                <Icon name="download" />
              </Button>
              <Button variant="ghost" iconOnly aria-label="Refresh">
                <Icon name="refresh" />
              </Button>
              <Button small>Small</Button>
              <Button small variant="emph">
                Small Emphasized
              </Button>
            </div>
          </div>
        </Panel>
      </section>

      {/* Inputs & ComboBox */}
      <section>
        <h2 className="sec-title">Input &amp; ComboBox</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <Panel title="Input & Select">
            <div>
              <Label>Search Select - Vendor</Label>
              <SearchSelect
                options={[
                  {
                    value: "1",
                    label: "PT Maju Jaya",
                    description: "Jakarta Selatan",
                  },
                  {
                    value: "2",
                    label: "CV Sinar Abadi",
                    description: "Bandung",
                  },
                  {
                    value: "3",
                    label: "PT Nusantara Tech",
                    description: "Bekasi",
                  },
                  {
                    value: "4",
                    label: "PT Global Indonesia",
                    description: "Surabaya",
                  },
                ]}
                value={selectedVendor}
                onChange={setSelectedVendor}
                placeholder="Pilih vendor..."
                searchPlaceholder="Cari vendor..."
              />
            </div>
            <div className="space-y-4">
              <div>
                <Label>Input biasa</Label>
                <Input defaultValue="HelloWorld!" />
              </div>
              <div>
                <Label required>Wajib diisi</Label>
                <Input placeholder="Required" />
              </div>
              <div>
                <Label>SearchField</Label>
                <SearchField placeholder="Search customer..." />
              </div>
              <div>
                <Label>Select (native)</Label>
                <Select>
                  <option>All Payments</option>
                  <option>Received</option>
                  <option>Pending</option>
                  <option>Overdue</option>
                </Select>
              </div>
              <div>
                <Label>Textarea</Label>
                <Textarea placeholder="Catatan..." />
              </div>
            </div>
          </Panel>

          <Panel title="Value State & ComboBox">
            <div className="space-y-4">
              <div>
                <Label>Success</Label>
                <Input state="ok" defaultValue="Valid" />
              </div>
              <div>
                <Label>Information</Label>
                <Input state="info" defaultValue="Info state" />
              </div>
              <div>
                <Label>Warning</Label>
                <Input state="warn" defaultValue="Perlu perhatian" />
              </div>
              <div>
                <Label>ComboBox (ketik untuk filter)</Label>
                <ComboBox
                  items={[
                    "Algeria",
                    "Argentina",
                    "Australia",
                    "Indonesia",
                    "Japan",
                  ]}
                  value="Indonesia"
                />
              </div>
              <div>
                <Label>ComboBox Error</Label>
                <ComboBox
                  items={["Algeria", "Argentina", "Australia"]}
                  errorMessage="Invalid entry"
                />
              </div>
            </div>
          </Panel>
        </div>
      </section>

      {/* Selection */}
      <section>
        <h2 className="sec-title">Checkbox, Radio, Switch</h2>
        <Panel>
          <div className="flex flex-wrap gap-8 items-center">
            <div className="flex flex-col">
              <Checkbox label="Default" defaultChecked />
              <Checkbox label="Warning" tone="warn" />
              <Checkbox label="Error" tone="err" />
            </div>
            <div className="flex flex-col">
              <Radio name="r1" label="Opsi A" defaultChecked />
              <Radio name="r1" label="Opsi B" />
            </div>
            <div className="flex items-center gap-3">
              <Switch defaultChecked />
              <span>Aktifkan notifikasi</span>
            </div>
          </div>
        </Panel>
      </section>

      {/* Feedback */}
      <section>
        <h2 className="sec-title">Message &amp; Status</h2>
        <Panel>
          <div className="space-y-4">
            {stripVisible && (
              <MessageStrip tone="info" onClose={() => setStripVisible(false)}>
                Informasi: data tersinkron otomatis setiap 5 menit.
              </MessageStrip>
            )}
            <MessageStrip tone="ok">Berhasil menyimpan dokumen.</MessageStrip>
            <MessageStrip tone="warn">
              Ada beberapa item yang menunggu persetujuan.
            </MessageStrip>
            <MessageStrip tone="err">Gagal terhubung ke server.</MessageStrip>
            <div className="flex flex-wrap gap-2">
              <Badge tone="ok">Received</Badge>
              <Badge tone="warn">Pending</Badge>
              <Badge tone="err">Overdue</Badge>
              <Badge tone="info">Processing</Badge>
              <Badge tone="none">Draft</Badge>
            </div>
            <ProgressBar value={68} />
          </div>
        </Panel>
      </section>

      {/* Navigation & Overlay */}
      <section>
        <h2 className="sec-title">Tabs, Menu &amp; Dialog</h2>
        <Panel>
          <div className="space-y-4">
            <Tabs
              tabs={[
                { id: "overview", label: "Overview" },
                { id: "items", label: "Line Items" },
                { id: "history", label: "History" },
              ]}
              activeId={tab}
              onChange={setTab}
            />
            <div className="flex flex-wrap items-center gap-3">
              <MenuButton
                label="Aksi Lainnya"
                items={[
                  {
                    label: "Export PDF",
                    onClick: () => pushToast("Export PDF"),
                  },
                  {
                    label: "Export Excel",
                    onClick: () => pushToast("Export Excel"),
                  },
                  {
                    label: "Hapus",
                    onClick: () => pushToast("Hapus"),
                    separated: true,
                  },
                ]}
              />
              <Button variant="emph" onClick={() => setDialogOpen(true)}>
                Buka Dialog
              </Button>
              <Button variant="emph" onClick={() => setDialogOpen(true)}>
                Buka Dialog
              </Button>
              <Button variant="emph" onClick={() => setOpen(true)}>
                Buka Modal
              </Button>
            </div>
          </div>
        </Panel>
      </section>

      {/* Containers */}
      <section>
        <h2 className="sec-title">List &amp; Avatar</h2>
        <Panel title="Daftar Customer">
          <div className="-m-4">
            {[
              { id: "1", name: "PT Maju Jaya", initials: "MJ" },
              { id: "2", name: "CV Sinar Abadi", initials: "SA" },
              { id: "3", name: "PT Nusantara Tech", initials: "NT" },
            ].map((c) => (
              <ListItem
                key={c.id}
                selected={selectedList === c.id}
                onClick={() => setSelectedList(c.id)}
              >
                <Avatar initials={c.initials} title={c.name} />
                <span className="font-semibold">{c.name}</span>
              </ListItem>
            ))}
          </div>
        </Panel>
      </section>

      {/* Table */}
      <section>
        <h2 className="sec-title">Table</h2>
        <DataTable title="Purchase Orders" rows={SAMPLE_ROWS} />
      </section>

      <Dialog
        open={dialogOpen}
        title="Konfirmasi Simpan"
        onClose={() => setDialogOpen(false)}
        onConfirm={() => {
          setDialogOpen(false);
          pushToast("Data berhasil disimpan");
        }}
      >
        Apakah Anda yakin ingin menyimpan perubahan ini?
      </Dialog>

      <Modal
        open={open}
        title="Detail Purchase Requisition"
        size="lg"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Tutup</Button>
            <Button variant="emph" onClick={() => {}}>
              Simpan Perubahan
            </Button>
          </>
        }
      >
        <div className="h-100"></div>
      </Modal>

      <ToastContainer messages={toasts} />
    </div>
  );
}
