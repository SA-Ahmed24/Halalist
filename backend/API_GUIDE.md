# Halalist API Guide - Phase 5 & 6

## Authentication
All endpoints require JWT authentication. Include the access token in the Authorization header:
```
Authorization: Bearer <access_token>
```

---

## Groups & Outings API (`/api/groups/`)

### Create a Group
```bash
POST /api/groups/
Content-Type: application/json

{
    "name": "Foodie Squad",
    "description": "Friends who love halal food",
    "photo": <image_file>  # Optional
}

Response (201):
{
    "id": 1,
    "name": "Foodie Squad",
    "description": "Friends who love halal food",
    "created_by": {
        "id": 1,
        "username": "user1",
        "email": "user1@example.com"
    },
    "members_count": 1,
    "user_role": "admin",
    "created_at": "2026-03-12T10:00:00Z"
}
```

### List My Groups
```bash
GET /api/groups/

Response (200):
{
    "count": 2,
    "results": [
        {
            "id": 1,
            "name": "Foodie Squad",
            "members_count": 3,
            "user_role": "admin",
            ...
        }
    ]
}
```

### Get Group Detail
```bash
GET /api/groups/{id}/

Response (200):
{
    "id": 1,
    "name": "Foodie Squad",
    "members": [
        {
            "id": 1,
            "user": {...},
            "role": "admin",
            "joined_at": "2026-03-12T10:00:00Z"
        }
    ],
    "outings_count": 5,
    ...
}
```

### Add Member to Group (Admin Only)
```bash
POST /api/groups/{id}/add_member/
Content-Type: application/json

{
    "user_id": 2
}

Response (201):
{
    "message": "User user2@example.com added to group"
}
```

### Remove Member from Group (Admin Only)
```bash
POST /api/groups/{id}/remove_member/
Content-Type: application/json

{
    "user_id": 2
}

Response (200):
{
    "message": "User removed from group"
}
```

### Get Group Moments (Completed Outings)
```bash
GET /api/groups/{id}/moments/

Response (200):
[
    {
        "outing_id": 5,
        "title": "Dinner at Shawarma Palace",
        "date": "2026-03-10T19:00:00Z",
        "restaurant": {
            "id": 42,
            "name": "Shawarma Palace",
            "cuisine_type": "middle_eastern",
            "neighborhood": "Downtown"
        },
        "group_photo": "https://...",
        "verdicts": [
            {
                "id": 10,
                "user": {...},
                "verdict": "Amazing shawarma!",
                "rating": 4.8
            }
        ],
        "attendees": [
            {
                "id": 1,
                "username": "user1",
                "email": "user1@example.com"
            }
        ]
    }
]
```

---

### Create Outing
```bash
POST /api/groups/{group_id}/outings/
Content-Type: application/json

{
    "title": "Group Dinner Friday",
    "date": "2026-03-15T19:00:00Z",
    "restaurant_id": 42,  # Optional - can plan without choosing restaurant
    "group_photo": <image_file>  # Optional
}

Response (201):
{
    "id": 5,
    "title": "Group Dinner Friday",
    "date": "2026-03-15T19:00:00Z",
    "status": "planned",
    "restaurant": {...},
    "rsvp_count": 1,  # Creator auto-RSVPed
    "attending_count": 1,
    "user_rsvp_status": "going"
}
```

### List Outings in Group
```bash
GET /api/groups/{group_id}/outings/

Response (200):
{
    "count": 5,
    "results": [
        {
            "id": 5,
            "title": "Group Dinner Friday",
            "date": "2026-03-15T19:00:00Z",
            "status": "planned",
            "restaurant": {...},
            "rsvp_count": 3,
            "attending_count": 3,
            "user_rsvp_status": "going"
        }
    ]
}
```

### Get Outing Detail
```bash
GET /api/groups/{group_id}/outings/{id}/

Response (200):
{
    "id": 5,
    "title": "Group Dinner Friday",
    "date": "2026-03-15T19:00:00Z",
    "status": "planned",
    "restaurant": {...},
    "rsvps": [
        {
            "id": 1,
            "user": {...},
            "status": "going"
        }
    ],
    "verdicts": [],
    "user_rsvp_status": "going",
    "user_verdict": null
}
```

