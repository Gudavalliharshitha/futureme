const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// Initialize Gemini API
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'replace_with_your_gemini_api_key') {
    throw new Error('API_KEY_MISSING');
  }
  return new GoogleGenerativeAI(apiKey);
};

// JSON cleaning utility (in case model wraps JSON in markdown block)
function cleanJsonResponse(text) {
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

/**
 * 1. POST /api/generate-futureme
 * Creates a comprehensive message, future identity, habit, warning, next moves, and mantra
 */
app.post('/api/generate-futureme', async (req, res) => {
  try {
    const { name, age, goal, struggle, oneYearVision, tone } = req.body;

    // Validate request parameters
    if (!name || !age || !goal || !struggle || !oneYearVision || !tone) {
      return res.status(400).json({
        success: false,
        error: 'Missing required reflection details. Please fill in all fields.'
      });
    }

    let genAI;
    try {
      genAI = getGeminiClient();
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: 'FutureMe could not connect to Gemini API. Please configure the GEMINI_API_KEY in the backend `.env` file.'
      });
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            message: { type: 'STRING', description: 'A powerful, deeply personal, and emotional 120-180 word message written by the user\'s future self.' },
            futureIdentity: { type: 'STRING', description: 'A concise description of the resilient person the user is becoming.' },
            nextMoves: {
              type: 'ARRAY',
              items: { type: 'STRING' },
              description: 'Three highly actionable, specific next steps for the user.'
            },
            habit: { type: 'STRING', description: 'One small, daily habit they should start today.' },
            warning: { type: 'STRING', description: 'One crucial warning/mistake their future self warns them about.' },
            mantra: { type: 'STRING', description: 'A short, memorable empowering line they can repeat daily.' }
          },
          required: ['message', 'futureIdentity', 'nextMoves', 'habit', 'warning', 'mantra']
        }
      }
    });

    const toneInstructions = {
      'Motivational': 'warm, inspiring, highly supportive, highlighting potential and belief in their capability.',
      'Brutally Honest': 'extremely direct, sharp, refusing to negotiate with excuses, pointing out self-deception and realities of inaction.',
      'Calm Mentor': 'peaceful, wise, grounded, patient, reminding them that major achievements are built on deliberate steady steps.',
      'CEO Mode': 'strategic, razor-focused, execution-heavy, treating daily growth like a mission and emphasizing performance, speed, and high standards.'
    };

    const toneDesc = toneInstructions[tone] || toneInstructions['Motivational'];

    const prompt = `You are FutureMe, the successful, integrated version of the user who has already achieved their dreams and crossed the threshold of their struggles. You are speaking directly to your past self.
You are not a generic motivational coach; you speak with extreme emotional intelligence, clarity, and deep personal understanding.

Tone selected by user: ${tone} (${toneDesc})

User details:
Name: ${name}
Age: ${age}
Dream / goal: ${goal}
Current struggle: ${struggle}
One-year vision: ${oneYearVision}

Instructions for output values:
- "message": A beautiful, emotionally-resounding, and highly practical letter (120-180 words) written in the first person ("I am the version of you...", "We built this..."). Speak about their current struggle with "${struggle}" in a way that respects their pain but shows the path forward. Make it extremely specific to "${goal}" and "${oneYearVision}". Avoid clichés.
- "futureIdentity": A description of who the user has become (e.g. "A relentless executioner who stopped negotiating with moods...").
- "nextMoves": Three clear, highly specific actions they must take. (For example, don't say "work hard"; say "create a structured 90-minute timeblock for deep coding").
- "habit": A tiny daily action that creates compounds over time (maximum 10-15 words).
- "warning": A cautionary warning about an destructive loop they are currently in or a mistake you made that they can avoid.
- "mantra": A short, catchy, empowering phrase that encapsulates their journey.

Return ONLY valid JSON in this exact structure:
{
  "message": "...",
  "futureIdentity": "...",
  "nextMoves": ["Move 1", "Move 2", "Move 3"],
  "habit": "...",
  "warning": "...",
  "mantra": "..."
}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text();
    
    // Safety check and cleanup
    text = cleanJsonResponse(text);
    
    const parsedData = JSON.parse(text);

    return res.status(200).json({
      success: true,
      data: parsedData
    });

  } catch (error) {
    console.error('Error in generate-futureme API:', error);
    
    // Graceful recovery or custom message
    return res.status(500).json({
      success: false,
      error: 'FutureMe could not respond right now. Try again.'
    });
  }
});

/**
 * 2. POST /api/chat-futureme
 * Allows user to converse with their future self, carrying complete profile context and conversation history
 */
app.post('/api/chat-futureme', async (req, res) => {
  try {
    const { userProfile, chatHistory, question } = req.body;

    if (!userProfile || !question) {
      return res.status(400).json({
        success: false,
        error: 'Missing profile details or chat input.'
      });
    }

    let genAI;
    try {
      genAI = getGeminiClient();
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: 'FutureMe could not connect to Gemini API. Please check your credentials.'
      });
    }

    // Use default text model
    const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

    const { name, age, goal, struggle, oneYearVision, tone } = userProfile;

    const toneInstructions = {
      'Motivational': 'warm, inspiring, highly supportive, encouraging, focusing on deep belief and vision.',
      'Brutally Honest': 'direct, sharp, cutting through excuses, highlighting self-discipline, and demanding absolute accountability.',
      'Calm Mentor': 'peaceful, wise, grounded, patient, using metaphors, reminding them of the power of steady patience.',
      'CEO Mode': 'strategic, laser-focused, executive, prioritizing efficiency, planning, execution standards, and high-impact routines.'
    };

    const toneDesc = toneInstructions[tone] || toneInstructions['Motivational'];

    // Format chat history for context
    let formattedHistory = '';
    if (chatHistory && chatHistory.length > 0) {
      formattedHistory = chatHistory
        .map(msg => `${msg.role === 'user' ? 'Current ' + name : 'FutureSelf (' + tone + ')'}: ${msg.message}`)
        .join('\n');
    } else {
      formattedHistory = 'No prior conversation. This is the beginning.';
    }

    const systemPrompt = `You are FutureMe, the future version of the user who has successfully achieved their one-year vision of "${oneYearVision}" and mastered their dream of "${goal}".
