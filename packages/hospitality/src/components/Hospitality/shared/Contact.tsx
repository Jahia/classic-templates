/** The number as a tel: target: digits and a leading plus only. */
export const telHref = (phone: string) => `tel:${phone.replaceAll(/[^+\d]/g, "")}`;

export const Phone = ({ value }: { value?: string }) =>
  value ? <a href={telHref(value)}>{value}</a> : null;

export const Email = ({ value }: { value?: string }) =>
  value ? <a href={`mailto:${value}`}>{value}</a> : null;
