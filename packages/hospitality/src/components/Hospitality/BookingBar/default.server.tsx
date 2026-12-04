import {
  AddResources,
  buildModuleFileUrl,
  jahiaComponent,
} from "@jahia/javascript-modules-library";
import { EditNote } from "../../../lib/EditNote.js";
import { Heading, useHeadingLevel } from "../../../lib/Heading.js";
import { readReferences, toPropertyRef } from "../../../lib/hospitality.js";
import { useT } from "../../../lib/i18n.js";
import { innerLevel } from "../../../lib/level.js";
import { resolveLink } from "../../../lib/resolveLink.js";
import { Section } from "../../../lib/Section.js";
import { Styles } from "../../../lib/Styles.js";
import classes from "./booking.module.css";

interface Props {
  "jcr:title"?: string;
  "checkInParam"?: string;
  "checkOutParam"?: string;
  "guestsParam"?: string;
  "dateFormat"?: "iso" | "dmySlash" | "mdySlash";
  "ctplSurface"?: "default" | "sunken" | "accent";
}

const FORMATS = new Set(["iso", "dmySlash", "mdySlash"]);

/**
 * A booking bar: the properties chosen that have a booking link (their call to action), in the
 * editor's order. The server renders them as a list of "book directly" links, which is what
 * visitors without JavaScript and editors get; static/js/booking-bar.js swaps it for the form
 * (property, arrival, departure, guests), checks the dates and goes to the chosen property's booking
 * link with the dates in the parameters and the format its booking engine reads. Nothing live
 * when no property has a booking link.
 */
jahiaComponent(
  { componentType: "view", nodeType: "cths:bookingBar", displayName: "Booking bar" },
  (props: Props, { currentNode, renderContext }) => {
    const t = useT();
    const level = useHeadingLevel(currentNode);
    const isEdit = renderContext.isEditMode();
    const options = readReferences(currentNode, "properties")
      .map((node) => ({
        property: toPropertyRef(node, renderContext),
        link: resolveLink(node).link,
      }))
      .filter((option) => option.property.title && option.link)
      .map((option) => ({
        id: option.property.node.getIdentifier(),
        title: option.property.title as string,
        href: option.link?.href as string,
      }));
    if (options.length === 0 && !isEdit) return null;
    const title = props["jcr:title"];
    const id = `cths-booking-${currentNode.getIdentifier()}`;
    const linksLevel = innerLevel(level, Boolean(title));
    const format = props.dateFormat && FORMATS.has(props.dateFormat) ? props.dateFormat : "iso";
    return (
      <Section
        surface={props.ctplSurface}
        testId="cths-booking-bar"
        labelledBy={title ? `${id}-title` : undefined}
      >
        <Styles />
        <div className="ctpl-container" data-cths-booking="">
          {title && (
            <Heading level={level} id={`${id}-title`}>
              {title}
            </Heading>
          )}
          {options.length === 0 && (
            <EditNote level="hidden" testId="cths-booking-no-links">
              {t("booking.noLinks")}
            </EditNote>
          )}
          {options.length > 0 && (
            <div data-cths-booking-links="">
              <Heading level={linksLevel} className={classes.linksTitle}>
                {t("booking.links")}
              </Heading>
              <ul className={classes.links}>
                {options.map((option) => (
                  <li key={option.id}>
                    <a href={option.href}>{option.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {options.length > 0 && (
            <form
              className={classes.form}
              hidden
              noValidate
              aria-label={title ? undefined : t("booking.submit")}
              aria-labelledby={title ? `${id}-title` : undefined}
              data-cths-booking-form=""
              data-checkin={props.checkInParam ?? ""}
              data-checkout={props.checkOutParam ?? ""}
              data-guests={props.guestsParam ?? ""}
              data-format={format}
              data-msg-property={t("booking.noProperty")}
              data-msg-order={t("booking.dateOrder")}
            >
              <p className={classes.field}>
                <label htmlFor={`${id}-property`}>{t("booking.property")}</label>
                <select id={`${id}-property`} name="property" required>
                  {options.length > 1 && <option value="">{t("booking.choose")}</option>}
                  {options.map((option) => (
                    <option key={option.id} value={option.href}>
                      {option.title}
                    </option>
                  ))}
                </select>
              </p>
              {props.checkInParam && (
                <p className={classes.field}>
                  <label htmlFor={`${id}-in`}>{t("booking.checkIn")}</label>
                  <input id={`${id}-in`} name="checkIn" type="date" />
                </p>
              )}
              {props.checkOutParam && (
                <p className={classes.field}>
                  <label htmlFor={`${id}-out`}>{t("booking.checkOut")}</label>
                  <input id={`${id}-out`} name="checkOut" type="date" />
                </p>
              )}
              {props.guestsParam && (
                <p className={classes.field}>
                  <label htmlFor={`${id}-guests`}>{t("booking.guests")}</label>
                  <input
                    id={`${id}-guests`}
                    name="guests"
                    type="number"
                    min={1}
                    max={99}
                    defaultValue={2}
                    inputMode="numeric"
                  />
                </p>
              )}
              <p className={classes.field}>
                <button type="submit" className={classes.submit}>
                  {t("booking.submit")}
                </button>
              </p>
              <p className={classes.error} role="alert" data-cths-booking-error="" />
            </form>
          )}
        </div>
        {!isEdit && options.length > 0 && (
          <AddResources
            type="javascript"
            resources={buildModuleFileUrl("static/js/booking-bar.js")}
            key="cths-booking-bar"
          />
        )}
      </Section>
    );
  },
);