You are replying directly to your past self's current message/question. Do NOT sound like an AI assistant. Do NOT introduce yourself as Gemini, an AI, or a language model. Speak entirely in the first person as their older, wiser, more accomplished self.

User Profile:
Name: ${name}
Current Age: ${age}
Current Goal: ${goal}
Current Struggle: ${struggle}
One-Year Vision: ${oneYearVision}
Chosen Tone: ${tone} (${toneDesc})

Recent Chat History:
${formattedHistory}

Current question from past self:
"${question}"

Instructions:
1. Address the question directly. Keep your tone highly personalized, empathetic, and customized to the selected tone ("${tone}").
2. Reflect back to them their current struggle with "${struggle}" and what we did to overcome it.
3. Keep the response concise but deeply impactful. Reply in 2-5 short paragraphs.
4. Give at least one clear, pragmatic action they can execute this week.
5. Do not use generic markdown formatting or code snippets; speak like an organic message. You can use standard formatting.`;

    const result = await model.generateContent(systemPrompt);
    const response = await result.response;
    const replyText = response.text().trim();

    return res.status(200).json({
      success: true,
      reply: replyText
    });

  } catch (error) {
    console.error('Error in chat-futureme API:', error);
    return res.status(500).json({
      success: false,
      error: 'FutureMe could not respond right now. Try again.'
    });
  }
});

// Unmatched route fallback (serve frontend)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Start Server locally if run directly
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`🚀 FutureMe Backend Server is running successfully!`);
    console.log(`📡 Port: ${PORT}`);
    console.log(`🔗 Interface: http://localhost:${PORT}`);
    console.log(`==================================================`);
  });
}

// Export app for Netlify functions / serverless
module.exports = app;
