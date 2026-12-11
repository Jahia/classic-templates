import type { ReactNode } from "react";

export interface Fact {
  key: string;
  label: string;
  value?: ReactNode;
}

export const Facts = ({ facts, className }: { facts: Fact[]; className: string }) => {
  const shown = facts.filter(
    (fact) =>
      fact.value !== undefined && fact.value !== null && fact.value !== false && fact.value !== "",
  );
  if (shown.length === 0) return null;
  return (
    <dl className={className}>
      {shown.map((fact) => (
        <div key={fact.key}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
};
