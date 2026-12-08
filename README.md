# Online Test App

I made this app using MongoDB, Express, React, Bootstrap and Node.js. Students can sign up, take a timed 10-question test, see their answers, and review past scores.

## Run locally

I need Node.js and MongoDB.

1. Install packages:

   ```sh
   npm install
   ```

2. Create a `.env` file:

   ```text
   MONGODB_URI=mongodb://127.0.0.1:27017/quizly
   JWT_SECRET=my-random-secret
   PORT=5000
   ```

3. Add sample questions and start the app:

   ```sh
   npm run seed
   npm run dev
   ```

4. Open `http://localhost:5173`.

`npm run seed` replaces existing questions with 15 samples.

## Deploy on Render

Build command: `npm ci --include=dev && npm run build`  
Start command: `npm start`

Set `MONGODB_URI` to my MongoDB Atlas connection string and add a `JWT_SECRET` in Render's environment settings.
