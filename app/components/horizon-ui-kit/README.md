# Horizon UI Kit (React Router / Remix + Tailwind)

Komponen UI Kit bergaya SAP Fiori Horizon (khusus konten, tanpa layout shell/sidebar).

## Cara Pakai di Page / Route

1. Ekstrak folder `horizon-ui-kit` ke dalam `app/components/horizon-ui-kit`.
2. Di file route React Router / Remix (mis. `app/routes/ui-kit.tsx`), cukup import:

```tsx
import { UiKitShowcase } from "~/components/horizon-ui-kit";

export default function UiKitPage() {
  return <UiKitShowcase />;
}
```

Atau import komponen satuan sesuai kebutuhan:

```tsx
import { Button, Input, ComboBox, DataTable, Panel } from "~/components/horizon-ui-kit";
```
