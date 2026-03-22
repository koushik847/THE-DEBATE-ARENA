const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Analyze a message for toxicity, sentiment, and provide suggestions
 * @param {string} messageContent - The content of the user message
 * @param {string} topic - The topic of the debate room
 * @returns {object} Analysis result
 */
exports.analyzeMessage = async (messageContent, topic) => {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    return {
      isToxic: false,
      sentiment: 'neutral',
      suggestion: 'AI bot is currently offline. Please maintain a respectful debate.',
      warning: null
    };
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
      As an AI Moderator for a debate platform called "The Debate Arena", analyze the following message in the context of a debate on "${topic}".
      
      Message: "${messageContent}"
      
      Respond in JSON format with the following fields:
      - isToxic: boolean (true if the message contains personal attacks, hate speech, or excessive profanity)
      - warning: string or null (if toxic, provide a short warning message for the user)
      - sentiment: string ("positive", "negative", or "neutral")
      - suggestion: string (a short tip to improve their argument or maintain healthy discussion)
      - argumentStrength: number (1-10, how well-reasoned the argument is)
      
      Keep the tone professional and helpful.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract JSON from the text response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    return {
      isToxic: false,
      sentiment: 'neutral',
      suggestion: 'Interesting point! Keep developing your argument.',
      warning: null
    };
  } catch (error) {
    console.error('AI Moderation error:', error);
    return {
      isToxic: false,
      sentiment: 'neutral',
      suggestion: 'I had trouble analyzing that message. Carry on!',
      warning: null
    };
  }
};

/**
 * Summarize a debate session
 * @param {Array} messages - Array of message objects from the room
 * @returns {string} Summary of the debate
 */
exports.summarizeDebate = async (messages) => {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    return 'Debate summary is currently unavailable.';
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const chatLog = messages.map(m => `${m.username}: ${m.message}`).join('\n');
    
    const prompt = `
      Summarize the following debate transcript from "The Debate Arena".
      
      Transcript:
      ${chatLog}
      
      Provide a concise summary of the main arguments, highlight the strongest points made by participants, and determine if the discussion remained civil.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('AI Summarization error:', error);
    return 'Failed to generate debate summary.';
  }
};
