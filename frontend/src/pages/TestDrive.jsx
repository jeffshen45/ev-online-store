
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { apiRequest, getVehicles } from '../services/api'

import '../styles/testdrive.css'


const TIME_SLOTS = [
    '10:00 AM',
    '01:00 PM',
    '03:00 PM'
]


const INITIAL_FORM = {
    carModel: '',
    bookingDate: '',
    timeSlot: '10:00 AM',
    testDriveType: 'DEALERSHIP',
    deliveryAddress: ''
}


// Return today's date in local YYYY-MM-DD format.
function getToday() {

    const today = new Date()

    const year = today.getFullYear()

    const month = String(today.getMonth() + 1).padStart(2, '0')

    const day = String(today.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`

}


// Display a booking date in a readable format.
function formatDate(value) {

    if (!value) {
        return 'Not available'
    }

    let date

    if (Array.isArray(value)) {

        date = new Date(value[0], value[1] - 1, value[2])

    } else {

        date = new Date(`${value}T00:00:00`)

    }

    if (Number.isNaN(date.getTime())) {
        return String(value)
    }

    return date.toLocaleDateString('en-CA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    })

}


function TestDrive() {

    const [vehicles, setVehicles] = useState([])
    const [bookings, setBookings] = useState([])

    const [form, setForm] = useState(INITIAL_FORM)

    const [loadingVehicles, setLoadingVehicles] = useState(true)
    const [loadingBookings, setLoadingBookings] = useState(true)

    const [submitting, setSubmitting] = useState(false)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')


    // Retrieve vehicles that are currently available.
    const loadVehicles = useCallback(async () => {

        setLoadingVehicles(true)

        try {

            const result = await getVehicles({

                availability: 'AVAILABLE',

                sort: 'price',

                dir: 'asc'

            })

            setVehicles(Array.isArray(result) ? result : [])

        } catch (err) {

            setError(err.message)

        } finally {

            setLoadingVehicles(false)

        }

    }, [])


    // Retrieve bookings belonging to the currently logged-in customer.
    const loadBookings = useCallback(async () => {

        setLoadingBookings(true)

        try {

            const result = await apiRequest(
                '/api/testdrive/my-bookings'
            )

            setBookings(Array.isArray(result) ? result : [])

        } catch (err) {

            setError(err.message)

        } finally {

            setLoadingBookings(false)

        }

    }, [])


    // Load both pieces of information when the page opens.
    useEffect(() => {

        loadVehicles()

        loadBookings()

    }, [loadVehicles, loadBookings])


    // Update form inputs.
    function handleChange(event) {

        const { name, value } = event.target

        setForm(current => ({

            ...current,

            [name]: value

        }))

    }


    // Process the booking.
    async function handleSubmit(event) {

        event.preventDefault()

        setError('')
        setSuccess('')

        setSubmitting(true)

        try {

            const result = await apiRequest(
                '/api/testdrive/book',
                {

                    method: 'POST',

                    body: JSON.stringify(form)

                }
            )

            setSuccess(
                result.message || 'Test drive scheduled successfully!'
            )

            // Clear the form after successful booking.
            setForm({ ...INITIAL_FORM })

            // Refresh the customer's booking history.
            await loadBookings()

        } catch (err) {

            setError(err.message)

        } finally {

            setSubmitting(false)

        }

    }


    return (

        <main className="page-container testdrive-page">


            {/* PAGE HEADER */}

            <div className="testdrive-header">

                <div>

                    <p className="eyebrow">EXPERIENCE ELECTRIC DRIVING</p>

                    <h1>Test Drives</h1>

                    <p>
                        Schedule an appointment to experience your
                        preferred electric vehicle.
                    </p>

                </div>

                <Link
                    to="/vehicles"
                    className="button button-secondary"
                >
                    Browse Vehicles
                </Link>

            </div>


            {/* FEEDBACK */}

            {error && (

                <div className="inventory-message error-message">
                    {error}
                </div>

            )}


            {success && (

                <div className="testdrive-success">
                    {success}
                </div>

            )}


            {/* BOOKING FORM */}

            <section className="testdrive-card">

                <h2>Book a Test Drive</h2>

                <p className="testdrive-section-description">
                    Select your vehicle and choose a convenient
                    appointment date and time.
                </p>


                {loadingVehicles ? (

                    <p>Loading available vehicles...</p>

                ) : vehicles.length === 0 ? (

                    <div className="empty-state">

                        <h3>No vehicles currently available</h3>

                        <p>
                            Please check our inventory again later.
                        </p>

                        <Link
                            to="/vehicles"
                            className="button button-secondary"
                        >
                            View Inventory
                        </Link>

                    </div>

                ) : (

                    <form
                        className="testdrive-form"
                        onSubmit={handleSubmit}
                    >


                        {/* VEHICLE */}

                        <div className="testdrive-field">

                            <label htmlFor="carModel">
                                Vehicle
                            </label>

                            <select
                                id="carModel"
                                name="carModel"
                                value={form.carModel}
                                onChange={handleChange}
                                required
                            >

                                <option value="">
                                    Select a vehicle
                                </option>

                                {vehicles.map(vehicle => {

                                    const vehicleName =
                                        `${vehicle.modelYear} ${vehicle.make} ${vehicle.model}`

                                    return (

                                        <option
                                            key={vehicle.id}
                                            value={vehicleName}
                                        >
                                            {vehicleName}
                                        </option>

                                    )

                                })}

                            </select>

                        </div>


                        {/* DATE */}

                        <div className="testdrive-field">

                            <label htmlFor="bookingDate">
                                Appointment Date
                            </label>

                            <input
                                id="bookingDate"
                                name="bookingDate"
                                type="date"
                                min={getToday()}
                                value={form.bookingDate}
                                onChange={handleChange}
                                required
                            />

                        </div>


                        {/* TIME */}

                        <div className="testdrive-field">

                            <label htmlFor="timeSlot">
                                Time Slot
                            </label>

                            <select
                                id="timeSlot"
                                name="timeSlot"
                                value={form.timeSlot}
                                onChange={handleChange}
                                required
                            >

                                {TIME_SLOTS.map(slot => (

                                    <option key={slot} value={slot}>
                                        {slot}
                                    </option>

                                ))}

                            </select>

                        </div>


                        {/* TEST DRIVE TYPE */}

                        <div className="testdrive-field">

                            <label htmlFor="testDriveType">
                                Test Drive Type
                            </label>

                            <select
                                id="testDriveType"
                                name="testDriveType"
                                value={form.testDriveType}
                                onChange={handleChange}
                                required
                            >

                                <option value="DEALERSHIP">
                                    Visit Dealership
                                </option>

                                <option value="HOME">
                                    Home Delivery
                                </option>

                            </select>

                        </div>


                        {/* DELIVERY ADDRESS */}

                        {form.testDriveType === 'HOME' && (

                            <div className="testdrive-field full-width">

                                <label htmlFor="deliveryAddress">
                                    Delivery Address
                                </label>

                                <input
                                    id="deliveryAddress"
                                    name="deliveryAddress"
                                    type="text"
                                    value={form.deliveryAddress}
                                    onChange={handleChange}
                                    placeholder="Enter your street address"
                                    required
                                />

                                <small>
                                    An address is required for home
                                    delivery test drives.
                                </small>

                            </div>

                        )}


                        <div className="testdrive-actions full-width">

                            <button
                                type="submit"
                                className="button button-primary"
                                disabled={submitting}
                            >

                                {submitting
                                    ? 'Scheduling...'
                                    : 'Schedule Test Drive'}

                            </button>

                        </div>


                    </form>

                )}

            </section>


            {/* EXISTING BOOKINGS */}

            <section className="my-bookings-section">

                <div className="bookings-heading">

                    <div>

                        <h2>My Test Drives</h2>

                        <p>
                            View your previously scheduled appointments.
                        </p>

                    </div>

                </div>


                {loadingBookings ? (

                    <p>Loading bookings...</p>

                ) : bookings.length === 0 ? (

                    <div className="empty-state">

                        <h3>No scheduled test drives</h3>

                        <p>
                            Your upcoming and previous appointments
                            will appear here.
                        </p>

                    </div>

                ) : (

                    <div className="bookings-list">

                        {bookings.map(booking => (

                            <article
                                className="booking-card"
                                key={booking.id}
                            >

                                <div className="booking-card-header">

                                    <div>

                                        <span className="booking-id">
                                            Booking #{booking.id}
                                        </span>

                                        <h3>{booking.carModel}</h3>

                                    </div>

                                    <span
                                        className={`booking-status status-${booking.status.toLowerCase()}`}
                                    >
                                        {booking.status}
                                    </span>

                                </div>


                                <div className="booking-details-grid">

                                    <div>

                                        <span>Date</span>

                                        <strong>
                                            {formatDate(booking.bookingDate)}
                                        </strong>

                                    </div>


                                    <div>

                                        <span>Time</span>

                                        <strong>
                                            {booking.timeSlot}
                                        </strong>

                                    </div>


                                    <div>

                                        <span>Appointment Type</span>

                                        <strong>
                                            {booking.testDriveType === 'HOME'
                                                ? 'Home Delivery'
                                                : 'Dealership'}
                                        </strong>

                                    </div>


                                    {booking.testDriveType === 'HOME' && (

                                        <div>

                                            <span>Delivery Address</span>

                                            <strong>
                                                {booking.deliveryAddress}
                                            </strong>

                                        </div>

                                    )}

                                </div>

                            </article>

                        ))}

                    </div>

                )}

            </section>

        </main>

    )

}

export default TestDrive
