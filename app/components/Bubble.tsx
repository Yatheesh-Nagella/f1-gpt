'use client';

import { useState } from 'react';
import { usePostHog } from 'posthog-js/react';
import { ThumbsUp, ThumbsDown, Flag } from 'lucide-react';

const Bubble = ({ message, messageId }: { message: any; messageId?: string }) => {
    const { content, role } = message;
    const [feedback, setFeedback] = useState<string | null>(null);
    const posthog = usePostHog();
    
    const handleFeedback = (type: 'positive' | 'negative' | 'incorrect') => {
        setFeedback(type);
        
        // Track feedback in PostHog
        posthog.capture('message_feedback', {
            message_id: messageId,
            feedback_type: type,
            message_preview: content.substring(0, 100),
            timestamp: new Date().toISOString(),
        });
    };
    
    return (
        <div className={`message-wrapper ${role}`}>
            <div className={`message-bubble ${role}`}>
                <p className="message-text">{content}</p>
                
                {/* Feedback buttons only for assistant messages */}
                {role === 'assistant' && (
                    <div className="feedback-container">
                        <button
                            onClick={() => handleFeedback('positive')}
                            className={`feedback-button ${feedback === 'positive' ? 'active' : ''}`}
                            title="Helpful response"
                            disabled={feedback !== null}
                        >
                            <ThumbsUp size={14} />
                        </button>
                        <button
                            onClick={() => handleFeedback('negative')}
                            className={`feedback-button ${feedback === 'negative' ? 'active' : ''}`}
                            title="Not helpful"
                            disabled={feedback !== null}
                        >
                            <ThumbsDown size={14} />
                        </button>
                        <button
                            onClick={() => handleFeedback('incorrect')}
                            className={`feedback-button ${feedback === 'incorrect' ? 'active' : ''}`}
                            title="Incorrect information"
                            disabled={feedback !== null}
                        >
                            <Flag size={14} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Bubble;