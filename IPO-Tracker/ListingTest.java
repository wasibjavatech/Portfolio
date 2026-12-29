import java.time.LocalDate;

public class ListingTest {
    public static void main(String[] args) {
        LocalDate start = LocalDate.of(2026, 12, 30);
        var ipo = new Listing(1, "Example", start, start.plusDays(2), start.plusDays(5), 100, 110, 50);
        String[] expected = {"Upcoming", "Open", "Open", "Open", "Closed", "Closed", "Listed"};
        for (int offset = -1; offset <= 5; offset++) {
            if (!ipo.status(start.plusDays(offset)).equals(expected[offset + 1]))
                throw new AssertionError("Wrong status at offset " + offset);
        }
        try {
            new Listing(2, "Invalid", start, start, start, 10, 20, 5);
            throw new AssertionError("Accepted listing on closing day");
        } catch (IllegalArgumentException expectedError) {
            System.out.println("Status and date checks passed.");
        }
    }
}
