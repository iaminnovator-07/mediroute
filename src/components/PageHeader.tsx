export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <div>
        {eyebrow && (
          <div className="text-xs tracking-[0.3em] uppercase text-electric mb-2">{eyebrow}</div>
        )}
        <h1 className="font-display text-3xl md:text-4xl font-bold text-white">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-white/60">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
