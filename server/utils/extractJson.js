const repairLiteralControlsInStrings = (raw) => {
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
    }
    out += ch;
  }

  return out;
};

export const extractJson = async (text) => {
  if (!text || typeof text !== "string") {
    return null;
  }

  const cleaned = text
    .replace(/```(?:json)?/gi, "")
    .replace(/```/g, "")
    .trim();

  const parseJson = (value) => {
    let parsed = JSON.parse(value);
    let depth = 0;

    while (typeof parsed === "string" && depth < 5) {
      parsed = JSON.parse(parsed);
      depth += 1;
    }

    return parsed;
  };

  try {
    return parseJson(cleaned);
  } catch {
    // Continue if surrounding text or control characters are present
  }

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  const sliced = cleaned.slice(firstBrace, lastBrace + 1);

  try {
    return parseJson(sliced);
  } catch {
    try {
      return parseJson(repairLiteralControlsInStrings(sliced));
    } catch {
      console.log("Invalid AI JSON response");
      return null;
    }
  }
};