import dotenv from "dotenv";

dotenv.config();

const openRouterUrl = "https://openrouter.ai/api/v1/chat/completions";
const model = "nvidia/nemotron-3.5-super-vl:free";

export const generateResponse = async (prompt) => {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is missing");
  }

  const res = await fetch(openRouterUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": process.env.FRONTEND_URL || "http://localhost:5173",
      "X-Title": "Genweb.ai",
    },
    body: JSON.stringify({
      model,
      max_tokens: 8000,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You must return ONLY valid raw JSON with properly escaped strings.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    }),
  });

  console.log("hiii");
  const rawText = await res.text();

  if (!res.ok) {
    console.log("hiiiii");
    throw new Error(`openRouter err ${res.status}: ${rawText}`);
  }

  console.log("hiiiiiiiiiiii");
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`Invalid JSON body from OpenRouter: ${rawText.slice(0, 300)}`);
  }

  console.log("jhojooooo");
  console.log(data);
  return data?.choices?.[0]?.message?.content ?? "";
};