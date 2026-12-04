import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../services/api'
import '../styles/chat.css'

export default function ChatWidget() {
    const { user } = useAuth()
    const [isOpen, setIsOpen] = useState(false)
    const [isFullScreen, setIsFullScreen] = useState(false)
    const [inputMessage, setInputMessage] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            text: 'Hello! I am your EV Assistant. Ask me anything about our electric vehicles, pricing, specs, or availability!'
        }
    ])
    const messagesEndRef = useRef(null)

    const scrollToBottom = () => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
        }
    }
    useEffect(() => {
        if (isOpen) {
            scrollToBottom()
        }
    }, [messages, isOpen, isFullScreen])

    const toggleOpen = () => {
        if (isOpen) {
            setIsFullScreen(false)
        }
        setIsOpen(!isOpen)
    }

    const toggleFullScreen = () => {
        setIsFullScreen(!isFullScreen)
    }

    const handleSendMessage = async (e) => {
        e.preventDefault()
        const trimmed = inputMessage.trim()
        if (!trimmed || isLoading) {
            return
        }

        const newMessages = [...messages, { role: 'user', text: trimmed }]
        setMessages(newMessages)
        setInputMessage('')
        setIsLoading(true)

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message: trimmed })
            })

            if (response.ok) {
                const data = await response.json()
                let botText = 'I could not retrieve an answer at this time.'
                if (data && data.response) {
                    botText = data.response
                }
                setMessages([...newMessages, { role: 'assistant', text: botText }])
            } else {
                setMessages([
                    ...newMessages,
                    { role: 'assistant', text: 'Chat service temporarily unavailable. Please try again shortly.' }
                ])
            }
        } catch (error) {
            setMessages([
                ...newMessages,
                { role: 'assistant', text: 'Network connection error. Please verify the backend is running.' }
            ])
        } finally {
            setIsLoading(false)
        }
    }

    // PB18 - personalised recommendations from purchase history + this conversation
    const handleRecommend = async () => {
        if (isLoading || !user) {
            return
        }

        const history = messages.map((m) => ({ role: m.role, text: m.text }))
        const withRequest = [...messages, { role: 'user', text: 'Recommend vehicles for me' }]
        setMessages(withRequest)
        setIsLoading(true)

        try {
            const data = await apiRequest('/api/chat/recommend', {
                method: 'POST',
                body: JSON.stringify({ messages: history })
            })
            setMessages([
                ...withRequest,
                {
                    role: 'assistant',
                    text: data?.summary || 'Here are some vehicles picked for you:',
                    recommendations: data?.recommendations || []
                }
            ])
        } catch (error) {
            setMessages([
                ...withRequest,
                { role: 'assistant', text: error.message || 'Could not load recommendations right now.' }
            ])
        } finally {
            setIsLoading(false)
        }
    }

    const formatPrice = (price) => {
        if (price === null || price === undefined) {
            return ''
        }
        return Number(price).toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })
    }

    let windowClassName = 'chat-window'
    if (isFullScreen) {
        windowClassName = 'chat-window fullscreen'
    }

    let expandIcon = '⛶'
    let expandLabel = 'Full Screen'
    if (isFullScreen) {
        expandIcon = '❐'
        expandLabel = 'Restore Floating Window'
    }

    return (
        <aside aria-label="Customer Support Chat">
            <button
                className="chat-launcher"
                onClick={toggleOpen}
                aria-label="Open EV Chatbot"
            >
                💬
            </button>

            {isOpen && (
                <div className={windowClassName}>
                    <header className="chat-header">
                        <div>
                            <h3>EV Store Assistant</h3>
                            <span className="chat-header-status">Online • Inventory Assistant</span>
                        </div>
                        <div className="chat-header-actions">
                            <button
                                className="chat-action-btn"
                                onClick={toggleFullScreen}
                                aria-label={expandLabel}
                                title={expandLabel}
                            >
                                {expandIcon}
                            </button>
                            <button
                                className="chat-action-btn"
                                onClick={toggleOpen}
                                aria-label="Minimize Chat"
                                title="Minimize"
                            >
                                ✕
                            </button>
                        </div>
                    </header>

                    <div className="chat-messages">
                        {messages.map((msg, index) => {
                            let bubbleClass = 'chat-bubble assistant'
                            if (msg.role === 'user') {
                                bubbleClass = 'chat-bubble user'
                            }
                            return (
                                <div key={index} className={bubbleClass}>
                                    {msg.text}
                                    {msg.recommendations && msg.recommendations.length > 0 && (
                                        <div className="chat-recs">
                                            {msg.recommendations.map((rec) => (
                                                <Link
                                                    key={rec.vehicleId}
                                                    to={`/vehicles/${rec.vehicleId}`}
                                                    className="chat-rec-card"
                                                    onClick={() => setIsFullScreen(false)}
                                                >
                                                    <div className="chat-rec-top">
                                                        <strong>{rec.title}</strong>
                                                        <span>{formatPrice(rec.price)}</span>
                                                    </div>
                                                    <p>{rec.reason}</p>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                        {isLoading && (
                            <div className="chat-bubble loading">
                                Finding vehicle information...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="chat-rec-bar">
                        {user ? (
                            <button
                                type="button"
                                className="chat-rec-btn"
                                onClick={handleRecommend}
                                disabled={isLoading}
                            >
                                ✨ Recommend for me
                            </button>
                        ) : (
                            <span className="chat-rec-hint">
                                <Link to="/login" onClick={() => setIsFullScreen(false)}>Sign in</Link> to get personalised vehicle picks
                            </span>
                        )}
                    </div>

                    <form className="chat-input-area" onSubmit={handleSendMessage}>
                        <input
                            type="text"
                            className="chat-input"
                            placeholder="Ask about price, models, battery..."
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            className="chat-send-btn"
                            disabled={isLoading || !inputMessage.trim()}
                        >
                            Send
                        </button>
                    </form>
                </div>
            )}
        </aside>
    )
}
