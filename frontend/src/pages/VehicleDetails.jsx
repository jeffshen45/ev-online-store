
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { apiRequest } from '../services/api'
import '../styles/store-pages.css'
import '../styles/reviews.css'


function formatCurrency(value) {

    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD'
    }).format(Number(value || 0))

}


function formatEnum(value) {

    if (!value) {
        return 'Not specified'
    }

    return value
        .toLowerCase()
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')

}


function formatMileage(value) {

    return Number(value || 0).toLocaleString('en-CA') + ' km'

}

function StarDisplay({ rating }) {

    const filled = Math.max(
        0,
        Math.min(5, Math.round(Number(rating || 0)))
    )

    return (

        <span
            className="star-display"
            aria-label={`${rating} out of 5 stars`}
        >

            {'★'.repeat(filled)}

            {'☆'.repeat(5 - filled)}

        </span>

    )

}


function VehicleDetails() {

    const { id } = useParams()
    const navigate = useNavigate()

    const [vehicle, setVehicle] = useState(null)
    const [options, setOptions] = useState({})
    const [selections, setSelections] = useState({})

    const [loading, setLoading] = useState(true)
    const [adding, setAdding] = useState(false)
    const [error, setError] = useState('')
    // Review information received from Spring Boot.
    const [reviewData, setReviewData] = useState({

        averageRating: 0,
        reviewCount: 0,

        loggedIn: false,
        canReview: false,

        currentUserReview: null,

        reviews: []
    })
    // Review form information.
    const [reviewForm, setReviewForm] = useState({
        displayName: '',
        rating: 5,
        comment: ''
    })

    const [reviewSubmitting, setReviewSubmitting] = useState(false)
    const [reviewError, setReviewError] = useState('')
    const [reviewSuccess, setReviewSuccess] = useState('')

    // Retrieve vehicle information and customization options.
    useEffect(() => {

        async function loadVehicle() {

            setLoading(true)
            setError('')

            try {

                const [vehicleData, optionData, reviewResult] = await Promise.all([

                    apiRequest(`/api/vehicles/${id}`),
                
                    apiRequest(`/api/vehicles/${id}/options`),
                
                    apiRequest(`/api/vehicles/${id}/reviews`)
                
                ])
                
                
                setVehicle(vehicleData)
                
                setOptions(optionData)
                
                setReviewData(reviewResult)
                
                
                // Prepopulate the review form when the current user
                // has already submitted a review.
                if (reviewResult.currentUserReview) {
                
                    setReviewForm({
                        displayName: reviewResult.currentUserReview.displayName || '',
                        rating: reviewResult.currentUserReview.rating,
                        comment: reviewResult.currentUserReview.comment
                    })
                
                } else {
                
                    setReviewForm({
                        displayName: '',
                        rating: 5,
                        comment: ''
                    })
                
                }

                setVehicle(vehicleData)
                setOptions(optionData)

                // Automatically select the first option in each category.
                const initialSelections = {}

                Object.entries(optionData).forEach(([category, choices]) => {

                    if (choices.length > 0) {
                        initialSelections[category] = choices[0].name
                    }

                })

                setSelections(initialSelections)

            } catch (err) {

                setError(err.message)

            } finally {

                setLoading(false)

            }

        }

        loadVehicle()

    }, [id])


    // Handle changes to customization options.
    function handleSelectionChange(category, value) {

        setSelections(current => ({
            ...current,
            [category]: value
        }))

    }


    // Calculate the displayed price, including selected options.
    const additionalPrice = Object.entries(options).reduce(
        (total, [category, choices]) => {

            const selectedOption = choices.find(
                option => option.name === selections[category]
            )

            return total + Number(selectedOption?.priceDelta || 0)

        },
        0
    )


    const totalPrice = Number(vehicle?.price || 0) + additionalPrice


    // Add the selected vehicle configuration to the cart.
    async function handleAddToCart(event) {

        event.preventDefault()

        setAdding(true)
        setError('')

        try {

            await apiRequest('/api/cart/items', {

                method: 'POST',

                body: JSON.stringify({
                    vehicleId: vehicle.id,
                    selections: selections
                })

            })

            navigate('/cart')

        } catch (err) {

            setError(err.message)

        } finally {

            setAdding(false)

        }

    }


    if (loading) {

        return (
            <main className="page-container">
                <p>Loading vehicle details...</p>
            </main>
        )

    }


    if (!vehicle) {

        return (
            <main className="page-container">

                <h1>Vehicle not found</h1>

                <p>{error || 'This vehicle could not be found.'}</p>

                <Link to="/vehicles" className="button button-secondary">
                    Back to Inventory
                </Link>

            </main>
        )

    }


    const specifications = [

        { label: 'Make', value: vehicle.make },
        { label: 'Model', value: vehicle.model },
        { label: 'Year', value: vehicle.modelYear },
        { label: 'Mileage', value: formatMileage(vehicle.mileage) },
        { label: 'Condition', value: formatEnum(vehicle.condition) },
        { label: 'Transmission', value: formatEnum(vehicle.transmission) },
        { label: 'Fuel Type', value: formatEnum(vehicle.fuelType) },
        { label: 'Colour', value: vehicle.colour },
        { label: 'Horsepower', value: vehicle.horsepower ? `${vehicle.horsepower} hp` : null },
        { label: 'Seating Capacity', value: vehicle.seatingCapacity ? `${vehicle.seatingCapacity} seats` : null },
        { label: 'Availability', value: formatEnum(vehicle.availability) }

    ]


// Update the review's public display name.
function handleDisplayNameChange(event) {

    setReviewForm(current => ({
        ...current,
        displayName: event.target.value
    }))

}


// Update the review's written comment.
function handleReviewCommentChange(event) {

    setReviewForm(current => ({

        ...current,

        comment: event.target.value

    }))

}


// Update the selected star rating.
function handleRatingChange(rating) {

    setReviewForm(current => ({

        ...current,

        rating: rating

    }))

}


// Submit or update the current customer's review.
async function handleReviewSubmit(event) {

    event.preventDefault()

    setReviewError('')

    setReviewSuccess('')

    setReviewSubmitting(true)


    // Determine whether this is a new review or an edit.
    const editing = reviewData.currentUserReview !== null


    try {

        const result = await apiRequest(

            editing
                ? `/api/vehicles/${id}/reviews/my`
                : `/api/vehicles/${id}/reviews`,

            {

                method: editing ? 'PUT' : 'POST',

                body: JSON.stringify(reviewForm)

            }

        )


        setReviewSuccess(

            editing
                ? 'Your review has been updated successfully.'
                : 'Your review has been submitted successfully.'

        )


        // Retrieve the updated average rating and review list.
        const updatedReviews = await apiRequest(
            `/api/vehicles/${id}/reviews`
        )


        setReviewData(updatedReviews)


        // Keep the form synchronized with the saved review.
        if (updatedReviews.currentUserReview) {

            setReviewForm({
                displayName: updatedReviews.currentUserReview.displayName || '',
                rating: updatedReviews.currentUserReview.rating,
                comment: updatedReviews.currentUserReview.comment
            })

        }

    } catch (err) {

        setReviewError(err.message)

    } finally {

        setReviewSubmitting(false)

    }

    }

    return (

        <main className="page-container details-page">

            <Link to="/vehicles" className="back-link">
                ← Back to Inventory
            </Link>


            <div className="details-header">

                <div>
                    <p className="eyebrow">VEHICLE DETAILS</p>

                    <h1>
                        {vehicle.modelYear} {vehicle.make} {vehicle.model}
                    </h1>

                    <p className="details-subtitle">
                        View specifications and customize your vehicle.
                    </p>
                </div>

                <div className="details-price">
                    <span>Starting price</span>
                    <strong>{formatCurrency(vehicle.price)}</strong>
                </div>

            </div>


            {error && (
                <div className="inventory-message error-message">
                    {error}
                </div>
            )}


            <div className="details-layout">


                {/* VEHICLE SPECIFICATIONS */}

                <section className="details-card">

                    <h2>Vehicle Specifications</h2>

                    <div className="spec-grid">

                        {specifications.map(spec => (

                            <div className="spec-item" key={spec.label}>

                                <span>{spec.label}</span>

                                <strong>
                                    {spec.value || 'Not specified'}
                                </strong>

                            </div>

                        ))}

                    </div>

                </section>


                {/* CUSTOMIZATION */}

                <section className="details-card customization-card">

                    <h2>Customize Your Vehicle</h2>

                    <p className="card-description">
                        Select your preferred vehicle options.
                    </p>


                    {Object.keys(options).length === 0 && (

                        <p className="no-options">
                            No customization options are currently available.
                        </p>

                    )}


                    <form onSubmit={handleAddToCart}>

                        {Object.entries(options).map(([category, choices]) => (

                            <div className="option-group" key={category}>

                                <label htmlFor={`option-${category}`}>
                                    {category}
                                </label>

                                <select
                                    id={`option-${category}`}
                                    value={selections[category] || ''}
                                    onChange={event =>
                                        handleSelectionChange(
                                            category,
                                            event.target.value
                                        )
                                    }
                                >

                                    {choices.map(option => (

                                        <option
                                            key={option.name}
                                            value={option.name}
                                        >
                                            {option.name}
                                            {' '}
                                            (+{formatCurrency(option.priceDelta)})
                                        </option>

                                    ))}

                                </select>

                            </div>

                        ))}


                        <div className="price-summary">

                            <div>
                                <span>Base Price</span>
                                <strong>{formatCurrency(vehicle.price)}</strong>
                            </div>

                            <div>
                                <span>Customization</span>
                                <strong>{formatCurrency(additionalPrice)}</strong>
                            </div>

                            <div className="final-price">
                                <span>Total Price</span>
                                <strong>{formatCurrency(totalPrice)}</strong>
                            </div>

                        </div>


                        <button
                            type="submit"
                            className="button button-primary add-cart-button"
                            disabled={
                                adding ||
                                vehicle.availability !== 'AVAILABLE'
                            }
                        >
                            {adding
                                ? 'Adding...'
                                : vehicle.availability !== 'AVAILABLE'
                                    ? 'Vehicle Unavailable'
                                    : 'Add to Cart'}
                        </button>

                    </form>

                </section>

            </div>
            
{/* CUSTOMER REVIEWS */}

<section className="reviews-section">

<div className="reviews-header">

    <div>

        <p className="eyebrow">CUSTOMER FEEDBACK</p>

        <h2>Customer Reviews</h2>

        <p>
            See what other customers think about this vehicle.
        </p>

    </div>


    <div className="rating-summary">

        {reviewData.reviewCount > 0 ? (

            <>

                <strong className="average-rating">
                    {reviewData.averageRating.toFixed(1)}
                </strong>

                <StarDisplay
                    rating={reviewData.averageRating}
                />

                <span>
                    Based on {reviewData.reviewCount}
                    {' '}
                    {reviewData.reviewCount === 1 ? 'review' : 'reviews'}
                </span>

            </>

        ) : (

            <>

                <strong className="average-rating">—</strong>

                <span>No reviews yet</span>

            </>

        )}

    </div>

</div>


{/* REVIEW FORM */}

{reviewData.canReview && (

    <div className="write-review-card">

        <h3>
            {reviewData.currentUserReview
                ? 'Edit Your Review'
                : 'Write a Review'}
        </h3>

        <p>
            Share your experience with this vehicle.
        </p>


        {reviewError && (

            <div className="inventory-message error-message">
                {reviewError}
            </div>

        )}


        {reviewSuccess && (

            <div className="testdrive-success">
                {reviewSuccess}
            </div>

        )}


        <form onSubmit={handleReviewSubmit}>

            <div className="review-display-name-field">

                <label htmlFor="reviewDisplayName">
                    Display Name
                </label>

                <input
                    id="reviewDisplayName"
                    type="text"
                    value={reviewForm.displayName}
                    onChange={handleDisplayNameChange}
                    placeholder="e.g. EV Enthusiast"
                    maxLength={40}
                    required
                />

                <small>
                    This name will be visible to other customers.
                </small>

            </div>


            <div className="review-rating-input">

                <label>Your Rating</label>

                <div
                    className="interactive-stars"
                    role="radiogroup"
                    aria-label="Choose a rating from one to five stars"
                >

                    {[1, 2, 3, 4, 5].map(star => (

                        <button

                            key={star}

                            type="button"

                            role="radio"

                            aria-checked={reviewForm.rating === star}

                            aria-label={`${star} stars`}

                            className={
                                star <= reviewForm.rating
                                    ? 'rating-star selected'
                                    : 'rating-star'
                            }

                            onClick={() => handleRatingChange(star)}

                        >

                            ★

                        </button>

                    ))}

                </div>

                <small>
                    {reviewForm.rating} out of 5 stars
                </small>

            </div>


            <div className="review-comment-field">

                <label htmlFor="reviewComment">
                    Your Review
                </label>

                <textarea

                    id="reviewComment"

                    value={reviewForm.comment}

                    onChange={handleReviewCommentChange}

                    placeholder="Share your experience with this vehicle..."

                    maxLength={2000}

                    rows={5}

                    required

                />

                <small>
                    {reviewForm.comment.length} / 2000 characters
                </small>

            </div>


            <button

                type="submit"

                className="button button-primary"

                disabled={
                    reviewSubmitting ||
                    !reviewForm.displayName.trim() ||
                    !reviewForm.comment.trim()
                }

            >

                {reviewSubmitting

                    ? 'Submitting...'

                    : reviewData.currentUserReview
                        ? 'Update Review'
                        : 'Submit Review'

                }

            </button>

        </form>

    </div>

)}


{/* CUSTOMER ELIGIBILITY MESSAGE */}

{!reviewData.loggedIn && (

    <div className="review-eligibility-message">

        <p>
            Sign in and purchase this vehicle to write a review.
        </p>

        <Link
            to="/login"
            className="button button-secondary"
        >
            Sign In
        </Link>

    </div>

)}


{reviewData.loggedIn && !reviewData.canReview && (

    <div className="review-eligibility-message">

        <p>
            Only customers who have purchased this vehicle
            can write a review.
        </p>

    </div>

)}


{/* EXISTING REVIEWS */}

<div className="review-list">

    {reviewData.reviews.length === 0 ? (

        <div className="empty-state">

            <h3>No reviews yet</h3>

            <p>
                Be the first customer to share your
                experience with this vehicle.
            </p>

        </div>

        ) : (

        reviewData.reviews.map(review => (

            <article
                className="review-card"
                key={review.id}
            >

                <div className="review-card-header">

                    <div>

                        <h3>{review.displayName || 'EV Store Customer'}</h3>

                        <span>
                            {new Date(review.createdAt)
                                .toLocaleDateString('en-CA', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                })}
                        </span>

                    </div>

                    <StarDisplay rating={review.rating} />

                </div>


                <p className="review-comment">
                    {review.comment}
                </p>


                {review.updatedAt !== review.createdAt && (

                    <small className="review-edited">
                        Edited
                    </small>

                )}

            </article>

        ))

            )}

        </div>
        </section>
                    
        </main>

    )

}

export default VehicleDetails
