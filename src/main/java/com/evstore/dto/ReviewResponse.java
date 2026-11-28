
package com.evstore.dto;

import java.time.LocalDateTime;

import com.evstore.model.VehicleReview;

public class ReviewResponse {

    private Long id;

    private String username;

    private Integer rating;

    private String comment;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;


    public ReviewResponse(VehicleReview review) {

        this.id = review.getId();

        this.username = review.getCustomer().getUsername();

        this.rating = review.getRating();

        this.comment = review.getComment();

        this.createdAt = review.getCreatedAt();

        this.updatedAt = review.getUpdatedAt();

    }


    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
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
