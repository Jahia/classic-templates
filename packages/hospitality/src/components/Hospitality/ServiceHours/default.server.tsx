import { jahiaComponent } from "@jahia/javascript-modules-library";
import { Styles } from "../../../lib/Styles.js";
import { useDays, useTimes } from "../shared/Hours.js";
import page from "../shared/page.module.css";

interface Props {
  "jcr:title"?: string;
  "days"?: string[];
  "opens"?: string;
  "closes"?: string;
}

/**
 * One service of an outlet as editors see it under the outlet in Page Builder and jContent: name,
 * days and times. Visitors read the services through the outlet's own views, which list them all.
 */
jahiaComponent(
  { componentType: "view", nodeType: "cths:serviceHours", displayName: "Service hours" },
  (props: Props) => {
    const days = useDays();
    const times = useTimes();
    const when = [days(props.days ?? []), times(props.opens, props.closes)].filter(Boolean);
    return (
      <p className={page.service} data-testid="cths-service-hours">
        <Styles />
        {props["jcr:title"] && <strong>{props["jcr:title"]}</strong>} {when.join(", ")}
      </p>
    );
  },
);
