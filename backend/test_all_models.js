const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

const modelsToTest = [
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash"
];

async function testModel(modelName) {
  try {
    console.log(`Testing: ${modelName}...`);
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent("Hello!");
    const response = await result.response;
    console.log(`✅ SUCCESS [${modelName}]:`, response.text().trim());
    return true;
  } catch (err) {
    console.log(`❌ FAILED [${modelName}]:`, err.message);
    return false;
  }
}

async function run() {
  console.log("Starting model scan...\n");
  for (const m of modelsToTest) {
    await testModel(m);
    console.log("-----------------------------------------");
  }
}

run();
