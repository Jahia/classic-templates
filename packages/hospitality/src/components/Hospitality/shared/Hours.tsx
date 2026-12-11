import { useServerContext } from "@jahia/javascript-modules-library";
import { dayRuns, formatTime, isoTime, weekdayName } from "../../../lib/format.js";
import type { Service } from "../../../lib/hospitality.js";
import { RAW, useT } from "../../../lib/i18n.js";
import { languageTag } from "../../../lib/locale.js";

/** "Monday to Friday, Sunday", or "Every day": the days a service runs, in the page's language. */
export const useDays = () => {
  const t = useT();
  const { currentResource } = useServerContext();
  const language = languageTag(currentResource.getLocale());
  return (days: string[]) => {
    const runs = dayRuns(days);
    if (runs.length === 1 && runs[0].from === "Mo" && runs[0].to === "Su") {
      return t("outlet.everyDay");
    }
    return runs
      .map((run) =>
        run.from === run.to
          ? weekdayName(run.from, language)
          : t("outlet.dayRange", {
              from: weekdayName(run.from, language),
              to: weekdayName(run.to, language),
              ...RAW,
            }),
      )
      .join(", ");
  };
};

/** "6:30 AM to 10:30 AM": the times of a service, or undefined when either is missing. */
export const useTimes = () => {
  const t = useT();
  const { currentResource } = useServerContext();
  const language = languageTag(currentResource.getLocale());
  return (opens?: string, closes?: string) =>
    isoTime(opens) && isoTime(closes)
      ? t("outlet.timeRange", {
          opens: formatTime(opens, language),
          closes: formatTime(closes, language),
          ...RAW,
        })
      : undefined;
};

/**
 * The services of an outlet as a description list: the service's name, then its days and times
 * (the outlet's JSON-LD carries them structured). Services without times are left out.
 */
export const Hours = ({ services, className }: { services: Service[]; className: string }) => {
  const days = useDays();
  const times = useTimes();
  const shown = services.filter((service) => times(service.opens, service.closes));
  if (shown.length === 0) return null;
  return (
    <dl className={className} data-testid="cths-hours">
      {shown.map((service) => (
        <div key={service.id}>
          <dt>{service.title || days(service.days)}</dt>
          <dd>
            {service.title && <span>{days(service.days)}: </span>}
            {times(service.opens, service.closes)}
          </dd>
        </div>
      ))}
    </dl>
  );
};
