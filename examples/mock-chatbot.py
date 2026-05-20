#!/usr/bin/env python3
"""
Mock chatbot for testing ragkit evaluation

Usage: python mock-chatbot.py "Your question here"
"""

import sys
import json

# Mock responses for testing
RESPONSES = {
    "what are the main features": "The main features include scalability, security, and ease of use. See our documentation at https://example.com/features for more details.",
    "pricing": "Our pricing starts at $10/month for the basic plan and $50/month for the enterprise plan. Full pricing details are available at https://example.com/pricing.",
    "authentication methods": "We support OAuth2, SAML, and API key authentication. Each method is documented at https://example.com/auth.",
    "oauth2": "OAuth2 is implemented following RFC 6749. We support authorization code flow and client credentials flow. Configuration instructions are at https://example.com/auth/oauth2.",
}

def get_response(question):
    question_lower = question.lower()
    
    # Find best matching response
    for key, response in RESPONSES.items():
        if key in question_lower:
            return response
    
    # Default response
    return "I don't have specific information about that. Please check our documentation at https://example.com/docs."

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Error: Please provide a question", file=sys.stderr)
        sys.exit(1)
    
    question = sys.argv[1]
    response = get_response(question)
    
    # Output the response
    print(response)
