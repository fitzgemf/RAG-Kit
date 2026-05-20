#!/usr/bin/env python3
import sys
if len(sys.argv) > 1:
    question = sys.argv[1].lower()
    if "feature" in question:
        print("The main features include: RAG evaluation, crawling, and diff comparison. See docs at https://example.com/features")
    elif "pricing" in question:
        print("Pricing information: Basic $10/mo, Enterprise $50/mo. Details at https://example.com/pricing")
    elif "authentication" in question or "auth" in question:
        print("Supported methods: OAuth2, SAML, API keys. Documentation: https://example.com/auth")
    elif "oauth" in question:
        print("OAuth2 follows RFC 6749 with code flow and credentials flow. Setup guide: https://example.com/auth/oauth2")
    else:
        print("For more information, check our docs at https://example.com/docs")
