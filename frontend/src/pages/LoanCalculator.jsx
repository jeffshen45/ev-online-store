
import { useState } from 'react'

import { Link } from 'react-router-dom'

import '../styles/loan-calculator.css'


const INITIAL_FORM = {

    principal: '',

    annualRate: '',

    calculationMode: 'payment',

    monthlyPayment: '750',

    loanTermMonths: '60',

    extraPayment: '0'

}


// Format currency using Canadian dollars.
function formatMoney(amount) {

    return new Intl.NumberFormat('en-CA', {

        style: 'currency',

        currency: 'CAD'

    }).format(amount)

}


// Convert a number of months into years and months.
function formatDuration(months) {

    const years = Math.floor(months / 12)

    const remainingMonths = months % 12

    const parts = []


    if (years > 0) {

        parts.push(
            years + (years === 1 ? ' year' : ' years')
        )

    }


    if (remainingMonths > 0) {

        parts.push(
            remainingMonths +
            (remainingMonths === 1 ? ' month' : ' months')
        )

    }


    return parts.length > 0
        ? parts.join(', ')
        : 'Less than one month'

}


// Calculate the loan repayment schedule.
function calculateLoan(
    principal,
    annualRate,
    basePayment,
    extraPayment
) {

    const monthlyRate = annualRate / 100 / 12

    const totalMonthlyPayment = basePayment + extraPayment


    // Payment must exceed the initial monthly interest charge.
    if (totalMonthlyPayment <= principal * monthlyRate) {

        throw new Error(
            'Your monthly payment must be greater than ' +
            'the initial monthly interest charge.'
        )

    }


    let balance = principal

    let totalInterest = 0

    let totalPaid = 0

    const schedule = []


    // Simulate the loan repayment month by month.
    for (let month = 1; month <= 1200; month++) {

        const interest = balance * monthlyRate

        const amountDue = balance + interest


        // The final payment cannot exceed the amount remaining.
        const payment = Math.min(
            totalMonthlyPayment,
            amountDue
        )


        const principalPaid = payment - interest

        balance -= principalPaid


        // Avoid floating-point rounding errors.
        if (balance < 0.005) {

            balance = 0

        }


        totalInterest += interest

        totalPaid += payment


        schedule.push({

            month: month,

            payment: payment,

            principal: principalPaid,

            interest: interest,

            balance: balance

        })


        if (balance === 0) {

            break

        }

    }


    if (balance > 0) {

        throw new Error(
            'The loan could not be paid off within 100 years. ' +
            'Try increasing your monthly payment.'
        )

    }


    return {

        totalMonthlyPayment: totalMonthlyPayment,

        payoffMonths: schedule.length,

        totalInterest: totalInterest,

        totalPaid: totalPaid,

        schedule: schedule

    }

}