### RSVP to Outing
```bash
POST /api/groups/{group_id}/outings/{id}/rsvp/
Content-Type: application/json

{
    "status": "going"  # Options: "going", "maybe", "not_going"
}

Response (200):
{
    "id": 1,
    "user": {...},
    "status": "going",
    "created_at": "2026-03-12T10:30:00Z"
}
```

### Submit Verdict for Completed Outing
```bash
POST /api/groups/{group_id}/outings/{id}/verdict/
Content-Type: application/json

{
    "verdict": "Absolutely delicious shawarma!",
    "rating": 4.8
}

Response (201):
{
    "id": 10,
    "user": {...},
    "verdict": "Absolutely delicious shawarma!",
    "rating": 4.8,
    "created_at": "2026-03-10T22:00:00Z"
}
```

---

## Billing & Receipt OCR API (`/api/billing/`)

### Upload Receipt
```bash
POST /api/billing/receipts/
Content-Type: multipart/form-data

Form data:
- image: <file>           # Required: receipt image
- outing: <outing_id>     # Optional: link to outing

Response (201):
{
    "id": 15,
    "image": "https://...",
    "items": [],
    "subtotal": "0.00",
    "tax": "0.00",
    "tip": "0.00",
    "total": "0.00",
    "is_verified": false,
    "uploaded_by": {...},
    "created_at": "2026-03-12T10:00:00Z"
}
```

### Process Receipt with OCR
```bash
POST /api/billing/receipts/{id}/ocr/

Response (200):
{
    "items": [
        {
            "name": "Biryani Rice",
            "price": 12.99,
            "quantity": 1
        },
        {
            "name": "Tandoori Chicken",
            "price": 14.99,
            "quantity": 1
        }
    ],
    "subtotal": "27.98",
    "tax": "3.64",
    "tip": "0.00",
    "total": "31.62",
    "ocr_raw": "<raw OCR text>"
}

Note: Receipt is automatically updated with extracted data
```

### Update/Correct Receipt Items
```bash
PATCH /api/billing/receipts/{id}/
Content-Type: application/json

{
    "items": [
        {
            "name": "Biryani Rice",
            "price": 12.99,
            "quantity": 1
        },
        {
            "name": "Tandoori Chicken",
            "price": 14.99,
            "quantity": 2  # Corrected quantity
        }
    ],
    "subtotal": "42.97",
    "tax": "5.59",
    "total": "48.56",
    "is_verified": true  # Mark as verified
}

Response (200):
{
    "id": 15,
    "items": [...],
    "total": "48.56",
    "is_verified": true
}
```

### Create Bill Split - Equal Split
```bash
POST /api/billing/receipts/{id}/split/
Content-Type: application/json

{
    "mode": "equal",
    "user_ids": [1, 2, 3]  # Split among these users
}

Response (201):
{
    "id": 8,
    "mode": "equal",
    "splits": [
        {
            "user_id": 1,
            "user_name": "user1@example.com",
            "amount": 16.19,
            "items": []
        },
        {
            "user_id": 2,
            "user_name": "user2@example.com",
            "amount": 16.19,
            "items": []
        },
        {
            "user_id": 3,
            "user_name": "user3@example.com",
            "amount": 16.18,
            "items": []
        }
    ],
    "payer_id": null
}
```

### Create Bill Split - By Item
```bash
POST /api/billing/receipts/{id}/split/
Content-Type: application/json

{
    "mode": "by_item",
    "user_ids": [1, 2, 3],
    "assignments": {
        "0": [1],           # Item 0 (Biryani) - User 1
        "1": [2, 3]         # Item 1 (Chicken) - Users 2 & 3
    }
}

Response (201):
{
    "id": 8,
    "mode": "by_item",
    "splits": [
        {
            "user_id": 1,
            "user_name": "user1@example.com",
            "amount": 14.67,
            "items": [...]
        },
        {
            "user_id": 2,
            "user_name": "user2@example.com",
            "amount": 16.95,
            "items": [...]
        },
        {
            "user_id": 3,
            "user_name": "user3@example.com",
            "amount": 16.94,
            "items": [...]
        }
    ]
}
```

