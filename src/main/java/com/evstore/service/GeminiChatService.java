package com.evstore.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClient;

import com.evstore.dto.RecommendationRequest.ChatTurn;
import com.evstore.dto.RecommendationResponse;
import com.evstore.model.PurchaseRecord;
import com.evstore.model.Vehicle;
import com.evstore.repository.VehicleRepository;

@Service
public class GeminiChatService {

    private static final Logger log = LoggerFactory.getLogger(GeminiChatService.class);
    private static final int MAX_RECOMMENDATIONS = 3;

    private final VehicleRepository vehicleRepository;
    private final RestClient restClient;
    private final String geminiApiKey;

    // gemini-1.5-flash was shut down by Google, so the model is now configurable.
    // "gemini-flash-latest" always points at Google's current Flash model.
    @Value("${gemini.model:gemini-flash-lite-latest}")
    private String geminiModel = "gemini-flash-lite-latest";

    // backup model tried when the main one is overloaded (503) or rate limited (429)
    @Value("${gemini.backup-model:gemini-flash-latest}")
    private String geminiBackupModel = "gemini-flash-latest";

    public GeminiChatService(VehicleRepository vehicleRepository, @Value("${gemini.api.key:}") String geminiApiKey) {
        this.vehicleRepository = vehicleRepository;
        this.geminiApiKey = geminiApiKey;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));  // 5 s to reach Google
        requestFactory.setReadTimeout(Duration.ofSeconds(12));    // 12 s max per answer
        this.restClient = RestClient.builder().requestFactory(requestFactory).build();
    }

    public String getVehicleCatalogContext() {
        List<Vehicle> vehicles = vehicleRepository.findAll();
        if (vehicles.isEmpty()) {
            return "No vehicles currently in database inventory.";
        }

        StringBuilder catalogBuilder = new StringBuilder();
        for (Vehicle v : vehicles) {
            catalogBuilder.append("- ").append(describeVehicle(v)).append("\n");
        }
        return catalogBuilder.toString().trim();
    }

    // one-line description of a vehicle, shared by chat and recommendations
    private String describeVehicle(Vehicle v) {
        String price = v.getPrice() != null ? v.getPrice().toPlainString() : "N/A";
        String fuel = v.getFuelType() != null ? v.getFuelType().getLabel() : "N/A";
        String condition = v.getCondition() != null ? v.getCondition().getLabel() : "N/A";
        String availability = v.getAvailability() != null ? v.getAvailability().getLabel() : "Available";
        String colour = v.getColour() != null ? v.getColour() : "N/A";
        String horsepower = v.getHorsepower() != null ? v.getHorsepower() + " hp" : "N/A";
        String seats = v.getSeatingCapacity() != null ? v.getSeatingCapacity() + " seats" : "N/A";

        return String.format("%d %s %s | Price: $%s | Mileage: %d km | Fuel: %s | Condition: %s | Availability: %s | Color: %s | Power: %s | Seating: %s",
                v.getModelYear(), v.getMake(), v.getModel(), price, v.getMileage(), fuel, condition, availability, colour, horsepower, seats);
    }

    public String generateResponse(String userMessage) {
        if (userMessage == null || userMessage.trim().isEmpty()) {
            return "Hello! How can I assist you with our electric vehicle inventory today?";
        }

        String inventoryContext = getVehicleCatalogContext();

        String systemInstruction = "You are the EV Online Store AI assistant. " + "Help customers explore and find electric or hybrid vehicles from our inventory. " + "You only have access to vehicle data. You NEVER have access to customer accounts, passwords, or personal user data. " + "Current Available Vehicles in Store Database:\n" + inventoryContext + "\n\n" + "Vehicles marked Sold or Reserved are NOT for sale: never count or suggest them as available options (you may mention they are sold if asked). " + "Answer accurately based only on this inventory and general EV guidance. Keep answers concise, helpful, and polite. Reply in plain text only: no markdown, no asterisks, no bullet symbols.";

        String reply = callGemini(systemInstruction + "\n\nCustomer question: " + userMessage);
        if (reply != null) {
            return reply;
        }
        return generateCatalogFallback(userMessage, inventoryContext);
    }

    // Sends one prompt to Gemini. Returns null when there is no key or every attempt fails,
    // so callers can fall back to the offline logic.
    // If the main model is busy, slow (timeout) or unreachable, the backup model is tried once.
    private String callGemini(String prompt) {
        if (geminiApiKey == null || geminiApiKey.trim().isEmpty()) {
            return null;
        }

        List<String> attempts = new ArrayList<>();
        attempts.add(geminiModel);
        if (geminiBackupModel != null && !geminiBackupModel.isBlank() && !geminiBackupModel.equals(geminiModel)) {
            attempts.add(geminiBackupModel);
        }

        for (int i = 0; i < attempts.size(); i++) {
            String model = attempts.get(i);
            long started = System.currentTimeMillis();
            try {
                String text = requestGemini(model, prompt);
                log.info("Gemini answered with {} in {} ms", model, System.currentTimeMillis() - started);
                if (text != null) {
                    return text;
                }
                log.warn("Gemini returned no text for model {}", model);
            } catch (HttpStatusCodeException e) {
                int status = e.getStatusCode().value();
                log.warn("Gemini call failed (model {}, attempt {}/{}): HTTP {}", model, i + 1, attempts.size(), status);
                boolean busy = status == 503 || status == 429 || status >= 500;
                if (!busy) {
                    return null; // bad key or bad request: another model will not help
                }
            } catch (Exception e) {
                // includes timeouts: move on to the backup model
                log.warn("Gemini call failed (model {}, attempt {}/{}) after {} ms: {}", model, i + 1, attempts.size(),
                        System.currentTimeMillis() - started, e.getMessage());
            }
        }
        return null;
    }

    private String requestGemini(String model, String prompt) {
        String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("role", "user", "parts", List.of(Map.of("text", prompt)))
                )
        );

        Map responseMap = restClient.post()
                .uri(url)
                .header("x-goog-api-key", geminiApiKey.trim())
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(Map.class);

        if (responseMap != null && responseMap.containsKey("candidates")) {
            List candidates = (List) responseMap.get("candidates");
            if (!candidates.isEmpty()) {
                Map content = (Map) ((Map) candidates.get(0)).get("content");
                if (content != null && content.containsKey("parts")) {
                    List parts = (List) content.get("parts");
                    if (!parts.isEmpty()) {
                        Object text = ((Map) parts.get(0)).get("text");
                        if (text != null) {
                            return text.toString().trim();
                        }
                    }
                }
            }
        }
        return null;
    }

    private String generateCatalogFallback(String query, String catalog) {
        String lower = query.toLowerCase();
        if (lower.contains("account") || lower.contains("password") || lower.contains("user") || lower.contains("email")) {
            return "I am strictly authorized to assist with vehicle inventory and specifications. I do not have access to customer accounts or sensitive details.";
        }

        if (lower.matches(".*\\b(hello|hi|hey)\\b.*")) {
            return "Hello! Welcome to EV Online Store. Here are the vehicles we currently have available in stock:\n\n" + catalog + "\n\nFeel free to ask about any model, pricing, or mileage!";
        }

        if (lower.contains("list") || lower.contains("inventory") || lower.contains("what cars") || lower.contains("available") || lower.contains("all")) {
            return "Here is our current vehicle inventory:\n\n" + catalog;
        }

        if (lower.contains("price") || lower.contains("cost") || lower.contains("cheap")) {
            return "Here are the pricing and specifications from our inventory:\n\n" + catalog;
        }

        return "I can help you browse our EV catalog and compare models. Here is what we have in store right now:\n\n" + catalog;
    }

    // ---------------------------------------------------------------------
    // PB18 - Personalised recommendations / smart matching engine
    // ---------------------------------------------------------------------

    /**
     * Recommends up to 3 in-stock vehicles for a logged-in customer, using their
     * purchase history and the current chat conversation. Only vehicle data and
     * the vehicles they bought are used; no name, email or password ever reaches the LLM.
     */
    public RecommendationResponse recommendVehicles(List<PurchaseRecord> purchases, List<ChatTurn> conversation) {
        List<PurchaseRecord> history = purchases != null ? purchases : List.of();

        Set<Long> alreadyBought = new HashSet<>();
        for (PurchaseRecord p : history) {
            if (p.getVehicleId() != null) {
                alreadyBought.add(p.getVehicleId());
            }
        }

        // candidates = vehicles that exist, are for sale, and were not bought by this customer
        Map<Long, Vehicle> candidates = new LinkedHashMap<>();
        for (Vehicle v : vehicleRepository.findAll()) {
            boolean forSale = v.getAvailability() == null || v.getAvailability() == Vehicle.AvailabilityStatus.AVAILABLE;
            if (v.getId() != null && forSale && !alreadyBought.contains(v.getId())) {
                candidates.put(v.getId(), v);
            }
        }

        if (candidates.isEmpty()) {
            return new RecommendationResponse("There are no vehicles available to recommend right now. Please check back soon.", "matching-engine", new ArrayList<>());
        }

        String customerText = customerMessages(conversation);

        RecommendationResponse fromLlm = recommendWithGemini(candidates, history, conversation);
        if (fromLlm != null) {
            return fromLlm;
        }
        return recommendWithMatchingEngine(candidates, history, customerText);
    }

    private RecommendationResponse recommendWithGemini(Map<Long, Vehicle> candidates, List<PurchaseRecord> history, List<ChatTurn> conversation) {
        if (geminiApiKey == null || geminiApiKey.trim().isEmpty()) {
            return null;
        }

        StringBuilder prompt = new StringBuilder();
        prompt.append("You are the recommendation engine for the EV Online Store. ")
              .append("Pick the best vehicles for this customer ONLY from the candidate list below. ")
              .append("Never invent vehicles and never mention personal or account information.\n\n");

        prompt.append("Candidate vehicles (in stock):\n");
        for (Map.Entry<Long, Vehicle> e : candidates.entrySet()) {
            prompt.append("ID ").append(e.getKey()).append(": ").append(describeVehicle(e.getValue())).append("\n");
        }

        prompt.append("\nCustomer purchase history:\n");
        if (history.isEmpty()) {
            prompt.append("No previous purchases.\n");
        } else {
            for (PurchaseRecord p : history) {
                prompt.append("- ").append(describePurchase(p)).append("\n");
            }
        }

        prompt.append("\nRecent chat conversation:\n").append(conversationTranscript(conversation)).append("\n");

        prompt.append("\nReply with plain text only, no markdown. Use exactly this format:\n")
              .append("SUMMARY|one short sentence on what you looked for\n")
              .append("ID|one short sentence explaining why this vehicle fits the customer\n")
              .append("Give between 1 and ").append(MAX_RECOMMENDATIONS)
              .append(" ID lines, best match first, using only IDs from the candidate list.");

        String reply = callGemini(prompt.toString());
        if (reply == null) {
            return null;
        }

        String summary = "Here are vehicles picked for you based on your purchases and our conversation.";
        List<RecommendationResponse.Item> items = new ArrayList<>();
        Set<Long> used = new HashSet<>();

        for (String rawLine : reply.split("\\r?\\n")) {
            String line = rawLine.trim().replace("*", "");
            int bar = line.indexOf('|');
            if (bar < 0) {
                continue;
            }
            String key = line.substring(0, bar).trim();
            String value = line.substring(bar + 1).trim();

            if (key.equalsIgnoreCase("SUMMARY")) {
                if (!value.isEmpty()) {
                    summary = value;
                }
                continue;
            }

            Long id = parseId(key);
            // guardrail: drop anything the LLM made up or repeated
            if (id == null || !candidates.containsKey(id) || used.contains(id)) {
                continue;
            }
            used.add(id);
            items.add(toItem(candidates.get(id), value.isEmpty() ? "Matches what you are looking for." : value));
            if (items.size() == MAX_RECOMMENDATIONS) {
                break;
            }
        }

        if (items.isEmpty()) {
            log.warn("Gemini recommendation reply had no valid vehicle IDs; using matching engine instead");
            return null;
        }
        return new RecommendationResponse(summary, "gemini", items);
    }

    // Offline smart matching: scores each candidate against signals from the chat and purchase history.
    RecommendationResponse recommendWithMatchingEngine(Map<Long, Vehicle> candidates, List<PurchaseRecord> history, String customerText) {
        String text = customerText.toLowerCase(Locale.ROOT);
        BigDecimal budget = extractBudget(text);

        Set<String> pastMakes = new HashSet<>();
        BigDecimal pastTotal = BigDecimal.ZERO;
        int pastCount = 0;
        for (PurchaseRecord p : history) {
            if (p.getMake() != null) {
                pastMakes.add(p.getMake().toLowerCase(Locale.ROOT));
            }
            if (p.getFinalPrice() != null) {
                pastTotal = pastTotal.add(p.getFinalPrice());
                pastCount++;
            }
        }
        BigDecimal pastAverage = pastCount > 0 ? pastTotal.divide(BigDecimal.valueOf(pastCount), 2, RoundingMode.HALF_UP) : null;

        List<Scored> scored = new ArrayList<>();
        for (Vehicle v : candidates.values()) {
            int score = 0;
            List<String> reasons = new ArrayList<>();
            String make = v.getMake() != null ? v.getMake().toLowerCase(Locale.ROOT) : "";
            String model = v.getModel() != null ? v.getModel().toLowerCase(Locale.ROOT) : "";

            if (budget != null && v.getPrice() != null) {
                if (v.getPrice().compareTo(budget) <= 0) {
                    score += 3;
                    reasons.add("fits your budget of $" + budget.toPlainString());
                } else {
                    score -= 3;
                }
            }
            if (!make.isEmpty() && text.contains(make)) {
                score += 4;
                reasons.add("it's the " + v.getMake() + " brand you asked about");
            }
            if (!model.isEmpty() && text.contains(model)) {
                score += 2;
            }
            if (v.getFuelType() == Vehicle.FuelType.HYBRID && text.contains("hybrid")) {
                score += 2;
                reasons.add("it's a hybrid like you wanted");
            }
            if (v.getFuelType() == Vehicle.FuelType.ELECTRIC && (text.contains("electric") || text.matches(".*\\bev\\b.*"))) {
                score += 2;
                reasons.add("it's fully electric");
            }
            if (v.getCondition() == Vehicle.Condition.FACTORY_NEW && text.contains("new")) {
                score += 1;
                reasons.add("it's factory new");
            }
            if ((v.getCondition() == Vehicle.Condition.USED || v.getCondition() == Vehicle.Condition.LIGHTLY_USED) && text.contains("used")) {
                score += 1;
                reasons.add("it's a pre-owned option");
            }
            if (v.getSeatingCapacity() != null && v.getSeatingCapacity() >= 5
                    && (text.contains("family") || text.contains("seat") || text.contains("space") || text.contains("kids"))) {
                score += 2;
                reasons.add("it seats " + v.getSeatingCapacity());
            }
            if (v.getHorsepower() != null && v.getHorsepower() >= 300
                    && (text.contains("fast") || text.contains("performance") || text.contains("power") || text.contains("sport"))) {
                score += 2;
                reasons.add("it has " + v.getHorsepower() + " hp");
            }
            if (!make.isEmpty() && pastMakes.contains(make)) {
                score += 2;
                reasons.add("you've bought a " + v.getMake() + " before");
            }
            if (pastAverage != null && v.getPrice() != null && withinPercent(v.getPrice(), pastAverage, 30)) {
                score += 1;
                reasons.add("it's in the price range of your past purchases");
            }

            scored.add(new Scored(v, score, reasons));
        }

        scored.sort(Comparator.comparingInt((Scored s) -> s.score).reversed()
                .thenComparing(s -> s.vehicle.getPrice() != null ? s.vehicle.getPrice() : BigDecimal.valueOf(Long.MAX_VALUE)));

        List<RecommendationResponse.Item> items = new ArrayList<>();
        for (Scored s : scored) {
            if (items.size() == MAX_RECOMMENDATIONS) {
                break;
            }
            String reason = s.reasons.isEmpty()
                    ? "A well-priced vehicle currently in stock."
                    : capitalize(String.join(", and ", s.reasons.subList(0, Math.min(2, s.reasons.size())))) + ".";
            items.add(toItem(s.vehicle, reason));
        }

        String summary = (history.isEmpty() && text.isBlank())
                ? "Tell me your budget or what you need (family, range, hybrid...) for sharper picks. Here are strong options in stock:"
                : "Here are the best matches from our inventory based on your purchases and our conversation:";
        return new RecommendationResponse(summary, "matching-engine", items);
    }

    private static class Scored {
        final Vehicle vehicle;
        final int score;
        final List<String> reasons;

        Scored(Vehicle vehicle, int score, List<String> reasons) {
            this.vehicle = vehicle;
            this.score = score;
            this.reasons = reasons;
        }
    }

    private RecommendationResponse.Item toItem(Vehicle v, String reason) {
        String title = v.getModelYear() + " " + v.getMake() + " " + v.getModel();
        return new RecommendationResponse.Item(v.getId(), title, v.getPrice(), reason);
    }

    // only vehicle facts from a purchase; never customer details
    private String describePurchase(PurchaseRecord p) {
        StringBuilder sb = new StringBuilder();
        sb.append(p.getModelYear()).append(" ").append(p.getMake()).append(" ").append(p.getModel());
        if (p.getFinalPrice() != null) {
            sb.append(" for $").append(p.getFinalPrice().toPlainString());
        }
        if (p.getSelections() != null && !p.getSelections().isEmpty()) {
            sb.append(" with options ").append(p.getSelections());
        }
        return sb.toString();
    }

    private String conversationTranscript(List<ChatTurn> conversation) {
        if (conversation == null || conversation.isEmpty()) {
            return "(no conversation yet)";
        }
        StringBuilder sb = new StringBuilder();
        int start = Math.max(0, conversation.size() - 10); // last 10 turns is plenty of context
        for (ChatTurn turn : conversation.subList(start, conversation.size())) {
            if (turn == null || turn.getText() == null) {
                continue;
            }
            String role = "user".equalsIgnoreCase(turn.getRole()) ? "Customer" : "Assistant";
            String body = turn.getText().length() > 500 ? turn.getText().substring(0, 500) + "..." : turn.getText();
            sb.append(role).append(": ").append(body).append("\n");
        }
        return sb.toString().trim();
    }

    private String customerMessages(List<ChatTurn> conversation) {
        if (conversation == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        for (ChatTurn turn : conversation) {
            if (turn != null && "user".equalsIgnoreCase(turn.getRole()) && turn.getText() != null) {
                sb.append(turn.getText()).append(" ");
            }
        }
        return sb.toString();
    }

    // finds a budget like "under 40000", "$40,000" or "40k"
    static BigDecimal extractBudget(String text) {
        Matcher m = Pattern.compile("\\$?\\s?(\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)\\s?(k\\b)?").matcher(text);
        BigDecimal best = null;
        while (m.find()) {
            String digits = m.group(1).replace(",", "");
            BigDecimal value;
            try {
                value = new BigDecimal(digits);
            } catch (NumberFormatException e) {
                continue;
            }
            if (m.group(2) != null) {
                value = value.multiply(BigDecimal.valueOf(1000));
            }
            // ignore years and small numbers like seat counts
            boolean looksLikeYear = m.group(2) == null && value.compareTo(BigDecimal.valueOf(1990)) >= 0 && value.compareTo(BigDecimal.valueOf(2100)) <= 0;
            if (value.compareTo(BigDecimal.valueOf(5000)) >= 0 && !looksLikeYear) {
                best = value;
            }
        }
        return best;
    }

    private static boolean withinPercent(BigDecimal value, BigDecimal target, int percent) {
        BigDecimal margin = target.multiply(BigDecimal.valueOf(percent)).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        return value.compareTo(target.subtract(margin)) >= 0 && value.compareTo(target.add(margin)) <= 0;
    }

    private static Long parseId(String key) {
        String digits = key.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) {
            return null;
        }
        try {
            return Long.parseLong(digits);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String capitalize(String s) {
        return s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }
}