function LoanCalculator() {

    const [form, setForm] = useState(INITIAL_FORM)

    const [results, setResults] = useState(null)

    const [error, setError] = useState('')


    // Update form inputs.
    function handleChange(event) {

        const { name, value } = event.target

        setForm(current => ({

            ...current,

            [name]: value

        }))

    }


    // Clear inputs and calculation results.
    function handleReset() {

        setForm({ ...INITIAL_FORM })

        setResults(null)

        setError('')

    }


    // Calculate loan information.
    function handleSubmit(event) {

        event.preventDefault()

        setError('')

        setResults(null)


        try {

            const principal = Number(form.principal)

            const annualRate = Number(form.annualRate)

            const extraPayment = Number(form.extraPayment || 0)

            const mode = form.calculationMode


            // Validate principal.
            if (
                form.principal.trim() === '' ||
                !Number.isFinite(principal) ||
                principal <= 0
            ) {

                throw new Error(
                    'Please enter a valid loan principal.'
                )

            }


            // Validate interest rate.
            if (
                form.annualRate.trim() === '' ||
                !Number.isFinite(annualRate) ||
                annualRate < 0 ||
                annualRate > 100
            ) {

                throw new Error(
                    'Please enter an interest rate between 0 and 100%.'
                )

            }


            // Validate additional payments.
            if (
                !Number.isFinite(extraPayment) ||
                extraPayment < 0
            ) {

                throw new Error(
                    'Additional payments cannot be negative.'
                )

            }


            let basePayment


            // Mode 1: Calculate payoff time.
            if (mode === 'payment') {

                basePayment = Number(form.monthlyPayment)

                if (
                    form.monthlyPayment.trim() === '' ||
                    !Number.isFinite(basePayment) ||
                    basePayment <= 0
                ) {

                    throw new Error(
                        'Please enter a valid monthly payment.'
                    )

                }

            }


            // Mode 2: Calculate required monthly payment.
            else {

                const termMonths = Number(form.loanTermMonths)

                if (
                    !Number.isInteger(termMonths) ||
                    termMonths < 1 ||
                    termMonths > 600
                ) {

                    throw new Error(
                        'Loan term must be between 1 and 600 months.'
                    )

                }


                const monthlyRate = annualRate / 100 / 12


                // Calculate required monthly payment.
                if (monthlyRate === 0) {

                    basePayment = principal / termMonths

                }

                else {

                    basePayment =

                        principal * monthlyRate /

                        (1 - Math.pow(1 + monthlyRate, -termMonths))

                }

            }


            // Generate the repayment schedule.
            const loan = calculateLoan(

                principal,

                annualRate,

                basePayment,

                extraPayment

            )


            // Create explanatory calculation message.
            const calculationNote = mode === 'term'

                ? `Your base monthly payment is calculated to repay the loan over ${form.loanTermMonths} months. Additional payments shorten the actual payoff time.`

                : 'Your payoff estimate assumes that your regular and additional monthly payments remain consistent.'


            setResults({

                basePayment: basePayment,

                totalMonthlyPayment: loan.totalMonthlyPayment,

                payoffMonths: loan.payoffMonths,

                totalInterest: loan.totalInterest,

                totalPaid: loan.totalPaid,

                schedule: loan.schedule,

                calculationNote: calculationNote

            })

        }

        catch (err) {

            setError(err.message)

        }

    }


    return (

        <main className="page-container loan-page">


            {/* PAGE HEADER */}

            <div className="loan-header">

                <div>

                    <p className="eyebrow">FINANCING TOOLS</p>

                    <h1>Vehicle Loan Calculator</h1>

                    <p>
                        Estimate your monthly payments, total interest,
                        and loan repayment schedule.
                    </p>

                </div>

                <Link
                    to="/"
                    className="button button-secondary"
                >
                    Back to Home
                </Link>

            </div>


            {/* CALCULATOR FORM */}

            <form
                className="loan-form"
                onSubmit={handleSubmit}
            >


                {/* LOAN INFORMATION */}

                <section className="loan-form-section">

                    <h2>Loan Information</h2>

                    <div className="loan-form-grid">

                        <div className="loan-field">

                            <label htmlFor="principal">
                                Loan Principal ($)
                            </label>

                            <input
                                id="principal"
                                name="principal"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="Enter loan amount"
                                value={form.principal}
                                onChange={handleChange}
                                required
                            />

                        </div>


                        <div className="loan-field">

                            <label htmlFor="annualRate">
                                Annual Interest Rate (%)
                            </label>

                            <input
                                id="annualRate"
                                name="annualRate"
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                placeholder="e.g. 5.99"
                                value={form.annualRate}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    </div>

                </section>


                {/* CALCULATION METHOD */}

                <section className="loan-form-section">

                    <h2>Calculation Method</h2>

                    <div className="loan-field">

                        <label htmlFor="calculationMode">
                            What would you like to calculate?
                        </label>

                        <select
                            id="calculationMode"
                            name="calculationMode"
                            value={form.calculationMode}
                            onChange={handleChange}
                        >

                            <option value="payment">
                                Calculate how long to pay off
                            </option>

                            <option value="term">
                                Calculate required monthly payment
                            </option>

                        </select>

                    </div>


                    {form.calculationMode === 'payment' ? (

                        <div className="loan-field mode-input">

                            <label htmlFor="monthlyPayment">
                                Monthly Payment ($)
                            </label>

                            <input
                                id="monthlyPayment"
                                name="monthlyPayment"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={form.monthlyPayment}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    ) : (

                        <div className="loan-field mode-input">

                            <label htmlFor="loanTermMonths">
                                Desired Loan Term (months)
                            </label>

                            <input
                                id="loanTermMonths"
                                name="loanTermMonths"
                                type="number"
                                min="1"
                                max="600"
                                step="1"
                                value={form.loanTermMonths}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    )}

                </section>


                {/* ADDITIONAL PAYMENTS */}

                <section className="loan-form-section">

                    <h2>Additional Payments</h2>

                    <div className="loan-field">

                        <label htmlFor="extraPayment">
                            Additional Monthly Principal Payment ($)
                        </label>

                        <input
                            id="extraPayment"
                            name="extraPayment"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.extraPayment}
                            onChange={handleChange}
                        />

                        <small>
                            This amount is added to your regular monthly
                            payment and applied toward the remaining principal.
                        </small>

                    </div>

                </section>


                {/* FORM ACTIONS */}

                <div className="loan-form-actions">

                    <button
                        type="button"
                        className="button button-secondary"
                        onClick={handleReset}
                    >
                        Reset
                    </button>

                    <button
                        type="submit"
                        className="button button-primary"
                    >
                        Calculate Loan
                    </button>

                </div>


            </form>


            {/* ERROR MESSAGE */}

            {error && (

                <div className="loan-error" role="alert">
                    {error}
                </div>

            )}


            {/* CALCULATION RESULTS */}

            {results && (

                <section className="loan-results" aria-live="polite">

                    <div className="results-title">

                        <p className="eyebrow">YOUR ESTIMATE</p>

                        <h2>Loan Calculation Results</h2>

                        <p>{results.calculationNote}</p>

                    </div>


                    {/* RESULT CARDS */}

                    <div className="loan-result-grid">


                        <div className="loan-result-card">

                            <span>Base Monthly Payment</span>

                            <strong>
                                {formatMoney(results.basePayment)}
                            </strong>

                        </div>


                        <div className="loan-result-card">

                            <span>Monthly Payment Including Extra</span>

                            <strong>
                                {formatMoney(results.totalMonthlyPayment)}
                            </strong>

                        </div>


                        <div className="loan-result-card">

                            <span>Estimated Payoff Time</span>

                            <strong>
                                {formatDuration(results.payoffMonths)}
                            </strong>

                        </div>


                        <div className="loan-result-card">

                            <span>Total Interest Paid</span>

                            <strong>
                                {formatMoney(results.totalInterest)}
                            </strong>

                        </div>


                        <div className="loan-result-card">

                            <span>Total Amount Paid</span>

                            <strong>
                                {formatMoney(results.totalPaid)}
                            </strong>

                        </div>


                        <div className="loan-result-card">

                            <span>Number of Payments</span>

                            <strong>
                                {results.payoffMonths}
                            </strong>

                        </div>


                    </div>


                    {/* AMORTIZATION SCHEDULE */}

                    <section className="amortization-section">

                        <h2>Monthly Repayment Schedule</h2>

                        <p>
                            The following table shows how each payment
                            is divided between principal and interest.
                        </p>


                        <details className="schedule-details">

                            <summary>
                                View Amortization Schedule
                            </summary>


                            <div className="schedule-container">

                                <table className="amortization-table">

                                    <thead>

                                        <tr>
                                            <th>Month</th>
                                            <th>Payment</th>
                                            <th>Principal Paid</th>
                                            <th>Interest Paid</th>
                                            <th>Remaining Balance</th>
                                        </tr>

                                    </thead>


                                    <tbody>

                                        {results.schedule.map(entry => (

                                            <tr key={entry.month}>

                                                <td>{entry.month}</td>

                                                <td>
                                                    {formatMoney(entry.payment)}
                                                </td>

                                                <td>
                                                    {formatMoney(entry.principal)}
                                                </td>

                                                <td>
                                                    {formatMoney(entry.interest)}
                                                </td>

                                                <td>
                                                    {formatMoney(entry.balance)}
                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        </details>

                    </section>

                </section>

            )}


            {/* BACK TO HOME */}

            <div className="loan-back">

                <Link to="/" className="button button-secondary">
                    Back to Home
                </Link>

            </div>


        </main>

    )

}

export default LoanCalculator
