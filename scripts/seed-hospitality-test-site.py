#!/usr/bin/env python3
"""Seeds a small test site for classic-hospitality on the classic-templates template set (EN + FR).

    python3 scripts/seed-hospitality-test-site.py [--site cths-test]

Every name, address and price below is fictional (Harbourlight, in the made-up town of Seri Bayu).
The script:
  - creates the site on the classic-templates template set when it does not exist, with EN and FR;
  - enables classic-hospitality on it;
  - uploads generated images (Pillow) to files/hospitality, with titles as alt text;
  - adds three store sectors as Jahia categories (systemsite, under "cths-test-sectors");
  - adds a content folder "hospitality" with: amenities, a hotel and a mall (properties), two room
    types, a restaurant with three services, four offers (one on sale for later use, one on sale
    now, one ended, one not on sale yet), three function rooms and five stores;
  - adds the pages "Stay" (booking bar, location map, offer list, room types and outlets as content lists),
    "Meetings" (capacity chart) and "Mall" (store directory);
  - publishes the site, its files and its categories in both languages.
Nodes that already exist are left alone, so the script can be run again. Link targets are set in
every language (they are i18n). One HTTP session is reused for every call (a fresh basic auth per
call exhausts the licence's authenticated-visitor cap).

Environment: JAHIA_URL (default http://localhost:8080), JAHIA_USER (default root:root1234).
"""
import argparse
import base64
import datetime
import http.cookiejar
import io
import json
import os
import sys
import time
import urllib.request

URL = os.environ.get("JAHIA_URL", "http://localhost:8080").rstrip("/")
USER = os.environ.get("JAHIA_USER", "root:root1234")
LANGS = ["en", "fr"]
SECTORS_ROOT = "/sites/systemsite/categories"
SECTORS_FOLDER = "cths-test-sectors"

_jar = http.cookiejar.CookieJar()
_http = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(_jar))
_auth = "Basic " + base64.b64encode(USER.encode()).decode()


def _request(path, data=None, headers=None):
    req = urllib.request.Request(URL + path, data=data, headers=headers or {})
    if not any(c.name == "JSESSIONID" for c in _jar):
        req.add_header("Authorization", _auth)
    with _http.open(req, timeout=120) as res:
        return res.read().decode()


def gql(query, variables=None):
    body = json.dumps({"query": query, "variables": variables or {}}).encode()
    out = json.loads(_request("/modules/graphql", body, {"Content-Type": "application/json", "Origin": URL}))
    if out.get("errors"):
        raise RuntimeError(json.dumps(out["errors"])[:800])
    return out["data"]


def provisioning(script):
    return _request("/modules/api/provisioning", script.encode(), {"Content-Type": "application/yaml"})


def exists(path):
    try:
        gql("query($p:String!){jcr{nodeByPath(path:$p){uuid}}}", {"p": path})
        return True
    except RuntimeError:
        return False


def uuid_at(path):
    return gql("query($p:String!){jcr{nodeByPath(path:$p){uuid}}}", {"p": path})["jcr"]["nodeByPath"]["uuid"]


def i18n(name, values):
    """Properties for an i18n field given as {lang: value}."""
    return [{"name": name, "value": v, "language": lang} for lang, v in values.items()]


def both(value):
    """The same value in every language."""
    return {lang: value for lang in LANGS}


def ref(name, path):
    return {"name": name, "type": "WEAKREFERENCE", "value": uuid_at(path)}


def refs(name, paths):
    return {"name": name, "type": "WEAKREFERENCE", "values": [uuid_at(p) for p in paths]}


def long(name, value):
    return {"name": name, "type": "LONG", "value": str(value)}


def double(name, value):
    return {"name": name, "type": "DOUBLE", "value": str(value)}


def date(name, day):
    return {"name": name, "type": "DATE", "value": f"{day}T00:00:00.000Z"}


def add_content(parent, name, node_type, props, mixins=None):
    """Adds a node (skipped when it exists). Returns its path."""
    path = f"{parent}/{name}"
    if not exists(path):
        gql("mutation($parent:String!,$name:String!,$type:String!,$mixins:[String],$props:[InputJCRProperty]){"
            "jcr{mutateNode(pathOrId:$parent){addChild(name:$name,primaryNodeType:$type,mixins:$mixins,"
            "properties:$props){uuid}}}}",
            {"parent": parent, "name": name, "type": node_type, "mixins": mixins or [], "props": props})
    return path


