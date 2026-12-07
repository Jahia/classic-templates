import { deleteNode, deleteSite, enableModule, publishAndWaitJobEnding } from '@jahia/cypress'
import { siteKeyFor } from '../../support/constants'
import { addCategory, addContent, addPage, createTestSite, ctaTo, uuidAt, uuidOf } from '../../support/test-helpers'

// Classic-hospitality: properties, rooms, offers, outlets, function rooms, stores and the sections
// that list them, on a fictional hotel and mall. Offer dates are relative to today, so the list
// always has one offer ended, one not on sale yet and two on sale.
const siteKey = siteKeyFor('hospitality')
const site = `/sites/${siteKey}`
const folder = `${site}/contents/hospitality`
const sectorRoot = `/sites/systemsite/categories/${siteKey}`
const languages = ['en', 'fr']

const day = (offset: number) => {
    const date = new Date()
    date.setUTCDate(date.getUTCDate() + offset)
    return `${date.toISOString().slice(0, 10)}T00:00:00.000Z`
}

type Prop = { name: string; value?: string; values?: string[]; type?: string; language?: string }
const ref = (name: string, value: string): Prop => ({ name, type: 'WEAKREFERENCE', value })
const refs = (name: string, values: string[]): Prop => ({ name, type: 'WEAKREFERENCE', values })
const same = (value: string) => ({ en: value, fr: value })

/** Every schema.org entity the page carries, from all its JSON-LD scripts. */
const entities = () =>
    cy.get('script[type="application/ld+json"]').then(($scripts) =>
        $scripts.toArray().flatMap((script) => {
            const data = JSON.parse(script.textContent ?? '{}') as Record<string, unknown>
            return (data['@graph'] as Record<string, unknown>[] | undefined) ?? [data]
        }),
    )
const entity = (type: string) =>
    entities().then((all) => {
        const found = all.find((node) => node['@type'] === type)
        expect(found, `${type} entity`).to.not.eq(undefined)
        return found as Record<string, unknown>
    })

const addOffer = (name: string, title: string, kind: string, dates: Prop[], hotel: string) =>
    addContent(`${folder}/offers`, name, 'cths:offer', { 'jcr:title': same(title) }, [
        { name: 'kind', value: kind },
        { name: 'price', type: 'DOUBLE', value: '100' },
        { name: 'currency', value: 'MYR' },
        refs('properties', [hotel]),
        ...dates,
    ])

