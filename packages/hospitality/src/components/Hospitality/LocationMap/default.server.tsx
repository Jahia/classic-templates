import {
  AddResources,
  buildModuleFileUrl,
  jahiaComponent,
} from "@jahia/javascript-modules-library";
import { EditNote } from "../../../lib/EditNote.js";
import { addressLines } from "../../../lib/format.js";
import { Heading, useHeadingLevel } from "../../../lib/Heading.js";
import { toPropertyRef } from "../../../lib/hospitality.js";
import { RAW, useT } from "../../../lib/i18n.js";
import { languageTag } from "../../../lib/locale.js";
import { OSM, osmPageUrl, toPosition, toZoom } from "../../../lib/osm.js";
import { readNumber, readReference, readString } from "../../../lib/props.js";
import { Section } from "../../../lib/Section.js";
import { Styles } from "../../../lib/Styles.js";
import classes from "./map.module.css";
import type { Props } from "./types.js";

/**
 * Where a property is: its name and address, the directions written on the block, a link to its
 * position on OpenStreetMap and a "Show the map" button. The tile server receives nothing until a
 * visitor presses the button: static/js/location-map.js then loads Leaflet from the module and draws
 * the map with a pin. Without coordinates the block shows the address only; without a property it
 * shows nothing live.
 */
jahiaComponent(
  { componentType: "view", nodeType: "cths:locationMap", displayName: "Location map" },
  (props: Props, { currentNode, currentResource, renderContext }) => {
    const t = useT();
    const level = useHeadingLevel(currentNode);
    const isEdit = renderContext.isEditMode();
    const language = languageTag(currentResource.getLocale());
    const target = readReference(currentNode, "property");
    const property = target && toPropertyRef(target, renderContext);
    const title = props["jcr:title"];
    const id = `cths-map-${currentNode.getIdentifier()}`;
    if (!property?.title) {
      if (!isEdit) return null;
      return (
        <Section surface={props.ctplSurface} testId="cths-location-map">
          <div className="ctpl-container">
            <EditNote testId="cths-map-no-property">{t("map.noProperty")}</EditNote>
          </div>
        </Section>
      );
    }
    const node = property.node;
    const address = addressLines(
      {
        streetAddress: readString(node, "streetAddress"),
        postalCode: readString(node, "postalCode"),
        locality: readString(node, "locality"),
        addressRegion: readString(node, "addressRegion"),
        country: readString(node, "country"),
      },
      language,
    );
    const position = toPosition(readNumber(node, "latitude"), readNumber(node, "longitude"));
    const zoom = toZoom(props.zoom);
    const name = property.title;
    return (
      <Section
        surface={props.ctplSurface}
        testId="cths-location-map"
        labelledBy={title ? `${id}-title` : undefined}
      >
        <Styles />
        <div className={`ctpl-container ${classes.layout}`}>
          {title && (
            <Heading level={level} id={`${id}-title`} className={classes.title}>
              {title}
            </Heading>
          )}
          <div className={classes.details}>
            <p className={classes.name}>{name}</p>
            {address.length > 0 && (
              <address className={classes.address}>{address.join(", ")}</address>
            )}
            {props.directions && <p className={classes.directions}>{props.directions}</p>}
            {!position && <EditNote testId="cths-map-no-position">{t("map.noPosition")}</EditNote>}
          </div>
          {position && (
            <div
              className={classes.map}
              data-cths-map=""
              data-lat={position.latitude}
              data-lon={position.longitude}
              data-zoom={zoom}
              data-max-zoom={OSM.maxZoom}
              data-tiles={OSM.tiles}
              data-copyright={OSM.copyright}
              data-attribution={t("map.attribution")}
              data-name={name}
              data-error={t("map.error")}
              data-pin={classes.pin}
              data-leaflet-js={buildModuleFileUrl("static/vendor/leaflet/leaflet.js")}
              data-leaflet-css={buildModuleFileUrl("static/vendor/leaflet/leaflet.css")}
            >
              <div className={classes.actions}>
                <button
                  type="button"
                  className={classes.show}
                  hidden={!isEdit}
                  data-cths-map-show=""
                >
                  {t("map.show")}
                </button>
                <a href={osmPageUrl(position, zoom)} className={classes.open}>
                  {t("map.open")}
                </a>
              </div>
              <p className={classes.source}>{t("map.source")}</p>
              <p className={classes.error} role="alert" data-cths-map-error="" />
              <section
                className={classes.canvas}
                aria-label={t("map.label", { name, ...RAW })}
                data-cths-map-canvas=""
                hidden
              />
              <EditNote level="info" testId="cths-map-on-click">
                {t("map.onClick")}
              </EditNote>
            </div>
          )}
        </div>
        {!isEdit && position && (
          <AddResources
            type="javascript"
            resources={buildModuleFileUrl("static/js/location-map.js")}
            key="cths-location-map"
          />
        )}
      </Section>
    );
  },
);