def add_page(parent, name, title, description=None):
    props = i18n("jcr:title", title) + [{"name": "j:templateName", "value": "content"}]
    if description:
        props += i18n("jcr:description", description)
    return add_content(parent, name, "jnt:page", props)


def external_cta(url, label):
    """Properties + mixins of a classic-templates ctplmix:cta pointing at a web address, in every language."""
    props = i18n("ctaLabel", label) + [{"name": "j:linkType", "value": "external"}]
    props += [{"name": "j:url", "value": url, "language": lang} for lang in LANGS]
    return props, ["jmix:externalLink"]


def upload_image(folder, name, title, size, colours):
    """Draws a simple building image (sky, block, windows) and stores it as jnt:file + jmix:image."""
    from PIL import Image, ImageDraw

    path = f"{folder}/{name}"
    if exists(path):
        return uuid_at(path)
    w, h = size
    sky, block, window = colours
    img = Image.new("RGB", size, sky)
    d = ImageDraw.Draw(img)
    d.rectangle([w * 0.2, h * 0.25, w * 0.8, h], fill=block)
    for row in range(6):
        for col in range(8):
            x = w * 0.24 + col * w * 0.07
            y = h * 0.32 + row * h * 0.1
            d.rectangle([x, y, x + w * 0.035, y + h * 0.05], fill=window)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=82)
    query = (
        "mutation($parent:String!,$name:String!,$title:String!,$handle:String!,$w:String!,$h:String!){jcr{"
        ' addNode(parentPathOrId:$parent,name:$name,primaryNodeType:"jnt:file",mixins:["jmix:image"]){uuid'
        '  title: mutateProperty(name:"jcr:title"){setValue(value:$title)}'
        '  width: mutateProperty(name:"j:width"){setValue(value:$w)}'
        '  height: mutateProperty(name:"j:height"){setValue(value:$h)}'
        '  content: addChild(name:"jcr:content",primaryNodeType:"jnt:resource"){'
        '   data: mutateProperty(name:"jcr:data"){setValue(type:BINARY,value:$handle)}'
        '   mime: mutateProperty(name:"jcr:mimeType"){setValue(value:"image/jpeg")}}}}}'
    )
    operations = json.dumps({"query": query, "variables": {
        "parent": folder, "name": name, "title": title, "handle": "image", "w": str(w), "h": str(h)}})
    boundary = "----cthsimage"
    body = (
        f'--{boundary}\r\nContent-Disposition: form-data; name="operations"\r\n\r\n{operations}\r\n'
        f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\n'
        f"Content-Type: image/jpeg\r\n\r\n"
    ).encode() + buf.getvalue() + f"\r\n--{boundary}--\r\n".encode()
    out = json.loads(_request("/modules/graphql", body, {
        "Content-Type": f"multipart/form-data; boundary={boundary}", "Origin": URL}))
    if out.get("errors"):
        raise RuntimeError(json.dumps(out["errors"])[:800])
    stored = gql('query($p:String!){jcr{nodeByPath(path:$p){c:descendant(relPath:"jcr:content"){'
                 'p:property(name:"jcr:data"){value}}}}}', {"p": path})["jcr"]["nodeByPath"]["c"]["p"]["value"] or ""
    if stored.startswith("org.apache."):
        sys.exit(f"upload of {name} stored a Java object reference instead of the image")
    return out["data"]["jcr"]["addNode"]["uuid"]


def create_site(key):
    provisioning(f'- createSite: ""\n  siteKey: {key}\n  title: "Classic Hospitality Test"\n  defaultLanguage: en\n'
                 f"  serverName: localhost\n  templateSet: classic-templates\n")
    for _ in range(60):
        if exists(f"/sites/{key}/home/siteHeader/header"):
            break
        time.sleep(1)
    else:
        sys.exit(f"site {key} was not created from the template set (no seeded header)")


def seed_sectors():
    root = add_content(SECTORS_ROOT, SECTORS_FOLDER, "jnt:category",
                       i18n("jcr:title", {"en": "Test store sectors", "fr": "Secteurs de test"}))
    sectors = {}
    for name, title in (("fashion", {"en": "Fashion", "fr": "Mode"}),
                        ("food", {"en": "Food and drink", "fr": "Restauration"}),
                        ("electronics", {"en": "Electronics", "fr": "Électronique"})):
        sectors[name] = add_content(root, name, "jnt:category", i18n("jcr:title", title))
    return root, sectors


