# Expense Tracker

A beautiful, fully functional full-stack web application designed to help you keep track of your daily income and expenses. Built with Node.js, Express, and MongoDB.

## Features

- **Dashboard**: Get a quick overview of your total income, total expenses, and current balance.
- **Visual Analytics**: Interactive pie charts and line graphs for categorizing expenses and tracking monthly trends.
- **Transaction Management**: Add, edit, and delete income or expense records.
- **Dynamic Categories**: Categorize expenses (Food, Salary, Entertainment, etc.) for better budgeting.
- **Robust Database**: Connects to MongoDB Atlas for secure, cloud-based permanent storage.
- **Graceful Fallback**: Automatically falls back to an in-memory database if MongoDB is temporarily unreachable.

## Technologies Used

- **Frontend**: HTML5, CSS, JavaScript 
- **Charting**: [Chart.js](https://www.chartjs.org/)
- **Backend**: Node.js, Express.js
- **Database**: MongoDB & Mongoose ORM

## Installation & Setup

To run this project locally on your machine, follow these steps:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/Expense-tracker.git
   cd Expense-tracker
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory and add your MongoDB connection string and preferred port:
   ```env
   PORT=3000
   MONGODB_URI="your_mongodb_connection_string_here"
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

5. **Open the app:**
   Open your browser and navigate to `http://localhost:3000`

## Security Note
The `.env` file is included in `.gitignore` to prevent sensitive database credentials from being exposed on GitHub. Ensure you never commit your personal database passwords!

## Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the issues page.

## License
This project is licensed under the MIT License.
