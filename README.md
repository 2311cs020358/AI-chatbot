# AI Chatbot

A ChatGPT-like chatbot built with Python, Flask, and OpenAI API.

![AI Chatbot Screenshot](screenshot.png)

## Features

- 🎨 Modern ChatGPT-inspired UI
- 💬 Real-time chat with OpenAI's GPT model
- 📝 Markdown support with syntax highlighting
- 📋 Code copy functionality
- 🔄 Conversation history within session
- 📱 Responsive design

## Prerequisites

- Python 3.8 or higher
- OpenAI API key

## Installation

1. **Clone or navigate to the project directory:**
   ```bash
   cd AI-Chatbot
   ```

2. **Create a virtual environment:**
   ```bash
   python -m venv venv
   ```

3. **Activate the virtual environment:**
   
   On Windows:
   ```bash
   venv\Scripts\activate
   ```
   
   On macOS/Linux:
   ```bash
   source venv/bin/activate
   ```

4. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

5. **Set up your OpenAI API key:**
   
   Create a `.env` file in the project root:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   ```
   
   Or set it as an environment variable:
   
   On Windows (PowerShell):
   ```powershell
   $env:OPENAI_API_KEY="your_openai_api_key_here"
   ```
   
   On macOS/Linux:
   ```bash
   export OPENAI_API_KEY="your_openai_api_key_here"
   ```

## Database Initialization

1. **Initialize the database (first time only):**
   
   In the Python shell or terminal:
   ```bash
   python
   ```
   
   Then run:
   ```python
   from app import app, db
   with app.app_context():
       db.create_all()
   exit()
   ```
   
   Or alternatively, use Flask CLI:
   ```bash
   flask db init
   flask db migrate
   flask db upgrade
   ```

2. **Verify database creation:**
   
   After initialization, you should see a `chatbot.db` file in the project root directory.

## Running the Application

1. **Ensure dependencies are installed:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Set up required environment variables:**
   
   Create a `.env` file in the project root with:
   ```
   GROQ_API_KEY=your_groq_api_key_here
   GOOGLE_CLIENT_ID=your_google_client_id_here
   GOOGLE_CLIENT_SECRET=your_google_client_secret_here
   SECRET_KEY=your_secret_key_here
   DATABASE_URL=sqlite:///chatbot.db
   ```

3. **Start the Flask server:**
   ```bash
   python app.py
   ```

4. **Open your browser and navigate to:**
   ```
   http://localhost:5000
   ```

5. **Register or login:**
   - Create a new account via the registration page
   - Or login with Google OAuth if configured
   - Start chatting with the AI!

## Project Structure

```
AI-Chatbot/
├── app.py                 # Flask application
├── requirements.txt       # Python dependencies
├── .env.example          # Environment variables template
├── README.md             # This file
├── templates/
│   └── index.html        # Main HTML template
└── static/
    ├── css/
    │   └── style.css     # Styles
    └── js/
        └── script.js     # Frontend JavaScript
```

## Configuration

You can modify the following settings in `app.py`:

- **Model**: Change `gpt-3.5-turbo` to `gpt-4` for better responses
- **Max Tokens**: Adjust `max_tokens` for longer/shorter responses
- **Temperature**: Modify `temperature` (0-2) for more/less creative responses

## License

MIT License
