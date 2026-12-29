import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.*;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.stream.Collectors;
import static java.nio.charset.StandardCharsets.UTF_8;

public class Tracker {
    static final String HOST = "127.0.0.1:8080";
    static final Path FILE = Path.of("listings.tsv");
    static final Map<Integer, Listing> listings = new LinkedHashMap<>();
    static int nextId = 1;

    public static void main(String[] args) throws IOException {
        load();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 8080), 0);
        server.createContext("/", Tracker::handle);
        server.start();
        System.out.println("IPO Tracker running at http://" + HOST + " (Ctrl+C to stop)");
    }

    static LocalDate today() {
        return LocalDate.now(ZoneId.of("Asia/Kolkata"));
    }

    static void load() throws IOException {
        if (Files.exists(FILE)) {
            for (String row : Files.readAllLines(FILE)) {
                String[] v = row.split("\\t");
                int id = Integer.parseInt(v[0]);
                listings.put(id, new Listing(id, v[1], LocalDate.parse(v[2]), LocalDate.parse(v[3]),
                        LocalDate.parse(v[4]), Integer.parseInt(v[5]), Integer.parseInt(v[6]), Integer.parseInt(v[7])));
                nextId = Math.max(nextId, id + 1);
            }
            return;
        }
        LocalDate d = today();
        listings.put(1, new Listing(1, "Juniper Loom", d.minusDays(1), d.plusDays(2), d.plusDays(6), 120, 128, 110));
        listings.put(2, new Listing(2, "Copperleaf Transit", d.plusDays(3), d.plusDays(5), d.plusDays(9), 210, 225, 60));
        listings.put(3, new Listing(3, "Orchid Grid", d.minusDays(5), d.minusDays(1), d.plusDays(2), 72, 78, 180));
        listings.put(4, new Listing(4, "Pebble Works", d.minusDays(11), d.minusDays(8), d.minusDays(4), 310, 325, 45));
        nextId = 5;
        save(listings);
    }

    static void save(Map<Integer, Listing> updated) throws IOException {
        var rows = new ArrayList<String>();
        for (Listing item : updated.values()) {
            rows.add(String.join("\t", "" + item.id(), item.company(), item.opens().toString(),
                    item.closes().toString(), item.lists().toString(), "" + item.low(), "" + item.high(), "" + item.lot()));
        }
        Path tmp = Files.createTempFile(Path.of("."), "listings-", ".tmp");
        try {
            Files.write(tmp, rows);
            Files.move(tmp, FILE, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(tmp);
        }
    }

    static void handle(HttpExchange request) throws IOException {
        try (request) {
            if (!HOST.equals(request.getRequestHeaders().getFirst("Host"))) {
                reply(request, 403, "Use http://" + HOST);
                return;
            }
            String path = request.getRequestURI().getPath();
            if (path.equals("/api/ipos") || path.matches("/api/ipos/[0-9]+")) {
                try {
                    api(request, path);
                } catch (NumberFormatException | DateTimeException e) {
                    reply(request, 400, "Check dates and whole numbers.");
                } catch (IllegalArgumentException e) {
                    reply(request, 400, e.getMessage());
                } catch (IOException e) {
                    reply(request, 500, "Unable to read or save the data.");
                }
                return;
            }
            String file = switch (path) {
                case "/" -> "index.html";
                case "/app.js" -> "app.js";
                case "/style.css" -> "style.css";
                default -> null;
            };
            if (file == null) {
                reply(request, 404, "Page not found.");
                return;
            }
            String type = file.endsWith("js") ? "text/javascript" : file.endsWith("css") ? "text/css" : "text/html";
            request.getResponseHeaders().set("Content-Type", type + "; charset=utf-8");
            reply(request, 200, Files.readString(Path.of("web", file)));
        }
    }

    static synchronized void api(HttpExchange request, String path) throws IOException {
        String method = request.getRequestMethod();
        boolean collection = path.equals("/api/ipos");
        if (collection && method.equals("GET")) {
            LocalDate date = today();
            String json = listings.values().stream().map(item -> item.json(date))
                    .collect(Collectors.joining(",", "[", "]"));
            request.getResponseHeaders().set("Content-Type", "application/json");
            reply(request, 200, json);
            return;
        }
        if (!(collection ? method.equals("POST") : Set.of("PUT", "DELETE").contains(method))) {
            reply(request, 405, "Method not allowed.");
            return;
        }
        if (!("http://" + HOST).equals(request.getRequestHeaders().getFirst("Origin"))) {
            reply(request, 403, "Changes must come from the local app.");
            return;
        }
        int id = collection ? nextId : Integer.parseInt(path.substring(path.lastIndexOf('/') + 1));
        if (!collection && !listings.containsKey(id)) {
            reply(request, 404, "Listing no longer exists.");
            return;
        }
        var updated = new LinkedHashMap<>(listings);
        if (method.equals("DELETE")) {
            updated.remove(id);
        } else {
            byte[] body = request.getRequestBody().readNBytes(4097);
            if (body.length > 4096) {
                reply(request, 413, "Form too large.");
                return;
            }
            var fields = new HashMap<String, String>();
            for (String pair : new String(body, UTF_8).split("&")) {
                String[] parts = pair.split("=", 2);
                if (parts.length == 2) fields.put(parts[0], URLDecoder.decode(parts[1], UTF_8));
            }
            Listing item = Listing.from(id, fields);
            for (Listing other : listings.values()) {
                if (other.id() != id && other.company().equalsIgnoreCase(item.company())) {
                    reply(request, 409, "There is already a listing for this company.");
                    return;
                }
            }
            updated.put(id, item);
        }
        save(updated);
        listings.clear();
        listings.putAll(updated);
        if (collection) nextId++;
        reply(request, collection ? 201 : 200, "Saved");
    }

    static void reply(HttpExchange request, int status, String text) throws IOException {
        byte[] bytes = text.getBytes(UTF_8);
        request.getResponseHeaders().set("Cache-Control", "no-store");
        request.sendResponseHeaders(status, bytes.length);
        request.getResponseBody().write(bytes);
    }
}
