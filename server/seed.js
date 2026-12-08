require("dotenv").config();

const mongoose = require("mongoose");
const { Question } = require("./models");

const questions = [
  { subject: "Science", prompt: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Mercury"], correctAnswer: 1 },
  { subject: "Science", prompt: "What is the chemical symbol for water?", options: ["CO₂", "O₂", "H₂O", "NaCl"], correctAnswer: 2 },
  { subject: "Math", prompt: "What is 12 × 8?", options: ["88", "96", "108", "86"], correctAnswer: 1 },
  { subject: "Geography", prompt: "Which is the largest ocean on Earth?", options: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"], correctAnswer: 3 },
  { subject: "History", prompt: "The ancient Olympic Games began in which country?", options: ["Italy", "Greece", "Egypt", "Turkey"], correctAnswer: 1 },
  { subject: "Literature", prompt: "Who wrote 'Pride and Prejudice'?", options: ["Jane Austen", "Mary Shelley", "Emily Brontë", "Virginia Woolf"], correctAnswer: 0 },
  { subject: "Science", prompt: "Which part of a plant absorbs most of its water?", options: ["Leaves", "Stem", "Roots", "Flowers"], correctAnswer: 2 },
  { subject: "Math", prompt: "What is the square root of 144?", options: ["10", "11", "12", "14"], correctAnswer: 2 },
  { subject: "Geography", prompt: "What is the capital city of Japan?", options: ["Kyoto", "Osaka", "Tokyo", "Hiroshima"], correctAnswer: 2 },
  { subject: "Science", prompt: "How many bones are there in the typical adult human body?", options: ["196", "206", "216", "226"], correctAnswer: 1 },
  { subject: "Science", prompt: "What gas do plants absorb from the atmosphere?", options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], correctAnswer: 2 },
  { subject: "Math", prompt: "Which fraction is equivalent to 0.75?", options: ["1/2", "2/3", "3/4", "4/5"], correctAnswer: 2 },
  { subject: "Geography", prompt: "Which continent is the Sahara Desert located in?", options: ["Asia", "Africa", "South America", "Australia"], correctAnswer: 1 },
  { subject: "History", prompt: "What was the name of the ship on which the Pilgrims sailed to North America in 1620?", options: ["Endeavour", "Mayflower", "Beagle", "Discovery"], correctAnswer: 1 },
  { subject: "Science", prompt: "At what temperature does water freeze on the Celsius scale?", options: ["0°C", "10°C", "32°C", "100°C"], correctAnswer: 0 },
];

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI in your .env file before seeding.");
  await mongoose.connect(process.env.MONGODB_URI);
  await Question.deleteMany({});
  await Question.insertMany(questions);
  console.log(`Seeded ${questions.length} questions.`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
