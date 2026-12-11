import type { OfferKind, OfferSort } from "../../../lib/select.js";
import type { ListProps } from "../shared/CardList.js";

/** Props of cths:offerList (cthsmix:listScope, cthsmix:listSize, section style, cta, kind, sort). */
export interface Props extends ListProps {
  kind?: OfferKind | "all";
  sort?: OfferSort;
}