def seed_amenities(folder):
    amenities = add_content(folder, "amenities", "jnt:contentFolder",
                            i18n("jcr:title", {"en": "Amenities", "fr": "Équipements"}))
    paths = {}
    for name, title in (("wifi", {"en": "Free Wi-Fi", "fr": "Wi-Fi gratuit"}),
                        ("pool", {"en": "Outdoor pool", "fr": "Piscine extérieure"}),
                        ("gym", {"en": "Fitness centre", "fr": "Salle de sport"}),
                        ("parking", {"en": "Parking", "fr": "Parking"}),
                        ("aircon", {"en": "Air conditioning", "fr": "Climatisation"}),
                        ("minibar", {"en": "Minibar", "fr": "Minibar"})):
        paths[name] = add_content(amenities, name, "cths:amenity", i18n("jcr:title", title))
    return paths


def seed_properties(folder, images, amenities):
    hotel_image = upload_image(images, "city-hotel.jpg", "Harbourlight City Hotel at dusk", (1200, 675),
                               ((40, 70, 120), (210, 200, 180), (250, 220, 140)))
    mall_image = upload_image(images, "mall.jpg", "Harbourlight Mall entrance", (1200, 675),
                              ((150, 200, 230), (230, 230, 235), (90, 120, 150)))
    properties = add_content(folder, "properties", "jnt:contentFolder",
                             i18n("jcr:title", {"en": "Properties", "fr": "Établissements"}))
    props, mixins = external_cta("https://booking.example.com/harbourlight-city",
                                 {"en": "Book a room", "fr": "Réserver une chambre"})
    hotel = add_content(properties, "city-hotel", "cths:property",
                        i18n("jcr:title", both("Harbourlight City Hotel"))
                        + i18n("teaser", {"en": "A fictional business hotel in the heart of Seri Bayu.",
                                          "fr": "Un hôtel d'affaires fictif au cœur de Seri Bayu."})
                        + i18n("body", {"en": "<p>Steps from the old market, with a rooftop pool.</p>"
                                              "<h2>Getting here</h2><p>Ten minutes from the central station.</p>",
                                        "fr": "<p>À deux pas du vieux marché, avec une piscine sur le toit.</p>"
                                              "<h2>Accès</h2><p>À dix minutes de la gare centrale.</p>"})
                        + i18n("streetAddress", both("1 Jalan Contoh"))
                        + i18n("locality", both("Seri Bayu"))
                        + i18n("addressRegion", both("Bayu"))
                        + [{"name": "kind", "value": "hotel"}, long("starRating", 4), long("roomCount", 294),
                           {"name": "postalCode", "value": "99999"}, {"name": "country", "value": "MY"},
                           double("latitude", 3.1), double("longitude", 101.7),
                           {"name": "checkInTime", "value": "15:00"}, {"name": "checkOutTime", "value": "12:00"},
                           {"name": "telephone", "value": "+60 3 0000 0000"},
                           {"name": "email", "value": "stay@example.com"},
                           {"name": "image", "type": "WEAKREFERENCE", "value": hotel_image},
                           refs("amenities", [amenities[a] for a in ("wifi", "pool", "gym", "parking")])]
                        + props, mixins)
    mall = add_content(properties, "mall", "cths:property",
                       i18n("jcr:title", both("Harbourlight Mall"))
                       + i18n("teaser", {"en": "Three floors of shops and restaurants, open every day.",
                                         "fr": "Trois étages de boutiques et de restaurants, ouverts tous les jours."})
                       + i18n("locality", both("Seri Bayu"))
                       + [{"name": "kind", "value": "mall"}, {"name": "country", "value": "MY"},
                          {"name": "image", "type": "WEAKREFERENCE", "value": mall_image},
                          refs("amenities", [amenities["parking"], amenities["wifi"]])])
    return hotel, mall


