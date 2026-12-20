export function Panel({
  title,
  headerRight,
  children,
  className = "",
}: {
  title?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`panel ${className}`}>
      {title && (
        <div className="panel-h justify-between">
          <span>{title}</span>
          {headerRight}
        </div>
      )}
      <div className="panel-b">{children}</div>
    </div>
  );
}

export function ListItem({
  selected,
  onClick,
  children,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={`li ${selected ? "sel" : ""}`} onClick={onClick}>
      {children}
    </div>
  );
}

export function Avatar({ initials, title }: { initials: string; title?: string }) {
  return (
    <span className="avatar" title={title}>
      {initials}
    </span>
  );
}
