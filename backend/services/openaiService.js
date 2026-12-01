
const Groq = require("groq-sdk");

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

const generateAIResponse = async (
    message,
    conversationHistory = [],
    onChunk = null
) => {
    try {
        const messages = [
            {
                role: "system",
                content:
                    "You are IntelliChat, a helpful and intelligent AI assistant. Give accurate, clear, detailed and friendly answers."
            },
            ...conversationHistory
                .filter(item =>
                    ["user", "assistant"].includes(item.role) &&
                    typeof item.content === "string"
                )
                .slice(-10),
            {
                role: "user",
                content: message
            }
        ];

        const stream = await groq.chat.completions.create({
            messages,
            model: "openai/gpt-oss-120b",
            temperature: 0.7,
            max_completion_tokens: 2048,
            stream: true
        });

        let fullResponse = "";

        for await (const chunk of stream) {
            const choice = chunk.choices?.[0];

            const content = choice?.delta?.content;

            if (typeof content === "string" && content.length > 0) {
                fullResponse += content;

                if (onChunk) {
                    onChunk(content);
                }
            }

            // Handle models that return a refusal
            if (choice?.delta?.refusal) {
                fullResponse += choice.delta.refusal;

                if (onChunk) {
                    onChunk(choice.delta.refusal);
                }
            }
        }

        console.log("Groq streaming completed.");
        console.log("Generated response length:", fullResponse.length);

        if (!fullResponse.trim()) {
            throw new Error(
                "Groq returned no text. Check the model response and finish reason."
            );
        }

        return fullResponse;

    } catch (error) {
        console.error("Groq Streaming Error:", error);
        throw error;
    }
};

module.exports = generateAIResponse;