describe('classic-hospitality - properties, offers, outlets, meetings, stores and booking', () => {
    before(() => {
        cy.login()
        createTestSite(siteKey)
        enableModule('classic-hospitality', siteKey)
        for (const sub of ['', '/offers', '/dining', '/meetings', '/stores']) {
            const path = `${folder}${sub}`
            const [parent, name] = [path.slice(0, path.lastIndexOf('/')), path.slice(path.lastIndexOf('/') + 1)]
            addContent(parent, name, 'jnt:contentFolder', {})
        }

        addPage(`${site}/home`, { name: 'booking', template: 'content', title: same('Booking') }).then((booking) => {
            const cta = ctaTo(uuidOf(booking))
            addContent(
                folder,
                'hotel',
                'cths:property',
                {
                    'jcr:title': same('Test City Hotel'),
                    streetAddress: same('1 Jalan Contoh'),
                    locality: same('Seri Bayu'),
                },
                [
                    { name: 'kind', value: 'hotel' },
                    { name: 'latitude', type: 'DOUBLE', value: '3.1436' },
                    { name: 'longitude', type: 'DOUBLE', value: '101.6977' },
                    { name: 'roomCount', type: 'LONG', value: '120' },
                    { name: 'starRating', type: 'LONG', value: '4' },
                    { name: 'country', value: 'MY' },
                    { name: 'checkInTime', value: '15:00' },
                    { name: 'checkOutTime', value: '12:00' },
                    ...cta.props,
                ],
                cta.mixins,
            )
        })
        addContent(folder, 'mall', 'cths:property', { 'jcr:title': same('Test Mall') }, [
            { name: 'kind', value: 'mall' },
        ])

        uuidAt(`${folder}/hotel`).then((hotel) => {
            addOffer(
                'on-sale-later',
                'Sale ends later',
                'stay',
                [
                    { name: 'saleStarts', type: 'DATE', value: day(-10) },
                    { name: 'saleEnds', type: 'DATE', value: day(60) },
                ],
                hotel,
            )
            addOffer(
                'on-sale-soon',
                'Sale ends soon',
                'dining',
                [
                    { name: 'saleEnds', type: 'DATE', value: day(5) },
                    { name: 'validFrom', type: 'DATE', value: day(30) },
                    { name: 'validTo', type: 'DATE', value: day(40) },
                ],
                hotel,
            )
            addOffer('ended', 'An ended offer', 'event', [{ name: 'saleEnds', type: 'DATE', value: day(-2) }], hotel)
            addOffer(
                'upcoming',
                'A future offer',
                'wedding',
                [{ name: 'saleStarts', type: 'DATE', value: day(7) }],
                hotel,
            )

            addContent(`${folder}/dining`, 'restaurant', 'cths:outlet', { 'jcr:title': same('Test Restaurant') }, [
                { name: 'kind', value: 'restaurant' },
                ref('property', hotel),
            ])
            addContent(
                `${folder}/dining/restaurant`,
                'breakfast',
                'cths:serviceHours',
                { 'jcr:title': { en: 'Breakfast', fr: 'Petit-déjeuner' } },
                [
                    { name: 'opens', value: '06:30' },
                    { name: 'closes', value: '10:30' },
                ],
            )
            addContent(
                `${folder}/dining/restaurant`,
                'lunch',
                'cths:serviceHours',
                { 'jcr:title': { en: 'Lunch', fr: 'Déjeuner' } },
                [
                    { name: 'days', values: ['Mo', 'Tu', 'We', 'Th', 'Fr'] },
                    { name: 'opens', value: '12:00' },
                    { name: 'closes', value: '14:30' },
                ],
            )

            addContent(`${folder}/meetings`, 'ballroom', 'cths:functionRoom', { 'jcr:title': same('Ballroom') }, [
                { name: 'area', type: 'DOUBLE', value: '600' },
                { name: 'theatre', type: 'LONG', value: '700' },
                { name: 'banquet', type: 'LONG', value: '500' },
                { name: 'cluster', type: 'LONG', value: '240' },
                ref('property', hotel),
            ])
            addContent(`${folder}/meetings`, 'boardroom', 'cths:functionRoom', { 'jcr:title': same('Boardroom') }, [
                { name: 'boardroom', type: 'LONG', value: '12' },
                ref('property', hotel),
            ])

            addPage(`${site}/home`, { name: 'stay', template: 'content', title: same('Stay') })
            addContent(`${site}/home/stay`, 'main', 'ctpl:pageArea', {})
            addContent(
                `${site}/home/stay/main`,
                'booking-bar',
                'cths:bookingBar',
                { 'jcr:title': same('Book your stay') },
                [
                    refs('properties', [hotel]),
                    { name: 'checkInParam', value: 'checkin' },
                    { name: 'checkOutParam', value: 'checkout' },
                    { name: 'guestsParam', value: 'adults' },
                    { name: 'dateFormat', value: 'dmySlash' },
                ],
            )
            addContent(
                `${site}/home/stay/main`,
                'getting-there',
                'cths:locationMap',
                {
                    'jcr:title': { en: 'Getting there', fr: 'Accès' },
                    directions: {
                        en: 'Ten minutes from the central station.',
                        fr: 'À dix minutes de la gare centrale.',
                    },
                },
                [ref('property', hotel), { name: 'zoom', type: 'LONG', value: '17' }],
            )
            uuidAt(`${folder}/mall`).then((mall) =>
                addContent(
                    `${site}/home/stay/main`,
                    'mall-map',
                    'cths:locationMap',
                    { 'jcr:title': same('The mall') },
                    [ref('property', mall)],
                ),
            )
            uuidAt(`${folder}/offers`).then((offers) =>
                addContent(
                    `${site}/home/stay/main`,
                    'offers',
                    'cths:offerList',
                    { 'jcr:title': { en: 'Offers', fr: 'Offres' } },
                    [ref('startNode', offers)],
                ),
            )
            uuidAt(`${folder}/meetings`).then((meetings) =>
                addContent(`${site}/home/stay/main`, 'chart', 'cths:capacityChart', { 'jcr:title': same('Capacity') }, [
                    ref('startNode', meetings),
                ]),
            )
        })

        addCategory('/sites/systemsite/categories', siteKey, 'Test sectors').then(() =>
            addCategory(sectorRoot, 'fashion', 'Fashion').then((fashion) =>
                addCategory(sectorRoot, 'food', 'Food').then((food) =>
                    uuidAt(`${folder}/mall`).then((mall) => {
                        for (const [name, title, floor, sector] of [
                            ['northwind', 'Northwind Apparel', 'G', fashion],
                            ['kopi', 'Bayu Kopi', 'G', food],
                            ['linen', 'Linen Lane', 'L1', fashion],
                        ]) {
                            addContent(
                                `${folder}/stores`,
                                name,
                                'cths:store',
                                { 'jcr:title': same(title) },
                                [
                                    { name: 'floor', value: floor },
                                    { name: 'lot', value: `${floor}.01` },
                                    ref('property', mall),
                                    refs('j:defaultCategory', [sector]),
                                ],
                                ['jmix:categorized'],
                            )
                        }

                        addPage(`${site}/home`, { name: 'mall', template: 'content', title: same('Mall') })
                        addContent(`${site}/home/mall`, 'main', 'ctpl:pageArea', {})
                        uuidAt(`${folder}/stores`).then((stores) =>
                            addContent(
                                `${site}/home/mall/main`,
                                'directory',
                                'cths:storeDirectory',
                                { 'jcr:title': same('Stores') },
                                [ref('startNode', stores)],
                            ),
                        )
                    }),
                ),
            ),
        )
        publishAndWaitJobEnding(sectorRoot, languages)
        publishAndWaitJobEnding(site, languages)
        cy.logout()
    })

    after(() => {
        cy.login()
        deleteNode(sectorRoot)
        deleteSite(siteKey)
        cy.logout()
    })

    it('lists the offers on sale today, the sale ending soonest first', () => {
        cy.visit(`${site}/home/stay.html`)
        cy.get('[data-testid="cths-offer-list"] [data-testid="cths-offer-card"] h3').then((titles) =>
            expect(titles.toArray().map((t) => t.textContent)).to.deep.eq(['Sale ends soon', 'Sale ends later']),
        )
        cy.contains('An ended offer').should('not.exist')
        cy.contains('A future offer').should('not.exist')
    })

    it('keeps an ended offer reachable and says it has ended', () => {
        cy.visit(`${site}/contents/hospitality/offers/ended.html`)
        cy.get('h1').should('have.length', 1).and('have.text', 'An ended offer')
        cy.get('[data-testid="cths-offer-full"]')
            .should('have.attr', 'data-state', 'ended')
            .and('contain.text', 'This offer has ended.')
    })

    it('describes an offer with its sale period and its period of use', () => {
        cy.visit(`${site}/contents/hospitality/offers/on-sale-soon.html`)
        entity('Offer').then((offer) => {
            expect(offer.validThrough).to.eq(day(5).slice(0, 10))
            expect(offer.availabilityStarts).to.eq(day(30).slice(0, 10))
            expect((offer.offeredBy as { '@id': string }[])[0]['@id']).to.match(/\/hotel\.html#place$/)
        })
    })

    it('gives a property its page, facts and Hotel entity', () => {
        cy.visit(`${site}/contents/hospitality/hotel.html`)
        cy.get('h1').should('have.length', 1).and('have.text', 'Test City Hotel')
        cy.get('[data-testid="cths-property-full"]').should('contain.text', '4 stars').and('contain.text', 'Malaysia')
        entity('Hotel').then((hotel) => {
            expect(hotel.numberOfRooms).to.eq(120)
            expect(hotel.checkinTime).to.eq('15:00:00')
            expect(hotel['@id']).to.match(/\/hotel\.html#place$/)
        })
    })

    it('lists an outlet’s services in words and as structured opening hours', () => {
        cy.visit(`${site}/contents/hospitality/dining/restaurant.html`)
        cy.get('[data-testid="cths-hours"]').should('contain.text', 'Every day').and('contain.text', 'Monday to Friday')
        entity('Restaurant').then((restaurant) => {
            const hours = restaurant.openingHoursSpecification as { dayOfWeek: string[] }[]
            expect(hours).to.have.length(2)
            expect(hours[0].dayOfWeek).to.have.length(7)
            expect(hours[1].dayOfWeek).to.have.length(5)
        })
    })

    it('compares function rooms in one table, with no column that no room fills', () => {
        cy.visit(`${site}/home/stay.html`)
        cy.get('[data-testid="cths-capacity-chart"] thead th').then((headers) =>
            expect(headers.toArray().map((th) => th.textContent)).to.deep.eq([
                'Room',
                'Area',
                'Theatre',
                'Banquet',
                'Cluster',
                'Boardroom',
            ]),
        )
        cy.get('[data-testid="cths-capacity-chart"] tbody th').then((rows) =>
            expect(rows.toArray().map((th) => th.textContent)).to.deep.eq(['Ballroom', 'Boardroom']),
        )
        cy.get('[data-testid="cths-capacity-chart"] tbody tr').first().find('td').eq(3).should('have.text', '240')
        // The scroller takes the keyboard focus: Safari does not focus a scroll box on its own
        cy.get('[data-testid="cths-capacity-chart"] table').parent().should('have.attr', 'tabindex', '0')
        entity('ItemList').its('itemListElement').should('have.length', 2)
    })

    it('renders every store in the HTML and filters them in the browser', () => {
        cy.request(`${site}/home/mall.html`)
            .its('body')
            .then((body: string) => {
                // Counted on the markup: what a crawler without JavaScript reads.
                expect(body.match(/data-testid="cths-store-card"/g)).to.have.length(3)
                expect(body).to.match(/<form[^>]*\shidden=""[^>]*data-cths-directory-filters/)
            })
        cy.visit(`${site}/home/mall.html`)
        cy.get('[data-cths-directory-filters]').should('be.visible')
        cy.get('[data-cths-directory-count]').should('have.text', '3 stores')
        cy.get('select[name="sector"]').select('Fashion')
        cy.get('li[data-name]:visible').should('have.length', 2)
        cy.get('select[name="floor"]').select('L1')
        cy.get('li[data-name]:visible').should('have.length', 1).and('contain.text', 'Linen Lane')
        cy.get('[data-cths-directory-count]').should('have.text', '1 store')
        cy.get('input[name="name"]').type('zzz')
        cy.get('[data-cths-directory-none]').should('be.visible')
        cy.get('button[type="reset"]').click()
        cy.get('li[data-name]:visible').should('have.length', 3)
    })

    it('falls back to booking links, then checks the dates and adds them to the booking link', () => {
        cy.request(`${site}/home/stay.html`)
            .its('body')
            .then((body: string) => {
                expect(Cypress.$(body).find('[data-cths-booking-links] a').text()).to.eq('Test City Hotel')
            })
        cy.visit(`${site}/home/stay.html`)
        cy.get('[data-cths-booking-links]').should('not.be.visible')
        cy.get('input[name="checkIn"]').type('2099-02-10')
        cy.get('input[name="checkOut"]').type('2099-02-08')
        cy.get('[data-cths-booking-form] button[type="submit"]').click()
        cy.get('[data-cths-booking-error]').should('have.text', 'The departure must come after the arrival.')
        cy.get('input[name="checkOut"]').should('have.attr', 'aria-invalid', 'true')
        cy.get('input[name="checkOut"]').clear()
        cy.get('input[name="checkOut"]').type('2099-02-12')
        cy.get('[data-cths-booking-form] button[type="submit"]').click()
        cy.location('pathname').should('match', /\/home\/booking\.html$/)
        cy.location('search').should('eq', '?checkin=10%2F02%2F2099&checkout=12%2F02%2F2099&adults=2')
    })

    it('shows where a property is and loads the map from OpenStreetMap only when asked', () => {
        const tiles: string[] = []
        cy.intercept('GET', 'https://tile.openstreetmap.org/**', (req) => {
            tiles.push(req.url)
            req.reply({ statusCode: 204 })
        }).as('tiles')
        cy.visit(`${site}/home/stay.html`)
        cy.get('[data-testid="cths-location-map"]')
            .first()
            .within(() => {
                cy.get('h2').should('have.text', 'Getting there')
                cy.get('address').should('have.text', '1 Jalan Contoh, Seri Bayu, Malaysia')
                cy.get(
                    'a[href="https://www.openstreetmap.org/?mlat=3.1436&mlon=101.6977#map=17/3.1436/101.6977"]',
                ).should('have.text', 'Open in OpenStreetMap')
                cy.get('[data-cths-map-canvas]').should('not.be.visible')
                cy.window().then((win) => expect((win as unknown as { L?: unknown }).L).to.equal(undefined))
                cy.then(() => expect(tiles).to.have.length(0))
                cy.contains('button', 'Show the map').click()
                cy.get('.leaflet-container').should('be.visible').and('have.focus')
                cy.get('.leaflet-marker-icon').should('have.attr', 'title', 'Test City Hotel')
                cy.get('.leaflet-control-attribution a')
                    .should('have.attr', 'href', 'https://www.openstreetmap.org/copyright')
                    .and('have.text', '© OpenStreetMap contributors')
                cy.get('[data-cths-map-show]').should('not.be.visible')
            })
        cy.wait('@tiles')
            .its('request.url')
            .should('match', /^https:\/\/tile\.openstreetmap\.org\/17\//)
        cy.get('[data-testid="cths-location-map"]')
            .eq(1)
            .within(() => {
                cy.contains('p', 'Test Mall')
                cy.get('[data-cths-map]').should('not.exist')
            })
    })

    it('speaks French on a French page', () => {
        cy.visit(`/fr${site}/home/stay.html`)
        cy.get('[data-testid="cths-offer-list"] h2').should('have.text', 'Offres')
        cy.get('[data-testid="cths-offer-card"]').first().should('contain.text', 'Restauration')
        cy.get('[data-cths-booking-form] button[type="submit"]').should('have.text', 'Voir les disponibilités')
    })
})
