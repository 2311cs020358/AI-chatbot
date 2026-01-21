"""
Groq API Diagnostic Script
"""
from groq import Groq
from dotenv import load_dotenv
import os
import requests

# Load environment variables
load_dotenv()

print("=" * 60)
print("GROQ API DIAGNOSTIC TEST")
print("=" * 60)

# Check API key
api_key = os.getenv('GROQ_API_KEY')
print(f"\n1. API Key Check:")
if api_key:
    print(f"   ✓ API key found (length: {len(api_key)})")
    print(f"   ✓ Starts with: {api_key[:7]}...")
else:
    print("   ✗ API key not found in .env file")
    exit(1)

# Check network connectivity to Groq
print(f"\n2. Network Connectivity:")
try:
    response = requests.get("https://api.groq.com", timeout=5)
    print(f"   ✓ Can reach api.groq.com (Status: {response.status_code})")
except requests.exceptions.RequestException as e:
    print(f"   ✗ Cannot reach api.groq.com: {e}")
    print("   → Check your internet connection or firewall settings")

# Test API authentication
print(f"\n3. API Authentication Test:")
try:
    client = Groq(api_key=api_key)
    print("   ✓ Groq client initialized")
    
    # Try to list models
    print("\n4. Attempting to list available models...")
    models = client.models.list()
    print("   ✓ Successfully retrieved models!")
    print("\n   Available models:")
    for model in models.data:
        print(f"   - {model.id}")
    
    # Try a simple chat completion
    print("\n5. Testing chat completion...")
    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": "Say 'Hello'"}],
        max_tokens=10
    )
    print(f"   ✓ Chat completion successful!")
    print(f"   Response: {response.choices[0].message.content}")
    
    print("\n" + "=" * 60)
    print("✓ ALL TESTS PASSED - Your Groq API is working!")
    print("=" * 60)
    
except Exception as e:
    print(f"   ✗ Error: {e}")
    print("\n" + "=" * 60)
    print("DIAGNOSIS:")
    print("=" * 60)
    
    if "403" in str(e) or "Access denied" in str(e):
        print("""
Possible causes for 403 Access Denied error:

1. INVALID/EXPIRED API KEY
   → Your API key might be invalid, expired, or revoked
   → Get a new API key from: https://console.groq.com/keys
   → Update the GROQ_API_KEY in your .env file

2. NETWORK/FIREWALL BLOCKING
   → Your firewall or corporate network might be blocking Groq API
   → Try using a different network (mobile hotspot, home wifi, etc.)
   → Check if you're using a VPN that might be blocking the connection

3. RATE LIMITING
   → You might have exceeded your API quota
   → Check your usage at: https://console.groq.com/

4. ACCOUNT ISSUES
   → Your Groq account might be suspended or have restrictions
   → Log in to https://console.groq.com/ to check your account status

RECOMMENDED ACTIONS:
1. Generate a NEW API key at https://console.groq.com/keys
2. Replace the old key in .env file
3. Restart your application
""")
    else:
        print(f"\nUnexpected error occurred. Please check the error message above.")
    
    print("=" * 60)
