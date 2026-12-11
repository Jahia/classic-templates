import { useT } from "../../../lib/i18n.js";
import classes from "./page.module.css";

export const Amenities = ({ names, id }: { names: string[]; id: string }) => {
  const t = useT();
  if (names.length === 0) return null;
  return (
    <section className={classes.block} aria-labelledby={id}>
      <h2 id={id}>{t("amenities")}</h2>
      <ul className={classes.amenities} data-testid="cths-amenities">
        {names.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </section>
  );
};
