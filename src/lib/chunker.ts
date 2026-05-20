export interface ChunkOptions {
  chunkSize: number;
  overlap: number;
  strategy: 'character' | 'sentence' | 'paragraph';
}

export function chunkText(text: string, options: ChunkOptions): string[] {
  const { chunkSize, overlap, strategy } = options;
  
  if (strategy === 'paragraph') {
    return chunkByParagraph(text, chunkSize, overlap);
  } else if (strategy === 'sentence') {
    return chunkBySentence(text, chunkSize, overlap);
  } else {
    return chunkByCharacter(text, chunkSize, overlap);
  }
}

function chunkByCharacter(text: string, size: number, overlap: number): string[] {
  const chunks: string[] = [];
  let start = 0;
  
  while (start < text.length) {
    const end = Math.min(start + size, text.length);
    chunks.push(text.substring(start, end));
    start += size - overlap;
    
    if (start >= text.length) break;
  }
  
  return chunks.filter(c => c.trim().length > 0);
}

function chunkBySentence(text: string, maxSize: number, overlap: number): string[] {
  const sentencePattern = /[.!?]+\s+/g;
  const sentences: string[] = [];
  let lastIndex = 0;
  let match;
  
  while ((match = sentencePattern.exec(text)) !== null) {
    sentences.push(text.substring(lastIndex, match.index + match[0].length).trim());
    lastIndex = match.index + match[0].length;
  }
  
  if (lastIndex < text.length) {
    sentences.push(text.substring(lastIndex).trim());
  }
  
  return groupIntoChunks(sentences, maxSize, overlap);
}

function chunkByParagraph(text: string, maxSize: number, overlap: number): string[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(p => p.length > 0);
  
  return groupIntoChunks(paragraphs, maxSize, overlap);
}

function groupIntoChunks(units: string[], maxSize: number, overlap: number): string[] {
  const chunks: string[] = [];
  let currentChunk: string[] = [];
  let currentSize = 0;
  
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    
    if (currentSize + unit.length > maxSize && currentChunk.length > 0) {
      chunks.push(currentChunk.join(' '));
      
      // Create overlap by keeping last few units
      const overlapUnits: string[] = [];
      let overlapSize = 0;
      for (let j = currentChunk.length - 1; j >= 0; j--) {
        if (overlapSize + currentChunk[j].length <= overlap) {
          overlapUnits.unshift(currentChunk[j]);
          overlapSize += currentChunk[j].length;
        } else {
          break;
        }
      }
      
      currentChunk = overlapUnits;
      currentSize = overlapSize;
    }
    
    currentChunk.push(unit);
    currentSize += unit.length;
  }
  
  if (currentChunk.length > 0) {
    chunks.push(currentChunk.join(' '));
  }
  
  return chunks;
}
