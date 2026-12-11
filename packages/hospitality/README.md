# classic-hospitality

The **classic-hospitality** module (`org.jahia.modules.javascript:classic-hospitality`), one of the
packages of this repository, released at the same version as the template set. Back to the
[repository README](../../README.md).

Hotel, resort and mall content for Jahia sites built on the
[classic-templates](../template-set/README.md) template set: properties, room types, offers with a
sale period and a period of use, restaurants and spas with their opening hours, function rooms with
a capacity chart, a mall's store directory and a booking bar. Every fact is a structured field, so
the page and its schema.org entity (Hotel, HotelRoom, Offer, Restaurant, MeetingRoom, Store) say the
same thing. The labels built into the views come in English, French and Malay (`ms`); editor labels
and tooltips are English and French.

The module has no page template: its content renders inside classic-templates pages and follows the
site's classic-templates theme through its design tokens.

## Requirements

- Jahia 8.2.1 or later with `javascript-modules-engine` 1.3 or later.
- **classic-templates**, installed and used by the site (declared module dependency). Install the
  two modules at the same version.

## Installation

Install `classic-hospitality-<version>.tgz` in Jahia (Administration > Modules), or build it with
`yarn build`, then enable **classic-hospitality** on a site that uses the classic-templates template
set (Site settings > Modules, or the provisioning API: `- enable: "classic-hospitality"` with
`site: "<siteKey>"`).

## Content types

| Type                                    | What it is                                                                                                                                                    | Where it goes                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Property (`cths:property`)              | A hotel, resort, serviced residence, golf resort, mall or venue: address, coordinates, stars, rooms, check-in and check-out, contact, amenities, booking link | A content folder. Own page; cards and rows in content lists          |
| Amenity (`cths:amenity`)                | One amenity ("Free Wi-Fi"), picked by properties and rooms from a shared list                                                                                 | A content folder                                                     |
| Room type (`cths:roomType`)             | A room of a property: size, beds, view, occupancy, "from" price, amenities, gallery, booking link                                                             | A content folder. Own page; cards and rows in content lists          |
| Offer (`cths:offer`)                    | A promotion: kind, price, the properties and outlet it applies to, its sale period and its period of use, terms                                               | A content folder. Own page; cards in offer lists                     |
| Offer list (`cths:offerList`)           | The offers on sale today under a folder, of a kind and a property, sorted                                                                                     | A page area, a column, a tab, a free zone                            |
| Outlet (`cths:outlet`)                  | A restaurant, cafe, bar, lounge or spa: cuisine, location, contact, services with their opening hours                                                         | A content folder. Own page; cards in content lists                   |
| Service hours (`cths:serviceHours`)     | One service of an outlet ("Breakfast"): days, opening and closing times                                                                                       | Under its outlet, in jContent                                        |
| Function room (`cths:functionRoom`)     | A meeting or event room: area, dimensions, location, capacity for each seating layout                                                                         | A content folder. Cards in content lists, rows of the capacity chart |
| Capacity chart (`cths:capacityChart`)   | The function rooms under a folder in one table, one column per layout offered                                                                                 | A page area, a column, a tab, a free zone                            |
| Store (`cths:store`)                    | A shop of a mall: logo, floor, lot, hours, telephone, website; its sector is a Jahia category                                                                 | A content folder. Cards in the store directory and content lists     |
| Store directory (`cths:storeDirectory`) | Every store under a folder, A to Z, with sector, floor and name filters                                                                                       | A page area, a column, a tab, a free zone                            |
| Booking bar (`cths:bookingBar`)         | Property, arrival, departure and guests, sent to the property's booking link with the parameter names and date format its engine reads                        | A page area, a column, a tab, a free zone                            |
| Location map (`cths:locationMap`)       | A property's address, how to get there and a map pinning its position, loaded from OpenStreetMap when the visitor asks for it                                 | A page area, a column, a tab, a free zone                            |

### Offers

An offer has two periods. The **sale** (On sale from, On sale until) is when it is listed and can
be bought; the **validity** (Valid from, Valid until) is when it can be used, so a buffet can be sold in
December for February. Offer lists show an offer during its sale only, and never once its validity
is over; the offer's own page stays reachable and says "This offer has ended." or "This offer is not
on sale yet." Offer views and lists are cached for an hour at most, so an offer enters and leaves
the lists on its own. In edit mode a list says how many offers it found and why it left the others
out, and an offer says when visitors stop or start seeing it.

### Opening hours

Add the services of an outlet in jContent, under the outlet: a name, the days it runs (none ticked
means every day) and the opening and closing times (24-hour `HH:MM`). The outlet's page lists them
in the visitor's language ("Monday to Friday: 12:00 PM to 2:30 PM") and writes them as structured
opening hours in its JSON-LD. **Note on opening hours** holds what the services cannot say ("Closed
for lunch on public holidays").

### Function rooms

A function room has a capacity for each seating layout it offers: theatre, classroom, banquet,
cluster (tables in small groups, for workshops), reception (standing), boardroom, hollow square and
U-shape. Leave a layout empty when the room is not offered that way. The card shows the largest
capacity ("Up to 800 guests"); the capacity chart has a column for each layout at least one of its
rooms offers, and shows the area and dimensions columns only when at least one room has them.

### Store directory

The server renders every store, so visitors without JavaScript, search engines and AI crawlers read
the whole directory. A small script (`static/js/store-directory.js`) then reveals the filters
(sector, floor, name), hides the stores that do not match and announces how many are left. Sectors
are the stores' Jahia categories (Categories in the store's options).

### Booking bar

Pick the properties the bar offers; each needs its booking link (its call to action). Name the
parameters the booking engine expects for the arrival, the departure and the number of guests (an
empty name means the field is not asked) and the date format it reads. Without JavaScript the bar is
a list of "Book directly" links; with it, a form that checks the departure comes after the arrival
and opens the booking link with the dates added.

### Location map

Pick the property; the block shows its name and address, the **Directions** written on the block
and a link to its position on OpenStreetMap. The map pins the property's **Latitude** and
**Longitude**: fill them on the property (from openstreetmap.org, right-click > Show address, or a
geocoder), or visitors see the address only and Page Builder says what is missing. **Zoom** sets
how close the map opens (16: the streets around).

Nothing is requested from OpenStreetMap before the visitor presses **Show the map**: the page then
loads Leaflet from the module (copied from npm at build time, never from a CDN) and the map tiles
from `tile.openstreetmap.org`, with the required attribution. A site with a Content-Security-Policy
allows that host in `img-src`, and its `Referrer-Policy` must not be `no-referrer` (the tile
server refuses requests without a referrer). OpenStreetMap's tile server is for light use: for
heavy traffic, change the tile address in `src/lib/osm.ts` to a provider you have an agreement
with.

## Development

Gates and decisions: [`.agents/context/hospitality.md`](../../.agents/context/hospitality.md). Test
site: `python3 scripts/seed-hospitality-test-site.py` from the repository root (site `cths-test`,
fictional content).