def seed_rooms(folder, images, hotel, amenities):
    rooms = add_content(folder, "rooms", "jnt:contentFolder", i18n("jcr:title", {"en": "Rooms", "fr": "Chambres"}))
    paths = []
    for name, title, teaser, size, beds, view, guests, price, colours in (
        ("deluxe-king", {"en": "Deluxe King", "fr": "Deluxe King"},
         {"en": "A quiet room with a king bed and a work desk.", "fr": "Une chambre calme avec un lit king et un bureau."},
         24, {"en": "1 king bed", "fr": "1 lit king"}, {"en": "City", "fr": "Ville"}, 2, 280,
         ((200, 190, 170), (120, 90, 60), (240, 230, 200))),
        ("family-suite", {"en": "Family Suite", "fr": "Suite familiale"},
         {"en": "Two rooms, a sofa bed and space for everyone.", "fr": "Deux pièces, un canapé-lit et de la place pour tous."},
         48, {"en": "1 king bed and 1 sofa bed", "fr": "1 lit king et 1 canapé-lit"}, {"en": "Pool", "fr": "Piscine"}, 4, 520,
         ((170, 210, 220), (90, 120, 140), (250, 240, 220))),
    ):
        image = upload_image(images, f"{name}.jpg", f"{title['en']} room", (1200, 675), colours)
        props, mixins = external_cta(f"https://booking.example.com/harbourlight-city/{name}",
                                     {"en": "Book this room", "fr": "Réserver cette chambre"})
        paths.append(add_content(rooms, name, "cths:roomType",
                                 i18n("jcr:title", title) + i18n("teaser", teaser) + i18n("beds", beds)
                                 + i18n("roomView", view)
                                 + i18n("priceNote", {"en": "Per night, taxes included. Demonstration price.",
                                                      "fr": "Par nuit, taxes incluses. Prix de démonstration."})
                                 + [double("size", size), long("maxOccupancy", guests), double("price", price),
                                    {"name": "currency", "value": "MYR"}, ref("property", hotel),
                                    {"name": "image", "type": "WEAKREFERENCE", "value": image},
                                    refs("amenities", [amenities["aircon"], amenities["minibar"], amenities["wifi"]])]
                                 + props, mixins))
    return rooms


def seed_outlets(folder, hotel):
    outlets = add_content(folder, "dining", "jnt:contentFolder", i18n("jcr:title", {"en": "Dining", "fr": "Restauration"}))
    outlet = add_content(outlets, "spice-table", "cths:outlet",
                         i18n("jcr:title", both("The Spice Table"))
                         + i18n("cuisine", {"en": "Malaysian and international", "fr": "Malaisienne et internationale"})
                         + i18n("location", {"en": "Ground floor", "fr": "Rez-de-chaussée"})
                         + i18n("teaser", {"en": "An all-day restaurant around an open kitchen.",
                                           "fr": "Un restaurant ouvert toute la journée autour d'une cuisine ouverte."})
                         + i18n("hoursNote", {"en": "Closed for lunch on public holidays.",
                                              "fr": "Fermé le midi les jours fériés."})
                         + [{"name": "kind", "value": "restaurant"}, {"name": "telephone", "value": "+60 3 0000 0001"},
                            ref("property", hotel)])
    for name, title, days, opens, closes in (
        ("breakfast", {"en": "Breakfast", "fr": "Petit-déjeuner"}, [], "06:30", "10:30"),
        ("lunch", {"en": "Lunch", "fr": "Déjeuner"}, ["Mo", "Tu", "We", "Th", "Fr"], "12:00", "14:30"),
        ("dinner", {"en": "Dinner", "fr": "Dîner"}, ["Mo", "Tu", "We", "Th", "Fr", "Sa"], "18:30", "22:00"),
    ):
        add_content(outlet, name, "cths:serviceHours",
                    i18n("jcr:title", title) + [{"name": "opens", "value": opens}, {"name": "closes", "value": closes}]
                    + ([{"name": "days", "values": days}] if days else []))
    return outlets, outlet


