from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from flask_login import LoginManager, login_required, current_user
from flask_migrate import Migrate
from groq import Groq
from dotenv import load_dotenv
import os
from datetime import datetime
import uuid

# Import local modules
from config import Config
from models import db, User, Conversation, Message
from auth import auth as auth_blueprint
from auth import oauth

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)
app.config.from_object(Config)

# Initialize extensions
db.init_app(app)
migrate = Migrate(app, db)
login_manager = LoginManager()
login_manager.login_view = 'auth.login'
login_manager.init_app(app)
oauth.init_app(app)

# Register Blueprints
app.register_blueprint(auth_blueprint)

# Initialize Groq client
client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(user_id)

@app.route('/')
@login_required
def index():
    return render_template('index.html', user=current_user)

@app.route('/chat', methods=['POST'])
@login_required
def chat():
    data = request.json
    user_message = data.get('message', '')
    conversation_id = data.get('conversation_id')
    
    if not user_message:
        return jsonify({'error': 'No message provided'}), 400
    
    # Get or create conversation
    if conversation_id:
        conversation = Conversation.query.filter_by(id=conversation_id, user_id=current_user.id).first()
        if not conversation:
             # If conversation doesn't belong to user or doesn't exist, create new
             conversation = Conversation(user_id=current_user.id, title=user_message[:30] + '...')
             db.session.add(conversation)
             db.session.commit()
    else:
        # Create new conversation
        conversation = Conversation(
            user_id=current_user.id,
            title=user_message[:30] + '...'
        )
        db.session.add(conversation)
        db.session.commit()
        conversation_id = conversation.id
    
    # Save user message
    db_message = Message(
        conversation_id=conversation.id,
        role='user',
        content=user_message
    )
    db.session.add(db_message)
    db.session.commit()
    
    # Get conversation history for context
    # Limit to last 10 messages for context window
    previous_messages = Message.query.filter_by(conversation_id=conversation.id).order_by(Message.created_at).all()[-10:]
    
    messages_payload = [
        {'role': msg.role, 'content': msg.content}
        for msg in previous_messages
    ]
    
    try:
        # Create chat completion with Groq
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages_payload,
            max_tokens=2048,
            temperature=0.7
        )
        
        assistant_message = response.choices[0].message.content
        
        # Save assistant response
        db_response = Message(
            conversation_id=conversation.id,
            role='assistant',
            content=assistant_message
        )
        db.session.add(db_response)
        db.session.commit()
        
        return jsonify({
            'response': assistant_message,
            'conversation_id': conversation.id,
            'timestamp': datetime.now().strftime('%H:%M')
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/new-chat', methods=['POST'])
@login_required
def new_chat():
    # Frontend handles clearing the UI, backend creates new conv on next message
    # Or we can return an empty convo ID
    return jsonify({'status': 'success'})

@app.route('/get-history', methods=['GET'])
@login_required
def get_history():
    # Return list of conversations
    conversations = Conversation.query.filter_by(user_id=current_user.id).order_by(Conversation.updated_at.desc()).all()
    return jsonify({
        'conversations': [
            {'id': c.id, 'title': c.title, 'updated_at': c.updated_at.isoformat()}
            for c in conversations
        ]
    })

@app.route('/get-conversation/<conversation_id>', methods=['GET'])
@login_required
def get_conversation_messages(conversation_id):
    conversation = Conversation.query.filter_by(id=conversation_id, user_id=current_user.id).first()
    if not conversation:
        return jsonify({'error': 'Conversation not found'}), 404
        
    messages = Message.query.filter_by(conversation_id=conversation_id).order_by(Message.created_at).all()
    return jsonify({
        'messages': [
            {'role': m.role, 'content': m.content}
            for m in messages
        ]
    })

if __name__ == '__main__':
    with app.app_context():
        db.create_all() # Create tables if not exist usually handled by migrate
    app.run(debug=True, port=5000)
