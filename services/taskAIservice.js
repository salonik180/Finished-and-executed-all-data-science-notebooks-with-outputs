// services/taskAIService.js
const ANTHROPIC_API_KEY = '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'; // Get from https://console.anthropic.com

/**
 * Process a task with Claude AI
 * @param {Object} task - The task object containing title, description, file info
 * @returns {Object} - Solution object with summary, steps, and accuracy
 */
export const processTaskWithClaudeAI = async (task) => {
  try {
    // Build the prompt based on task details
    const prompt = buildTaskPrompt(task);
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4000,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`API Error: ${response.status} - ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    const aiResponse = data.content[0].text;

    // Parse the AI response into structured solution
    return parseAIResponse(aiResponse, task);
  } catch (error) {
    console.error('Claude AI Processing Error:', error);
    throw error;
  }
};

/**
 * Build a comprehensive prompt for Claude based on task type
 */
const buildTaskPrompt = (task) => {
  const basePrompt = `You are an expert AI assistant helping students and professionals solve tasks with high accuracy.

Task Title: ${task.title}
${task.description ? `Description: ${task.description}` : ''}
Priority: ${task.priority}
${task.file ? `Attached File: ${task.file}` : ''}

Please analyze this task and provide:
1. A clear, concise solution summary (2-3 sentences)
2. Step-by-step solution process (4-6 detailed steps)
3. Key insights or tips
4. Confidence level (percentage based on task complexity and clarity)

Format your response as follows:
SUMMARY: [Your summary here]

STEPS:
1. [Step 1]
2. [Step 2]
3. [Step 3]
4. [Step 4]
5. [Step 5]
6. [Step 6]

INSIGHTS: [Key insights]

CONFIDENCE: [Percentage]%

Make sure your solution is:
- Accurate and well-researched
- Easy to understand
- Actionable with clear steps
- Professional and thorough`;

  return basePrompt;
};

/**
 * Parse Claude's response into structured solution object
 */
const parseAIResponse = (aiResponse, task) => {
  try {
    // Extract sections using regex
    const summaryMatch = aiResponse.match(/SUMMARY:\s*(.+?)(?=\n\nSTEPS:|$)/s);
    const stepsMatch = aiResponse.match(/STEPS:\s*(.+?)(?=\n\nINSIGHTS:|$)/s);
    const insightsMatch = aiResponse.match(/INSIGHTS:\s*(.+?)(?=\n\nCONFIDENCE:|$)/s);
    const confidenceMatch = aiResponse.match(/CONFIDENCE:\s*(\d+)%/);

    // Parse steps into array
    let steps = [];
    if (stepsMatch) {
      steps = stepsMatch[1]
        .split('\n')
        .filter(line => line.trim())
        .map(line => line.replace(/^\d+\.\s*/, '').trim());
    }

    return {
      summary: summaryMatch ? summaryMatch[1].trim() : 'Solution generated successfully',
      steps: steps.length > 0 ? steps : ['Solution provided by AI'],
      insights: insightsMatch ? insightsMatch[1].trim() : null,
      accuracy: confidenceMatch ? `${confidenceMatch[1]}%` : '95%',
      fullResponse: aiResponse,
      completedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error parsing AI response:', error);
    // Fallback if parsing fails
    return {
      summary: 'AI solution generated. See full response for details.',
      steps: [aiResponse],
      insights: null,
      accuracy: '90%',
      fullResponse: aiResponse,
      completedAt: new Date().toISOString(),
    };
  }
};

/**
 * Analyze task complexity to provide estimated processing time
 */
export const estimateProcessingTime = (task) => {
  let baseTime = 5000; // 5 seconds base

  // Add time based on description length
  if (task.description && task.description.length > 200) {
    baseTime += 3000;
  }

  // Add time if file attached
  if (task.file) {
    baseTime += 5000;
  }

  // Add time based on priority (high priority gets thorough analysis)
  if (task.priority === 'high') {
    baseTime += 2000;
  }

  return baseTime;
};

/**
 * Generate AI text for general purposes (used in AITools screen)
 */
export const generateAIText = async (prompt) => {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    return data.content[0].text;
  } catch (error) {
    console.error('AI Text Generation Error:', error);
    throw error;
  }
};

/**
 * Specialized automation functions
 */
export const generateDailyReport = async () => {
  const prompt = `Generate a comprehensive daily productivity report with:
  - 3-5 key tasks to focus on today
  - A motivational quote
  - 2-3 productivity tips
  - Brief weather consideration if relevant
  
  Make it professional, actionable, and energizing.`;
  
  return await generateAIText(prompt);
};

export const generateContent = async (topic) => {
  const prompt = `Create engaging social media content about: ${topic}
  
  Include:
  - A catchy, attention-grabbing headline
  - 3-4 key points that provide value
  - Relevant hashtags (5-7)
  - Call to action
  
  Make it professional, engaging, and platform-ready.`;
  
  return await generateAIText(prompt);
};

export const generateEmailCampaign = async (product, audience) => {
  const prompt = `Write a professional email campaign for "${product}" targeting ${audience}.
  
  Include:
  - Compelling subject line
  - Personalized greeting
  - Value proposition
  - Key benefits (3-4 points)
  - Strong call to action
  - Professional closing
  
  Make it persuasive but not pushy.`;
  
  return await generateAIText(prompt);
};

/**
 * Batch process multiple tasks (for future enhancement)
 */
export const batchProcessTasks = async (tasks) => {
  const results = [];
  
  for (const task of tasks) {
    try {
      const solution = await processTaskWithClaudeAI(task);
      results.push({ taskId: task.id, success: true, solution });
    } catch (error) {
      results.push({ taskId: task.id, success: false, error: error.message });
    }
    
    // Add delay to respect rate limits
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  return results;
};