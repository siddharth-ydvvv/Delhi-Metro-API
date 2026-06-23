import os
import sys
import argparse
from appwrite.client import Client
from appwrite.services.databases import Databases
from appwrite.exception import AppwriteException

def main():
    parser = argparse.ArgumentParser(description="Initialize Appwrite Collection for API Keys.")
    parser.add_argument("--endpoint", type=str, default="https://cloud.appwrite.io/v1", help="Appwrite API Endpoint")
    parser.add_argument("--project", type=str, required=True, help="Appwrite Project ID")
    parser.add_argument("--key", type=str, required=True, help="Appwrite API Key (Needs scopes: databases.read, databases.write, collections.read, collections.write, attributes.read, attributes.write, indexes.read, indexes.write)")
    parser.add_argument("--database", type=str, required=True, help="Appwrite Database ID")
    
    args = parser.parse_args()

    client = Client()
    client.set_endpoint(args.endpoint)
    client.set_project(args.project)
    client.set_key(args.key)

    databases = Databases(client)

    COLLECTION_ID = "ApiKeys"
    COLLECTION_NAME = "API Access Requests"

    print(f"Initializing Appwrite Collection '{COLLECTION_NAME}' ({COLLECTION_ID}) in database '{args.database}'...")

    try:
        # Create Collection
        print("1. Creating collection...")
        try:
            databases.create_collection(
                database_id=args.database,
                collection_id=COLLECTION_ID,
                name=COLLECTION_NAME,
                permissions=[],
                document_security=True  # Allows document level security
            )
            print("   ✅ Collection created successfully.")
        except AppwriteException as e:
            if e.code == 409: # Already exists
                print("   ℹ️ Collection already exists. Proceeding to attributes.")
            else:
                raise e

        # Create Attributes
        print("2. Creating attributes...")
        attributes = [
            {"type": "string", "key": "userId", "size": 255, "required": True},
            {"type": "string", "key": "email", "size": 255, "required": True},
            {"type": "string", "key": "status", "size": 50, "required": True, "default": "pending"}, # "pending", "approved", "rejected"
            {"type": "string", "key": "usecase", "size": 1000, "required": False},
            {"type": "string", "key": "apiKey", "size": 100, "required": False},
        ]

        for attr in attributes:
            try:
                databases.create_string_attribute(
                    database_id=args.database,
                    collection_id=COLLECTION_ID,
                    key=attr["key"],
                    size=attr["size"],
                    required=attr["required"],
                    default=attr.get("default", None),
                    array=False
                )
                print(f"   ✅ Created attribute: {attr['key']}")
            except AppwriteException as e:
                if e.code == 409:
                    print(f"   ℹ️ Attribute '{attr['key']}' already exists.")
                else:
                    print(f"   ❌ Failed to create attribute '{attr['key']}': {e}")
        
        print("\n🎉 Setup Complete!")
        print("Please note: It might take a few seconds for attributes to become 'available' in the Appwrite Cloud.")
        print(f"Use collection ID: {COLLECTION_ID} in your frontend and backend.")

    except Exception as e:
        print(f"\n❌ Setup Failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
