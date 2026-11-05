package com.mittimoney.bootstrap;

import com.mittimoney.property.domain.OfferingTerms;
import com.mittimoney.property.domain.PropertyProfile;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.PropertyType;

import java.math.BigDecimal;
import java.util.List;

/** Showcase offerings modelled on the Mitti Money book (Delhi NCR trophy assets). */
final class DemoCatalog {

    private DemoCatalog() {
    }

    record Seed(PropertyProfile profile, OfferingTerms terms, List<String> images, PropertyStatus targetStatus,
                int soldPercent, int demoInvestorUnits) {
    }

    private static final String DESCRIPTION_STYLE = """
            %s

            The asset is held in a dedicated special-purpose vehicle (SPV). Every co-owner holds units in the SPV \
            in proportion to their investment, earns the offering's guaranteed annual return on the amount they invest — credited to their account \
            every day — and participates in the capital gain when the asset is sold at the end of the holding period.""";

    static List<Seed> seeds() {
        return List.of(
                new Seed(profile("The Magnolias · Duplex 18A", "A sky-high duplex with a private terrace pool",
                        "A south-facing duplex on the 18th floor with a private terrace pool, tenanted by a sovereign-wealth office at ₹22 L/month.",
                        "Golf Course Road", "Gurugram", "Haryana", PropertyType.PENTHOUSE, "Trophy",
                        "4.3", "20", "1.9", 7, "6800", 5, 6, "Sovereign-wealth fund office", "2200000", true,
                        List.of("Private 1,100 sq.ft terrace pool", "Tenanted on a 5-year lock-in", "Two-floor plate with private lift lobby", "Independent valuation by Knight Frank")),
                        terms("620000000", 6200, 25),
                        images("1600596542815-ffad4c1539a9", "1600607687939-ce8a6c25118c", "1600566753190-17f0baa2a6c3", "1600210492486-724fe5c67fb0"),
                        PropertyStatus.FULLY_FUNDED, 100, 40),
                new Seed(profile("Worldmark III · Office Floor 14", "Grade-A office floor leased to a Fortune-500 GCC",
                        "A full Grade-A floor in Aerocity on a 9-year lease to a Fortune-500 GCC. The highest current yield in the book.",
                        "Aerocity", "New Delhi", "Delhi", PropertyType.COMMERCIAL, "Leased",
                        "8.7", "20", "2.2", 6, "12100", 0, 4, "Fortune-500 global capability centre", "3340000", true,
                        List.of("9-year lease with 15% escalation every 3 years", "LEED Platinum certified building", "5 minutes from IGI Terminal 3", "Rent escrowed directly to the SPV")),
                        terms("461000000", 4610, 10),
                        images("1486406146926-c627a92ad1ab", "1497366216548-37526070297c", "1497366811353-6870744d04b2"),
                        PropertyStatus.FULLY_FUNDED, 100, 60),
                new Seed(profile("Westend Farm Estate", "A walled 2.4-acre farm minutes from South Delhi",
                        "A walled 2.4-acre farm with mature orchard, pool and event lawn — let out for shoots and weddings at premium rates.",
                        "Chattarpur", "New Delhi", "Delhi", PropertyType.FARMHOUSE, "Yielding",
                        "7.2", "20", "2.0", 6, "104544", 4, 5, "Curated events & shoots operator", "1490000", true,
                        List.of("Mature mango & guava orchard", "Licensed event lawn for 600 guests", "Pool, staff quarters and guest cottage", "Revenue-share lease with minimum guarantee")),
                        terms("248000000", 2480, 15),
                        images("1564013799919-ab600027ffc6", "1416331108676-a22ccb276e35", "1600585154526-990dced4db0d"),
                        PropertyStatus.OPEN, 82, 20),
                new Seed(profile("The Crest · Residence 22F", "The most accessible ticket in the book",
                        "Corner four-bed in The Crest with twin balconies and a concierge floor. The most accessible ticket in the book.",
                        "DLF Phase 5", "Gurugram", "Haryana", PropertyType.APARTMENT, "New",
                        "5.8", "20", "1.8", 6, "4200", 4, 4, null, null, false,
                        List.of("Corner unit with twin balconies", "Concierge floor & 24×7 security", "Walk to Rapid Metro", "Furnished to a lease-ready spec")),
                        terms("146000000", 1460, 5),
                        images("1512917774080-9991f1c4c750", "1502672260266-1c1ef2d93688", "1484154218962-a197022b5858"),
                        PropertyStatus.OPEN, 37, 10),
                new Seed(profile("DLF Camellias · Sky Villa 7", "One of nine sky villas at NCR's most coveted address",
                        "Double-height sky villa with a wrap terrace over the Aravallis. One of nine in the most coveted address in NCR.",
                        "DLF Phase 5", "Gurugram", "Haryana", PropertyType.PENTHOUSE, "Limited",
                        "3.1", "20", "1.9", 7, "10400", 6, 7, null, null, true,
                        List.of("Double-height living with wrap terrace", "Aravalli-facing on a high floor", "One of only nine sky villas", "Club Camellias membership conveys")),
                        terms("920000000", 1840, 10),
                        images("1613490493576-7fde63acd811", "1613977257363-707ba9348227", "1600573472550-8090b5e0745e"),
                        PropertyStatus.OPEN, 54, 0),
                new Seed(profile("Amrita Shergill Marg Bungalow", "A Lutyens landmark — scarcity that compounds",
                        "A bungalow-zone landmark on one of Delhi's most protected streets. Scarcity that compounds quietly for decades.",
                        "Lutyens", "New Delhi", "Delhi", PropertyType.BUNGALOW, "Heritage",
                        "3.2", "20", "1.8", 8, "34848", 8, 9, "Diplomatic residence", "4930000", true,
                        List.of("0.8-acre plot in the Lutyens Bungalow Zone", "Leased as a diplomatic residence", "Fewer than 1,000 such bungalows exist", "Clean, litigation-free title")),
                        terms("1850000000", 1850, 10),
                        images("1600585154340-be6161a56a0c", "1580587771525-78b9dba3b914", "1600047509807-ba8f99d2cdde"),
                        PropertyStatus.OPEN, 91, 0),
                new Seed(profile("Yamuna Expressway Land Parcel", "Pre-launch land on the Jewar airport corridor",
                        "A 6-acre agricultural parcel on the Yamuna Expressway, 9 km from Noida International Airport, assembled ahead of the corridor's master-plan rezoning.",
                        "Sector 22D, YEIDA", "Greater Noida", "Uttar Pradesh", PropertyType.LAND, "Pre-launch",
                        "0.0", "20", "2.6", 5, "261360", null, null, null, null, false,
                        List.of("9 km from Noida International Airport", "Clear title with mutation complete", "Rezoning-led appreciation thesis", "5-year planned exit to developer")),
                        terms("180000000", 1800, 10),
                        images("1500382017468-9049fed747ef", "1625244724120-1fd1d34d00f6"),
                        PropertyStatus.COMING_SOON, 0, 0));
    }

    private static PropertyProfile profile(String name, String tagline, String blurb, String locality, String city,
                                           String state, PropertyType type, String tag, String yield, String promisedReturn,
                                           String multiple, int years, String area, Integer beds, Integer baths,
                                           String tenant, String monthlyRent, boolean featured, List<String> highlights) {
        return new PropertyProfile(name, tagline, DESCRIPTION_STYLE.formatted(blurb), locality, city, state, type, tag,
                new BigDecimal(yield), new BigDecimal(promisedReturn), null, new BigDecimal(multiple), years, new BigDecimal(area), beds,
                baths, tenant, monthlyRent == null ? null : new BigDecimal(monthlyRent), featured, highlights);
    }

    private static OfferingTerms terms(String assetValue, int totalUnits, int minUnits) {
        return new OfferingTerms(new BigDecimal(assetValue), totalUnits, minUnits);
    }

    private static List<String> images(String... ids) {
        return java.util.Arrays.stream(ids)
                .map(id -> "https://images.unsplash.com/photo-%s?w=1800&q=80&auto=format&fit=crop".formatted(id))
                .toList();
    }
}
