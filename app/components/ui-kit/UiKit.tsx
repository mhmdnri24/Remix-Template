import { useMemo, useState } from "react";

type IconName =
  | "plus" | "edit" | "trash" | "search" | "refresh" | "download"
  | "close" | "chevron-down" | "chevron-right" | "info" | "check"
  | "warning" | "error" | "more" | "settings";

function Icon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<IconName, React.ReactNode> = {
    plus: <path d="M12 5v14M5 12h14" />,
    edit: <path d="m4 20 4-.8L19 8l-3-3L5 16zM14.5 6.5l3 3" />,
    trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /><path d="M10 11v5M14 11v5" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
    refresh: <><path d="M20 11a8 8 0 1 0 1 4" /><path d="M20 4v7h-7" /></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M5 20h14" /></>,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    "chevron-down": <path d="m5 9 7 7 7-7" />,
    "chevron-right": <path d="m9 5 7 7-7 7" />,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10h.01" /></>,
    check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
    warning: <><path d="m12 3 10 18H2L12 3Z" /><path d="M12 10v5m0 3h.01" /></>,
    error: <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" /></>,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2" /></>,
  };
  return <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} {...common}>{paths[name]}</svg>;
}

const cx = (...classes: Array<string | false | undefined>) => classes.filter(Boolean).join(" ");

function Button({ children, variant = "default", size = "md", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "primary" | "accept" | "reject" | "attention" | "neutral" | "ghost"; size?: "sm" | "md" }) {
  const variants = {
    default: "border-[#bcc3ca] bg-white text-[#0064d9] hover:bg-[#eaecee]",
    primary: "border-[#0070f2] bg-[#0070f2] text-white hover:bg-[#0064d9]",
    accept: "border-[#c2e08c] bg-[#f5fae5] text-[#256f3a] hover:bg-[#e8f3cc]",
    reject: "border-[#ffc2e0] bg-[#ffeaf4] text-[#aa0808] hover:bg-[#ffd9ec]",
    attention: "border-[#fcdc6f] bg-[#fff8d6] text-[#b95100] hover:bg-[#fff0b3]",
    neutral: "border-[#d5dadd] bg-[#eff1f2] text-[#1d2d3e] hover:bg-[#e5e7e9]",
    ghost: "border-transparent bg-transparent text-[#0064d9] hover:bg-[#ebf8ff]",
  };
  return <button {...props} className={cx("inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40", variants[variant], size === "sm" && "h-7 px-2 text-xs", className)}>{children}</button>;
}

