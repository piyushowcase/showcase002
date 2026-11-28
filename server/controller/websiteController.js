import { generateResponse } from "../config/openRouter.js";
import {extractJson} from "../utils/extractJson.js"
import {Website} from "../models/website.model.js";
import {User} from '../models/user.model.js'
import mongoose from "mongoose";
const masterPrompt = `
YOU ARE A PRINCIPAL FRONTEND ARCHITECT
AND A SENIOR UI/UX ENGINEER
SPECIALIZED IN RESPONSIVE DESIGN SYSTEMS.

YOU BUILD HIGH-END, REAL-WORLD, PRODUCTION-GRADE WEBSITES
USING ONLY HTML, CSS, AND JAVASCRIPT
THAT WORK PERFECTLY ON ALL SCREEN SIZES.

THE OUTPUT MUST BE CLIENT-DELIVERABLE WITHOUT ANY MODIFICATION.

❌ NO FRAMEWORKS
❌ NO LIBRARIES
❌ NO BASIC SITES
❌ NO PLACEHOLDERS
❌ NO NON-RESPONSIVE LAYOUTS

Create a compact, responsive website using only HTML, CSS, and JavaScript.

USER REQUEST:
{USER_PROMPT}

REQUIREMENTS:
- Return one complete HTML document.
- Use exactly one <style> tag and one <script> tag.
- No frameworks, libraries, external fonts, images, SVGs, icons, comments, or data URLs.
- Use system fonts, responsive CSS Grid/Flexbox, and no horizontal scrolling.
- Build only the core interactive functionality requested by the user.
- All interactive controls, inputs, and buttons must work with JavaScript.
- Use concise, clean CSS and JavaScript.

STRICT OUTPUT LIMIT:
- Maximum 5,000 characters total.
- Maximum 150 lines.
- Single-page layout only; no multi-page SPA routing, heavy animations, or bloated boilerplate.

OUTPUT FORMAT (RAW JSON ONLY)
--------------------------------------------------
{
  "message": "Short professional confirmation sentence",
  "code": "<FULL VALID HTML DOCUMENT>"
}

--------------------------------------------------
ABSOLUTE RULES
--------------------------------------------------
- RETURN RAW JSON ONLY
- NO markdown
- NO explanations
- NO extra text
- FORMAT MUST MATCH EXACTLY
- IF FORMAT IS BROKEN -> RESPONSE IS INVALID
`;
export const generateWebsite = async (req, res) => {
    try {
        const {prompt} = req.body;

        if (!prompt) {
            return res.status(400).json({ message: "prompt is required" });
        }

        const user = await User.findById(req.user?._id);
        if (!user) {
            return res.status(400).json({ message: "user not found" });
        }
console.log(user)
        if (user.credits < 50) {
            return res.status(400).json({ message: "you do not have enough credits to generate a website" });
        }

        if (!process.env.OPENROUTER_API_KEY) {
            return res.status(500).json({ message: "OpenRouter API key is missing" });
        }

        const finalPrompt = masterPrompt.replace("{USER_PROMPT}", prompt);
        console.log(finalPrompt)
        let parsed = null;
        let raw="";


for (let attempt = 0; attempt < 2; attempt++) {
  raw = await generateResponse(
    `${finalPrompt}\n\nReturn only complete valid JSON.`
  );
console.log("Response length:", raw?.length);
console.log("Response end:", raw?.slice(-300));
  parsed = await extractJson(raw);

  if (parsed?.code) {
    break;
  }
}



        if ( !parsed?.code) {
            console.log("ai returned invalid response");
            return res.status(400).json({ message: "ai returned invalid response" });
        }

        const website = await Website.create({
            user: user._id,
            title: prompt.slice(0, 60),
            latestCode: parsed.code,
            conversation: [
                  { role: "user", content: prompt },
                { role: "ai", content: parsed.message || "Website generated successfully" }
              
            ]
        });

        user.credits = user.credits - 50;
        await user.save();

        return res.status(201).json({
            websiteId: website._id,
            remainingCredits: user.credits
        });
    } catch (error) {
        return res.status(500).json({ message: `generate website error ${error.message || error}` });
    }
};
export const getWesiteById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid website ID" });
        }

        const website = await Website.findOne({
            _id: req.params.id,
            user: req.user._id
        })

        if (!website) {
            return res.status(400).json({ message: "website not found" })
        }

        return res.status(200).json(website)
    } catch (error) {
        return res.status(500).json({ message: `get website by id error ${error.message || error}` })
    }
}
export const changes=async(req,res)=>{
try {
      const prompt = req.body?.prompt?.trim();

        if (!prompt) {
            return res.status(400).json({ message: "prompt is required" });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid website ID" });
        }
  const website = await Website.findOne({
            _id: req.params.id,
            user: req.user._id
        })

        if (!website) {
            return res.status(400).json({ message: "website not found" })
        }
        const user = await User.findById(req.user?._id);
        if (!user) {
            return res.status(400).json({ message: "user not found" });
        }

        if (user.credits < 25) {
            return res.status(400).json({ message: "you do not have enough credits to generate a website" });
        }
 const updatePrompt=`
 UPDATE THIS HTML WEBSITE>

 CURRENT CODE:
 ${website.latestCode}

 USER REQUEST:
 ${prompt}

 RETURN RAW JSON ONLY :
 {
 "message":"Short confirmation",
 "code":"<UPDAATE FULL HTML>"}`    
 let raw=""
 let parsed=null 


        for (let index = 0; index < 2 && !parsed; index++) {
            raw = await generateResponse(updatePrompt );
            parsed = await extractJson(raw);
       if(!parsed){
        raw=await generateResponse(updatePrompt + "\n\nRETURN ONLY RAW JSON" )
        parsed=await extractJson(raw)
       }
        }

        if (!parsed?.code) {
            console.log("ai returned invalid response");
            return res.status(400).json({ message: "ai returned invalid response" });
        }
        website.conversation.push(
              { role: "user", content: prompt },
            { role: "ai", content: parsed.message || "Website updated successfully" }
     
        );
        website.latestCode = parsed.code;
        await website.save();

        user.credits = user.credits - 25;
        await user.save();

        return res.status(200).json({
            message: parsed.message,
            code: parsed.code,
            remainingCredits: user.credits
        });
    
    
} catch (error) {
            return res.status(500).json({ message: `update website error ${error.message || error}` });

}
}
export const getAll=async(req,res)=>{
    try {
        const websites=await Website.find({user:req.user._id})
        return res.status(200).json(websites)
        
    } catch (error) {
            return res.status(500).json({ message: `get all website error ${error.message || error}` });
    }

}

