
package com.evstore.dto;

import java.util.List;

public class VehicleReviewSummaryResponse {

    private double averageRating;

    private long reviewCount;

    private boolean loggedIn;

    private boolean canReview;

    private ReviewResponse currentUserReview;

    private List<ReviewResponse> reviews;


    public VehicleReviewSummaryResponse(
            double averageRating,
            long reviewCount,
            boolean loggedIn,
            boolean canReview,
            ReviewResponse currentUserReview,
            List<ReviewResponse> reviews) {

        this.averageRating = averageRating;
        this.reviewCount = reviewCount;
        this.loggedIn = loggedIn;
        this.canReview = canReview;
        this.currentUserReview = currentUserReview;
        this.reviews = reviews;

    }


    public double getAverageRating() {
        return averageRating;
    }

    public long getReviewCount() {
        return reviewCount;
    }

    public boolean isLoggedIn() {
        return loggedIn;
    }

    public boolean isCanReview() {
        return canReview;
    }

    public ReviewResponse getCurrentUserReview() {
        return currentUserReview;
    }

    public List<ReviewResponse> getReviews() {
        return reviews;
    }
}
