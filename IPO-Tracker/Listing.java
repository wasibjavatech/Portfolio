import java.time.LocalDate;
import java.util.Map;

record Listing(int id, String company, LocalDate opens, LocalDate closes,
               LocalDate lists, int low, int high, int lot) {

    Listing {
        company = company.strip().replaceAll("\\s+", " ");
        if (!company.matches("[\\p{L}\\p{N} .&()'-]{2,70}"))
            throw new IllegalArgumentException("Use a company name of 2–70 letters, numbers or common punctuation marks.");
        if (closes.isBefore(opens) || !lists.isAfter(closes))
            throw new IllegalArgumentException("Close on or after opening, then list after closing.");
        if (low < 1 || high < low || lot < 1)
            throw new IllegalArgumentException("Check the price range and lot size. Use positive whole numbers.");
    }

    static Listing from(int id, Map<String, String> fields) {
        return new Listing(id, fields.getOrDefault("company", ""),
                LocalDate.parse(fields.getOrDefault("opens", "")),
                LocalDate.parse(fields.getOrDefault("closes", "")),
                LocalDate.parse(fields.getOrDefault("lists", "")),
                Integer.parseInt(fields.get("low")), Integer.parseInt(fields.get("high")),
                Integer.parseInt(fields.get("lot")));
    }

    String status(LocalDate day) {
        if (day.isBefore(opens)) return "Upcoming";
        if (!day.isAfter(closes)) return "Open";
        if (day.isBefore(lists)) return "Closed";
        return "Listed";
    }

    String json(LocalDate today) {
        // Validation excludes quotes, backslashes and control characters in company names.
        return """
            {"id":%d,"company":"%s","opens":"%s","closes":"%s","lists":"%s","low":%d,"high":%d,"lot":%d,"status":"%s"}
            """.formatted(id, company, opens, closes, lists, low, high, lot, status(today));
    }
}