### Create Bill Split - Single Payer
```bash
POST /api/billing/receipts/{id}/split/
Content-Type: application/json

{
    "mode": "single_payer",
    "payer_id": 1,          # User 1 paid for everyone
    "user_ids": [1, 2, 3]   # Everyone involved in split
}

Response (201):
{
    "id": 8,
    "mode": "single_payer",
    "splits": [
        {
            "user_id": 1,
            "user_name": "user1@example.com",
            "amount": 0.00  # Payer doesn't owe
        },
        {
            "user_id": 2,
            "user_name": "user2@example.com",
            "amount": 16.19  # Owes their share
        },
        {
            "user_id": 3,
            "user_name": "user3@example.com",
            "amount": 16.19
        }
    ],
    "payer_id": 1
}

Note: Automatically creates Balance records for debts
```

### Create Bill Split - Treat
```bash
POST /api/billing/receipts/{id}/split/
Content-Type: application/json

{
    "mode": "treat",
    "payer_id": 1  # User 1 treats everyone
}

Response (201):
{
    "id": 8,
    "mode": "treat",
    "splits": [],  # No debts created
    "payer_id": 1
}
```

### List My Receipts
```bash
GET /api/billing/receipts/

Response (200):
{
    "count": 5,
    "results": [
        {
            "id": 15,
            "image": "https://...",
            "total": "48.56",
            "is_verified": true,
            "created_at": "2026-03-12T10:00:00Z"
        }
    ]
}
```

### Get Receipt Detail
```bash
GET /api/billing/receipts/{id}/

Response (200):
{
    "id": 15,
    "image": "https://...",
    "items": [...],
    "subtotal": "42.97",
    "tax": "5.59",
    "tip": "0.00",
    "total": "48.56",
    "is_verified": true,
    "uploaded_by": {...},
    "created_at": "2026-03-12T10:00:00Z"
}
```

---

### List My Balances
```bash
GET /api/billing/balances/

Response (200):
{
    "count": 3,
    "results": [
        {
            "id": 1,
            "from_user": {
                "id": 2,
                "username": "user2",
                "email": "user2@example.com"
            },
            "to_user": {
                "id": 1,
                "username": "user1",
                "email": "user1@example.com"
            },
            "amount": "16.19",
            "is_settled": false,
            "created_at": "2026-03-12T10:00:00Z"
        }
    ]
}
```

### Get Balance Summary
```bash
GET /api/billing/balances/summary/

Response (200):
{
    "total_owed": "32.38",  # You owe this amount to others
    "total_receivable": "0.00",  # Others owe you this amount
    "balances_owed": [
        {
            "id": 1,
            "from_user": {...},
            "to_user": {...},
            "amount": "16.19"
        },
        {
            "id": 2,
            "from_user": {...},
            "to_user": {...},
            "amount": "16.19"
        }
    ],
    "balances_receivable": []
}
```

### Settle a Balance
```bash
POST /api/billing/balances/{id}/settle/
Content-Type: application/json

{}

Response (200):
{
    "id": 1,
    "from_user": {...},
    "to_user": {...},
    "amount": "16.19",
    "is_settled": true,
    "settled_at": "2026-03-12T15:30:00Z",
    "created_at": "2026-03-12T10:00:00Z"
}

Note: Only the person who owes money can settle the balance
```

---

## Error Responses

### 400 Bad Request
```json
{
    "error": "Description of what went wrong"
}
```

### 403 Forbidden
```json
{
    "error": "Only admins can add members"
}
```

### 404 Not Found
```json
{
    "error": "User is not a member"
}
```

### 500 Internal Server Error
```json
{
    "error": "OCR processing failed: <details>"
}
```

---

## Common Workflows

### Group Dinner Workflow
1. Create group
2. Add members to group
3. Create outing with restaurant selection
4. Members RSVP
5. After dinner, submit verdicts
6. View group moments

### Bill Splitting Workflow
1. Upload receipt image
2. Trigger OCR processing (auto-updates receipt)
3. Verify/correct receipt items
4. Create bill split (choose mode)
5. Balances automatically created
6. Members settle balances

---

## Rate Limiting
- Anonymous: 100 requests/hour
- Authenticated: 1000 requests/hour
