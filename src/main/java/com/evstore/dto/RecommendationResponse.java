package com.evstore.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

//   PB18 - personalised recommendations returned to the chat widget
public class RecommendationResponse {

    private String summary;
    private String source; // "gemini" or "matching-engine"
    private List<Item> recommendations = new ArrayList<>();

    public RecommendationResponse() {
    }

    public RecommendationResponse(String summary, String source, List<Item> recommendations) {
        this.summary = summary;
        this.source = source;
        this.recommendations = recommendations;
    }

    public String getSummary() {
        return summary;
    }

    public void setSummary(String summary) {
        this.summary = summary;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public List<Item> getRecommendations() {
        return recommendations;
    }

    public void setRecommendations(List<Item> recommendations) {
        this.recommendations = recommendations;
    }

    public static class Item {
        private Long vehicleId;
        private String title;
        private BigDecimal price;
        private String reason;

        public Item() {
        }

       
        public Item(Long vehicleId, String title, BigDecimal price, String reason) {
            this.vehicleId = vehicleId;
            this.title = title;
            this.price = price;
            this.reason = reason;
        }

        public Long getVehicleId() {
            return vehicleId;
        }

        public void setVehicleId(Long vehicleId) {
            this.vehicleId = vehicleId;
        }

        public String getTitle() {
            return title;
        }

        public void setTitle(String title) {
            this.title = title;
        }

        public BigDecimal getPrice() {
            return price;
        }

        public void setPrice(BigDecimal price) {
            this.price = price;
        }

        public String getReason() {
            return reason;
        }

        public void setReason(String reason) {
            this.reason = reason;
        }
    }
}