def seed_offers(folder, hotel, outlet):
    offers = add_content(folder, "offers", "jnt:contentFolder", i18n("jcr:title", {"en": "Offers", "fr": "Offres"}))
    day = datetime.date.today()
    rel = lambda n: (day + datetime.timedelta(days=n)).isoformat()  # noqa: E731
    for name, title, kind, price, sale_starts, sale_ends, valid_from, valid_to, use_outlet in (
        ("early-bird", {"en": "Early-bird stay", "fr": "Séjour réservé tôt"}, "stay", 240,
         rel(-30), rel(60), rel(30), rel(150), False),
        ("festive-buffet", {"en": "Festive buffet", "fr": "Buffet de fête"}, "dining", 78,
         rel(-3), rel(90), rel(60), rel(90), True),
        ("year-end-party", {"en": "Year-end party", "fr": "Soirée de fin d'année"}, "event", 150,
         rel(-60), rel(-1), rel(-30), rel(-1), False),
        ("spring-wedding", {"en": "Spring wedding", "fr": "Mariage de printemps"}, "wedding", 9900,
         rel(10), rel(120), rel(120), rel(240), False),
    ):
        props, mixins = external_cta(f"https://booking.example.com/harbourlight-city/offers/{name}",
                                     {"en": "Book this offer", "fr": "Réserver cette offre"})
        add_content(offers, name, "cths:offer",
                    i18n("jcr:title", title)
                    + i18n("teaser", {"en": "A demonstration offer of the Harbourlight City Hotel.",
                                      "fr": "Une offre de démonstration du Harbourlight City Hotel."})
                    + i18n("terms", {"en": "<p>Subject to availability. Demonstration only.</p>",
                                     "fr": "<p>Dans la limite des disponibilités. Démonstration uniquement.</p>"})
                    + i18n("priceNote", {"en": "Per person, taxes included.", "fr": "Par personne, taxes incluses."})
                    + [{"name": "kind", "value": kind}, double("price", price), {"name": "currency", "value": "MYR"},
                       date("saleStarts", sale_starts), date("saleEnds", sale_ends),
                       date("validFrom", valid_from), date("validTo", valid_to), refs("properties", [hotel])]
                    + ([ref("outlet", outlet)] if use_outlet else []) + props, mixins)
    return offers


def seed_function_rooms(folder, hotel):
    rooms = add_content(folder, "meetings", "jnt:contentFolder",
                        i18n("jcr:title", {"en": "Function rooms", "fr": "Salles de réception"}))
    for name, title, area, dims, capacities in (
        ("grand-ballroom", {"en": "Grand Ballroom", "fr": "Grand salon"}, 600, "30 m x 20 m",
         {"theatre": 700, "classroom": 350, "banquet": 500, "cluster": 240, "reception": 800}),
        ("meeting-room-1", {"en": "Meeting Room 1", "fr": "Salle de réunion 1"}, 60, "10 m x 6 m",
         {"theatre": 40, "classroom": 24, "boardroom": 16, "uShape": 18}),
        ("meeting-room-2", {"en": "Meeting Room 2", "fr": "Salle de réunion 2"}, 45, "9 m x 5 m",
         {"theatre": 30, "boardroom": 12, "hollowSquare": 14}),
    ):
        add_content(rooms, name, "cths:functionRoom",
                    i18n("jcr:title", title) + i18n("dimensions", both(dims))
                    + i18n("location", {"en": "Level 2", "fr": "Niveau 2"})
                    + [double("area", area), ref("property", hotel)]
                    + [long(layout, value) for layout, value in capacities.items()])
    return rooms


def seed_stores(folder, mall, sectors):
    stores = add_content(folder, "stores", "jnt:contentFolder", i18n("jcr:title", {"en": "Stores", "fr": "Boutiques"}))
    for name, title, floor, lot, sector in (
        ("northwind", "Northwind Apparel", "G", "G.12", "fashion"),
        ("bayu-kopi", "Bayu Kopi", "G", "G.03", "food"),
        ("volt", "Volt Electronics", "L1", "L1.20", "electronics"),
        ("linen-lane", "Linen Lane", "L1", "L1.05", "fashion"),
        ("noodle-house", "Noodle House", "L2", "L2.08", "food"),
    ):
        props, mixins = external_cta(f"https://{name}.example.com", {"en": "Visit the website", "fr": "Voir le site"})
        add_content(stores, name, "cths:store",
                    i18n("jcr:title", both(title)) + i18n("hours", {"en": "10:00 to 22:00", "fr": "10 h à 22 h"})
                    + [{"name": "floor", "value": floor}, {"name": "lot", "value": lot}, ref("property", mall),
                       refs("j:defaultCategory", [sectors[sector]])] + props,
                    mixins + ["jmix:categorized"])
    return stores


