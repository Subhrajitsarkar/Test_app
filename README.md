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

## Deploy on Vercel

1. I Push the project to GitHub and import the repository in Vercel.
2. In Vercel project settings, I add `MONGODB_URI` with my Atlas connection string and `JWT_SECRET` with a long random value.
3. In Atlas Network Access, I allow connections from Vercel. Then I can allow `0.0.0.0/0` and use a strong database-user password.
4. Redeploy the project. The `api` folder connects Vercel requests to the Express API.

I seed the Atlas database once by using its URI in `.env` and running `npm run seed`. The seed command replaces existing questions with 15 samples.
