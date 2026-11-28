
package com.evstore.dto;

import java.time.LocalDateTime;

import com.evstore.model.VehicleReview;

public class ReviewResponse {

    private Long id;
    private String displayName;
    private Integer rating;
    private String comment;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public ReviewResponse(VehicleReview review) {

        this.id = review.getId();

        // Do not expose the customer's account username or email.
        this.displayName =
                review.getDisplayName() == null ||
                review.getDisplayName().isBlank()
                ? "EV Store Customer"
                : review.getDisplayName();

        this.rating = review.getRating();
        this.comment = review.getComment();
        this.createdAt = review.getCreatedAt();
        this.updatedAt = review.getUpdatedAt();
    }

    public Long getId() {
        return id;
    }

    public String getDisplayName() {
        return displayName;
    }

    public Integer getRating() {
        return rating;
    }

    public String getComment() {
        return comment;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