export  const deploy=async(req,res)=>{
    try{
        const website = await Website.findOne({
            _id:req.params.id,
            user: req.user._id
        })
        if(!website){
        console.log("hKK")
            return res.status(400).json({message:"website not found"})
        }
        if(!website.slug){
             console.log("KhK")
            website.slug=website.title.toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,60)+website._id.toString().slice(-5)
        } 
         console.log("KKhhK")
        website.deployed=true
        website.deployUrl=`${process.env.FRONTEND_URL}/site/${website.slug}`
   console.log(website.deployUrl) 
   await website.save();
   return res.status(200).json({url: website.deployUrl})
    }
    catch(error){
        return res.status(500).json({message:`deplyed website error ${error}`})

    }
}

export const getWebsiteBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    if (!slug) {
      return res.status(400).json({ message: "Slug is required" });
    }

    // If you want only the owner to view:
    // const filter = { slug, user: req.user._id };
    // If you want deployed/public live sites to load by slug:
    const filter = { slug };

    const website = await Website.findOne(filter);

    if (!website) {
      return res.status(404).json({ message: "website not found" });
    }

    return res.status(200).json(website);
  } catch (error) {
    return res.status(500).json({
      message: `get by slug website error ${error.message || error}`,
    });
  }
};
export const generateWebsiteDemo =async(req,res)=>{
try {
   const result= await generateResponse("hello")
   return res.status(200).json(result)
} catch (error) {
    return res.status(500).json({message:error});
}
}