def seed_pages(home, hotel, mall, rooms, outlets, offers, meetings, stores):
    stay = add_page(home, "stay", {"en": "Stay", "fr": "Séjourner"},
                    {"en": "Rooms, offers and dining at the Harbourlight City Hotel.",
                     "fr": "Chambres, offres et restauration au Harbourlight City Hotel."})
    area = add_content(stay, "main", "ctpl:pageArea", [])
    add_content(area, "booking", "cths:bookingBar",
                i18n("jcr:title", {"en": "Book your stay", "fr": "Réservez votre séjour"})
                + [refs("properties", [hotel]), {"name": "checkInParam", "value": "checkin"},
                   {"name": "checkOutParam", "value": "checkout"}, {"name": "guestsParam", "value": "adults"},
                   {"name": "dateFormat", "value": "dmySlash"}, {"name": "ctplSurface", "value": "sunken"}])
    add_content(area, "getting-there", "cths:locationMap",
                i18n("jcr:title", {"en": "Getting there", "fr": "Accès"})
                + i18n("directions", {"en": "Ten minutes from the central station.\nTaxis wait at the main entrance.",
                                      "fr": "À dix minutes de la gare centrale.\nDes taxis attendent à l'entrée."})
                + [ref("property", hotel), long("zoom", 16)])
    add_content(area, "offers", "cths:offerList",
                i18n("jcr:title", {"en": "Offers of the moment", "fr": "Offres du moment"})
                + [ref("startNode", offers), {"name": "sort", "value": "saleEndsAsc"}])
    for name, node_type, start, title in (
        ("rooms", "cths:roomType", rooms, {"en": "Our rooms", "fr": "Nos chambres"}),
        ("dining", "cths:outlet", outlets, {"en": "Dining", "fr": "Restauration"}),
    ):
        add_content(area, name, "ctpl:jcrQuery",
                    i18n("jcr:title", title)
                    + [{"name": "type", "value": node_type}, ref("startNode", start),
                       {"name": "criteria", "value": "jcr:title"}, {"name": "sortDirection", "value": "asc"}])
    meetings_page = add_page(home, "meetings", {"en": "Meetings", "fr": "Réunions"},
                             {"en": "Function rooms and their capacity.", "fr": "Salles de réception et leur capacité."})
    area = add_content(meetings_page, "main", "ctpl:pageArea", [])
    add_content(area, "chart", "cths:capacityChart",
                i18n("jcr:title", {"en": "Capacity chart", "fr": "Capacités"})
                + [ref("startNode", meetings), ref("property", hotel)])
    mall_page = add_page(home, "mall", {"en": "Mall", "fr": "Centre commercial"},
                         {"en": "Every store of the Harbourlight Mall.", "fr": "Toutes les boutiques du Harbourlight Mall."})
    area = add_content(mall_page, "main", "ctpl:pageArea", [])
    add_content(area, "directory", "cths:storeDirectory",
                i18n("jcr:title", {"en": "Store directory", "fr": "Annuaire des boutiques"})
                + [ref("startNode", stores), ref("property", mall)])


def publish(path, subtree=True):
    gql("mutation($s:String!,$t:Boolean){jcr{mutateNode(pathOrId:$s){publish(languages:[\"en\",\"fr\"],"
        "publishSubNodes:$t,includeSubTree:$t)}}}", {"s": path, "t": subtree})


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--site", default="cths-test")
    args = ap.parse_args()
    site = f"/sites/{args.site}"
    home = f"{site}/home"
    if not exists(site):
        create_site(args.site)
    gql("mutation($s:String!){jcr{mutateNode(pathOrId:$s){setPropertiesBatch(properties:["
        '{name:"j:languages",values:["en","fr"]},{name:"j:mandatoryLanguages",values:[]},'
        '{name:"j:inactiveLanguages",values:[]},{name:"j:inactiveLiveLanguages",values:[]},'
        '{name:"j:description",value:"A test site for the classic-hospitality module."}'
        "]){path}}}}", {"s": site})
    provisioning(f'- enable: "classic-hospitality"\n  site: "{args.site}"\n')
    sectors_root, sectors = seed_sectors()
    folder = add_content(f"{site}/contents", "hospitality", "jnt:contentFolder",
                         i18n("jcr:title", {"en": "Hospitality", "fr": "Hôtellerie"}))
    images = add_content(f"{site}/files", "hospitality", "jnt:folder", [])
    amenities = seed_amenities(folder)
    hotel, mall = seed_properties(folder, images, amenities)
    rooms = seed_rooms(folder, images, hotel, amenities)
    outlets, outlet = seed_outlets(folder, hotel)
    offers = seed_offers(folder, hotel, outlet)
    meetings = seed_function_rooms(folder, hotel)
    stores = seed_stores(folder, mall, sectors)
    seed_pages(home, hotel, mall, rooms, outlets, offers, meetings, stores)
    publish(sectors_root)
    publish(site, subtree=False)
    for path in (f"{site}/files/hospitality", f"{site}/contents/hospitality", home):
        publish(path)
    print(f"{site} seeded and published: {URL}/sites/{args.site}/home/stay.html")


if __name__ == "__main__":
    main()