function Panel({ title, children, className = "" }: { title?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <div className={cx("overflow-hidden rounded-xl bg-white shadow-[0_0_0_1px_rgba(133,153,171,.2),0_2px_4px_rgba(13,20,30,.08)]", className)}>
    {title && <div className="flex min-h-11 items-center gap-2 border-b border-[#89919a] px-4 text-base font-bold">{title}</div>}
    <div className="p-4">{children}</div>
  </div>;
}

function Field({ label, required, hint, className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; required?: boolean; hint?: string }) {
  return <label className="block min-w-0"><span className={cx("mb-1 block text-sm text-[#556b82]", required && "after:ml-1 after:text-[#b0006d] after:content-['*']")}>{label}</span><input {...props} required={required} className={cx("h-9 w-full rounded-lg border border-[#556b82] bg-white px-2.5 text-sm text-[#1d2d3e] outline-none placeholder:italic placeholder:text-[#556b82] hover:bg-[#fafafa] focus:ring-2 focus:ring-[#0032a5] disabled:opacity-40", className)} />{hint && <span className="mt-1 block text-xs text-[#556b82]">{hint}</span>}</label>;
}

function SelectField({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-sm text-[#556b82]">{label}</span><select className="h-9 w-full appearance-none rounded-lg border border-[#556b82] bg-white px-2.5 text-sm text-[#1d2d3e] outline-none focus:ring-2 focus:ring-[#0032a5]">{children}</select></label>;
}

function Badge({ tone, children }: { tone: "success" | "warning" | "error" | "info" | "neutral"; children: React.ReactNode }) {
  const styles = {
    success: "border-[#c2e08c] bg-[#f5fae5] text-[#256f3a]",
    warning: "border-[#fcdc6f] bg-[#fff8d6] text-[#b95100]",
    error: "border-[#ffc2e0] bg-[#ffeaf4] text-[#aa0808]",
    info: "border-[#a5d7fe] bg-[#e1f4ff] text-[#02507a]",
    neutral: "border-[#d5dadd] bg-[#eff1f2] text-[#1d2d3e]",
  };
  return <span className={cx("inline-flex h-6 items-center rounded-lg border px-2 text-xs font-semibold", styles[tone])}>{children}</span>;
}

const initialRows = [
  { name: "Goerge", id: "33453", date: "15.8.2016", payment: "Pending", amount: 32 },
  { name: "Jack", id: "38791", date: "7.7.2016", payment: "Pending", amount: 19 },
  { name: "John", id: "19783", date: "14.10.2016", payment: "Received", amount: 89 },
  { name: "Marry", id: "38761", date: "11.5.2016", payment: "Received", amount: 234 },
  { name: "Reham", id: "99123", date: "19.3.2016", payment: "Received", amount: 22 },
  { name: "Roney", id: "88921", date: "29.4.2016", payment: "Overdue", amount: 111 },
];

export default function UiKit() {
  const [toast, setToast] = useState("");
  const [activeTab, setActiveTab] = useState("Info");
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [sort, setSort] = useState("nameAsc");
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(3);
  const [dialog, setDialog] = useState<"form" | "confirm" | null>(null);
  const [showSuccess, setShowSuccess] = useState(true);
  const [showInfo, setShowInfo] = useState(true);
  const [switchOn, setSwitchOn] = useState(true);
  const [listSelected, setListSelected] = useState("33453");
  const [searchKit, setSearchKit] = useState("");

  const rows = useMemo(() => {
    const result = initialRows.filter(r => (!query || r.name.toLowerCase().includes(query.toLowerCase()) || r.id.includes(query)) && (filter === "All" || r.payment === filter));
    result.sort((a, b) => sort === "nameAsc" ? a.name.localeCompare(b.name) : sort === "nameDesc" ? b.name.localeCompare(a.name) : sort === "amountAsc" ? a.amount - b.amount : b.amount - a.amount);
    return result;
  }, [query, filter, sort]);

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2400); };
  const sections = [
    ["foundation", "Foundation"], ["buttons", "Button"], ["inputs", "Input & Select"],
    ["selection", "Checkbox, Radio, Switch"], ["form", "Form"], ["feedback", "Message & Status"],
    ["navigation", "Tabs, Menu, Breadcrumb"], ["overlay", "Dialog & Toast"], ["containers", "Panel, Card, List"], ["data", "Table"],
  ];
  const visible = (id: string, text: string) => !searchKit || text.toLowerCase().includes(searchKit.toLowerCase()) || id.toLowerCase().includes(searchKit.toLowerCase());

  return <div className="space-y-10 text-sm text-[#1d2d3e]">
    <div className="space-y-1">
      <div className="text-xs text-[#556b82]">Home　›　Components　›　UI Kit</div>
      <h1 className="text-3xl font-bold">UI Kit - Horizon Style</h1>
      <p className="text-sm text-[#556b82]">Komponen standar aplikasi dengan gaya SAP Fiori Horizon. Primary color <code className="rounded bg-[#eff1f2] px-1.5 py-0.5 text-xs">#0070F2</code>.</p>
      <div className="max-w-sm pt-2"><input value={searchKit} onChange={e => setSearchKit(e.target.value)} placeholder="Cari komponen..." className="h-9 w-full rounded-lg border border-[#89919a] bg-white px-3 outline-none focus:ring-2 focus:ring-[#0032a5]" /></div>
    </div>

    {visible("foundation", "Foundation") && <section id="foundation" className="space-y-3">
      <SectionTitle title="Foundation" desc="Warna dan tipografi dasar." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[["Brand","#0070f2"],["Brand Dark","#0064d9"],["Text","#1d2d3e"],["Label","#556b82"],["Page","#f5f6f7"],["Selection","#ebf8ff"],["Positive","#f5fae5"],["Critical","#fff8d6"],["Negative","#ffeaf4"],["Information","#e1f4ff"],["Border","#d9d9d9"],["List border","#e5e5e5"]].map(([name,color]) => <div key={name}><div className="h-14 rounded-lg border border-black/10" style={{backgroundColor:color}} /><div className="mt-1 text-xs"><b>{name}</b><br />{color.toUpperCase()}</div></div>)}
      </div>
      <Panel><div className="space-y-2"><div className="text-3xl font-bold">Heading 1 - 32px Bold</div><div className="text-2xl font-bold">Heading 2 - 24px Bold</div><div className="text-base font-bold">Heading 3 - 16px Bold</div><div>Body - 14px Regular. Font utama 72 (fallback Arial).</div><div className="text-[#556b82]">Label - 14px, warna #556B82</div><div className="text-xs text-[#556b82]">Caption - 12px</div></div></Panel>
    </section>}

    {visible("buttons", "Button") && <section id="buttons" className="space-y-3">
      <SectionTitle title="Button" desc="Varian default, emphasized, semantic, transparent, ikon, dan disabled." />
      <Panel><div className="space-y-5"><div className="flex flex-wrap gap-3">
        <Button onClick={() => notify("Default ditekan")}>Default</Button><Button variant="primary" onClick={() => notify("Emphasized ditekan")}>Emphasized</Button><Button variant="accept">Accept</Button><Button variant="reject">Reject</Button><Button variant="attention">Attention</Button><Button variant="neutral">Neutral</Button><Button variant="ghost">Transparent</Button><Button disabled>Coming Soon</Button>
      </div><div className="flex flex-wrap gap-3"><Button variant="primary" onClick={() => notify("Tambah ditekan")}><Icon name="plus" />Tambah</Button><Button><Icon name="edit" />Ubah</Button><Button variant="reject"><Icon name="trash" />Hapus</Button><Button className="w-9 px-0" aria-label="Unduh"><Icon name="download" /></Button><Button variant="ghost" className="w-9 px-0" aria-label="Refresh"><Icon name="refresh" /></Button><Button size="sm">Small</Button><Button size="sm" variant="primary">Small Emphasized</Button></div><p className="text-xs text-[#556b82]">Tombol contoh dapat digunakan sebagai referensi varian dan ukuran.</p></div></Panel>
    </section>}

    {visible("inputs", "Input Select ComboBox") && <section id="inputs" className="space-y-3">
      <SectionTitle title="Input & Select" desc="Input, textarea, select, search, dan value state." />
      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Input"><div className="space-y-4"><Field label="Input biasa" defaultValue="HelloWorld!" /><Field label="Placeholder" placeholder="Masukkan teks..." /><Field label="Wajib diisi" required placeholder="Required" /><Field label="Disabled" defaultValue="Tidak bisa diubah" disabled /><label className="block"><span className="mb-1 block text-[#556b82]">Textarea</span><textarea className="min-h-20 w-full rounded-lg border border-[#556b82] p-2.5 outline-none focus:ring-2 focus:ring-[#0032a5]" placeholder="Catatan..." /></label><Field label="SearchField" placeholder="Search customer..." /></div></Panel>
        <Panel title="Value State"><div className="space-y-4"><Field label="Success" defaultValue="Valid value" className="border-[#c2e08c] bg-[#f5fae5] shadow-[inset_0_-2px_0_#36a41d]" /><Field label="Information" defaultValue="Informational value" className="border-[#a5d7fe] bg-[#e1f4ff] shadow-[inset_0_-2px_0_#0070f2]" /><Field label="Warning" defaultValue="Check this value" className="border-[#fcdc6f] bg-[#fff8d6] shadow-[inset_0_-2px_0_#e76500]" /><Field label="Error" defaultValue="Invalid entry" className="border-2 border-[#d20a0a]" /><SelectField label="Select (native)"><option>All Payments</option><option>Received</option><option>Pending</option><option>Overdue</option></SelectField></div></Panel>
        <Panel title="ComboBox"><div className="space-y-4"><Field label="ComboBox (contoh input)" list="country-options" defaultValue="Indonesia" /><datalist id="country-options"><option>Algeria</option><option>Argentina</option><option>Australia</option><option>Indonesia</option><option>Japan</option></datalist><Field label="Product" list="product-options" defaultValue="Comfort Easy" /><datalist id="product-options"><option>Comfort Easy</option><option>ITelO Vault</option><option>Notebook Basic 15</option></datalist><p className="text-xs text-[#556b82]">Gunakan komponen autocomplete khusus jika membutuhkan popup dan action yang lebih kompleks.</p></div></Panel>
      </div>
    </section>}

    {visible("selection", "Checkbox Radio Switch") && <section id="selection" className="space-y-3">
      <SectionTitle title="Checkbox, Radio & Switch" desc="State normal, required, warning, error, information, dan disabled." />
      <div className="grid gap-5 md:grid-cols-3">
        <Panel title="Checkbox"><div className="flex flex-col gap-2.5">{["Option a","Option b","Option c","Required option"].map((x,i)=><label key={x} className="flex min-h-7 items-center gap-2"><input type="checkbox" defaultChecked={i===0||i===2} className="h-4 w-4 accent-[#0070f2]" />{x}{i===3&&<b className="text-[#b0006d]">*</b>}</label>)}<label className="flex items-center gap-2 opacity-50"><input type="checkbox" disabled className="h-4 w-4" />Option disabled</label><label className="flex items-center gap-2 text-[#b95100]"><input type="checkbox" className="h-4 w-4 accent-[#e76500]" />Warning</label><label className="flex items-center gap-2 text-[#aa0808]"><input type="checkbox" className="h-4 w-4 accent-[#d20a0a]" />Error</label></div></Panel>
        <Panel title="Radio"><div className="flex flex-col gap-3">{["Opsi 1","Opsi 2","Opsi 3","Opsi 4 (disabled)"].map((x,i)=><label key={x} className={cx("flex items-center gap-2",i===3&&"opacity-40")}><input type="radio" name="kit-radio" defaultChecked={i===0} disabled={i===3} className="h-4 w-4 accent-[#0070f2]" />{x}</label>)}</div></Panel>
        <Panel title="Switch"><div className="space-y-5">{["Save","Delete","Share"].map((x,i)=><label key={x} className="flex items-center gap-4"><span className="w-14 text-[#556b82]">{x}:</span><button type="button" role="switch" aria-checked={i===0?switchOn:undefined} onClick={() => i===0&&setSwitchOn(v=>!v)} disabled={i===2} className={cx("relative h-6 w-12 rounded-full border transition",i===0&&switchOn?"border-[#0064d9] bg-[#0064d9]":"border-[#556b82] bg-white",i===2&&"opacity-40")}><span className={cx("absolute top-[3px] h-4 w-4 rounded-full transition",i===0&&switchOn?"left-[27px] bg-white":"left-[3px] bg-[#556b82]")} /></button></label>)}</div></Panel>
      </div>
    </section>}

    {visible("form", "Form") && <section id="form" className="space-y-3">
      <SectionTitle title="Form" desc="SimpleForm dengan label di kiri dan field di kanan." />
      <Panel><form className="max-w-3xl space-y-3" onSubmit={e=>{e.preventDefault();notify("Form disimpan");}}><div className="grid gap-1 md:grid-cols-[12rem_1fr] md:items-center"><label className="text-sm text-[#556b82] md:text-right md:pr-4">Nama <b className="text-[#b0006d]">*</b></label><input required placeholder="Nama lengkap" className="h-9 rounded-lg border border-[#556b82] px-3 outline-none focus:ring-2 focus:ring-[#0032a5]" /></div><div className="grid gap-1 md:grid-cols-[12rem_1fr] md:items-center"><label className="text-sm text-[#556b82] md:text-right md:pr-4">Email</label><input type="email" placeholder="nama@domain.com" className="h-9 rounded-lg border border-[#556b82] px-3 outline-none focus:ring-2 focus:ring-[#0032a5]" /></div><div className="grid gap-1 md:grid-cols-[12rem_1fr] md:items-center"><label className="text-sm text-[#556b82] md:text-right md:pr-4">Status</label><select className="h-9 rounded-lg border border-[#556b82] px-3"><option>Aktif</option><option>Nonaktif</option></select></div><div className="grid gap-1 md:grid-cols-[12rem_1fr]"><span className="text-sm text-[#556b82] md:text-right md:pr-4">Clearing with Customer:</span><div className="flex flex-col gap-2"><label><input type="checkbox" className="mr-2 accent-[#0070f2]" />Option</label><label><input type="checkbox" defaultChecked className="mr-2 accent-[#0070f2]" />Option 2</label><label><input type="checkbox" className="mr-2 accent-[#0070f2]" />Option 3</label></div></div><div className="grid md:grid-cols-[12rem_1fr]"><span /><div className="flex gap-2 pt-2"><Button variant="primary" type="submit">Simpan</Button><Button type="reset">Batal</Button></div></div></form></Panel>
    </section>}

    {visible("feedback", "Message Status Badge Progress") && <section id="feedback" className="space-y-3">
      <SectionTitle title="Message & Status" desc="MessageStrip, Badge, ObjectStatus, dan ProgressIndicator." />
      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Message Strip"><div className="space-y-3">
          {showInfo&&<Message tone="info" onClose={()=>setShowInfo(false)}>Informasi: data terakhir diperbarui 5 menit lalu.</Message>}
          {showSuccess&&<Message tone="success" onClose={()=>setShowSuccess(false)}>Berhasil: perubahan sudah disimpan.</Message>}
          <Message tone="warning">Peringatan: kuota hampir habis.</Message><Message tone="error">Error: gagal terhubung ke server.</Message>
        </div></Panel>
        <Panel title="Badge, Status & Progress"><div className="space-y-4"><div className="flex flex-wrap gap-2"><Badge tone="success">Received</Badge><Badge tone="warning">Pending</Badge><Badge tone="error">Overdue</Badge><Badge tone="info">Info</Badge><Badge tone="neutral">Neutral</Badge></div><div className="flex flex-wrap gap-6"><span className="text-[#b95100]">Pending</span><span className="text-[#256f3a]">Received</span><span className="text-[#aa0808]">Overdue</span><span className="text-[#0064d9]">Info</span></div><Progress label="Upload" value={65}/><Progress label="Selesai" value={100} color="#36a41d"/><Progress label="Gagal" value={30} color="#d20a0a"/></div></Panel>
      </div>
    </section>}

    {visible("navigation", "Tabs Menu Breadcrumb Pagination") && <section id="navigation" className="space-y-3">
      <SectionTitle title="Tabs, Menu, Breadcrumb & Pagination" desc="Navigasi standar aplikasi." />
      <Panel><div className="flex gap-2 overflow-x-auto border-b border-[#d9d9d9]">{["Info","Attachments (3)","Notes (12)","People"].map(t=><button key={t} onClick={()=>setActiveTab(t)} className={cx("relative h-11 whitespace-nowrap px-3 font-semibold hover:bg-[#eaecee]",activeTab===t?"text-[#0064d9] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t after:bg-[#0064d9]":"text-[#1d2d3e]")}>{t}</button>)}</div><div className="bg-[#f5f6f7] p-4">Konten tab <b>{activeTab}</b>.</div></Panel>
      <div className="grid gap-5 md:grid-cols-3">
        <Panel title="Menu"><div className="relative min-h-40"><Button onClick={()=>setMenuOpen(v=>!v)}>Open Menu <Icon name="chevron-down" /></Button>{menuOpen&&<div className="absolute left-0 top-12 z-20 min-w-56 rounded-xl border border-[#89919a] bg-white p-1 shadow-xl">{["Hide Existing Sites","Simulate Visitor Traffic","Create New Site","Export Map"].map((x,i)=><button key={x} onClick={()=>{setMenuOpen(false);notify(x);}} className={cx("block h-10 w-full rounded-lg px-3 text-left hover:bg-[#eaecee]",i===3&&"mt-1 border-t border-[#e5e5e5]")}>{x}</button>)}</div>}</div></Panel>
        <Panel title="Breadcrumb"><nav className="flex flex-wrap items-center gap-2 text-sm"><a href="#" className="text-[#0064d9] hover:underline">Home</a><Icon name="chevron-right" className="h-3 w-3 text-[#758ca4]"/><a href="#" className="text-[#0064d9] hover:underline">Products</a><Icon name="chevron-right" className="h-3 w-3 text-[#758ca4]"/><b>Notebook Basic 15</b></nav></Panel>
        <Panel title="Pagination"><div className="flex flex-wrap items-center gap-1"><Button size="sm" disabled={page===1} onClick={()=>setPage(p=>Math.max(1,p-1))}>‹</Button>{Array.from({length:8},(_,i)=>i+1).map(n=><Button key={n} size="sm" variant={page===n?"primary":"default"} className="w-8 px-0" onClick={()=>setPage(n)}>{n}</Button>)}<Button size="sm" disabled={page===8} onClick={()=>setPage(p=>Math.min(8,p+1))}>›</Button></div></Panel>
      </div>
    </section>}

    {visible("overlay", "Dialog Toast") && <section id="overlay" className="space-y-3">
      <SectionTitle title="Dialog & Toast" desc="Dialog modal, konfirmasi, dan MessageToast." />
      <Panel><div className="flex flex-wrap gap-3"><Button variant="primary" onClick={()=>setDialog("form")}>Buka Dialog</Button><Button variant="reject" onClick={()=>setDialog("confirm")}>Dialog Konfirmasi</Button><Button onClick={()=>notify("Data berhasil disimpan")}>Tampilkan Toast</Button></div></Panel>
      {dialog&&<div role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setDialog(null);}} className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d141e]/50 p-4"><div role="dialog" aria-modal="true" className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="px-4 pb-2 pt-4 text-base font-bold">{dialog==="form"?"Tambah Customer":<span className="flex items-center gap-2 text-[#aa0808]"><Icon name="error"/>Hapus data?</span>}</div><div className="space-y-3 px-4 py-3">{dialog==="form"?<><Field label="Nama" required placeholder="Nama customer"/><SelectField label="Payment"><option>Received</option><option>Pending</option><option>Overdue</option></SelectField></>:"Data yang dihapus tidak dapat dikembalikan."}</div><div className="flex justify-end gap-2 border-t border-[#e5e5e5] px-4 py-3"><Button variant={dialog==="confirm"?"reject":"primary"} onClick={()=>{setDialog(null);notify(dialog==="form"?"Customer ditambahkan":"Data dihapus");}}>{dialog==="confirm"?"Hapus":"Simpan"}</Button><Button onClick={()=>setDialog(null)}>Batal</Button></div></div></div>}
    </section>}

    {visible("containers", "Panel Card List") && <section id="containers" className="space-y-3">
      <SectionTitle title="Panel, Card & List" desc="Container konten dan daftar dengan seleksi." />
      <div className="grid gap-5 md:grid-cols-3">
        <Panel title={<>Panel <span className="ml-auto"><Button variant="ghost" size="sm" aria-label="Lainnya"><Icon name="more"/></Button></span></>}><p className="text-[#556b82]">Isi panel. Header memiliki garis bawah tegas sesuai gaya SAP.</p></Panel>
        <Panel><div className="text-xs uppercase tracking-wide text-[#556b82]">Revenue</div><div className="mt-1 text-3xl font-bold">€ 128.400</div><div className="mt-1 text-[#256f3a]">▲ 12% dari bulan lalu</div><div className="mt-4"><Progress value={72}/></div><div className="mt-4 flex gap-2"><Button size="sm" variant="primary">Detail</Button><Button size="sm">Ekspor</Button></div></Panel>
        <div className="overflow-hidden rounded-xl bg-white shadow-[0_0_0_1px_rgba(133,153,171,.2),0_2px_4px_rgba(13,20,30,.08)]"><div className="flex min-h-11 items-center border-b border-[#89919a] px-4 font-bold">List</div>{[["GE","Goerge","33453","Pending","warning"],["JA","Jack","38791","Pending","warning"],["JO","John","19783","Received","success"],["RO","Roney","88921","Overdue","error"]].map(([initial,name,id,status,tone])=><button key={id} onClick={()=>setListSelected(id)} className={cx("flex min-h-14 w-full items-center gap-3 border-b border-[#e5e5e5] px-4 text-left last:border-0 hover:bg-[#eaecee]",listSelected===id&&"bg-[#ebf8ff] shadow-[inset_4px_0_0_#0070f2]")}><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#d1efff] text-xs font-bold text-[#0057d2]">{initial}</span><span className="min-w-0 flex-1"><b className="block">{name}</b><small className="text-[#556b82]">{id}</small></span><Badge tone={tone as "warning"|"success"|"error"}>{status}</Badge></button>)}</div>
      </div>
    </section>}

    {visible("data", "Table") && <section id="data" className="space-y-3">
      <SectionTitle title="Table" desc="Tabel dengan toolbar, pencarian, filter, sort, dan multi-select." />
      <div className="overflow-hidden rounded-xl border border-[#89919a] bg-white">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#89919a] p-2"><h3 className="mr-auto text-base font-bold">Customers</h3><div className="relative min-w-44 flex-1 sm:max-w-60"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search customer..." className="h-8 w-full rounded border border-[#556b82] pl-2 pr-8 outline-none focus:ring-2 focus:ring-[#0070f2]"/><Icon name="search" className="absolute right-2 top-2 h-4 w-4 text-[#556b82]"/></div><select value={filter} onChange={e=>setFilter(e.target.value)} className="h-8 rounded border border-[#556b82] px-2"><option value="All">All Payments</option><option>Received</option><option>Pending</option><option>Overdue</option></select><select value={sort} onChange={e=>setSort(e.target.value)} className="h-8 rounded border border-[#556b82] px-2"><option value="nameAsc">Name: A - Z</option><option value="nameDesc">Name: Z - A</option><option value="amountAsc">Amount: Low - High</option><option value="amountDesc">Amount: High - Low</option></select><button onClick={()=>{setQuery("");setFilter("All");setSort("nameAsc");setSelected([]);notify("Data dimuat ulang");}} title="Refresh" className="flex h-8 w-8 items-center justify-center rounded text-[#0070f2] hover:bg-[#ebf8ff]"><Icon name="refresh"/></button></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[680px] border-collapse text-left text-sm"><thead><tr className="h-9 border-b border-[#89919a] bg-white"><th className="w-10 px-3"><input type="checkbox" checked={rows.length>0&&rows.every(r=>selected.includes(r.id))} ref={el=>{if(el)el.indeterminate=rows.some(r=>selected.includes(r.id))&&!rows.every(r=>selected.includes(r.id));}} onChange={e=>setSelected(e.target.checked?rows.map(r=>r.id):[])} aria-label="Pilih semua" className="accent-[#0070f2]"/></th>{["Customer Name","Product ID","Last Purchase","Payment","Amount"].map(h=><th key={h} className="border-r border-[#d9d9d9] px-3 font-semibold last:border-r-0">{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className={cx("h-9 border-b border-[#d9d9d9] hover:bg-[#f5f6f7]",selected.includes(r.id)&&"bg-[#ebf8ff]")}><td className="px-3"><input type="checkbox" checked={selected.includes(r.id)} onChange={e=>setSelected(s=>e.target.checked?[...s,r.id]:s.filter(x=>x!==r.id))} className="accent-[#0070f2]"/></td><td className="px-3">{r.name}</td><td className="px-3">{r.id}</td><td className="px-3">{r.date}</td><td className="px-3"><span className={r.payment==="Received"?"text-[#256f3a]":r.payment==="Pending"?"text-[#b95100]":"text-[#aa0808]"}>{r.payment}</span></td><td className="px-3"><b>{r.amount}</b> EUR</td></tr>)}{rows.length===0&&<tr><td colSpan={6} className="p-10 text-center text-[#556b82]">Tidak ada data.</td></tr>}</tbody></table></div>
        <div className="flex items-center justify-between gap-3 border-t border-[#d9d9d9] px-3 py-2 text-xs text-[#556b82]"><span>{rows.length} data · {selected.length} dipilih</span><span>Selected rows: {selected.length}</span></div>
      </div>
    </section>}

    <div className="border-t border-[#d9d9d9] pt-4 text-xs text-[#556b82]">UI Kit - SAP Fiori Horizon inspired · React + Tailwind CSS</div>
    {toast&&<div role="status" className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-lg bg-white px-4 py-2.5 shadow-[0_0_0_1px_rgba(133,153,171,.3),0_8px_24px_rgba(13,20,30,.25)]">{toast}</div>}
  </div>;
}

function SectionTitle({ title, desc }: { title: string; desc: string }) {
  return <div><h2 className="text-2xl font-bold">{title}</h2><p className="mt-1 text-sm text-[#556b82]">{desc}</p></div>;
}

function Message({ tone, children, onClose }: { tone: "info"|"success"|"warning"|"error"; children: React.ReactNode; onClose?: () => void }) {
  const styles = {
    info: "border-[#a5d7fe] bg-[#e1f4ff] text-[#02507a]",
    success: "border-[#c2e08c] bg-[#f5fae5] text-[#256f3a]",
    warning: "border-[#fcdc6f] bg-[#fff8d6] text-[#b95100]",
    error: "border-[#ffc2e0] bg-[#ffeaf4] text-[#aa0808]",
  };
  const icons = { info: "info", success: "check", warning: "warning", error: "error" } as const;
  return <div className={cx("flex items-start gap-2 rounded-lg border p-2 leading-5",styles[tone])}><Icon name={icons[tone]} className="mt-0.5 h-4 w-4"/><span className="flex-1">{children}</span>{onClose&&<button onClick={onClose} aria-label="Tutup" className="rounded p-0.5 hover:bg-black/10"><Icon name="close"/></button>}</div>;
}

function Progress({ label, value, color = "#0070f2" }: { label?: string; value: number; color?: string }) {
  return <div>{label&&<div className="mb-1 flex justify-between text-xs text-[#556b82]"><span>{label}</span><span>{value}%</span></div>}<div className="h-2 overflow-hidden rounded-full bg-[#e5e5e5]"><div className="h-full rounded-full" style={{width:`${Math.max(0,Math.min(100,value))}%`,backgroundColor:color}}/></div></div>;
}
