"""
Script to create a Django superuser
Run with: python create_superuser.py
"""
import os
import sys
import django

# Setup Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'halalist_backend.settings')
django.setup()

from accounts.models import User

def create_superuser():
    email = input("Enter email address: ")
    first_name = input("Enter first name: ")
    last_name = input("Enter last name: ")
    password = input("Enter password: ")
    password_confirm = input("Confirm password: ")
    
    if password != password_confirm:
        print("Passwords do not match!")
        return
    
    if User.objects.filter(email=email).exists():
        print(f"User with email {email} already exists!")
        return
    
    user = User.objects.create_superuser(
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name
    )
    
    print(f"\n✅ Superuser created successfully!")
    print(f"Email: {user.email}")
    print(f"Name: {user.full_name}")

if __name__ == '__main__':
    create_superuser()

