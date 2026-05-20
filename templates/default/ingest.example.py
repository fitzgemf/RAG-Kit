#!/usr/bin/env python3
"""
Example ingest script for ragkit

This script shows how to load crawled data and ingest it into your RAG system.
Customize this to fit your vector database and embedding approach.
"""

import json
import sys

def main():
    # Load crawled chunks from ragkit
    with open('crawl-output.json', 'r') as f:
        data = json.load(f)
    
    chunks = data['chunks']
    
    print(f"Loaded {len(chunks)} chunks")
    
    # TODO: Process chunks and ingest into your vector store
    # Example:
    # for chunk in chunks:
    #     embedding = embed(chunk['content'])
    #     vector_db.insert(chunk['id'], embedding, chunk)
    
    print("Ingest complete!")

if __name__ == '__main__':
    main()
