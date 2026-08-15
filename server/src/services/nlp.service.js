const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "is",
  "are",
  "and",
  "or",
  "to",
  "of",
  "in",
  "at",
  "on",
  "for",
  "with",
  "there",
  "near",
  "this",
  "that",
  "it",
  "was",
  "were",
  "be",
  "been"
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function buildVocabulary(tokensPerDoc) {
  const vocabSet = new Set();
  tokensPerDoc.forEach((tokens) => {
    tokens.forEach((token) => vocabSet.add(token));
  });
  return Array.from(vocabSet);
}

function computeIdf(vocabulary, tokensPerDoc) {
  const docCount = tokensPerDoc.length;
  const idf = {};

  vocabulary.forEach((term) => {
    const docsWithTerm = tokensPerDoc.reduce((acc, tokens) => {
      return acc + (tokens.includes(term) ? 1 : 0);
    }, 0);

    idf[term] = Math.log((1 + docCount) / (1 + docsWithTerm)) + 1;
  });

  return idf;
}

function vectorize(tokens, vocabulary, idf) {
  const tf = {};
  tokens.forEach((token) => {
    tf[token] = (tf[token] || 0) + 1;
  });

  const totalTokens = tokens.length || 1;

  return vocabulary.map((term) => {
    const termFreq = (tf[term] || 0) / totalTokens;
    return termFreq * (idf[term] || 0);
  });
}

function cosineSimilarity(vecA, vecB) {
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < vecA.length; i += 1) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }

  if (magA === 0 || magB === 0) {
    return 0;
  }

  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export function getSimilarityAgainstRecent(newTipText, recentTipTexts) {
  if (!recentTipTexts.length) {
    return { maxSimilarity: 0, suspiciousCount: 0, duplicateCount: 0 };
  }

  const docs = [newTipText, ...recentTipTexts];
  const tokensPerDoc = docs.map((doc) => tokenize(doc));
  const vocabulary = buildVocabulary(tokensPerDoc);
  const idf = computeIdf(vocabulary, tokensPerDoc);

  const vectors = tokensPerDoc.map((tokens) => vectorize(tokens, vocabulary, idf));
  const [newVec, ...existingVecs] = vectors;

  let maxSimilarity = 0;
  let suspiciousCount = 0;
  let duplicateCount = 0;

  existingVecs.forEach((vec) => {
    const similarity = cosineSimilarity(newVec, vec);
    if (similarity > maxSimilarity) {
      maxSimilarity = similarity;
    }
    if (similarity > 0.7) {
      suspiciousCount += 1;
    }
    if (similarity > 0.85) {
      duplicateCount += 1;
    }
  });

  return {
    maxSimilarity: Number(maxSimilarity.toFixed(3)),
    suspiciousCount,
    duplicateCount
  };
}
