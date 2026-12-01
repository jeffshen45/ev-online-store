package com.evstore.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.evstore.model.Vehicle;
import com.evstore.repository.VehicleRepository;

@Service
public class GeminiChatService {

    private final VehicleRepository vehicleRepository;
    private final RestClient restClient;
    private final String geminiApiKey;

    public GeminiChatService(VehicleRepository vehicleRepository, @Value("${gemini.api.key:}") String geminiApiKey) {
        this.vehicleRepository = vehicleRepository;
        this.geminiApiKey = geminiApiKey;
        this.restClient = RestClient.builder().build();
    }

    public String getVehicleCatalogContext() {
        List<Vehicle> vehicles = vehicleRepository.findAll();
        if (vehicles.isEmpty()) {
            return "No vehicles currently in database inventory.";
        }

        StringBuilder catalogBuilder = new StringBuilder();

        for (Vehicle v : vehicles) {
            String price = "N/A";
            if (v.getPrice() != null) {
                price = v.getPrice().toPlainString();
            }

            String fuel = "N/A";
            if (v.getFuelType() != null) {
                fuel = v.getFuelType().getLabel();
            }

            String condition = "N/A";
            if (v.getCondition() != null) {
                condition = v.getCondition().getLabel();
            }

            String availability = "Available";
            if (v.getAvailability() != null) {
                availability = v.getAvailability().getLabel();
            }

            String colour = "N/A";
            if (v.getColour() != null) {
                colour = v.getColour();
            }

            catalogBuilder.append(String.format("- %d %s %s | Price: $%s | Mileage: %d km | Fuel: %s | Condition: %s | Availability: %s | Color: %s\n",v.getModelYear(),v.getMake(),v.getModel(),price,v.getMileage(),fuel,condition,availability,colour));
        }

        return catalogBuilder.toString().trim();
    }


    public String generateResponse(String userMessage) {
        if (userMessage == null || userMessage.trim().isEmpty()) {
            return "Hello! How can I assist you with our electric vehicle inventory today?";
        }

        String inventoryContext = getVehicleCatalogContext();
        
        String systemInstruction = "You are the EV Online Store AI assistant. " + "Help customers explore and find electric or hybrid vehicles from our inventory. " + "You only have access to vehicle data. You NEVER have access to customer accounts, passwords, or personal user data. " + "Current Available Vehicles in Store Database:\n" + inventoryContext + "\n\n" + "Answer accurately based only on this inventory and general EV guidance. Keep answers concise, helpful, and polite.";

        if (geminiApiKey != null && !geminiApiKey.trim().isEmpty()) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" + geminiApiKey.trim();

                Map<String, Object> requestBody = Map.of(
                        "contents", List.of(
                                Map.of("role", "user", "parts", List.of(Map.of("text", systemInstruction + "\n\nCustomer question: " + userMessage)))
                        )
                );

                Map responseMap = restClient.post()
                        .uri(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(requestBody)
                        .retrieve()
                        .body(Map.class);

                if (responseMap != null && responseMap.containsKey("candidates")) {
                    List candidates = (List) responseMap.get("candidates");
                    if (!candidates.isEmpty()) {
                        Map firstCandidate = (Map) candidates.get(0);
                        Map content = (Map) firstCandidate.get("content");
                        
                        if (content != null && content.containsKey("parts")) {
                            List parts = (List) content.get("parts");
                            
                            if (!parts.isEmpty()) {
                                Map firstPart = (Map) parts.get(0);
                                Object text = firstPart.get("text");
                                
                                if (text != null) {
                                    return text.toString().trim();
                                }
                            }
                        }
                    }
                }
            } catch (Exception e) {
                // faall back gracefully to catalog matching
            }
        }

        return generateCatalogFallback(userMessage, inventoryContext);
    }

    private String generateCatalogFallback(String query, String catalog) {
        String lower = query.toLowerCase();
        if (lower.contains("account") || lower.contains("password") || lower.contains("user") || lower.contains("email")) {
            return "I am strictly authorized to assist with vehicle inventory and specifications. I do not have access to customer accounts or sensitive details.";
        }
        
        
        if (lower.contains("hello") || lower.contains("hi") || lower.contains("hey")) {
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
}
