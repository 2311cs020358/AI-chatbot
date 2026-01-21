from flask import Blueprint, render_template, redirect, url_for, flash, request, session
from flask_login import login_user, logout_user, login_required, current_user
from models import db, User
from forms import LoginForm, RegistrationForm
from authlib.integrations.flask_client import OAuth
import os

auth = Blueprint('auth', __name__)

oauth = OAuth()

# Configure Google OAuth if Client ID is present
if os.environ.get('GOOGLE_CLIENT_ID'):
    google = oauth.register(
        name='google',
        client_id=os.environ.get('GOOGLE_CLIENT_ID'),
        client_secret=os.environ.get('GOOGLE_CLIENT_SECRET'),
        access_token_url='https://accounts.google.com/o/oauth2/token',
        access_token_params=None,
        authorize_url='https://accounts.google.com/o/oauth2/auth',
        authorize_params=None,
        api_base_url='https://www.googleapis.com/oauth2/v1/',
        userinfo_endpoint='https://openidconnect.googleapis.com/v1/userinfo',  # This is only needed if calculating userinfo manually
        client_kwargs={'scope': 'openid email profile'},
        jwks_uri = "https://www.googleapis.com/oauth2/v3/certs"
    )

@auth.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('index'))
    
    form = LoginForm()
    if form.validate_on_submit():
        user = User.query.filter_by(email=form.email.data).first()
        if user and user.check_password(form.password.data):
            login_user(user, remember=form.remember_me.data)
            next_page = request.args.get('next')
            return redirect(next_page) if next_page else redirect(url_for('index'))
        else:
            flash('Login Unsuccessful. Please check email and password', 'danger')
            
    return render_template('login.html', title='Login', form=form)

@auth.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('index'))
    form = RegistrationForm()
    if form.validate_on_submit():
        if User.query.filter_by(email=form.email.data).first():
            flash('Email already registered', 'warning')
            return redirect(url_for('auth.register'))
            
        user = User(username=form.username.data, email=form.email.data)
        user.set_password(form.password.data)
        db.session.add(user)
        db.session.commit()
        flash('Your account has been created! You can now let in', 'success')
        return redirect(url_for('auth.login'))
        
    return render_template('register.html', title='Register', form=form)

@auth.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('index'))

@auth.route('/login/google')
def google_login():
    if not os.environ.get('GOOGLE_CLIENT_ID'):
        flash('Google Login not configured', 'warning')
        return redirect(url_for('auth.login'))
    redirect_uri = url_for('auth.google_authorize', _external=True)
    return oauth.google.authorize_redirect(redirect_uri)

@auth.route('/login/google/authorize')
def google_authorize():
    if not os.environ.get('GOOGLE_CLIENT_ID'):
        return redirect(url_for('auth.login'))
        
    token = oauth.google.authorize_access_token()
    user_info = oauth.google.get('userinfo').json()
    
    if user_info.get('error'):
        flash('Something went wrong with Google Login', 'danger')
        return redirect(url_for('auth.login'))

    user = User.query.filter_by(email=user_info['email']).first()
    
    if not user:
        # Create new user from Google info
        user = User(
            username=user_info['name'],
            email=user_info['email'],
            google_id=user_info['id'],
            avatar_url=user_info.get('picture')
        )
        # Set a dummy password or handle passwordless
        # For security, we might want to handle this differently, but for now:
        user.set_password(os.urandom(24).hex()) 
        db.session.add(user)
        db.session.commit()
    elif not user.google_id:
        # Link existing account
        user.google_id = user_info['id']
        if not user.avatar_url:
            user.avatar_url = user_info.get('picture')
        db.session.commit()
        
    login_user(user)
    return redirect(url_for('index'))
